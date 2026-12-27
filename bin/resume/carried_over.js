/**
 * ⛔ WHICH BYTES OF A SESSION FILE NEVER LEAVE THIS COMPUTER: the conversation `vibecommit resume` loaded into it.
 *
 * That conversation is recorded already, under its own repository and team. Sent again, it would show up inside the new session, to whoever reads the
 * repository the person resumed in. So the span between the two marker messages (`marker.ts`), with every copy of the second, is never sent.
 *
 * ONE PLACE WORKS THE SPAN OUT, and everything that reads a session file to send it or to judge it asks here: delivery (`post.ts`) moves past it, `readSpan`
 * (`hooks/entry.ts`), which every upload goes through, refuses to read any of it, and the repository scan and its look-back reader (`session_targets.ts`)
 * take no evidence from it. Every file is judged on its own, sub-agents' files included.
 *
 *   - The start line counts only as the session's FIRST message. The same words later are ordinary text.
 *   - An end line counts only with the start line's own code. An older one, inside the loaded conversation, has another.
 *   - A first message that sets out to be a start line, with a code this computer did not sign or no end line for it: DAMAGED. Where the loaded part stops
 *     is unknown, so nothing of the file is sent.
 *   - NO START LINE, but an end line of ours in the part not sent yet: a copy that lost its beginning (a sub-agent given the last part of its parent's
 *     history). Nothing up to and including that line is sent.
 *
 * A fork copies the loaded conversation with its two lines, so the rule holds there with no note kept beside the session. In Pi the whole copy is held back,
 * whatever is in it, and so is everything after the session changed its folder (`until`): both are worked out in `agents/pi_held.ts`, and this rule reads on
 * behind the copy.
 *
 * It also says whether the agent's own words about the session can be about the loaded one (`retold`): its automatic title, its recap, its compaction
 * record. True for a session with a start line, and for a file that STARTS at a compaction summary: a fork made after a compaction begins there, with
 * neither line, and nothing in it says what it was forked from. And for a file that lost its start line and has an end line: true for as long as the file
 * is sent, which is why delivery keeps it in the file's state (`resumeRetold`) and hands it back here. Such records are not sent (`redact.ts`).
 */
import { closeSync, constants, fstatSync, openSync } from "node:fs";
import { piFactsOf, piHeld } from "../agents/pi_held.js";
import { onDisk } from "../packed_sessions.js";
import { piSessionOf } from "../paths.js";
import { linesFrom, linesWith, parsedLine } from "../session_lines.js";
import { END_NEEDLE, readEnd, readStart, START_NEEDLE } from "./marker.js";
/** The bytes held back that a reader at `at` meets next, or null. What nothing is sent after (`until`) is held back to the end of the file, however long it gets. */
export function heldAfter({ held, until }, at) {
    if (until === undefined || held?.damaged === true)
        return held;
    if (held !== null && held.to >= until)
        return { from: Math.min(held.from, until), to: Number.MAX_SAFE_INTEGER };
    return held !== null && at < held.to ? held : { from: until, to: Number.MAX_SAFE_INTEGER };
}
/** An agent can write one message in two forms, with records of its own between them: how many lines after an end line may hold its other copy. */
const COPY_LINES = 16;
/** What a `user` record that only echoes a slash command begins with. */
const SLASH_ECHOES = ["<local-command-", "<command-name>", "<command-message>", "<command-args>"];
const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const joined = (parts, by) => {
    if (typeof parts === "string")
        return parts;
    if (!Array.isArray(parts))
        return null;
    const texts = parts.flatMap((p) => (isObj(p) && typeof p.text === "string" ? [p.text] : []));
    return texts.length === 0 ? null : texts.join(by);
};
/** What stands in an agent's own tag around the person's words. Up to its LAST closing tag: the words can hold one too. */
const within = (text, tag) => {
    const open = text.indexOf(`<${tag}>`);
    if (open === -1)
        return text;
    const close = text.lastIndexOf(`</${tag}>`);
    return text.slice(open + tag.length + 2, close < open ? text.length : close);
};
/**
 * The message to the agent that a record holds, in the five agents' forms, else null. `injected`: a form that also carries text no person sent (Codex's
 * `response_item` twin of a message, which is also how it hands the agent its instructions), so by itself it does not make a first message.
 */
