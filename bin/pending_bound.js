/**
 * THE PROMOTION BOUND — `TODOS[176]`; revised after VG's review of 68eb3a7 (option A, VL ruling 2026-10-05).
 *
 * A pending line is promoted into the wire spool by its own session's running hook. Since the cold rung also holds the
 * lines of a RESUMED session (state file present but not live), a pending line can be days old when that session's hook
 * finally runs: a terminal that still exports the session id, committing by hand, would otherwise have those commits
 * adopted as the session's own the moment it resumed. So a line is promoted only if it was OBSERVED no earlier than the
 * START OF THE TURN the hook is delivering: `observedAt >= turnStart`.
 *
 * ## What "the start of the turn" is — and what 68eb3a7 got wrong
 * 68eb3a7 compared against the FIRST unsent record. Measured with real `claude -p` (VG), that is not the turn start:
 *   1. A session left OPEN and idle (no SessionEnd flush): after a Stop, the first unsent record is the previous Stop's
 *      TRAILING record (attachment / stop_hook_summary), stamped at the OLD Stop time, so a lingering-id commit anywhere in
 *      the idle gap passed `>=` and was adopted.
 *   2. Many real records carry NO timestamp (mode, agent-name, custom-title, last-prompt, permission-mode,
 *      file-history-snapshot, cost-state); "no bound can be computed" then meant "keep", which adopted lines 0.4.0 refused.
 * So the turn start is the timestamp of the first unsent PROMPT-LIKE record, found by SKIPPING everything else:
 *   - `type:"user"` whose `message.content` is a STRING (a tool_result is an array; an `isMeta` record is skipped), or
 *   - `type:"queue-operation"` with `operation:"enqueue"` (the resume-time record `claude -p --resume` writes first), or
 *   - `type:"USER_INPUT"` (Antigravity), whose time is `created_at`, in whole seconds rounded down: never later than the real one.
 *   - `type:"message"` with the role `user` (Pi). Its `!` commands have a role of their own and are skipped: their line is written when the command ends, so
 *     its time is later than a commit made in it. A commit that only such a command made after a long pause can lose its link, and never gets a wrong one.
 * Local slash-command / `!` records are skipped (`LOCAL_RECORD`); a skill command's record is not one of them, it begins a turn.
 * A prompt always precedes the turn's tool calls, so it is never later than a commit made in the turn.
 *
 * ## Which clock is compared to which
 * `observedAt` is the WALL CLOCK of the `post-commit` process (our process clock, written when the line was spooled).
 * The prompt time is the `timestamp` the AGENT wrote on that record. ⛔ NEVER the committer date: it is settable
 * (`GIT_COMMITTER_DATE`, `rebase --committer-date-is-author-date`). STRICT `>=`, no tolerance.
 *
 * ## The scan cap (stated): at most 64 records of conversation, and 8 MiB, from the sent offset — read in 64 KiB chunks
 * 0.4.1 read ONE 64 KiB window; a big record (an attachment, a large tool_result) before the prompt pushed it out in ~1.8% of
 * resumes (VG), and the line was dropped. Now the file is read in chunks until a prompt-like record with a timestamp is
 * found, so a big record no longer hides the prompt. An 8 MiB ceiling stops one pathological record from making a hook read
 * for ever. The 64 are `user` and `assistant` records, and lines that are not a record at all: what the agent writes ABOUT the
 * session between two turns does not count, because it comes in bursts (Claude Code's `data-flow-records`: up to 400 measured
 * between a Stop and the next prompt). A trailing unterminated line is not a record. A prompt beyond either cap is not found.
 *
 * ⚠ A session's SECOND work tree has no ledger of its own (it is sent through the first one's), so its scan starts at byte 0 and
 * the answer is the start of the SESSION. That is looser than the rule above, and it is why the session's opening record matters
 * on every firing, not only the first.
 *
 * ## What happens when no prompt time is found — the two paths differ ON PURPOSE
 *   - STALE-OWN path (the session's state file already existed): the line is DROPPED. That is exactly what 0.4.0 did with
 *     such a line (it never wrote one), so dropping adopts nothing 0.4.0 refused. A line with no `observedAt` is dropped
 *     too: no 0.4.0 client wrote a stale-own pending line, so it cannot be ours.
 *   - FIRST-TURN path (no state file yet): the line is KEPT. There the first record IS the prompt, and keeping is today's
 *     behaviour. A legacy 0.4.0 line (no `observedAt`) is kept on this path only.
 * A prompt dated AFTER the hook's own clock (skew: a record cannot be written ahead of now) disables the bound on both
 * paths (kept): a bound that is demonstrably wrong must not drop a legitimate line.
 *
 * ## The cost, accepted (the safe direction: a lost edge, never a wrong one)
 * A commit whose line is promoted by a hook whose unsent span has no prompt (its tool_result is the first unsent record,
 * e.g. a hook that delivered the tool_use before the commit without refreshing liveAt) is dropped on the stale-own path.
 */
