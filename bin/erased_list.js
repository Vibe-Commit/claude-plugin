/**
 * THE SESSIONS ERASED ON THIS COMPUTER: their IDs, one on each line, and nothing else. It is there in both modes and survives everything but a person's own
 * hand, so what was erased stays erased whichever way it could come back: a retry, an import, an upload after a move, a session that is still running.
 *
 * ⛔ A list that is there and can't be read is not an empty one. Nothing is sent then.
 *
 * Beside it is a second one of the same form (`deletedPath`): the sessions whose records from local mode were deleted all together (`delete_local.ts`). Local mode
 * can record those again, and somebody who names one can upload it. By itself nothing of them is uploaded (`isDeletedFromLocal`).
 */
import { chmodSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { claimPath } from "./hooks/fire_lock.js";
import { deletedPath, machineDir } from "./mode.js";
export const erasedPath = (home) => join(machineDir(home), "erased-sessions");
export { deletedPath };
export function readErased(home, path = erasedPath(home)) {
    try {
        return new Set(readFileSync(path, "utf8").split("\n").filter((id) => id !== ""));
    }
    catch (error) {
        return error.code === "ENOENT" ? new Set() : "unreadable";
    }
}
/** When the list of deleted sessions was last changed. What came before that, came before a delete. Infinity: there is no list yet. Null: nobody can say. */
export function deletedLastAt(home) {
    try {
        return statSync(deletedPath(home), { throwIfNoEntry: false })?.mtimeMs ?? Infinity;
    }
    catch {
        return null;
    }
}
/** Whether nothing of this session may be sent. */
export function isErased(home, sessionId) {
    const list = readErased(home);
    return list === "unreadable" || list.has(sessionId);
}
const ID = /^[^\s]{1,200}$/;
const LOCK_STALE_MS = 15_000;
const LOCK_WAIT_MS = 2_000;
const LOCK_STEP_MS = 10;
/** ⛔ One lock beside the list, for both modes: they have folders of their own and this list together. Without it the list stays as it is, and the caller says so. */
function withListLock(path, change) {
    for (const until = Date.now() + LOCK_WAIT_MS;; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, LOCK_STEP_MS)) {
        const claim = claimPath(`${path}.lock`, LOCK_STALE_MS);
        if (claim !== null) {
            try {
                return change();
            }
            finally {
                claim.release();
            }
        }
        if (Date.now() >= until)
            return false;
    }
}
/** False when the list could not be changed: then the erase itself must not be asked for either. */
export function changeErased(home, change, path = erasedPath(home)) {
    const add = (change.add ?? []).filter((id) => ID.test(id));
    const remove = new Set(change.remove ?? []);
    if (add.length === 0 && remove.size === 0)
        return true;
    try {
        mkdirSync(machineDir(home), { recursive: true, mode: 0o700 });
        chmodSync(machineDir(home), 0o700);
    }
    catch {
        return false;
    }
    return withListLock(path, () => {
        const before = readErased(home, path);
        if (before === "unreadable")
            return false;
        const after = new Set([...[...before].filter((id) => !remove.has(id)), ...add]);
        if (after.size === before.size && [...after].every((id) => before.has(id)))
            return true;
        try {
            writeFileAtomic(path, [...after].map((id) => `${id}\n`).join(""), 0o600);
            return true;
        }
        catch {
            return false;
        }
    });
}
//# sourceMappingURL=erased_list.js.map