function messageOf(record) {
    if (!isObj(record))
        return null;
    const payload = isObj(record.payload) ? record.payload : null;
    if (payload !== null) {
        if (record.type === "event_msg" && payload.type === "user_message" && typeof payload.message === "string")
            return { text: payload.message };
        const item = isObj(payload.item) ? payload.item : null;
        if (record.type === "event_msg" && payload.type === "item_completed" && item?.type === "UserMessage")
            return { text: joined(item.content, "") ?? "" };
        if (record.type === "response_item" && payload.type === "message" && payload.role === "user")
            return { text: joined(payload.content, "") ?? "", injected: true };
        return null;
    }
    if (record.type === "USER_INPUT" && typeof record.content === "string")
        return { text: within(record.content, "USER_REQUEST") };
    const message = isObj(record.message) ? record.message : null;
    if (record.type === "message")
        return message?.role === "user" ? { text: joined(message.content, "\n") ?? "" } : null; // Pi
    if (message === null || (record.type !== "user" && record.role !== "user"))
        return null;
    // Claude Code's own notes and its summary of the conversation are `user` records too, and so are the echoes of a slash command
    if (record.isMeta === true || record.isCompactSummary === true)
        return null;
    const text = joined(message.content, "\n");
    if (text === null || SLASH_ECHOES.some((tag) => text.trimStart().startsWith(tag)))
        return null;
    // Cursor's records have a role and no type, and only Cursor puts the tag there: in Claude Code's it is part of what the person wrote
    return { text: record.type === "user" ? text : within(text, "user_query") };
}
/** The message a line holds, when the line can hold one at all (`needle`: only when it has these bytes). */
function messageIn(bytes, needle) {
    if (needle !== undefined ? !bytes.includes(needle) : !(bytes.includes("user") || bytes.includes("User") || bytes.includes("USER")))
        return null;
    return messageOf(parsedLine(bytes));
}
/** What a file's beginning says, read from `at`: a start line and what it holds back, or no start line at all (`held` null). */
function fromTheStart(home, fd, size, at) {
    let retold = false;
    let start = null;
    let end = null;
    let since = 0;
    for (const line of linesFrom(fd, at, size)) {
        if (start === null) {
            const message = messageIn(line.bytes);
            if (message === null) {
                if (!retold && line.bytes.includes("isCompactSummary"))
                    retold = parsedLine(line.bytes)?.isCompactSummary === true;
                continue;
            }
            const verdict = readStart(home, message.text);
            if (verdict === "damaged")
                return { held: { from: 0, to: size, damaged: true }, retold: true };
            if (verdict !== null)
                start = { code: verdict.code, from: line.end };
            else if (message.injected !== true)
                break; // the first message, and no start line
            continue;
        }
        if (end === null && line.start === start.from && messageIsStart(home, line.bytes, start.code)) {
            start = { ...start, from: line.end }; // the start line's other copy, right behind it
            continue;
        }
        const message = messageIn(line.bytes, END_NEEDLE);
        if (message !== null && readEnd(home, message.text) === start.code) {
            end = line.end;
            since = 0;
        }
        else if (end !== null) {
            since += 1;
            if (since > COPY_LINES || messageIn(line.bytes) !== null)
                break;
        }
    }
    if (start === null)
        return { held: null, retold };
    return { held: end === null ? { from: 0, to: size, damaged: true } : { from: start.from, to: end }, retold: true };
}
/** Where the last end line of ours in `[from, to)` ends, or null. */
function lastEndLine(home, fd, from, to, size) {
    let last = null;
    for (const line of linesWith(fd, END_NEEDLE, from, to, size)) {
        const message = messageIn(line.bytes, END_NEEDLE);
        if (message !== null && readEnd(home, message.text) !== null)
            last = line.end;
    }
    return last;
}
const messageIsStart = (home, bytes, code) => {
    const message = messageIn(bytes, START_NEEDLE);
    const verdict = message === null ? null : readStart(home, message.text);
    return verdict !== null && verdict !== "damaged" && verdict.code === code;
};
const NOTHING = { held: null, retold: false };
/**
 * One hook asks about a file many times (the scan, delivery, each read of a delta), each time from a later byte: what is known of the same bytes is kept.
 * `lastEnd`: of the bytes from `searchedFrom` on, for a file without a start line.
 */
const known = new Map();
const KNOWN_MAX = 32;
/** The files that lost their start line and had an end line of ours, with their size as they grow: found here, or told by the session's state. */
const lostStart = new Map();
/**
 * What of the file at `path` was carried over from another session. `sent`: the offset below which its bytes have gone already (or were judged already).
 * `retold`: what the session's state says of the file (`resumeRetold`): the end line it had can lie below `sent`, where nobody looks again.
 * A file that is not there holds nothing. ⛔ THROWS when the file is there and can't be read: a caller that can't know must not send.
 */
export function carriedOver(home, path, sent, retold = false) {
    let fd;
    try {
        fd = openSync(onDisk(path), constants.O_RDONLY | constants.O_NONBLOCK);
    }
    catch (error) {
        if (error.code === "ENOENT")
            return NOTHING;
        throw error;
    }
    try {
        const stat = fstatSync(fd);
        if (!stat.isFile())
            return NOTHING;
        const name = [home, path, stat.dev, stat.ino].join("\0");
        const isPi = piSessionOf(path) !== null;
        const id = [name, stat.size, stat.mtimeMs, isPi ? piFactsOf(home, path) : ""].join("\0");
        let file = known.get(id);
        if (file === undefined) {
            const pi = isPi ? piHeld(home, path, fd, stat.size) : null;
            // a fork from inside a loaded conversation has its start line and not its end line, so the look begins behind what the fork copied
            file = { pi, start: fromTheStart(home, fd, stat.size, pi?.recorded?.to ?? 0), searchedFrom: stat.size, lastEnd: null };
            if (known.size >= KNOWN_MAX)
                known.clear();
            known.set(id, file);
        }
        const until = file.pi === null || file.pi.until === null ? {} : { until: file.pi.until };
        const recorded = file.pi?.recorded ?? null;
        const both = (more) => recorded === null || more?.damaged === true ? more : { from: recorded.from, to: Math.max(recorded.to, more?.to ?? 0) };
        if (file.start.held !== null)
            return { ...file.start, ...until, held: both(file.start.held) };
        // no start line: only an end line in what was not sent yet can still hold something back
        const unsent = sent > stat.size ? 0 : sent;
        if (unsent < file.searchedFrom) {
            file.lastEnd ??= lastEndLine(home, fd, unsent, file.searchedFrom, stat.size);
            file.searchedFrom = unsent;
        }
        // a file that got shorter is another one now
        if (stat.size < (lostStart.get(name) ?? 0))
            lostStart.delete(name);
        if (retold || file.lastEnd !== null || lostStart.has(name))
            lostStart.set(name, stat.size);
        const held = both(file.lastEnd === null || file.lastEnd <= unsent ? null : { from: 0, to: file.lastEnd });
        return { held, retold: file.start.retold || lostStart.has(name), ...until };
    }
    finally {
        closeSync(fd);
    }
}
//# sourceMappingURL=carried_over.js.map