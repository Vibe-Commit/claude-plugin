/**
 * CODEX'S PACKED SESSIONS. Codex can replace a session's file by a zstd copy, `<path>.zst`, that keeps the original's date. Its index goes on naming the
 * `.jsonl`, and so does everything here: ledgers, target records and the folder check know a session by that path. Only what opens or measures the file asks
 * `onDisk` where the bytes are.
 *
 * ⛔ Nothing is unpacked outside `withUnpacked`, which `backfill` and the reading of old sessions open once somebody said yes, for one session at a time. A hook
 * never does: outside of it `onDisk` gives the path back.
 *
 * The copy lies in a folder of ours that only this person can open, goes when its session is done, and what a killed process left goes at the next start.
 */
import { closeSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { constants, zstdDecompressSync } from "node:zlib";
import { isRunning } from "./hooks/fire_lock.js";
import { packedCopyOf, stateDir } from "./paths.js";
/** One block holds at most 128 KiB unpacked, and so little more packed. Two of them hold any first line within its bound. */
const START_BYTES = 256 * 1024 + 64;
class Damaged extends Error {
}
let scope = null;
let clearsAtExit = false;
const root = (home) => join(stateDir(home), "unpacked");
/** What a process that was killed left behind. */
export function clearLeftUnpacked(home) {
    let names;
    try {
        names = readdirSync(root(home));
    }
    catch {
        return;
    }
    for (const name of names) {
        // A folder with this process's number is an earlier process's, unless it is in use here.
        if (name === String(process.pid) ? scope !== null : isRunning(Number(name)))
            continue;
        remove(join(root(home), name));
    }
}
function clear() {
    if (scope === null)
        return;
    const { folder } = scope;
    scope = null;
    remove(folder);
}
function remove(path) {
    try {
        rmSync(path, { recursive: true, force: true });
    }
    catch {
        // The next start tries again.
    }
}
/** While `work` runs, a packed session can be read. Scopes that overlap share their copies, which go with the last of them. */
export async function withUnpacked(home, work) {
    if (scope === null) {
        clearLeftUnpacked(home);
        scope = { folder: join(root(home), String(process.pid)), files: new Map(), users: 0 };
        if (!clearsAtExit)
            process.on("exit", clear);
        clearsAtExit = true;
    }
    const mine = scope;
    mine.users += 1;
    try {
        return await work();
    }
    finally {
        mine.users -= 1;
        if (mine.users === 0)
            clear();
    }
}
/** Where the bytes of the session at `path` are: there, or in our unpacked copy. */
export function onDisk(path) {
    const file = unpacked(path);
    return file === null || typeof file === "string" ? path : file.copy;
}
/** It is packed, and this computer couldn't unpack it now: nobody can say what is in it. */
export const couldntUnpack = (path) => unpacked(path) === "failed";
function unpacked(path) {
    if (scope === null)
        return null;
    const known = scope.files.get(path);
    if (known !== undefined)
        return known;
    const packed = packedCopyOf(path);
    if (packed === null)
        return null;
    const copy = join(scope.folder, `${scope.files.size}.jsonl`);
    let file = { copy };
    try {
        unpackTo(packed, copy);
    }
    catch (error) {
        remove(copy);
        file = error instanceof Damaged ? "damaged" : "failed";
    }
    scope.files.set(path, file);
    return file;
}
function unpackTo(packed, copy) {
    const bytes = readFileSync(packed.path);
    const frames = framesOf(bytes);
    mkdirSync(join(copy, ".."), { recursive: true, mode: 0o700 });
    const fd = openSync(copy, "wx", 0o600);
    try {
        for (const { from, to, size } of frames) {
            const plain = unpackFrame(bytes.subarray(from, to));
            if (size !== null && plain.length !== size)
                throw new Damaged();
            writeFileSync(fd, plain);
        }
    }
    finally {
        closeSync(fd);
    }
    // Whoever asks how long the session has been quiet gets the answer of its own file.
    utimesSync(copy, packed.mtimeMs / 1000, packed.mtimeMs / 1000);
}
function unpackFrame(frame) {
    try {
        return zstdDecompressSync(frame);
    }
    catch (error) {
        const code = String(error.code);
        throw code.startsWith("ZSTD_error_") && code !== "ZSTD_error_memory_allocation" ? new Damaged() : error;
    }
}
/** The beginning of a packed session, held in memory only: its first line is in it, if Codex wrote the file in one part. Null: not packed, no scope is open, or it can't be read. */
export function startOfPacked(path) {
    const packed = scope === null ? null : packedCopyOf(path);
    if (packed === null)
        return null;
    let fd;
    try {
        fd = openSync(packed.path, "r");
        const head = Buffer.alloc(Math.min(START_BYTES, packed.size));
        const read = readSync(fd, head, 0, head.length, 0);
        return zstdDecompressSync(head.subarray(0, read), { finishFlush: constants.ZSTD_e_flush });
    }
    catch {
        return null;
    }
    finally {
        if (fd !== undefined)
            closeSync(fd);
    }
}
const MAGIC = 0xfd2fb528;
/**
 * The frames of a packed file (RFC 8878), by their structure alone. ⛔ Not left to zlib: Node 22.15 reports a file that was cut off as whole, without its end, and
 * of several frames it unpacks only the first.
 */
function framesOf(bytes) {
    const frames = [];
    let at = 0;
    const need = (count) => {
        if (at + count > bytes.length)
            throw new Damaged();
        const start = at;
        at += count;
        return start;
    };
    while (at < bytes.length) {
        const from = at;
        const magic = bytes.readUInt32LE(need(4));
        if (magic >= 0x184d2a50 && magic <= 0x184d2a5f) {
            need(bytes.readUInt32LE(need(4)));
            continue;
        }
        if (magic !== MAGIC)
            throw new Damaged();
        const descriptor = bytes[need(1)];
        const singleSegment = (descriptor & 0x20) !== 0;
        if (!singleSegment)
            need(1);
        need([0, 1, 2, 4][descriptor & 3]);
        const size = sizeIn(bytes, need, descriptor >> 6, singleSegment);
        for (let last = false; !last;) {
            const header = bytes.readUIntLE(need(3), 3);
            last = (header & 1) === 1;
            const kind = (header >> 1) & 3;
            if (kind === 3)
                throw new Damaged();
            // A repeated byte is written once, whatever its count.
            need(kind === 1 ? 1 : header >> 3);
        }
        if ((descriptor & 4) !== 0)
            need(4);
        frames.push({ from, to: at, size });
    }
    if (frames.length === 0)
        throw new Damaged();
    return frames;
}
function sizeIn(bytes, need, form, singleSegment) {
    if (form === 0)
        return singleSegment ? bytes[need(1)] : null;
    if (form === 1)
        return bytes.readUInt16LE(need(2)) + 256;
    if (form === 2)
        return bytes.readUInt32LE(need(4));
    return Number(bytes.readBigUInt64LE(need(8)));
}
//# sourceMappingURL=packed_sessions.js.map