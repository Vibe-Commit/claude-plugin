/**
 * THE FIRING LOG AND THE HOOK'S LIVENESS STAMP — U3 of the detached uploader.
 *
 * A *firing* is one hook that ended a turn: today's hook body, deferred. The hook appends one line saying "this turn ended here, at this
 * size, in this folder, with these repos" and returns; the upload worker (U5) replays the lines in order, each ALONE, with the values
 * recorded at the moment the hook fired (plan §3.2-§3.4, D15). This module is the storage half and nothing in the hook calls it yet:
 * it is inert until the hook is flipped (U6).
 *
 * ## What it owns
 *  - `<sid>.firings.jsonl` — append-only, one `O_APPEND` write per line, no lock (hooks never wait).
 *  - `<sid>.firings.cursor` — the worker's progress: a byte offset, how many times the firing at that offset made the worker THROW, and the holes its
 *    ledgers had before it was delivered (`gaps`).
 *    Written atomically, and only by a holder of the session's writer lock.
 *  - `<repo digest>/<sid>.live` — the hook-only liveness stamp, and the ONE function that reads liveness (`liveAtOf`).
 *
 * ## What a firing holds: paths and numbers only
 * No credential, no transcript content. The worker re-confines `transcript` and `announced` with `admitsTranscript` before every read.
 *
 * ## ⛔ A LEAF MODULE. It imports `paths`, `mode` and `atomic_write` and nothing else of this package's, because `spool.ts` and `state.ts` both
 * read liveness through it and neither may import the other.
 */
