/**
 * Where the failure policy's decisions are remembered — CR-018.
 *
 * `policy.ts` decides; this module persists. The split is what keeps every
 * classification and both backlog caps testable without a filesystem.
 *
 * ## The binding key — `CR-017d`
 *
 * `(repoKey, sessionId)`, and the repo half is REQUIRED. `CR-018` shipped this
 * module keyed on the session alone, deliberately and one dimension short; D58
 * names what that costs: *"The server key gains repo; the client offset state did
 * not, so a `prefix_sha256` resync would duplicate repo 1's turns into repo 2."*
 * The key lives in the path (`sessionStatePath`, which refuses to produce one
 * without a repo), so there is no bucket for a caller that cannot say which repo
 * it is in. `files` is untouched — it is already keyed by `FileKey`, which is the
 * `file_key` of the server's four-column key.
 *
 * What `CR-018` needed, and the only reason this module exists a wave early, is
 * that its three classes are *defined* in terms of an offset: `later` holds one,
 * `never` advances one, and neither means anything without somewhere to keep it.
 * `CR-016` left a bootstrap that re-sent from byte 0 every time and said,
 * correctly, not to build a backlog policy on that. This is the alternative it was
 * pointing at, kept as thin as the policy allows.
 *
 * ## Failure posture
 *
 * Every read failure yields the empty state. That direction is a RESYNC — the
 * client re-sends from offset 0 and the server is idempotent on
 * `(repo, session, offset)` — rather than a silent skip, which would be data
 * loss. The one thing lost with it is a recorded `fatal` stop, and a revoked
 * credential simply 401s again on the next attempt and re-stops.
 *
 * Two hooks racing in one session can lose an update to each other. The
 * consequence is a re-send from a stale offset, which the server treats as a
 * resync — so this is left unlocked rather than paying for a lockfile on the
 * hook's wall-clock budget.
 */
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { liveAtOf } from "./firing.js";
import { pendingFileExpired } from "./pending_prune.js";
import { repoSessionsDir, sessionStatePath, stateDir } from "./paths.js";
import { DRAIN_IDLE_MS, EMPTY_FILE_STATE, markUnreachable, REFUSAL_TRIES } from "./policy.js";
import { MAX_PENDING_SHAS, SESSION_LIVE_WINDOW_MS, WIRE_RUNGS, noteRepoKey, readInferred, readRewrites, readSpool, wellFormedCommitLines } from "./spool.js";
export const EMPTY_SESSION_STATE = {
    seq: 0,
    stop: null,
    files: {},
    endHold: null,
    lastReceipt: null,
    endedAt: null,
    finalized: null,
    liveAt: null,
};
export function loadSessionState(home, key) {
    const path = sessionStatePath(home, key);
    // No repo, no key, no read. Falling back to a session-only file here is the
    // whole of D58: it is the one path on which two repos share an offset ledger.
    if (path === null)
        return EMPTY_SESSION_STATE;
    return readStateAt(path);
}
/** One state file, or the empty state. Every failure yields empty — a RESYNC. */
export function readStateAt(path) {
    let raw;
    try {
        raw = readFileSync(path, "utf8");
    }
    catch {
        return EMPTY_SESSION_STATE;
    }
    try {
        return parseSessionState(JSON.parse(raw));
    }
    catch {
        return EMPTY_SESSION_STATE;
    }
}
/**
 * When did this REPO last deliver anything, and at what `seq` — `CR-021`.
 *
 * A scan, deliberately, and not a second index. `status` is interactive and has
 * no `session_id`, so it cannot address a session file the way a hook can; it
 * knows only the repo. The alternative — a per-repo "latest" pointer written on
 * every successful send — is a second source of truth for a fact the session
 * files already hold, and it would be the one that goes stale.
 *
 * The directory holds one small JSON per session for one repo, read once per
 * `status` invocation on a human's keypress. There is no budget here worth
 * trading correctness for.
 *
 * Null means nothing has ever been delivered for this repo. That is distinct
 * from `at: 0`, which a pre-`CR-021` file parses to — both render as "nothing
 * recorded yet" rather than as a date.
 */
export function lastSendForRepo(home, repoKey) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return null;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        // No directory means nothing was ever written for this repo.
        return null;
    }
    let best = null;
    for (const entry of entries) {
        if (!entry.endsWith(".json"))
            continue;
        const session = readStateAt(join(dir, entry));
        for (const file of Object.values(session.files)) {
            if (file.lastSentAt <= 0)
                continue;
            if (best === null || file.lastSentAt > best.at) {
                best = { at: file.lastSentAt, seq: session.seq };
            }
        }
    }
    return best;
}
/**
 * When did ANY repo on this machine last deliver — the machine-level `status` (0.7.0, D6). The same scan as
 * `lastSendForRepo`, one directory up: every repo's session files live under `<state>/sessions/<digest>/`, and the digest is
 * one-way, so this can say WHEN and cannot say WHICH repo. Null when nothing was ever delivered.
 */
