/**
 * EVERYTHING RECORDED ON THIS COMPUTER, DELETED: `off --local --delete`. It needs no local package, so a broken one can't stand in its way.
 *
 * The mode file holds when it is due (`deleteDueMs`), so every process sees it at its start and before each request. From then on nothing is recorded or shown.
 * The first process that starts after that moment does the deleting, a hook as well as a command. A stop in the middle leaves the mark, and the next one goes on.
 *
 * What stays is the mode, and the list of erased sessions: IDs only, so that nothing of them can come back.
 */
import { existsSync, lstatSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";
import { removeAgentHooks } from "./agent_install.js";
import { readAllowList } from "./consent.js";
import { hookClones } from "./hook_clones.js";
import { removeCaptureHooks } from "./install.js";
import { deleteDue, looksAtLocal, machineDir, modeAt } from "./mode.js";
import { changeMode } from "./mode_switch.js";
import { endWorkers } from "./our_workers.js";
import { clearResumeFolder, loadFoldersBehindLink } from "./resume/load.js";
import { listTargetRecords } from "./session_targets.js";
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
/** Say when it is due. Everything of local mode stops with it. */
export function markForDelete(home, dueMs) {
    changeMode(home, (now) => {
        const { deleteDueMs: _was, ...file } = now ?? { mode: "cloud" };
        return dueMs === null ? file : { ...file, deleteDueMs: dueMs };
    });
}
/** The clones our hooks are in: where they were put, the clones chosen by themselves, and those that sessions worked in. */
function clonesOf(home) {
    const seen = listTargetRecords(home).flatMap(({ record }) => record.targets.flatMap(({ worktrees, ledgerKey, kind }) => (kind === "repo" ? [ledgerKey, ...worktrees] : [])));
    // A clone's key is its git folder; git finds the hooks from there too.
    return [...new Set([...hookClones(home), ...seen, ...Object.keys(readAllowList(home))])];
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