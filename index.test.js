import { vi } from "vitest";
import { run } from "./index.js";
import {
    DeviceFarmClient,
    ListProjectsCommand,
    ListDevicePoolsCommand,
    ListNetworkProfilesCommand,
    ListVPCEConfigurationsCommand,
    ListUploadsCommand,
    CreateUploadCommand,
    GetUploadCommand,
    ScheduleRunCommand,
    GetRunCommand,
    ListArtifactsCommand,
    ListJobsCommand,
    ListSuitesCommand,
    ListTestsCommand,
} from "@aws-sdk/client-device-farm";
import axios from "axios";
import fs from "fs/promises";
import path from "path";
import * as core from "@actions/core";
import { UPLOAD, RUN } from "./constants.js";
import { mockClient } from "aws-sdk-client-mock";
import "aws-sdk-client-mock-vitest";
import mock from "mock-fs";

vi.mock("axios");
vi.mock("fs/promises");
vi.mock("@actions/core");
vi.mock("@actions/github", () => ({
    context: {
        runId: 1
    }
}));

function mockGetInput(requestResponse) {
    const defaults = {
        "artifact-types": "",
        "upload-poll-interval": "1000",
        "run-poll-interval": "30000"
    }
    return function (name, options) { // eslint-disable-line no-unused-vars
        if (!requestResponse[name]) {
            return defaults[name]
        }
        return requestResponse[name]
    }
}

const mockDeviceFarm = mockClient(DeviceFarmClient);