export function lastSendOnMachine(home) {
    const root = join(stateDir(home), "sessions");
    let repos;
    try {
        repos = readdirSync(root);
    }
    catch {
        return null;
    }
    let best = null;
    for (const repo of repos) {
        let entries;
        try {
            entries = readdirSync(join(root, repo));
        }
        catch {
            continue;
        }
        for (const entry of entries) {
            if (!entry.endsWith(".json"))
                continue;
            const session = readStateAt(join(root, repo, entry));
            for (const file of Object.values(session.files)) {
                if (file.lastSentAt <= 0)
                    continue;
                if (best === null || file.lastSentAt > best.at)
                    best = { at: file.lastSentAt, seq: session.seq };
            }
        }
    }
    return best;
}
/** Every stream of which something was sent from this computer, for whichever repository: a session by its file's stem, a sub-agent by its `agent-<id>`. */
export function sentStreams(home) {
    const root = join(stateDir(home), "sessions");
    const sent = new Set();
    const namesIn = (dir) => {
        try {
            return readdirSync(dir);
        }
        catch {
            return [];
        }
    };
    for (const repo of namesIn(root)) {
        for (const entry of namesIn(join(root, repo))) {
            if (!entry.endsWith(".json"))
                continue;
            for (const [fileKey, file] of Object.entries(readStateAt(join(root, repo, entry)).files)) {
                if (file.sentOffset > 0)
                    sent.add(fileKey === "main" ? entry.slice(0, -".json".length) : fileKey);
            }
        }
    }
    return sent;
}
/**
 * Every byte this repo's sessions WROTE OFF, across every session and file —
 * `CR-228`, `TODOS[142]`.
 *
 * ⛔ **THE COUNTERS EXISTED; NOTHING READ THEM.** `markSkipped` and `enforceCaps`
 * have always added to `gapBytes`/`gapCount`, and until this function no
 * consumer anywhere did — so `status` printed "ok Capture is on" over a session
 * whose 323,147 bytes were gone (`CR-227` Gate A). A written-off byte is never
 * re-offered (`sentOffset` is already past it), so this is the only place the
 * loss can ever be seen from this machine.
 *
 * ⛔ **NO `lastSentAt` FILTER, AND THAT IS THE POINT.** `lastSendForRepo` above
 * skips every stream that never delivered, and `markSkipped` deliberately
 * CARRIES `lastSentAt` — so a session that sent nothing and lost everything has
 * `lastSentAt === 0` and `gapCount > 0`. That is the measured failure's own
 * shape. A counter added inside that loop would read zero on exactly the case
 * that motivated it (VD, reviewing this task).
 *
 * A scan for the same reason `lastSendForRepo` is one: `status` has no
 * `session_id`, and a second index would be a second truth to go stale.
 */
export function writtenOffForRepo(home, repoKey) {
    const none = { bytes: 0, gaps: 0, sessions: 0 };
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return none;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return none;
    }
    let bytes = 0;
    let gaps = 0;
    let sessions = 0;
    for (const entry of entries) {
        if (!entry.endsWith(".json"))
            continue;
        const session = readStateAt(join(dir, entry));
        let holes = 0;
        for (const file of Object.values(session.files)) {
            bytes += file.gapBytes;
            holes += file.gapCount;
        }
        gaps += holes;
        if (holes > 0)
            sessions += 1;
    }
    return { bytes, gaps, sessions };
}
/** The holes in ONE ledger of one session, across its streams. An absent ledger has none. */
export function gapsOf(home, key) {
    return Object.values(loadSessionState(home, key).files).reduce((sum, file) => sum + file.gapCount, 0);
}
/**
 * `writtenOffForRepo` for the whole machine: the `status` that is not about a repository, and the only one that can show what a FOLDER lost. Each
 * repository's copy of a session has its own ledger and counts on its own; `sessions` counts the session once, by its file name.
 */
export function writtenOffOnMachine(home) {
    const root = join(stateDir(home), "sessions");
    let bytes = 0;
    let gaps = 0;
    const sessions = new Set();
    let repos;
    try {
        repos = readdirSync(root);
    }
    catch {
        return { bytes, gaps, sessions: 0 };
    }
    for (const repo of repos) {
        let entries;
        try {
            entries = readdirSync(join(root, repo));
        }
        catch {
            continue;
        }
        for (const entry of entries) {
            if (!entry.endsWith(".json"))
                continue;
            for (const file of Object.values(readStateAt(join(root, repo, entry)).files)) {
                if (file.gapCount === 0)
                    continue;
                bytes += file.gapBytes;
                gaps += file.gapCount;
                sessions.add(entry);
            }
        }
    }
    return { bytes, gaps, sessions: sessions.size };
}
/**
 * Bytes a `SessionEnd` HELD that have not since been delivered — `CR-228`.
 *
 * The other half of `writtenOffForRepo`, and the reason the hold is not the
 * same defect with a longer fuse: a session that ended owing bytes is reported
 * as owing them for as long as it does. ⚠ A resumed session drains its hold on
 * its next successful send (measured — see `stampGaps`), and one never resumed
 * never does; this machine cannot know which a given session will be. So this
 * counts what is owed and claims nothing about recovery.
 */
