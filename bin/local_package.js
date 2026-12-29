/**
 * THE LOCAL PACKAGE, SEEN FROM HERE: a program of its own that answers requests on its stdin with answers on its stdout. `guard.ts` loads this file when local
 * mode has a request, and nothing else does on a hook's path.
 *
 * One program for each process of this client, started by its first request and ended with it. It gets none of the person's environment.
 *
 * ⛔ A FAILURE HERE IS ONLY EVER "NO ANSWER". Whoever asked then keeps what it has, as it does for a server that is down. What went wrong is kept in a small file
 * for `status` and the hooks (`packageFault`), and goes away with the next answer.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { oldCopiesLeft } from "./client_copies.js";
import { LOCAL } from "./copy/local.js";
import { changeErased, erasedPath } from "./erased_list.js";
import { machineDir, modeAt, readMode } from "./mode.js";
import { stateDir } from "./paths.js";
import { scaledMs } from "./timer_scale.js";
import { CLIENT_VERSION } from "./version.js";
const CONTRACT = 1;
const MARK = "VCL1";
const MAGIC = Buffer.from(MARK);
const PREFIX = 12;
const MAX_HEAD = 1024 * 1024;
export const MAX_BODY = 72 * 1024 * 1024;
/**
 * How long a package that says nothing is waited for. The guard's requests bring a limit of their own; these are the client's own questions. ⛔ Without one, a
 * package that hangs would hold up everything behind it for good, sessions that have nothing to do with it included.
 */
