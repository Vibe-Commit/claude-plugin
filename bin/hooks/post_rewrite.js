/**
 * `vibecommit post-rewrite` — the verb git's own `post-rewrite` hook invokes.
 *
 * ## ⛔ WHY IT EXISTS: `post-commit` OBSERVES A SHA THE REWRITE THEN DESTROYS
 *
 * **`M5`: `--amend` and `rebase` both fire `post-commit`, and destroy the sha
 * they fired for.** `--amend` fires `post-commit` for the pre-amend sha AND for
 * the amended one; a `rebase -i` squash fires it for the new sha. **The
 * pre-rewrite sha is unreachable from every branch and gone after
 * `gc --prune=now`** — so nothing downstream can discover, later, that the two
 * commits are the same work. The pairing has to be recorded while git still
 * knows it, and `post-rewrite` is the only hook that is told.
 *
 * **`M6`: the pairs arrive on STDIN.** `argv[1]` is `amend` or `rebase`; stdin
 * carries `<ancestor> <successor>` per line. That is `commit_sha_successors`'
 * shape verbatim, so there is no new table and no migration.
 *
 * ## ⛔ TWO GUARDS, AND THEY ARE NOT REDUNDANCY
 *
 * `M6` measured the squash hazard across sizes and **it is SIZE-DEPENDENT**:
 *
 * | Squash | Fires | Hazard |
 * |---|---|---|
 * | 3 → 1 | `amend A→F` · `rebase A→F; B→F` | ⛔ **duplicate pair** (`A→F` twice) |
 * | 4 → 1 | `amend A→I` · `amend I→F` · `rebase A→F; B→F; C→F` | ⛔ **two rows name `I`**, a sha that never existed on any branch and is gc-able |
 *
 * ⚠ **NEITHER IS THE GENERAL CASE.** The suppression below kills the dead
 * intermediates; `appendRewrites`' dedup kills the duplicate. **One squash size
 * cannot exercise both**, and a review that saw only one concluded a guard was
 * pointless.
 *
 * ## ⛔ THIS RUNS INSIDE THE USER'S `git rebase`
 *
 * The same three rules `post_commit.ts` states, for the same reasons: **never
 * throws, always exits 0; never writes to stdout or stderr; no network.** And,
 * as there, **NO SPAWN BUDGET IS ARMED** — `spawn_budget.ts` is opt-in and only
 * `runHook` arms it, so the probes here take their own ceilings. This is git's
 * process, not the 5s Claude Code hook path.
 *
 * ## ⭐ THE OBSERVATION STEP (contribution links, D18)
 *
 * Right after the consent gate, and before any session is looked for, the pairs git reported are written to the account's commit outbox (`commit_observation.ts`,
 * `observeRewrite`), so a rewrite arrives at the server whether or not a session is live. It is an independent step in its own try: the spool write below never
 * knows it ran, and it makes no network call. The rules it runs under are `post_commit.ts`'s header.
 */
import { EXIT } from "../exit.js";
import { committingSession, creditsNobody } from "../agents/registry.js";
import { isCaptureAllowed } from "../consent.js";
import { onceRepoSlug, rebaseInProgress } from "../git.js";
import { observeRewrite } from "../commit_observation.js";
import { wakeUploader } from "../uploader_wake.js";
import { observedShas } from "../commit_outbox.js";
import { identityOfEnv } from "../line_keys.js";
import { readAncestry } from "../process_ancestry.js";
import { resolveProjectKeys } from "../project.js";
import { activeSessionFor, appendRewrites, collapseObservedIntermediates, isFullSha, readPending, readSpool, recordRebaseAmends, takeRebaseAmends, } from "../spool.js";
/**
 * Record the rewrite that just happened, or do nothing.
 *
 * Exits 0 unconditionally — git ignores a `post-rewrite` exit code, but an
 * uncaught exception would still print a stack into the terminal where someone
 * is rebasing.
 */
