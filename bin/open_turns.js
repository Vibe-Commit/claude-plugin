/**
 * COMMITS THAT WAIT FOR A HOOK. `git commit` writes a commit into its session's list, and the next hook sends it. When the computer changes its mode in the
 * same turn, or the terminal was closed right after the commit, no hook comes in this mode any more. So before the switch one is recorded for each session with
 * such a list, up to the end of its file as it is now: the worker then saves the open turn and its commits like after any other hook.
 *
 * On the way back to local mode nothing more is sent to the cloud. Local reads the session from its start anyway, so the lists are copied to it.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { agentForTranscript, dialectFor } from "./agents/registry.js";
import { lastFiring, recordFiring } from "./firing.js";
import { isCaptureAllowed, normalizeSlug } from "./consent.js";
import { onceRepoSlug, resolveRepoSlug } from "./git.js";
import { localEnd } from "./locals_first.js";
import { sessionFileStem, stateDir, targetsDir } from "./paths.js";
import { resolveProjectKeys } from "./project.js";
import { cloneOfTarget } from "./session_targets.js";
import { appendPending, appendSpool, readPending, readSpool, WIRE_RUNGS } from "./spool.js";
import { fileState, loadSessionState } from "./state.js";
const LIST = /^(.+)\.(?:spool|pending)\.jsonl$/;
const namesIn = (folder) => {
    try {
        return readdirSync(folder);
    }
    catch {
        return [];
    }
};
/** Every session with a commit in a list, for each work tree. */
function waiting(home) {
    const found = [];
    const sessions = join(stateDir(home), "sessions");
    for (const digest of namesIn(sessions)) {
        const ids = new Set(namesIn(join(sessions, digest)).flatMap((name) => LIST.exec(name)?.[1] ?? []));
        if (ids.size === 0)
            continue;
        let repoKey;
        try {
            repoKey = readFileSync(join(targetsDir(home), `${digest}.repo`), "utf8").trim();
        }
        catch {
            continue; // nobody can say which work tree it was
        }
        for (const sessionId of ids)
            if (readSpool(home, { repoKey, sessionId }).length + readPending(home, { repoKey, sessionId }).length > 0)
                found.push([sessionId, repoKey]);
    }
    return found;
}
/** Returns for how many sessions one was recorded. Never throws. */
export function fireForWaitingCommits(home, { env, identity, findTranscript }) {
    let fired = 0;
    // One hook takes the lists of all its work trees.
    for (const [sessionId, worktree] of new Map(waiting(home))) {
        try {
            const last = lastFiring(home, sessionId);
            const transcript = last?.transcript ?? findTranscript(sessionId);
            if (transcript === null)
                continue;
            const agent = agentForTranscript(home, env, transcript);
            const keys = resolveProjectKeys(worktree);
            const where = last !== null ? { cwd: last.cwd, ...(last.keys === undefined ? {} : { keys: last.keys }), ...(last.slug === undefined ? {} : { slug: last.slug }) } : { cwd: worktree, ...(keys === null ? {} : { keys: { worktree: keys.worktree, consent: keys.consent } }) };
            const written = recordFiring(home, last?.sid ?? sessionId, {
                at: Date.now(),
                sid: last?.sid ?? sessionId,
                event: dialectFor(agent).eventNames.Stop ?? "Stop",
                eof: statSync(transcript).size,
                transcript,
                ...where,
                agent: last?.agent ?? agent,
                id: identity,
                prior: {},
            });
            if (written)
                fired += 1;
        }
        catch {
            // Its file is gone or can't be read: what was saved of it before stays as it is.
        }
    }
    return fired;
}
/** What waits in the lists of the mode that is on. */
export const waitingCommits = (home) => waiting(home).map(([sessionId, repoKey]) => ({ key: { repoKey, sessionId }, sent: readSpool(home, { repoKey, sessionId }), pending: readPending(home, { repoKey, sessionId }) }));
/** Of the turn that was open when the cloud last got something of this session: it asked for these again. One made since then belongs to a later turn. */
export function askedAgain(home, sessionId, slug) {
    return waitingCommits(home).flatMap(({ key, sent }) => {
        if (key.sessionId !== sessionFileStem(sessionId) || normalizeSlug(cloneOfTarget(home, sessionId, key.repoKey)?.slugOf() ?? resolveRepoSlug(key.repoKey)) !== normalizeSlug(slug))
            return [];
        const { lastSentAt, sentOffset } = fileState(loadSessionState(home, key), "main");
        return sent.flatMap(({ sha, attribution, observedAt, files: paths }) => (WIRE_RUNGS.includes(attribution) && observedAt !== undefined && observedAt <= lastSentAt ? [{ sha, repo: slug, evidence: attribution, byte: sentOffset, turn_to: null, at_ms: observedAt, paths }] : []));
    });
}
/**
 * After the switch to local mode, for the repositories chosen there. ⛔ A commit with a place goes with that and without its time: Local puts one with a time at
 * the end of the request it came with, and the first request holds every turn so far. What Local has is past its own end already.
 */
export function copyToLocal(home, lists) {
    for (const { key, sent, pending } of lists) {
        const keys = resolveProjectKeys(key.repoKey);
        if (keys === null || !isCaptureAllowed(home, keys, onceRepoSlug(keys.worktree)))
            continue;
        const [end, have] = [localEnd(home, key.sessionId) ?? 0, new Set(readSpool(home, key).map(({ sha }) => sha))];
        for (const { observedAt, ...entry } of sent) {
            // Local mode looks for these itself (`outside_commits.ts`), and takes such a line for a decision of its own.
            if (entry.attribution === "commit_in_output")
                continue;
            if (have.has(entry.sha) || (entry.observedPos !== undefined && entry.observedPos <= end))
                continue;
            appendSpool(home, key, entry.observedPos === undefined && observedAt !== undefined ? { ...entry, observedAt } : entry);
        }
        for (const entry of pending)
            appendPending(home, key, entry);
    }
}
//# sourceMappingURL=open_turns.js.map