import { closeSync, openSync, readSync } from "node:fs";
import { onDisk } from "./packed_sessions.js";
/** The scan reads this many bytes at a time from the sent offset… */
export const SCAN_CHUNK_BYTES = 64 * 1024;
/** …and at most this many in all (a whole number of chunks). Past it the answer is `none`. */
export const SCAN_MAX_BYTES = 8 * 1024 * 1024;
/** …and passes at most this many records of conversation (`countsTowardCap`). */
export const SCAN_MAX_RECORDS = 64;
const NONE = { kind: "none" };
/**
 * Does this record BEGIN a turn? The one definition, shared by the promotion bound (`turnStart`), by the replay of a `SessionEnd` (`promptBegins`) and by
 * Claude Code's seal guard (`claudeGrowthAllowsSeal`): whatever delivers past such a record takes the turn start away from the commits of its turn.
 */
export function isPromptLike(rec) {
    if (rec.type === "USER_INPUT")
        return true;
    if (rec.type === "message")
        return rec.message?.role === "user";
    if (rec.type === "queue-operation")
        return rec.operation === "enqueue";
    if (rec.type !== "user" || rec.isMeta === true)
        return false;
    const message = rec.message;
    if (message === null || typeof message !== "object")
        return false;
    const content = message.content;
    return typeof content === "string" && !LOCAL_RECORD.test(content);
}
/**
 * A LOCAL record the CLI writes for a slash command or a `!` shell escape (`<command-name>`, `<local-command-…>`, `<bash-…>`)
 * is `type:"user"` with STRING content and not `isMeta`, but it starts no model turn and triggers no Stop. Run as the last thing
 * before an idle spell it is still unsent at the next turn's hook, stamped HOURS before the real prompt, so a lingering-id line
 * observed in between would pass `>=` (VG, cell 12). Skipped. The price is the safe direction: a turn started ONLY by such a
 * record has no turn start, so a stale-own line is dropped. Anchored at the start of the trimmed text: a real prompt that merely
 * MENTIONS a tag still counts.
 *
 * ⛔ `<command-message>` is NOT here. A SKILL or custom command (`/autoplan`) writes its tags in the other order,
 * `<command-message>…` first, and the model answers it: it begins a turn. Measured on this client's own transcripts (Claude Code
 * 2.1.296 to 2.1.346): the model answered 36 of 40 records that start with `<command-message>` (the other 4 were interrupted or
 * typed again), and 5 of 525 that start with `<command-name>`.
 */
const LOCAL_RECORD = /^\s*<(?:command-name>|local-command|bash-)/;
/** The same for a caller that asks who wrote a text. */
export const isLocalCommand = (text) => LOCAL_RECORD.test(text);
/**
 * Every complete line of the open file `fd` from byte `offset` on, with the byte it starts at, read `SCAN_CHUNK_BYTES` at a time and `most` in all.
 * An unterminated tail is not a line.
 */
function* completeLines(fd, offset, most = SCAN_MAX_BYTES) {
    const buf = Buffer.alloc(SCAN_CHUNK_BYTES);
    // A record that crosses a chunk boundary is carried in `partial` as BYTES (never decoded early: a multi-byte character
    // may be cut by the boundary) and decoded only once its newline arrives.
    let partial = [];
    let lineStart = offset;
    let read = 0;
    while (read < most) {
        const got = readSync(fd, buf, 0, SCAN_CHUNK_BYTES, offset + read);
        if (got <= 0)
            return;
        let start = 0;
        for (let nl = buf.indexOf(0x0a, 0); nl !== -1 && nl < got; nl = buf.indexOf(0x0a, start)) {
            const text = Buffer.concat([...partial, buf.subarray(start, nl)]).toString("utf8");
            partial = [];
            start = nl + 1;
            yield { text, start: lineStart };
            lineStart = offset + read + start;
        }
        partial.push(Buffer.from(buf.subarray(start, got))); // copy: `buf` is reused by the next read
        read += got;
    }
}
/**
 * The turn start of the unsent span of `path` beginning at byte `offset`, as the timestamp of the first prompt-like
 * record with a valid timestamp (see the header). `nowMs` is the hook's own clock (the skew guard).
 */
