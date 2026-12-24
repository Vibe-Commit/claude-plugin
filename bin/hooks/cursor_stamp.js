/**
 * The caller's chat, in Cursor: `vibecommit stamp --agent=cursor`, which Cursor runs on `beforeMCPExecution`. It leaves the note that
 * `vibecommit mcp` takes when the call arrives (`cursor_calls.ts`). Claude Code's stamp (`stamp.ts`) can write the id into the call itself;
 * here the call belongs to Cursor, and the id never goes into another vendor's tool input.
 *
 *   - It acts on our search tools only, and only for our own server: a command that starts `vibecommit mcp`. ⛔ Whatever the server is
 *     called and whichever agent the flag names, because each such server takes notes from the same folder: a call without a note of its own
 *     could take another chat's. For any other server nothing is read further and nothing is kept.
 *   - ⛔ It answers `{}` every time: no `permission`, so whether the call runs is decided by Cursor and the person, exactly as without it.
 *     It always exits 0: exit 2 would block the call.
 */
import { cliChatOf, noteCall } from "../cursor_calls.js";
import { readAncestors } from "../process_ancestry.js";
import { SEARCH_TOOLS } from "./stamp.js";
export const CURSOR_STAMP_EVENT = "beforeMCPExecution";
/**
 * Cursor tests a matcher against `MCP:<tool>`. Where it doesn't, the check below leaves every other tool alone. One entry each: an entry is known as ours by
 * its matcher, so a search that is added gets an entry of its own, and the ones people already have stay as they are.
 */
export const CURSOR_STAMP_MATCHERS = ["^MCP:(explain_code|find_conversations)$", "^MCP:resume_session$"];
/** `vibecommit mcp`, however it is started: by `connect` with a flag (Claude Code's too, whose setup Cursor can read), or from the docs without one. */
const OUR_COMMAND = /\smcp(?:\s--agent=\S+)?$/;
/** A search is a handful of short strings. */
const MAX_STDIN_BYTES = 64 * 1024;
/** What `connect` writes into Cursor's file, and how long the input may take. Looking up the processes above has a second of its own, at most. */
export const CURSOR_STAMP_REGISTERED_TIMEOUT_MS = 3_000;
export const CURSOR_STAMP_BUDGET_MS = 1_500;
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/**
 * Leave the note, when this is a call to one of our searches, also for a chat that gets no id (`cursor_calls.ts` says why). Throws on input
 * that is not what Cursor sends.
 */
export function noteFrom(raw, home, above, nowMs) {
    if (Buffer.byteLength(raw, "utf8") > MAX_STDIN_BYTES)
        return;
    const payload = JSON.parse(raw);
    if (!isObject(payload) || payload.hook_event_name !== CURSOR_STAMP_EVENT)
        return;
    const { tool_name: tool, tool_input: input, command } = payload;
    if (typeof tool !== "string" || !SEARCH_TOOLS.includes(tool) || typeof command !== "string" || !OUR_COMMAND.test(command))
        return;
    const args = typeof input === "string" ? JSON.parse(input) : input;
    if (isObject(args))
        noteCall(home, cliChatOf(payload), above(), tool, args, nowMs);
}
/** Run the hook once: answer and exit 0, whatever happened, and in time. */
export function runCursorStamp(deps) {
    let done = false;
    const finish = () => {
        if (done)
            return;
        done = true;
        try {
            deps.write("{}");
        }
        catch {
            // Cursor closed the pipe: it reads no answer as no decision.
        }
        deps.exit(0);
    };
    setTimeout(finish, CURSOR_STAMP_BUDGET_MS).unref();
    deps
        .readStdin()
        .then((raw) => {
        if (!done)
            noteFrom(raw, deps.home, () => readAncestors()?.map((one) => one.pid) ?? null, deps.nowMs());
    })
        .catch(() => undefined)
        .then(finish);
}
//# sourceMappingURL=cursor_stamp.js.map