export function runPostRewrite(ctx) {
    try {
        observeRewrites(ctx);
    }
    catch {
        // The contract is silence. There is no channel to report on and no caller
        // who could act: git has already rewritten the commits.
    }
    return EXIT.ok;
}
/** How many pairs were newly spooled. Zero is an ordinary answer. */
export function observeRewrites(ctx) {
    const pairs = parsePairs(ctx.stdin);
    if (pairs.length === 0)
        return 0;
    // ⛔ BOTH KEYS, AS IN `post_commit.ts` (`D184 §1`): the consent gate keys on the
    // git COMMON DIR, and every `git -C` and the session bucket stay on the
    // worktree TOPLEVEL. The variable name does not tell you which is which.
    const keys = resolveProjectKeys(ctx.cwd);
    if (keys === null)
        return 0;
    const toplevel = keys.worktree;
    // One slug resolution for both gates below: they are the same question asked on two branches.
    const slugOf = onceRepoSlug(toplevel);
    // ⛔ GUARD 1 — SUPPRESS `amend` WHILE A REBASE IS IN PROGRESS.
    //
    // A `rebase -i` squash fires this hook as `amend` for each intermediate commit
    // it builds along the way, and those intermediates are **discarded**: a 4 → 1
    // squash produces two rows naming a sha that never existed on any branch and is
    // gc-able. The final `rebase` fire carries the pairs that are actually true.
    //
    // ⛔ **MEASURED, and the predicate is exactly this**: `.git/rebase-merge`
    // EXISTS during ALL fires of a `rebase -i`, including both `amend` ones, and
    // does NOT exist for a plain `git commit --amend`. `.git/rebase-apply` never
    // appears for `-i` at all, so it is not consulted.
    //
    // ⚠ It must not swallow an ordinary `--amend`, which is the other cell.
    //
    // ⭐ `TODOS[169]` — BUT NOT FORGOTTEN. The suppressed pairs are git's own mapping, and the final
    // `rebase` fire needs them: a squash intermediate `I` that `post-commit` observed has a capture
    // row and, without `I→F`, no successor row, so `blame_commit` calls it untouched. They are
    // remembered in a per-repo scratch (consent first: a declined repo writes nothing, scratch
    // included) and collapsed at the final fire below.
    if (ctx.kind === "amend" && rebaseInProgress(toplevel)) {
        if (isCaptureAllowed(ctx.home, keys, slugOf))
            recordRebaseAmends(ctx.home, toplevel, pairs);
        return 0;
    }
    if (!isCaptureAllowed(ctx.home, keys, slugOf))
        return 0;
    // The scratch is CONSUMED by the first `rebase` fire that sees it, whatever happens next, so a
    // leftover can never wait around for an unrelated rebase.
    const amends = ctx.kind === "rebase" ? takeRebaseAmends(ctx.home, toplevel) : [];
    // ⭐ THE SAME INDEPENDENT STEP `post-commit` has (D18): the pairs git reported go to the outbox whether or not a session is live, so a rewrite arrives without one. It runs right after the
    // consent gate and BEFORE the session ladder below, in its own try, so nothing the ladder does can skip it, and nothing below knows it ran. It makes no network call and reads no outbox
    // record: ⛔ the squash intermediates `post-commit` observed are collapsed onto the final commit with the bounded record of the shas this account observed (`observedShas`, 14 days), which
    // does not depend on whether an intermediate has been delivered since or whether any session is live (`TODOS[169]`'s rule).
    try {
        const identity = identityOfEnv(ctx.home, ctx.env);
        const observed = identity === null ? new Set() : observedShas(ctx.home, identity, Date.now());
        const all = [...pairs, ...collapseObservedIntermediates(amends, pairs, observed)];
        const written = (ctx.observation ?? observeRewrite)({ home: ctx.home, env: ctx.env, toplevel, consent: keys.consent, slug: slugOf }, all);
        if (typeof written === "number" ? written > 0 : written !== null && written !== undefined)
            wakeUploader(ctx.selfPath, ctx.home, ctx.env);
    }
    catch {
        // silence is the contract
    }
    // ⚠ THE SESSION BUCKET, AND THE RUNG IS DELIBERATELY NOT CONSULTED. A pair
    // asserts a relation between two SHAs — `A was rewritten to B` — and claims
    // nothing about who did it, so there is no attribution to be wrong about and
    // nothing for it to put on `x-commit-attributions`. The ladder is used here for
    // the one thing it still decides on this path: which session's spool the pair
    // belongs in, so that the next hook for that session delivers it.
    //
    // WHO IS REWRITING is `committingSession`'s, the same single owner `post-commit` asks (multi-session attribution): a nested agent's rewrite names the NEAREST agent's session, not the
    // outer one (T0 X2). Only the SESSION is used. The agent is not: this path never vetoes, because a pair claims nothing about authorship. A walk that cannot say leaves no id, and
    // the ladder files the pair by liveness as it always did for a commit with no id. What `post-commit` files under nobody (`creditsNobody`), this doesn't file either:
    // the pair itself went to the outbox above.
    const committing = committingSession(ctx.env, ctx.ancestry ?? readAncestry);
    if (committing.kind === "agent" && creditsNobody(ctx.home, ctx.env, committing))
        return 0;
    const active = activeSessionFor(ctx.home, toplevel, committing.kind === "agent" ? committing.sessionId : null);
    if (active === null)
        return 0;
    const key = { repoKey: toplevel, sessionId: active.sessionId };
    if (amends.length === 0)
        return appendRewrites(ctx.home, key, pairs);
    // The shas `post-commit` observed for this session — in the spool, or still pending on a first turn.
    const spooled = new Set([...readSpool(ctx.home, key), ...readPending(ctx.home, key)].map((e) => e.sha));
    return appendRewrites(ctx.home, key, [...pairs, ...collapseObservedIntermediates(amends, pairs, spooled)]);
}
/**
 * `<ancestor> <successor>` per line, whitespace-separated.
 *
 * ⚠ **git may append a third field** — the `rebase` form carries extra info for
 * some invocations — so the line is split and the first two fields are taken
 * rather than requiring exactly two. A malformed line is SKIPPED, never fatal:
 * this is a stream from another program, and losing one pair beats losing the
 * batch.
 *
 * ⚠ A self-pair is dropped here as well as in the spool's parser. `parseRewritePairs`
 * drops it server-side too, and a pair that survives to occupy one of the 16 wire
 * slots while meaning nothing is a slot a real pair needed.
 */
function parsePairs(stdin) {
    const out = [];
    for (const line of stdin.split("\n")) {
        const fields = line.trim().split(/\s+/);
        if (fields.length < 2)
            continue;
        const [ancestor, successor] = fields;
        if (!isFullSha(ancestor) || !isFullSha(successor))
            continue;
        if (ancestor === successor)
            continue;
        out.push({ ancestor, successor });
    }
    return out;
}
//# sourceMappingURL=post_rewrite.js.map