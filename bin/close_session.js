/**
 * `closeSession` — close ONE session: sub-agent streams first, then the main stream, then (when `seal`) the assertion and the bounded drain.
 *
 * Moved out of `commands/finalize.ts` UNCHANGED (last-turn seal plan, T1 / D7 / OV7). `finalize` and `backfill` call it; the upload worker's seal
 * phase (`replay.ts`) and the drain's seal (`drain.ts`) now call it too. `finalize.ts` imports `replayAllUnderLock` from `replay.ts`, so `replay.ts`
 * importing `finalize.ts` would be a cycle, and the worker's rule (`upload_worker.ts`: "Static imports are the worker's own") keeps it from loading a
 * command module. The spec helpers (`CloseSpec`, `closeSpecOf`, `SpecFacts`) moved with it for the same reason.
 */
import { closeSync, existsSync, openSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { headRef } from "./git.js";
import { deliverSubagents, readSpan, recordCutter, refusesTarget, sendTimeoutMs, wait } from "./hooks/entry.js";
import { UNSCANNED, capOf, findSubagentTranscriptsChecked, isolationOf, pastCursorOf } from "./session_targets.js";
import { onDisk } from "./packed_sessions.js";
import { sessionStatePath, subagentFileKey, subagentsDir } from "./paths.js";
import { deliver, stickyBudget } from "./post.js";
import { MAX_CLOSING_SHAS, MAX_SPOOLED_SHAS, deleteInferredSpool, inferredFullyResolved } from "./spool.js";
import { checkoutKeyHeaderFor } from "./line_keys.js";
import { fileState, loadSessionState, pruneDeliveredEndHold } from "./state.js";
import { uploadIdentity } from "./upload_account.js";
import { readSpoolUnion } from "./spool_union.js";
/** One wall-clock budget for the whole verb: not a hook, so not the hook's few seconds. */
export const SEND_BUDGET_MS = 60_000;
/** Bounded drain of the rewrite/inferred spools after the seal succeeds (TODOS[177] follow-up); never unbounded. */
const FINALIZE_DRAIN_MAX_ITERATIONS = 8;
/**
 * `TODOS[177]` follow-up (VL, 2026-10-08, VG's silent-loss finding B1) — the backoff BETWEEN successive short acks
 * for the SAME inferred group, inside the drain loop only. `INFERRED_SET_ASIDE_AFTER` (K=3) attempts spread across
 * separate HOOK CYCLES (minutes apart) is a real signal of a persistently-refusing server; the same K attempts
 * inside one `finalize` call's drain loop — which otherwise iterates with no delay at all — could burn through all
 * of them in under a second, turning a one-second TRANSIENT server hiccup into a permanent-looking set-aside. Index
 * 0 is the wait before the 2nd attempt on a group, index 1 before the 3rd; total added delay 1s + 3s = 4s, inside
 * VL's ≤6s bound.
 */
const FINALIZE_DRAIN_BACKOFF_MS = [1_000, 3_000];
/** What `closeSession` is told for one resolved target: the repo (or folder) and everything `closeSession` needs about it. */
export function closeSpecOf(target, scan, facts) {
    return specOf(target, scan, facts);
}
/**
 * `base` as a delivery needs it. C43: a copy delivered from the start of a stream whose call checkpoint has been pruned (a repo granted after the others
 * were sent) cannot judge a result by the log, so it observes its own delivered bytes in order (the same observer the hook uses past the cursor). Every
 * route that closes a session asks here: one that skipped it would credit an outside file's text to this repository.
 */
export function observedIsolation(base, scan, facts) {
    return facts?.isolates === true ? { ...base, past: pastCursorOf(base, scan) } : base;
}
function specOf(target, scan, facts) {
    const isolation = observedIsolation(isolationOf(target, facts?.record), scan, facts);
    return {
        projectKey: target.ledgerKey,
        redactionRoots: target.redactionRoots,
        repoSlug: target.slug,
        worktrees: target.worktrees.length > 0 ? target.worktrees : [target.ledgerKey],
        allowNeverCaptured: true,
        ...(target.kind === "folder" ? { sizeCap: scan } : facts?.capRepos === true ? { sizeCap: facts.unscannedSubagents === true ? { ...scan, [UNSCANNED]: Infinity } : scan } : {}),
        isolation,
        target,
    };
}
/** Rounds of `deliverSubagents` a close makes beyond one for each file: a file may need several, and one that is still written to never ends. A bound, not a goal. */
const SUBAGENT_ROUNDS_MORE = 64;
/** A delivery the failure policy KEPT the bytes of — the only kind that blocks the main stream (a `never` advanced past its span). */
function blocksMain(delivery) {
    if (delivery.kind === "stopped")
        return true;
    return delivery.kind === "attempted" && (delivery.disposition === "later" || delivery.disposition === "fatal");
}
/** Something is still owed, and not because of the server: the file couldn't be read, or this client's own notes couldn't be written. */
const wentWrong = (delivery) => {
    if (delivery.kind === "attempted")
        return delivery.stuck;
    return delivery.kind === "nothing-to-send" && (delivery.why === "read-failed" || delivery.why === "unwritable") ? delivery.why : undefined;
};
/**
 * Is there sub-agents' work that `ledger` still owes (`null`: all of it) and that can't be read? `path` is the file, or the folder that can't be listed; `null`
 * where an index names them and gave no answer. A file that is gone is owed no more. `listing`: for a caller that asks the same list something else too.
 */
export function unreadableSubagents(home, env, transcriptPath, ledger, listing = findSubagentTranscriptsChecked(home, env, transcriptPath)) {
    const refused = (look) => {
        try {
            look();
            return false;
        }
        catch (error) {
            return error.code !== "ENOENT";
        }
    };
    const { found, listFailed } = listing;
    const dir = subagentsDir(transcriptPath);
    if (listFailed)
        return { path: dir !== null && existsSync(dir) ? dir : null };
    for (const { path, fileKey, size } of found) {
        if (ledger !== null && fileState(ledger, fileKey).sentOffset === size)
            continue;
        if (refused(() => closeSync(openSync(onDisk(path), "r"))))
            return { path };
    }
    // A folder that can be listed and not entered: its files have a name and nothing else, and the list above leaves them out.
    let names = [];
    try {
        if (dir !== null)
            names = readdirSync(dir);
    }
    catch {
        // No folder: no sub-agents.
    }
    const lost = names.find((name) => subagentFileKey(name) !== null && refused(() => statSync(join(dir, name))));
    return lost === undefined ? null : { path: join(dir, lost) };
}
/** The size of each sub-agent's file now, by its key. */
export function subagentSizes(home, env, transcriptPath) {
    return new Map(findSubagentTranscriptsChecked(home, env, transcriptPath).found.map((file) => [file.fileKey, file.size]));
}
/** The delivery that blocks the main stream, if any. A refused range speaks for itself only, so a rejected credential or a server that is down goes before it. */
function blockerOf(deliveries) {
    const dueIn = (d) => (d.kind === "attempted" && d.refusalHeld === true ? (d.retryAfterMs ?? 0) : -1);
    // Of several refused ranges, the one due first: waiting for a later one would hold it back.
    return deliveries.filter(blocksMain).sort((a, b) => dueIn(a) - dueIn(b))[0];
}
/**
 * Close ONE session: sub-agent streams first, then the main stream, then (when `seal`) the assertion and the bounded drain.
 *
 * Extracted from `finalize` (design review D5 · A) so that `vibecommit backfill` closes an old session exactly the way the
 * verb that asserts a session is over does. A second copy of this order would be a second place for "sub-agents first" to be
 * forgotten, and the seal it ends in cannot be reopened.
 *
 * It PRINTS nothing and reads no flag: `finalize` and `backfill` each turn the outcome into their own words and exit codes.
 */
export async function closeSession(input) {
    const { home, env, url, credential, projectKey, redactionRoots, repoSlug, sessionId, transcriptPath, eof } = input;
    const spoolKey = { repoKey: projectKey, sessionId };
    if (!input.allowNeverCaptured) {
        const state = sessionStatePath(home, spoolKey);
        if (state === null || !existsSync(state))
            return { kind: "never-captured" };
    }
    // ⛔ THE SPOOL UNION (any-folder capture, O7): the commit, rewrite and inferred spools of every work tree of this repo for the
    // session, acknowledged per source. With one work tree this is exactly the three reads it always was.
    const worktrees = input.worktrees ?? [projectKey];
    const isolation = input.isolation ?? { kind: "repo", ownRoots: redactionRoots };
    // ⛔ THE WORKER'S SEALING AND DEBT-DRAIN PATH SENDS THE CHECKOUT VALUE LIKE `deliverTarget` DOES (contract E3): the key, or `none` for a session that sent one before and has none to send now, so
    // the server does not keep a first work tree's key against a later one's writes. Interactive `finalize` and `backfill` carry none.
    const checkoutHeader = () => {
        if (input.byWorker !== true)
            return {};
        const value = checkoutKeyHeaderFor(home, uploadIdentity(home, { url, env }), sessionId, { kind: isolation.kind, slug: repoSlug, worktrees, ...(isolation.multi === true ? { multi: true } : {}) });
        return value === null ? {} : { checkoutKey: value };
    };
    // ⛔ A CLOSE PUTS EVERY WAITING COMMIT ON ITS SEALING REQUEST: the server links none from a later one (`MAX_CLOSING_SHAS`). Past an ordinary request's
    // share they take the header room the rewrites use, so the rewrites wait for the drain loop below, where they do land: they need no turn.
    const readSpools = () => readSpoolUnion(home, sessionId, projectKey, worktrees, input.asOfAt, input.seal ? MAX_CLOSING_SHAS : undefined);
    const union = readSpools();
    const spooled = union.commits;
    const commitsOnly = spooled.count > MAX_SPOOLED_SHAS;
    const rewritten = commitsOnly ? { pairs: [] } : union.rewrites;
    const inferred = commitsOnly ? { pairs: [], groups: [] } : union.inferred; // `TODOS[177]`
    const hookEnv = {
        env,
        home,
        nodeVersion: input.nodeVersion,
        agentId: input.agentId,
        readStdin: async () => "",
    };
    const hookInput = { sessionId, transcriptPath, cwd: input.cwd, eventName: "Stop" };
    const budget = input.sendBudgetMs ?? SEND_BUDGET_MS;
    const beat = input.heartbeat;
    const holding = () => beat === undefined || beat();
    // Sticky (`stickyBudget`): once the budget says stop, nothing else in this close goes, so a stop at a delegated file is never followed by the main
    // stream and its `final` because a later ask answered differently.
    const budgetOf = input.mayContinue === undefined ? undefined : stickyBudget(input.mayContinue);
    const mayContinue = () => budgetOf === undefined || budgetOf();
    if (!holding())
        return { kind: "lock-lost" };
    // ⛔ Sub-agents' work that can't be read holds the WHOLE session, before anything of it goes: a turn that is closed without it can't be put right later, and
    // once the main stream is sent no later `backfill` offers the session. Not for the worker, which has tried the file with each firing: its seal goes ahead, or
    // the last turn would stay open for good.
    const byWorker = input.byWorker === true;
    const atStart = byWorker || !input.seal ? undefined : (input.subagentsAtStart ?? subagentSizes(home, env, transcriptPath));
    const unreadableNow = (listing = findSubagentTranscriptsChecked(home, env, transcriptPath)) => {
        const unreadable = byWorker ? null : unreadableSubagents(home, env, transcriptPath, loadSessionState(home, spoolKey), listing);
        return unreadable === null ? null : { kind: "subagents-held", delivery: { kind: "nothing-to-send", why: "read-failed" }, ...(unreadable.path === null ? {} : { path: unreadable.path }) };
    };
    const unreadable = unreadableNow();
    if (unreadable !== null)
        return unreadable;
    // The files of which nothing more can go in this close, each with its size: what is left is a last line that isn't finished and is too long to go like that,
    // or, for the worker, can't be read. One that has changed since is asked again.
    const done = new Map();
    let ended = false;
    for (let round = 0, rounds = SUBAGENT_ROUNDS_MORE; round < rounds; round += 1) {
        if (!holding())
            return { kind: "lock-lost" };
        if (round > 0 && !mayContinue())
            return { kind: "paused" };
        const sent = await deliverSubagents({
            ctx: hookEnv,
            input: hookInput,
            url,
            credential,
            projectKey,
            redactionRoots,
            repoSlug,
            // A fresh budget each round: one round stops at the hook-sized budget with files left, and that is not a failure here.
            startedAt: Date.now(),
            sendBudget: budget,
            byHook: false,
            ...(input.sizeCap === undefined ? {} : { sizeCap: input.sizeCap }),
            skip: done,
            isolation,
            ...(beat === undefined ? {} : { heartbeat: beat }),
            ...(budgetOf === undefined ? {} : { mayContinue: budgetOf }),
        });
        if (!holding())
            return { kind: "lock-lost" };
        const refusal = sent.deliveries.find(refusesTarget);
        if (refusal !== undefined)
            return { kind: "not-delivered", delivery: refusal };
        // A file that fails now holds the session as an unreadable one does. One whose progress can't be saved holds the worker's close too: the main stream's
        // couldn't be saved either, and where it could again, the turn would be closed without that file.
        const blocked = blockerOf(sent.deliveries) ?? sent.deliveries.find((delivery) => (byWorker ? wentWrong(delivery) === "unwritable" : wentWrong(delivery) !== undefined));
        if (blocked !== undefined)
            return { kind: "subagents-held", delivery: blocked, path: sent.asked[sent.deliveries.indexOf(blocked)].path };
        // No delivery in a round with a fresh budget means no stream had bytes pending.
        if (sent.deliveries.length === 0) {
            ended = true;
            break;
        }
        sent.deliveries.forEach((delivery, i) => {
            if (delivery.kind !== "attempted" || delivery.stuck !== undefined)
                done.set(sent.asked[i].fileKey, sent.asked[i].size);
        });
        if (round === 0)
            rounds += sent.files.length;
    }
    // The main stream's clock starts HERE. Rounds of sub-agent sends can take longer than one budget, and a clock that began before
    // them would hand the main deltas the minimum timeout and end them `later` (PR 5 review).
    const startedAt = Date.now();
    if (!holding())
        return { kind: "lock-lost" };
    if (!mayContinue())
        return { kind: "paused" };
    // ⛔ ONE MORE LOOK, right before the main stream closes the turn: a folder that can't be listed any more reads as "no sub-agents" above, and a file may have
    // come or grown since the run began, past what may be sent of it now. Real sizes, then and now, never the ceilings: a folder's copy, which goes without some
    // sub-agents' work, would never be closed. Where nothing is closed (`seal`), what comes later still finds its turn open. The worker looks only where the rounds
    // ran out: it is asked again.
    if (!byWorker || !ended) {
        const listing = findSubagentTranscriptsChecked(home, env, transcriptPath);
        const lost = unreadableNow(listing);
        if (lost !== null)
            return lost;
        const ledger = loadSessionState(home, spoolKey);
        const left = listing.found.find(({ fileKey, size }) => {
            const { sentOffset } = fileState(ledger, fileKey);
            if (atStart !== undefined && sentOffset < size && size !== atStart.get(fileKey))
                return true;
            // The question `deliverSubagents` asks: a file shorter than what was sent of it was replaced, and is owed again, if any of it may go.
            const to = input.sizeCap === undefined ? size : Math.min(size, capOf(input.sizeCap, fileKey));
            return done.get(fileKey) !== to && (sentOffset < to || (sentOffset > size && to > 0));
        });
        if (left !== undefined)
            return { kind: "subagents-held", delivery: { kind: "nothing-to-send", why: "subagents-left" }, path: left.path };
    }
    const delivery = await deliver({
        home,
        env,
        url,
        credential,
        repoKey: projectKey,
        repoSlug,
        sessionId,
        fileKey: "main",
        transcriptPath,
        ...checkoutHeader(),
        timeoutMs: input.requestTimeoutMs ?? sendTimeoutMs(budget, Date.now() - startedAt),
        // ⛔ NO `deadlineAtMs` HERE (C21 #2, retracting C18 #8's deadline): `finalize` and `backfill` are interactive and "set no deadline
        // and run on" (post.ts). A deadline would stop a main stream that needs longer part-way, never send the final request, and
        // report a session 0.8.0 completed as failed.
        nowMs: Date.now(),
        head: headRef(projectKey),
        commits: spooled,
        // E8: only a REPO target (the same resolver as the hook returns granted targets only); a folder has no commits to describe.
        commitFiles: isolation.kind === "repo",
        rewrites: rewritten.pairs,
        inferredRewrites: inferred.pairs,
        inferredGroups: inferred.groups,
        spoolSources: union.sources,
        // Commit-edge: between the requests of one delivery, read the spool as the request just settled it (`DeliveryContext.reloadCommits`).
        reloadCommits: () => {
            const fresh = readSpools();
            return { commits: fresh.commits, spoolSources: fresh.sources };
        },
        ...(input.seal ? { final: true } : {}),
        byHook: false,
        ...(beat === undefined ? {} : { beforeRequest: beat }),
        ...(budgetOf === undefined ? {} : { mayContinue: budgetOf }),
    }, eof, (from, to) => readSpan(transcriptPath, from, to, redactionRoots, home, env, isolation), recordCutter(transcriptPath));
    if (delivery.kind === "stopped")
        return { kind: "stopped" };
    // C25: `deliver` makes no request once the lock is gone. It answers `nothing-to-send` (which a close that does not seal reads as
    // "already delivered") or, after some deltas went, the last good one. Ask again: a lock that is not ours, with bytes still unsent,
    // is not a delivery. (Everything sent and acknowledged is reported as it happened, whoever holds the session now.)
    if (!holding() && (delivery.kind === "nothing-to-send" || fileState(loadSessionState(home, spoolKey), "main").sentOffset < eof)) {
        return { kind: "lock-lost" };
    }
    // The budget stopped the main stream between deltas: the `final` rides the last delta, which did not go.
    if (delivery.kind === "attempted" && delivery.disposition === "ok" && delivery.more === true && budgetOf !== undefined)
        return { kind: "paused" };
    if (!input.seal) {
        return delivery.kind === "nothing-to-send" || (delivery.kind === "attempted" && delivery.disposition === "ok")
            ? { kind: "delivered", delivery }
            : { kind: "not-delivered", delivery };
    }
    if (delivery.kind !== "attempted" || delivery.disposition !== "ok")
        return { kind: "not-delivered", delivery };
    // The `final` rides the last part, which didn't go: no server left it unanswered.
    if (delivery.stuck !== undefined && delivery.finalAck === null)
        return { kind: "not-delivered", delivery: { kind: "nothing-to-send", why: delivery.stuck } };
    if (delivery.finalAck === "sealed" || delivery.finalAck === "already") {
        // C25: a write, so only while the session is still ours. The close itself DID happen (the server said so), and is reported.
        if (holding())
            clearDeliveredHold(home, spoolKey);
        // ⭐ `TODOS[177]` follow-up (VL, 2026-10-08) — DRAIN what the first delivery's caps left spooled. A session
        // over 16 exact pairs or 64 inferred pairs (one squash of 64 is already the server's own cap; several
        // squashes in one session is what overflows this) would otherwise leave the rest spooled FOREVER: nobody
        // fires another hook for a session finalize just declared over. Bounded, empty-body deltas (the main
        // stream is already at EOF; `final: true` again is idempotent — `already`) carrying only what remains.
        // Stops the moment an ack goes missing: a server that cannot confirm one drain request will not confirm
        // the next either, and hammering it buys nothing.
        let setAsidePairs = delivery.inferredSetAsidePairs;
        // `TODOS[177]` follow-up (VL, 2026-10-08, VG's silent-loss finding B1) — the backoff state, local to THIS
        // drain loop only (never across hook cycles, which already space attempts by minutes on their own). Tracks
        // the identity of the group that was short-acked on the PREVIOUS iteration and how many times in a row.
        let backoffGroupId = null;
        let backoffStreak = 0;
        // ⛔⛔ `TODOS[182]` — SKIP THE DRAIN LOOP ENTIRELY WHILE `lean`. Read fresh: the main `deliver()` call above
        // may have just SET it (a 431 mid-seal, retried in-process per `post.ts`'s own `deliver()` docblock). The
        // drain loop exists only to flush `x-rewrites`/`x-rewrites-inferred` — exactly two of the five headers a
        // lean request drops — so while lean it has structurally nothing to send; running it anyway would make up
        // to `FINALIZE_DRAIN_MAX_ITERATIONS` pointless empty-list requests, with the backoff delays above making
        // each one slower rather than faster to give up on (the ack is an explicit `0`, never `null`, so the
        // existing "absent ack, stop asking" guard below never fires either).
        const lean = fileState(loadSessionState(home, spoolKey), "main").lean;
        for (let i = 0; !lean && i < FINALIZE_DRAIN_MAX_ITERATIONS; i += 1) {
            if (!holding())
                break;
            const more = readSpoolUnion(home, sessionId, projectKey, worktrees, input.asOfAt);
            const moreRewritten = more.rewrites;
            const moreInferred = more.inferred;
            if (moreRewritten.pairs.length === 0 && moreInferred.pairs.length === 0)
                break;
            const groupId = moreInferred.groups.length > 0 ? `${moreInferred.groups[0].successor}:${moreInferred.groups[0].patchId}` : null;
            if (groupId !== null && groupId === backoffGroupId && backoffStreak >= 1 && backoffStreak <= FINALIZE_DRAIN_BACKOFF_MS.length) {
                await wait(FINALIZE_DRAIN_BACKOFF_MS[backoffStreak - 1]);
            }
            const drain = await deliver({
                home: home,
                env: env,
                url,
                credential: credential,
                repoKey: projectKey,
                repoSlug,
                sessionId,
                fileKey: "main",
                transcriptPath,
                ...checkoutHeader(),
                timeoutMs: input.requestTimeoutMs ?? sendTimeoutMs(budget, Date.now() - startedAt),
                nowMs: Date.now(),
                head: headRef(projectKey),
                rewrites: moreRewritten.pairs,
                inferredRewrites: moreInferred.pairs,
                inferredGroups: moreInferred.groups,
                spoolSources: more.sources,
                final: true,
                byHook: false,
                ...(beat === undefined ? {} : { beforeRequest: beat }),
            }, eof, (from, to) => readSpan(transcriptPath, from, to, redactionRoots, home, env, isolation), recordCutter(transcriptPath));
            if (drain.kind !== "attempted" || drain.disposition !== "ok")
                break;
            setAsidePairs += drain.inferredSetAsidePairs;
            if (drain.finalAck !== "sealed" && drain.finalAck !== "already")
                break;
            // ⛔⛔ VL, 2026-10-08, VG's head-of-line finding: an ABSENT inferred ack (an old server — 86b9460 measured: 9
            // requests, every one absent, the second group never sent) for a request that DID carry an inferred group
            // means this server will never confirm ANY group, so stop asking rather than spend the whole bound on it.
            // A SHORT ack is different (`deliver()` already counted the attempt / set it aside above) — fall through and
            // let the next iteration pick up whatever group is next.
            if (moreInferred.pairs.length > 0 && drain.inferredStored === null)
                break;
            // Update the backoff state for the NEXT iteration: a short ack (present, non-null, not the full count) on
            // the SAME group as last time extends the streak; anything else (delivered, a different group, or this
            // group just got set aside) resets it.
            const sent = moreInferred.pairs.length;
            if (groupId !== null && sent > 0 && drain.inferredStored !== null && drain.inferredStored !== sent) {
                backoffStreak = groupId === backoffGroupId ? backoffStreak + 1 : 1;
                backoffGroupId = groupId;
            }
            else {
                backoffGroupId = null;
                backoffStreak = 0;
            }
        }
        // The session is over (that is what `finalize` just confirmed), so no concurrent `appendInferred` can still be
        // running for it — the hook that would call one is the one deciding the session is over. Safe to delete outright
        // rather than leave a fully-resolved file for the 7-day prune to find.
        //
        // ⛔⛔ Fine to delete AFTER `setAsidePairs` is computed above, NEVER before (VL, 2026-10-08, VG's silent-loss
        // finding B1): `setAsidePairs` is read from `deliver()`'s own return values — which were captured before this
        // point — not re-derived from the spool afterward, which is the file this line is about to delete.
        for (const source of holding() && input.byWorker !== true ? [projectKey, ...worktrees.filter((worktree) => worktree !== projectKey)] : []) {
            const sourceKey = { repoKey: source, sessionId };
            if (inferredFullyResolved(home, sourceKey))
                deleteInferredSpool(home, sourceKey);
        }
        return { kind: delivery.finalAck, delivery, setAsidePairs };
    }
    if (delivery.finalAck === "refused")
        return { kind: "refused", delivery };
    return { kind: "unacknowledged", delivery };
}
/** After a successful close, forget end-of-session holds whose bytes have now been delivered. */
function clearDeliveredHold(home, key) {
    pruneDeliveredEndHold(home, key);
}
//# sourceMappingURL=close_session.js.map