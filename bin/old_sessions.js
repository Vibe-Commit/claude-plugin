/**
 * READING OLD SESSIONS INTO LOCAL MODE: what its process (`commands/read_old_sessions.ts`) leaves on disk for the others.
 *
 * Beside the client's own state: the list of sessions somebody said yes to, how far the reading is, a lock while it runs, and the sessions a question needs first.
 * ⛔ The list holds names of files and folders, never text, and it is no permission: each session is asked about again before it is read.
 *
 * `status`, `why` and the guard load this file. It loads the reading itself only when a question needs a session now.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { grantsUnreadable, isCaptureAllowed } from "./consent.js";
import { readErased } from "./erased_list.js";
import { isRunning, lockHolder } from "./hooks/fire_lock.js";
import { claimHeldForUs, claimPath, lockIsHeld } from "./lock_file.js";
import { looksAtLocal, switchesToCloud } from "./mode.js";
import { onDisk } from "./packed_sessions.js";
import { stateDir } from "./paths.js";
const at = (home, name) => join(stateDir(home), "old-sessions", name);
/** Longer than the largest session's file takes from one sign of life to the next. */
const STALE_MS = 10 * 60_000;
/** Is somebody reading? A process that was killed left its lock, and nobody reads any more. */
function isReading(home) {
    const holder = lockHolder(at(home, "lock"));
    return holder !== null && isRunning(holder) && lockIsHeld(at(home, "lock"), STALE_MS);
}
/** For the process that reads. The command that started it may have taken the lock for it, before or just now (`holdFor`). */
export function claimReading(home) {
    const path = at(home, "lock");
    const held = claimHeldForUs(path);
    if (held?.refresh() === true)
        return held;
    clearDeadLock(home);
    return claimPath(path, STALE_MS) ?? claimHeldForUs(path);
}
/** Before a process is started that will hold it. ⛔ Not after: by then the lock can be its own. */
export function clearDeadLock(home) {
    if (!isReading(home))
        rmSync(at(home, "lock"), { force: true });
}
/** Take the lock for the process just started: until it has come that far itself, it would look as if nobody were reading. If it ends before, the lock counts for nothing. */
export function holdFor(home, pid) {
    claimPath(at(home, "lock"), STALE_MS, pid);
}
function readJson(path) {
    try {
        const value = JSON.parse(readFileSync(path, "utf8"));
        return value !== null && typeof value === "object" ? value : null;
    }
    catch {
        return null;
    }
}
export function saveList(home, list) {
    mkdirSync(dirname(at(home, "list.json")), { recursive: true, mode: 0o700 });
    writeFileAtomic(at(home, "list.json"), JSON.stringify(list), 0o600);
}
export function readList(home) {
    const { repos, parents } = readJson(at(home, "list.json")) ?? {};
    return { repos: Array.isArray(repos) ? repos : [], parents: Array.isArray(parents) ? parents : [] };
}
export function saveProgress(home, progress) {
    try {
        mkdirSync(dirname(at(home, "progress.json")), { recursive: true, mode: 0o700 });
        writeFileAtomic(at(home, "progress.json"), JSON.stringify({ ...progress, by: process.pid }), 0o600);
    }
    catch {
        // Only what `status` shows.
    }
}
/** How far it is. Null: nobody has asked for it on this computer. */
export function readingNow(home) {
    const saved = readJson(at(home, "progress.json"));
    const running = isReading(home);
    if (saved === null)
        return running ? { done: 0, of: 0, failed: 0, nowhere: 0, never: 0, running } : null;
    const count = (value) => (typeof value === "number" && value >= 0 ? value : 0);
    return { done: count(saved.done), of: count(saved.of), failed: count(saved.failed), nowhere: count(saved.nowhere), never: neverInChosen(home), running };
}
/** How many of them were really read. One that was tried and failed is dealt with, and not read. */
export const readIn = ({ done, failed }) => Math.max(0, done - failed);
const rows = (value) => (Array.isArray(value) ? value.filter((one) => one !== null && typeof one === "object") : []);
/** Those of the readings before that can't be read any more. */
export const neverRead = (home) => rows(readJson(at(home, "progress.json"))?.never).filter(({ id }) => typeof id === "string");
/** What the last reading left, by its own numbers. */
export function leftBefore(home) {
    const saved = readJson(at(home, "progress.json"));
    const number = (value) => (typeof value === "number" ? value : 0);
    return { left: rows(saved?.left), outside: number(saved?.outside), silent: number(saved?.silent) };
}
/** Is this place chosen now? Each is asked about once. */
function chosenNow(home) {
    const known = new Map();
    return ({ slug, commonDir, clone }) => {
        if (typeof slug !== "string" || typeof commonDir !== "string" || typeof clone !== "string")
            return false;
        const key = JSON.stringify([slug, commonDir, clone]);
        const is = known.get(key) ?? isCaptureAllowed(home, { worktree: clone, consent: commonDir }, () => slug);
        known.set(key, is);
        return is;
    };
}
function neverHere(home, isChosen = chosenNow(home)) {
    const [never, erased] = [neverRead(home), readErased(home)];
    return never.filter((one) => erased !== "unreadable" && !erased.has(one.id) && (one.slug === undefined || isChosen(one)));
}
const neverInChosen = (home, isChosen = chosenNow(home)) => neverHere(home, isChosen).length;
/** When those that can't be read any more were last written, as far as that is known: none of them made a commit later than that. ⛔ Asked of the file while it's there: somebody can go on with one that the package didn't take. */
export const neverReadEnds = (home) => neverHere(home).flatMap(({ lastMs, path }) => {
    try {
        if (typeof path === "string")
            return [statSync(path).mtimeMs];
    }
    catch {
        // It's gone, or packed: then nobody goes on with it.
    }
    return typeof lastMs === "number" ? [lastMs] : [];
});
const MOST = 999_999;
/**
 * How many old sessions that somebody said yes to are left, for the package, which can't know it: `<n>; running=<0|1>; failed=<m>`, in what is chosen now. `n` is an
 * upper bound. ⛔ Null when it can't be worked out, never a 0 then: with a 0 an answer may say that a commit has no session.
 */