export function heldAtEndForRepo(home, repoKey) {
    const none = { bytes: 0, sessions: 0 };
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return none;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return none;
    }
    let bytes = 0;
    let sessions = 0;
    for (const entry of entries) {
        if (!entry.endsWith(".json"))
            continue;
        const session = readStateAt(join(dir, entry));
        if (session.endHold === null)
            continue;
        let owed = 0;
        for (const [fileKey, eof] of Object.entries(session.endHold.eof)) {
            owed += Math.max(0, eof - fileState(session, fileKey).sentOffset);
        }
        bytes += owed;
        if (owed > 0)
            sessions += 1;
    }
    return { bytes, sessions };
}
/**
 * Bytes a file holds that `heldAtEndForRepo` does NOT already claim — `TODOS[184]`, VG's D1.
 *
 * `heldAtEndForRepo` owns `[sentOffset, endHold.eof[file])`, keyed on the LAST `SessionEnd`'s snapshot. A
 * resumed session's hooks keep appending to `backlog` without ever re-stamping `endHold`, so the backlog's
 * tail beyond that snapshot (or the whole backlog, if `endHold` never claimed this file at all) belongs to
 * nobody today. This is that remainder — the offset range `heldAtEndForRepo` cannot see because arithmetic,
 * not a session field, is what tells the two apart (an `endedAt === null` gate double-counts or misses it,
 * measured in DESIGN.md's S3/S4).
 */
function unclaimedPendingBytes(fs, claimedEof) {
    if (fs.backlog.length === 0)
        return 0;
    const start = Math.max(fs.backlog[0].from, claimedEof ?? fs.backlog[0].from);
    return Math.max(0, fs.backlog[fs.backlog.length - 1].to - start);
}
/** The `at` of the first backlog span whose `.to` exceeds `claimedEof` — the oldest span `unclaimedPendingBytes` counts. */
function oldestUnclaimedAt(fs, claimedEof) {
    const claimedUpTo = claimedEof ?? fs.backlog[0]?.from ?? 0;
    for (const span of fs.backlog) {
        if (span.to > claimedUpTo)
            return span.at;
    }
    return null;
}
/**
 * Classify this session's MAIN file as `live_stuck`, `held_idle`, or neither.
 *
 * Deliberately MAIN ONLY, never a sub-agent file: a spooled commit rides the MAIN delivery by
 * construction (`entry.ts:841`'s own comment, carried over from `TODOS[182]`'s budget work), so this is
 * the one classification `stuckSpoolLinesForRepo` below needs — a sub-agent file being stuck says
 * nothing about whether a commit is waiting to go out. `stuckForRepo` (below) answers a DIFFERENT,
 * broader question — every file's unclaimed bytes, not just main's — and is not built from this
 * function. Returns which BUCKET (not a bare boolean) so a caller naming commits inside the
 * `liveStuck`/`heldIdle` sentence never attributes the same session's lines to both.
 */
function classifyMainStuck(session, nowMs, windowMs, liveAt = session.liveAt) {
    const fs = fileState(session, "main");
    const claimedEof = session.endHold?.eof.main;
    if (unclaimedPendingBytes(fs, claimedEof) === 0)
        return null;
    const live = liveAt !== null && nowMs - liveAt <= windowMs;
    if (!live)
        return "idle"; // no age bound — no hook is coming soon to retry.
    const oldest = oldestUnclaimedAt(fs, claimedEof);
    return oldest !== null && nowMs - oldest > windowMs ? "live" : null; // survived a full turn's retries, or not stuck at all.
}
const EMPTY_STUCK_GAUGES = {
    liveStuck: { bytes: 0, sessions: 0, ids: [] },
    heldIdle: { bytes: 0, sessions: 0, ids: [] },
};
/**
 * Bytes stuck in a LIVE session's backlog, vs. a session nobody has retried in a while — `TODOS[184]`.
 *
 * Partitioned by BYTE RANGE per file (VG's D1), never by `endedAt`: `unclaimedPendingBytes` excludes
 * whatever `heldAtEndForRepo` already owns for that file, so the two gauges are disjoint by arithmetic.
 * Which of `liveStuck`/`heldIdle` a session's unclaimed bytes fall into is decided purely by liveness —
 * `SessionState.liveAt` inside `SESSION_LIVE_WINDOW_MS` (`spool.ts`'s own hook-cadence constant, reused
 * rather than a new wall-clock guess) — and, for a live session, whether its OLDEST unclaimed span (across
 * every file) has itself survived a full turn's worth of retries. A live session whose unclaimed backlog
 * is all RECENT is reported by neither gauge: that is an ordinary in-flight hold, not a defect.
 */
export function stuckForRepo(home, repoKey, nowMs = Date.now(), windowMs = SESSION_LIVE_WINDOW_MS) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return EMPTY_STUCK_GAUGES;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return EMPTY_STUCK_GAUGES;
    }
    let liveBytes = 0;
    let liveSessions = 0;
    const liveIds = [];
    let idleBytes = 0;
    let idleSessions = 0;
    const idleIds = [];
    for (const entry of entries) {
        if (!entry.endsWith(".json"))
            continue;
        const sessionId = entry.slice(0, -".json".length);
        const session = readStateAt(join(dir, entry));
        const liveAt = liveAtOf(session.liveAt, join(dir, `${sessionId}.live`)); // U3: the one liveness reader
        const live = liveAt !== null && nowMs - liveAt <= windowMs;
        let sessionBytes = 0;
        let oldestAcrossFiles = null;
        for (const [fileKey, fs] of Object.entries(session.files)) {
            const claimedEof = session.endHold?.eof[fileKey];
            const unclaimed = unclaimedPendingBytes(fs, claimedEof);
            if (unclaimed === 0)
                continue;
            sessionBytes += unclaimed;
            const oldest = oldestUnclaimedAt(fs, claimedEof);
            if (oldest !== null && (oldestAcrossFiles === null || oldest < oldestAcrossFiles))
                oldestAcrossFiles = oldest;
        }
        if (sessionBytes === 0)
            continue;
        if (!live) {
            idleBytes += sessionBytes;
            idleSessions += 1;
            idleIds.push(sessionId);
        }
        else if (oldestAcrossFiles !== null && nowMs - oldestAcrossFiles > windowMs) {
            liveBytes += sessionBytes;
            liveSessions += 1;
            liveIds.push(sessionId);
        }
        // else: live, and every unclaimed span is recent — an ordinary in-flight hold, reported by neither gauge.
    }
    return {
        liveStuck: { bytes: liveBytes, sessions: liveSessions, ids: liveIds },
        heldIdle: { bytes: idleBytes, sessions: idleSessions, ids: idleIds },
    };
}
/**
 * Sessions of this repo that a `fatal` (401) stop is holding for THIS credential — `11A`, `status`.
 *
 * Keyed on the fingerprint exactly as `isStopped` is, so a reconnect clears it by itself: the stop
 * on disk names the OLD credential and no longer applies to the new one. `atMs` is the newest stop,
 * or null when a stop's timestamp does not parse.
 */
