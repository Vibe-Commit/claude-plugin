/**
 * Which session a search comes from, where the call itself doesn't say it.
 *
 * CURSOR. Our hook left a note before the call (`cursor_calls.ts`, with what was measured). The id is added when the note fits this call alone
 * and its chat is a main one, the only kind that is recorded under its own id.
 *
 * CLAUDE CODE, when no hook of ours said it. It starts its MCP servers with `CLAUDE_CODE_SESSION_ID`. Measured on 2.1.346 (2026-12-13): a
 * new, a resumed and a forked session each give their own id, but after `/clear` the same server goes on with the id of the session before,
 * while the stamp hook gets the new one.
 *
 * ⛔ SO IT IS USED ONLY WHERE NO HOOK CAN HAVE RECORDED THE RUNNING SESSION, and an old id leaves out nothing by mistake: no hook records
 * before somebody chose on this machine what is captured, and what was recorded first and turned off later counts as a choice
 * (`choiceSaved`). Asked this way and not by looking for hooks, because there are many ways to set one up. Everywhere else the stamp hook
 * is the source (`hooks/stamp.ts`), and a call it did not reach goes without an id.
 *
 * ⛔ A SAVE (`commit_conversation`) NEVER GETS AN ID HERE, not even where a search does. The server keeps it with the session, so a wrong one
 * would show that session to itself from then on. For 24 hours a session saved without one is left out of every search by its owner's agents. For the same
 * reason a save keeps the id it came with only where our stamp hook can have put it there: in Claude Code, once somebody chose on this
 * machine what is captured, or from the plugin, which brings the hook. Anywhere else the model made it up.
 */
import { readGrants } from "../consent.js";
import { isMainChat, takeCaller } from "../cursor_calls.js";
import { CALLER_SESSION_ARG, SAVE_TOOL, SEARCH_TOOLS, SESSION_ID } from "../hooks/stamp.js";
import { isPluginCopy } from "../install.js";
import { choiceSaved } from "../machine_state.js";
/** What Claude Code calls itself at the handshake. ⛔ Not the `--agent=` flag: another agent started from its shell inherits the variable. */
const CLAUDE_CODE = "claude-code";
export function callerSession(m) {
    return (agent, tool, given) => {
        const saves = tool === SAVE_TOOL;
        if ((!saves && !SEARCH_TOOLS.includes(tool)) || typeof given !== "object" || given === null || Array.isArray(given))
            return given;
        const inCursor = agent.kind === "cursor";
        const { [CALLER_SESSION_ARG]: said, ...args } = given;
        if (saves)
            return said !== undefined && agent.clientInfo.name === CLAUDE_CODE && stampCanRun(m) ? given : args;
        // In Claude Code a hook put it there. In Cursor none does, so it is the model's guess and doesn't go out.
        if (said !== undefined && !inCursor)
            return given;
        const id = inCursor ? cursorChat(m, tool, given) : agent.clientInfo.name === CLAUDE_CODE ? claudeSession(m) : null;
        return id === null ? args : { ...args, [CALLER_SESSION_ARG]: id };
    };
}
/** ⛔ `choiceSaved` also says yes where `grants.json` is there and can't be read. For a save that is no proof, and without an id it is safe. */
const stampCanRun = (m) => isPluginCopy(m.selfPath) || (choiceSaved(m.home) && readGrants(m.home).kind !== "unreadable");
function cursorChat(m, tool, given) {
    const chat = takeCaller(m.home, m.startedBy, tool, given, m.nowMs());
    return chat !== null && isMainChat(m.home, chat) ? chat : null;
}
function claudeSession(m) {
    const id = m.env.CLAUDE_CODE_SESSION_ID?.trim() ?? "";
    return SESSION_ID.test(id) && !choiceSaved(m.home) ? id : null;
}
//# sourceMappingURL=caller_session.js.map