/**
 * The caller-session stamp: a Claude Code `PreToolUse` hook that adds `caller_session` to VibeCommit's search tools, so the
 * server can leave the calling session out of its own search results (explain_code design D12, the hook rule at its line 207). And to
 * `commit_conversation`, so a session an agent recorded by hand can be left out the same way.
 *
 * What it does, and the rulings it carries (P11, 2026-12-03):
 *   - It acts on EXACTLY eight tool names, compared as whole strings, never by pattern or suffix: `explain_code`, `find_conversations`, `resume_session` and
 *     `commit_conversation` under the npm install's server name (`mcp__vibecommit__…`) and the plugin's
 *     (`mcp__plugin_vibecommit_vibecommit__…`). Another vendor's `find_conversations` never receives the session id, and neither does
 *     any other VibeCommit tool.
 *   - Its output is `updatedInput` ONLY: the tool's own input plus `caller_session`, set to the hook's `session_id`. It never emits a
 *     `permissionDecision`, so the user's permission rules decide whether the call runs, exactly as without the hook.
 *   - Claude Code only. Cursor loads Claude Code's hook config and rewrites a matcher `mcp__<server>__<tool>` to `MCP:<tool>`, which
 *     drops the server (cursor-agent 2026.08.11 bundle), and it applies a Claude-style `updatedInput`. So a payload or environment
 *     carrying a Cursor marker is never stamped, and neither is a Codex payload (`turn_id`): Codex callers are identified by
 *     `_meta.sessionId` on the server, and Cursor callers by the note Cursor's own hook leaves (`cursor_stamp.ts`).
 *   - Any failure lets the call run unstamped: malformed or oversized stdin, a missing or odd session id, an exception, or no stdin
 *     inside the budget. In every case it writes nothing and exits 0. It never exits 2, which would block the user's tool call.
 *
 * Measured (stamp probe, 2026-12-03, Claude Code 2.1.332): the hook's `session_id` equals the capture stream key and the
 * transcript file name, a sub-agent's hook carries the PARENT's `session_id`, and a resumed session keeps it.
 *
 * ⛔ This module is loaded on the hook's fast path (`index.ts` dispatches `stamp` before anything else), so it imports nothing heavy.
 */
/** The eight tool names this hook acts on, as Claude Code names them. Exact strings. */
export const STAMPED_TOOL_NAMES = [
    "mcp__vibecommit__explain_code",
    "mcp__vibecommit__find_conversations",
    "mcp__vibecommit__resume_session",
    "mcp__vibecommit__commit_conversation",
    "mcp__plugin_vibecommit_vibecommit__explain_code",
    "mcp__plugin_vibecommit_vibecommit__find_conversations",
    "mcp__plugin_vibecommit_vibecommit__resume_session",
    "mcp__plugin_vibecommit_vibecommit__commit_conversation",
];
/** The searches, as the server names them: the ones that leave out the session that asks. */
export const SEARCH_TOOLS = ["explain_code", "find_conversations", "resume_session"];
/** The tool an agent records its own session with, as the server names it. */
export const SAVE_TOOL = "commit_conversation";
const STAMPED = new Set(STAMPED_TOOL_NAMES);
/** The argument the server reads. Declared in those tools' input schemas ("set by the VibeCommit capture hook; leave it out"). */
export const CALLER_SESSION_ARG = "caller_session";
/** The Claude Code event the stamp is registered on. */
export const STAMP_EVENT = "PreToolUse";
/**
 * The two clocks, in the same relation as the lifecycle hooks' (`EventBudget`): the hook gives up and exits 0 at
 * `STAMP_CLIENT_BUDGET_MS`, well before Claude Code would kill it at the registered timeout. Measured cost: a hook like this one
 * takes about 5 ms after a ~40 ms Node start.
 */