export function stoppedForRepo(home, repoKey, fingerprint) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return null;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return null;
    }
    let sessions = 0;
    let newest = null;
    for (const entry of entries) {
        if (!entry.endsWith(".json"))
            continue;
        const session = readStateAt(join(dir, entry));
        if (!isStopped(session, fingerprint) || session.stop === null)
            continue;
        sessions += 1;
        const at = Date.parse(session.stop.at);
        if (Number.isFinite(at) && (newest === null || at > newest))
            newest = at;
    }
    return sessions === 0 ? null : { sessions, atMs: newest };
}
/** Commit lines waiting in a session's spool or pending file. */
function commitLinesFor(dir, stem, nowMs) {
    let n = 0;
    for (const suffix of [".spool.jsonl", ".pending.jsonl"]) {
        try {
            // `TODOS[175]`: an EXPIRED pending file (older than 7 days, nobody can claim it) is not "waiting"; spool lines always are.
            if (suffix === ".pending.jsonl" && pendingFileExpired(join(dir, `${stem}${suffix}`), nowMs))
                continue;
            // U2: WELL-FORMED lines, the unit a drop's `count` is in, and a pending file is capped as `readPending` caps it. A lone torn line
            // is not "a commit waiting".
            n += wellFormedCommitLines(readFileSync(join(dir, `${stem}${suffix}`), "utf8"), suffix === ".pending.jsonl" ? MAX_PENDING_SHAS : Infinity);
        }
        catch {
            /* no file: nothing waiting */
        }
    }
    return n;
}
/**
 * Is the session's seal CURRENT: `finalized` set, and not older than the last receipt? A resume after a seal delivers again (a newer receipt) and leaves
 * `finalized` behind, so "finalized is not null" reads a stale seal as done (OV6). One definition, read by `status` (`openTailForRepo`) and by `backfill`.
 */
export function sealIsCurrent(session) {
    return session.finalized !== null && (session.lastReceipt === null || session.finalized.at >= session.lastReceipt.at);
}
/**
 * Sessions of this repo that ended with the last turn still open AND a loss to name — `TODOS[145]`.
 *
 * ⛔ **THE SERVER SEALS A TURN WHEN A FOLLOWING PROMPT ARRIVES OR THE SESSION IS DECLARED OVER.** The upload worker declares it
 * at a `SessionEnd` it has delivered, and its idle drain declares it for one it missed, so what is listed here is the rest: a session
 * killed outright, one the growth guard refused, one sent to a server that does not confirm, or one the drain has not yet reached.
 * A session that ended less than `DRAIN_IDLE_MS` ago is not listed (C2): the drain has not had its chance, and raising it would be a
 * false alarm. A drain delivery leaves the end mark standing (R9), so a session the seal cannot close stays listed.
 * The loss is real in two cases, and only those are named: the session NEVER sealed anything (a one-shot
 * run — none of it is recorded), or it ended with commits still waiting for a turn to close. A session
 * whose seal is current (`sealIsCurrent`), or whose newest delivery sealed something, is not listed. A header the
 * server did not send (`sealed: null`, an older server) is unknown, and unknown is not reported.
 */
