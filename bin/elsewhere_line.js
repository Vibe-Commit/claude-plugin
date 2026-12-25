/**
 * WHICH LINES OF AN UPLOAD ARE FROM ELSEWHERE, for the server (`redact.ts` decides it and says what it means).
 *
 *   body (before zstd) = <the delta bytes> + {"vibecommit_elsewhere":[[from,to],…],"vibecommit_placed":[[from,to],…]}\n + <the commit file line, `commit_files.ts`>
 *   header             = x-elsewhere-length: <byte length of that line, newline included>
 *
 * The second list names Codex's file change events whose files this client could place: in this repository, or in another one when the record is in the first
 * list too. It is sent only when it holds something. ⛔ A server from before it labels every record of an upload that brings one, for good.
 *
 * Line numbers count the physical lines of the delta from 0, blank and broken ones too, both ends included, in order and not overlapping. Neighbouring
 * ranges are merged: `[[0,1]]`, never `[[0,0],[1,1]]`. The server relies on it to bound the line's length. Nothing in either list: no header and no line.
 *
 * ⛔ THE LINE AND THE HEADER GO TOGETHER. Without the header the server would store the line as part of the transcript, and credit another repository's
 * commits here for good. `readSpan` puts the line in the frame it returns, so every size limit and every split counts it, and remembers its length
 * against exactly those bytes; `attemptSend` reads it back for the header. The reduced retry after a 431 keeps both.
 */
import { zstdDecompressSync } from "node:zlib";
export const ELSEWHERE_HEADER = "x-elsewhere-length";
/** The key of the one JSON object on the line. */
export const ELSEWHERE_KEY = "vibecommit_elsewhere";
export const PLACED_KEY = "vibecommit_placed";
function rangesOf(lines) {
    const ranges = [];
    for (const line of lines) {
        const last = ranges[ranges.length - 1];
        if (last !== undefined && last[1] === line - 1)
            last[1] = line;
        else
            ranges.push([line, line]);
    }
    return ranges;
}
/** The line for these labelled lines (their numbers, in order), or null when there are none. */
export function elsewhereLine(elsewhere, placed = []) {
    if (elsewhere.length === 0 && placed.length === 0)
        return null;
    const lists = { [ELSEWHERE_KEY]: rangesOf(elsewhere), ...(placed.length === 0 ? {} : { [PLACED_KEY]: rangesOf(placed) }) };
    return Buffer.from(`${JSON.stringify(lists)}\n`, "utf8");
}
const LENGTHS = new WeakMap();
/** Remember that the frame `body` ends in a label line of `length` bytes. */
export function rememberElsewhere(body, length) {
    LENGTHS.set(body, length);
}
/** The length of the label line in the frame `body`, or undefined when it has none. */
export const elsewhereLengthOf = (body) => LENGTHS.get(body);
/** The transcript bytes in the frame `body`, without its label line. A body that is no zstd frame (a test's plain one) is returned as it is. */
export function deltaOf(body) {
    try {
        const plain = zstdDecompressSync(body);
        return plain.subarray(0, plain.length - (elsewhereLengthOf(body) ?? 0));
    }
    catch {
        return body;
    }
}
//# sourceMappingURL=elsewhere_line.js.map