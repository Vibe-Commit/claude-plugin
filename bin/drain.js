/**
 * THE IDLE-SESSION DRAIN, WORKER SIDE — U5c of the detached uploader (plan §3.9 "Idle drain cap", §3.3 fairness).
 *
 * A session whose last firing ran with bytes still behind (a multi-repo session at `SessionEnd`, a repo found late in a long one) has no
 * next hook of its own. The hook used to finish such sessions with the leftover of its one deadline (`drainIdleSessions`, `entry.ts`); U6
 * removes that from the hook, and this is where it lives. The worker calls `drainIdleStep` when it has no live firing to serve, so
 * **live firings always outrank the drain** and the queue is looked at again between deltas.
 *
 * ## What a step is
 * ONE delta for the first idle session that has something to send, under THAT session's writer lock (never waited for: a busy session is
 * skipped), consent re-checked by the resolver, discovery continued (`resolveTargets` with `drain: true`: ≤8 MiB and ≤8 roots per call).
 *
 * ## What bounds it
 *  - **64 MiB per worker life** (`DRAIN_CAP_BYTES`, plan §3.9, a starting value, unmeasured). Without a deadline the drain would otherwise
 *    send every idle session's backlog on the worker's first run and flood the shared-cpu VM. U8 measures the Stop-to-`capture_turns` lag.
 *  - **256 MiB per hour, across worker lives** (`DRAIN_HOUR_CAP_BYTES`, persisted per identity in `uploader.<id>.drain`). The per-life cap
 *    alone resets with every hook-spawned worker, so a machine with a large backlog and busy hooks drained without limit. Both caps are
 *    checked before a step, and within it before each target and each sub-agent file and between deltas (`mayContinue`, sticky: once it says
 *    stop, nothing else in that step goes). A seal (which loops delta after delta to the end) stops BETWEEN deltas, its ledger at its place: the
 *    rest, then the final request, go once the cap frees. So a step crosses a cap by at most one delta, never a set of files. Only drain steps
 *    are budgeted: a live firing, `finalize` and `backfill` pass none. A starting value, raised only on a prd measurement.
 *  - Sessions are served OLDEST first and a session that cannot be acted on moves to the back of the line (`rotate`), so forty unactionable
 *    records at the front cannot starve a live owed session behind them (C18 #7).
 *  - Only sessions idle for 10 minutes (`DRAIN_IDLE_MS`) and with NO unconsumed firing: a session with a firing waiting is a live session.
 *
 * ## A pass (one per worker life at least)
 * The line is LISTED ONCE when a pass begins (`DrainState.pass`, oldest first) and each step examines the next `DRAIN_EXAMINE_MAX` records
 * of it that this pass has not examined, re-reading each record from disk. A step that finds nothing to do but has records left returns
 * `scanned` (no request): the worker serves its live firings and comes back. Only a pass that examined EVERY record returns `idle`, so an
 * ended session behind forty unactionable records (including ones a skip never rotates: a session fired under ten minutes ago, one with a
 * firing of another identity waiting) is still reached in this worker life. A session the step DELIVERED for stays unexamined, so the next
 * step serves it again, as before. A session answered `held` or `later` goes to the back of the pass; when only such sessions are left, the
 * pass ends and the line is listed again, so one failing session cannot hold the rest of the line for the worker's life. The pass lives in
 * memory: a new worker life starts a new one.
 *
 * ## ⛔ Identity (plan §3.13): "a worker serves only firings of its own identity, in the idle drain as well"
 * The identity is read from the session's firing log: the last firing's `id` must be ours. A session with NO firing log is one that `backfill`
 * or `finalize` left unfinished, whose target record says whose it is (`owner`), or a LEGACY one (recorded by a hook before U6), which is served only
 * on a machine that never had a second account. Both only by a worker using the saved credential (`VIBECOMMIT_TOKEN` unset), which is the credential
 * those hooks used unless the user said otherwise. A worker running on an environment token never drains a session it cannot prove is its own.
 *
 * ## ⛔ A drain delivery is not a hook's: it stamps NO liveness (`byHook: false`, no `liveAtMs`). The old hook drain stamped "now" on
 * every idle session it touched, which kept a finished session live for a window it did not earn; that was a defect and is not carried.
 */
