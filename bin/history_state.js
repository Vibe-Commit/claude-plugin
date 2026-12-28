/**
 * THE MOVE OF LOCAL MODE'S HISTORY TO AN ACCOUNT, as it stands on disk: what somebody said yes to, what is done, and the request that is under way. In the
 * cloud's own folder. `status`, `connect` and the upload worker look at it; `commands/upload_history.ts` does the work.
 */
import { appendFileSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { claimPath, isRunning, lockHolder, lockIsHeld } from "./hooks/fire_lock.js";
import { machineDir } from "./mode.js";
import { repoKeyDigest, sessionFileStem, stateDir } from "./paths.js";
/** Was everything of `other` said yes to with `one`? */
export const covers = (one, other) => one.end >= other.end && Object.entries(other.agents).every(([file, end]) => (one.agents[file] ?? 0) >= end);
export const copyName = ({ id, repo }) => `${id} ${repo}`;
const folder = (home) => join(stateDir(home), "history-upload");
const at = (home, name) => join(folder(home), name);
const STALE_MS = 10 * 60_000;
function readJson(path) {
    try {
        return JSON.parse(readFileSync(path, "utf8"));
    }
    catch {
        return null;
    }
}
const write = (home, name, value) => {
    mkdirSync(folder(home), { recursive: true, mode: 0o700 });
    writeFileAtomic(at(home, name), JSON.stringify(value), 0o600);
};
export function readPlan(home) {
    const plan = readJson(at(home, "plan.json"));
    return typeof plan?.identity === "string" && typeof plan.repos === "object" && plan.repos !== null && Array.isArray(plan.sessions) ? { identity: plan.identity, repos: plan.repos, sessions: plan.sessions } : null;
}
/** A yes joins what is still under way for the same account. ⛔ A plan that is finished is over: it says nothing about what is recorded later. */
export function savePlan(home, plan) {
    const last = readPlan(home);
    const before = last?.identity === plan.identity && moveIsOpen(home) ? last : null;
    // Asked for again, what couldn't be taken gets another try.
    if (!isMoving(home) && readDone(home).some(({ kind }) => kind === "left"))
        writeFileAtomic(at(home, "done.jsonl"), readDone(home).flatMap((one) => (one.kind === "left" ? [] : [`\n${JSON.stringify(one)}`])).join(""), 0o600);
    const agreedMs = Date.now();
    const sessions = [...new Map([...(before?.sessions ?? []), ...plan.sessions.map((one) => ({ ...one, agreedMs }))].map((one) => [copyName(one), one])).values()];
    write(home, "plan.json", { identity: plan.identity, repos: { ...before?.repos, ...plan.repos }, sessions });
    // ⛔ After the plan: a move under way writes "finished" and then reads the plan again. There may be more to do now, and whoever does it counts anew.
    saveCounted(home, sessions.length, false);
}
/** The upload that a yes for this account started and that isn't finished. */
export function openPlan(home, identity) {
    const plan = readPlan(home);
    return plan?.identity === identity && moveIsOpen(home) ? plan : null;
}
/** ⛔ The last answer counts: after a no, only what is done stays in the plan, for `status`. A move that is under way sees that before its next request. False: there was nothing to stop. */
export function stopPlan(home, identity) {
    const plan = openPlan(home, identity);
    if (plan === null)
        return false;
    const done = readDone(home).filter((one) => one.account === identity && one.kind !== "known");
    const sessions = plan.sessions.filter((one) => done.some((other) => copyName(other) === copyName(one) && isUpto(other, one.end)));
    if (sessions.length === 0)
        rmSync(at(home, "plan.json"), { force: true });
    else
        write(home, "plan.json", { ...plan, sessions });
    saveCounted(home, sessions.length, true);
    return true;
}
/** When this copy was said yes to, by the plan as it is now. After a no it isn't in there. */
export const agreedTo = (home, copy) => readPlan(home)?.sessions.find((one) => copyName(one) === copyName(copy))?.agreedMs;
/** Is all of this plan still asked for? More can have been added. */
export function isStillAsked(home, { identity, sessions }) {
    const now = readPlan(home);
    const names = new Set(now?.sessions.map(copyName));
    return now?.identity === identity && sessions.every((one) => names.has(copyName(one)));
}
/** Is there nothing more to do for it? */
export const isSettled = ({ kind }) => kind === "moved" || kind === "there";
export const isUpto = (one, end) => (one.upto ?? Infinity) >= end;
export const readDone = (home) => doneIn(at(home, "done.jsonl"));
const cloudFolder = (home) => join(machineDir(home), "state", "history-upload");
/** Asked from local mode, whose own folder is another one. Only `known` says nothing about what is there. */
export function movedAs(home, sessionId) {
    const its = doneIn(join(cloudFolder(home), "done.jsonl")).filter(({ id, kind }) => id === sessionId && kind !== "left");
    return its.find(isSettled) ?? its[0];
}
/** In how many repositories the account has it as far as this, because somebody said yes. In either mode. `size`: past that nothing is meant that is in the file now. */
export const movedUpto = (home, sessionId, end, size) => new Set(doneIn(join(cloudFolder(home), "done.jsonl")).filter((one) => one.id === sessionId && isSettled(one) && one.upto !== undefined && isUpto(one, end) && one.upto <= size).map(({ repo }) => repo)).size;
function doneIn(path) {
    try {
        return readFileSync(path, "utf8").split("\n").flatMap((line) => {
            try {
                return line === "" ? [] : [JSON.parse(line)];
            }
            catch {
                return []; // a line that was cut off: the session is asked about again
            }
        });
    }
    catch {
        return [];
    }
}
export function noteDone(home, done) {
    mkdirSync(folder(home), { recursive: true, mode: 0o700 });
    // The line break first: what a stop in the middle of a line left stays a line of its own.
    appendFileSync(at(home, "done.jsonl"), `\n${JSON.stringify(done)}`, { mode: 0o600 });
    if (done.kind !== "known")
        for (const name of [nowName(done), waitName(done.id)])
            rmSync(at(home, name), { force: true });
}
/** One file for each session and repository, because the move and a hook's upload can each be at one. Null: every answer was heard, and nothing was left out. */
const nowName = ({ id, repo }) => `now-${sessionFileStem(id)}-${repoKeyDigest(repo)}.json`;
export const readNow = (home, id, repo) => readJson(at(home, nowName({ id, repo })));
export const saveNow = (home, now) => (now.shas.length + now.lost.length === 0 && !now.partly ? rmSync(at(home, nowName(now)), { force: true }) : write(home, nowName(now), now));
/**
 * Local's package gave no answer when a session needed it. The first time is kept until it answers again: from then on a session's patience counts, and `status`
 * says so. In the cloud's own folder, whoever asks: `why --local` works in the other one.
 */
/** The erase in the account that also started one here, so that a cancel there takes back that one and no other. */
const pairName = (conversationId) => `erased-${sessionFileStem(conversationId.toLowerCase())}.json`;
export const pairOf = (home, conversationId) => readJson(at(home, pairName(conversationId)));
export const notePair = (home, conversationId, copy) => copy === null ? rmSync(at(home, pairName(conversationId)), { force: true }) : write(home, pairName(conversationId), copy);
/** The erase here was cancelled or asked for on its own: from now on it isn't the one that an erase in the account started. `id`: the session's in local mode. */
export function endPairs(home, id) {
    let names = [];
    try {
        names = readdirSync(cloudFolder(home)).filter((name) => name.startsWith("erased-"));
    }
    catch {
        // Nothing was ever moved from here.
    }
    for (const name of names)
        if (readJson(join(cloudFolder(home), name))?.id?.toLowerCase() === id.toLowerCase())
            rmSync(join(cloudFolder(home), name), { force: true });
}
const troublePath = (home) => join(cloudFolder(home), "trouble.json");
export const troubleSince = (home) => readJson(troublePath(home))?.since ?? null;
export function noteTrouble(home, is) {
    if (!is)
        return rmSync(troublePath(home), { force: true });
    if (troubleSince(home) !== null)
        return;
    mkdirSync(dirname(troublePath(home)), { recursive: true, mode: 0o700 });
    writeFileAtomic(troublePath(home), JSON.stringify({ since: Date.now() }), 0o600);
}
/** How long a session waits for the package before it goes without it. */
const PATIENCE_MS = 10 * 60_000;
const waitName = (id) => `wait-${sessionFileStem(id)}.json`;
/**
 * The package gave no answer for this session. May it still wait? ⛔ The session's own first time counts too, until the session is done: the package can fail
 * for one session alone, and its answers to all the others would start the patience anew each time.
 */
export function mayWait(home, id) {
    noteTrouble(home, true);
    const now = Date.now();
    const own = readJson(at(home, waitName(id)))?.since;
    if (own === undefined)
        write(home, waitName(id), { since: now });
    return now - Math.min(own ?? now, troubleSince(home) ?? now) < PATIENCE_MS;
}
/** How many copies there are to upload, whether every one was tried, and whether the move waits for one that was used a short while ago. */
export const saveCounted = (home, of, finished, waits = false) => write(home, "counted.json", { of, finished, ...(waits ? { waits } : {}) });
const isMoving = (home) => {
    const holder = lockHolder(at(home, "lock"));
    return holder !== null && isRunning(holder) && lockIsHeld(at(home, "lock"), STALE_MS);
};
export function claimMove(home) {
    mkdirSync(folder(home), { recursive: true, mode: 0o700 });
    if (!isMoving(home))
        rmSync(at(home, "lock"), { force: true });
    return claimPath(at(home, "lock"), STALE_MS);
}
/** Null: nobody asked for it on this computer. */
export function historyView(home) {
    if (readPlan(home) === null)
        return null;
    const plan = readPlan(home);
    const planned = new Map(plan?.sessions.map((one) => [copyName(one), one.end]));
    // A session that went twice counts once, as it was the last time.
    const done = [...new Map(readDone(home).filter((one) => one.account === plan?.identity && one.kind !== "known" && isUpto(one, planned.get(copyName(one)) ?? Infinity) && planned.has(copyName(one))).map((one) => [copyName(one), one])).values()];
    const { of = 0, finished = false, waits = false } = readJson(at(home, "counted.json")) ?? {};
    const count = (kind) => done.filter((one) => one.kind === kind).length;
    return { moved: count("moved"), there: count("there"), left: count("left"), of: Math.max(of, done.length), running: isMoving(home), finished, waits };
}
/** Is there something left to move, with nobody at it? Cheap: the upload worker asks at every start. */
export const moveWaits = (home) => readPlan(home) !== null && moveIsOpen(home) && !isMoving(home);
const moveIsOpen = (home) => readJson(at(home, "counted.json"))?.finished !== true;
//# sourceMappingURL=history_state.js.map