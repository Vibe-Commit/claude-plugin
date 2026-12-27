/**
 * Codex sub-agents, folded under their parent session (Alexander, 2026-12-04: "Full fold, live + backfill").
 *
 * A Codex sub-agent is a thread of its own: its own rollout under `sessions/YYYY/MM/DD/`, its own index row, and no hook firing of
 * its own. Its first line (`session_meta`) says `thread_source: "subagent"` and names `parent_thread_id`. Claude Code's sub-agents
 * travel as `agent-<id>` streams under the parent's session id, and the server folds them into the parent turn that started them;
 * a Codex child now travels the same way, as `agent-<childId>` under its parent's id, and the server's Codex join (mcp #254) folds
 * it into the parent turn whose own records name `<childId>`.
 *
 * Two readers, one rule:
 *   - `findCodexChildren`, from the ROOT: every hook firing, drain pass and backfill close discovers the root's children here,
 *     through `findSubagentTranscriptsChecked` (THE ONE COPY of delegated-stream discovery), so they are sent before the main delta
 *     that seals the turn that started them.
 *   - `classifyCodexRollout`, from a ROLLOUT: backfill asks what an offered Codex session is (a root, a child, or neither) before
 *     uploading anything under its own id.
 *
 * What is read (P11, 2026-12-04): Codex's index, the four approved columns (`readCodexIndex`, `D11 · A`), and each candidate's FIRST
 * LINE under the bound (`readCodexLineOne`, D60 §D6 exception 2 in `paths.ts`). A child folds only when:
 *   - its parent id is a lowercase thread id, and never its own;
 *   - the parent is a thread the same `CODEX_HOME`'s index lists, and is a root (not itself a child: nested sub-agents are out of the
 *     first cut);
 *   - the child itself is a thread the index lists, inside the sessions root (so a rollout planted on disk, which Codex never
 *     indexed, never folds).
 *
 * ⚠ Residuals, stated: a nested child (depth ≥ 2) never folds; a `/review` parent already holds partial copies of its child's items,
 * so a folded turn carries both; a child that keeps writing after its parent's turn sealed leaves those later records unattributed.
 */
import { lstatSync } from "node:fs";
import { couldntUnpack, onDisk, startOfPacked } from "../packed_sessions.js";
import { codexLineOneIn, codexTranscriptRoot, isCodexFoldId, isInside, isTranscriptFile, readCodexLineOne } from "../paths.js";
import { codexThreadIdOf, readCodexIndex } from "./codex_cli.js";
/**
 * First lines already read in this process, keyed by path and the file's size and mtime, so a changed file is read again. A hook
 * firing asks for the same root's children up to three times (firing record, delivery, evidence), and a drain pass asks once per
 * session; a first line does not change once written, and an unfinished one (`no-line`) is not kept.
 */
const lineOnes = new Map();
const LINE_ONE_MEMO_MAX = 4_096;
function lineOneOf(path) {
    let key;
    let packed = false;
    try {
        const stat = lstatSync(path);
        if (!stat.isFile())
            return { kind: "unreadable", why: "io" };
        key = `${path}\0${stat.size}\0${stat.mtimeMs}`;
    }
    catch {
        packed = true;
        key = `${path}\0packed`;
    }
    const known = lineOnes.get(key);
    if (known !== undefined)
        return known;
    // Packed, after the yes: a repository can have hundreds of these, so each is asked for its first line and not unpacked for it.
    const start = packed ? startOfPacked(path) : null;
    const read = start !== null && start.includes(0x0a) ? codexLineOneIn(start) : readCodexLineOne(onDisk(path));
    if (read.kind !== "unreadable") {
        if (lineOnes.size >= LINE_ONE_MEMO_MAX)
            lineOnes.clear();
        lineOnes.set(key, read);
    }
    return read;
}
/** A thread id from a rollout's file name, only in the lowercase form the server's join matches. */
function foldIdOf(rollout) {
    const id = codexThreadIdOf(rollout);
    return id !== null && isCodexFoldId(id) ? id : null;
}
/** The index's rows by thread id (from the rollout's file name). `null`: the index could not be read. */
export function codexThreadRows(home, env) {
    const read = readCodexIndex(home, env);
    if (read.kind === "unreadable")
        return null;
    const byId = new Map();
    if (read.kind === "rows") {
        for (const row of read.rows) {
            const id = codexThreadIdOf(row.rollout);
            if (id !== null && !byId.has(id))
                byId.set(id, row);
        }
    }
    return byId;
}
/**
 * What an offered Codex rollout is, for backfill. `index` is `codexThreadRows` read once for the run (`null`: unreadable, so no
 * parent can be matched). The caller has confined `path` and run the consent check and its admission rules.
 */
