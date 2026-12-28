/**
 * COPIES OF A SESSION THAT WAS DELETED FROM LOCAL MODE. An agent makes one when somebody goes on from a session in a new one (`/branch`, `--fork-session`, `/fork`).
 * It has an ID of its own and holds the text that was deleted, so nothing of it goes to an account by itself either (Alexander, 2026-12-27).
 *
 * ⛔ Only when the agent itself wrote down which session it copied. Nothing is guessed, from a text that is alike or from times: a copy that names no original goes
 * as any other session does. And only copies of a DELETED session: no other copy is looked for.
 *
 * Nothing is kept about them. Whoever names a copy uploads it (`finalize --session`), and what an account has something of goes on there as before. When the
 * original comes off the list, its copies are sessions like any other.
 */
import { basename, dirname, join } from "node:path";
import { findCodexRollout } from "./agents/codex_cli.js";
import { deletedPath, readErased } from "./erased_list.js";
import { isDeletedFromLocal } from "./locals_first.js";
import { deleteDue, wasLocalOnce } from "./mode.js";
import { recordsIn } from "./pending_bound.js";
import { loadTargetRecord } from "./session_targets.js";
import { fileState, loadSessionState } from "./state.js";
const NAMES = /"forkedFrom"|"requestSessionId"|"forked_from_id"|"parentSession"/;
const fields = (value) => (value !== null && typeof value === "object" ? value : {});
/** The sessions a file says it was copied from, each with the place where its own file would be. */
export function originalsOf(transcript) {
    const found = new Map();
    const beside = (id) => void (typeof id === "string" && found.set(id, join(dirname(transcript), `${id}.jsonl`)));
    for (const { record } of recordsIn(transcript, 0, Infinity, NAMES)) {
        // Claude Code: `/branch` says it on each record it copied. `--fork-session` doesn't, but each answer it copied still has the ID of the session that asked.
        beside(fields(record.forkedFrom).sessionId);
        beside(record.requestSessionId);
        if (record.type === "session_meta") {
            const { forked_from_id: id } = fields(record.payload);
            if (typeof id === "string")
                found.set(id, null);
        }
        // Pi names the file: `<time>_<id>.jsonl`.
        if (record.type === "session" && typeof record.parentSession === "string")
            found.set(basename(record.parentSession, ".jsonl").replace(/^.*_/, ""), record.parentSession);
    }
    return found;
}
/** Is this a copy of a deleted session, or a copy of such a copy, as far as the names lead? Not when an account has something of it: then it goes on there. */
export function isCopyOfDeleted(home, env, sessionId, transcript) {
    if (!wasLocalOnce(home))
        return false;
    const list = readErased(home, deletedPath(home));
    if (list !== "unreadable" && list.size === 0 && deleteDue(home) === null)
        return false;
    if ((loadTargetRecord(home, sessionId)?.targets ?? []).some(({ ledgerKey: repoKey }) => fileState(loadSessionState(home, { repoKey, sessionId }), "main").sentOffset > 0))
        return false;
    const asked = new Set([sessionId]);
    const files = [transcript];
    for (let file = files.pop(); file !== undefined; file = files.pop()) {
        let originals;
        try {
            originals = originalsOf(file);
        }
        catch {
            // It is gone, so the names lead no further.
            continue;
        }
        for (const [id, place] of originals) {
            if (asked.has(id))
                continue;
            asked.add(id);
            if (isDeletedFromLocal(home, id))
                return true;
            const next = place ?? findCodexRollout(home, env, id);
            if (next !== null)
                files.push(next);
        }
    }
    return false;
}
/** Was this session deleted from local mode, or is it a copy of one that was? Null: neither. */
export const deletedAs = (home, env, sessionId, transcript) => isDeletedFromLocal(home, sessionId) ? "itself" : isCopyOfDeleted(home, env, sessionId, transcript) ? "copy" : null;
//# sourceMappingURL=deleted_copies.js.map