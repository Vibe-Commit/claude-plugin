/**
 * A recorded conversation as the messages of a session another agent can open, as Claude Code's session file, which Codex's importer reads too, and as Pi's.
 *
 *   - The person's and the agent's messages, whole and in order. A message another session or a plugin sent says so on its first line.
 *   - A shell command is a `Bash` call directly followed by its result. Every other call is a labelled line in the agent's own text: no tool names are
 *     made up, and an agent is never shown a call to a tool it does not have.
 *   - `MAX_LOADED_BYTES` in all. The messages go in first, newest first, and what tools printed fills the rest, newest first too. The message where the
 *     room ends is loaded from its end. What is not loaded is named in a line at the top, with how to read it.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { arr, int, obj, str } from "../commands/read.js";
import { RESUME } from "../copy/resume.js";
import { isEarlierLink } from "./marker.js";
/** About 120,000 tokens. */
export const MAX_LOADED_BYTES = 480 * 1024;
/** Less room than this is no use to a message that does not fit. */
const MIN_TAIL_BYTES = 1024;
/** The Claude Code version whose session format this writes. */
const FORMAT_VERSION = "2.1.357";
/** The conversations that `pages` of `resume_session` hold, in the order they were read. A turn split over pages is put together again. */
export function recordedFrom(pages) {
    const all = new Map();
    for (const page of pages) {
        const conversation = str(obj(page.conversation).conversation_id) ?? "";
        const one = all.get(conversation) ?? { conversation, continuedFrom: str(obj(page.conversation).continued_from), turns: [] };
        all.set(conversation, one);
        for (const row of arr(page.turns).map(obj)) {
            const turn = int(row.turn) ?? 0;
            let into = one.turns.at(-1);
            if (into?.turn !== turn)
                one.turns.push((into = { turn, status: str(row.status) ?? "", reason: str(row.reason), items: [] }));
            for (const item of arr(row.items).map(obj)) {
                const before = into.items.at(-1);
                if (item.continued !== true || before === undefined)
                    into.items.push({ ...item });
                else
                    for (const key of ["user", "agent", "input", "output"])
                        if (typeof item[key] === "string")
                            before[key] = `${str(before[key]) ?? ""}${item[key]}`;
            }
        }
    }
    return [...all.values()];
}
function entriesOf(of) {
    const opening = of.turns[0]?.items.find((item) => typeof item.user === "string");
    return of.turns.flatMap(({ turn, status, reason, items }) => {
        const at = { of, turn };
        if (status !== "served")
            return [{ ...at, kind: "agent", text: RESUME.turnNotHere(turn, reason ?? status) }];
        return items.flatMap((item) => {
            if (typeof item.user === "string") {
                if (item.user.trim() === "")
                    return [];
                // the message that only says which conversation this one goes on from: that one stands right before it here, or is named at the top
                if (item === opening && isEarlierLink(item.user, RESUME.openingRest))
                    return [];
                return [{ ...at, kind: "user", text: item.from === undefined ? item.user : `[Message from ${String(item.from)}]\n${item.user}` }];
            }
            if (typeof item.agent === "string")
                return item.agent.trim() === "" ? [] : [{ ...at, kind: "agent", text: item.agent }];
            if (typeof item.omitted === "string")
                return [{ ...at, kind: "agent", text: RESUME.leftOut(item.omitted) }];
            if (typeof item.tool !== "string")
                return [];
            const input = str(item.input) ?? "";
            const outcome = str(item.outcome) ?? "";
            return [{ ...at, kind: "call", command: item.shell === true && input.trim() !== "" ? input : null, line: RESUME.toolLine(item.tool, input, outcome), output: str(item.output) ?? "", outcome }];
        });
    });
}
const bytes = (text) => Buffer.byteLength(text, "utf8");
/** How much of the room the messages of these conversations take, counted as `compose` does. */
export const messageBytes = (recorded) => recorded.flatMap(entriesOf).reduce((sum, entry) => sum + (entry.kind === "call" ? 0 : bytes(entry.text)), 0);
/** The last `room` bytes of a text, from the start of a character. */
function endOf(text, room) {
    const all = Buffer.from(text, "utf8");
    let from = all.length - room;
    while (from < all.length && (all[from] & 0xc0) === 0x80)
        from += 1;
    return all.subarray(from).toString("utf8");
}
/**
 * The messages to load. `recorded`: oldest conversation first, the picked one last. `notes`: what else the agent must know, for the line at the top.
 */
