/**
 * THE SWITCH TO LOCAL MODE, once `connect --local` knows that the local package works. In this order, so that a stop between any two steps leaves nothing half
 * done: the mode file says "local" and names the step still to come; the sign-in and the permissions for the cloud are deleted; the mode file says it is done.
 * From the first step on nothing is sent (`guard.ts`), and a worker that was sending ends by itself. Every process of this client starts by finishing what
 * a stopped switch left (`finishSwitch`).
 *
 * What waited to be sent stays, with the note of whose it is (`upload_account.ts`): it goes out if the person comes back to the same account in time.
 */
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { hideOutbox } from "./commit_outbox.js";
import { readErased } from "./erased_list.js";
import { raiseLines } from "./firing.js";
import { cloudFile, deletedPath, isFileAt, machineDir, modeNow, readMode, SIGN_IN_FILES } from "./mode.js";
import { changeMode, PERMISSIONS, DELETE_SIGN_IN, HOOK_WAITS_MS, whatIsLeft } from "./mode_switch.js";
import { endWorkers, endWorkersNow } from "./our_workers.js";
/** The step is done, and nothing else in the file changes. */
const signInIsGone = (home) => changeMode(home, (now) => {
    if (now?.unfinished !== DELETE_SIGN_IN)
        return null;
    const { unfinished: _done, ...file } = now;
    return file;
});
/** False: one of them is still there. */
function deleteThese(home, names) {
    let gone = true;
    for (const name of names) {
        try {
            rmSync(join(machineDir(home), name), { recursive: true, force: true });
        }
        catch {
            gone = false;
        }
    }
    return gone;
}
/**
 * The sign-in, and a folder in the place of each file an older client knows. ⛔ Such a client doesn't see the mode, and its `connect` can sign in with an SSH key and
 * without a question. With a folder there it stops before it asks for anything. They stay after the way back: this client's own files have other names then
 * (`cloudFile`). A folder that is there already is right as it is, whatever is in it.
 */
function deleteSignIn(home) {
    const gone = deleteThese(home, [...SIGN_IN_FILES.filter((name) => isFileAt(join(machineDir(home), name))), ...SIGN_IN_FILES.map(cloudFile)]);
    for (const name of SIGN_IN_FILES) {
        try {
            mkdirSync(join(machineDir(home), name), { recursive: true, mode: 0o700 });
        }
        catch {
            // Then `whatIsLeft` is what remains.
        }
    }
    return gone;
}
/** 0.30.0 noted nothing about it. Is a first switch that it began still not finished? Then they wait since that one began. */
const owedSinceOf = ({ outboxOwedMs, unfinished, toCloudMs = [], toLocalMs = [] }) => outboxOwedMs ?? (unfinished === DELETE_SIGN_IN && toCloudMs.length === 0 ? toLocalMs[0] : undefined);
/**
 * Move the commits that waited at the first switch to local mode (`hideOutbox`), if that is still to be done: `state` can have been closed from then on until after
 * the way back. The switch does it, and after that each upload worker when it starts. Never throws.
 *
 * `atOnce`: this is the first switch, right when it begins. Nothing can be local mode's yet, so all of them go, also one that a clock dated later.
 */
export function moveOwedOutbox(home, atOnce = false) {
    try {
        const read = readMode(home);
        const owedMs = read.kind === "ok" ? owedSinceOf(read.file) : undefined;
        if (owedMs === undefined)
            return;
        const isDone = hideOutbox(home, atOnce ? Infinity : owedMs);
        changeMode(home, (now) => {
            if (now === null || owedSinceOf(now) !== owedMs)
                return null;
            const { outboxOwedMs: noted, ...file } = now;
            return isDone ? (noted === undefined ? null : file) : noted === undefined ? { ...file, outboxOwedMs: owedMs } : null;
        });
    }
    catch {
        // The next one tries again.
    }
}
/** So long can a worker take from its start until it holds its lock: before that nobody sees it. */
const STARTS_MS = 1_000;
const cloudState = (home) => join(machineDir(home), "state");
/**
 * False: the mode is on, but something of the sign-in could not be deleted. The next command tries again. Null: the computer isn't in local mode any more, because
 * somebody ran `connect --cloud` while this waited. What is there then is the new sign-in's, and stays.
 *
 * ⛔ The cloud's workers are ended before the permissions are gone. A client from before local mode doesn't see the mode file: its worker would find nothing allowed
 * any more and throw away what waits, and it can live long enough to be there after the way back. What waits is also made unreadable for such a one. Both once
 * more when the sign-in is gone, because a hook of the old client may just have started a worker. Without a sign-in no other one starts.
 *
 * ⛔ No switch to the cloud was later than this one. One that says so was noted by a clock that was ahead, and from that moment on it would make every hook from
 * this time in local mode one from the cloud's, and what it saw would be sent.
 */
export async function switchToLocal(home, place) {
    let isFirst = false;
    // Somebody asked for the records of an earlier time in local mode to be deleted. A switch doesn't take that back.
    changeMode(home, (now) => {
        const at = Date.now();
        const toCloudMs = now?.toCloudMs?.map((one) => (one > at ? at - 1 : one));
        // Only at the first switch: later ones find an older client's there (`hideOutbox`).
        isFirst = now?.outboxOwedMs === undefined && (toCloudMs === undefined || toCloudMs.length === 0);
        const outboxOwedMs = isFirst ? at : now?.outboxOwedMs;
        // One stays noted for as long as a hook from that time in local mode can wait.
        const ended = (since) => toCloudMs?.find((back) => back > since) ?? at;
        const toLocalMs = [...(now?.toLocalMs ?? []).filter((since) => at - ended(since) < HOOK_WAITS_MS), at];
        return { mode: "local", ...place, ...(now?.deleteDueMs === undefined ? {} : { deleteDueMs: now.deleteDueMs }), ...(toCloudMs === undefined ? {} : { toCloudMs }), ...(outboxOwedMs === undefined ? {} : { outboxOwedMs }), toLocalMs, unfinished: DELETE_SIGN_IN };
    });
    const isOver = () => modeNow(home) !== "local";
    await endWorkers(cloudState(home));
    if (isOver())
        return null;
    raiseLines(home, readErased(home, deletedPath(home)));
    moveOwedOutbox(home, isFirst);
    const isSignedOut = deleteSignIn(home);
    await new Promise((resolve) => setTimeout(resolve, STARTS_MS));
    if (isOver())
        return null;
    await endWorkers(cloudState(home));
    if (isOver())
        return null;
    raiseLines(home, readErased(home, deletedPath(home)));
    moveOwedOutbox(home);
    const isGone = deleteThese(home, PERMISSIONS) && isSignedOut;
    if (isGone)
        signInIsGone(home);
    return isGone;
}
let deletedHere = null;
/** What this process found left of the cloud's mode, and deleted. A command says so. */
export function whatWasLeft() {
    return deletedHere;
}
/** Finish a switch that was stopped halfway, or take away what an older client put back (`whatIsLeft`). One try for each process. Never throws. */
export function finishSwitch(home) {
    try {
        const left = whatIsLeft(home);
        if (left === null)
            return;
        const stopOlderOnes = () => {
            endWorkersNow(cloudState(home));
            raiseLines(home, readErased(home, deletedPath(home)));
            moveOwedOutbox(home);
        };
        stopOlderOnes();
        const isSignedOut = deleteSignIn(home);
        stopOlderOnes();
        if (!deleteThese(home, PERMISSIONS) || !isSignedOut)
            return;
        signInIsGone(home);
        deletedHere = left;
    }
    catch {
        // The next one tries again.
    }
}
//# sourceMappingURL=to_local.js.map