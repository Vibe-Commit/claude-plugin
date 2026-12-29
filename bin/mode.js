/**
 * WHERE THIS COMPUTER RECORDS TO: the cloud, or only itself.
 *
 * One file in `~/.vibecommit` says it for the whole computer. No file means the cloud, and then nothing here changes anything. In local mode the client's own
 * state lies in a folder of its own (`paths.ts`, `rootDir`), requests are answered on this computer (`guard.ts`), and the three environment variables that
 * name an account or a server are ignored.
 *
 * ⛔ THE MODE IS FIXED WHEN A PROCESS STARTS (`modeAt`), so that one process never mixes the two folders. `modeNow` reads the file again: the guard asks it
 * before every request, and refuses when the two differ.
 *
 * ⛔ A file that is there and can't be trusted is neither mode. No request is made at all until it is put right.
 *
 * A LEAF: every process loads it first, the hooks included.
 */
import { chmodSync, lstatSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
/** What belongs to the computer and not to a mode: the mode file, the key that signs `resume`'s marks, the list of erased sessions. */
export function machineDir(home) {
    return join(home, ".vibecommit");
}
/** The sessions whose records from local mode were deleted all together (`erased_list.ts`). */
export const deletedPath = (home) => join(machineDir(home), "deleted-local-sessions");
export function modePath(home) {
    return join(machineDir(home), "mode.json");
}
/** Anybody else who may write here could name a program of theirs as the local package. */
const OTHERS_MAY_WRITE = 0o022;
/**
 * Was there a mode file? A folder in the place of each sign-in file says so: only the switch to local mode puts both there (`to_local.ts`). ⛔ Without this, a sign-in could be
 * saved again under the name an older client knows, and nobody would know any more that something was typed in local mode.
 */
function isMissing(home) {
    try {
        return SIGN_IN_FILES.every((name) => lstatSync(join(machineDir(home), name), { throwIfNoEntry: false })?.isDirectory() === true);
    }
    catch {
        return false;
    }
}
export function readMode(home) {
    const path = modePath(home);
    try {
        const file = lstatSync(path);
        if (!file.isFile() || (file.mode & OTHERS_MAY_WRITE) !== 0 || (statSync(machineDir(home)).mode & OTHERS_MAY_WRITE) !== 0)
            return { kind: "unreadable", closed: false };
    }
    catch (error) {
        const code = error.code;
        if (code !== "ENOENT" && code !== "ENOTDIR")
            return { kind: "unreadable", closed: true };
        return isMissing(home) ? { kind: "unreadable", closed: false } : { kind: "none" };
    }
    try {
        const { mode, program, node, unfinished, deleteDueMs, toCloudMs, toLocalMs, outboxOwedMs } = JSON.parse(readFileSync(path, "utf8"));
        if (mode !== "cloud" && mode !== "local")
            return { kind: "unreadable", closed: false };
        return {
            kind: "ok",
            file: {
                mode,
                ...(typeof program === "string" && isAbsolute(program) ? { program } : {}),
                ...(typeof node === "string" && isAbsolute(node) ? { node } : {}),
                ...(typeof unfinished === "string" ? { unfinished } : {}),
                ...(typeof deleteDueMs === "number" ? { deleteDueMs } : {}),
                ...(Array.isArray(toCloudMs) ? { toCloudMs: toCloudMs.filter((at) => typeof at === "number") } : {}),
                ...(Array.isArray(toLocalMs) ? { toLocalMs: toLocalMs.filter((at) => typeof at === "number") } : {}),
                ...(typeof outboxOwedMs === "number" ? { outboxOwedMs } : {}),
            },
        };
    }
    catch {
        return { kind: "unreadable", closed: false };
    }
}
const modeOf = (read) => (read.kind === "none" ? "cloud" : read.kind === "ok" ? read.file.mode : "unreadable");
/** Processes that look at local mode's records from the cloud's mode: `why --local` and its like. For them it is local mode: they send nothing, and the mode stays. */
const looking = new Set();
/** Before anything else asks for the mode. */
export function lookAtLocal(home) {
    looking.add(home);
}
export const looksAtLocal = (home) => looking.has(home) && modeOf(readMode(home)) === "cloud";
const seen = (home, mode) => (mode === "cloud" && looking.has(home) ? "local" : mode);
const fixed = new Map();
function fix(home) {
    const read = readMode(home);
    const mode = seen(home, modeOf(read));
    // What is recorded while the file can't be trusted waits with the local records: from there nothing ever goes to a server.
    const now = { mode, localRoot: mode === "local" || (read.kind === "unreadable" && !read.closed) };
    fixed.set(home, now);
    return now;
}
/** The mode this process works in. */
export function modeAt(home) {
    return (fixed.get(home) ?? fix(home)).mode;
}
/** The cloud's mode, on a computer that was in local mode before. */
export const wasLocalOnce = (home) => modeAt(home) === "cloud" && readMode(home).kind === "ok";
/**
 * Has this computer been in local mode? Then an older copy of this client may not get at some things (`lineVersion`, `credentialsPath`). ⛔ A mode file that can't be
 * read is there all the same. Not when the whole folder is closed: nobody can say then, and nothing in it can be read or written.
 */
export function hasModeFile(home) {
    const read = readMode(home);
    return read.kind === "ok" || (read.kind === "unreadable" && !read.closed);
}
/** The cloud's sign-in: the upload credential, and what the history tools read with. */
export const SIGN_IN_FILES = ["credentials.json", "session.json"];
/**
 * What such a file is called on a computer that has been in local mode (`paths.ts`). ⛔ A client from before local mode doesn't know that name, so it finds no
 * sign-in and can upload nothing: it would send what was typed in local mode, also after a no. One can still be there after the way back, in an agent's window that
 * was opened before the update, or put back later (`client_copies.ts` finds neither).
 */
export const cloudFile = (name) => `cloud-${name}`;
/**
 * Is such a file there? ⛔ A folder in its place is none: that is how this client leaves it (`to_local.ts`), so that an older one can't save a sign-in there.
 */
export const isFileAt = (path) => lstatSync(path, { throwIfNoEntry: false })?.isDirectory() === false;
/** The switches to the cloud, oldest first. */
export function switchesToCloud(home) {
    const read = readMode(home);
    return read.kind === "ok" ? (read.file.toCloudMs ?? []) : [];
}
/** Is a switch to local mode noted that came after this moment? */
export function wentLocalAfter(home, at) {
    const read = readMode(home);
    return read.kind === "ok" && (read.file.toLocalMs ?? []).some((one) => one > at);
}
/**
 * Was the computer in local mode at that moment? ⛔ A hook in the cloud's queue from then is an older client's, which doesn't see the mode. What it saw is local
 * mode's, so it speaks for nothing.
 */
export function wasLocalAt(home, at) {
    const read = readMode(home);
    if (read.kind !== "ok")
        return false;
    const last = (times = []) => Math.max(-Infinity, ...times.filter((one) => one <= at));
    return last(read.file.toLocalMs) > last(read.file.toCloudMs);
}
export function usesLocalRoot(home) {
    return (fixed.get(home) ?? fix(home)).localRoot;
}
/** Is there a mode file that can't be used? Not when the whole folder is closed: every command has its own words for that already. */
export function modeFileUnusable(home) {
    return modeAt(home) === "unreadable" && usesLocalRoot(home);
}
/** The mode in the file at this moment. */
export function modeNow(home) {
    return seen(home, modeOf(readMode(home)));
}
/** When everything recorded here is deleted, as the file says at this moment. Null: it isn't going to be. */
export function deleteDue(home) {
    const read = readMode(home);
    return read.kind === "ok" ? (read.file.deleteDueMs ?? null) : null;
}
/** Has local mode stopped until everything in it is deleted? */
export function isStoppedForDelete(home) {
    return modeAt(home) === "local" && deleteDue(home) !== null;
}
/** Was the mode switched since this process started? What it still has to save then belongs to the other mode, and is not saved. */
export function modeChanged(home) {
    return modeNow(home) !== modeAt(home);
}
/** Write the file. This process goes on in the new mode. */
export function saveMode(home, file) {
    mkdirSync(machineDir(home), { recursive: true, mode: 0o700 });
    chmodSync(machineDir(home), 0o700);
    writeFileAtomic(modePath(home), `${JSON.stringify({ v: 1, ...file }, null, 2)}\n`, 0o600);
    fix(home);
}
/** Every address in local mode has this host. RFC 6761 keeps `.invalid` out of the internet's names, so a request that got past the guard would reach nobody. */
export const LOCAL_HOST = "local.invalid";
export const LOCAL_ORIGIN = `https://${LOCAL_HOST}`;
const LOCAL_VALUES = {
    VIBECOMMIT_TOKEN: undefined,
    VIBECOMMIT_INGEST_URL: `${LOCAL_ORIGIN}/ingest/v1/session`,
    VIBECOMMIT_MCP_URL: `${LOCAL_ORIGIN}/mcp`,
};
/** Set when a process takes its mode. For what is far from any home: which programs may be started, and how git is. */
let connectsNowhere = false;
export function startsNothingThatConnects() {
    return connectsNowhere;
}
/** `connect --local` keeps to it from its first step, before the mode is on. */
export function startNothingThatConnects() {
    connectsNowhere = true;
}
const persons = new WeakMap();
function put(env, values) {
    for (const name of Object.keys(LOCAL_VALUES)) {
        if (values[name] === undefined)
            delete env[name];
        else
            env[name] = values[name];
    }
}
/** The folder of the lists that belong to a token (`grantsAccountPath`). */
export const TOKEN_ACCOUNTS = "grants-accounts";
const entered = new Map();
/** The environment this process works in, once `enterMode` has seen it: it says which sign-in counts. */
export const environmentOf = (home) => entered.get(home);
/**
 * Take the computer's mode, as it is now, for this process and this environment. Called once at the start, and again by a process that lives longer than one
 * command. In the cloud the environment is as the person set it.
 */
export function enterMode(home, env) {
    const { mode, localRoot } = fix(home);
    connectsNowhere = localRoot;
    const own = persons.get(env);
    if (mode === "cloud") {
        if (own !== undefined)
            put(env, own);
        persons.delete(env);
    }
    else {
        if (own === undefined)
            persons.set(env, Object.fromEntries(Object.keys(LOCAL_VALUES).map((name) => [name, env[name]])));
        put(env, LOCAL_VALUES);
    }
    entered.set(home, env);
    return mode;
}
/** The environment as the person set it, for a program that outlives this one: what local mode put there must not stay behind after a switch. */
export function personsEnv(env) {
    const own = persons.get(env);
    if (own === undefined)
        return env;
    const copy = { ...env };
    put(copy, own);
    return copy;
}
//# sourceMappingURL=mode.js.map