export function openTailForRepo(home, repoKey, nowMs = Date.now()) {
    const none = { ids: [] };
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return none;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return none;
    }
    const found = [];
    for (const entry of entries) {
        if (!entry.endsWith(".json"))
            continue;
        const stem = entry.slice(0, -".json".length);
        const session = readStateAt(join(dir, entry));
        const r = session.lastReceipt;
        if (session.endedAt === null || r === null || r.sealed !== false)
            continue;
        if (sealIsCurrent(session))
            continue;
        // C2: the worker's drain seals a session that ended and has been quiet for `DRAIN_IDLE_MS`; until it has had that long, a session still waiting for
        // its turn is not a loss to raise.
        if (nowMs - session.endedAt < DRAIN_IDLE_MS)
            continue;
        if (r.everSealed && commitLinesFor(dir, stem, nowMs) === 0)
            continue;
        found.push({ id: stem, endedAt: session.endedAt });
    }
    found.sort((a, b) => b.endedAt - a.endedAt);
    return { ids: found.map((f) => f.id) };
}
/** Commit lines this repo is holding because no turn has closed over them yet. */
export function commitsWaitingForRepo(home, repoKey, nowMs = Date.now()) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return 0;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return 0;
    }
    let n = 0;
    for (const entry of entries) {
        if (!entry.endsWith(".spool.jsonl") && !entry.endsWith(".pending.jsonl"))
            continue;
        // ⛔⛔ `TODOS[182]` (VG's B1, VL's V3 ruling) — a LEAN session's `.spool.jsonl` is excluded here
        // ENTIRELY, never partially. "Waiting for a turn to close" promises a future send; under STICKY
        // lean no commit on this file will EVER be sent again, sendable or held, so the sentence this count
        // feeds is false for all of it, not just the sendable part. These lines are reported exactly once,
        // under `leanHeldForRepo`'s count (sendable only — see its own docblock for why a held line is NOT
        // double-counted there either), never here. `.pending.jsonl` is untouched: it predates promotion into
        // the wire mechanism lean governs, so lean says nothing about it.
        if (entry.endsWith(".spool.jsonl") && fileState(readStateAt(join(dir, `${entry.slice(0, -".spool.jsonl".length)}.json`)), "main").lean) {
            continue;
        }
        try {
            if (entry.endsWith(".pending.jsonl") && pendingFileExpired(join(dir, entry), nowMs))
                continue; // `TODOS[175]`
            n += wellFormedCommitLines(readFileSync(join(dir, entry), "utf8"), entry.endsWith(".pending.jsonl") ? MAX_PENDING_SHAS : Infinity); // U2: well-formed, capped as `readPending` caps
        }
        catch {
            /* a vanished file holds nothing */
        }
    }
    return n;
}
const EMPTY_STUCK_SPOOL_LINES = { liveCommits: 0, idleCommits: 0 };
/**
 * `commitsWaitingForRepo`'s "waiting for a turn to close" is false for a commit whose own Stop already
 * fired and failed to deliver (measured, DESIGN.md's S8) — the turn DID close; what's actually pending is
 * delivery, the exact fact `live_stuck`/`held_idle` already name. `status.ts` subtracts THIS reader's
 * count from `commitsWaitingForRepo`'s for the rendered TEXT only; the JSON key and `commitsWaitingForRepo`
 * itself are never called differently and never change — this function does its own independent scan.
 *
 * ⛔⛔ **MIRRORS `commitsWaitingForRepo`'S OWN TWO EXCLUSIONS EXACTLY, same `nowMs`, same helpers** (VL's
 * required ruling on this ticket): it must count EXACTLY the stuck-session SUBSET of that function's
 * population, never a superset — so it skips a `.spool.jsonl` whose session is `lean` on `main` (the
 * SAME existing TODOS[182] exclusion `commitsWaitingForRepo` applies) and an EXPIRED `.pending.jsonl`
 * (the SAME existing TODOS[175] exclusion), and counts every remaining non-blank line with NO
 * `WIRE_RUNGS` filter — `commitsWaitingForRepo` has none either (confirmed by reading it: a flat
 * `split("\n").filter(...)`.length`, nothing rung-aware). A rung filter here, or either exclusion
 * missing, would make the stuck count larger than its own population and corrupt the subtraction
 * `status.ts` does — which is exactly why there is no `Math.max(0, …)` clamp anywhere around that
 * subtraction: this being a true subset is what the clamp would otherwise have to paper over.
 */
export function stuckSpoolLinesForRepo(home, repoKey, nowMs = Date.now(), windowMs = SESSION_LIVE_WINDOW_MS) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return EMPTY_STUCK_SPOOL_LINES;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return EMPTY_STUCK_SPOOL_LINES;
    }
    let liveCommits = 0;
    let idleCommits = 0;
    for (const entry of entries) {
        if (!entry.endsWith(".spool.jsonl") && !entry.endsWith(".pending.jsonl"))
            continue;
        const stem = entry.endsWith(".spool.jsonl")
            ? entry.slice(0, -".spool.jsonl".length)
            : entry.slice(0, -".pending.jsonl".length);
        const session = readStateAt(join(dir, `${stem}.json`));
        if (entry.endsWith(".spool.jsonl") && fileState(session, "main").lean)
            continue;
        // U3: liveness is the later of the state file's `liveAt` and the hook's `.live` stamp (`firing.ts`'s one reader).
        const cls = classifyMainStuck(session, nowMs, windowMs, liveAtOf(session.liveAt, join(dir, `${stem}.live`)));
        if (cls === null)
            continue;
        try {
            if (entry.endsWith(".pending.jsonl") && pendingFileExpired(join(dir, entry), nowMs))
                continue;
            const lines = wellFormedCommitLines(readFileSync(join(dir, entry), "utf8"), entry.endsWith(".pending.jsonl") ? MAX_PENDING_SHAS : Infinity); // U2: the same count as `commitsWaitingForRepo`, which this must stay a subset of
            if (cls === "live")
                liveCommits += lines;
            else
                idleCommits += lines;
        }
        catch {
            /* a vanished file holds nothing */
        }
    }
    return { liveCommits, idleCommits };
}
/**
 * How many inferred pairs this REPO has spooled right now, across every session, waiting on an ack that has
 * not (yet) come back `n == sent` (VL, 2026-10-08: "count it in status, e.g. `inferred_unacknowledged`"). A
 * live gauge, not a cumulative tally like `inferred_tally.ts`'s oversize/sha256 — a pair stops counting the
 * moment it is acknowledged, same as `commitsWaitingForRepo`'s shape for the exact-commit spool.
 *
 * Moved here from `spool.ts` (`TODOS[182]`): this function now needs `FileState.lean`, which lives in
 * `SessionState` (`state.ts`'s own domain) — `spool.ts` cannot import this module without a cycle, since
 * `state.ts` already imports several `spool.ts` read/cap functions.
 *
 * ⛔⛔ A LEAN session's `.inferred.jsonl` is excluded ENTIRELY, same reasoning as `commitsWaitingForRepo`
 * above: "waiting for the server to confirm them" is false under sticky lean, and the pairs are reported
 * exactly once, under `leanHeldForRepo`.
 */
