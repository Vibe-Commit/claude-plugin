/**
 * LINKS FOUND BY COMPARING LINES, after a move. They aren't uploaded: the cloud works them out itself from a session's edits and from what it is told of a commit.
 * A commit hook tells it when the commit is made (`commit_observation.ts`), and in local mode it told the package. So the commits of the last 30 days, the
 * cloud's own limit for this, are queued once more as the hook would, and the upload worker sends them.
 */
import { dirname } from "node:path";
import { observeCommit } from "./commit_observation.js";
import { OUTBOX_MAX_RECORDS, observedShas, outboxWaiting } from "./commit_outbox.js";
import { isCaptureAllowed, normalizeSlug } from "./consent.js";
import { resolveRepoSlug } from "./git.js";
import { localClones } from "./hook_clones.js";
import { changedFiles } from "./hooks/post_commit.js";
import { refreshAccountGrants } from "./hooks/session_grants.js";
import { lineKeyFor } from "./line_keys.js";
import { readPerClone } from "./machine_state.js";
import { resolveProjectKeys } from "./project.js";
import { readMoves } from "./repository_facts.js";
const LINES_COUNT_MS = 30 * 86_400_000;
/** Room left for the commits that are made meanwhile. */
const MOST_WAITING = OUTBOX_MAX_RECORDS / 2;
/** Queue the commits this computer made in the repository, newest first. One made by a rebase isn't told by the hook either. */
export async function queueCommits(r) {
    const { home, env, identity, slug, nowMs } = r;
    // Without the repository's key the cloud can compare nothing.
    if (lineKeyFor(home, identity, slug) === null)
        await refreshAccountGrants({ home, env, credential: r.credential, repo: slug });
    if (lineKeyFor(home, identity, slug) === null)
        return;
    const known = observedShas(home, identity, nowMs);
    for (const { worktree, consent } of clonesOf(home, slug)) {
        const made = (readMoves(consent) ?? []).filter(({ kind, at_s }) => kind !== "other" && kind !== "rebase" && nowMs - at_s * 1000 <= LINES_COUNT_MS).sort((a, b) => b.at_s - a.at_s);
        for (const { sha } of made) {
            if (known.has(sha))
                continue;
            known.add(sha);
            while (outboxWaiting(home, identity) >= MOST_WAITING)
                if (!(await r.makeRoom()))
                    return;
            observeCommit({ home, env, toplevel: worktree, consent, slug: () => slug, nowMs, earlier: sha });
        }
    }
}
/** The files of each commit that nobody named them for, as git in a clone here knows them. The account finds a session by them. */
export function withPaths(home, slug, repo, exported) {
    const isUnknown = (commit) => commit.repo === repo && commit.paths === null;
    if (!exported.commits.some(isUnknown))
        return exported;
    const clones = clonesOf(home, slug);
    const pathsOf = (sha) => clones.map(({ worktree }) => changedFiles(worktree, undefined, sha)).find((paths) => paths.length > 0) ?? null;
    return { ...exported, commits: exported.commits.map((commit) => (isUnknown(commit) ? { ...commit, paths: pathsOf(commit.sha) } : commit)) };
}
function clonesOf(home, slug) {
    const clones = new Map();
    for (const dir of new Set([...localClones(home), ...readPerClone(home).map(({ commonDir }) => commonDir)])) {
        const keys = resolveProjectKeys(dir) ?? resolveProjectKeys(dirname(dir));
        if (keys === null || clones.has(keys.consent) || normalizeSlug(resolveRepoSlug(keys.worktree)) !== normalizeSlug(slug))
            continue;
        if (isCaptureAllowed(home, keys, () => slug))
            clones.set(keys.consent, keys);
    }
    return [...clones.values()];
}
//# sourceMappingURL=history_lines.js.map