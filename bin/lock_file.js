/**
 * One file lock: taken by whoever puts its file there first, dated by its holder, and taken over once it is stale. Who waits for which lock, and for how long,
 * is `hooks/fire_lock.ts`'s.
 *
 * A LEAF: every process loads it first, with the mode (`mode_switch.ts`).
 */
import { closeSync, linkSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
/**
 * Take the lock at `path` or report that a live holder has it. `staleAfterMs` is how old a lock may be before it is presumed
 * to belong to a dead process and is reclaimed (exactly once, see the comment inside). `pid`: whose it is, when somebody takes it for a process it has started.
 */
export function claimPath(path, staleAfterMs, pid = process.pid) {
    // ⛔ THE HOLDER WRITES ITS OWN STALENESS BOUND INTO THE LOCK (C18 #2). A contender used to judge a lock by ITS OWN timeout, so a hook
    // (budget ~7 s) could unlink the live 60 s lock of `finalize`, and two writers then ran at once. Now a contender honours the value
    // the holder stamped; only a lock with none (written by an older client) falls back to the contender's own.
    const nonce = randomBytes(8).toString("hex");
    const mine = JSON.stringify({
        pid,
        at: Date.now(),
        staleAfterMs,
        nonce,
    });
    if (!publish(path, mine)) {
        // Taken. Is the holder alive, or did one die mid-flight?
        const held = heldLock(path);
        if (held !== null && held !== "gone" && Date.now() - held.at <= (held.staleAfterMs ?? staleAfterMs))
            return null;
        // ⚠ Stale (or undatable, which means it was not written by this code).
        // Remove and try EXACTLY ONCE more: if a third process wins that race, it is
        // a live holder and bowing out is the correct answer anyway.
        // ⛔ Let go since `publish` failed, it is only tried once more: what lies there by now is somebody's new lock, and removing that would let two in.
        if (held !== "gone") {
            try {
                unlinkSync(path);
            }
            catch {
                // Someone else reclaimed it first — they are now the live holder.
                return null;
            }
        }
        if (!publish(path, mine))
            return null;
    }
    return holdsAs(path, nonce);
}
/** The lock somebody took for this process (`pid` above), as it lies there: ⛔ taken anew, there would be a moment without one. Null: it isn't ours. */
export function claimHeldForUs(path) {
    try {
        const { pid, nonce } = JSON.parse(readFileSync(path, "utf8"));
        return pid === process.pid && typeof nonce === "string" ? holdsAs(path, nonce) : null;
    }
    catch {
        return null;
    }
}
function holdsAs(path, nonce) {
    // THE NONCE IS THE LOCK'S IDENTITY (C25): `refresh` rewrites `at` and nothing else, so "is it still ours?" is "does the file carry our
    // nonce?", never "is it byte-for-byte what we wrote?".
    const isOurs = () => {
        try {
            const parsed = JSON.parse(readFileSync(path, "utf8"));
            return parsed !== null && typeof parsed === "object" && parsed.nonce === nonce ? { parsed } : null;
        }
        catch {
            return null;
        }
    };
    let released = false;
    let lost = false;
    return {
        release: () => {
            if (released)
                return;
            released = true;
            try {
                // ⛔ ONLY IF STILL OURS. A stale reclaim may have handed this path to
                // another process while we were running; deleting it then would drop
                // THEIR lock and re-admit the double-send.
                if (isOurs() !== null)
                    unlinkSync(path);
            }
            catch {
                // Already gone, or unreadable. Either way there is nothing of ours left.
            }
        },
        refresh: () => {
            if (released || lost)
                return false;
            try {
                // ⛔ Only a lock that still carries OUR nonce is re-stamped. A reclaimed lock holds another holder's, and writing over it
                // would hand the session to two writers again.
                const held = isOurs();
                if (held === null) {
                    lost = true;
                    return false;
                }
                const next = JSON.stringify({ ...held.parsed, at: Date.now() });
                // Replace atomically (the stamp is complete before it is visible, as `publish` insists): a contender reading mid-write
                // must see the old stamp or the new one, never an empty file it would treat as stale. The check-then-rename window is
                // only exploitable by a contender that finds the lock STALE inside it, which a holder that beats within its bound
                // never is.
                const staging = `${path}.${process.pid}.${randomBytes(6).toString("hex")}`;
                const fd = openSync(staging, "wx", 0o600);
                try {
                    writeFileSync(fd, next);
                }
                finally {
                    closeSync(fd);
                }
                try {
                    renameSync(staging, path);
                }
                catch (error) {
                    try {
                        unlinkSync(staging);
                    }
                    catch {
                        // Ours alone.
                    }
                    throw error;
                }
                return true;
            }
            catch {
                // Unreadable or unwritable: ownership cannot be shown, so the holder stops (fail closed).
                lost = true;
                return false;
            }
        },
    };
}
/** Has somebody this lock, and shown a sign of life since `staleAfterMs`? */
export function lockIsHeld(path, staleAfterMs, nowMs = Date.now()) {
    const held = heldLock(path);
    return held !== null && held !== "gone" && nowMs - held.at <= (held.staleAfterMs ?? staleAfterMs);
}
/**
 * Create the lock atomically, contents first.
 *
 * ⛔ **WRITE FIRST, PUBLISH SECOND — and `oauth/lock.ts` paid for this lesson
 * with a measured bug.** `openSync(path, "wx")` then `writeFileSync` creates the
 * lock EMPTY and fills it a moment later; in that window a second process reads
 * a zero-byte file, cannot date it, treats it as stale and reclaims a lock that
 * was just taken. `link()` is atomic and fails with `EEXIST`, and the staging
 * file already holds the full stamp before the link publishes it.
 */
function publish(path, contents) {
    const staging = `${path}.${process.pid}.${randomBytes(6).toString("hex")}`;
    try {
        mkdirSync(join(path, ".."), { recursive: true, mode: 0o700 });
        // `wx` on the staging file also refuses to follow a symlink.
        const fd = openSync(staging, "wx", 0o600);
        try {
            writeFileSync(fd, contents);
        }
        finally {
            closeSync(fd);
        }
    }
    catch {
        return false;
    }
    try {
        linkSync(staging, path);
        return true;
    }
    catch {
        return false;
    }
    finally {
        try {
            unlinkSync(staging);
        }
        catch {
            // The staging file is ours alone; a failure to clean it up is not a
            // failure to lock, and the hook contract forbids saying anything.
        }
    }
}
/** The longest a holder's own bound is believed: a corrupt or hostile value must not wedge a lock for good. */
const MAX_HOLDER_STALE_MS = 10 * 60_000;
/** When the lock on disk was taken and how long its holder said it may be held, `null` if it cannot be dated, or "gone" if there is none. */
function heldLock(path) {
    try {
        const parsed = JSON.parse(readFileSync(path, "utf8"));
        if (typeof parsed.at !== "number")
            return null;
        const bound = parsed.staleAfterMs;
        const own = typeof bound === "number" && Number.isFinite(bound) && bound > 0 ? Math.min(bound, MAX_HOLDER_STALE_MS) : null;
        return { at: parsed.at, staleAfterMs: own };
    }
    catch (error) {
        return error.code === "ENOENT" ? "gone" : null;
    }
}
//# sourceMappingURL=lock_file.js.map