/**
 * THE UPLOAD WORKER — U5a of the detached uploader (plan §3.3, §3.9, §3.12).
 *
 * `vibecommit __upload-worker`: a hidden verb (not in `VERBS`, not in help), spawned detached by the hook when it has recorded a firing and
 * no worker is alive (U6 spawns it; until then nothing does). ONE worker per machine and identity (`identity.ts`) holds
 * `uploader.<id>.lock`, walks every session that has a firing log, and replays each session's oldest unconsumed firing ALONE through
 * `replayStep`. The hook never waits for the network again; this process does, with a fixed request timeout and no deadline.
 *
 * ## What bounds it
 *  - **One request at a time**, and after each step that made requests a sleep of `max(250 ms, the step's elapsed time)` capped at 30 s
 *    (D9), so about half the wall clock is server work. A step is one delta per target, so it is a handful of requests at most.
 *  - **Backoff per session** on `later`: 5 s, doubling to 5 min, with jitter. Sessions back off independently; one failing session does not
 *    slow the rest.
 *  - **No idle linger.** It exits when nothing is owed (release the lock, look at the queue again, and take the lock back only if
 *    something arrived in between), after 30 min with no progress and after 60 min in all, so an upgrade takes effect and a stuck worker
 *    cannot live on. The next hook respawns it.
 *  - **It never waits for a session's writer lock** (a busy session is revisited) and sleeps at least 25 ms after every step that held one,
 *    longer than a waiting `finalize` polls, so a waiter can win.
 *  - **A newer firing version** stops it after the step in hand: a newer build owns those lines.
 *  - **A revoked or missing credential** stops it (`fatal`); the cursor stays, so nothing is lost and the next hook retries.
 *
 * ## The commit outbox (contribution links, section D/E)
 * Besides sessions, the worker serves the account's OUTBOX of commit observations (`commit_upload.ts`), one request per pass, with its own backoff. A machine
 * whose only work is commits has no firing log at all, so "is anything owed" asks the outbox too, in the same two places it asks the firings: the idle test, and the look
 * after the lock is released. That second look is the idle-exit race: the hook writes its record first and reads the lock second, the worker releases first and looks
 * second, so at least one of them sees the other.
 *
 * ## What it reports: `uploader.<id>.status`
 * Counts, classes and times only: never a body, a path or a credential. Written atomically after every step. `status` reads it (U7), and
 * the hook reads it for notices (U6). "Behind" is NEVER taken from the worker's own claim; `status` recomputes it from the firing logs.
 *
 * ## ⛔ Static imports are the worker's own. `index.ts` loads this file with a dynamic `import()` that fails closed to exit 0.
 */