export function inferredUnacknowledgedForRepo(home, repoKey) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return 0;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return 0;
    }
    let n = 0;
    for (const entry of entries) {
        if (!entry.endsWith(".inferred.jsonl"))
            continue;
        const sessionId = entry.slice(0, -".inferred.jsonl".length);
        if (fileState(readStateAt(join(dir, `${sessionId}.json`)), "main").lean)
            continue;
        try {
            n += readInferred(home, { repoKey, sessionId }).length;
        }
        catch {
            /* one unreadable session file must not stop the count */
        }
    }
    return n;
}
const EMPTY_LEAN_HELD = { commits: 0, rewrites: 0, inferred: 0 };
/**
 * How many SENDABLE commits/rewrites/inferred pairs this repo is currently holding back because a session
 * went `lean`, broken out by kind — `TODOS[182]`. A live count, like `commitsWaitingForRepo`'s shape, not a
 * durable tally: there is no age-based prune for `.spool.jsonl`/`.rewrites.jsonl` (`pending_prune.ts:18-20`,
 * verbatim — "never touched") and `deleteInferredSpool` only ever fires on full resolution, so held-back
 * data here persists until a future lean-or-not request actually calls the cap functions again. There is no
 * discard event for a durable tally to attach to, and a live read is therefore safe in a way the `[177]` C2
 * live gauge was not: that gauge double-counted against a durable tally because its underlying file COULD be
 * deleted by a prune/finalize race out from under it — these files have no such deleter while unresolved.
 *
 * ⛔ **SENDABLE ONLY, NEVER A RAW LINE COUNT, AND NEVER THROUGH `capSpool`/`capSuccessors`/`capInferred`.**
 * Two separate reasons, not one:
 *  1. A held (non-wire-rung) commit line is never sendable for a reason unrelated to `lean`, and would be
 *     dropped on any ordinary 2xx regardless — counting it here would conflate two different stuck-reasons
 *     behind one number, and under STICKY `lean` it would never get swept up by a later non-lean request IN
 *     THIS SESSION either (lean never clears), so it would inflate "held because too large" with something
 *     lean never caused and can never fix. `WIRE_RUNGS` is the filter that separates the two; `capSpool`'s
 *     own `.shas` already applies it, which is why commits use it directly below.
 *  2. `capSpool`/`capSuccessors`/`capInferred` each return only the FIRST wire-eligible batch (32 shas, 16
 *     pairs, one inferred group) — correct for deciding what goes on THIS request, wrong for counting
 *     everything a session is holding, which can be larger. Rewrites and inferred pairs have no held/
 *     sendable split at all (every line is wire-eligible), so they are counted directly from the raw read,
 *     uncapped.
 */
export function leanHeldForRepo(home, repoKey) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return EMPTY_LEAN_HELD;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return EMPTY_LEAN_HELD;
    }
    let commits = 0;
    let rewrites = 0;
    let inferred = 0;
    for (const entry of entries) {
        if (!entry.endsWith(".json"))
            continue;
        const sessionId = entry.slice(0, -".json".length);
        const session = readStateAt(join(dir, entry));
        if (!fileState(session, "main").lean)
            continue;
        const key = { repoKey, sessionId };
        try {
            commits += readSpool(home, key).filter((e) => WIRE_RUNGS.includes(e.attribution)).length;
            rewrites += readRewrites(home, key).length;
            inferred += readInferred(home, key).length;
        }
        catch {
            /* one unreadable session's spool must not stop the count */
        }
    }
    return { commits, rewrites, inferred };
}
/**
 * How many sessions in this repo have gone `lean` on ANY file, main or sub-agent — `TODOS[184]`, Gate C's
 * construction check K.
 *
 * `leanHeldForRepo` above counts SPOOLED data a lean session is holding back, which can read 0 for a
 * session that went lean with nothing currently spooled (a 431 on a hook carrying no new commits,
 * rewrites or inferred groups) — the flag itself is the only durable trace of that. A session, not a
 * line or a file, is the unit: two lean files in one session count once.
 */
