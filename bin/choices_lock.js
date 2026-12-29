/**
 * ONE COMMAND AFTER THE OTHER CHANGES WHAT WAS CHOSEN: `grants.json`, `projects.json` and `folders.json`. Each is read, changed and written back whole, so a
 * `connect` that had read one just before an `off` wrote it back afterwards without the `off`, and the repository was recorded on.
 *
 * ⛔ Only commands take this lock. A hook reads these files and never asks for it: a write replaces the whole file at once, so a hook sees it as it was before or after.
 *
 * It is held for the reading and writing of one file. A command waits for it at most {@link WAIT_MS}, and that is longer than a lock of a process that died is believed.
 * ⛔ Without the lock the change is made all the same, because turning something off must never fail. Then what it turned off is looked at again a moment later, and turned
 * off once more if another command wrote over it. What it turned on is written once: somebody can have turned that off by then, and that is the later choice.
 *
 * Taken inside the machine lock at times (`grants_sync.ts`), never the other way round.
 */
import { existsSync, readFileSync, rmSync } from "node:fs";
import { claimPath } from "./lock_file.js";
import { choicesLockPath } from "./paths.js";
const STALE_MS = 2_000;
const WAIT_MS = 3_000;
const STEP_MS = 5;
/** Two computers that share a home don't agree on the time to the millisecond. */
const LATER_MS = 1_000;
/** The date of a lock from later says nothing. A living command has let go long before this, so the same lock after so long, by our own count, is a dead one's. */
const SAME_FOR_MS = 500;
/** Longer than another command takes from its reading to its writing. */
const LOOK_AGAIN_MS = 100;
const LOOKS = 3;
/** So often a command starts again because another took its place. It held the lock for longer than a dead one's is believed each time: the computer slept, or the drive hung. */
const STARTS_AGAIN = 3;
/** So many tries in a row at a lock that nobody has: it can't be made here, in a folder that only the administrator may write to, for example. */
const NOBODY_HAS_IT = 10;
function pause(ms) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
/** Whose lock it is, if it is dated later than now: the clock was set back since, or another computer's is ahead. Null: it isn't. */
function fromLater(path) {
    try {
        const { at, nonce } = JSON.parse(readFileSync(path, "utf8"));
        return typeof at === "number" && at - Date.now() > LATER_MS ? String(nonce) : null;
    }
    catch {
        return null;
    }
}
function take(home, until) {
    const path = choicesLockPath(home);
    let seen = null;
    for (let free = 0;;) {
        const lock = claimPath(path, STALE_MS);
        if (lock !== null || Date.now() >= until)
            return lock;
        const whose = fromLater(path);
        if (whose === null)
            seen = null;
        else if (seen?.whose !== whose)
            seen = { whose, since: performance.now() };
        else if (performance.now() - seen.since > SAME_FOR_MS)
            rmSync(path, { force: true });
        free = existsSync(path) ? 0 : free + 1;
        if (free >= NOBODY_HAS_IT)
            return null;
        pause(STEP_MS);
    }
}
/** `work` reads the file and says how it should be. It can be asked more than once, each time for what is there by then. Its throw goes on to the caller. */
export function inTurn(home, work, waitMs = WAIT_MS) {
    let startsLeft = STARTS_AGAIN;
    for (;;) {
        const lock = take(home, Date.now() + waitMs);
        try {
            const { value, write, offAgain } = work();
            const isOurs = lock !== null && lock.refresh();
            // Held up for so long that another command took this one's place: what was read may be old. ⛔ However long that was, with a wait of its own each time.
            if (lock !== null && !isOurs && startsLeft > 0) {
                startsLeft -= 1;
                continue;
            }
            write();
            if (isOurs || offAgain === undefined)
                return value;
            for (let looks = 0; looks < LOOKS; looks += 1) {
                pause(LOOK_AGAIN_MS);
                if (!offAgain())
                    break;
            }
            return value;
        }
        finally {
            lock?.release();
        }
    }
}
//# sourceMappingURL=choices_lock.js.map