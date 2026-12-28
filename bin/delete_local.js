/**
 * EVERYTHING RECORDED ON THIS COMPUTER, DELETED: `off --local --delete`. It needs no local package, so a broken one can't stand in its way.
 *
 * The mode file holds when it is due (`deleteDueMs`), so every process sees it at its start and before each request. From then on nothing is recorded or shown.
 * The first process that starts after that moment does the deleting, a hook as well as a command. A stop in the middle leaves the mark, and the next one goes on.
 *
 * What stays is the mode, and two lists of IDs: the erased sessions, of which nothing can come back, and the ones deleted here, which nothing uploads by itself.
 */
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { removeAgentHooks } from "./agent_install.js";
import { readAllowList } from "./consent.js";
import { changeErased, deletedPath, readErased } from "./erased_list.js";
import { raiseLines } from "./firing.js";
import { hookClones } from "./hook_clones.js";
import { removeCaptureHooks } from "./install.js";
import { isAllInCloud } from "./locals_first.js";
import { deleteDue, looksAtLocal, machineDir, modeAt } from "./mode.js";
import { changeMode } from "./mode_switch.js";
import { endWorkers } from "./our_workers.js";
import { targetsDirIn } from "./paths.js";
import { clearResumeFolder, loadFoldersBehindLink } from "./resume/load.js";
import { listTargetRecords } from "./session_targets.js";
const FIRINGS = ".firings.jsonl";
const CURSOR = ".firings.cursor";
const localRoot = (home) => join(machineDir(home), "local");
/** Is there anything to delete? */
export const hasLocalRecord = (home) => existsSync(localRoot(home));
/**
 * What a link among the records leads to, on another disk for example. Nothing is deleted through a link: other things can lie behind it. So the delete isn't
 * finished, and says so, until the person has deleted that themselves. A link that leads nowhere any more doesn't count.
 */
export function behindLinks(home) {
    const root = localRoot(home);
    const leadsTo = (path) => {
        try {
            return [realpathSync(path)];
        }
        catch {
            return [];
        }
    };
    try {
        if (lstatSync(root).isSymbolicLink())
            return leadsTo(root);
        return [...new Set(readdirSync(root, { recursive: true, withFileTypes: true }).flatMap((one) => (one.isSymbolicLink() ? leadsTo(join(one.parentPath, one.name)) : [])))];
    }
    catch {
        return [];
    }
}
/** Say when it is due. Everything of local mode stops with it. ⛔ And no older worker takes a session of the cloud's queue any more that it would send whole. */
export function markForDelete(home, dueMs) {
    changeMode(home, (now) => {
        const { deleteDueMs: _was, ...file } = now ?? { mode: "cloud" };
        return dueMs === null ? file : { ...file, deleteDueMs: dueMs };
    });
    if (dueMs === null)
        return;
    let ids = "unreadable";
    try {
        ids = new Set(sessionsIn(home));
    }
    catch {
        // Nobody knows which ones, so it could be any.
    }
    raiseLines(home, ids);
}
/** The clones our hooks are in: where they were put, the clones chosen by themselves, and those that sessions worked in. */
function clonesOf(home) {
    const seen = listTargetRecords(home).flatMap(({ record }) => record.targets.flatMap(({ worktrees, ledgerKey, kind }) => (kind === "repo" ? [ledgerKey, ...worktrees] : [])));
    // A clone's key is its git folder; git finds the hooks from there too.
    return [...new Set([...hookClones(home), ...seen, ...Object.keys(readAllowList(home))])];
}
/** Did local mode look at all its hooks of this session, and keep nothing of it? It worked in no repository that was chosen there. */
function isLookedAt(folder, id) {
    try {
        const { offset } = JSON.parse(readFileSync(join(folder, `${id}${CURSOR}`), "utf8"));
        return typeof offset === "number" && offset >= statSync(join(folder, `${id}${FIRINGS}`)).size;
    }
    catch {
        return false;
    }
}
/**
 * Whose records they are: what local mode saved, and what still waits to be saved. By the client's own files, so it holds without the package too. ⛔ Not a session
 * that an account has as far as local mode recorded it: nothing of that is deleted by this, and it goes on there.
 */
function sessionsIn(home) {
    const state = join(localRoot(home), "state");
    const [sessions, hooks] = [join(state, "sessions"), targetsDirIn(state)];
    const folders = existsSync(sessions) ? readdirSync(sessions, { withFileTypes: true }).filter((folder) => folder.isDirectory()).map(({ name }) => name) : [];
    const saved = new Set(folders.flatMap((folder) => readdirSync(join(sessions, folder))).filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -".json".length)));
    const heard = (existsSync(hooks) ? readdirSync(hooks) : []).filter((name) => name.endsWith(FIRINGS)).map((name) => name.slice(0, -FIRINGS.length));
    const waiting = heard.filter((id) => !isLookedAt(hooks, id));
    return [...[...saved].filter((id) => waiting.includes(id) || !isAllInCloud(home, id)), ...waiting.filter((id) => !saved.has(id))];
}
/** Will the delete note any? A folder that can't be read says yes: then the delete itself says what is wrong. */
export function hasSessions(home) {
    try {
        return sessionsIn(home).length > 0;
    }
    catch {
        return true;
    }
}
/** Delete it now. Only for a computer whose mark is set and due. False: something is still there, and the next process tries again. `hooksLeft` gets the files that still have a hook of ours. */
export async function deleteLocalRecord(home, env, hooksLeft = []) {
    // ⛔ Local mode's own, whichever mode is on: the workers of the cloud's mode have nothing to do with this. One stops by itself when it sees the mark.
    await endWorkers(join(localRoot(home), "state"));
    if (modeAt(home) === "local" && !looksAtLocal(home)) {
        // Before the folder: it is what tells which clones there are. In the cloud's mode the hooks are the cloud's.
        hooksLeft.push(...removeAgentHooks(home, env));
        for (const clone of clonesOf(home))
            hooksLeft.push(...removeCaptureHooks(clone));
    }
    if (behindLinks(home).length + loadFoldersBehindLink(home).length > 0)
        return false;
    try {
        // ⛔ First, and all of it: afterwards nothing says any more which sessions were local mode's (`isDeletedFromLocal`). Written once more after a stop, it stays as it is.
        if (!changeErased(home, { add: sessionsIn(home) }, deletedPath(home)))
            return false;
        // An older copy's hook can have added to them since the delete was asked for.
        raiseLines(home, readErased(home, deletedPath(home)));
        rmSync(localRoot(home), { recursive: true, force: true, maxRetries: 3 });
        // A `resume` that was killed may have left text of a session there.
        clearResumeFolder(home);
        if (hasLocalRecord(home))
            return false;
        markForDelete(home, null);
        return true;
    }
    catch {
        return false;
    }
}
/** At the start of a process that found the mark: the delete itself, once it is due. True: local mode records nothing now. */
export async function keepDeletePromise(home, env, nowMs) {
    const due = deleteDue(home);
    if (due !== null && due <= nowMs)
        await deleteLocalRecord(home, env);
    return modeAt(home) === "local";
}
//# sourceMappingURL=delete_local.js.map