/**
 * THE MACHINE LOCK for what a revocation and a grants reply both change.
 *
 * `off`, a picker removal, an account switch (the save of a credential) and the application of a grants reply each change the same few things on this machine: the line keys, the wanted
 * list, the queued commit records and the observed shas, the account state. They take this one lock, so a reply that was read before a revocation cannot be written after it, and a reply
 * made with a credential that has since been replaced cannot be written at all (`grants_apply.ts` checks both under the lock).
 *
 * A holder does only file I/O under it, so it is held for milliseconds; a lock older than {@link LOCK_STALE_MS} belongs to a process that died. A waiter sleeps in small steps up to its own
 * bound: a hook's is short and its reply is simply dropped when the lock stays busy (the next hook asks again); a revocation waits longer and then goes on without it, because turning a
 * repository off must never fail.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { claimPath } from "./hooks/fire_lock.js";
import { stateDir } from "./paths.js";
export const LOCK_STALE_MS = 15_000;
const STEP_MS = 10;
function lockPath(home) {
    return join(stateDir(home), "machine.lock");
}
function pause(ms) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
/** Run `fn` holding the lock, waiting at most `waitMs` for it. `busy` when it could not be had. `fn` is synchronous; a throw releases the lock and propagates. */
export function withMachineLock(home, waitMs, fn) {
    try {
        mkdirSync(stateDir(home), { recursive: true, mode: 0o700 });
    }
    catch {
        return { kind: "busy" };
    }
    const until = Date.now() + waitMs;
    for (;;) {
        const claim = claimPath(lockPath(home), LOCK_STALE_MS);
        if (claim !== null) {
            try {
                return { kind: "ran", value: fn() };
            }
            finally {
                claim.release();
            }
        }
        if (Date.now() >= until)
            return { kind: "busy" };
        pause(STEP_MS);
    }
}
/** Run `fn` under the lock, and without it when it stays busy for `waitMs`: for a revocation, which must happen. */
export function withMachineLockOrProceed(home, waitMs, fn) {
    const locked = withMachineLock(home, waitMs, fn);
    return locked.kind === "ran" ? locked.value : fn();
}
//# sourceMappingURL=machine_lock.js.map