export function leanSessionsForRepo(home, repoKey) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return 0;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return 0;
    }
    let n = 0;
    for (const entry of entries) {
        if (!entry.endsWith(".json"))
            continue;
        const session = readStateAt(join(dir, entry));
        if (Object.values(session.files).some((f) => f.lean))
            n += 1;
    }
    return n;
}
/** How many sessions in this repo have a file whose carried-over part is marked by damaged lines, so that nothing of it is sent (`resume/carried_over.ts`). */
export function resumeDamagedForRepo(home, repoKey) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return 0;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return 0;
    }
    return entries.filter((entry) => entry.endsWith(".json") && Object.values(readStateAt(join(dir, entry)).files).some((f) => f.resumeDamaged === true)).length;
}
/** The newest main-stream receipt across this repo's sessions, or null. */
export function lastReceiptForRepo(home, repoKey) {
    const dir = repoSessionsDir(home, repoKey);
    if (dir === null)
        return null;
    let entries;
    try {
        entries = readdirSync(dir);
    }
    catch {
        return null;
    }
    let best = null;
    for (const entry of entries) {
        if (!entry.endsWith(".json"))
            continue;
        const r = readStateAt(join(dir, entry)).lastReceipt;
        if (r !== null && (best === null || r.at > best.at))
            best = r;
    }
    return best;
}
/** Persist. Returns false on any failure — the caller must not throw from a hook. */
export function saveSessionState(home, key, next) {
    const path = sessionStatePath(home, key);
    // Refusing to write is safe in the direction this module already fails: the
    // next invocation resyncs from 0. Writing under a placeholder key is not.
    if (path === null)
        return false;
    try {
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
        // ⛔ ATOMIC (U1): a temp file in the SAME directory, then `rename`. This file is rewritten at least TWICE per request now (`seq`
        // ahead of the send, then the outcome), and a process killed inside an in-place `writeFileSync` leaves a truncated or empty
        // file, which `readStateAt` reads as the EMPTY state: `seq` 1 at offset 0, a resync of the whole session. Rename leaves the
        // old file or the new one, never half. The temp name ends `.tmp`, so no `*.json` reader (`lastReceiptForRepo`, the liveness
        // scan) takes a leftover for a session.
        writeFileAtomic(path, `${JSON.stringify(next)}\n`, 0o600);
        // A ledger now exists for this digest: leave the note that maps it back to a work tree, so a later firing that finds this
        // session's ledger by digest alone (any-folder capture, R5) can name the repo it belongs to. One stat when it is there.
        noteRepoKey(home, key.repoKey);
        return true;
    }
    catch {
        return false;
    }
}
/**
 * Forget the parts of a SessionEnd hold that have since been delivered (what is owed is `eof - sentOffset`, derived when read,
 * so this only keeps the record from naming streams that caught up). Shared by `finalize` and the idle-session drain (R19).
 */
export function pruneDeliveredEndHold(home, key) {
    const session = loadSessionState(home, key);
    if (session.endHold === null)
        return;
    const eof = {};
    for (const [fileKey, size] of Object.entries(session.endHold.eof)) {
        if (fileState(session, fileKey).sentOffset < size)
            eof[fileKey] = size;
    }
    saveSessionState(home, key, { ...session, endHold: Object.keys(eof).length > 0 ? { at: session.endHold.at, eof } : null });
}
/**
 * Cut a SessionEnd hold down to what its files still hold. `sizes` are the files' sizes now; a file absent from it is left alone (its size is not known).
 * A claim past the end of its file can never be met, so the hold would stand for ever and the idle drain would pick the session on every pass: the bytes
 * past the end become a gap (`markUnreachable`) and the claim comes down to the size, or goes when the offset is already there.
 *
 * ⛔ BEFORE the delivery, not after: a file shorter than `sentOffset` is sent again from 0, and the offset that says what had been delivered is then gone.
 * For the same reason the claim stays (at the size) while the offset is past it: that file is still to be sent again.
 */
export function trimEndHold(home, key, sizes) {
    let session = loadSessionState(home, key);
    const hold = session.endHold;
    if (hold === null)
        return;
    const eof = {};
    let trimmed = false;
    for (const [fileKey, claim] of Object.entries(hold.eof)) {
        const size = sizes.get(fileKey);
        if (size === undefined || claim <= size) {
            eof[fileKey] = claim;
            continue;
        }
        const current = fileState(session, fileKey);
        session = withFileState(session, fileKey, markUnreachable(current, claim, size));
        if (size > 0 && current.sentOffset !== size)
            eof[fileKey] = size;
        trimmed = true;
    }
    if (trimmed)
        saveSessionState(home, key, { ...session, endHold: Object.keys(eof).length > 0 ? { at: hold.at, eof } : null });
}
export function fileState(session, fileKey) {
    return session.files[fileKey] ?? EMPTY_FILE_STATE;
}
export function withFileState(session, fileKey, next) {
    return { ...session, files: { ...session.files, [fileKey]: next } };
}
/**
 * Is this session stopped for THIS credential?
 *
 * A stop recorded against a different fingerprint does not apply: that is the
 * user having reconnected.
 */
export function isStopped(session, fingerprint) {
    return session.stop !== null && session.stop.fingerprint === fingerprint;
}
/**
 * Read back a persisted state defensively.
 *
 * Hand-written rather than trusted, for the same reason `consent.ts` validates
 * its allow list: this file lives in the user's home, is edited by nothing but
 * us, and would still be believed if something else wrote nonsense into it. A
 * bogus `sentOffset` would silently skip real turns.
 */