import { existsSync } from "node:fs";
import { writeFileAtomic } from "../atomic_write.js";
import { outboxStamp, purgeCloudQueue, purgeExpired, purgeObservedExpired } from "../commit_outbox.js";
import { isErased } from "../erased_list.js";
import { loadCredential } from "../credential.js";
import { isOffThere, refreshAccountGrants } from "../hooks/session_grants.js";
import { HELD_ASK_MS, heldListIsDue, heldNames, isHeld } from "../holds.js";
import { normalizeSlug, readAccountState } from "../consent.js";
import { pruneWanted, wantedNow } from "../line_keys.js";
import { clearLeftUnpacked } from "../packed_sessions.js";
import { commitUploadStep, sendableEntries } from "../commit_upload.js";
import { drainIdleStep } from "../drain.js";
import { firingLogSize, firingSessions, firingStamp, readCursor, readFirings } from "../firing.js";
import { unboundedPaceMs } from "../hooks/entry.js";
import { claimUploader, UPLOADER_BEAT_MS } from "../hooks/fire_lock.js";
import { uploadIdentity } from "../upload_account.js";
import { rootDir, uploaderStatusPath } from "../paths.js";
import { BACKOFF_FIRST_MS, BACKOFF_MAX_MS, backoffMs } from "../policy.js";
import { isStoppedForDelete, looksAtLocal, modeAt, modeChanged, readMode } from "../mode.js";
import { ingestUrl } from "../post.js";
import { scaledMs, setTimerScaleFromEnv } from "../timer_scale.js";
import { moveOwedOutbox } from "../to_local.js";
import { replayStep, REQUEST_TIMEOUT_MS } from "../replay.js";
export { BACKOFF_FIRST_MS, BACKOFF_MAX_MS, backoffMs };
/** Pacing (D9): sleep after a step that made requests. The constants and `unboundedPaceMs` live in `hooks/entry.ts`, beside the loops that must honour them. */
/** Yield after a step that held a session lock: longer than `WRITER_POLL_MS` (20 ms) so a waiter can win. */
export const YIELD_MS = 25;
/** Lifetime bounds (plan §3.9). */
export const NO_PROGRESS_MS = 30 * 60_000;
export const TOTAL_MS = 60 * 60_000;
/** How long a pass with nothing to do but wait (busy sessions, backoff) sleeps before looking again. */
export const IDLE_POLL_MS = 1_000;
/** How long a look at the outbox may be reused while its folder has not changed. */
const OUTBOX_RECHECK_MS = 60_000;
/** The last outcomes kept in the status file. */
const OUTCOMES_KEPT = 20;
/** How often the worker looks at the wanted-key list. */
const KEY_TRY_MS = 5 * 60 * 1000;
/** The most one question for the account's list takes. Nothing is uploaded meanwhile, for no repository, so less than an upload may. */
const LIST_TIMEOUT_MS = 15_000;
const realSleep = (ms) => new Promise((resolve) => {
    setTimeout(resolve, ms);
});
/** `Retry-After` wins when it is longer than our own backoff, and nothing waits past the backoff ceiling. Pure. */
export function waitAfterLaterMs(failures, retryAfterMs, random) {
    return Math.min(BACKOFF_MAX_MS, Math.max(backoffMs(failures, random), retryAfterMs ?? 0));
}
/**
 * `waitAfterLaterMs` for a worker whose own waits may be scaled for tests (`timer_scale.ts`): OUR backoff is scaled, a SERVER-SENT `Retry-After` never is. At
 * factor 1 this is exactly `waitAfterLaterMs`. Pure given `random` and the (process-wide) factor.
 */