export function oldSessionsLeft(home) {
    if (looksAtLocal(home) || grantsUnreadable(home))
        return null;
    const holder = isReading(home) ? lockHolder(at(home, "lock")) : null;
    const said = (left, failed) => `${Math.min(left, MOST)}; running=${holder === null ? 0 : 1}; failed=${Math.min(failed, MOST)}`;
    const saved = readJson(at(home, "progress.json"));
    // Nobody ever said yes, or the first reading hasn't made its plan yet.
    if (saved === null)
        return existsSync(at(home, "progress.json")) ? null : said(holder === null ? 0 : 1, 0);
    const isChosen = chosenNow(home);
    const number = (value) => (typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0);
    const left = Array.isArray(saved.left)
        ? rows(saved.left).filter(isChosen).reduce((sum, one) => sum + number(one.count), 0) + number(saved.outside) + number(saved.silent)
        // Left by 0.30.1, which didn't say of which repository, nor which of the failed ones can be tried again.
        : Math.max(0, number(saved.of) - number(saved.done)) + number(saved.failed);
    // ⛔ Between its lock and its first number a reading leaves those of the one before, which can be 0.
    return said(holder !== null && saved.by !== holder ? Math.max(1, left) : left, neverInChosen(home, isChosen));
}
/** The sessions a question asked for and couldn't have in time: read next. */
export function takeAskedFor(home) {
    try {
        const ids = readFileSync(at(home, "next"), "utf8").split("\n").filter((id) => id !== "");
        rmSync(at(home, "next"), { force: true });
        return ids;
    }
    catch {
        return [];
    }
}
export function askFor(home, ids) {
    try {
        appendFileSync(at(home, "next"), ids.map((id) => `${id}\n`).join(""), { mode: 0o600 });
    }
    catch {
        // They come in their turn.
    }
}
/** Somebody waits for an answer: no more than this is read for it, in bytes and in time. */
const FIRST_BYTES = 12 * 1024 * 1024;
const FIRST_MS = 8_000;
/**
 * Asked after the way back (`why --local`): did somebody go on with the session since? Then it isn't read. ⛔ It would be read to its end, and what was typed since
 * would count as typed in local mode (`recordedTo`), so the session would wait.
 */
function goesOnInCloud(home, path) {
    try {
        return looksAtLocal(home) && statSync(onDisk(path)).mtimeMs >= (switchesToCloud(home).at(-1) ?? Infinity);
    }
    catch {
        // It can't be read either.
        return false;
    }
}
/** The sessions an answer said it needs (`x-read-first`). False when the question needn't be asked again. */
export async function readFirst(home, env, header) {
    let ids;
    try {
        ids = JSON.parse(header);
    }
    catch {
        return false;
    }
    if (!Array.isArray(ids))
        return false;
    const wanted = new Set(ids.filter((id) => typeof id === "string"));
    const { repos, parents } = readList(home);
    const listed = [...repos, ...parents].filter(({ sessionId, path }) => sessionId !== null && wanted.has(sessionId) && !goesOnInCloud(home, path));
    if (listed.length === 0)
        return false;
    const small = listed.reduce((bytes, { size }) => bytes + size, 0) <= FIRST_BYTES;
    let timer;
    const read = small &&
        (await Promise.race([
            import("./commands/read_old_sessions.js").then(({ readThese }) => readThese(home, env, listed)).catch(() => false),
            new Promise((resolve) => {
                timer = setTimeout(() => resolve(false), FIRST_MS);
            }),
        ]));
    clearTimeout(timer);
    if (!read)
        askFor(home, listed.map(({ sessionId }) => sessionId));
    return read;
}
//# sourceMappingURL=old_sessions.js.map