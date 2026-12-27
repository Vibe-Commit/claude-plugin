/**
 * READING OLD SESSIONS INTO LOCAL MODE: what its process (`commands/read_old_sessions.ts`) leaves on disk for the others.
 *
 * Beside the client's own state: the list of sessions somebody said yes to, how far the reading is, a lock while it runs, and the sessions a question needs first.
 * ⛔ The list holds names of files and folders, never text, and it is no permission: each session is asked about again before it is read.
 *
 * `status`, `why` and the guard load this file. It loads the reading itself only when a question needs a session now.
 */
import { appendFileSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { claimPath, isRunning, lockHolder, lockIsHeld } from "./hooks/fire_lock.js";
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
export function claimReading(home) {
    if (!isReading(home))
        rmSync(at(home, "lock"), { force: true });
    return claimPath(at(home, "lock"), STALE_MS);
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
        writeFileAtomic(at(home, "progress.json"), JSON.stringify(progress), 0o600);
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
        return running ? { done: 0, of: 0, failed: 0, nowhere: 0, running } : null;
    const count = (value) => (typeof value === "number" && value >= 0 ? value : 0);
    return { done: count(saved.done), of: count(saved.of), failed: count(saved.failed), nowhere: count(saved.nowhere), running };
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