export function scaledWaitAfterLaterMs(failures, retryAfterMs, random) {
    return Math.min(BACKOFF_MAX_MS, Math.max(scaledMs(backoffMs(failures, random)), retryAfterMs ?? 0));
}
/** The sleep after a step that made requests: `max(250 ms, elapsed)`, capped. Pure. */
export function paceMs(elapsedMs) {
    return unboundedPaceMs(elapsedMs);
}
/** Did this step put requests on the wire? (`done:nothing-granted` and friends resolved targets and sent nothing.) */
function madeRequests(step) {
    switch (step.kind) {
        case "more":
        case "threw":
            return true;
        case "later":
            return step.held === undefined || step.requested === true;
        case "fatal":
            return step.why === "rejected";
        case "done":
            // U6b (F2b): a HELD step that put a request on the wire (a 403 capture_not_approved) is paced like any other; `requested` says so, for a write-off too.
            return step.class === "delivered" || ((step.class === "held" || step.class === "written-off") && step.requested === true);
        default:
            return false;
    }
}
/** Does `stem` still owe a firing of this identity? A read, no lock. */
function owes(cfg, stem) {
    return readFirings(cfg.home, stem, readCursor(cfg.home, stem).offset).firings.some((r) => r.firing.id === cfg.identity && !isErased(cfg.home, r.firing.sid));
}
export async function runUploadWorker(opts) {
    const now = opts.now ?? Date.now;
    const sleep = opts.sleep ?? realSleep;
    const random = opts.random ?? Math.random;
    const noProgressMs = opts.noProgressMs ?? NO_PROGRESS_MS;
    const totalMs = opts.totalMs ?? TOTAL_MS;
    const url = ingestUrl(opts.env);
    if (url === null)
        return "no-url";
    const identity = uploadIdentity(opts.home, { url, env: opts.env });
    const cfg = {
        home: opts.home,
        env: opts.env,
        nodeVersion: opts.nodeVersion,
        identity,
        url,
        requestTimeoutMs: opts.requestTimeoutMs ?? REQUEST_TIMEOUT_MS,
        ...(opts.selfPath === undefined ? {} : { selfPath: opts.selfPath }),
    };
    const startedAt = now();
    moveOwedOutbox(opts.home);
    // Local expiry for EVERY identity runs when a worker starts: an account nobody signs in to again does not keep its records past 14 days.
    purgeExpired(opts.home, startedAt);
    purgeObservedExpired(opts.home, startedAt);
    if (modeAt(opts.home) === "local" && !looksAtLocal(opts.home))
        purgeCloudQueue(opts.home, startedAt);
    clearLeftUnpacked(opts.home);
    let lastProgressAt = startedAt;
    const counts = {};
    const outcomes = [];
    // Set when the server rejects a credential; cleared by the next delivery. Read by the hook's `credential_revoked` notice.
    let rejected;
    const failures = new Map();
    const notBefore = new Map();
    // The idle drain (U5c): bytes sent this worker life, and one backoff for the drain as a whole (a failing session rotates to the back).
    const drain = { bytes: 0 };
    let drainFailures = 0;
    let drainNotBefore = 0;
    // 0.18.1: the firing logs are walked again only when something may have changed (see `firingStamp`). A walk costs a read per log, and a drain
    // pass over N records made N/40 of them in a row. `lastStamp` is the stamp taken BEFORE the last walk (a firing appended during it differs next
    // time); `lastWalkWaiting` says that walk left a stem waiting (busy, backing off), which a clock, not a file, will free; `scannedLast` says the
    // last pass ended in a drain `scanned` step, the only step after which the walk may be skipped.
    let lastStamp = null;
    let lastWalkWaiting = true;
    let scannedLast = false;
    // The stamp taken before an owes walk that found nothing owed; the same stamp again means no firing was appended and no cursor moved since.
    let owesCleanStamp = null;
    let lastKeyTryAt = 0;
    // What only waits for the account to have its repository (`holds.ts`): the names, and how long each session's log was when it was last tried. To look at one again
    // starts git, and there can be hundreds: so not before its log grows, a name stops holding, or `HELD_ASK_MS` is over, because a folder's remote can change.
    let heldBefore = [];
    const heldAt = new Map();
    const holding = () => heldNames(opts.home).filter((name) => isHeld(opts.home, name, now()));
    const outboxCfg = { home: opts.home, env: opts.env, identity, url, ...(opts.requestTimeoutMs === undefined ? {} : { requestTimeoutMs: opts.requestTimeoutMs }), now };
    // Each repository backs off on its own, so one that keeps being refused cannot hold up the others' records until they expire.
    const repoFailures = new Map();
    const repoNotBefore = new Map();
    // The repositories the outbox owes, parsed only when its folder changed (one `stat` tells) or a minute has passed (consent can change without a file moving), never on every poll.
    let outboxSeen = null;
    const outboxRepos = () => {
        const stamp = outboxStamp(opts.home, identity);
        const t = now();
        if (outboxSeen !== null && outboxSeen.stamp === stamp && t - outboxSeen.at < OUTBOX_RECHECK_MS && t >= outboxSeen.at)
            return outboxSeen.repos;
        const repos = new Set(sendableEntries(outboxCfg).map((e) => e.repo));
        outboxSeen = { stamp, at: t, repos };
        return repos;
    };
    const outboxOwed = () => outboxRepos().size > 0;
    const anyOwed = () => {
        if (outboxOwed())
            return true;
        const stamp = firingStamp(opts.home);
        if (stamp !== null && stamp === owesCleanStamp)
            return false;
        opts.onWalk?.("owes");
        const owed = firingSessions(opts.home).some((stem) => owes(cfg, stem));
        owesCleanStamp = owed ? null : stamp;
        return owed;
    };
    /** The account's list, for what the hooks can't ask or don't wait for. */
    const askForList = async (held) => {
        const load = loadCredential({ env: opts.env, home: opts.home });
        if (load.kind !== "ok")
            return;
        const patient = { timeoutMs: Math.min(LIST_TIMEOUT_MS, opts.requestTimeoutMs ?? REQUEST_TIMEOUT_MS), held };
        await refreshAccountGrants({ env: opts.env, home: opts.home, credential: load.credential, patient, ...(opts.fetch === undefined ? {} : { fetch: opts.fetch }), now: () => new Date(now()) });
    };
    const writeStatus = (state, exit) => {
        const status = {
            v: 1,
            pid: process.pid,
            startedAt,
            heartbeatAt: now(),
            state,
            ...(exit === undefined ? {} : { exit }),
            counts,
            outcomes,
            ...(rejected === undefined ? {} : { rejected }),
        };
        try {
            writeFileAtomic(uploaderStatusPath(opts.home, identity), `${JSON.stringify(status)}\n`, 0o600);
        }
        catch {
            // A status file that cannot be written must not stop the uploading it reports on.
        }
    };
    const record = (stem, klass, elapsedMs) => {
        counts[klass] = (counts[klass] ?? 0) + 1;
        outcomes.push({ at: now(), class: klass, elapsedMs, session: stem });
        if (outcomes.length > OUTCOMES_KEPT)
            outcomes.splice(0, outcomes.length - OUTCOMES_KEPT);
    };
    for (;;) {
        const claim = claimUploader(opts.home, identity);
        if (claim === null)
            return "not-claimed";
        let lockLost = false;
        // The lock is beaten from a timer, so a live worker is never judged dead however long one request runs.
        const beat = setInterval(() => {
            if (!claim.refresh())
                lockLost = true;
        }, UPLOADER_BEAT_MS);
        beat.unref();
        let exit = null;
        try {
            writeStatus("running");
            while (exit === null) {
                if (lockLost) {
                    exit = "lock-lost";
                    break;
                }
                // What this worker serves belongs to the mode it started in. The other mode's next hook starts a worker of its own.
                if (modeChanged(opts.home) || isStoppedForDelete(opts.home)) {
                    exit = "mode-changed";
                    break;
                }
                // A package that is gone doesn't come back by itself, as a network does. The next hook starts another worker.
                if (failures.size + repoFailures.size + drainFailures > 0 && modeAt(opts.home) === "local" && (await import("../local_package.js")).packageGone(opts.home)) {
                    exit = "no-progress";
                    break;
                }
                if (now() - startedAt >= totalMs) {
                    exit = "total";
                    break;
                }
                if (now() - lastProgressAt >= noProgressMs) {
                    exit = "no-progress";
                    break;
                }
                // What the account has again goes at once, whatever pause its refusals had come to, and whoever heard of it: this process or a command.
                if (heldListIsDue(readAccountState(opts.home), now()))
                    await askForList(true);
                const names = heldNames(opts.home);
                const heldNow = holding();
                if (heldBefore.some((name) => !heldNow.includes(name))) {
                    for (const pauses of [failures, notBefore, repoFailures, repoNotBefore])
                        pauses.clear();
                    drainNotBefore = 0;
                }
                heldBefore = heldNow;
                let worked = false;
                // A list that has changed is asked for before this process ends, also when nothing else is owed.
                let waiting = names.length > 0 && readAccountState(opts.home).stale;
                let newer = false;
                // After a drain `scanned` step nothing but a new firing (or a stem waiting on a clock) can give the live queue work: skip the walk.
                const stamp = firingStamp(opts.home);
                const skipWalk = scannedLast && !lastWalkWaiting && stamp !== null && stamp === lastStamp;
                scannedLast = false;
                if (!skipWalk)
                    opts.onWalk?.("firings");
                // Before the list: a hook that writes between the two costs one more pass. The other way round its turn would wait for this one to end.
                const written = firingStamp(opts.home, true);
                const stems = skipWalk ? [] : firingSessions(opts.home);
                // ⛔ The newest first while something waits: the turn that just ended would stand behind every session that waits, and there can be weeks of them.
                if (names.length > 0)
                    stems.reverse();
                for (const stem of stems) {
                    const logSize = firingLogSize(opts.home, stem);
                    if ((notBefore.get(stem) ?? 0) > now() && (heldAt.get(stem) ?? logSize) === logSize) {
                        waiting = true;
                        continue;
                    }
                    heldAt.delete(stem);
                    let step;
                    try {
                        step = await replayStep(cfg, stem);
                    }
                    catch {
                        // `replayStep` counts its own throws; one that escapes it is a bug, and a worker that dies on it would crash-loop the machine.
                        record(stem, "escaped", 0);
                        continue;
                    }
                    switch (step.kind) {
                        case "idle":
                        case "foreign":
                            continue;
                        case "busy":
                            waiting = true;
                            continue;
                        case "newer":
                            newer = true;
                            continue;
                        case "done":
                            if (step.class === "delivered")
                                rejected = undefined;
                            record(stem, `done:${step.class}`, step.elapsedMs);
                            // U11: counts only, no path. A recovery that is still a miss must say so.
                            if (step.roots !== undefined)
                                counts[step.roots === "recovered" ? "recovered_from_roots" : "roots_no_repo"] = (counts[step.roots === "recovered" ? "recovered_from_roots" : "roots_no_repo"] ?? 0) + 1;
                            failures.delete(stem);
                            notBefore.delete(stem);
                            worked = true;
                            lastProgressAt = now();
                            break;
                        case "more":
                            // Not `more` when bytes were only given up: `status` reads that class as the server's last answer to a delivery.
                            record(stem, step.held === true ? "held" : step.skippedOnly === true ? "more:written-off" : "more", step.elapsedMs);
                            failures.delete(stem);
                            worked = true;
                            lastProgressAt = now();
                            break;
                        case "later": {
                            if (step.refusalHeld === true) {
                                // The range has its own count and its own time, saved with it. Failures of the session before it say nothing about it.
                                notBefore.set(stem, now() + (step.retryAfterMs ?? 0));
                                record(stem, "later", step.elapsedMs);
                                waiting = true;
                                break;
                            }
                            waiting = true;
                            const names = (step.held ?? []).map(normalizeSlug);
                            const stillHeld = names.length === 0 ? [] : holding();
                            // ⛔ All of ITS names, not any: one that the account has again meanwhile would wait for what holds the others.
                            if (names.length > 0 && names.every((name) => stillHeld.includes(name))) {
                                // ⛔ Noted now and not with the next pass: a name that begins to hold and stops again between two passes would be seen by neither.
                                heldBefore = [...new Set([...heldBefore, ...names])];
                                heldAt.set(stem, logSize);
                                notBefore.set(stem, now() + scaledMs(HELD_ASK_MS));
                                record(stem, "held", step.elapsedMs);
                                break;
                            }
                            const n = (failures.get(stem) ?? 0) + 1;
                            failures.set(stem, n);
                            notBefore.set(stem, now() + scaledWaitAfterLaterMs(n, step.retryAfterMs, random));
                            record(stem, step.held === undefined ? "later" : "held", step.elapsedMs);
                            break;
                        }
                        case "threw":
                            record(stem, `threw:${step.class}`, step.elapsedMs);
                            if (step.class === "cursor-unwritable") {
                                // U6b (F9c): a cursor that cannot be written re-ran the resolver every ~250 ms for the worker's whole life. Back off like a `later`.
                                const n = (failures.get(stem) ?? 0) + 1;
                                failures.set(stem, n);
                                notBefore.set(stem, now() + scaledMs(waitAfterLaterMs(n, undefined, random)));
                                waiting = true;
                            }
                            else {
                                worked = true;
                            }
                            break;
                        case "fatal":
                            if (step.why === "rejected" && step.fingerprint !== undefined)
                                rejected = { at: now(), fingerprint: step.fingerprint };
                            record(stem, `fatal:${step.why}`, step.elapsedMs);
                            exit = "fatal";
                            break;
                        case "lost":
                            record(stem, "lock-lost", 0);
                            exit = "lock-lost";
                            break;
                    }
                    writeStatus("running");
                    if (exit !== null)
                        break;
                    // D9 pacing after requests; otherwise just yield the session lock long enough for a waiter to take it.
                    await sleep(madeRequests(step) ? paceMs("elapsedMs" in step ? step.elapsedMs : 0) : YIELD_MS);
                    if (lockLost)
                        break;
                    // A turn that ended meanwhile doesn't wait for the rest of the line.
                    if ((heldAt.has(stem) || (step.kind === "more" && step.held === true)) && firingStamp(opts.home, true) !== written) {
                        worked = true;
                        break;
                    }
                }
                if (exit !== null)
                    break;
                // THE KEYS THE HOOKS FOUND WANTING: a repository an owner grant covers gets its key by a grants request that names it, and the hook that found it keyless cannot make one. The
                // worker makes it, at most once an interval (`refreshAccountGrants` keeps its own hourly clock); a reply gives the slugs it keyed back their keys and takes them off the list.
                if (lastKeyTryAt === 0 || now() - lastKeyTryAt >= KEY_TRY_MS || now() < lastKeyTryAt) {
                    lastKeyTryAt = now();
                    try {
                        // The pruning of slugs capture is no longer allowed for is the worker's (the hook only appends): it resolves per-clone remotes, which a hook may not.
                        pruneWanted(opts.home, identity);
                        if (wantedNow(opts.home, identity).length > 0 || isOffThere(opts.home, readAccountState(opts.home)))
                            await askForList(false);
                    }
                    catch {
                        // the next interval asks again
                    }
                }
                // THE COMMIT OUTBOX: one request a pass, whatever the firings did, because a machine with only commits has no firing to wake this loop.
                const held = new Set([...repoNotBefore].filter(([, until]) => until > now()).map(([repo]) => repo));
                const owedRepos = outboxRepos();
                for (const repo of owedRepos)
                    if (isHeld(opts.home, repo, now()))
                        held.add(repo);
                if (owedRepos.size > 0 && [...owedRepos].every((repo) => held.has(repo))) {
                    waiting = true;
                }
                else if (owedRepos.size > 0) {
                    const step = await commitUploadStep({ ...outboxCfg, holdRepos: held });
                    switch (step.kind) {
                        case "idle":
                            break;
                        case "delivered":
                        case "dropped":
                            record("outbox", `outbox:${step.kind}`, step.elapsedMs);
                            // D4: what the server rejected or stored without tags is counted, so `status` can say it.
                            if (step.kind === "dropped")
                                counts.outbox_dropped = (counts.outbox_dropped ?? 0) + step.count;
                            if (step.kind === "delivered") {
                                if (step.rejected > 0)
                                    counts.outbox_rejected = (counts.outbox_rejected ?? 0) + step.rejected;
                                if (step.tagsDropped > 0)
                                    counts.outbox_tags_dropped = (counts.outbox_tags_dropped ?? 0) + step.tagsDropped;
                            }
                            repoFailures.delete(step.repo);
                            repoNotBefore.delete(step.repo);
                            worked = true;
                            lastProgressAt = now();
                            writeStatus("running");
                            await sleep(paceMs(step.elapsedMs));
                            break;
                        case "later":
                            if (step.repo !== undefined) {
                                const n = (repoFailures.get(step.repo) ?? 0) + 1;
                                repoFailures.set(step.repo, n);
                                repoNotBefore.set(step.repo, now() + scaledWaitAfterLaterMs(n, step.retryAfterMs, random));
                            }
                            record("outbox", "outbox:later", step.elapsedMs);
                            waiting = true;
                            writeStatus("running");
                            break;
                        case "fatal":
                            if (step.why === "rejected" && step.fingerprint !== undefined)
                                rejected = { at: now(), fingerprint: step.fingerprint };
                            record("outbox", `fatal:${step.why}`, step.elapsedMs);
                            exit = "fatal";
                            break;
                    }
                    if (exit !== null)
                        break;
                }
                if (!skipWalk) {
                    lastStamp = stamp;
                    lastWalkWaiting = waiting || newer;
                }
                if (newer) {
                    exit = "newer-firing";
                    break;
                }
                // LIVE FIRINGS OUTRANK THE DRAIN: it runs only when this pass had no live work, and one delta at a time, so the queue is looked at again
                // before the next one.
                if (!worked && !newer) {
                    if (drainNotBefore > now()) {
                        waiting = true;
                    }
                    else {
                        const step = await drainIdleStep(cfg, drain, now);
                        switch (step.kind) {
                            case "delivered":
                                record("drain", step.wroteOff === true ? "drain:written-off" : "drain:delivered", step.elapsedMs);
                                drainFailures = 0;
                                worked = true;
                                lastProgressAt = now();
                                writeStatus("running");
                                await sleep(paceMs(step.elapsedMs));
                                break;
                            case "later":
                                drainFailures += 1;
                                drainNotBefore = now() + scaledWaitAfterLaterMs(drainFailures, step.retryAfterMs, random);
                                record("drain", "drain:later", step.elapsedMs);
                                waiting = true;
                                writeStatus("running");
                                break;
                            case "held":
                                // F2a/c: a held (403) session costs one request, then the whole drain backs off like a `later`: the same session asked again
                                // every second was the flood. The backoff resets on a delivery.
                                drainFailures += 1;
                                drainNotBefore = now() + scaledMs(waitAfterLaterMs(drainFailures, undefined, random));
                                record("drain", "drain:held", step.elapsedMs);
                                waiting = true;
                                writeStatus("running");
                                await sleep(paceMs(step.elapsedMs));
                                break;
                            case "fatal":
                                record("drain", "drain:fatal", step.elapsedMs);
                                exit = "fatal";
                                break;
                            case "scanned":
                                // Forty records examined, none actionable, more of the pass to go. No request was made, so this is not progress, but the
                                // worker must not go idle before the pass is done: yield, look at the live queue again, then the next forty.
                                worked = true;
                                scannedLast = true;
                                await sleep(YIELD_MS);
                                break;
                            case "refused":
                                // The range was refused, not the server unavailable: only this session waits (`DrainState.refusedUntil`), and the next one is served now.
                                record("drain", "drain:refused", step.elapsedMs);
                                worked = true;
                                writeStatus("running");
                                await sleep(paceMs(step.elapsedMs));
                                break;
                            case "idle":
                                // Only refused sessions are left: stay for the first of them, and list the line again then rather than on every poll.
                                if (step.waitMs !== undefined) {
                                    drainNotBefore = now() + step.waitMs;
                                    waiting = true;
                                }
                                break;
                        }
                        if (exit !== null)
                            break;
                    }
                }
                if (!worked) {
                    if (!waiting && !anyOwed()) {
                        exit = "idle";
                        break;
                    }
                    await sleep(IDLE_POLL_MS);
                }
            }
            // ⛔ "EXITED" IS WRITTEN WHILE THE LOCK IS STILL OURS (P1's F3). Written after the release, a successor that claimed in the gap and wrote
            // "running" would be overwritten by this stale "exited", and the hook's notices and `status` read this file. Then the test seam, then the release.
            writeStatus("exited", exit ?? "idle");
            opts.beforeRelease?.();
        }
        finally {
            clearInterval(beat);
            // Release FIRST, look at the queue SECOND: the hook appends first and checks the lock second, so at least one side sees the other.
            claim.release();
        }
        // (`anyOwed` takes its stamp now, after the release: an append before the release changes the stamp, so it is looked at.)
        if (exit === "idle" && anyOwed()) {
            // A firing arrived between the last look and the release, and the hook that wrote it saw our lock still held and did not spawn.
            continue;
        }
        return exit ?? "idle";
    }
}
/** The process entry for `__upload-worker`: real clock, real env. Never throws, never prints, always exits 0. */
export async function runUploadWorkerMain(env, home, selfPath = process.argv[1] ?? "") {
    // Everything recorded here was deleted between the hook that started this and now.
    if (modeAt(home) === "local" && !existsSync(rootDir(home)))
        return 0;
    try {
        setTimerScaleFromEnv(env);
        // A computer that was in local mode: its history may still be on the way.
        if (modeAt(home) === "cloud" && readMode(home).kind === "ok")
            (await import("./upload_history.js")).startMove({ home, env, selfPath });
        await runUploadWorker({ home, env, nodeVersion: process.versions.node, selfPath });
    }
    catch {
        // A detached process has nobody to tell.
    }
    return 0;
}
//# sourceMappingURL=upload_worker.js.map