export const STAMP_REGISTERED_TIMEOUT_MS = 5_000;
export const STAMP_CLIENT_BUDGET_MS = 2_000;
/**
 * A save carries the whole transcript. The server refuses a call over 1 MiB, so anything larger than that and the payload's other fields
 * fails with a stamp or without, and is passed through unstamped. The output is the input again, and is held to the same bound.
 *
 * ⚠ That is far more than a pipe holds, so the answer goes out in parts and the hook stays until the last one is taken (`StampDeps.write`).
 * Measured on Claude Code 2.1.346 (2026-12-13): an `updatedInput` of 4 MB reached the server unchanged, 38 ms after the hook began to write.
 */
export const STAMP_MAX_BYTES = 1024 * 1024 + 64 * 1024;
/** A Claude Code session id: a UUID, which is also the transcript's file name and capture's stream key. Anything else is not stamped. */
export const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Payload keys only another client's hook sends: Cursor (`cursor_version`, `conversation_id`) and Codex (`turn_id`). */
const FOREIGN_PAYLOAD_KEYS = ["cursor_version", "conversation_id", "turn_id"];
/** Environment a Cursor agent sets in its hooks and shells (measured: `CURSOR_INVOKED_AS`; `CURSOR_AGENT` per capture's T0 X3). */
const FOREIGN_ENV_KEYS = ["CURSOR_AGENT", "CURSOR_INVOKED_AS", "CURSOR_CONVERSATION_ID"];
function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}
/**
 * The hook's whole decision, as a pure function of its stdin and environment: the text to print, or `""` for "print nothing, let
 * the call run as it is".
 */
export function stampOutput(raw, env) {
    if (raw.length === 0 || Buffer.byteLength(raw, "utf8") > STAMP_MAX_BYTES)
        return "";
    for (const key of FOREIGN_ENV_KEYS) {
        if ((env[key] ?? "") !== "")
            return "";
    }
    let input;
    try {
        input = JSON.parse(raw);
    }
    catch {
        return "";
    }
    if (!isPlainObject(input))
        return "";
    if (FOREIGN_PAYLOAD_KEYS.some((key) => key in input))
        return "";
    if (input.hook_event_name !== STAMP_EVENT)
        return "";
    if (typeof input.tool_name !== "string" || !STAMPED.has(input.tool_name))
        return "";
    const sessionId = input.session_id;
    if (typeof sessionId !== "string" || !SESSION_ID.test(sessionId))
        return "";
    const toolInput = input.tool_input;
    if (!isPlainObject(toolInput))
        return "";
    // The hook's own session id always wins: an agent cannot name some other session as itself.
    const updatedInput = { ...toolInput, [CALLER_SESSION_ARG]: sessionId };
    const text = JSON.stringify({ hookSpecificOutput: { hookEventName: STAMP_EVENT, updatedInput } });
    return Buffer.byteLength(text, "utf8") > STAMP_MAX_BYTES ? "" : text;
}
/**
 * Run the hook once. Exits 0 exactly once, with the stamp or with nothing: when the answer is out, on any failure, or when the budget runs
 * out, whether stdin or the reader of the answer was too slow. Output is written at most once, and never after the budget fired. An answer
 * cut off there leaves the call unstamped too (measured on 2.1.346: Claude Code makes the call with its own input).
 */
export function runStamp(deps) {
    let done = false;
    const finish = () => {
        if (done)
            return;
        done = true;
        deps.exit(0);
    };
    const setTimer = deps.setTimer ?? ((fn, ms) => setTimeout(fn, ms).unref());
    setTimer(finish, deps.budgetMs ?? STAMP_CLIENT_BUDGET_MS);
    // `async`, so whatever throws on the way, stdin or a closed stdout included, ends as a call that runs unstamped.
    const answer = async () => {
        const text = stampOutput(await deps.readStdin(), deps.env);
        if (done || text === "")
            finish();
        else
            deps.write(text, finish);
    };
    answer().catch(finish);
}
//# sourceMappingURL=stamp.js.map