export function compose(recorded, notes = [], room = MAX_LOADED_BYTES) {
    const entries = recorded.flatMap(entriesOf);
    let first = entries.length;
    /** The message loaded from its end, whose beginning is missing like all before it. */
    let edge = -1;
    for (let i = entries.length - 1; i >= 0; i -= 1) {
        const entry = entries[i];
        if (entry.kind === "call")
            continue;
        const size = bytes(entry.text);
        if (size > room) {
            if (room >= MIN_TAIL_BYTES) {
                entry.text = `${RESUME.endOnly}\n${endOf(entry.text, room)}`;
                first = edge = i;
                room = 0;
            }
            break;
        }
        room -= size;
        first = i;
    }
    // nothing but calls stands before the first message: they belong to what is loaded
    if (entries.slice(0, first).every((entry) => entry.kind === "call"))
        first = 0;
    const loaded = entries.slice(first);
    const cut = new Map();
    for (const entry of [...loaded].reverse()) {
        if (entry.kind !== "call")
            continue;
        const head = bytes(entry.command ?? entry.line);
        const size = head + bytes(entry.output);
        if (size <= room) {
            room -= size;
            continue;
        }
        cut.set(entry.of, (cut.get(entry.of) ?? 0) + 1);
        entry.output = RESUME.outputLeftOut;
        if (head + bytes(entry.output) <= room)
            room -= head + bytes(entry.output);
        else
            entry.dropped = true;
    }
    const top = [...notes];
    for (const one of recorded) {
        const last = Math.max(0, ...entries.filter((e, i) => (i < first || i === edge) && e.of === one).map((e) => e.turn));
        if (last > 0)
            top.push(RESUME.turnsNotLoaded(one.conversation, last));
        if (cut.has(one))
            top.push(RESUME.callsCut(one.conversation, cut.get(one)));
    }
    const messages = [];
    const say = (role, text) => {
        const before = messages.at(-1);
        if (role === "agent" && before?.role === "agent")
            messages[messages.length - 1] = { role, text: `${before.text}\n\n${text}` };
        else
            messages.push({ role, text });
    };
    if (top.length > 0)
        say("agent", RESUME.topNote(top));
    for (const entry of loaded) {
        if (entry.kind !== "call")
            say(entry.kind, entry.text);
        else if (entry.dropped === true)
            continue;
        else if (entry.command === null)
            say("agent", entry.output === "" ? entry.line : `${entry.line}\n${entry.output}`);
        else {
            const ok = entry.outcome === "exit 0";
            messages.push({ role: "shell", command: entry.command, output: ok ? entry.output : `[${entry.outcome}]\n${entry.output}`.trimEnd(), failed: !ok && entry.outcome.startsWith("exit ") });
        }
    }
    const picked = recorded.at(-1);
    const here = new Set(loaded.filter((e) => e.of === picked).map((e) => e.turn));
    const notLoaded = new Set(entries.filter((e, i) => (i < first || i === edge) && e.of === picked).map((e) => e.turn));
    const total = picked?.turns.length ?? 0;
    return { messages, turnsLoaded: total - [...notLoaded].filter((turn) => !here.has(turn)).length, turnsTotal: total, turnCut: [...notLoaded].some((turn) => here.has(turn)), whole: first === 0 && edge === -1 && cut.size === 0 };
}
/** Claude Code's session file: `text` between its two marker messages, under a new id. */
export function claudeSessionFile(text, given) {
    const lines = [];
    let parentUuid = null;
    const add = (role, content) => {
        const uuid = randomUUID();
        const message = role === "user"
            ? { role, content }
            : { id: `msg_${randomBytes(10).toString("hex")}`, type: "message", role, model: "<synthetic>", content, stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 0, output_tokens: 0 } };
        const timestamp = new Date(given.atMs + lines.length).toISOString();
        lines.push(JSON.stringify({ parentUuid, isSidechain: false, userType: "external", cwd: given.cwd, sessionId: given.sessionId, version: FORMAT_VERSION, type: role, message, uuid, timestamp }));
        parentUuid = uuid;
    };
    add("user", text.start);
    for (const message of text.messages) {
        if (message.role === "shell") {
            const id = `toolu_${randomBytes(12).toString("hex")}`;
            add("assistant", [{ type: "tool_use", id, name: "Bash", input: { command: message.command } }]);
            add("user", [{ type: "tool_result", tool_use_id: id, content: message.output, ...(message.failed ? { is_error: true } : {}) }]);
        }
        else if (message.role === "user")
            add("user", message.text);
        else
            add("assistant", [{ type: "text", text: message.text }]);
    }
    add("user", text.end);
    return `${lines.join("\n")}\n`;
}
/** The version of Pi's session format this writes. */
const PI_FORMAT = 3;
const NO_USAGE = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } };
/**
 * Pi's session file: its name, then `text` between its two marker messages. Pi picks up the model of the last answer. It can't know the one here, so it says so
 * in one line and goes on with the person's own.
 */
export function piSessionFile(text, given) {
    const lines = [JSON.stringify({ type: "session", version: PI_FORMAT, id: given.sessionId, timestamp: new Date(given.atMs).toISOString(), cwd: given.cwd })];
    const ids = new Set();
    let parentId = null;
    const add = (entry) => {
        let id = "";
        do
            id = randomBytes(4).toString("hex");
        while (ids.has(id));
        ids.add(id);
        const { type, ...rest } = entry;
        lines.push(JSON.stringify({ type, id, parentId, timestamp: new Date(given.atMs + lines.length).toISOString(), ...rest }));
        parentId = id;
    };
    const say = (message) => add({ type: "message", message: { ...message, timestamp: given.atMs + lines.length } });
    const agent = (content, stopReason) => say({ role: "assistant", content, api: "openai-completions", provider: "vibecommit", model: "continued", usage: NO_USAGE, stopReason });
    const block = (words) => [{ type: "text", text: words }];
    add({ type: "session_info", name: given.title });
    say({ role: "user", content: block(text.start) });
    for (const message of text.messages) {
        if (message.role === "shell") {
            const id = `call_${randomBytes(12).toString("hex")}`;
            agent([{ type: "toolCall", id, name: "bash", arguments: { command: message.command } }], "toolUse");
            say({ role: "toolResult", toolCallId: id, toolName: "bash", content: block(message.output), isError: message.failed });
        }
        else if (message.role === "user")
            say({ role: "user", content: block(message.text) });
        else
            agent(block(message.text), "stop");
    }
    say({ role: "user", content: block(text.end) });
    return `${lines.join("\n")}\n`;
}
//# sourceMappingURL=session_file.js.map