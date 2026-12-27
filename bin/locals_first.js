/**
 * WHICH SESSIONS ARE LOCAL MODE'S, and the guard that no way to upload can miss (`deliver`, in `post.ts`): in the cloud's mode the first byte of such a session
 * goes to a repository only after `localPartFirst` (`history_first.ts`) was asked for the two in this process and let it go. Otherwise it would go without a
 * yes, and without the commits of the part from before the switch, for good.
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { deletedPath, readErased } from "./erased_list.js";
import { deleteDue, looksAtLocal, machineDir, switchesToCloud, wasLocalOnce } from "./mode.js";
import { sessionFileStem } from "./paths.js";
import { fileState, loadSessionState, readStateAt } from "./state.js";
/** How far local mode got with each of the session's files. Null: it didn't record it. Asked of the client's own files, so it holds without the package too. */
function localEnds(home, sessionId) {
    const sessions = join(machineDir(home), "local", "state", "sessions");
    const name = `${sessionFileStem(sessionId)}.json`;
    try {
        const found = readdirSync(sessions).map((folder) => join(sessions, folder, name)).filter((path) => existsSync(path));
        if (found.length === 0)
            return null;
        const ends = { main: 0 };
        for (const { files } of found.map(readStateAt)) {
            for (const [file, { sentOffset }] of Object.entries(files))
                ends[file] = Math.max(ends[file] ?? 0, sentOffset);
        }
        return ends;
    }
    catch {
        return null;
    }
}
/** How far it got with the session's own file. */
export const localEnd = (home, sessionId) => localEnds(home, sessionId)?.main ?? null;
export const wasLocals = (home, sessionId) => localEnd(home, sessionId) !== null;
/** The same, and it is still here to be uploaded: not deleted, and not about to be. */
export const isLocals = (home, sessionId) => existsSync(join(machineDir(home), "local", "history")) && deleteDue(home) === null && wasLocals(home, sessionId);
/**
 * Was what local mode recorded of it deleted (`off --local --delete`), or is about to be? ⛔ The delete takes away everything `wasLocals` goes by, and the agent's
 * file is still there. So whatever offers or uploads a session with nobody's new prompt in it asks here too. Never in local mode, which can record it again.
 */
export function isDeletedFromLocal(home, sessionId) {
    if (!wasLocalOnce(home))
        return false;
    const list = readErased(home, deletedPath(home));
    return list === "unreadable" || list.has(sessionFileStem(sessionId)) || (deleteDue(home) !== null && wasLocals(home, sessionId));
}
/** Is anything of it local mode's, deleted or not? */
export const isFromLocal = (home, sessionId) => wasLocals(home, sessionId) || isDeletedFromLocal(home, sessionId);
/**
 * Is this hook older than the last switch to the cloud? Then it says nothing about what came after it: its session goes only as far as the hook saw. So is every one
 * that local mode still has to save after the way back (`why --local`): what came since was typed in the cloud's mode.
 */
export const isOlder = (home, at) => looksAtLocal(home) || (wasLocalOnce(home) && !(at >= (switchesToCloud(home).at(-1) ?? Infinity)));
/** Did local mode record anything of this session, a sub-agent's file included, that this repository doesn't have in the cloud? `size`: the session's own file now. */
export function hasRestInLocal(home, key, size) {
    const ends = localEnds(home, key.sessionId);
    if (ends === null)
        return false;
    const state = loadSessionState(home, key);
    return Object.entries(ends).some(([file, end]) => {
        const { sentOffset } = fileState(state, file);
        // Written again since, and shorter: what the cloud has of it was settled when it went.
        if (file === "main")
            return sentOffset === 0 || (sentOffset < end && size >= end);
        return sentOffset < end;
    });
}
/** How far each session may go. Null: to its end. */
const letGo = new Map();
const nameOf = (home, { repoKey, sessionId }) => JSON.stringify([home, repoKey, sessionId]);
/** Local's part is in the account, or the session goes without it. `seen`: only as far as that, and Local's part stays here. */
export const letSessionGo = (home, key, seen = null) => void letGo.set(nameOf(home, key), seen);
/** Did local mode record more of it than this repository has in the cloud? Either nothing went there yet, or the session was in the cloud before local mode too. */
export function hasMoreInLocal(home, key) {
    const { sentOffset } = fileState(loadSessionState(home, key), "main");
    return isLocals(home, key.sessionId) && (sentOffset === 0 || sentOffset < (localEnd(home, key.sessionId) ?? 0));
}
/** Must this file wait at `eof`, because nobody asked about Local's part, or because that would be sent with it? One look at a file on a computer that was never in local mode. */
export function waitsForLocal(home, key, file, eof) {
    if (!wasLocalOnce(home))
        return false;
    const seen = letGo.get(nameOf(home, key));
    if (seen === null)
        return false;
    // ⛔ Past what an old hook saw nothing goes, whatever the lengths are: a file that is shorter than what the cloud has counts as replaced there, and would go whole.
    if (seen !== undefined)
        return eof > (file === "main" ? seen.main : (seen.sub?.[file] ?? 0));
    return hasMoreInLocal(home, key) || isDeletedFromLocal(home, key.sessionId);
}
//# sourceMappingURL=locals_first.js.map