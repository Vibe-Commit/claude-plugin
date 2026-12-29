/**
 * THE MODE FILE IS CHANGED HERE, and nowhere else. The switch to local mode itself, which ends processes and deletes, is in `to_local.ts`.
 *
 * Every process loads it first, like `mode.ts`: it imports only leaves.
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { claimPath } from "./lock_file.js";
import { cloudFile, isFileAt, machineDir, modeAt, modePath, readMode, saveMode, SIGN_IN_FILES, TOKEN_ACCOUNTS } from "./mode.js";
/** The only ones of them that are folders. */
const FOLDERS = ["line-keys", TOKEN_ACCOUNTS];
/** The permissions, and what the server gave this computer for them. A switch to local mode deletes them after the sign-in. In the cloud's folder, whichever mode is on. */
export const PERMISSIONS = ["pending-revoke.json", "grants.json", "grants-account.json", "projects.json", "folders.json", ...FOLDERS, "state/sign-in-attempt.json"];
/** The step that a switch to local mode still has to do. */
export const DELETE_SIGN_IN = "delete-cloud-sign-in";
const LOCK_STALE_MS = 2_000;
const LOCK_WAIT_MS = 1_000;
const LOCK_STEP_MS = 5;
/**
 * Change the mode file, one process after the other, and always from what it holds at that moment: a delete that somebody asks for during a switch is in it and
 * nowhere else. `null` from `change`: it stays as it is. ⚠ Without the lock it is changed all the same, since a computer that can't be switched is worse.
 */
export function changeMode(home, change) {
    mkdirSync(machineDir(home), { recursive: true, mode: 0o700 });
    const until = Date.now() + LOCK_WAIT_MS;
    let claim = claimPath(`${modePath(home)}.lock`, LOCK_STALE_MS);
    for (; claim === null && Date.now() < until; claim = claimPath(`${modePath(home)}.lock`, LOCK_STALE_MS))
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, LOCK_STEP_MS);
    try {
        const read = readMode(home);
        const next = change(read.kind === "ok" ? read.file : null);
        if (next !== null)
            saveMode(home, next);
    }
    finally {
        claim?.release();
    }
}
/**
 * `connect --local` in local mode: the package's place may be another one now. ⛔ What the file holds at this moment stays: a delete that was asked for since the
 * command began, and a sign-in that couldn't be deleted yet. False: that one is still there.
 */
export function stayLocal(home, place) {
    let isDone = true;
    changeMode(home, (now) => {
        isDone = now?.unfinished === undefined;
        return { ...now, mode: "local", ...place };
    });
    return isDone;
}
/**
 * Is something of the cloud's sign-in or permissions still here in local mode? `halfway`: the switch stopped. `back`: an older client put it there since, because
 * its `connect` doesn't see the mode. Then every process of this client deletes it first (`to_local.ts`). Null in the cloud's mode.
 */
export function whatIsLeft(home) {
    if (modeAt(home) !== "local")
        return null;
    const read = readMode(home);
    if (read.kind !== "ok" || read.file.mode !== "local")
        return null;
    if (read.file.unfinished === DELETE_SIGN_IN)
        return "halfway";
    try {
        return [...SIGN_IN_FILES, ...SIGN_IN_FILES.map(cloudFile), ...PERMISSIONS].some((name) => (FOLDERS.includes(name) ? existsSync : isFileAt)(join(machineDir(home), name))) ? "back" : null;
    }
    catch {
        // ⛔ A folder that can't be opened, `state` after a run with `sudo`. Every process asks this first, a commit's hook too, and nothing in there could be deleted.
        return null;
    }
}
/** So long can a hook from before a switch still wait: then its queue is thrown away (`commit_outbox.ts`). */
export const HOOK_WAITS_MS = 14 * 24 * 60 * 60 * 1000;
/**
 * The local package's place is kept, so what was recorded here can still be read in the cloud's mode. ⛔ The moment is noted only when the mode really changes:
 * what was typed since the first of two `connect --cloud` was typed in the cloud's mode. Each hook is judged by the last switch before it, so one stays for as
 * long as a hook from before the next can wait.
 *
 * ⛔ No switch to local mode was later than this one. One that says so was noted by a clock that was ahead, and from that moment on it would make every hook one
 * from local mode, for which nothing is sent (`wasLocalAt`). The commits that are still to be moved aren't moved any more then: nobody can say which of them came
 * before local mode.
 */
export function switchToCloud(home) {
    changeMode(home, (now) => {
        if (now?.mode === "cloud")
            return null;
        const { unfinished: _over, toCloudMs = [], toLocalMs, outboxOwedMs = Infinity, ...file } = now ?? {};
        const at = Date.now();
        const locals = toLocalMs?.map((one) => Math.min(one, at));
        // It was in local mode until now, so no switch to the cloud was later than the last one to local mode. 0.30.0 noted that without a look at the clock (`switchToLocal`).
        const last = locals?.at(-1) ?? at;
        const before = toCloudMs.map((one) => (one > last ? last - 1 : one));
        return { ...file, mode: "cloud", ...(outboxOwedMs > at ? {} : { outboxOwedMs }), ...(locals === undefined ? {} : { toLocalMs: locals }), toCloudMs: [...before.filter((_, i) => at - (before[i + 1] ?? at) < HOOK_WAITS_MS), at] };
    });
}
//# sourceMappingURL=mode_switch.js.map