/**
 * SESSIONS OF THE CLOUD'S MODE THAT WAIT WITHOUT A WORD. A hook that by the clock came in local mode speaks for nothing (`wasLocalAt`), so what it saw isn't uploaded.
 * It is an older client's, or one of the cloud's from before the clock was set back. ⛔ The mode file looks the same for both, so nobody can tell them apart, and
 * both wait for the next prompt in the session. `status` says so, until it has gone up.
 *
 * The last switch to the cloud can also lie in the future: the clock was ahead then, or is behind now. ⛔ That looks the same too, so the moment stays as it is, and
 * until then every hook counts as one from local mode. `status` names the time from which a prompt helps, also for a session that local mode recorded and somebody
 * went on with: it waits for the same moment (`mayGo` in `history_first.ts`), and after that for a prompt, like the others.
 */
import { existsSync } from "node:fs";
import { clockAfter } from "./copy/index.js";
import { HISTORY } from "./copy/history.js";
import { LOCAL } from "./copy/local.js";
import { isErased } from "./erased_list.js";
import { firingSessions, readCursor, readFirings } from "./firing.js";
import { channelCommand } from "./install.js";
import { wasLocals } from "./locals_first.js";
import { switchesToCloud, wasLocalAt, wasLocalOnce } from "./mode.js";
import { onDisk } from "./packed_sessions.js";
import { ingestUrl } from "./post.js";
import { loadTargetRecord, standingNow } from "./session_targets.js";
import { fileState, loadSessionState } from "./state.js";
import { wrap } from "./term.js";
import { otherAccountOf } from "./upload_account.js";
/** How many there are, of repositories that are chosen now. */
export function heldSessions(home, env, nowMs) {
    const url = ingestUrl(env);
    if (url === null || !wasLocalOnce(home))
        return 0;
    const isToCome = (switchesToCloud(home).at(-1) ?? 0) > nowMs;
    return firingSessions(home).filter((stem) => {
        // One with a hook that nobody has looked at yet is counted as behind (`uploader_view.ts`).
        if (readFirings(home, stem, readCursor(home, stem).offset).firings.length > 0)
            return false;
        const last = readFirings(home, stem).firings.at(-1)?.firing;
        if (last === undefined || !(wasLocalAt(home, last.at) || (isToCome && wasLocals(home, last.sid))) || isErased(home, last.sid) || otherAccountOf(home, { url, env }, last.id) !== null)
            return false;
        // Its own file is gone: nothing can upload it any more.
        if (!existsSync(onDisk(last.transcript)))
            return false;
        return (loadTargetRecord(home, last.sid)?.targets ?? []).some(({ kind, ledgerKey: repoKey, slug }) => kind === "repo" && fileState(loadSessionState(home, { repoKey, sessionId: last.sid }), "main").sentOffset < last.eof && standingNow(home, last.sid, repoKey, slug) === "granted");
    }).length;
}
/** So far away, it isn't worth waiting for. */
const LONG_MS = 86_400_000;
export function heldSessionLines(ctx) {
    const [until, now] = [switchesToCloud(ctx.home).at(-1) ?? 0, ctx.now().getTime()];
    const count = heldSessions(ctx.home, ctx.env, now);
    if (count === 0)
        return [];
    const command = (one) => channelCommand(ctx.env, ctx.selfPath, one);
    const notes = [HISTORY.held(count, until > now ? clockAfter(until, now) : null), ...(until - now > LONG_MS ? [HISTORY.heldLong(command(LOCAL.connectCommand), command(LOCAL.toCloudCommand))] : [])];
    return notes.flatMap((note) => ["", ...wrap(note, 2)]);
}
//# sourceMappingURL=held_sessions.js.map