describe("Run", () => {

    beforeEach(() => {
        vi.clearAllMocks();
        mockDeviceFarm.reset();
    });

    afterEach(() => {
        mock.restore();
    });

    it("should lookups arns, upload files and download ALL artifacts (ANDROID)", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "Test",
                    "appArn": "app_resources/aws-devicefarm-sample-app.apk",
                    "devicePoolArn": "Top Devices",
                    "test": {
                        "type": "APPIUM_NODE",
                        "testPackageArn": "app_resources/MySampleAndroidTests.zip",
                        "testSpecArn": "app_resources/webdriverio_spec_file.yml"
                    },
                    "configuration": {
                        "extraDataPackageArn": "app_resources/external.zip",
                        "networkProfileArn": "Network",
                        "vpceConfigurationArns": ["VPCE"]
                    }
                }
            `,
            "artifact-types": "ALL",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mock({
            "app_resources/aws-devicefarm-sample-app.apk": "",
            "app_resources/MySampleAndroidTests.zip": "",
            "app_resources/webdriverio_spec_file.yml": "",
            "app_resources/external.zip": "",
        });
        fs.readFile.mockResolvedValue("");
        mockDeviceFarm
            .on(ListProjectsCommand, {})
            .resolvesOnce({
                projects: [
                    {
                        arn: "fake-project-arn",
                        name: "Test"
                    }
                ]
            })
            .on(ListDevicePoolsCommand, {
                arn: "fake-project-arn"
            })
            .resolvesOnce({
                devicePools: [
                    {
                        arn: "fake-devicepool-arn",
                        name: "Top Devices"
                    }
                ]
            })
            .on(ListNetworkProfilesCommand, {
                arn: "fake-project-arn"
            })
            .resolvesOnce({
                networkProfiles: [
                    {
                        arn: "fake-networkProfiles-arn",
                        name: "Network"
                    }
                ]
            })
            .on(ListVPCEConfigurationsCommand)
            .resolvesOnce({
                vpceConfigurations: [
                    {
                        arn: "fake-vpceConfiguration-arn",
                        vpceConfigurationName: "fake-name"
                    }
                ],
                nextToken: "fake-token",
            })
            .on(ListVPCEConfigurationsCommand, {
                nextToken: "fake-token",
            })
            .resolvesOnce({
                vpceConfigurations: [
                    {
                        arn: "fake-vpceConfiguration-arn",
                        vpceConfigurationName: "VPCE"
                    }
                ]
            })
            .on(CreateUploadCommand, {
                projectArn: "fake-project-arn",
                name: "1_aws-devicefarm-sample-app.apk",
                type: "ANDROID_APP"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-1",
                    url: "fake-url-1"
                }
            })
            .on(GetUploadCommand, {
                arn: "fake-upload-arn-1"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-1",
                    name: "1_aws-devicefarm-sample-app.apk",
                    status: UPLOAD.STATUS.SUCCEEDED
                }
            })
            .on(CreateUploadCommand, {
                projectArn: "fake-project-arn",
                name: "1_MySampleAndroidTests.zip",
                type: "APPIUM_NODE_TEST_PACKAGE"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-2",
                    url: "fake-url-2"
                }
            })
            .on(GetUploadCommand, {
                arn: "fake-upload-arn-2"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-2",
                    name: "1_MySampleAndroidTests.zip",
                    status: UPLOAD.STATUS.SUCCEEDED
                }
            })
            .on(CreateUploadCommand, {
                projectArn: "fake-project-arn",
                name: "1_webdriverio_spec_file.yml",
                type: "APPIUM_NODE_TEST_SPEC"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-3",
                    url: "fake-url-3"
                }
            })
            .on(GetUploadCommand, {
                arn: "fake-upload-arn-3"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-3",
                    name: "1_webdriverio_spec_file.yml",
                    status: UPLOAD.STATUS.SUCCEEDED
                }
            })
            .on(CreateUploadCommand, {
                projectArn: "fake-project-arn",
                name: "1_external.zip",
                type: "EXTERNAL_DATA"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-4",
                    url: "fake-url-4"
                }
            })
            .on(GetUploadCommand, {
                arn: "fake-upload-arn-4"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-4",
                    name: "1_external.zip",
                    status: UPLOAD.STATUS.SUCCEEDED
                }
            })
            .on(ScheduleRunCommand)
            .resolvesOnce({
                run: {
                    name: INPUTS["run-name"],
                    status: RUN.STATUS.COMPLETED,
                    arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                    result: RUN.RESULT.PASSED,
                    counters: {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0},
                }
            })
            .on(GetRunCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"
            })
            .resolvesOnce({
                run: {
                    name: INPUTS["run-name"],
                    status: RUN.STATUS.COMPLETED,
                    arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                    result: RUN.RESULT.PASSED,
                    counters: {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0},
                }
            })
            .on(ListJobsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"
            })
            .resolvesOnce({
                jobs: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id",
                        name: "fake-job",
                        counters: {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0},
                    }
                ]
            })
            .on(ListSuitesCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id"
            })
            .resolvesOnce({
                suites: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id",
                        name: "fake-suite"
                    }
                ]
            })
            .on(ListTestsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id"
            })
            .resolvesOnce({
                tests: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id/fake-test-id",
                        name: "fake-test"
                    }
                ]
            });
        RUN.ARTIFACT_TYPES.forEach(type => {
            mockDeviceFarm
                .on(ListArtifactsCommand, {
                    arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                    type: type
                })
                .resolvesOnce({
                    artifacts: [
                        {
                            arn: `arn:aws:devicefarm:us-west-2:account-id:artifact:project-id/run-id/fake-job-id/fake-suite-id/fake-test-id/fake-asset-${type}-id`,
                            name: `fake-${type}-name`,
                            type: type,
                            extension: `fake-${type}-extension`,
                            url: `fake-${type}-url`
                        }
                    ]
                });
        });
        axios.get.mockResolvedValue(Promise.resolve({data: ""}));

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListProjectsCommand, {});
        expect(core.saveState).toHaveBeenCalledWith("projectArn", "fake-project-arn");
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListDevicePoolsCommand, {arn: "fake-project-arn"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListNetworkProfilesCommand, {arn: "fake-project-arn"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListVPCEConfigurationsCommand, {});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "fake-project-arn", name: "1_aws-devicefarm-sample-app.apk", type: "ANDROID_APP"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "fake-project-arn", name: "1_MySampleAndroidTests.zip", type: "APPIUM_NODE_TEST_PACKAGE"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "fake-project-arn", name: "1_webdriverio_spec_file.yml", type: "APPIUM_NODE_TEST_SPEC"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "fake-project-arn", name: "1_external.zip", type: "EXTERNAL_DATA"});
        expect(axios.put).toHaveBeenCalledWith("fake-url-1", "", {"headers": {"Content-Type": "application/octet-stream"}});
        expect(axios.put).toHaveBeenCalledWith("fake-url-2", "", {"headers": {"Content-Type": "application/octet-stream"}});
        expect(axios.put).toHaveBeenCalledWith("fake-url-3", "", {"headers": {"Content-Type": "application/octet-stream"}});
        expect(axios.put).toHaveBeenCalledWith("fake-url-4", "", {"headers": {"Content-Type": "application/octet-stream"}});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetUploadCommand, {arn: "fake-upload-arn-1"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetUploadCommand, {arn: "fake-upload-arn-2"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetUploadCommand, {arn: "fake-upload-arn-3"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetUploadCommand, {arn: "fake-upload-arn-4"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ScheduleRunCommand, {
            name: "TEST RUN",
            projectArn: "fake-project-arn",
            appArn: "fake-upload-arn-1",
            devicePoolArn: "fake-devicepool-arn",
            test: {
                type: "APPIUM_NODE",
                testPackageArn: "fake-upload-arn-2",
                testSpecArn: "fake-upload-arn-3",
            },
            configuration: {
                extraDataPackageArn: "fake-upload-arn-4",
                networkProfileArn: "fake-networkProfiles-arn",
                vpceConfigurationArns: ["fake-vpceConfiguration-arn"]
            },
        });
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetRunCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListJobsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"})
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListSuitesCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id"})
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListTestsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id"})
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(ListArtifactsCommand, RUN.ARTIFACT_TYPES.length);
        RUN.ARTIFACT_TYPES.forEach(type => {
            expect(mockDeviceFarm).toHaveReceivedCommandWith(ListArtifactsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id", type: type});
            expect(axios.get).toHaveBeenCalledWith(`fake-${type}-url`, { "responseType": "arraybuffer" });
            expect(fs.writeFile).toBeCalledWith(`./run-id/fake-job/fake-suite/fake-test/fake-asset-${type}-id-fake-${type}-name.fake-${type}-extension`, Buffer.from(""));
        });
        expect(core.setFailed).toHaveBeenCalledTimes(0);
    });

    it("should use supplied arns and download VIDEO artifacts with failed result", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "arn:fake-app-arn",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {
                        "type": "APPIUM_NODE"
                    },
                    "configuration": {
                        "networkProfileArn": "arn:fake-networkProfiles-arn",
                        "vpceConfigurationArns": ["arn:fake-vpceConfiguration-arn"]
                    }
                }
            `,
            "artifact-types": "VIDEO",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mockDeviceFarm
            .on(ListVPCEConfigurationsCommand)
            .resolvesOnce({
                vpceConfigurations: [
                    {
                        arn: "fake-vpceConfiguration-arn",
                        vpceConfigurationName: "fake-name"
                    }
                ]
            })
            .on(ScheduleRunCommand)
            .resolvesOnce({
                run: {
                    name: INPUTS["run-name"],
                    status: RUN.STATUS.COMPLETED,
                    arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                    result: RUN.RESULT.PASSED,
                    counters: {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0},
                }
            })
            .on(GetRunCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"
            })
            .resolvesOnce({
                run: {
                    name: INPUTS["run-name"],
                    status: RUN.STATUS.COMPLETED,
                    arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                    result: RUN.RESULT.FAILED,
                    counters: {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0},
                }
            })
            .on(ListArtifactsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                type: RUN.ARTIFACT_TYPES[0]
            })
            .resolvesOnce({
                artifacts: []
            })
            .on(ListArtifactsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                type: RUN.ARTIFACT_TYPES[1]
            })
            .resolvesOnce({
                artifacts: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:artifact:project-id/run-id/fake-job-id/fake-suite-id/fake-test-id/fake-asset-id",
                        name: "fake-name",
                        type: "VIDEO",
                        extension: "fake-extension",
                        url: "fake-url"
                    }
                ]
            })
            .on(ListArtifactsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                type: RUN.ARTIFACT_TYPES[2]
            })
            .resolvesOnce({
                artifacts: []
            })
            .on(ListJobsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"
            })
            .resolvesOnce({
                jobs: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id",
                        name: "fake-job",
                        counters: {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0},
                    }
                ]
            })
            .on(ListSuitesCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id"
            })
            .resolvesOnce({
                suites: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id",
                        name: "fake-suite"
                    }
                ]
            })
            .on(ListTestsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id"
            })
            .resolvesOnce({
                tests: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id/fake-test-id",
                        name: "fake-test"
                    }
                ]
            });
        axios.get.mockImplementation(() => Promise.resolve({data: ""}));

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandTimes(ListProjectsCommand, 0);
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(ListDevicePoolsCommand, 0);
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(ListNetworkProfilesCommand, 0);
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(ListVPCEConfigurationsCommand, 0);
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(CreateUploadCommand, 0);
        expect(axios.put).toBeCalledTimes(0);
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(GetUploadCommand, 0);
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ScheduleRunCommand, {
            name: "TEST RUN",
            projectArn: "arn:fake-project-arn",
            appArn: "arn:fake-app-arn",
            devicePoolArn: "arn:fake-devicepool-arn",
            test: {
                type: "APPIUM_NODE"
            },
            configuration: {
                networkProfileArn: "arn:fake-networkProfiles-arn",
                vpceConfigurationArns: ["arn:fake-vpceConfiguration-arn"]
            },
        });
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetRunCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListArtifactsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id", type: "SCREENSHOT"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListArtifactsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id", type: "FILE"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListArtifactsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id", type: "LOG"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListJobsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"})
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListSuitesCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id"})
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListTestsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id"})
        expect(axios.get).toHaveBeenCalledWith("fake-url", { "responseType": "arraybuffer" });
        expect(fs.writeFile).toBeCalledWith("./run-id/fake-job/fake-suite/fake-test/fake-asset-id-fake-name.fake-extension", Buffer.from(""));
        expect(core.setFailed).toHaveBeenCalledWith("FAILED");
    });

    describe("run arn saved for the post step", () => {
        const runArn = "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id";
        const savedRunArns = () => core.saveState.mock.calls.filter(([name]) => name === "runArn").map(([, value]) => value);

        beforeEach(() => {
            core.getInput = vi.fn().mockImplementation(mockGetInput({
                "run-settings-json": `
                    {
                        "name": "TEST RUN",
                        "projectArn": "arn:fake-project-arn",
                        "appArn": "arn:fake-app-arn",
                        "devicePoolArn": "arn:fake-devicepool-arn",
                        "test": {
                            "type": "BUILTIN_FUZZ"
                        }
                    }
                `,
                "run-poll-interval": "0",
            }));
            mockDeviceFarm.on(ScheduleRunCommand).resolves({ run: { arn: runArn } });
        });

        it("should be kept if a status check fails", async () => {
            mockDeviceFarm
                .on(GetRunCommand)
                .resolvesOnce({ run: { arn: runArn, status: RUN.STATUS.RUNNING } })
                .rejects(new Error("fake-get-run-error"));

            await run();

            expect(savedRunArns()).toEqual([runArn]);
            expect(core.setFailed).toHaveBeenCalledWith("fake-get-run-error");
        });

        it("should be cleared once the run is completed", async () => {
            mockDeviceFarm
                .on(GetRunCommand)
                .resolvesOnce({ run: { arn: runArn, status: RUN.STATUS.RUNNING } })
                .resolves({ run: { arn: runArn, status: RUN.STATUS.COMPLETED, result: RUN.RESULT.PASSED, counters: {} } });

            await run();

            expect(savedRunArns()).toEqual([runArn, ""]);
            expect(core.setFailed).toHaveBeenCalledTimes(0);
        });
    });

    it("should fail if project name not found", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "projectArn": "Bad Name"
                }
            `,
            "artifact-types": "ALL",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mockDeviceFarm
            .on(ListProjectsCommand, {})
            .resolvesOnce({
                projects: [
                    {
                        arn: "fake-project-arn",
                        name: "Test"
                    }
                ]
            });

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListProjectsCommand, {});
        expect(core.setFailed).toHaveBeenCalledWith("No Project with name \"Bad Name\" was found.");
    });

    it("should fail if device pool name not found", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "projectArn": "arn:fake-project-arn",
                    "devicePoolArn": "Bad Name"
                }
            `,
            "artifact-types": "ALL",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mockDeviceFarm
            .on(ListDevicePoolsCommand, {
                arn: "arn:fake-project-arn"
            })
            .resolvesOnce({
                devicePools: [
                    {
                        arn: "fake-devicepool-arn",
                        name: "Top Devices"
                    }
                ]
            });

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListDevicePoolsCommand, {arn: "arn:fake-project-arn"});
        expect(core.setFailed).toHaveBeenCalledWith("No Device Pool with name \"Bad Name\" was found.");
    });

    it("should fail if network profile name not found", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "projectArn": "arn:fake-project-arn",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "configuration": {
                        "networkProfileArn": "Bad Name"
                    }
                }
            `,
            "artifact-types": "ALL",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mockDeviceFarm
            .on(ListNetworkProfilesCommand, {
                arn: "arn:fake-project-arn"
            })
            .resolvesOnce({
                networkProfiles: [
                    {
                        arn: "fake-networkProfiles-arn",
                        name: "fake-name"
                    }
                ]
            });

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListNetworkProfilesCommand, {arn: "arn:fake-project-arn"});
        expect(core.setFailed).toHaveBeenCalledWith("No Network Profile with name \"Bad Name\" was found.");
    });

    it("should fail if vpce configuration name not found", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "projectArn": "arn:fake-project-arn",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "configuration": {
                        "networkProfileArn": "arn:fake-networkProfiles-arn",
                        "vpceConfigurationArns": ["Bad Name"]
                    }
                }
            `,
            "artifact-types": "ALL",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mockDeviceFarm
            .on(ListVPCEConfigurationsCommand)
            .resolvesOnce({
                vpceConfigurations: [
                    {
                        arn: "fake-vpceConfiguration-arn",
                        vpceConfigurationName: "fake-name"
                    }
                ]
            });

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListVPCEConfigurationsCommand, {});
        expect(core.setFailed).toHaveBeenCalledWith("No VPCE Configuration with name \"Bad Name\" was found.");
    });

    it("should fail if upload name not found (WEB_APP)", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUNN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "aws-devicefarm-sample-app.app",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {},
                    "configuration": {}
                }
            `,
            "artifact-types": "",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mockDeviceFarm
            .on(ListUploadsCommand, {
                arn: "arn:fake-project-arn",
                type: "WEB_APP"
            })
            .resolvesOnce({
                uploads: [
                    {
                        arn: "arn:fake-app-arn",
                        name: "fake-name",
                    }
                ]
            });

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListUploadsCommand, {arn: "arn:fake-project-arn", type: "WEB_APP"});
        expect(core.setFailed).toHaveBeenCalledWith("No Upload with name \"aws-devicefarm-sample-app.app\" was found.");
    });

    it("should paginate network profile lookup", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "arn:fake-app-arn",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {},
                    "configuration": {
                        "networkProfileArn": "Network"
                    }
                }
            `,
            "artifact-types": "",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mockDeviceFarm
            .on(ListNetworkProfilesCommand, {
                arn: "arn:fake-project-arn"
            })
            .resolvesOnce({
                networkProfiles: [
                    {
                        arn: "fake-networkProfiles-arn",
                        name: "fake-name"
                    }
                ],
                nextToken: "fake-token"
            })
            .on(ListNetworkProfilesCommand, {
                arn: "arn:fake-project-arn",
                nextToken: "fake-token",
            })
            .resolvesOnce({
                networkProfiles: [
                    {
                        arn: "fake-networkProfiles-arn",
                        name: "Network"
                    }
                ]
            });

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListNetworkProfilesCommand, {arn: "arn:fake-project-arn"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListNetworkProfilesCommand, {arn: "arn:fake-project-arn", nextToken: "fake-token"});
        expect(core.setFailed).toHaveBeenCalledWith("Cannot read properties of undefined (reading 'run')");
    });

    it("should lookup file arns when not found in file system (IOS)", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "aws-devicefarm-sample-app.ipa",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {},
                    "configuration": {}
                }
            `,
            "artifact-types": "",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mockDeviceFarm
            .on(ListUploadsCommand, {
                arn: "arn:fake-project-arn",
                type: "IOS_APP"
            })
            .resolvesOnce({
                uploads: [
                    {
                        arn: "arn:fake-app-arn",
                        name: "aws-devicefarm-sample-app.ipa",
                    }
                ]
            });

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListUploadsCommand, {arn: "arn:fake-project-arn", type: "IOS_APP"});
        expect(core.setFailed).toHaveBeenCalledWith("Cannot read properties of undefined (reading 'run')");
    });

    it("should fail if axios put throws expection", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "arn:fake-app-arn",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {
                        "type": "APPIUM_NODE"
                    },
                    "configuration": {
                        "extraDataPackageArn": "app_resources/external.zip"
                    }
                }
            `,
            "artifact-types": "",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mock({
            "app_resources/external.zip": "",
        });
        fs.readFile.mockResolvedValue("");
        mockDeviceFarm
            .on(CreateUploadCommand, {
                projectArn: "arn:fake-project-arn",
                name: "1_external.zip",
                type: "EXTERNAL_DATA"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn",
                    url: "fake-url"
                }
            });
        axios.put.mockResolvedValueOnce(Promise.reject(new Error("fake error")));

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "arn:fake-project-arn", name: "1_external.zip", type: "EXTERNAL_DATA"});
        expect(axios.put) .toHaveBeenCalledWith("fake-url", "", {"headers": {"Content-Type": "application/octet-stream"}});
        expect(core.setFailed).toHaveBeenCalledWith("fake error");
    });

    it("should report the original error if CreateUpload throws", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "arn:fake-app-arn",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {
                        "type": "APPIUM_NODE"
                    },
                    "configuration": {
                        "extraDataPackageArn": "app_resources/external.zip"
                    }
                }
            `,
            "artifact-types": "",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mock({
            "app_resources/external.zip": "",
        });
        mockDeviceFarm
            .on(CreateUploadCommand, {
                projectArn: "arn:fake-project-arn",
                name: "1_external.zip",
                type: "EXTERNAL_DATA"
            })
            .rejectsOnce(new Error("Rate exceeded"));

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "arn:fake-project-arn", name: "1_external.zip", type: "EXTERNAL_DATA"});
        expect(axios.put).not.toHaveBeenCalled();
        expect(core.error).toHaveBeenCalledWith("Upload of 1_external.zip failed: Rate exceeded");
        expect(core.setFailed).toHaveBeenCalledWith("Rate exceeded");
    });

    it("should fail if upload status is FAILED", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "arn:fake-app-arn",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {
                        "type": "APPIUM_NODE"
                    },
                    "configuration": {
                        "extraDataPackageArn": "app_resources/external.zip"
                    }
                }
            `,
            "artifact-types": "",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mock({
            "app_resources/external.zip": "",
        });
        fs.readFile.mockResolvedValue("");
        mockDeviceFarm
            .on(CreateUploadCommand, {
                projectArn: "arn:fake-project-arn",
                name: "1_external.zip",
                type: "EXTERNAL_DATA"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn",
                    url: "fake-url"
                }
            })
            .on(GetUploadCommand, {
                arn: "fake-upload-arn"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn",
                    name: "1_external.zip",
                    status: UPLOAD.STATUS.FAILED
                }
            });

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "arn:fake-project-arn", name: "1_external.zip", type: "EXTERNAL_DATA"});
        expect(axios.put).toHaveBeenCalledWith("fake-url", "", {"headers": {"Content-Type": "application/octet-stream"}});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetUploadCommand, {arn: "fake-upload-arn"});
        expect(core.setFailed).toHaveBeenCalledWith("Upload failed: FAILED undefined");
    });

    it("should fail if invlaid json string supplied", async () => {
        const INPUTS = {
            "run-settings-json": "invalid-json",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));

        await run();

        expect(core.setFailed).toHaveBeenCalled();
        expect(core.setFailed.mock.calls[0][0]).toContain("invalid-json");
    });

    it("should handle missing configutation section", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "Test",
                    "appArn": "app_resources/aws-devicefarm-sample-app.apk",
                    "devicePoolArn": "Top Devices",
                    "test": {
                        "type": "APPIUM_NODE",
                        "testPackageArn": "app_resources/MySampleAndroidTests.zip",
                        "testSpecArn": "app_resources/webdriverio_spec_file.yml"
                    }
                }
            `,
            "artifact-types": "ALL",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mock({
            "app_resources/aws-devicefarm-sample-app.apk": "",
            "app_resources/MySampleAndroidTests.zip": "",
            "app_resources/webdriverio_spec_file.yml": "",
        });
        fs.readFile.mockResolvedValue("");
        mockDeviceFarm
            .on(ListProjectsCommand, {})
            .resolvesOnce({
                projects: [
                    {
                        arn: "fake-project-arn",
                        name: "Test"
                    }
                ]
            })
            .on(ListDevicePoolsCommand, {
                arn: "fake-project-arn"
            })
            .resolvesOnce({
                devicePools: [
                    {
                        arn: "fake-devicepool-arn",
                        name: "Top Devices"
                    }
                ]
            })
            .on(ListNetworkProfilesCommand, {
                arn: "fake-project-arn"
            })
            .resolvesOnce({
                networkProfiles: [
                    {
                        arn: "fake-networkProfiles-arn",
                        name: "Network"
                    }
                ]
            })
            .on(ListVPCEConfigurationsCommand)
            .resolvesOnce({
                vpceConfigurations: [
                    {
                        arn: "fake-vpceConfiguration-arn",
                        vpceConfigurationName: "fake-name"
                    }
                ],
                nextToken: "fake-token",
            })
            .on(ListVPCEConfigurationsCommand, {
                nextToken: "fake-token",
            })
            .resolvesOnce({
                vpceConfigurations: [
                    {
                        arn: "fake-vpceConfiguration-arn",
                        vpceConfigurationName: "VPCE"
                    }
                ]
            })
            .on(CreateUploadCommand, {
                projectArn: "fake-project-arn",
                name: "1_aws-devicefarm-sample-app.apk",
                type: "ANDROID_APP"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-1",
                    url: "fake-url-1"
                }
            })
            .on(GetUploadCommand, {
                arn: "fake-upload-arn-1"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-1",
                    name: "1_aws-devicefarm-sample-app.apk",
                    status: UPLOAD.STATUS.SUCCEEDED
                }
            })
            .on(CreateUploadCommand, {
                projectArn: "fake-project-arn",
                name: "1_MySampleAndroidTests.zip",
                type: "APPIUM_NODE_TEST_PACKAGE"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-2",
                    url: "fake-url-2"
                }
            })
            .on(GetUploadCommand, {
                arn: "fake-upload-arn-2"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-2",
                    name: "1_MySampleAndroidTests.zip",
                    status: UPLOAD.STATUS.SUCCEEDED
                }
            })
            .on(CreateUploadCommand, {
                projectArn: "fake-project-arn",
                name: "1_webdriverio_spec_file.yml",
                type: "APPIUM_NODE_TEST_SPEC"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-3",
                    url: "fake-url-3"
                }
            })
            .on(GetUploadCommand, {
                arn: "fake-upload-arn-3"
            })
            .resolvesOnce({
                upload: {
                    arn: "fake-upload-arn-3",
                    name: "1_webdriverio_spec_file.yml",
                    status: UPLOAD.STATUS.SUCCEEDED
                }
            })
            .on(ScheduleRunCommand)
            .resolvesOnce({
                run: {
                    name: INPUTS["run-name"],
                    status: RUN.STATUS.COMPLETED,
                    arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                    result: RUN.RESULT.PASSED,
                    counters: {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0},
                }
            })
            .on(GetRunCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"
            })
            .resolvesOnce({
                run: {
                    name: INPUTS["run-name"],
                    status: RUN.STATUS.COMPLETED,
                    arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                    result: RUN.RESULT.PASSED,
                    counters: {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0},
                }
            })
            .on(ListJobsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"
            })
            .resolvesOnce({
                jobs: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id",
                        name: "fake-job",
                        counters: {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0},
                    }
                ]
            })
            .on(ListSuitesCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id"
            })
            .resolvesOnce({
                suites: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id",
                        name: "fake-suite"
                    }
                ]
            })
            .on(ListTestsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id"
            })
            .resolvesOnce({
                tests: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id/fake-test-id",
                        name: "fake-test"
                    }
                ]
            });
        RUN.ARTIFACT_TYPES.forEach(type => {
            mockDeviceFarm
                .on(ListArtifactsCommand, {
                    arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                    type: type
                })
                .resolvesOnce({
                    artifacts: [
                        {
                            arn: `arn:aws:devicefarm:us-west-2:account-id:artifact:project-id/run-id/fake-job-id/fake-suite-id/fake-test-id/fake-asset-${type}-id`,
                            name: `fake-${type}-name`,
                            type: type,
                            extension: `fake-${type}-extension`,
                            url: `fake-${type}-url`
                        }
                    ]
                });
        });
        axios.get.mockResolvedValue(Promise.resolve({data: ""}));

        await run();

        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListProjectsCommand, {});
        expect(core.saveState).toHaveBeenCalledWith("projectArn", "fake-project-arn");
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListDevicePoolsCommand, {arn: "fake-project-arn"});
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(ListNetworkProfilesCommand, 0);
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(ListVPCEConfigurationsCommand, 0);
        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "fake-project-arn", name: "1_aws-devicefarm-sample-app.apk", type: "ANDROID_APP"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "fake-project-arn", name: "1_MySampleAndroidTests.zip", type: "APPIUM_NODE_TEST_PACKAGE"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(CreateUploadCommand, {projectArn: "fake-project-arn", name: "1_webdriverio_spec_file.yml", type: "APPIUM_NODE_TEST_SPEC"});
        expect(axios.put).toHaveBeenCalledWith("fake-url-1", "", {"headers": {"Content-Type": "application/octet-stream"}});
        expect(axios.put).toHaveBeenCalledWith("fake-url-2", "", {"headers": {"Content-Type": "application/octet-stream"}});
        expect(axios.put).toHaveBeenCalledWith("fake-url-3", "", {"headers": {"Content-Type": "application/octet-stream"}});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetUploadCommand, {arn: "fake-upload-arn-1"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetUploadCommand, {arn: "fake-upload-arn-2"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetUploadCommand, {arn: "fake-upload-arn-3"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ScheduleRunCommand, {
            name: "TEST RUN",
            projectArn: "fake-project-arn",
            appArn: "fake-upload-arn-1",
            devicePoolArn: "fake-devicepool-arn",
            test: {
                type: "APPIUM_NODE",
                testPackageArn: "fake-upload-arn-2",
                testSpecArn: "fake-upload-arn-3",
            },
        });
        expect(mockDeviceFarm).toHaveReceivedCommandWith(GetRunCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"});
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListJobsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"})
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListSuitesCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id"})
        expect(mockDeviceFarm).toHaveReceivedCommandWith(ListTestsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id/fake-suite-id"})
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(ListArtifactsCommand, RUN.ARTIFACT_TYPES.length);
        RUN.ARTIFACT_TYPES.forEach(type => {
            expect(mockDeviceFarm).toHaveReceivedCommandWith(ListArtifactsCommand, {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id", type: type});
            expect(axios.get).toHaveBeenCalledWith(`fake-${type}-url`, { "responseType": "arraybuffer" });
            expect(fs.writeFile).toBeCalledWith(`./run-id/fake-job/fake-suite/fake-test/fake-asset-${type}-id-fake-${type}-name.fake-${type}-extension`, Buffer.from(""));
        });
        expect(core.setFailed).toHaveBeenCalledTimes(0);
    });

    it("should reject an upload path that symlinks outside the repository", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "aws-devicefarm-sample-app.apk",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {}
                }
            `,
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mock({
            [path.resolve("..", "outside-file.txt")]: "outside content",
            "aws-devicefarm-sample-app.apk": mock.symlink({ path: "../outside-file.txt" }),
        });

        await run();

        expect(core.setFailed).toHaveBeenCalledWith("Upload file \"aws-devicefarm-sample-app.apk\" resolves outside the repository and will not be uploaded.");
        // Nothing outside the repository is read or uploaded.
        expect(fs.readFile).not.toHaveBeenCalled();
        expect(axios.put).not.toHaveBeenCalled();
        expect(mockDeviceFarm).toHaveReceivedCommandTimes(CreateUploadCommand, 0);
    });

    it("should reject an absolute upload path", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "/tmp/app.apk",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {}
                }
            `,
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));

        await run();

        expect(core.setFailed).toHaveBeenCalledWith("Upload file \"/tmp/app.apk\" must be a path within the repository. Absolute paths are not supported.");
        expect(fs.readFile).not.toHaveBeenCalled();
        expect(axios.put).not.toHaveBeenCalled();
    });

    it("should confine uploads to GITHUB_WORKSPACE when it is set", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "aws-devicefarm-sample-app.apk",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {}
                }
            `,
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mock({
            [path.resolve("..", "outside-file.txt")]: "outside content",
            "aws-devicefarm-sample-app.apk": mock.symlink({ path: "../outside-file.txt" }),
        });
        process.env.GITHUB_WORKSPACE = process.cwd();

        try {
            await run();
        } finally {
            delete process.env.GITHUB_WORKSPACE;
        }

        expect(core.setFailed).toHaveBeenCalledWith("Upload file \"aws-devicefarm-sample-app.apk\" resolves outside the repository and will not be uploaded.");
        expect(axios.put).not.toHaveBeenCalled();
    });

    it("should reject an upload path that traverses outside the repository", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "../outside-file.txt",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {}
                }
            `,
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        mock({
            [path.resolve("..", "outside-file.txt")]: "outside content",
        });

        await run();

        expect(core.setFailed).toHaveBeenCalledWith("Upload file \"../outside-file.txt\" resolves outside the repository and will not be uploaded.");
        expect(fs.readFile).not.toHaveBeenCalled();
        expect(axios.put).not.toHaveBeenCalled();
    });

    it("should keep artifact paths inside the artifact folder when names contain path separators", async () => {
        const INPUTS = {
            "run-settings-json": `
                {
                    "name": "TEST RUN",
                    "projectArn": "arn:fake-project-arn",
                    "appArn": "arn:fake-app-arn",
                    "devicePoolArn": "arn:fake-devicepool-arn",
                    "test": {}
                }
            `,
            "artifact-types": "SCREENSHOT",
            "upload-poll-interval": "0",
            "run-poll-interval": "0",
        };
        core.getInput = vi.fn().mockImplementation(mockGetInput(INPUTS));
        const counters = {total: 1, passed: 1, warned: 0, errored: 0, failed: 0, skipped: 0, stopped: 0};
        mockDeviceFarm
            .on(ScheduleRunCommand)
            .resolves({
                run: {arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id"}
            })
            .on(GetRunCommand)
            .resolves({
                run: {
                    arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                    status: RUN.STATUS.COMPLETED,
                    result: RUN.RESULT.PASSED,
                    counters: counters,
                }
            })
            .on(ListJobsCommand)
            .resolves({
                jobs: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:job:project-id/run-id/fake-job-id",
                        name: "Google Pixel 8",
                        counters: counters,
                    }
                ]
            })
            .on(ListSuitesCommand)
            .resolves({
                suites: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:suite:project-id/run-id/fake-job-id/fake-suite-id",
                        name: "../../../../..",
                    }
                ]
            })
            .on(ListTestsCommand)
            .resolves({
                tests: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:test:project-id/run-id/fake-job-id/fake-suite-id/fake-test-id",
                        name: "..",
                    }
                ]
            })
            .on(ListArtifactsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                type: "SCREENSHOT"
            })
            .resolves({
                artifacts: [
                    {
                        arn: "arn:aws:devicefarm:us-west-2:account-id:artifact:project-id/run-id/fake-job-id/fake-suite-id/fake-test-id/fake-asset-id",
                        name: "../../../../artifact-name",
                        type: "SCREENSHOT",
                        extension: "png",
                        url: "fake-url"
                    }
                ]
            })
            .on(ListArtifactsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                type: "FILE"
            })
            .resolves({artifacts: []})
            .on(ListArtifactsCommand, {
                arn: "arn:aws:devicefarm:us-west-2:account-id:run:project-id/run-id",
                type: "LOG"
            })
            .resolves({artifacts: []});
        axios.get.mockResolvedValue(Promise.resolve({data: ""}));

        await run();

        // Each name segment is flattened, so the write stays under ./run-id. A segment that is exactly ".."
        // becomes "_".
        expect(fs.writeFile).toBeCalledWith("./run-id/Google Pixel 8/.._.._.._.._../_/fake-asset-id-.._.._.._.._artifact-name.png", Buffer.from(""));
        expect(core.setFailed).toHaveBeenCalledTimes(0);
    });

});
