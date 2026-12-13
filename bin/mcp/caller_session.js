/**
 * Which Claude Code session a search comes from, when no hook of ours said it.
 *
 * Claude Code starts its MCP servers with `CLAUDE_CODE_SESSION_ID`. Measured on 2.1.346 (2026-12-13): a new, a resumed and a forked session
 * each give their own id, but after `/clear` the same server goes on with the id of the session before, while the stamp hook gets the new one.
 *
 * ⛔ SO IT IS USED ONLY WHERE THE RUNNING SESSION CAN'T BE AT THE SERVER, and an old id leaves out nothing by mistake:
 *   - no hook records before somebody chose on this machine what is captured, and what was recorded first and turned off later counts as a
 *     choice (`choiceSaved`). Asked this way and not by looking for hooks, because there are many ways to set one up;
 *   - no agent on this machine recorded its own session with `commit_conversation`. The server leaves a session out by the id its hooks sent,
 *     and one recorded that way has none, so there even the right id would let the search return it.
 * Everywhere else the stamp hook is the source (`hooks/stamp.ts`), and a call it did not reach goes without an id.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { CALLER_SESSION_ARG, SESSION_ID, STAMPED_TOOL_NAMES } from "../hooks/stamp.js";
import { choiceSaved } from "../machine_state.js";
import { agentRecordedPath } from "../paths.js";
/** The two tools that take the argument, as the server names them. */
const SEARCHES = new Set(STAMPED_TOOL_NAMES.map((name) => name.slice(name.lastIndexOf("__") + 2)));
/** The tool an agent records its own session with. */
const RECORDS = "commit_conversation";
/** What Claude Code calls itself at the handshake. ⛔ Not the `--agent=` flag: another agent started from its shell inherits the variable. */
const CLAUDE_CODE = "claude-code";
export function callerSession(m) {
    /** An agent of this process recorded its session, and the file that says so for later ones may not be there. */
    let recorded = false;
    return (client, tool, given) => {
        if (tool === RECORDS) {
            // Before the call goes out, and in a file: a resumed session has a new server process.
            recorded = true;
            noteRecording(m.home);
        }
        if (client !== CLAUDE_CODE || !SEARCHES.has(tool))
            return given;
        if (typeof given !== "object" || given === null || Array.isArray(given) || CALLER_SESSION_ARG in given)
            return given;
        const id = m.env.CLAUDE_CODE_SESSION_ID?.trim() ?? "";
        if (!SESSION_ID.test(id) || recorded || existsSync(agentRecordedPath(m.home)) || choiceSaved(m.home))
            return given;
        return { ...given, [CALLER_SESSION_ARG]: id };
    };
}
function noteRecording(home) {
    const path = agentRecordedPath(home);
    try {
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
        writeFileSync(path, "", { mode: 0o600 });
    }
    catch {
        // The call still goes out. `recorded` holds for the rest of this process.
    }
}
//# sourceMappingURL=caller_session.js.map