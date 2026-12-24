/**
 * What a Pi session file says about itself, for everything that needs it: the live path, `backfill`, `finalize`, `scan` and `resume`.
 *
 * Pi names the folder of a session once, on the first line, and its id twice: there and in the file's name. A file whose two ids differ is not one Pi wrote.
 */
import { closeSync, openSync, readSync } from "node:fs";
import { isAbsolute } from "node:path";
import { piSessionOf } from "../paths.js";
/** Longer than any path a first line can name. */
const FIRST_LINE_MAX_BYTES = 64 * 1024;
const text = (value) => (typeof value === "string" ? value : "");
export function readPiSession(path) {
    const id = piSessionOf(path);
    const line = id === null ? null : firstLine(path);
    if (line === null)
        return null;
    let head;
    try {
        head = JSON.parse(line);
    }
    catch {
        return null;
    }
    const startedMs = Date.parse(text(head?.timestamp));
    if (head?.type !== "session" || head.id !== id || !isAbsolute(text(head.cwd)) || !Number.isFinite(startedMs))
        return null;
    return { id: text(id), cwd: text(head.cwd), startedMs, parent: text(head.parentSession) || null, oldForm: head.version === undefined || Number(head.version) < 3 };
}
function firstLine(path) {
    let fd = null;
    try {
        fd = openSync(path, "r");
        const block = Buffer.alloc(FIRST_LINE_MAX_BYTES);
        const end = block.subarray(0, readSync(fd, block, 0, block.length, 0)).indexOf(0x0a);
        return end === -1 ? null : block.toString("utf8", 0, end);
    }
    catch {
        return null;
    }
    finally {
        if (fd !== null)
            closeSync(fd);
    }
}
//# sourceMappingURL=pi_file.js.map