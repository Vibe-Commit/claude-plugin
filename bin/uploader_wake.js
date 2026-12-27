/**
 * WAKING THE UPLOADER — from a hook that has just left work in the commit outbox.
 *
 * `post-commit` and `post-rewrite` arm no spawn budget and make no request (`hooks/post_commit.ts`), so what they leave in the outbox is delivered by the
 * detached upload worker. This is the one place a hook starts one for commit work: it asks whether a worker is alive for this identity and, when none is,
 * spawns `__upload-worker` detached and returns at once. The worker finds the outbox itself (`commands/upload_worker.ts`); nothing is passed to it.
 *
 * ⛔ **THE ORDER IS THE RACE FIX.** The caller writes the record FIRST and calls this SECOND; the worker releases its lock FIRST and looks at the queue SECOND.
 * One of the two always sees the other, so a record is never left behind a worker that was just exiting.
 *
 * Never throws, never waits, never writes a byte to either stream. A spawn that fails leaves the record for the next hook.
 */
import { spawn } from "node:child_process";
import { outboxHasWork } from "./commit_outbox.js";
import { uploaderAlive } from "./hooks/fire_lock.js";
import { personsEnv } from "./mode.js";
import { ingestUrl } from "./post.js";
import { uploadIdentity } from "./upload_account.js";
/**
 * The variables git exports into a hook (`git rev-parse --local-env-vars`) and the per-process config pairs. ⛔ A worker that inherits them resolves EVERY repository as the one the
 * hook ran in: in a linked worktree git exports an absolute `GIT_DIR` and `GIT_INDEX_FILE`, and with them `rev-parse --show-toplevel` on an unrelated folder answers with the
 * granted repository, so a session could be uploaded under another repository's slug and organisation.
 */
const GIT_LOCAL_ENV = new Set([
    "GIT_ALTERNATE_OBJECT_DIRECTORIES",
    "GIT_CONFIG",
    "GIT_CONFIG_PARAMETERS",
    "GIT_CONFIG_COUNT",
    "GIT_OBJECT_DIRECTORY",
    "GIT_DIR",
    "GIT_WORK_TREE",
    "GIT_IMPLICIT_WORK_TREE",
    "GIT_GRAFT_FILE",
    "GIT_INDEX_FILE",
    "GIT_NO_REPLACE_OBJECTS",
    "GIT_REPLACE_REF_BASE",
    "GIT_PREFIX",
    "GIT_SHALLOW_FILE",
    "GIT_COMMON_DIR",
    "GIT_QUARANTINE_PATH",
]);
/** `env` without git's repository-local variables. */
export function withoutGitLocalEnv(env) {
    const out = {};
    for (const [name, value] of Object.entries(env)) {
        if (GIT_LOCAL_ENV.has(name) || /^GIT_CONFIG_(KEY|VALUE)_\d+$/.test(name))
            continue;
        out[name] = value;
    }
    return out;
}
/** Spawn the detached worker. `selfPath` is `process.argv[1]`, so the npm bin and the plugin's vendored bin each respawn themselves. */
export function spawnUploader(selfPath, home, env, more = []) {
    if (selfPath === undefined || selfPath === "")
        return;
    try {
        const child = spawn(process.execPath, [selfPath, "__upload-worker", ...more], { detached: true, stdio: "ignore", windowsHide: true, cwd: home, env: withoutGitLocalEnv(personsEnv(env)) });
        child.on("error", () => {
            // A worker that could not start leaves the work for the next hook.
        });
        child.unref();
    }
    catch {
        // Silent, per the hook contract.
    }
}
/**
 * Start a worker for this machine and identity unless one is alive. `onlyIfWork`: a record could not be written this time (a full outbox), so wake the worker only if there is
 * something already waiting for it to send, which is what frees the room.
 */
export function wakeUploader(selfPath, home, env, onlyIfWork = false) {
    try {
        const url = ingestUrl(env);
        if (url === null)
            return false;
        const identity = uploadIdentity(home, { url, env });
        if (onlyIfWork && !outboxHasWork(home, identity))
            return false;
        if (uploaderAlive(home, identity))
            return false;
        spawnUploader(selfPath, home, env);
        return true;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=uploader_wake.js.map