const HELLO_MS = 30_000;
const LONG_MS = 120_000;
/** For a question whose answer can take a while. */
export const packagePatience = () => AbortSignal.timeout(scaledMs(LONG_MS));
export class PackageUnavailable extends Error {
    fault;
    constructor(fault) {
        super(`the local package can't be used: ${fault}`);
        this.fault = fault;
        this.name = "PackageUnavailable";
    }
}
// ---------------------------------------------------------------------------
// What went wrong last
// ---------------------------------------------------------------------------
const FAULTS = ["missing", "node-missing", "version", "stopped", "unreadable-answer"];
/** Where the package keeps what was recorded. */
export const historyPath = (home) => join(machineDir(home), "local", "history");
const faultPath = (home) => join(stateDir(home), "local-package-fault.json");
const isFile = (path) => {
    try {
        return path !== undefined && statSync(path).isFile();
    }
    catch {
        return false;
    }
};
/** Where the package is, or why it can't be started. */
function findPackage(home) {
    const read = readMode(home);
    const { program, node } = read.kind === "ok" ? read.file : {};
    if (!isFile(program))
        return "missing";
    return isFile(node) ? { program, node } : "node-missing";
}
/** Is the package, or the Node it runs with, not on this computer any more? */
export const packageGone = (home) => typeof findPackage(home) === "string";
/** What keeps anything from being saved, as far as this computer knows without starting the package. Null: nothing. Never throws. */
export function packageFault(home) {
    const found = findPackage(home);
    if (typeof found === "string")
        return found;
    let last;
    try {
        const { fault } = JSON.parse(readFileSync(faultPath(home), "utf8"));
        // "Missing" was about files that are there now.
        last = FAULTS.slice(2).find((one) => one === fault);
    }
    catch {
        // Nothing went wrong last time.
    }
    return last ?? (oldCopies(home).length > 0 ? "old-copy" : null);
}
function keepFault(home, fault) {
    // `connect --local` tries the package before it switches, and says itself what is wrong.
    if (modeAt(home) !== "local")
        return;
    try {
        if (fault === null)
            return rmSync(faultPath(home), { force: true });
        mkdirSync(stateDir(home), { recursive: true, mode: 0o700 });
        writeFileAtomic(faultPath(home), `${JSON.stringify({ fault, at: Date.now() })}\n`, 0o600);
    }
    catch {
        // `status` starts the package itself, so it finds out without this file.
    }
}
// ---------------------------------------------------------------------------
// The frames
// ---------------------------------------------------------------------------
function frame(head, body) {
    const text = Buffer.from(JSON.stringify(head), "utf8");
    const prefix = Buffer.alloc(PREFIX);
    MAGIC.copy(prefix);
    prefix.writeUInt32BE(text.length, 4);
    prefix.writeUInt32BE(body.byteLength, 8);
    return [prefix, text, Buffer.from(body.buffer, body.byteOffset, body.byteLength)];
}
const isStrings = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && Object.values(value).every((one) => typeof one === "string");
function readHead(bytes) {
    try {
        const { id, status, headers } = JSON.parse(bytes.toString("utf8"));
        if (typeof id !== "number" || typeof status !== "number" || status < 200 || status > 599 || !isStrings(headers))
            return null;
        return { id, status, headers };
    }
    catch {
        return null;
    }
}
/** Takes the program's output piece by piece and gives each whole frame. Gives null once, at the first byte that isn't one. */
function frames(give) {
    let parts = [];
    let size = 0;
    let need = PREFIX;
    let broken = false;
    return (chunk) => {
        parts.push(chunk);
        size += chunk.length;
        while (!broken && size >= need) {
            const all = parts.length === 1 ? parts[0] : Buffer.concat(parts);
            parts = [all];
            const headLength = all.readUInt32BE(4);
            const bodyLength = all.readUInt32BE(8);
            const end = PREFIX + headLength + bodyLength;
            if (!all.subarray(0, MAGIC.length).equals(MAGIC) || headLength > MAX_HEAD || bodyLength > MAX_BODY)
                broken = true;
            else if (all.length < end) {
                need = end;
                return;
            }
            else {
                const head = readHead(all.subarray(PREFIX, PREFIX + headLength));
                if (head === null)
                    broken = true;
                else
                    give({ id: head.id, answer: { status: head.status, headers: head.headers, body: all.subarray(PREFIX + headLength, end) } });
                parts = [all.subarray(end)];
                size = all.length - end;
                need = PREFIX;
            }
            if (broken)
                give(null);
        }
    };
}
/** What Node itself needs to start, by the names the systems give it. `NODE_OPTIONS` is not among them: it can load any program into the package. */
const FOR_NODE = ["HOME", "TMPDIR", "TEMP", "TMP", "SystemRoot", "SYSTEMROOT", "LANG", "TZ"];
function start(home, options, ended) {
    const found = options.place ?? findPackage(home);
    if (typeof found === "string") {
        keepFault(home, found);
        throw new PackageUnavailable(found);
    }
    const env = Object.fromEntries(FOR_NODE.flatMap((name) => (process.env[name] === undefined ? [] : [[name, process.env[name]]])));
    mkdirSync(machineDir(home), { recursive: true, mode: 0o700 });
    const child = spawn(found.node, [found.program], { cwd: machineDir(home), env, stdio: ["pipe", "pipe", "ignore"], windowsHide: true });
    const waiting = new Map();
    let last = 0;
    let over = null;
    const stop = (fault) => {
        if (over !== null)
            return;
        over = new PackageUnavailable(fault);
        // Ended with nothing asked of it: that is how each one ends.
        if (waiting.size > 0)
            keepFault(home, fault);
        for (const { reject } of waiting.values())
            reject(over);
        waiting.clear();
        child.kill();
        ended();
    };
    /** What nobody waits for must not keep this process alive, and what somebody waits for must. */
    const hold = () => {
        const handles = [child, child.stdin, child.stdout];
        for (const handle of handles)
            waiting.size > 0 ? handle.ref?.() : handle.unref?.();
    };
    child.on("error", () => stop("stopped"));
    child.on("close", () => stop("stopped"));
    // It ended before it took everything: `close` says so too.
    child.stdin.on("error", () => { });
    child.stdout.on("data", frames((got) => {
        const waiter = got === null ? undefined : waiting.get(got.id);
        if (got === null || waiter === undefined)
            return stop("unreadable-answer");
        waiting.delete(got.id);
        hold();
        waiter.resolve(got.answer);
    }));
    const post = (request, signal) => new Promise((resolve, reject) => {
        if (over !== null)
            return reject(over);
        const id = (last += 1);
        const abandon = () => {
            const waiter = waiting.get(id);
            if (waiter === undefined)
                return;
            waiter.reject(signal?.reason);
            // Its answer still comes, and finds nobody. The program is stopped when nobody else waits either: it may be stuck.
            waiting.set(id, { resolve: () => { }, reject: () => { } });
            abandoned.add(id);
            if ([...waiting.keys()].every((one) => abandoned.has(one))) {
                waiting.clear();
                stop("stopped");
            }
        };
        const done = (then) => (value) => {
            signal?.removeEventListener("abort", abandon);
            then(value);
        };
        waiting.set(id, { resolve: done(resolve), reject: done(reject) });
        signal?.addEventListener("abort", abandon, { once: true });
        hold();
        for (const part of frame({ id, method: request.method, path: request.path, headers: request.headers }, request.body))
            child.stdin.write(part);
    });
    const abandoned = new Set();
    const json = { "content-type": "application/json" };
    const greet = (size) => post({
        method: "POST",
        path: "/local/v1/hello",
        headers: json,
        body: Buffer.from(JSON.stringify({ contract: CONTRACT, client: CLIENT_VERSION, history: historyPath(home), erased: erasedPath(home), now_ms: options.nowMs, background: options.background, size })),
    }, size ? packagePatience() : AbortSignal.timeout(scaledMs(HELLO_MS))).catch((error) => {
        if (error instanceof PackageUnavailable)
            throw error;
        keepFault(home, "stopped");
        stop("stopped");
        throw new PackageUnavailable("stopped");
    }).then((answer) => {
        const fault = answer.status === 409 ? "version" : null;
        const said = fault === null && answer.status === 200 ? helloIn(answer.body) : null;
        if (said !== null) {
            keepFault(home, null);
            changeErased(home, said.list);
            return said;
        }
        const why = fault ?? "unreadable-answer";
        keepFault(home, why);
        stop(why);
        throw new PackageUnavailable(why);
    });
    const hello = greet(false);
    hello.catch(() => undefined);
    return {
        hello,
        measure: async () => {
            await hello;
            return await greet(true);
        },
        ask: async (request, signal) => {
            await (signal === undefined ? hello : Promise.race([hello, aborted(signal)]));
            return await post(request, signal);
        },
        end: () => child.stdin.end(),
    };
}
const aborted = (signal) => new Promise((_, reject) => {
    if (signal.aborted)
        reject(signal.reason);
    else
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
});
function helloIn(body) {
    try {
        const said = JSON.parse(Buffer.from(body).toString("utf8"));
        if (said.contract !== CONTRACT)
            return null;
        const sessions = (said.sessions ?? {});
        const list = (said.erased_list ?? {});
        const ids = (value) => (Array.isArray(value) ? value.filter((one) => typeof one === "string") : []);
        const count = (value) => (typeof value === "number" && value >= 0 ? value : 0);
        const time = (value) => (typeof value === "number" ? value : null);
        return {
            bytes: typeof said.bytes === "number" ? count(said.bytes) : null,
            oldestMs: time(said.oldest_ms),
            sessions: { read: count(sessions.read), waiting: count(sessions.waiting), unreadable: count(sessions.unreadable) },
            notReadYet: typeof sessions.found === "number" ? count(sessions.waiting) : 0,
            eraseDueMs: time(said.erase_due_ms),
            list: { add: ids(list.add), remove: ids(list.remove) },
        };
    }
    catch {
        return null;
    }
}
/** The one this process has, for each home. */
const running = new Map();
let inBackground = false;
/** This process only reads old sessions: its package gives way to everything else on the computer. */
export function runInBackground() {
    inBackground = true;
}
function theRunning(home, more = {}) {
    const has = running.get(home);
    if (has !== undefined)
        return has;
    // ⛔ Only itself: one that was let go before closes later, and by then another one can be running.
    const made = start(home, { nowMs: Date.now(), background: inBackground, ...more }, () => void (running.get(home) === made && running.delete(home)));
    running.set(home, made);
    return made;
}
const oldCopies = (home) => oldCopiesLeft({ home, env: process.env });
/** What saves something new. It waits while a copy of this client is left that doesn't know local mode. */
const RECORDS = ["/ingest/v1/session", "/ingest/v1/commits"];
/** One request, for `guard.ts`. */
export async function askPackage(home, request, signal) {
    if (RECORDS.includes(request.path) && oldCopies(home).length > 0)
        throw new PackageUnavailable("old-copy");
    if (request.body.byteLength > MAX_BODY)
        return { status: 413, headers: { "content-type": "application/json" }, body: Buffer.from('{"error":"payload_too_large"}') };
    return await theRunning(home).ask(request, signal);
}
/** Start the package if it isn't running, and hear how it is: what `status` shows. `place`: try the one there, which the mode file doesn't name yet. */
export async function greetPackage(home, more = {}) {
    try {
        const the = theRunning(home, more.place === undefined ? {} : { place: more.place });
        return await (more.size === true ? the.measure() : the.hello);
    }
    catch (error) {
        return error instanceof PackageUnavailable ? error.fault : "stopped";
    }
}
/** What puts a fault right, each command in the order they are run. */
export function faultFixes(home, fault) {
    return fault === "old-copy" ? oldCopies(home).flatMap(({ fix }) => fix ?? []) : LOCAL.fixes(fault);
}
/** Let the package finish and end. For a process that goes on in the other mode. */
export function endPackage(home) {
    running.get(home)?.end();
    running.delete(home);
}
//# sourceMappingURL=local_package.js.map