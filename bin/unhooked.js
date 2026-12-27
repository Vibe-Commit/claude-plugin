/**
 * MAY A SESSION THAT NO HOOK EVER FIRED FOR BE CLOSED RIGHT AFTER ITS UPLOAD? `backfill` and the check at the end of `connect` ask.
 *
 * The server lists a turn once the next prompt or the end of the session closes it. A session from before the hooks has nobody to close it later, so one that
 * was used a moment ago kept its last turn in no list for good (B0 in the live runs of Pi, 2026-12-24). It is closed in the same run, once nothing in it is
 * still being answered. That does no harm to a session that goes on: its next prompt opens a new turn.
 * ⛔ In the same run or not at all. Closed later, by the drain or a second `backfill`, it could belong to another account, or have been resumed.
 */
import { closeSync, existsSync, openSync, readSync, statSync } from "node:fs";
import { antigravityFinished } from "./agents/antigravity.js";
import { DIALECTS, agentForTranscript, dialectFor } from "./agents/registry.js";
import { liveAtOf } from "./firing.js";
import { onDisk } from "./packed_sessions.js";
import { sessionFileStem, sessionFiringsPath, sessionLivePath } from "./paths.js";
import { linesWithBefore, parsedLine } from "./session_lines.js";
import { findSubagentTranscriptsChecked } from "./session_targets.js";
import { SESSION_LIVE_WINDOW_MS } from "./spool.js";
import { loadSessionState } from "./state.js";
/** Has a hook ever fired for this session? Then its own events close it. */
export function hookFired(home, sessionId, ledgerKeys) {
    return (existsSync(sessionFiringsPath(home, sessionFileStem(sessionId))) ||
        ledgerKeys.some((repoKey) => {
            const key = { repoKey, sessionId };
            const { endedAt, liveAt } = loadSessionState(home, key);
            return endedAt !== null || liveAtOf(liveAt, sessionLivePath(home, key)) !== null;
        }));
}
/** Is this the session of the agent that runs this command? */
export function runsThisCommand(env, sessionId) {
    return DIALECTS.some((dialect) => dialect.sessionIdFromEnv(env) === sessionId);
}
/**
 * Has every reply in the first `size` bytes of the transcript ended, and every sub-agent's? A sub-agent's file that was quiet for `SESSION_LIVE_WINDOW_MS` counts
 * as ended: one that was stopped never says so.
 */
export function repliesEnded(home, env, transcript, size, nowMs) {
    const dialect = dialectFor(agentForTranscript(home, env, transcript));
    if (!lastReplyEnded(dialect, transcript, size, false))
        return false;
    const { found, listFailed } = findSubagentTranscriptsChecked(home, env, transcript, "sizes");
    if (listFailed)
        return false;
    // Its main agent is woken by each sub-agent's report, and goes on with the same turn. Asked of the file as it is now, which may have grown past `size`.
    if (dialect.id === "antigravity" && found.length > 0)
        return antigravityFinished(transcript) && statSync(transcript, { throwIfNoEntry: false })?.size === size;
    return found.every((file) => nowMs - file.mtimeMs >= SESSION_LIVE_WINDOW_MS || lastReplyEnded(dialect, file.path, file.size, true));
}
/** Past this many lines from the end that say nothing, nobody can tell. */
const LOOK_BACK_LINES = 500;
/** ⛔ Every doubt is a no: a file that is just being written, a line that can't be read, an agent whose file doesn't show it. */
function lastReplyEnded({ replyRunning }, path, size, subagent) {
    if (replyRunning === null || size === 0)
        return false;
    let fd = null;
    try {
        fd = openSync(onDisk(path), "r");
        const last = Buffer.alloc(1);
        if (readSync(fd, last, 0, 1, size - 1) !== 1 || last[0] !== 0x0a)
            return false;
        let left = LOOK_BACK_LINES;
        for (const line of linesWithBefore(fd, '"type"', size)) {
            const record = parsedLine(line.bytes);
            if (typeof record !== "object" || record === null)
                return false;
            const running = replyRunning(record, subagent);
            if (running !== null)
                return !running;
            if ((left -= 1) === 0)
                return false;
        }
        return false;
    }
    catch {
        return false;
    }
    finally {
        if (fd !== null)
            closeSync(fd);
    }
}
//# sourceMappingURL=unhooked.js.map