import { randomBytes } from "node:crypto";
import { chmodSync, closeSync, existsSync, fsyncSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, unlinkSync, utimesSync, writeSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { admitsTranscript, agentForTranscript, canonicalHookEvent, dialectFor } from "./agents/registry.js";
import { loadCredential } from "./credential.js";
import { forgetFirings, readCursor, readFirings, writtenSince } from "./firing.js";
import { HELD_ASK_MS, isHeld } from "./holds.js";
import { isWaiting } from "./post.js";
import { DRAIN_EXAMINE_MAX, DRAIN_FORGET_MS, deliverFiring, fileSize, findSubagentFiles, wait, withEndHold, writeOffOwed, } from "./hooks/entry.js";
import { claimPath, claimSessionWriter } from "./hooks/fire_lock.js";
import { DRAIN_IDLE_MS } from "./policy.js";
import { SESSION_END_EVENT } from "./hooks/session_end.js";
import { isErased } from "./erased_list.js";
import { isOlder } from "./locals_first.js";
import { wasLocalOnce } from "./mode.js";
import { packedCopyOf, sessionFileStem, sessionFiringsPath, uploaderDrainHourPath } from "./paths.js";
import { REQUEST_TIMEOUT_MS, SESSION_BEAT_MS, SESSION_LOCK_STALE_MS, closeForSeal, refusalHoldOf, refusalHolds, sealGuardAllows, sealOutcome, servesThisAccount } from "./replay.js";
import { dialectIsolates, findSubagentTranscriptsChecked, listTargetRecords, loadTargetRecord, resolveTargets, stopKeyOf, LockLostError } from "./session_targets.js";
import { scaledMs } from "./timer_scale.js";
import { fileState, gapsOf, loadSessionState, pruneDeliveredEndHold, sealIsCurrent, trimEndHold } from "./state.js";
import { isOwnRest, timesOf } from "./typed_prompts.js";
import { hadOneAccount } from "./upload_account.js";
/** Bytes the drain may send in one worker's life (plan §3.9). */
export const DRAIN_CAP_BYTES = 64 * 1024 * 1024;
/** Bytes the drain may send in any one hour, across worker lives, per identity. A starting value: raise it only on a prd measurement. */
export const DRAIN_HOUR_CAP_BYTES = 256 * 1024 * 1024;
const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
/**
 * THE HOUR FILE (`uploader.<id>.drain`): `{ v: 1, buckets: { <minute number>: <bytes> } }`, the minutes of the last hour. It FAILS CLOSED (P11):
 *  - a file that does not parse, or a v:1 file of the wrong shape, is a SPENT hour: it is rewritten as the whole cap at the current minute,
 *    so the drain pauses for an hour and then frees, never for ever;
 *  - a file of an unknown (newer) version is a SPENT hour and is NEVER rewritten, so an older capture never downgrades a newer one's file;
 *  - a minute in the FUTURE (a clock that jumped forward and was corrected) counts as the current minute and is rewritten there, so it ages
 *    out within the hour after the correction; a clock set backward still finds every minute it wrote;
 *  - every read-modify-write runs under the file's own lock (`claimPath`, the writers' one mechanism; two workers of one identity after a
 *    stale uploader lock both reach it) and writes a temp file, fsyncs it and renames it over the old one. A lock that cannot be had within
 *    `HOUR_LOCK_WAIT_MS` is a spent hour for a read; bytes already sent are then written as the whole cap (more than they were: closed).
 * Only a MISSING file is an empty hour.
 */
const HOUR_LOCK_STALE_MS = 5_000;
const HOUR_LOCK_WAIT_MS = 1_000;
/** A synchronous pause, for the lock's retry (the callers are synchronous and the writes it waits for take a millisecond). */
function pauseSync(ms) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
/** Write `data` to `path` so that it survives a crash: a temp file in the same directory, fsynced, renamed over `path`, the directory fsynced. */
function writeFileDurable(path, data) {
    const tmp = `${path}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
    try {
        const fd = openSync(tmp, "wx", 0o600);
        try {
            writeSync(fd, data);
            fsyncSync(fd);
        }
        finally {
            closeSync(fd);
        }
        chmodSync(tmp, 0o600);
        renameSync(tmp, path);
    }
    catch (error) {
        try {
            unlinkSync(tmp);
        }
        catch {
            /* nothing to clean up */
        }
        throw error;
    }
    try {
        const dir = openSync(dirname(path), "r");
        try {
            fsyncSync(dir);
        }
        finally {
            closeSync(dir);
        }
    }
    catch {
        // A directory that cannot be fsynced (some filesystems): the rename stands.
    }
}
/** How old a temp file beside the hour file must be before the next write removes it: far longer than a write takes, so never one in flight. */
const STALE_TMP_MS = 60_000;
/**
 * Remove what a crash between `writeFileDurable`'s open and its rename left beside `path` (`<path>.<pid>.<hex>.tmp`), once it is older than
 * `STALE_TMP_MS`. Called under the file's lock, after a write. Never throws: a temp file that stays costs a few bytes.
 */
function sweepStaleTmp(path, nowMs) {
    try {
        const dir = dirname(path);
        const prefix = `${basename(path)}.`;
        for (const name of readdirSync(dir)) {
            if (!name.startsWith(prefix) || !name.endsWith(".tmp"))
                continue;
            const tmp = join(dir, name);
            if (nowMs - statSync(tmp).mtimeMs > STALE_TMP_MS)
                unlinkSync(tmp);
        }
    }
    catch {
        // The next write tries again.
    }
}
/** The hour file as of `nowMs`: the minutes of the last hour, a future one counted at the current minute; or a spent hour. */
function readDrainHour(path, nowMs) {
    let text;
    try {
        text = readFileSync(path, "utf8");
    }
    catch (error) {
        return error.code === "ENOENT" ? { kind: "ok", buckets: {}, clamped: false } : { kind: "spent", mine: false };
    }
    let parsed;
    try {
        parsed = JSON.parse(text);
    }
    catch {
        return { kind: "spent", mine: true };
    }
    if (parsed === null || typeof parsed !== "object")
        return { kind: "spent", mine: true };
    if (typeof parsed.v === "number" && parsed.v > 1)
        return { kind: "spent", mine: false };
    if (parsed.v !== 1 || typeof parsed.buckets !== "object" || parsed.buckets === null || Array.isArray(parsed.buckets))
        return { kind: "spent", mine: true };
    const current = Math.floor(nowMs / MINUTE_MS);
    const oldest = Math.floor((nowMs - HOUR_MS) / MINUTE_MS);
    const buckets = {};
    let clamped = false;
    for (const [key, bytes] of Object.entries(parsed.buckets)) {
        const minute = Number(key);
        if (!Number.isSafeInteger(minute) || typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0)
            return { kind: "spent", mine: true };
        if (minute > current) {
            buckets[String(current)] = (buckets[String(current)] ?? 0) + bytes;
            clamped = true;
        }
        else if (minute > oldest && bytes > 0) {
            buckets[key] = (buckets[key] ?? 0) + bytes;
        }
    }
    return { kind: "ok", buckets, clamped };
}
/**
 * Add `bytes` (0 for a read) to the current minute, under the file's lock, and answer the hour's total (at least the cap when the hour is
 * spent). Never throws: a write that fails leaves the file as it was.
 */
function updateDrainHour(home, identity, bytes, nowMs) {
    const path = uploaderDrainHourPath(home, identity);
    const minute = String(Math.floor(nowMs / MINUTE_MS));
    const write = (buckets) => {
        try {
            mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
            writeFileDurable(path, `${JSON.stringify({ v: 1, buckets })}\n`);
        }
        catch {
            // The file stays as it was.
        }
    };
    let claim = null;
    for (const until = Date.now() + HOUR_LOCK_WAIT_MS; claim === null; pauseSync(5)) {
        try {
            mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
            claim = claimPath(`${path}.lock`, HOUR_LOCK_STALE_MS);
        }
        catch {
            claim = null;
        }
        if (claim === null && Date.now() >= until)
            break;
    }
    if (claim === null) {
        // Closed: a read is a spent hour; bytes already sent are written as the whole cap (unless a newer version owns the file).
        if (bytes > 0 && readDrainHour(path, nowMs).kind !== "spent")
            write({ [minute]: DRAIN_HOUR_CAP_BYTES });
        return DRAIN_HOUR_CAP_BYTES;
    }
    try {
        const read = readDrainHour(path, nowMs);
        if (read.kind === "spent") {
            if (read.mine)
                write({ [minute]: DRAIN_HOUR_CAP_BYTES + Math.max(0, bytes) });
            return DRAIN_HOUR_CAP_BYTES;
        }
        const buckets = read.buckets;
        if (bytes > 0)
            buckets[minute] = (buckets[minute] ?? 0) + bytes;
        if (bytes > 0 || read.clamped) {
            write(buckets);
            sweepStaleTmp(path, Date.now());
        }
        return Object.values(buckets).reduce((a, b) => a + b, 0);
    }
    finally {
        claim.release();
    }
}
/** Bytes the drain sent in the last hour, for this identity (at least the cap when the hour file says the hour is spent). */
export function drainHourBytes(home, identity, nowMs) {
    return updateDrainHour(home, identity, 0, nowMs);
}
/** Add `bytes` the drain just sent to the current minute (see the hour file above). */
export function recordDrainBytes(home, identity, bytes, nowMs) {
    if (bytes > 0)
        updateDrainHour(home, identity, bytes, nowMs);
}
/** Total bytes acknowledged across a session's ledgers: the measure of what a step moved. */
function sentBytes(cfg, targets, sessionId, subFiles) {
    let total = 0;
    for (const target of targets) {
        const state = loadSessionState(cfg.home, { repoKey: target.ledgerKey, sessionId });
        total += fileState(state, "main").sentOffset;
        for (const file of subFiles)
            total += fileState(state, file.fileKey).sentOffset;
    }
    return total;
}
/** One step that sends nothing takes no longer than this and one record. */
const DRAIN_LOOK_MS = 250;
/** Was this record looked at, or written, between then and now? */
function lookedAtSince(path, since) {
    try {
        return writtenSince(statSync(path).mtimeMs, since);
    }
    catch {
        return false;
    }
}
/** Does this session owe a firing, of any identity? Then it is live work, not idle work. */
function hasFiring(cfg, sessionId) {
    const stem = sessionFileStem(sessionId);
    return readFirings(cfg.home, stem, readCursor(cfg.home, stem).offset).firings.length > 0;
}
/** May THIS worker's credential serve this session? See the module doc. */
function ours(cfg, { sessionId, owner }) {
    const stem = sessionFileStem(sessionId);
    const last = readFirings(cfg.home, stem, 0).firings.at(-1)?.firing;
    if (last !== undefined)
        return last.id === cfg.identity;
    const token = cfg.env.VIBECOMMIT_TOKEN?.trim() ?? "";
    // No firing says whose it was: `backfill` leaves none. Its record does, and in one of an older version it can be any account this machine ever had: held.
    return token === "" && (owner === undefined ? hadOneAccount(cfg.home) : owner === cfg.identity);
}
export function openCap(cfg, record, transcript) {
    const stem = sessionFileStem(record.sessionId);
    // ⛔ THE LAST CONSUMED FIRING, never the last one in the log. The drain serves a session only while it has no unconsumed firing (`hasFiring`), but a
    // firing the hook appends after that check is unconsumed too, and a cap taken from it would let the drain send that firing's bytes unpinned and without
    // promotion; its replay would then be a no-op that promotes nothing, and the lines of its turn would be judged at the NEXT firing against the next prompt
    // (dropped). A firing is consumed when it ends at or before the cursor; the cursor is read BEFORE the log, so one the replay consumes in between only
    // makes the cap older, never newer. `sealCandidate` takes its SessionEnd from this same read.
    const consumedTo = readCursor(cfg.home, stem).offset;
    // Only a MISSING log is legacy. `readFirings` answers "none" for a log it could not read as well as for one that does not exist, so absence is asked of the file system.
    try {
        statSync(sessionFiringsPath(cfg.home, stem));
    }
    catch (error) {
        return error.code === "ENOENT" ? { kind: "legacy" } : { kind: "defer" };
    }
    const all = readFirings(cfg.home, stem, 0).firings;
    if (all.length === 0)
        return { kind: "defer" }; // a log that exists but yields no firing (unreadable, or nothing parseable) proves nothing
    const last = all.filter((f) => f.end <= consumedTo).at(-1)?.firing;
    if (last === undefined || last.id !== cfg.identity || !sameFile(last.transcript, transcript))
        return { kind: "defer" };
    return { kind: "capped", last, eof: last.eof, sub: last.sub, at: last.at, prior: last.prior };
}
/**
 * May an end hold's claim carry the drain past the cap firing's EOF? Only when what lies between is not conversation, by the seal's own guard: a hold
 * recorded by a SessionEnd that settled after a resume began can claim bytes holding the resumed prompt, and delivering through it would leave the next
 * Stop with no turn start (the loss this PR exists to stop). Such a session may be selected by passes that send nothing until its own Stop delivers and clears the hold.
 */
function holdAllowsFor(cfg, transcript, capEof, size) {
    return (claim) => sealGuardAllows(cfg, transcript, capEof, Math.min(claim, size));
}
/** The resolver accepts physical aliases of one transcript (a symlinked projects folder, `/var` and `/private/var`), so a path is compared by what it IS. */
function sameFile(a, b) {
    if (a === b)
        return true;
    try {
        return realpathSync(a) === realpathSync(b);
    }
    catch {
        return false;
    }
}
/**
 * The sizes an end hold may be cut down to (`trimEndHold`): only of files QUIET for `DRAIN_IDLE_MS`. A file written inside that may be in the middle of a
 * rewrite, short for a moment, and what is written off is never put back; its session is simply examined again.
 */
function quietSizes(transcript, subs, nowMs) {
    const sizes = new Map(subs.filter((file) => nowMs - file.mtimeMs >= DRAIN_IDLE_MS).map((file) => [file.fileKey, file.size]));
    try {
        const main = statSync(transcript);
        if (nowMs - main.mtimeMs >= DRAIN_IDLE_MS)
            sizes.set("main", main.size);
    }
    catch {
        // Gone since the checks above: `writeOffOwed` has it on the next pass.
    }
    return sizes;
}
/** One sub-agent file's ceiling under the cap: the recorded size when the firing recorded a map (a file absent from it sends nothing), else its own; raised to what the end hold claims. */
function cappedSubSize(cap, ledger, file) {
    if (cap.kind !== "capped" || cap.sub === undefined)
        return file.size;
    return Math.min(file.size, withEndHold(ledger, file.fileKey, cap.sub[file.fileKey] ?? 0));
}
/**
 * Antigravity has no event for the end of a session, and its last `Stop` says "busy" when a command was left running or a sub-agent was cut off. Its
 * session counts as over once its sub-agents have been quiet for `DRAIN_IDLE_MS` too (the caller asks the same of the main file). ⚠ One that wakes
 * after that gets the rest of its turn as a turn of its own; without this the turn would never be filed.
 */
function quietWithNoEnd(cfg, transcript, nowMs) {
    if (dialectFor(agentForTranscript(cfg.home, cfg.env, transcript)).eventNames.SessionEnd !== null)
        return false;
    const { found, listFailed } = findSubagentTranscriptsChecked(cfg.home, cfg.env, transcript, "sizes");
    return !listFailed && found.every((file) => nowMs - file.mtimeMs >= DRAIN_IDLE_MS);
}
const isSealed = (cfg, target, sessionId) => sealIsCurrent(loadSessionState(cfg.home, { repoKey: target.ledgerKey, sessionId }));
/**
 * R8 · THE DRAIN SEAL'S PRECONDITIONS. A session the worker's own seal missed: it ended (the LAST firing is a `SessionEnd`, so no resume is known to the log),
 * every live target is not yet sealed by the `state.ts` comparison (no receipt at or after the last delivery), the transcript has been quiet for
 * `DRAIN_IDLE_MS`, and the TRANSCRIPT's dialect says what grew since that firing is not a conversation (`growthAllowsSeal`). A session whose last firing is a
 * `Stop` is NOT sealed here, however long it has been idle: that is the rejected "idle seal" (D2), which would split the turn of a live session that wakes.
 * The one exception is an agent with NO event for a session's end (`quietWithNoEnd`): there, no later hook can ever close it.
 * Pure but for reads. `null` when any condition fails: the drain does what it always did.
 */
function sealCandidate(cfg, record, transcript, size, live, nowMs, cap) {
    // The ending must be a CONSUMED one (the same read as the cap): a `SessionEnd` the hook appended after `hasFiring` is not yet replayed, and sealing it
    // here would close the session through the whole file before its own replay (then a no-op) could promote anything.
    if (cap.kind !== "capped")
        return null;
    const last = cap.last;
    if (canonicalHookEvent(dialectFor(last.agent), last.event) !== SESSION_END_EVENT && !quietWithNoEnd(cfg, transcript, nowMs))
        return null;
    let modifiedAt;
    try {
        modifiedAt = statSync(transcript).mtimeMs;
    }
    catch {
        return null;
    }
    if (nowMs - modifiedAt < DRAIN_IDLE_MS)
        return null;
    if (live.every((target) => isSealed(cfg, target, record.sessionId)))
        return null;
    if (!sealGuardAllows(cfg, transcript, last.eof, size))
        return null;
    if (isOlder(cfg.home, last.at) && !isOwnRest(transcript, last.eof, size, last.at, timesOf(cfg.home, cfg.env, transcript)))
        return null;
    return { at: last.at, agent: last.agent };
}
export async function drainIdleStep(cfg, state, nowMs = Date.now) {
    if (state.bytes >= DRAIN_CAP_BYTES)
        return { kind: "idle" };
    if (drainHourBytes(cfg.home, cfg.identity, nowMs()) >= DRAIN_HOUR_CAP_BYTES)
        return { kind: "idle" };
    // The line is listed once per pass; each record is re-read below when it is examined.
    const listed = () => ({
        order: listTargetRecords(cfg.home)
            .sort((a, b) => a.mtimeMs - b.mtimeMs)
            .map(({ path, record }) => ({ path, sessionId: record.sessionId })),
        examined: new Set(),
        sentBack: new Set(),
    });
    state.pass ??= listed();
    const refusedUntil = (state.refusedUntil ??= new Map());
    for (const [path, until] of refusedUntil)
        if (until <= nowMs())
            refusedUntil.delete(path);
    const unexamined = () => state.pass.order.filter((entry) => !state.pass.examined.has(entry.path) && !refusedUntil.has(entry.path));
    let pending = unexamined();
    // All that is left of the pass is sessions it sent to the back (held, later): the pass ends here and the line is listed again, so a
    // record examined earlier in it (under ten minutes idle then, a busy writer, no targets yet) or created since is reached in this worker
    // life. A session that keeps failing is rotated last and paced by the worker's backoff, as before.
    if (pending.length > 0 && pending.every((entry) => state.pass.sentBack.has(entry.path))) {
        state.pass = listed();
        pending = unexamined();
    }
    const pass = state.pass;
    const batch = pending.slice(0, DRAIN_EXAMINE_MAX);
    // A session that failed or was held goes to the BACK of the pass, unexamined: retried after the rest (and after the worker's backoff),
    // as the rotation does across passes. A session that keeps failing keeps the pass open; the worker's backoff paces it, as before.
    const toBack = (path) => {
        pass.examined.delete(path);
        pass.sentBack.add(path);
        const at = pass.order.findIndex((entry) => entry.path === path);
        if (at !== -1)
            pass.order.push(...pass.order.splice(at, 1));
    };
    const refusedFor = (path, waitMs) => {
        refusedUntil.set(path, nowMs() + waitMs);
        toBack(path);
    };
    const moved = (bytes) => {
        state.bytes += bytes;
        recordDrainBytes(cfg.home, cfg.identity, bytes, nowMs());
    };
    const beganAt = nowMs();
    const searching = (state.searching ??= new Set());
    for (const { path, sessionId } of batch) {
        // Records that send nothing can take their time too: the live queue is looked at in between.
        if (nowMs() - beganAt >= DRAIN_LOOK_MS)
            return { kind: "scanned" };
        // Examined by this pass, unless this step delivers for it (then the next step serves it again: see the return of `delivered`).
        pass.examined.add(path);
        const record = loadTargetRecord(cfg.home, sessionId);
        if (record === null)
            continue; // forgotten or replaced since the pass began
        const now = nowMs();
        if (now - record.firedAt < DRAIN_IDLE_MS)
            continue;
        if (hasFiring(cfg, record.sessionId) || isErased(cfg.home, record.sessionId))
            continue;
        const rotate = () => {
            try {
                utimesSync(path, new Date(), new Date());
            }
            catch {
                // Ordering only.
            }
        };
        const forgetIfOld = () => {
            if (now - record.firedAt > DRAIN_FORGET_MS) {
                try {
                    rmSync(path);
                    forgetFirings(cfg.home, record.sessionId);
                }
                catch {
                    // A record we could not delete is just examined again.
                }
            }
            else {
                rotate();
            }
        };
        if (record.transcriptPath === null) {
            rotate();
            continue;
        }
        const transcript = record.transcriptPath;
        if (!ours(cfg, record)) {
            rotate();
            continue;
        }
        // C28: a dialect that cannot isolate is never owed; it delivers only the repo each turn ends in, on that turn's own firing.
        // An agent with no event for a session's end is served for ONE thing, the seal of its last turn, in the repo that turn's own firing ended in.
        const sealOnly = !dialectIsolates(cfg.home, cfg.env, transcript);
        if (sealOnly && dialectFor(agentForTranscript(cfg.home, cfg.env, transcript)).eventNames.SessionEnd !== null) {
            forgetIfOld();
            continue;
        }
        // Confinement again (`/cso` finding 1): this path was read from a record, and it reaches a read whose result is uploaded.
        if (existsSync(transcript) && !admitsTranscript(cfg.home, cfg.env, transcript)) {
            rotate();
            continue;
        }
        // `agentId` is a placeholder: the drain also serves Codex and Cursor sessions, and delivery takes the dialect and the scrubber from the
        // transcript path, not from this field (the hook drain this replaces used whichever hook happened to be running).
        const ctx = { env: cfg.env, home: cfg.home, nodeVersion: cfg.nodeVersion, ...(cfg.selfPath === undefined ? {} : { selfPath: cfg.selfPath }), agentId: "claude-code", readStdin: () => Promise.resolve("") };
        const size = fileSize(transcript);
        if (size === null && packedCopyOf(transcript) !== null) {
            // Codex packed it: nothing is lost, and `backfill` can still read it.
            forgetIfOld();
            continue;
        }
        if (size === null) {
            // The transcript is gone: what is owed becomes a gap now (`writeOffOwed`), a write, so under the session's lock, never waited for.
            const writeOff = await claimSessionWriter(cfg.home, record.sessionId, { staleAfterMs: SESSION_LOCK_STALE_MS, deadlineAtMs: 0, wait });
            if (writeOff === null) {
                rotate();
                continue;
            }
            try {
                writeOffOwed(cfg.home, record, now);
            }
            finally {
                writeOff.release();
            }
            forgetIfOld();
            continue;
        }
        // ⛔ What only waits for the account to have its repository (`holds.ts`) isn't opened on every pass: each time starts git, and there can be hundreds. Once in
        // `HELD_ASK_MS` it is, because a folder's remote can change. The record's own time says when it was last looked at.
        const notStopped = record.targets.filter((target) => record.stopped[stopKeyOf(target)] === undefined);
        // ⛔ Not while its search gets further: the account can have the repository that comes next.
        const live = !searching.has(path) && lookedAtSince(path, now - scaledMs(HELD_ASK_MS)) ? notStopped.filter((target) => !isHeld(cfg.home, target.slug, now)) : notStopped;
        const hasWaiting = live.length < notStopped.length;
        const subFiles = findSubagentFiles(ctx, transcript);
        // The cap is only for an ordinary step: a seal delivers through `closeForSeal` to the whole file, as before.
        const cap = openCap(cfg, record, transcript);
        if (cap.kind === "defer") {
            // A firing log that does not prove this session is this worker's, for this file: not served uncapped.
            rotate();
            continue;
        }
        const behindIn = (target) => {
            const ledger = loadSessionState(cfg.home, { repoKey: target.ledgerKey, sessionId: record.sessionId });
            return (ledger.endHold !== null ||
                fileState(ledger, "main").sentOffset < (cap.kind === "capped" ? Math.min(size, withEndHold(ledger, "main", cap.eof, holdAllowsFor(cfg, transcript, cap.eof, size))) : size) ||
                // Behind, or shorter than what was sent: it was replaced, and is owed from byte 0 (`deliverSubagents`).
                subFiles.some((file) => fileState(ledger, file.fileKey).sentOffset < cappedSubSize(cap, ledger, file) || file.size < fileState(ledger, file.fileKey).sentOffset));
        };
        const behind = live.some(behindIn);
        // R8: an ended session the worker's seal missed is sealed here, even when nothing is behind.
        const sealing = sealCandidate(cfg, record, transcript, size, live, now, cap);
        if (sealOnly && sealing === null) {
            // ⛔ One that waits still has its last turn to close, and only its record knows of it.
            if (!hasWaiting)
                forgetIfOld();
            continue;
        }
        if (!behind && (record.settled || hasWaiting) && sealing === null) {
            if (!hasWaiting)
                rotate();
            continue;
        }
        const claim = await claimSessionWriter(cfg.home, record.sessionId, { staleAfterMs: SESSION_LOCK_STALE_MS, deadlineAtMs: 0, wait });
        if (claim === null) {
            rotate();
            continue;
        }
        // ⛔ UNDER THE SESSION'S LOCK, LOOK AGAIN: a firing the hook appended since the checks above is unconsumed (the replay takes this same lock), and a cap
        // or a seal decided from the earlier reads could send its bytes ahead of its own replay. Anything not provably settled goes to the back of the line.
        let lockedCap = cap;
        let sealingNow = sealing;
        if (hasFiring(cfg, record.sessionId)) {
            claim.release();
            rotate();
            continue;
        }
        lockedCap = openCap(cfg, record, transcript);
        if (lockedCap.kind === "defer") {
            claim.release();
            rotate();
            continue;
        }
        sealingNow = sealCandidate(cfg, record, transcript, size, live, now, lockedCap);
        if (sealOnly && sealingNow === null) {
            claim.release();
            rotate();
            continue;
        }
        const lockedEof = lockedCap.kind === "capped" ? Math.min(size, lockedCap.eof) : size;
        const startedAt = nowMs();
        // The lock goes stale in four beats, not in a request timeout: a timer keeps it alive through a long request (as `replayStep`'s does).
        const beat = setInterval(() => claim.refresh(), SESSION_BEAT_MS);
        beat.unref();
        try {
            const load = loadCredential({ env: cfg.env, home: cfg.home });
            if (load.kind !== "ok" || !servesThisAccount(cfg, load.credential))
                return { kind: "fatal", elapsedMs: 0 };
            const heartbeat = () => claim.refresh();
            let resolution;
            try {
                resolution = resolveTargets({
                    home: cfg.home,
                    env: cfg.env,
                    sessionId: record.sessionId,
                    transcriptPath: transcript,
                    turnEndCwd: sealOnly && lockedCap.kind === "capped" ? lockedCap.last.cwd : null,
                    mode: "turn",
                    nowMs: nowMs(),
                    drain: true,
                    heartbeat,
                });
            }
            catch (error) {
                if (error instanceof LockLostError)
                    continue;
                throw error;
            }
            // One in which nothing is chosen so far goes on with the next pass.
            if (resolution.gotFurther && resolution.targets.length > 0)
                searching.add(path);
            else
                searching.delete(path);
            if (resolution.targets.length === 0) {
                rotate();
                continue;
            }
            // Asked again of the copies that may go NOW: one whose repository the person excluded stays unsealed for good, and it closed the others on every pass.
            if (sealingNow !== null)
                sealingNow = sealCandidate(cfg, record, transcript, size, resolution.targets, now, lockedCap);
            if (sealOnly && sealingNow === null) {
                rotate();
                continue;
            }
            const input = { sessionId: record.sessionId, transcriptPath: transcript, cwd: "", eventName: "Stop" };
            const subs = findSubagentFiles(ctx, transcript);
            // Counted before anything below can give bytes up: the trim, the seal and the ordinary step.
            const targets = resolution.targets;
            const holes = () => targets.reduce((sum, target) => sum + gapsOf(cfg.home, { repoKey: target.ledgerKey, sessionId: record.sessionId }), 0);
            const holesBefore = holes();
            const delivered = (bytes) => ({ kind: "delivered", bytes, elapsedMs: nowMs() - startedAt, ...(holes() > holesBefore ? { wroteOff: true } : {}) });
            // What a hold claims past the end of its file can never be sent: written off here, ahead of the seal and the ordinary step alike.
            if (heartbeat()) {
                const sizes = quietSizes(transcript, findSubagentFiles(ctx, transcript, "sizes"), now);
                for (const target of resolution.targets)
                    trimEndHold(cfg.home, { repoKey: target.ledgerKey, sessionId: record.sessionId }, sizes);
            }
            const before = sentBytes(cfg, resolution.targets, record.sessionId, subs);
            // Both caps, counting what this step has moved so far (recorded once the step ends): asked before each target and delegated file and between
            // deltas, in a seal and in an ordinary step alike, and sticky beneath (`stickyBudget`). So a step crosses a cap by at most one delta.
            const withinCaps = () => {
                const sent = Math.max(0, sentBytes(cfg, resolution.targets, record.sessionId, subs) - before);
                return state.bytes + sent < DRAIN_CAP_BYTES && drainHourBytes(cfg.home, cfg.identity, nowMs()) + sent < DRAIN_HOUR_CAP_BYTES;
            };
            // A session from local mode, in a repository that was chosen after it went on: its first part goes from there, with its commits.
            let only = null;
            if (wasLocalOnce(cfg.home)) {
                const hook = lockedCap.kind === "capped" ? { at: lockedCap.at, event: canonicalHookEvent(dialectFor(lockedCap.last.agent), lockedCap.last.event), main: lockedCap.eof, rest: sealingNow === null ? lockedCap.eof : size, sub: lockedCap.sub } : null;
                const { localPartFirst } = await import("./history_first.js");
                const first = await localPartFirst({ home: cfg.home, env: cfg.env, url: cfg.url, credential: load.credential, sessionId: record.sessionId, transcript, targets: resolution.targets, agent: agentForTranscript(cfg.home, cfg.env, transcript), timeoutMs: cfg.requestTimeoutMs ?? REQUEST_TIMEOUT_MS, heartbeat, hook });
                if (first?.kind === "some") {
                    resolution = { ...resolution, targets: resolution.targets.filter(({ ledgerKey }) => !first.waits.has(ledgerKey) && !first.held.has(ledgerKey)) };
                    only = first.only?.sub ?? null;
                    if (resolution.targets.length === 0) {
                        rotate();
                        continue;
                    }
                }
                if (first?.kind === "lost")
                    continue;
                if (first?.kind === "later") {
                    rotate();
                    if (first.held === true)
                        continue;
                    toBack(path);
                    return { kind: "later", session: record.sessionId, elapsedMs: nowMs() - startedAt, ...(first.retryAfterMs === undefined ? {} : { retryAfterMs: first.retryAfterMs }) };
                }
            }
            if (sealingNow !== null) {
                // `closeSession(seal)` IN PLACE OF `deliverFiring`: the `final` rides the delivery that clears any debt (bytes behind, a repo approved after the session
                // ended, a `never` or thrown skip), sub-agent streams first, the commits pinned to the end firing's time. The resolver ran first, so a withdrawn grant
                // made no request. A step is one session; the rest of the line waits for the next step.
                let unacknowledged = false;
                let requested = false;
                let paused = false;
                // The soonest a refused target may be asked again. The others are still sealed.
                let refusedMs;
                for (const target of resolution.targets) {
                    // Closed, with nothing to add: another copy of the session is what is still open.
                    if (isSealed(cfg, target, record.sessionId) && !behindIn(target))
                        continue;
                    const closed = await closeForSeal({
                        cfg,
                        target,
                        resolution,
                        sessionId: record.sessionId,
                        transcript,
                        size,
                        at: sealingNow.at,
                        cwd: "",
                        agent: sealingNow.agent,
                        credential: load.credential,
                        allowNeverCaptured: true,
                        heartbeat,
                        mayContinue: withinCaps,
                    });
                    if (closed.kind === "paused") {
                        // A cap is reached between deltas: what went is counted below, the rest and the final wait for the cap to free.
                        paused = true;
                        break;
                    }
                    if (closed.kind === "unacknowledged") {
                        unacknowledged = true;
                        requested = true;
                        continue;
                    }
                    const refusal = refusalHoldOf(closed);
                    if (refusal !== null) {
                        refusedMs = Math.min(refusedMs ?? Infinity, refusal);
                        continue;
                    }
                    const o = sealOutcome(closed);
                    if (o === null)
                        continue;
                    if (o.kind === "sealed") {
                        requested = true;
                        continue;
                    }
                    if (o.kind === "fatal")
                        return { kind: "fatal", elapsedMs: nowMs() - startedAt };
                    if (o.kind === "lost")
                        break;
                    // later, or a read/write failure: to the back of the line, retried on the worker's backoff.
                    rotate();
                    toBack(path);
                    return { kind: "later", session: record.sessionId, elapsedMs: nowMs() - startedAt, ...(o.kind === "later" && o.retryAfterMs !== undefined ? { retryAfterMs: o.retryAfterMs } : {}) };
                }
                const movedBySeal = Math.max(0, sentBytes(cfg, resolution.targets, record.sessionId, subs) - before);
                moved(movedBySeal);
                // A15: always to the back. A server that does not acknowledge leaves the condition true for ever; the worker backs the drain off, so it does not spin.
                rotate();
                if (paused)
                    return movedBySeal > 0 ? delivered(movedBySeal) : { kind: "idle" };
                if (refusedMs !== undefined) {
                    refusedFor(path, refusedMs);
                    // What did move is what this step reports: it may have written bytes off. The session still waits for its refused range.
                    return movedBySeal > 0 ? delivered(movedBySeal) : { kind: "refused", session: record.sessionId, elapsedMs: nowMs() - startedAt };
                }
                if (unacknowledged) {
                    toBack(path);
                    return { kind: "held", session: record.sessionId, elapsedMs: nowMs() - startedAt };
                }
                if (requested)
                    return delivered(movedBySeal);
                continue;
            }
            const results = await deliverFiring({
                ctx,
                input,
                url: cfg.url,
                credential: load.credential,
                resolution,
                eof: lockedEof,
                event: null,
                isSessionEnd: false,
                pace: { kind: "unbounded", timeoutMs: cfg.requestTimeoutMs ?? REQUEST_TIMEOUT_MS },
                // R9: a drain delivery leaves the end mark standing: it proves nothing about whether the session ended, and `status` must keep naming one the seal could not close.
                keepEndMark: true,
                // ⛔ NOTHING PAST THE LAST FIRING, and its replay continued: see `openCap`. Promotion and the spool are pinned to that firing (`pin`), so the lines
                // observed after it wait for the session's own next hook, which judges them against a turn start it can still see. A session with NO firing log
                // (legacy) gets exactly what it always got: the file's whole size, and unpinned promotion.
                ...(lockedCap.kind === "capped"
                    ? {
                        eofIsCeiling: true,
                        pin: { at: lockedCap.at, prior: lockedCap.prior },
                        holdAllows: only !== null ? () => false : holdAllowsFor(cfg, transcript, lockedCap.eof, size),
                        ...(only !== null ? { subCap: only } : lockedCap.sub === undefined ? {} : { subCap: lockedCap.sub }),
                    }
                    : {}),
                heartbeat,
                // An ordinary step owes the caps too: each sub-agent file, then the main delta, each asks first (LOW-A: it used to send every owed file).
                mayContinue: withinCaps,
            });
            const lost = results.some((r) => r.reason.kind === "lock-lost");
            if (!lost)
                for (const target of resolution.targets)
                    pruneDeliveredEndHold(cfg.home, { repoKey: target.ledgerKey, sessionId: record.sessionId });
            const delta = Math.max(0, sentBytes(cfg, resolution.targets, record.sessionId, subs) - before);
            moved(delta);
            // The session is another writer's now: nothing more is written for it.
            if (lost)
                continue;
            const deliveries = results.flatMap((r) => [r.delivery, ...r.subagents.deliveries]);
            if (results.some((r) => r.reason.kind === "fatal") || deliveries.some((d) => d.kind === "attempted" && d.disposition === "fatal")) {
                return { kind: "fatal", elapsedMs: nowMs() - startedAt };
            }
            const refusals = refusalHolds(deliveries);
            if (deliveries.some((d) => d.kind === "attempted" && d.disposition === "later" && d.refusalHeld !== true && !isWaiting(d))) {
                // To the back of the line: a session that keeps failing must not stand in front of the ones behind it.
                rotate();
                toBack(path);
                const waits = deliveries.flatMap((d) => (d.kind === "attempted" && d.disposition === "later" && d.refusalHeld !== true && d.retryAfterMs !== undefined ? [d.retryAfterMs] : []));
                return { kind: "later", session: record.sessionId, elapsedMs: nowMs() - startedAt, ...(waits.length === 0 ? {} : { retryAfterMs: Math.max(...waits) }) };
            }
            if (delta > 0) {
                // Served again by the next step until it has nothing left (it is then examined like any other record). A refused stream of it asks for nothing until it is due.
                pass.examined.delete(path);
                return delivered(delta);
            }
            if (refusals !== null) {
                rotate();
                refusedFor(path, refusals);
                return { kind: "refused", session: record.sessionId, elapsedMs: nowMs() - startedAt };
            }
            // Nothing moved and nothing failed. If a request WAS made, the server held this session (403 capture_not_approved): rotate it to the back
            // and RETURN, so one step is one request (F2a: the old loop went on to the next held session inside the same step, up to
            // DRAIN_EXAMINE_MAX back-to-back requests, re-sent on every worker life). If nothing was sent at all, move on without cost.
            // What waits for the account to have its repository (`holds.ts`) asked nothing, and nobody else has to wait for it.
            rotate();
            if (deliveries.some((d) => d.kind === "attempted" && d.held !== true)) {
                toBack(path);
                return { kind: "held", session: record.sessionId, elapsedMs: nowMs() - startedAt };
            }
        }
        finally {
            clearInterval(beat);
            claim.release();
            if (searching.has(path))
                pass.examined.delete(path);
        }
    }
    if (pending.length > batch.length || batch.some(({ path }) => searching.has(path)))
        return { kind: "scanned" };
    // Every record of this pass is examined or waiting out a refusal: the next step lists the line again.
    state.pass = undefined;
    return refusedUntil.size === 0 ? { kind: "idle" } : { kind: "idle", waitMs: Math.max(0, Math.min(...refusedUntil.values()) - nowMs()) };
}
//# sourceMappingURL=drain.js.map