function parseSessionState(parsed) {
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        return EMPTY_SESSION_STATE;
    }
    const o = parsed;
    const files = {};
    const rawFiles = o.files;
    if (rawFiles !== null && typeof rawFiles === "object" && !Array.isArray(rawFiles)) {
        for (const [key, value] of Object.entries(rawFiles)) {
            const state = parseFileState(value);
            if (state !== null)
                files[key] = state;
        }
    }
    return {
        seq: nonNegative(o.seq),
        stop: parseStop(o.stop),
        files,
        endHold: parseEndHold(o.endHold),
        lastReceipt: parseReceipt(o.lastReceipt),
        endedAt: positiveOrNull(o.endedAt),
        finalized: parseFinalized(o.finalized),
        liveAt: positiveOrNull(o.liveAt),
    };
}
/** Absent in every file written before `TODOS[145]`, which reads as "no delivery recorded". */
function parseReceipt(value) {
    if (value === null || typeof value !== "object" || Array.isArray(value))
        return null;
    const o = value;
    const at = nonNegative(o.at);
    if (at === 0)
        return null;
    const sealed = o.sealed === true ? true : o.sealed === false ? false : null;
    return { at, sealed, everSealed: o.everSealed === true || sealed === true };
}
function parseFinalized(value) {
    if (value === null || typeof value !== "object" || Array.isArray(value))
        return null;
    const o = value;
    const at = nonNegative(o.at);
    if (at === 0 || (o.ack !== "sealed" && o.ack !== "already"))
        return null;
    return { at, ack: o.ack };
}
function positiveOrNull(value) {
    const n = nonNegative(value);
    return n > 0 ? n : null;
}
/** Absent in every file written before `CR-228`, which reads as "held nothing". */
function parseEndHold(value) {
    if (value === null || typeof value !== "object" || Array.isArray(value))
        return null;
    const o = value;
    const rawEof = o.eof;
    if (rawEof === null || typeof rawEof !== "object" || Array.isArray(rawEof))
        return null;
    const eof = {};
    for (const [key, size] of Object.entries(rawEof)) {
        const n = nonNegative(size);
        if (n > 0)
            eof[key] = n;
    }
    if (Object.keys(eof).length === 0)
        return null;
    return { at: nonNegative(o.at), eof };
}
function parseStop(value) {
    if (value === null || typeof value !== "object" || Array.isArray(value))
        return null;
    const o = value;
    if (typeof o.at !== "string" || typeof o.fingerprint !== "string")
        return null;
    if (o.fingerprint === "")
        return null;
    return { at: o.at, fingerprint: o.fingerprint };
}
function parseFileState(value) {
    if (value === null || typeof value !== "object" || Array.isArray(value))
        return null;
    const o = value;
    const sentOffset = nonNegative(o.sentOffset);
    const backlog = [];
    if (Array.isArray(o.backlog)) {
        let cursor = sentOffset;
        for (const entry of o.backlog) {
            if (entry === null || typeof entry !== "object" || Array.isArray(entry))
                continue;
            const e = entry;
            const from = nonNegative(e.from);
            const to = nonNegative(e.to);
            const at = nonNegative(e.at);
            // Contiguity is an invariant of the writer, so a file that breaks it has
            // been tampered with or half-written. Stop at the break rather than trust
            // the rest: a non-contiguous backlog makes `pendingBytes` a fiction.
            if (from !== cursor || to <= from)
                break;
            backlog.push(e.pinned === true ? { from, to, at, pinned: true } : { from, to, at });
            cursor = to;
        }
    }
    return {
        sentOffset,
        backlog,
        gapBytes: nonNegative(o.gapBytes),
        gapCount: nonNegative(o.gapCount),
        // Absent in any file written before `CR-021`. `nonNegative` yields 0, which
        // this codebase reads as "never sent" rather than as 1 January 1970.
        lastSentAt: nonNegative(o.lastSentAt),
        // `TODOS[182]`. Absent in any file written before this field existed, which
        // reads as `false` — "never gone lean" — the correct default: an old file's
        // history recorded no 431 for this to carry forward.
        lean: o.lean === true,
        ...(o.resumeDamaged === true ? { resumeDamaged: true } : {}),
        ...(o.resumeRetold === true ? { resumeRetold: true } : {}),
        ...parseRefusal(o.refused, sentOffset),
    };
}
/** A record that is not whole, or is not about the bytes at `sentOffset`, is no record: the range starts its tries again, which loses nothing. */
function parseRefusal(value, sentOffset) {
    if (value === null || typeof value !== "object" || Array.isArray(value))
        return {};
    const { from, to, tries, retryAt } = value;
    const count = (n) => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
    if (!count(from) || !count(to) || !count(tries) || !count(retryAt))
        return {};
    // Bytes at the last try were written off, never saved as refused: only an empty closing request stays on record there.
    const whole = from === sentOffset && to >= from && tries >= 1 && (tries < REFUSAL_TRIES || to === from);
    return whole ? { refused: { from, to, tries, retryAt } } : {};
}
function nonNegative(value) {
    return typeof value === "number" && Number.isFinite(value) && value >= 0
        ? Math.floor(value)
        : 0;
}
/** An owner that is never turned on again must not fill the disk with lists. Most agents have deleted the session by then. */
const LISTS_WAIT_MS = 90 * 24 * 60 * 60_000;
/**
 * Does this session's text wait here for the account (a pinned backlog)? What waits to go with it, its commits and guessed squashes, waits as long, up to 90 days.
 * ⛔ In any of its files: a sub-agent's goes first (`mainWaits`), and while that one waits the main file isn't tried and has no mark. A mark later than now
 * (the clock was ahead) counts as one: nobody knows its age, and a list that is kept too long costs less than a lost link.
 */
export function textWaits(home, repoKey, sessionId, nowMs) {
    return Object.values(loadSessionState(home, { repoKey, sessionId }).files).some(({ backlog }) => backlog.some((entry) => entry.pinned === true && nowMs - entry.at < LISTS_WAIT_MS));
}
//# sourceMappingURL=state.js.map