import {
    DeviceFarmClient,
    paginateListUploads,
    DeleteUploadCommand,
    StopRunCommand
} from "@aws-sdk/client-device-farm";
import * as core from "@actions/core";
import * as github from "@actions/github";
import fs from "fs/promises";
import { existsSync, realpathSync } from "fs";
import { UPLOAD } from "./constants.js";
import { pathToFileURL } from "url";

// True when Node was started with this file, also on Windows and through symlinks.
function isMainModule() {
    try {
        return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
    } catch {
        return false;
    }
}

const deviceFarm = new DeviceFarmClient();

// Only warns on failure, as existing IAM roles may not allow devicefarm:StopRun.
async function stopUnfinishedRun() {
    const runArn = core.getState("runArn");
    if (!runArn) return;
    try {
        await deviceFarm.send(new StopRunCommand({ arn: runArn }));
        core.info(`Requested stop of unfinished run: ${runArn}`);
    } catch (error) {
        core.warning(`Could not stop run ${runArn}. It may still be running and incurring charges. Stopping it requires the devicefarm:StopRun permission. ${error.message}`);
    }
}

async function cleanup() {
    await stopUnfinishedRun();
    try {
        const listUploads = paginateListUploads({
            client: deviceFarm
        }, {
            arn: core.getState("projectArn"),
        });
        // Delete all private uploads that start with the runId and are not SUCCEEDED
        for await (const page of listUploads) {
            const uploads = page.uploads.filter(u => u.category == UPLOAD.CATEGORY.PRIVATE && u.name.startsWith(`${github.context.runId}_`) && u.status != UPLOAD.STATUS.SUCCEEDED);
            await Promise.all(uploads.map(upload => {
                const deleteUploadCommand = new DeleteUploadCommand({
                    arn: upload.arn
                });
                core.info(`Deleting ${upload.status} upload: ${upload.arn}`)
                deviceFarm.send(deleteUploadCommand);
            }));
        }
        // Delete the artifact folder
        const artifactFolder = core.getState("artifactFolder");
        if (existsSync(artifactFolder)) {
            fs.rm(artifactFolder, { recursive: true, force: true })
        }
    } catch (error) {
        core.setFailed(error.message);
    }
}

export {
    cleanup
};

/* istanbul ignore next */
if (isMainModule()) {
    cleanup();
}