export function classifyCodexRollout(path, index) {
    const own = lineOneOf(path);
    if (own.kind === "unreadable")
        return { kind: "skip", why: "header" };
    if (own.kind === "root")
        return { kind: "root" };
    if (own.kind === "orphan")
        return { kind: "skip", why: "no-parent" };
    const childId = foldIdOf(path);
    if (childId === null)
        return { kind: "skip", why: "parent-unmatched" };
    if (own.parentId === childId)
        return { kind: "skip", why: "no-parent" };
    const parent = index?.get(own.parentId);
    if (parent === undefined)
        return { kind: "skip", why: "parent-unmatched" };
    if (lineOneOf(parent.rollout).kind !== "root")
        return { kind: "skip", why: "parent-unmatched" };
    return { kind: "child", parentId: own.parentId, childId };
}
/**
 * The children of the Codex session whose rollout is `rootPath`, oldest first. `listFailed`: the index could not be read (busy or any
 * error: this discovery is skipped, never retried in a loop), so the children are UNKNOWN (never "none", C17 #2).
 *
 * Candidates are the index's rows created no earlier than the root (a child is started by its parent), recorded in the root's own
 * `cwd` (a child inherits it: 5 of 5 measured), inside the sessions root. Each is confined before anything is done with it.
 *
 * `mode`:
 *   - `"children"`: each candidate's first line must name this root, and the root's own must say it is a root. ⛔ Only for a caller
 *     whose session's targets are resolved and consented (delivery, the drain, backfill after the yes): P11's bound on the read.
 *   - `"candidates"`: no first line is read, of the root or of anyone. The hook's firing record takes these sizes as the ceiling the
 *     worker may later send of whichever turn out to be children, before any consent is decided.
 */
export function findCodexChildren(home, env, rootPath, mode = "children") {
    const rootId = foldIdOf(rootPath);
    if (rootId === null)
        return { found: [], listFailed: false };
    const read = readCodexIndex(home, env);
    if (read.kind === "unreadable")
        return { found: [], listFailed: true };
    if (read.kind === "absent")
        return { found: [], listFailed: false };
    const rootRow = read.rows.find((row) => codexThreadIdOf(row.rollout) === rootId);
    if (rootRow === undefined)
        return { found: [], listFailed: false };
    if (mode === "children" && lineOneOf(rootPath).kind !== "root")
        return { found: [], listFailed: false };
    const sessions = codexTranscriptRoot(home, env);
    const found = [];
    for (const row of read.rows) {
        const childId = foldIdOf(row.rollout);
        if (childId === null || childId === rootId || row.cwd !== rootRow.cwd)
            continue;
        if (rootRow.createdSec !== null && row.createdSec !== null && row.createdSec < rootRow.createdSec)
            continue;
        if (!isTranscriptFile(sessions, row.rollout) || !isInside(sessions, row.rollout))
            continue;
        if (mode === "children") {
            const line = lineOneOf(row.rollout);
            if (line.kind !== "child" || line.parentId !== rootId)
                continue;
        }
        // ⛔ Unknown, not gone: its parent's session must not be closed without it. One that is damaged is gone.
        if (mode === "children" && couldntUnpack(row.rollout))
            return { found: [], listFailed: true };
        try {
            const stat = lstatSync(mode === "children" ? onDisk(row.rollout) : row.rollout);
            if (!stat.isFile() || stat.size === 0)
                continue;
            found.push({ path: row.rollout, fileKey: `agent-${childId}`, size: stat.size, mtimeMs: stat.mtimeMs, createdSec: row.createdSec });
        }
        catch {
            // Gone since the index named it: nothing to send.
        }
    }
    found.sort((a, b) => a.mtimeMs - b.mtimeMs || (a.path < b.path ? -1 : 1));
    return { found, listFailed: false };
}
//# sourceMappingURL=codex_children.js.map