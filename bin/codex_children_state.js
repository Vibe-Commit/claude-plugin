/**
 * What backfill has learned about Codex sub-agent threads, so its offer counts only what a run could still send (O1, 2026-12-04).
 *
 * Backfill's plan opens no transcript, so it cannot tell a sub-agent's rollout from a session of its own; only the first-line read after
 * the yes can (D60 §D6 exception 2). Without a record, every sub-agent was offered again on every run and reported as already sent.
 * This file keeps, per thread id, what that read found:
 *   - `{ parent }`: a sub-agent that travels under `parent`. The plan offers it only while the parent's ledgers have not sent it to
 *     its current size;
 *   - `{ parent, skip }`: a sub-agent that will never be sent, so it is not offered again. `skip` says why: `late` (its parent's
 *     session was declared over before it started), `idle` (its parent's session went a day without a delivery and was never declared
 *     over: a session that resumes sends it live, not through backfill) or `folder` (it ran in a different folder from its parent);
 *   - `{ parent: null }`: a sub-agent naming no parent, which is never uploaded, so it is not offered again.
 *
 * Ids only, never content: both keys and parents are lowercase thread ids (`isCodexFoldId`), and anything else in the file is dropped
 * on read. Bounded at `MAX_THREADS`, oldest first out. Losing the file costs one more offer of the children it named, nothing else.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { isCodexFoldId, stateDir } from "./paths.js";
const SKIPS = new Set(["late", "idle", "folder"]);
const FILE = "codex-children.json";
const VERSION = 1;
/** Far above any machine's sub-agent count (19 measured on the author's machine), and small enough to rewrite whole. */
const MAX_THREADS = 20_000;
function pathOf(home) {
    return join(stateDir(home), FILE);
}
/** The notes, by thread id. A missing, unreadable or malformed file is empty. */
export function loadCodexThreadNotes(home) {
    const notes = new Map();
    let doc;
    try {
        doc = JSON.parse(readFileSync(pathOf(home), "utf8"));
    }
    catch {
        return notes;
    }
    const threads = doc?.threads;
    if (doc.v !== VERSION || threads === null || typeof threads !== "object" || Array.isArray(threads))
        return notes;
    for (const [id, raw] of Object.entries(threads)) {
        if (!isCodexFoldId(id) || raw === null || typeof raw !== "object")
            continue;
        const { parent, skip } = raw;
        if (parent === null)
            notes.set(id, { parent: null });
        else if (typeof parent === "string" && isCodexFoldId(parent) && parent !== id) {
            notes.set(id, typeof skip === "string" && SKIPS.has(skip) ? { parent, skip: skip } : { parent });
        }
    }
    return notes;
}
/** Record what a run learned. Read, merged and written whole; a failed write is silent (the next run offers those children once more). */
export function saveCodexThreadNotes(home, learned) {
    if (learned.size === 0)
        return;
    const notes = loadCodexThreadNotes(home);
    for (const [id, note] of learned) {
        notes.delete(id);
        notes.set(id, note);
    }
    const kept = [...notes].slice(-MAX_THREADS);
    try {
        mkdirSync(stateDir(home), { recursive: true, mode: 0o700 });
        writeFileAtomic(pathOf(home), `${JSON.stringify({ v: VERSION, threads: Object.fromEntries(kept) })}\n`, 0o600);
    }
    catch {
        // Nothing is lost: an unrecorded child is offered again and judged again.
    }
}
//# sourceMappingURL=codex_children_state.js.map