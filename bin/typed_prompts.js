/**
 * WHO WROTE THE PROMPTS OF A SESSION, AND WHEN. After a switch to the cloud only a prompt that somebody typed since then says that a session goes on
 * (`history_first.ts`). An agent writes much else as its user's text: what it was told by another program, the end of a job in the background, a summary, and the
 * line about a turn that was stopped. None of that is typed.
 *
 * ⛔ In doubt a record is not typed, and it is from before the switch. The session then waits for the next prompt, and nothing goes by mistake. This isn't
 * `isPromptLike` (`pending_bound.ts`), which asks where a turn begins, for sessions that go up anyway.
 */
import { statSync } from "node:fs";
import { agentForTranscript, dialectFor } from "./agents/registry.js";
import { isCopyOfDeleted } from "./deleted_copies.js";
import { deletedPath, readErased } from "./erased_list.js";
import { isFromLocal, localEnd, wasLocals } from "./locals_first.js";
import { switchesToCloud, wasLocalOnce } from "./mode.js";
import { countsTowardCap, isWrittenAfter, isLocalCommand, promptBegins, recordsIn } from "./pending_bound.js";
import { fileState, loadSessionState } from "./state.js";
/** When a record was written. Null: this agent's records have no times (Cursor). */
export function timesOf(home, env, transcript) {
    const { id, recordTimeMs } = dialectFor(agentForTranscript(home, env, transcript));
    return id === "cursor" ? null : recordTimeMs;
}
const TASK_ENDED = /^\s*<task-notification/;
const NOT_TYPED = /^\s*(?:<task-notification|\[Request interrupted by user|This session is being continued from a previous conversation)/;
/** What Codex puts in front of a prompt in its user's name. */
const CODEX_CONTEXT = /^\s*(?:<(?:environment_context|user_instructions|skill|turn_aborted)>|# AGENTS\.md instructions)/;
const fields = (value) => (value !== null && typeof value === "object" ? value : {});
/** The text of a prompt, "" for one that is only a picture. Null: it is what a tool answered. */
function textOf(content) {
    if (!Array.isArray(content))
        return typeof content === "string" ? content : null;
    const parts = content.map(fields);
    if (parts.length === 0 || parts.some(({ type }) => type === "tool_result"))
        return null;
    const text = parts.find((part) => typeof part.text === "string")?.text;
    return typeof text === "string" ? text : "";
}
/** A record that says something in the user's name. Null: any other, and a command that the agent's own program answers. `isTurn`: one that came through the queue can be this. */
function saidIn(record) {
    const payload = fields(record.payload);
    let text = null;
    let isTyped = true;
    if (record.type === "USER_INPUT") {
        text = textOf(record.content) ?? "";
        isTyped = record.source === undefined || record.source === "USER_EXPLICIT";
    }
    else if (record.type === "queue-operation" && record.operation === "enqueue") {
        text = textOf(record.content) ?? "";
        isTyped = false;
    }
    else if (record.type === "user") {
        text = textOf(fields(record.message).content);
        const { kind } = fields(record.origin);
        isTyped = record.isMeta !== true && record.isCompactSummary !== true && record.isSidechain !== true && (record.origin == null || kind === "human");
    }
    else if (record.type === "message" || (record.type === undefined && record.role === "user")) {
        text = (record.role ?? fields(record.message).role) === "user" ? textOf(fields(record.message).content) : null;
    }
    else if (record.type === "event_msg" && payload.type === "user_message") {
        text = textOf(payload.message) ?? "";
    }
    else if (record.type === "response_item" && payload.type === "message" && payload.role === "user") {
        text = textOf(payload.content);
        if (text !== null && CODEX_CONTEXT.test(text))
            return null;
        isTyped = text !== null && !text.trimStart().startsWith("<");
    }
    if (text === null || isLocalCommand(text))
        return null;
    isTyped &&= !NOT_TYPED.test(text);
    return { isTyped, isTurn: record.type === "user" && (isTyped || record.origin != null || TASK_ENDED.test(text)) };
}
/** An agent that isn't running takes a prompt out of its queue at once. */
const AT_ONCE_MS = 1_000;
/** So soon after its `dequeue` a prompt says that its turn began. Measured: 128 of 128 within 2 seconds, on a computer that wasn't slow. */
const BEGINS_MS = 10_000;
/** Two moments that belong together can be noted in the wrong order by this much. More than that says that a clock was ahead. */
const ASIDE_MS = 1_000;
/**
 * Claude Code's queue. ⛔ What is typed into a running turn gets the time when its own turn begins, so it can have been typed in local mode and say otherwise. When it
 * was typed, the record of its `enqueue` says, mostly without the text. So it goes by the order: `dequeue` takes the oldest out, and the prompt right after it is
 * that one; any other was typed while nothing ran, and says so itself.
 * `remove` says that one was given to the running turn, beside an `attachment` that isn't counted again. A process that ended leaves some behind for good, and one
 * that is put in and taken out at once is itself, or every later prompt would look as old as those.
 */
class PromptQueue {
    waiting = [];
    taken = [];
    last;
    note({ operation, content }, at) {
        if (operation === "enqueue")
            this.waiting.push({ at, text: textOf(content) });
        else if (operation === "popAll")
            this.waiting = [];
        else {
            const newest = this.waiting.length - 1;
            const isAtOnce = this.last === "enqueue" && at - (this.waiting[newest]?.at ?? 0) < AT_ONCE_MS;
            const named = content === undefined ? -1 : this.waiting.findIndex(({ text }) => text !== null && text === textOf(content));
            // Not known which one left: the older ones stay, so a prompt is never taken for a later one than it is.
            const [one] = this.waiting.splice(named !== -1 ? named : operation === "dequeue" && !isAtOnce ? 0 : Math.max(0, newest), 1);
            if (operation === "dequeue")
                this.taken = [...(this.last === "dequeue" ? this.taken : []), ...(one === undefined ? [] : [{ typed: one.at, at }])];
        }
        this.last = operation;
    }
    /** When the prompt was typed whose own record says `at`. Put in later than its turn began: by a clock that was ahead then, so nobody knows when, and it is from before. */
    typedAt(at) {
        this.taken = this.taken.filter((one) => at - one.at < BEGINS_MS);
        const typed = this.taken.shift()?.typed ?? at;
        return typed > at + ASIDE_MS ? -Infinity : Math.min(at, typed);
    }
}
/**
 * What local mode recorded was typed there, whatever its time says: a clock that was ahead makes it look later than the switch. ⛔ That only takes prompts away from
 * the ones typed since. All of the file is read for it, because one that was typed ahead in local mode can begin its turn behind this. 0 where local mode recorded
 * nothing, or the file was written anew since and is shorter.
 */
export function recordedTo(home, sessionId, size) {
    const end = localEnd(home, sessionId) ?? 0;
    return end <= size ? end : 0;
}
/** The prompts that begin in `[from, to)`. One before `recorded` wasn't typed since (`recordedTo`), nor one that says it was typed after `seenAt`, the moment somebody saw it: its clock was ahead. Where records have no times, the file's own creation says it of all of them: one that is newer than the switch has nothing from before. */
export function promptsIn(path, from, to, since, timeOf, recorded = 0, seenAt = Infinity) {
    let [typed, before] = [false, false];
    const queue = new PromptQueue();
    try {
        const born = timeOf === null ? statSync(path).birthtimeMs : null;
        for (const { record, start } of recordsIn(path, from, to, /"user|USER_INPUT|"queue-operation"/)) {
            const said = saidIn(record);
            const own = timeOf === null ? born : timeOf(record);
            if (record.type === "queue-operation")
                queue.note(record, own ?? 0);
            if (said === null)
                continue;
            const at = own !== null && said.isTurn ? queue.typedAt(own) : own;
            if (at === null || at < since || at > seenAt + ASIDE_MS || start < recorded)
                before = true;
            else if (said.isTyped)
                typed = true;
            if (typed && before)
                break;
        }
        return { typed, before };
    }
    catch {
        return { typed: false, before: true };
    }
}
/** Codex writes a fork's copied prompts with new times, all in its first moment. */
export const COPIED_MS = 2_000;
/** From when on a prompt of this session was typed since the switch: in a fork of a session that local mode recorded, not before the copy was made. */
export function typedFrom(home, transcript, since) {
    try {
        const [first] = recordsIn(transcript, 0, 1, /"forked_from_id"/);
        const { forked_from_id: original, timestamp } = fields(first?.record.payload);
        if (typeof original !== "string" || !isFromLocal(home, original))
            return since;
        const made = Date.parse(String(timestamp));
        // ⛔ Not known when the copy was made: then nothing in it is known to be typed since.
        return Number.isFinite(made) ? Math.max(since, made + COPIED_MS) : Infinity;
    }
    catch {
        return since;
    }
}
/** An agent may still write for a moment after the hook that says it ended. */
const LATE_MS = 5_000;
/**
 * Is what the file gained after an ending only what its own agent still had to write? Not when a part of the conversation doesn't say when it was written, and not
 * when a prompt is in it, however soon: `promptBegins` doesn't know one with a picture, and none of Codex's.
 */
export function isOwnRest(path, from, to, endedAt, timeOf) {
    if (to <= from)
        return true;
    const latest = (record) => timeOf?.(record) ?? (countsTowardCap(record) ? Infinity : null);
    return timeOf !== null && !promptBegins(path, from, to) && !promptsIn(path, from, to, -Infinity, timeOf).typed && !isWrittenAfter(path, from, to, endedAt + LATE_MS, latest);
}
/**
 * The list of deleted sessions can't be read, so each could be on it (`isDeletedFromLocal`). Not one in which every prompt was typed since the last switch to the
 * cloud, and that local mode has no record of: that one never was in local mode. One that names an original is held as its copy (`isCopyOfDeleted`).
 */
export function isNewWithoutList(home, env, sessionId, transcript) {
    if (readErased(home, deletedPath(home)) !== "unreadable" || wasLocals(home, sessionId))
        return false;
    const { typed, before } = promptsIn(transcript, 0, Infinity, switchesToCloud(home).at(-1) ?? Infinity, timesOf(home, env, transcript));
    return typed && !before;
}
/** Is this session, with nobody's prompt since the last switch to the cloud, still local mode's? For `connect`'s test capture, which no hook speaks for. */
export function isStillLocals(home, env, { sessionId, repoKey, transcript, size }) {
    if (!wasLocalOnce(home))
        return false;
    if (isFromLocal(home, sessionId) || isCopyOfDeleted(home, env, sessionId, transcript))
        return true;
    const { typed, before } = promptsIn(transcript, fileState(loadSessionState(home, { repoKey, sessionId }), "main").sentOffset, size, typedFrom(home, transcript, switchesToCloud(home).at(-1) ?? Infinity), timesOf(home, env, transcript));
    return before && !typed;
}
//# sourceMappingURL=typed_prompts.js.map