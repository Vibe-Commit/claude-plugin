/**
 * Which Cursor chat a history search comes from. Cursor tells its MCP servers nothing about the chat, but it tells its hooks, so a hook of
 * ours (`hooks/cursor_stamp.ts`) leaves a note before the call and `vibecommit mcp` takes the note that fits the call.
 *
 * Measured with cursor-agent 2026.08.11 (2026-12-13):
 *   - `beforeMCPExecution` ends before the call is made, and its `tool_input` is the call's arguments;
 *   - a sub-agent's call carries an id of its own, and nothing in it names the parent, whose session is the one that is recorded. Its
 *     transcript path has the same form as a main chat's;
 *   - `sessionStart` (a new chat) and `sessionEnd` (also after a resume) carry main chats only. ⛔ Not `stop`: Cursor's server can ask the
 *     client to run that one with an id of its choosing.
 * Read in its code: Cursor starts an MCP server itself, with no shell between them, and the hook through a shell. So the process that
 * started the server is one of those above the hook, and a note from another Cursor never fits.
 *
 * ⛔ EXACT OR NOTHING. A wrong id would let a search return the very session that runs it, so there is no id when no note fits, when notes
 * of two chats do, or when nothing shows that the chat is a main one. The server then leaves out every session of the caller's. For that
 * to be exact, EVERY call leaves a note, also one whose chat gets no id, and the note stays until its call is made: a second note is what
 * shows that a call could be somebody else's.
 *
 * What is left: a call the person refused keeps its note, and the same Cursor makes the same call in another chat within
 * `NOTE_MAX_AGE_MS`, and the hook of that second call did not get to leave a note. Cursor's `afterMCPExecution` could take the first note
 * away, at the price of one more process after every search.
 *
 * ⛔ THE COMMAND LINE ONLY. The desktop app is other code, and whether its sub-agents get a `sessionStart` is not measured. The version in
 * the payload tells the two apart: `2026.08.11-e8db854` here, `3.18.25` there.
 *
 * A note's name holds a hash of the call and the chat's id, its text the processes above the hook, and its time is the call's. The query is
 * not kept.
 */
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cursorCallsDir, cursorMainDir } from "./paths.js";
/** Cursor asks the person to approve a call after the hook and before the call, so a note has to outlive that. */
export const NOTE_MAX_AGE_MS = 2 * 60_000;
/** An older note gives no id any more. It still shows that its chat may yet make the call, for as long as somebody may leave an approval open. */
export const NOTE_KEPT_MS = 24 * 60 * 60_000;
/** A main chat that was neither started nor ended for this long loses its sign, and gets it back when it ends next. */
const MAIN_MAX_AGE_MS = 180 * 24 * 60 * 60_000;
/** The command line's version: its day and its commit. */
const CLI_VERSION = /^\d{4}\.\d{2}\.\d{2}-[0-9a-f]{7,12}$/;
const CHAT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The owner of a note that gives no id. */
const NO_CHAT = "none";
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/** The chat a hook's payload is about, or null for the desktop app and for anything that is not a chat's id. */
export function cliChatOf(payload) {
    const { cursor_version: version, conversation_id: id } = payload;
    return typeof version === "string" && CLI_VERSION.test(version) && typeof id === "string" && CHAT_ID.test(id) ? id : null;
}
/** The same JSON for the same arguments, whatever the order of their keys. */
const inOrder = (_key, value) => isObject(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))) : value;
const digestOf = (tool, args) => createHash("sha256").update(`${tool}\n${JSON.stringify(args, inOrder)}`).digest("hex");
/** Before the call: this chat is about to make it, or one that gets no id (null). `above` are the processes above the hook, or null where they are not known. */
export function noteCall(home, chat, above, tool, args, nowMs) {
    const dir = cursorCallsDir(home);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    removeOlder(dir, nowMs - NOTE_KEPT_MS);
    writeAt(join(dir, `${digestOf(tool, args)}.${chat ?? NO_CHAT}.${randomBytes(4).toString("hex")}`), (above ?? []).join(" "), nowMs);
}
/**
 * The chat that makes this call, and one note of it is used up. `startedBy` is the process that started the server. Null when no note fits,
 * or when notes of more than one chat do. Those stay: the other call is still to come.
 */
export function takeCaller(home, startedBy, tool, args, nowMs) {
    // 1 is above everything: whoever started this server is gone.
    if (startedBy <= 1)
        return null;
    const dir = cursorCallsDir(home);
    const call = `${digestOf(tool, args)}.`;
    try {
        const fitting = readdirSync(dir)
            .filter((name) => name.startsWith(call))
            .map((name) => {
            const path = join(dir, name);
            const above = readFileSync(path, "utf8");
            // No processes: the note could be any Cursor's, so it fits this call, and it vouches for no chat.
            return { path, above, chat: above === "" ? NO_CHAT : name.split(".")[1], atMs: statSync(path).mtimeMs };
        })
            .filter(({ above }) => above === "" || above.split(" ").includes(String(startedBy)))
            .sort((a, b) => b.atMs - a.atMs);
        const [newest] = fitting;
        if (newest === undefined || fitting.some((note) => note.chat !== newest.chat) || nowMs - newest.atMs > NOTE_MAX_AGE_MS)
            return null;
        unlinkSync(newest.path);
        return newest.chat !== undefined && CHAT_ID.test(newest.chat) ? newest.chat : null;
    }
    catch {
        // No folder: the hook never ran. A note that went while it was read, or that stays: another server used it, or it would be used twice.
        return null;
    }
}
/** Cursor started or ended this chat, so it is a main one. */
export function signMainChat(home, chat, nowMs) {
    const dir = cursorMainDir(home);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    removeOlder(dir, nowMs - MAIN_MAX_AGE_MS);
    writeAt(join(dir, chat), "", nowMs);
}
export const isMainChat = (home, chat) => existsSync(join(cursorMainDir(home), chat));
function writeAt(path, text, atMs) {
    writeFileSync(path, text, { mode: 0o600 });
    utimesSync(path, atMs / 1000, atMs / 1000);
}
function removeOlder(dir, beforeMs) {
    for (const name of readdirSync(dir)) {
        try {
            const path = join(dir, name);
            if (statSync(path).mtimeMs < beforeMs)
                unlinkSync(path);
        }
        catch {
            // Another process removed it first.
        }
    }
}
//# sourceMappingURL=cursor_calls.js.map