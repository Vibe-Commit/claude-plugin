/**
 * Close the last turn of a session that is about to be continued, so that its newest exchange comes along. One function for `vibecommit resume` and for
 * the local MCP server's `resume_session`, on `finalize`'s own code: its consent check, its lock and its delivery.
 *
 * Only for the one session that was picked, only where its file is on this computer, and only once that file has been quiet for some seconds: closing a
 * session in the middle of a turn records the rest of that turn as another one. When it can't be done the caller says that the last turn is missing.
 *
 * ⛔ What may be from local mode stays here (`history_first.ts`): somebody wants to go on with the session, and nobody asked for an upload.
 *
 * It is closed from whatever folder the command runs in. The records of Claude Code, Codex and Pi say where they ran, and `finalize` places them by that.
 * Those of Cursor and Antigravity don't, so such a session is closed only when it is known to have worked in one work tree, and from there.
 *
 * ⛔ Loaded with `import()` by the MCP server, when a session is continued: `finalize` brings half the CLI with it.
 */
import { statSync } from "node:fs";
import { Writable } from "node:stream";
import { finalize, findTranscript, STILL_WRITING_MS } from "../commands/finalize.js";
import { goesOnHere } from "../held_sessions.js";
import { dialectIsolates, loadTargetRecord, onlyWorkTree } from "../session_targets.js";
const fileOf = (ctx, id) => {
    try {
        return findTranscript(ctx.home, ctx.env, id);
    }
    catch {
        return null;
    }
};
/** How long ago the file of session `id` last changed, in ms; `null` when it is not on this computer. */
export function quietFor(ctx, id) {
    const path = fileOf(ctx, id);
    const at = path === null ? undefined : statSync(path, { throwIfNoEntry: false })?.mtimeMs;
    return at === undefined ? null : ctx.now().getTime() - at;
}
/** Is something newer of session `id` kept here, because it may be from local mode? For one whose part in the account is closed: there is nothing to close, and nobody is told otherwise. */
export function keepsNewest(ctx, id) {
    const path = fileOf(ctx, id);
    return path !== null && goesOnHere(ctx.home, ctx.env, id, path);
}
/**
 * Close the session's last turn. The answer is whether that was TRIED, not whether it worked: a session of several repositories can be closed in one and
 * not in another, and what the record says when it is read again is what counts. `limitMs`: how long to wait for it; a close that takes longer goes on by
 * itself, and is not waited for. `"local"`: something of it was kept back, because it may be from local mode.
 */
export async function closeLastTurn(ctx, id, limitMs, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
    const quiet = quietFor(ctx, id);
    if (quiet === null)
        return false;
    if (quiet < STILL_WRITING_MS) {
        // it may just have ended: wait out the rest of its quiet time, once
        await sleep(STILL_WRITING_MS - quiet + 100);
        if ((quietFor(ctx, id) ?? 0) < STILL_WRITING_MS)
            return false;
    }
    const path = fileOf(ctx, id);
    if (path === null)
        return false;
    const cwd = dialectIsolates(ctx.home, ctx.env, path) ? ctx.cwd : onlyWorkTree(loadTargetRecord(ctx.home, id));
    if (cwd === null)
        return false;
    const nowhere = () => new Writable({ write: (_chunk, _encoding, done) => done() });
    let isLocal = false;
    const done = finalize({ ...ctx, cwd, colour: false, stdinIsTty: false, stdout: nowhere(), stderr: nowhere(), ask: () => Promise.reject(new Error("nobody is asked")) }, ["--session", id], { staysLocal: () => void (isLocal = true) }).then(() => undefined, () => undefined);
    let timer;
    const late = new Promise((resolve) => (timer = setTimeout(resolve, limitMs)));
    await Promise.race([done, late]);
    clearTimeout(timer);
    return isLocal ? "local" : true;
}
//# sourceMappingURL=close_picked.js.map