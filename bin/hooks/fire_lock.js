/**
 * The file locks under every writer: `claimPath` (the one mechanism), the session writer lock and the upload worker's lock.
 *
 * ## ⛔ WHAT USED TO BE HERE, AND WHY IT IS GONE (U6)
 * Until U6 the HOOK held a lock per firing `(repo, session, event)` (`claimFiring`, `CR-195`/U4, D205). The defect it guarded: Cursor reads the user-level
 * `~/.claude/settings.json` (`isClaudeCodeHooksEnabled()` defaults to ON) and maps `Stop`/`SessionEnd`/`PreCompact` onto its own events, so ONE Cursor event
 * fired our binary TWICE, and two processes then raced on one session state file: both read the same `sentOffset`, both sent the same span, both
 * reached `dropSpooled`, which truncates the spool by LINES CONSUMED. Dropping the same lines twice discards commits that were never sent, and
 * `capture_commits` rows cannot be retracted. The hook no longer sends or touches that state: it appends a firing line (one `O_APPEND` write, so two
 * hooks interleave whole lines) and the worker replays each firing alone, in order, under the session's writer lock; a duplicate firing is a
 * no-op by the pin (trap 1). The per-firing key and its loser-bows-out rule had nothing left to protect and were removed with the code that used them.
 *
 * ## What is here
 *  - `claimPath`, from `lock_file.ts`: take the lock at a path or report a live holder. The holder writes its own staleness bound into the lock (C18 #2), beats
 *    it (`refresh`, C25) and releases only a lock that still carries its nonce.
 *  - `claimSessionWriter`: ONE writer per session (O5), whichever repo the writer stands in. The loser WAITS (spent out of its own deadline).
 *  - `claimUploader` / `uploaderAlive`: one worker per machine and identity (D4); the hook only READS the lock.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { claimPath, lockIsHeld } from "../lock_file.js";
import { sessionFileStem, targetsDir, uploaderLockPath } from "../paths.js";
export { claimPath, lockIsHeld } from "../lock_file.js";
/** How much longer than the budget a lock may sit before anyone may reclaim it. */
export const STALE_MARGIN_MS = 2_000;
/** Where a session's ONE writer lock lives (O5): beside its target record, keyed by the session id alone. */
export function sessionWriterLockPath(home, sessionId) {
    return join(targetsDir(home), `${sessionFileStem(sessionId)}.writer.lock`);
}
/**
 * ⛔ THE ONE LOCK PER SESSION (O5, any-folder capture): serialises every writer of a session's target record, ledgers and
 * spools: every hook event, `finalize` and `backfill`, whichever repo each is standing in.
 *
 * The loser WAITS: it asks "is another writer touching this session right now?", and a worker's replay of one firing and a `finalize` or
 * `backfill` are different work that must not interleave on one record. The wait is spent out of the CALLER'S OWN budget:
 * it polls until `deadlineAtMs` and then gives up with `null`, and the bytes it did not send ride the next firing (or the idle
 * drain). A waiter never holds the watchdog hostage: `wait` is the caller's awaitable timer, not a blocking sleep.
 *
 * `staleAfterMs` is the age after which a lock is presumed to belong to a dead process: a hook passes its budget plus the
 * margin (a healthy holder is ended by its watchdog at the budget), an interactive verb its own ceiling.
 */
export async function claimSessionWriter(home, sessionId, options) {
    const path = sessionWriterLockPath(home, sessionId);
    for (;;) {
        const claim = claimPath(path, options.staleAfterMs);
        if (claim !== null)
            return claim;
        if (Date.now() >= options.deadlineAtMs)
            return null;
        await options.wait(WRITER_POLL_MS);
    }
}
/**
 * U5 — THE UPLOAD WORKER'S LOCK: one worker per machine and identity (D4). Its holder writes its own staleness bound and beats from a TIMER
 * (`UPLOADER_BEAT_MS`), so a worker that is alive is never judged dead however long one request runs, and a dead one goes stale within
 * `UPLOADER_STALE_MS`. The loser of the claim exits: someone else is serving the queue.
 */
export function claimUploader(home, identity) {
    return claimPath(uploaderLockPath(home, identity), UPLOADER_STALE_MS);
}
/** How often the worker re-stamps its lock. */
export const UPLOADER_BEAT_MS = 15_000;
/** Age after which an unbeaten worker lock is presumed to belong to a dead process: four missed beats. */
export const UPLOADER_STALE_MS = 4 * UPLOADER_BEAT_MS;
/**
 * U5 — IS A WORKER ALIVE FOR THIS IDENTITY? A read, never a claim: the hook asks this before it spawns and must not take, wait for or
 * remove a lock. A lock that cannot be read or dated reads as "no worker", which at worst spawns one that then loses the claim and exits.
 */
export function uploaderAlive(home, identity, nowMs = Date.now()) {
    return lockIsHeld(uploaderLockPath(home, identity), UPLOADER_STALE_MS, nowMs);
}
/** How often a waiting writer retries. Short against any budget, long against the cost of a failed `link()`. */
const WRITER_POLL_MS = 20;
/** The process that has this lock, when it can be told. Null: no lock, or not one of ours. */
export function lockHolder(path) {
    try {
        const { pid } = JSON.parse(readFileSync(path, "utf8"));
        return typeof pid === "number" && pid > 0 ? pid : null;
    }
    catch {
        return null;
    }
}
export function isRunning(pid) {
    try {
        process.kill(pid, 0);
        return true;
    }
    catch (error) {
        return error.code === "EPERM";
    }
}
//# sourceMappingURL=fire_lock.js.map