import { appendFileSync, chmodSync, closeSync, existsSync, fstatSync, futimesSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, rmSync, statSync, writeSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { deletedPath, deleteDue, hasModeFile, machineDir, usesLocalRoot } from "./mode.js";
import { sessionFileStem, sessionFiringsCursorPath, sessionFiringsPath, sessionLivePath, targetsDir, targetsDirIn } from "./paths.js";
/**
 * The line format this build writes; it reads every version up to it. A reader sees a NEWER `v` as a stop sign, never as garbage (§3.14).
 *
 * 2 to 6 have the fields of 1. A worker of an older build can outlive the update by up to an hour, so each says what the line needs of its worker, and one
 * that doesn't know it stops there:
 *  - 2 (0.26.0): it knows which part of a continued session is not sent (`resume/carried_over.ts`). An older one would send that part.
 *  - 3 (0.27.0): it sends what happened in other places too, with a label, and overwrites more kinds of secrets. What an older one blanks is lost to the
 *    record for good, and it would send those secrets. ⛔ A version that goes back to blanking keeps 3.
 *  - 4 (0.28.0, only on lines of a Pi session): it knows Pi. One that doesn't would find no agent for the file and throw the turn away.
 *  - 5 (0.29.0): it asks a commit in which folder it was made, and says which of Codex's file changes it could place. An older one sends another repository's
 *    commit without its label, and that can't be put right later.
 *  - 6 (0.29.1): it sends sub-agents' files before the session's own. An older one closes a turn without their work, and no later upload files it there.
 *  - 7 (0.30.0, only on a computer with a mode file): it knows that a session can have a part from local mode that may not go. An older one knows no local mode
 *    and would send all of the session, also after a no.
 *  - 8 (0.30.2, only in the cloud's queue of a computer on which records from local mode were deleted, or are about to be): it knows that nothing more of
 *    such a session goes up by itself. An older one would send all of it with the next prompt.
 *  - 9 (0.31.0, only in the cloud's queue, of Claude Code and Codex): it finds the commits that a session made in another repository where no hook of ours is
 *    (`outside_commits.ts`). An older one reads past the command, and nobody looks at it again. ⛔ On every line of these agents: a hook doesn't open the transcript,
 *    so it can't say whether such a command is in it.
 */
export const FIRING_VERSION = 9;
/** The agents whose commands are asked for such commits. The hook that Cursor runs as Claude Code's counts as one, which costs nothing. */
const FINDS_COMMITS = new Set(["claude-code", "codex-cli"]);
/** Records from local mode were deleted there, or are about to be. */
const WITH_DELETED = 8;
/** Nothing was. */
const WITHOUT_DELETED = 7;
/** On a computer that was never in local mode, so that nothing changes there. */
const WITHOUT_MODE_FILE = 6;
/** What a line in the cloud's queue needs of its worker. */
const cloudVersion = (home, agent) => FINDS_COMMITS.has(agent) ? FIRING_VERSION : !hasModeFile(home) ? WITHOUT_MODE_FILE : existsSync(deletedPath(home)) || deleteDue(home) !== null ? WITH_DELETED : WITHOUT_DELETED;
/** The version a line gets now. Local mode has a queue of its own, from which nothing is uploaded. */
export const lineVersion = (home, agent) => (usesLocalRoot(home) ? WITHOUT_DELETED : cloudVersion(home, agent));
/** A line longer than this is not written: a firing is ~300 bytes, and one `O_APPEND` write of a small buffer is what keeps hooks lock-free. */
export const MAX_FIRING_BYTES = 32 * 1024;
/** After this many uncaught throws on one firing, the worker skips it. A firing only sets an EOF, so the next one still covers its bytes. */
export const MAX_FIRING_THROWS = 3;
/** The JSON-encoded `roots` array is kept in order while it stays within this many bytes (16 typical paths). */
export const MAX_FIRING_ROOTS_BYTES = 4 * 1024;
/** The longest prefix of `roots` whose JSON encoding fits `MAX_FIRING_ROOTS_BYTES`. */
export function capRoots(roots) {
    const kept = [];
    for (const root of roots) {
        if (Buffer.byteLength(JSON.stringify([...kept, root])) > MAX_FIRING_ROOTS_BYTES)
            break;
        kept.push(root);
    }
    return kept;
}
/** More sub-agent files than this in one firing: the map is left out (uncapped) rather than growing the line past `MAX_FIRING_BYTES`. */
export const MAX_FIRING_SUB_FILES = 200;
// --- the log -------------------------------------------------------------------------------------------------------------------
/**
 * Append one firing. Returns false on any failure — a hook must never throw, and a missed firing self-heals: the NEXT firing's `eof`
 * covers the same bytes.
 *
 * ⛔ ONE `O_APPEND` WRITE. Two hooks (Cursor double-fires) interleave whole lines, never halves, so no lock is needed. A line over
 * `MAX_FIRING_BYTES` is refused rather than split.
 */
export function appendFiring(home, sessionId, firing) {
    try {
        const line = `${JSON.stringify(firing)}\n`;
        if (Buffer.byteLength(line) > MAX_FIRING_BYTES)
            return false;
        const path = sessionFiringsPath(home, sessionId);
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
        appendFileSync(path, line, { mode: 0o600 });
        chmodSync(path, 0o600);
        return true;
    }
    catch {
        return false;
    }
}
/**
 * What the hook calls, and the only way a line is written: `appendFiring` with the version for this computer, and if the line is refused while it carries a `sub` map, once more WITHOUT it (uncapped, the behaviour before
 * the cap existed). The map is the one part of a line that grows with the session; the cap must never cost a firing. Never throws.
 */
export function recordFiring(home, sessionId, line) {
    // ⛔ First, as every line begins: `raiseLines` changes it in its place.
    const v = lineVersion(home, line.agent);
    const firing = Object.assign({ v }, line, { v });
    if (appendFiring(home, sessionId, firing))
        return true;
    // Drop order when a line is over MAX_FIRING_BYTES: `sub` first (uncapped replay, today's behaviour), then `roots` (no recovery). Never the firing.
    const { sub: _sub, ...withoutSub } = firing;
    if (firing.sub !== undefined && appendFiring(home, sessionId, withoutSub))
        return true;
    if (firing.roots === undefined)
        return false;
    const { roots: _roots, ...withoutBoth } = withoutSub;
    return appendFiring(home, sessionId, withoutBoth);
}
/**
 * What was recorded in the cloud's folder before the computer went to local mode gets the version of now. ⛔ The session of such a line can go on in local mode, and
 * the end of a session is sent as far as its file goes by then: an older worker would take along what local mode recorded.
 *
 * `deleted`: the sessions whose records from local mode were deleted, or are about to be, by the names of their logs. ⛔ Only theirs get the version that 0.30.1
 * doesn't know. Where only an older copy of this client has hooks, any other session would wait behind such a line until that copy is updated. A copy of a deleted
 * session isn't among them: only its own file says that it is one.
 *
 * One byte in its place, and nothing else, because a hook may be adding a line at this moment. Never throws: a log that can't be changed stays as it is.
 */
export function raiseLines(home, deleted) {
    const folder = targetsDirIn(join(machineDir(home), "state"));
    const least = hasModeFile(home) ? WITHOUT_DELETED : WITHOUT_MODE_FILE;
    let names = [];
    try {
        names = readdirSync(folder).filter((name) => name.endsWith(".firings.jsonl"));
    }
    catch {
        // Nothing was ever recorded there.
    }
    const begins = Buffer.from('{"v":');
    for (const name of names) {
        const to = deleted === "unreadable" || deleted.has(name.slice(0, -".firings.jsonl".length)) ? WITH_DELETED : least;
        let fd = null;
        try {
            fd = openSync(join(folder, name), "r+");
            const { atime, mtime, size } = fstatSync(fd);
            const log = readFileSync(fd);
            for (let at = 0; at < log.length; at = log.indexOf(0x0a, at) + 1 || log.length) {
                const version = at + begins.length;
                if (log.subarray(at, version).equals(begins) && log[version + 1] === 0x2c && log[version] < 0x30 + to)
                    writeSync(fd, String(to), version);
            }
            // ⛔ Its age says when it is thrown away (`commit_outbox.ts`). A line that was added meanwhile is new.
            if (fstatSync(fd).size === size)
                futimesSync(fd, atime, mtime);
        }
        catch {
            // The others are still raised.
        }
        finally {
            if (fd !== null)
                closeSync(fd);
        }
    }
}
/**
 * The firings from `from` (a cursor offset) on. Never throws: an unreadable log reads as empty.
 *
 * A malformed COMPLETE line is skipped and counted in `through`. A trailing line with no newline is a hook mid-append and is left alone.
 * A line of a newer `v` stops the read and is not consumed (`blockedByNewer`).
 */
export function readFirings(home, sessionId, from = 0) {
    const empty = { firings: [], through: from, blockedByNewer: false };
    let fd = null;
    try {
        fd = openSync(sessionFiringsPath(home, sessionId), "r");
        const size = fstatSync(fd).size;
        // Past its end: that was said of an earlier log under this name. Read again, a line that went already changes nothing.
        if (from > size)
            from = 0;
        if (!Number.isSafeInteger(from) || from < 0 || from >= size)
            return { ...empty, through: Math.min(Math.max(from, 0), size) };
        const buf = Buffer.alloc(size - from);
        let got = 0;
        while (got < buf.length) {
            const n = readSync(fd, buf, got, buf.length - got, from + got);
            if (n <= 0)
                break;
            got += n;
        }
        const firings = [];
        let through = from;
        let start = 0;
        for (let nl = buf.indexOf(0x0a, 0); nl !== -1 && nl < got; nl = buf.indexOf(0x0a, start)) {
            const parsed = parseFiring(buf.subarray(start, nl).toString("utf8"), sessionFileStem(sessionId));
            const lineStart = from + start;
            const lineEnd = from + nl + 1;
            if (parsed === "newer")
                return { firings, through, blockedByNewer: true };
            if (parsed !== null)
                firings.push({ firing: parsed, start: lineStart, end: lineEnd });
            through = lineEnd;
            start = nl + 1;
        }
        return { firings, through, blockedByNewer: false };
    }
    catch {
        return empty;
    }
    finally {
        if (fd !== null) {
            try {
                closeSync(fd);
            }
            catch {
                /* nothing to do */
            }
        }
    }
}
/** How much of the END of a firing log `lastFiring` reads. A firing line is a few hundred bytes (`MAX_FIRING_BYTES` caps it), so this holds many. */
export const LAST_FIRING_TAIL_BYTES = 64 * 1024;
/**
 * Commit-edge T7: the session's LAST COMPLETE, VALID firing, from a BOUNDED tail of its log, or `null`. It runs inside `post-commit`, inside the user's
 * `git commit`, so it never reads more than `LAST_FIRING_TAIL_BYTES` from the end, never throws, and treats anything it cannot be sure of as "none".
 *
 *  - the tail window's FIRST line is partial unless the window starts at byte 0, so it is dropped;
 *  - a trailing line with no newline is a hook MID-APPEND, so it is dropped and the line before it is used;
 *  - a complete line that does not parse, or is of a newer version, is skipped, as `readFirings` skips it;
 *  - a missing, empty or unreadable log is `null`, and so is a window with no complete line (an oversized line).
 *
 * The log is append-only (`O_APPEND`) and never compacted; it goes with the target record on the 30-day schedule.
 */
export function lastFiring(home, sessionId, tailBytes = LAST_FIRING_TAIL_BYTES) {
    let fd = null;
    try {
        fd = openSync(sessionFiringsPath(home, sessionId), "r");
        const size = fstatSync(fd).size;
        if (size <= 0 || !Number.isSafeInteger(size) || !Number.isSafeInteger(tailBytes) || tailBytes <= 0)
            return null;
        const start = Math.max(0, size - tailBytes);
        const buf = Buffer.alloc(size - start);
        let got = 0;
        while (got < buf.length) {
            const n = readSync(fd, buf, got, buf.length - got, start + got);
            if (n <= 0)
                break;
            got += n;
        }
        const view = got === buf.length ? buf : buf.subarray(0, got);
        // The last complete line ends at the last newline; what follows it is a hook mid-append and is never read.
        let end = view.lastIndexOf(0x0a);
        const stem = sessionFileStem(sessionId);
        while (end >= 0) {
            const prev = end === 0 ? -1 : view.lastIndexOf(0x0a, end - 1);
            // No earlier newline in a window that does not start the FILE: this line may have lost its beginning, so it is not read.
            if (prev === -1 && start > 0)
                return null;
            const parsed = parseFiring(view.subarray(prev + 1, end).toString("utf8"), stem);
            if (parsed !== null && parsed !== "newer")
                return parsed;
            end = prev;
        }
        return null;
    }
    catch {
        return null;
    }
    finally {
        if (fd !== null) {
            try {
                closeSync(fd);
            }
            catch {
                /* nothing to do */
            }
        }
    }
}
/** A valid firing, `"newer"` for a line of a version this build does not know, or null for anything else. */
function parseFiring(text, stem) {
    let raw;
    try {
        raw = JSON.parse(text);
    }
    catch {
        return null;
    }
    if (raw === null || typeof raw !== "object" || Array.isArray(raw))
        return null;
    const o = raw;
    if (typeof o.v !== "number" || !Number.isInteger(o.v) || o.v < 1)
        return null;
    if (o.v > FIRING_VERSION)
        return "newer";
    const str = (x) => typeof x === "string" && x !== "";
    if (typeof o.at !== "number" || !Number.isFinite(o.at) || o.at <= 0)
        return null;
    if (typeof o.eof !== "number" || !Number.isSafeInteger(o.eof) || o.eof < 0)
        return null;
    // `sid` must be THIS log's session: a line whose id sanitises to another file name could otherwise be replayed under another session's cursor,
    // lock and ledger. It is deliberately NOT required to be header-safe HERE: `sid` goes on the wire as `x-session-id` and delivery refuses an id the
    // wire cannot carry (`sessionIdSafe`, post.ts) as a LOUD write-off (`never`, a gap `status` counts). Dropping such a line at the parse would be a
    // new, differently-silent no-op (the 182 ruling); the id never reaches a header, a file name or a lock path except through `sanitise`.
    if (!str(o.sid) || o.sid.length > 512 || sessionFileStem(o.sid) !== stem)
        return null;
    if (!str(o.event) || !str(o.transcript) || !str(o.agent) || !str(o.id) || typeof o.cwd !== "string")
        return null;
    const prior = {};
    if (o.prior !== undefined) {
        if (o.prior === null || typeof o.prior !== "object" || Array.isArray(o.prior))
            return null;
        for (const [key, value] of Object.entries(o.prior)) {
            if (value === null)
                prior[key] = null;
            else if (typeof value === "number" && Number.isFinite(value) && value > 0)
                prior[key] = value;
            else
                return null;
        }
    }
    let keys;
    if (o.keys !== undefined) {
        const k = o.keys;
        if (k === null || typeof k !== "object" || !str(k.worktree) || !str(k.consent))
            return null;
        keys = { worktree: k.worktree, consent: k.consent };
    }
    if (o.slug !== undefined && !str(o.slug))
        return null;
    if (o.announced !== undefined && !str(o.announced))
        return null;
    // A `sub` map that is not exactly {key: non-negative integer} is IGNORED (the firing is uncapped, today's behaviour), never a reason to drop the firing.
    let sub;
    if (o.sub !== null && typeof o.sub === "object" && !Array.isArray(o.sub)) {
        const entries = Object.entries(o.sub);
        if (entries.length <= MAX_FIRING_SUB_FILES && entries.every(([, size]) => typeof size === "number" && Number.isSafeInteger(size) && size >= 0)) {
            sub = Object.fromEntries(entries);
        }
    }
    // `roots`: the same bounds as the stdin parse (absolute, <= 4096 chars, <= 16), then the byte cap. Anything else is IGNORED, never a reason to drop the firing.
    let roots;
    if (Array.isArray(o.roots) && o.roots.length > 0 && o.roots.length <= 16) {
        const good = o.roots.filter((r) => typeof r === "string" && r !== "" && r.length <= 4096 && isAbsolute(r));
        const capped = capRoots(good);
        if (capped.length > 0)
            roots = capped;
    }
    return {
        v: o.v,
        at: o.at,
        sid: o.sid,
        event: o.event,
        eof: o.eof,
        transcript: o.transcript,
        cwd: o.cwd,
        ...(keys === undefined ? {} : { keys }),
        ...(o.slug === undefined ? {} : { slug: o.slug }),
        agent: o.agent,
        id: o.id,
        prior,
        ...(o.announced === undefined ? {} : { announced: o.announced }),
        ...(sub === undefined ? {} : { sub }),
        ...(roots === undefined ? {} : { roots }),
    };
}
const LOG_SUFFIX = ".firings.jsonl";
const CURSOR_SUFFIX = ".firings.cursor";
/**
 * Every session that has a firing log: the file stems, oldest-modified first (so a session that has waited longest is served first). A
 * stem is `sanitise(sid)`; it names the log and cursor files and nothing else, because the id to SEND is `Firing.sid`. Never throws.
 * `since`: only the logs written between then and now.
 */
export function firingSessions(home, since) {
    try {
        const dir = targetsDir(home);
        return readdirSync(dir)
            .filter((name) => name.endsWith(LOG_SUFFIX) && name.length > LOG_SUFFIX.length)
            .map((name) => ({ stem: name.slice(0, -LOG_SUFFIX.length), at: modifiedAt(`${dir}/${name}`) }))
            .filter(({ at }) => since === undefined || writtenSince(at, since))
            .sort((a, b) => a.at - b.at || (a.stem < b.stem ? -1 : 1))
            .map((entry) => entry.stem);
    }
    catch {
        return [];
    }
}
/**
 * A stamp of every firing log and cursor: name, size and mtime, one directory listing and one stat each, no file read. The worker compares it
 * with the one it took before its last look: unchanged means no firing was appended and no cursor moved since (an append grows its log), so the
 * look need not be repeated. `null` when it cannot be taken: the caller then looks, as it always did. Never throws.
 * `logsOnly`: has a hook written anything? The cursors are the worker's own.
 */
export function firingStamp(home, logsOnly = false) {
    try {
        const dir = targetsDir(home);
        const parts = [];
        for (const name of readdirSync(dir)) {
            if (!name.endsWith(LOG_SUFFIX) && (logsOnly || !name.endsWith(CURSOR_SUFFIX)))
                continue;
            try {
                const st = statSync(`${dir}/${name}`);
                parts.push(`${name}:${st.size}:${st.mtimeMs}`);
            }
            catch {
                parts.push(`${name}:gone`);
            }
        }
        return parts.sort().join("|");
    }
    catch {
        return null;
    }
}
/** How long a session's log is: it grows with every hook. */
export function firingLogSize(home, stem) {
    try {
        return statSync(`${targetsDir(home)}/${stem}${LOG_SUFFIX}`).size;
    }
    catch {
        return 0;
    }
}
/** A time later than now is a clock that was set back, and says nothing about how long ago it was. */
export const writtenSince = (at, since) => at >= since && at <= Date.now() + 1_000;
function modifiedAt(path) {
    try {
        return statSync(path).mtimeMs;
    }
    catch {
        return 0;
    }
}
/** Forget a session's firing log and cursor (with its target record, on the existing 30-day schedule). Never throws. */
export function forgetFirings(home, sessionId) {
    for (const path of [sessionFiringsPath(home, sessionId), sessionFiringsCursorPath(home, sessionId)]) {
        try {
            rmSync(path, { force: true });
        }
        catch {
            /* an undeletable file is retried next schedule */
        }
    }
}
export const START_OF_LOG = { offset: 0, throws: 0 };
/**
 * The cursor, or the start of the log when it is missing or unreadable. Starting over is SAFE: replaying a consumed firing is a no-op
 * (`firing.eof <= sentOffset`, trap 1), just slower.
 */
export function readCursor(home, sessionId) {
    try {
        const raw = JSON.parse(readFileSync(sessionFiringsCursorPath(home, sessionId), "utf8"));
        const offset = raw.offset;
        const throws = raw.throws;
        if (typeof offset !== "number" || !Number.isSafeInteger(offset) || offset < 0)
            return START_OF_LOG;
        const gaps = gapsIn(raw.gaps);
        return { offset, throws: typeof throws === "number" && Number.isSafeInteger(throws) && throws > 0 ? throws : 0, ...(gaps === undefined ? {} : { gaps }), ...(Array.isArray(raw.closed) ? { closed: raw.closed.filter((key) => typeof key === "string") } : {}) };
    }
    catch {
        return START_OF_LOG;
    }
}
/** `FiringCursor.gaps` as read from disk: the entries that are counts, or nothing. */
function gapsIn(raw) {
    if (raw === null || typeof raw !== "object" || Array.isArray(raw))
        return undefined;
    return Object.fromEntries(Object.entries(raw).filter((entry) => Number.isSafeInteger(entry[1]) && entry[1] >= 0));
}
/**
 * Persist the cursor atomically. ⛔ ONLY A HOLDER OF THE SESSION'S WRITER LOCK may call this, and only after a heartbeat that said the
 * lock is still its own (§3.3: "every cursor write beats first"); a worker that lost its lock writes nothing. Returns false on failure.
 */
export function writeCursor(home, sessionId, cursor) {
    try {
        const path = sessionFiringsCursorPath(home, sessionId);
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
        writeFileAtomic(path, `${JSON.stringify({ v: 1, offset: cursor.offset, throws: cursor.throws, gaps: cursor.gaps, closed: cursor.closed })}\n`, 0o600);
        return true;
    }
    catch {
        return false;
    }
}
/** Move the cursor to `offset`; the throw count and the ledgers' holes belong to the firing it left, so they go. */
export const advanced = (cursor, offset) => ({ offset: Math.max(cursor.offset, offset), throws: 0 });
/** The firing at the cursor made the worker throw once more. */
export const threw = (cursor) => ({ ...cursor, throws: cursor.throws + 1 });
/** Skip the firing at the cursor: it has thrown `MAX_FIRING_THROWS` times. */
export const shouldSkip = (cursor) => cursor.throws >= MAX_FIRING_THROWS;
// --- liveness ------------------------------------------------------------------------------------------------------------------
/**
 * Stamp "this session's hook ran at `atMs`" for one repo key. HOOK-ONLY: the worker runs `deliver` with `byHook: false` and never calls
 * this (it stamps only a RECOVERED firing, as of the hook's own time: `replay.ts`). A JSON object (`{at}`, now `{at, agent}`) rather than a bare number
 * so a field can be added without a format change; the reader ignores unknown fields. Atomic replace. Never throws; false on failure (the commit then
 * falls to the cold rung or goes unrecorded, as today before a first hook).
 *
 * ⛔ **`agent` IS THE TRANSCRIPT ROOT'S AGENT (`agentForTranscript`), NEVER THE HOOK'S `--agent=`.** A Cursor session fires our hook twice, once as
 * `claude-code` and once as `cursor` (T0 X3, L16), with the same sid and the same transcript. Stamping the hook's own agent would let the
 * `claude-code` firing mark a Cursor session as Claude Code, and the `agent_mismatch` veto (`spool.ts`) would then refuse the wrong commit.
 * The caller passes the root's agent, and passes nothing when the transcript is under no agent's root (`unknown`): an absent field reads as "unknown",
 * which never satisfies the veto.
 */
export function stampLive(home, key, atMs, agent) {
    const path = sessionLivePath(home, key);
    if (path === null || !Number.isFinite(atMs) || atMs <= 0)
        return false;
    try {
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
        const stamp = agent !== undefined && KNOWN_AGENTS[agent] === true ? { at: atMs, agent } : { at: atMs };
        writeFileAtomic(path, `${JSON.stringify(stamp)}\n`, 0o600);
        return true;
    }
    catch {
        return false;
    }
}
/**
 * The agents a `.live` stamp may name. `Record<AgentId, true>` so another agent is a COMPILE error here until it is listed: a stamp naming an agent
 * this client does not know reads as "unknown", the same as no field.
 */
const KNOWN_AGENTS = { "claude-code": true, "codex-cli": true, cursor: true, antigravity: true, pi: true };
/** The `.live` stamp at `path`, or null when absent, unreadable or `at` is not a positive number. Unknown fields are ignored; an unknown `agent` reads as null. */
export function readLiveStamp(path) {
    try {
        const raw = JSON.parse(readFileSync(path, "utf8"));
        const at = raw.at;
        if (typeof at !== "number" || !Number.isFinite(at) || at <= 0)
            return null;
        const agent = typeof raw.agent === "string" && Object.hasOwn(KNOWN_AGENTS, raw.agent) ? raw.agent : null;
        return { at, agent };
    }
    catch {
        return null;
    }
}
/** The `.live` stamp's time at `path`, or null when absent, unreadable or not a positive number. Unknown fields are ignored. */
export function readLiveFile(path) {
    return readLiveStamp(path)?.at ?? null;
}
/**
 * ⛔ THE ONE LIVENESS READER (§3.5). A session is live as of the LATER of its state file's `liveAt` (stamped by `deliver()` for a hook
 * delivery) and its `.live` file (stamped by the hook itself, before the worker has delivered anything). All three readers go through
 * this: `liveSessions` and `pendingModeFor` (`spool.ts`) and the two `status` classifiers (`state.ts`). Read straight from the files,
 * never from the mtime: a `finalize` that rewrites a dead session's state must not make it live (VG review 2, D2).
 */
export function liveAtOf(stateLiveAt, livePath) {
    const stamped = livePath === null ? null : readLiveFile(livePath);
    if (stamped === null)
        return stateLiveAt;
    return stateLiveAt === null ? stamped : Math.max(stateLiveAt, stamped);
}
/**
 * Which repo keys a hook stamps `.live` for (§3.5).
 *  - the turn-end repo, when allowed;
 *  - for a dialect that ISOLATES its content records (Claude Code, Codex): also every ledger key in the session's target record;
 *  - for one that does not (Cursor): the turn-end repo ONLY. Sticky targets stay in Cursor's record but are not delivered, and only
 *    delivered targets stamp today. Stamping them would keep a repo Cursor has left live for 30 minutes past every turn, a human's commit
 *    there would become `sole_live_session`, and the row is permanent.
 */
export function liveStampKeys(input) {
    const keys = new Set();
    if (input.turnEnd !== null && input.turnEnd !== "")
        keys.add(input.turnEnd);
    if (input.isolates)
        for (const key of input.recordLedgerKeys)
            if (key !== "")
                keys.add(key);
    return [...keys];
}
//# sourceMappingURL=firing.js.map