export function turnStart(path, offset, nowMs) {
    if (!Number.isSafeInteger(offset) || offset < 0)
        return NONE;
    let fd = null;
    try {
        fd = openSync(onDisk(path), "r");
        let records = 0;
        for (const { text } of completeLines(fd, offset)) {
            const rec = recordOf(text);
            const found = promptStart(rec, nowMs);
            if (found !== null)
                return found;
            if (countsTowardCap(rec))
                records += 1;
            if (records >= SCAN_MAX_RECORDS)
                return NONE;
        }
        return NONE;
    }
    catch {
        return NONE;
    }
    finally {
        closeQuietly(fd);
    }
}
/**
 * Did a new turn begin in what `path` gained between `from` and `to`: does a prompt-like record START in `[from, to)`? The replay of a `SessionEnd` asks it
 * before it delivers past the size its hook saw (`replay.ts`). No record cap: the question is whether the prompt is in there at all.
 *
 * Whatever cannot be judged is `true`, which keeps the caller at `from`: a file that cannot be read, and more than `SCAN_MAX_BYTES` with no answer, which
 * is far more than the last records of a dying session.
 */
export function promptBegins(path, from, to) {
    if (to <= from)
        return false;
    let fd = null;
    try {
        fd = openSync(onDisk(path), "r");
        for (const { text, start } of completeLines(fd, from)) {
            if (start >= to)
                return false;
            const rec = recordOf(text);
            if (rec !== null && isPromptLike(rec))
                return true;
        }
        return to - from > SCAN_MAX_BYTES;
    }
    catch {
        return true;
    }
    finally {
        closeQuietly(fd);
    }
}
/** The records that start in `[from, to)` and hold `like`, or any without it, all of them, each with its place. Throws when the file can't be read. */
export function* recordsIn(path, from, to, like) {
    if (to <= from)
        return;
    const fd = openSync(onDisk(path), "r");
    try {
        for (const { text, start } of completeLines(fd, from, Infinity)) {
            if (start >= to)
                return;
            const record = like?.test(text) === false ? null : recordOf(text);
            if (record !== null)
                yield { record, start };
        }
    }
    finally {
        closeQuietly(fd);
    }
}
/** Does a record that starts in `[from, to)` say that it was written after `atMs`? One that can't be read is `true`. An agent whose records have no times (Cursor) never says so. */
export function isWrittenAfter(path, from, to, atMs, timeOf) {
    if (to <= from)
        return false;
    let fd = null;
    try {
        fd = openSync(onDisk(path), "r");
        for (const { text, start } of completeLines(fd, from, Infinity)) {
            if (start >= to)
                return false;
            if ((timeOf(recordOf(text)) ?? 0) > atMs)
                return true;
        }
        return false;
    }
    catch {
        return true;
    }
    finally {
        closeQuietly(fd);
    }
}
function closeQuietly(fd) {
    if (fd === null)
        return;
    try {
        closeSync(fd);
    }
    catch {
        /* nothing to do */
    }
}
/** One complete line as a record, or null when it is not a JSON object. */
function recordOf(line) {
    let rec;
    try {
        rec = JSON.parse(line);
    }
    catch {
        return null;
    }
    return rec === null || typeof rec !== "object" || Array.isArray(rec) ? null : rec;
}
/** Is this line part of the conversation, or no record at all? Anything else is metadata, which the record cap does not count. */
export function countsTowardCap(rec) {
    return rec === null || rec.type === "user" || rec.type === "assistant" || rec.type === "message" || rec.type === "PLANNER_RESPONSE" || rec.type === "GENERIC";
}
/** One complete line's record: its turn-start answer if it is a prompt-like record with a valid timestamp, else null. */
function promptStart(r, nowMs) {
    if (r === null || !isPromptLike(r))
        return null;
    const at = r.type === "USER_INPUT" ? r.created_at : r.timestamp;
    if (typeof at !== "string")
        return null;
    const ms = Date.parse(at);
    if (!Number.isFinite(ms))
        return null;
    return ms > nowMs ? { kind: "future" } : { kind: "ts", ms };
}
/** Keep (promote) this pending line? See the header for the two paths. */
export function keepsPendingLine(line, bound, mode) {
    if (bound.kind === "future")
        return true;
    if (bound.kind === "none")
        return mode === "first-turn";
    if (line.observedAt === undefined)
        return mode === "first-turn";
    return line.observedAt >= bound.ms;
}
//# sourceMappingURL=pending_bound.js.map