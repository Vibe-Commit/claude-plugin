/**
 * THE PROCESSES OF THIS CLIENT THAT WORK IN THE BACKGROUND, by the locks they hold in a mode's own state folder, and how they are ended. A delete ends local
 * mode's (`delete_local.ts`), and the switch to local mode the cloud's (`to_local.ts`).
 *
 * ⛔ A lock's number says nothing by itself: the lock outlives a computer that was switched off, and by then the number can be any program's. So a process is
 * ended only when its command line says, right before, that it is one of ours.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { isRunning, lockHolder } from "./hooks/fire_lock.js";
import { targetsDirIn } from "./paths.js";
const STOP_MS = 5_000;
const LOOK_MS = 50;
/** The program is `index.js`, or npm's link to it, which is how its hooks start it. */
const OUR_WORKER = /[\\/](?:index\.js|vibecommit) (?:__upload-worker|__read-old-sessions)(?: --local)?\s*$/;
/** Is this process one of ours that records? Where the command line can't be read, the answer is no. */
export function isOurWorker(pid) {
    try {
        return OUR_WORKER.test(execFileSync("ps", ["-ww", "-o", "args=", "-p", String(pid)], { encoding: "utf8", timeout: 2_000, stdio: ["ignore", "pipe", "ignore"] }));
    }
    catch {
        return false;
    }
}
/** Every lock such a process can hold: its own, and those of the sessions it is at. */
function locksIn(state) {
    const targets = targetsDirIn(state);
    const own = [join(state, "old-sessions", "lock")];
    const sessions = [];
    try {
        for (const name of readdirSync(targets))
            if (name.endsWith(".lock"))
                (name.startsWith("uploader.") ? own : sessions).push(join(targets, name));
    }
    catch {
        // Nothing was ever recorded.
    }
    return { own, sessions };
}
/** The numbers in the locks below `state`, of processes that are running. */
function working(state) {
    return locksIn(state).own.flatMap((path) => {
        const pid = lockHolder(path);
        return pid !== null && pid !== process.pid && isRunning(pid) ? [pid] : [];
    });
}
/**
 * End them now. What one was sending stays owed: only an answer that was heard counts as arrived. ⛔ Its locks go with it: they would be believed for another
 * minute, and in that time no hook starts a worker.
 */
export function endWorkersNow(state) {
    for (const pid of working(state)) {
        try {
            if (!isOurWorker(pid))
                continue;
            process.kill(pid);
            const { own, sessions } = locksIn(state);
            for (const path of [...own, ...sessions])
                if (lockHolder(path) === pid)
                    rmSync(path, { force: true });
        }
        catch {
            // It has just ended.
        }
    }
}
/** The same, for whoever can wait: one that sees by itself that it has to stop gets the time for it. Whatever is left then is stuck, or too old to see it. */
export async function endWorkers(state) {
    const until = Date.now() + STOP_MS;
    const strangers = new Set(working(state).filter((pid) => !isOurWorker(pid)));
    const isLeft = () => working(state).some((pid) => !strangers.has(pid));
    while (isLeft() && Date.now() < until)
        await new Promise((resolve) => setTimeout(resolve, LOOK_MS));
    if (isLeft())
        endWorkersNow(state);
}
//# sourceMappingURL=our_workers.js.map