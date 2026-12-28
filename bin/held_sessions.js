/**
 * SESSIONS OF THE CLOUD'S MODE THAT WAIT WITHOUT A WORD. A hook that by the clock came in local mode speaks for nothing (`wasLocalAt`), so what it saw isn't uploaded.
 * It is an older client's, or one of the cloud's from before the clock was set back. ⛔ The mode file looks the same for both, so nobody can tell them apart, and
 * both wait for the next prompt in the session. `status` says so, until it has gone up.
 *
 * The last switch to the cloud can also lie in the future: the clock was ahead then, or is behind now. ⛔ That looks the same too, so the moment stays as it is, and
 * until then every hook counts as one from local mode. `status` names the time from which a prompt helps, also for a session that local mode recorded and somebody
 * went on with: it waits for the same moment (`mayGo` in `history_first.ts`), and after that for a prompt, like the others.
 */
import { existsSync, statSync } from "node:fs";
import { clockAfter } from "./copy/index.js";
import { HISTORY } from "./copy/history.js";
import { LOCAL } from "./copy/local.js";
import { deletedPath, isErased, readErased } from "./erased_list.js";
import { firingSessions, readCursor, readFirings } from "./firing.js";
import { channelCommand } from "./install.js";
import { deletedAs } from "./deleted_copies.js";
import { isDeletedFromLocal, localEnd, wasLocals } from "./locals_first.js";
import { deleteDue, switchesToCloud, wasLocalAt, wasLocalOnce } from "./mode.js";
import { onDisk } from "./packed_sessions.js";
import { countsTowardCap, recordsIn } from "./pending_bound.js";
import { ingestUrl } from "./post.js";
import { loadTargetRecord, standingNow } from "./session_targets.js";
import { fileState, loadSessionState } from "./state.js";
import { wrap } from "./term.js";
import { promptsIn, recordedTo, timesOf, typedFrom } from "./typed_prompts.js";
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
        if (last === undefined || !(wasLocalAt(home, last.at) || (isToCome && wasLocals(home, last.sid))) || isErased(home, last.sid) || isDeletedFromLocal(home, last.sid) || otherAccountOf(home, { url, env }, last.id) !== null)
            return false;
        // Its own file is gone: nothing can upload it any more.
        if (!existsSync(onDisk(last.transcript)))
            return false;
        return (loadTargetRecord(home, last.sid)?.targets ?? []).some(({ kind, ledgerKey: repoKey, slug }) => kind === "repo" && fileState(loadSessionState(home, { repoKey, sessionId: last.sid }), "main").sentOffset < last.eof && standingNow(home, last.sid, repoKey, slug) === "granted");
    }).length;
}
/**
 * Sessions whose records from local mode were deleted, and copies of them, that somebody went on with since: nothing more of them is uploaded, and a new prompt changes
 * nothing (`mayGo`). ⛔ Nobody notes when one was deleted, and the computer can have been in local mode again since. So a prompt after the first switch to the cloud
 * counts, as long as something of the session isn't in the account: one too many does less harm than none.
 */
export function deletedSessionsInUse(home, env) {
    const count = { itself: 0, copy: 0 };
    if (!wasLocalOnce(home))
        return count;
    for (const stem of firingSessions(home)) {
        const last = readFirings(home, stem).firings.at(-1)?.firing;
        if (last === undefined || isErased(home, last.sid) || !existsSync(onDisk(last.transcript)))
            continue;
        const as = deletedAs(home, env, last.sid, last.transcript);
        if (as === null)
            continue;
        const { size } = statSync(onDisk(last.transcript));
        if (!promptsIn(last.transcript, 0, size, switchesToCloud(home)[0] ?? Infinity, timesOf(home, env, last.transcript), recordedTo(home, last.sid, size)).typed)
            continue;
        const isMissing = (repoKey) => {
            const { sentOffset } = fileState(loadSessionState(home, { repoKey, sessionId: last.sid }), "main");
            return sentOffset < last.eof || sentOffset > size;
        };
        if ((loadTargetRecord(home, last.sid)?.targets ?? []).some(({ kind, ledgerKey, slug }) => kind === "repo" && isMissing(ledgerKey) && standingNow(home, last.sid, ledgerKey, slug) === "granted"))
            count[as] += 1;
    }
    return count;
}
/**
 * Does this session go on here behind what the account has of it, and does that stay here? Its part there can be closed since before local mode, so the account says
 * that nothing is missing. For whoever reads it there to go on with it.
 */
export function goesOnHere(home, env, sessionId, transcript) {
    if (!wasLocalOnce(home))
        return false;
    try {
        const { size } = statSync(onDisk(transcript));
        const sent = Math.max(0, ...(loadTargetRecord(home, sessionId)?.targets ?? []).map(({ ledgerKey: repoKey }) => fileState(loadSessionState(home, { repoKey, sessionId }), "main").sentOffset));
        // Only what was said. An agent also writes a line or two when a window is closed.
        if (![...recordsIn(transcript, sent, size)].some(({ record }) => countsTowardCap(record) || record.type === "response_item"))
            return false;
        if (isDeletedFromLocal(home, sessionId))
            return true;
        const [from, timeOf] = [typedFrom(home, transcript, switchesToCloud(home).at(-1) ?? Infinity), timesOf(home, env, transcript)];
        // With a new prompt it goes up with the next hook.
        if (promptsIn(transcript, 0, size, from, timeOf, recordedTo(home, sessionId, size), Date.now()).typed)
            return false;
        return (localEnd(home, sessionId) ?? 0) > sent || promptsIn(transcript, sent, size, from, timeOf).before;
    }
    catch {
        return false;
    }
}
/** So far away, it isn't worth waiting for. */
const LONG_MS = 86_400_000;
export function heldSessionLines(ctx) {
    const [until, now] = [switchesToCloud(ctx.home).at(-1) ?? 0, ctx.now().getTime()];
    const count = heldSessions(ctx.home, ctx.env, now);
    const inUse = deletedSessionsInUse(ctx.home, ctx.env);
    const isWaiting = deleteDue(ctx.home) !== null;
    const isUnreadable = wasLocalOnce(ctx.home) && readErased(ctx.home, deletedPath(ctx.home)) === "unreadable";
    const deleted = isUnreadable ? [HISTORY.deletedListInTheWay] : [...(inUse.itself > 0 ? [HISTORY.deletedInUse(inUse.itself, isWaiting)] : []), ...(inUse.copy > 0 ? [HISTORY.deletedCopiesInUse(inUse.copy, isWaiting)] : [])];
    if (count === 0)
        return deleted.flatMap((note) => ["", ...wrap(note, 2)]);
    const command = (one) => channelCommand(ctx.env, ctx.selfPath, one);
    const notes = [HISTORY.held(count, until > now ? clockAfter(until, now) : null), ...(until - now > LONG_MS ? [HISTORY.heldLong(command(LOCAL.connectCommand), command(LOCAL.toCloudCommand))] : []), ...deleted];
    return notes.flatMap((note) => ["", ...wrap(note, 2)]);
}
//# sourceMappingURL=held_sessions.js.map