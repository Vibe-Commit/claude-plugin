/** Reading a session file line by line, with where each line stands in it. What holds bytes back (`resume/carried_over.ts`, `agents/pi_held.ts`) is built on it. */
import { readSync } from "node:fs";
const CHUNK_BYTES = 256 * 1024;
const NEWLINE = 0x0a;
/** The file's lines from `at`, each with where it starts and where the next one does. The last may lack its newline. */
export function* linesFrom(fd, at, size) {
    let parts = [];
    let start = at;
    for (let position = at; position < size;) {
        const block = Buffer.allocUnsafe(Math.min(CHUNK_BYTES, size - position));
        const n = readSync(fd, block, 0, block.length, position);
        if (n <= 0)
            throw new Error("the session file could not be read to its end");
        let from = 0;
        for (let i = block.subarray(0, n).indexOf(NEWLINE); i !== -1; i = block.subarray(0, n).indexOf(NEWLINE, from)) {
            parts.push(block.subarray(from, i));
            const end = position + i + 1;
            yield { bytes: parts.length === 1 ? parts[0] : Buffer.concat(parts), start, end };
            parts = [];
            start = end;
            from = i + 1;
        }
        if (from < n)
            parts.push(block.subarray(from, n));
        position += n;
    }
    if (parts.length > 0)
        yield { bytes: Buffer.concat(parts), start, end: size };
}
/**
 * The lines in `[from, to)` that have the bytes of `needle`; `from` is at the start of a line. The bytes are searched, and only a line that has them is put
 * together: a file can have hundreds of megabytes to look through.
 */
export function* linesWith(fd, needle, from, to, size) {
    const keep = needle.length - 1;
    const block = Buffer.allocUnsafe(CHUNK_BYTES);
    /** Where the line that is being read starts. */
    let lineStart = from;
    for (let position = from; position < to;) {
        const n = readSync(fd, block, 0, Math.min(block.length, to - position), position);
        if (n <= 0)
            throw new Error("the session file could not be read to its end");
        const bytes = block.subarray(0, n);
        const at = bytes.indexOf(needle);
        if (at !== -1) {
            const before = bytes.lastIndexOf(NEWLINE, at);
            const line = linesFrom(fd, before === -1 ? lineStart : position + before + 1, size).next().value;
            yield line;
            lineStart = position = line.end;
            continue;
        }
        const newline = bytes.lastIndexOf(NEWLINE);
        if (newline !== -1)
            lineStart = position + newline + 1;
        // the words can lie across two blocks
        position += position + n >= to ? n : Math.max(1, n - keep);
    }
}
export function parsedLine(bytes) {
    try {
        return JSON.parse(bytes.toString("utf8"));
    }
    catch {
        return null;
    }
}
/** The lines before `before` that have the bytes of `needle`, the last one first. `before` is at the start of a line. */
export function* linesWithBefore(fd, needle, before) {
    const keep = needle.length - 1;
    const block = Buffer.allocUnsafe(CHUNK_BYTES);
    for (let end = before; end > 0;) {
        const from = Math.max(0, end - block.length);
        const n = readSync(fd, block, 0, end - from, from);
        if (n !== end - from)
            throw new Error("the session file could not be read");
        const at = block.subarray(0, n).lastIndexOf(needle);
        if (at !== -1) {
            const line = linesFrom(fd, lineStartOf(fd, from + at), before).next().value;
            yield line;
            end = line.start;
        }
        else
            end = from === 0 ? 0 : Math.min(end - 1, from + keep);
    }
}
/** Where the line that holds the byte at `at` starts. */
function lineStartOf(fd, at) {
    const block = Buffer.allocUnsafe(CHUNK_BYTES);
    for (let end = at; end > 0;) {
        const from = Math.max(0, end - block.length);
        if (readSync(fd, block, 0, end - from, from) !== end - from)
            throw new Error("the session file could not be read");
        const newline = block.subarray(0, end - from).lastIndexOf(NEWLINE);
        if (newline !== -1)
            return from + newline + 1;
        end = from;
    }
    return 0;
}
//# sourceMappingURL=session_lines.js.map