/**
 * REPLAY ONE STEP OF ONE SESSION'S FIRING LOG — U5a of the detached uploader (plan §3.3).
 *
 * The hook's job used to be "read the transcript, resolve targets, send". It now only records a firing (U6); this module is the
 * other half: take the session's oldest unconsumed firing, **alone** (D15, firings never merge), and run it through `deliverFiring`
 * with the values recorded at the moment the hook fired. The upload worker calls it in a loop, one session at a time. `finalize` and
 * `backfill` call the same function under their own lock (U5b), so promotion stays at one call site.
 *
 * A STEP is at most one delta per target (`DeliveryContext.oneDelta`) and either advances the cursor past the firing (`done`), leaves it
 * where it is (`more`, `later`, `threw`, `lost`), or leaves the whole session alone (`busy`, `foreign`, `newer`, `idle`).
 *
 * ## ⛔ THE CURSOR MOVES ONLY WHEN THE FIRING IS DONE, and "done" is never read from `Delivery.kind` alone
 * `nothing-to-send` also means a lost lock, a failed read, an unterminated record or a cutter that threw, and `ok` can be one delta of
 * several. `deliverFiring` returns a `TargetReason` per target (U4) and this module is the one place those are folded into a decision:
 *
 *   lock-lost > fatal > later > more-owed > not-progressed > done
 *
 * One `not-progressed` ranks higher: a part the server took while our ledger couldn't be written (`Delivery.stuck`) goes before `more-owed`.
 * One `later` ranks lower: a range a 400 refused without saying it was final (`Delivery.refusalHeld`) waits by itself, so `more-owed` goes before it.
 *
 * A target whose `main` only `waits` for its sub-agents' files (`mainWaits`) is judged by those files' own deliveries: `later` or `more-owed`.
 *
 * A target that is `held` (not approved, stopped, an unterminated record that may still grow, a forbidden folder) or `never` counts as done
 * FOR THIS FIRING, and never holds back another target: its bytes stay owed in its ledger and ride its next delivery.
 *
 * ## ⛔ EVERY CURSOR WRITE BEATS FIRST. A worker that lost its session lock writes nothing, not even a cursor.
 *
 * ## ⛔ Paths and numbers only. A firing holds no credential and no transcript text; the credential is loaded here, each round, from the
 * file or the inherited environment (`loadCredential`), so `vibecommit auth` takes effect at once and the worker keeps no copy.
 */
import { closeSession, closeSpecOf } from "./close_session.js";
import { loadCredential } from "./credential.js";
import { noteCredentialExpiry } from "./credential_meta.js";
import { isErased } from "./erased_list.js";
import { advanced, readCursor, readFirings, shouldSkip, stampLive, threw, writeCursor, } from "./firing.js";
import { admitsTranscript, agentForTranscript, canonicalHookEvent, dialectFor } from "./agents/registry.js";
import { SEAL_GROWTH_MAX_BYTES, UNKNOWN_AGENT_ID } from "./agents/types.js";
import { DEFAULT_HOOK_BUDGET_MS, deliverFiring, fileSize, promoteFor, scannedOffsets, subagentWaitOver, turnEndCwd, wait, } from "./hooks/entry.js";
import { claimSessionWriter } from "./hooks/fire_lock.js";
import { closeSync, openSync, readSync } from "node:fs";
import { antigravityFinished } from "./agents/antigravity.js";
import { SESSION_END_EVENT, settleDelayMs, settledSize } from "./hooks/session_end.js";
import { isOlder } from "./locals_first.js";
import { wasLocalOnce } from "./mode.js";
import { onDisk } from "./packed_sessions.js";
import { credentialFingerprint, isWaiting } from "./post.js";
import { sessionFileStem } from "./paths.js";
import { promptBegins } from "./pending_bound.js";
import { CommitListBusyError, LockLostError, dialectIsolates, resolveTargets } from "./session_targets.js";
import { fileState, gapsOf, loadSessionState } from "./state.js";
import { gitToplevel } from "./project.js";
import { isOwnRest, timesOf } from "./typed_prompts.js";
import { isRecordedCredential, otherAccountOf, uploadIdentity } from "./upload_account.js";
/** The request timeout of the worker (plan §3.12): finite, longer than the slowest request observed (44 s), shorter than undici's own. */
export const REQUEST_TIMEOUT_MS = 120_000;
/** How often the worker re-stamps a session lock it holds, from a timer, whatever its request is doing. */
export const SESSION_BEAT_MS = 15_000;
/**
 * How long a session lock may sit unbeaten before anyone may reclaim it: four beats, like the uploader lock. It was a request timeout plus 30 s
 * (150 s) when only the per-request beats kept it alive; U8 measured a SIGKILLed worker's lock blocking `finalize` for 152.8 s. A live holder beats
 * from a timer (`SESSION_BEAT_MS`), so a 120 s request no longer needs a lock that outlives it.
 */
export const SESSION_LOCK_STALE_MS = 4 * SESSION_BEAT_MS;
/**
 * Is the credential just loaded for the queue this process serves? ⛔ Ask AFTER loading it, every round: a switch records the account first
 * and saves the credential second, so a new credential is never seen with the old identity. A crash between the two leaves the new
 * account's identity with the old account's credential, which only the credential itself can tell.
 */
export function servesThisAccount(cfg, credential) {
    return uploadIdentity(cfg.home, { url: cfg.url, env: cfg.env }) === cfg.identity && isRecordedCredential(cfg.home, credential);
}
/**
 * The other account a session waits for (`""`: one nobody can name), or null when this machine's credential may send it. The newest firing
 * decides: a session that went on after the switch belongs to the account it went on under.
 */
export function waitsForAccount(cfg, sessionId) {
    const newest = readFirings(cfg.home, sessionFileStem(sessionId), 0).firings.at(-1)?.firing;
    return newest === undefined ? null : otherAccountOf(cfg.home, cfg, newest.id);
}
/**
 * Run the oldest unconsumed firing of one session for one step.
 *
 * `stem` is the log's file stem (`firingSessions`); the id sent on the wire is the firing's own `sid`.
 */
export async function replayStep(cfg, stem) {
    // A cheap look first, with no lock: most sessions most rounds have nothing to do.
    const peek = readFirings(cfg.home, stem, readCursor(cfg.home, stem).offset);
    if (peek.firings.length === 0)
        return peek.blockedByNewer ? { kind: "newer" } : { kind: "idle" };
    // ⛔ What waits for an erased session is never sent. It stays: an erase that still waits can be cancelled.
    if (isErased(cfg.home, peek.firings[0].firing.sid))
        return { kind: "idle" };
    const lock = await claimSessionWriter(cfg.home, peek.firings[0].firing.sid, {
        staleAfterMs: SESSION_LOCK_STALE_MS,
        // The worker never waits for a session writer: a busy session is skipped and revisited.
        deadlineAtMs: 0,
        wait,
    });
    if (lock === null)
        return { kind: "busy" };
    // A timer beat on top of the per-request beats, so a long request cannot let the lock go stale under a live holder.
    const beat = setInterval(() => lock.refresh(), SESSION_BEAT_MS);
    beat.unref();
    try {
        return await stepUnderLock(cfg, stem, lock, true);
    }
    finally {
        clearInterval(beat);
        lock.release();
    }
}
/** The cursor could not be saved. `upload_worker.ts` backs off on it. */
const CURSOR_UNWRITABLE = "cursor-unwritable";
async function stepUnderLock(cfg, stem, lock, sealAtEnd) {
    const startedAt = Date.now();
    const elapsed = () => Date.now() - startedAt;
    // Read again UNDER the lock: the cursor is only ever written by a holder of it, so this is the truth.
    const cursor = readCursor(cfg.home, stem);
    const read = readFirings(cfg.home, stem, cursor.offset);
    const first = read.firings[0];
    if (first === undefined)
        return read.blockedByNewer ? { kind: "newer" } : { kind: "idle" };
    // The cursor as this step last wrote it: `rememberHoles` adds the ledgers' holes to it, and a throw after that must keep them.
    let current = cursor;
    const holesIn = (ledgerKey) => gapsOf(cfg.home, { repoKey: ledgerKey, sessionId: first.firing.sid });
    /**
     * ⛔ BEFORE THE FIRST REQUEST: write down the holes each target's ledger already has. A firing can take several steps (one target refused, another answered
     * 503) and a worker can die between them, so what this firing lost is the difference from here, not what its last step saw. A ledger met later is added then.
     */
    const rememberHoles = (targets) => {
        const known = current.gaps ?? {};
        const added = targets.filter((target) => known[target.ledgerKey] === undefined);
        if (added.length === 0)
            return "saved";
        const next = { ...current, gaps: { ...known, ...Object.fromEntries(added.map((target) => [target.ledgerKey, holesIn(target.ledgerKey)])) } };
        if (!lock.refresh())
            return "lock-lost";
        if (!writeCursor(cfg.home, stem, next))
            return "unwritable";
        current = next;
        return "saved";
    };
    const closes = {
        ended: () => current.closed ?? [],
        reopen: (ledgerKeys) => {
            const closed = current.closed ?? [];
            if (!closed.some((key) => ledgerKeys.includes(key)) || !lock.refresh())
                return;
            current = { ...current, closed: closed.filter((key) => !ledgerKeys.includes(key)) };
            writeCursor(cfg.home, stem, current);
        },
        remember: (ledgerKeys) => {
            if (ledgerKeys.length === 0 || !lock.refresh())
                return;
            const next = { ...current, closed: [...new Set([...(current.closed ?? []), ...ledgerKeys])] };
            // Not saved: they are asked once more, which the server answers with `already`.
            if (writeCursor(cfg.home, stem, next))
                current = next;
        },
    };
    /** The ONE place a firing is consumed. */
    const finish = (klass, opts = {}) => {
        const lost = opts.refused === true || Object.entries(current.gaps ?? {}).some(([ledgerKey, before]) => holesIn(ledgerKey) > before);
        // The worker paces a `written-off` step as it would have paced the class it replaces: a delivery always, a hold when it made a request.
        const requested = opts.requested === true || (lost && klass === "delivered");
        // ⛔ Beat first: a holder that lost the lock must not move the cursor of the session's new owner.
        if (!lock.refresh())
            return { kind: "lost" };
        return writeCursor(cfg.home, stem, advanced(current, first.end))
            ? { kind: "done", class: lost ? "written-off" : klass, elapsedMs: elapsed(), ...(requested ? { requested: true } : {}), ...(opts.roots === undefined ? {} : { roots: opts.roots }) }
            : { kind: "threw", class: CURSOR_UNWRITABLE, elapsedMs: elapsed() };
    };
    if (first.firing.id !== cfg.identity) {
        // A session's lines can name two identities (it resumed under another token). One cursor per session: skip this line only when a later
        // line of OURS exists, since a firing only sets an EOF and the later one covers those bytes. Otherwise leave the session as it is.
        return read.firings.some((r) => r.firing.id === cfg.identity) ? finish("skipped-other-identity") : { kind: "foreign" };
    }
    if (shouldSkip(cursor))
        return finish("skipped-throws");
    let outcome;
    try {
        outcome = await deliverOne(cfg, first, () => lock.refresh(), rememberHoles, read.firings.length === 1, sealAtEnd ? stem : null, closes);
    }
    catch (error) {
        // It is had for milliseconds, so the same hook is replayed after a pause.
        if (error instanceof CommitListBusyError)
            return { kind: "later", elapsedMs: elapsed() };
        if (error instanceof LockLostError)
            return { kind: "lost" };
        // An uncaught throw is counted on the firing it happened on (not on the session), and its CLASS is kept: a message could carry a path.
        if (!lock.refresh())
            return { kind: "lost" };
        writeCursor(cfg.home, stem, threw(current));
        return { kind: "threw", class: error instanceof Error ? error.name : "non-error", elapsedMs: elapsed() };
    }
    cfg.beforeCursorWrite?.();
    switch (outcome.kind) {
        case "done":
            return finish(outcome.class, outcome);
        case "more":
            return { kind: "more", elapsedMs: elapsed(), ...(outcome.skippedOnly === true ? { skippedOnly: true } : {}), ...(outcome.held === true ? { held: true } : {}) };
        case "later":
            return { kind: "later", elapsedMs: elapsed(), ...(outcome.retryAfterMs === undefined ? {} : { retryAfterMs: outcome.retryAfterMs }), ...(outcome.refusalHeld === true ? { refusalHeld: true } : {}), ...(outcome.held === undefined ? {} : { held: outcome.held }), ...(outcome.requested === true ? { requested: true } : {}) };
        case "fatal":
            return { kind: "fatal", why: outcome.why, elapsedMs: elapsed(), ...(outcome.fingerprint === undefined ? {} : { fingerprint: outcome.fingerprint }) };
        case "lost":
            return { kind: "lost" };
        case "threw":
            // Nothing was sent, and it is no fault of the firing: it is not counted toward the skip, as in `finish`. The worker backs off.
            if (outcome.class === CURSOR_UNWRITABLE)
                return { kind: "threw", class: CURSOR_UNWRITABLE, elapsedMs: elapsed() };
            if (!lock.refresh())
                return { kind: "lost" };
            writeCursor(cfg.home, stem, threw(current));
            return { kind: "threw", class: outcome.class, elapsedMs: elapsed() };
    }
}
async function deliverOne(cfg, read, heartbeat, rememberHoles, isLastLine, sealStem, closes) {
    const f = read.firing;
    // ⛔ RE-CONFINED on every replay, as the idle drain re-confines a path read from state: a firing is a file on disk, and the transcript it
    // names may have been replaced since the hook wrote it.
    if (!admitsTranscript(cfg.home, cfg.env, f.transcript))
        return { kind: "done", class: "unadmitted" };
    const ctx = {
        env: cfg.env,
        home: cfg.home,
        nodeVersion: cfg.nodeVersion,
        ...(cfg.selfPath === undefined ? {} : { selfPath: cfg.selfPath }),
        agentId: f.agent,
        readStdin: () => Promise.resolve(""),
    };
    // ⛔ U11 (recovery): a Cursor firing the HOOK could not resolve (its spawn window refused or timed out a `git` call, or a hook ran from the config folder)
    // carries the workspace roots it parsed. The worker has no window, so it re-runs the SAME `turnEndCwd` the hook runs (one function, imported, not copied)
    // and, if that names a work tree, resolves from it. Everything after is the ordinary path: `resolveTargets` applies `isCaptureAllowed` exactly as it does for
    // a hook-resolved firing, so an unconsented clone yields no target (and no install, no stamp). A firing that already has keys is never touched.
    const turnEnd = f.keys === undefined && f.roots !== undefined
        ? turnEndCwd({ home: cfg.home, env: cfg.env }, { cwd: f.cwd, transcriptPath: f.transcript, workspaceRoots: f.roots })
        : f.cwd;
    const input = {
        sessionId: f.sid,
        transcriptPath: f.transcript,
        cwd: turnEnd,
        eventName: f.event,
        ...(f.announced === undefined ? {} : { agentTranscriptPath: f.announced }),
    };
    const named = canonicalHookEvent(dialectFor(f.agent), f.event);
    // Antigravity: a turn with sub-agents can end without a Stop that says so. Only the log's last line is asked: a later one knows more.
    const finished = named === "Stop" && isLastLine && dialectFor(agentForTranscript(cfg.home, cfg.env, f.transcript)).id === "antigravity" && antigravityFinished(f.transcript);
    const event = finished ? SESSION_END_EVENT : named;
    const isSessionEnd = event === SESSION_END_EVENT;
    // `SessionEnd` is settled HERE, not in the hook: the hook no longer waits (plan §3.1 step 6). Never smaller than the size it recorded.
    //
    // ⛔ U6b (F3): ONLY WHEN THE SESSIONEND IS THE LAST LINE OF THE LOG. A SessionEnd followed by later firings is a session that was RESUMED
    // (`--continue`): settling it to the file's real size and resolving in `end` mode with no scan limit sent the resumed turns under the ENDING, and
    // the resumed Stop then replayed as a no-op (no promotion, no commit lines) yet was recorded as delivered. Such an ending covers what the hook
    // saw (`f.eof`, scan-limited like a Stop); the later firings carry the rest.
    //
    // ⛔ THE LOG ALONE CANNOT SAY THAT. `SessionStart` records no firing, so until the resumed turn's first `Stop` this SessionEnd is still the last line, and
    // a resume can write its prompt within a second of the ending. Delivered here, that prompt is gone from the unsent span when the `Stop` looks for its turn
    // start, and the commits waiting on it are dropped (`pending_before_turn`). So the transcript is asked too: if what it gained holds a prompt, the session was
    // resumed and the ending covers what its hook saw, as above. Anything else it gained is this process's own late writes (the last reply), which still go.
    // An ending from before local mode covers only what its agent still had to write: the rest can be local mode's.
    const isOld = isOlder(cfg.home, f.at);
    let settle = isSessionEnd && isLastLine;
    let eof = f.eof;
    if (settle) {
        const settled = await settledSize(() => fileSize(f.transcript), wait, settleDelayMs(cfg.env, DEFAULT_HOOK_BUDGET_MS));
        if (settled === null)
            return { kind: "threw", class: "transcript-unreadable" };
        if (promptBegins(f.transcript, f.eof, settled) || (isOld && !isOwnRest(f.transcript, f.eof, settled, f.at, timesOf(cfg.home, cfg.env, f.transcript))))
            settle = false;
        else
            eof = Math.max(eof, settled);
    }
    // The credential is read EVERY round and never kept: `auth` takes effect at once, and a revoked file stops the worker.
    const load = loadCredential({ env: cfg.env, home: cfg.home });
    if (load.kind !== "ok")
        return { kind: "fatal", why: "no-credential" };
    if (!servesThisAccount(cfg, load.credential))
        return { kind: "fatal", why: "account-changed" };
    let resolution = resolveTargets({
        home: cfg.home,
        env: cfg.env,
        sessionId: f.sid,
        transcriptPath: f.transcript,
        turnEndCwd: turnEnd,
        mode: isSessionEnd ? "end" : "turn",
        nowMs: Date.now(),
        heartbeat,
        // The evidence scan reads the main stream only up to what the hook saw; at SessionEnd the whole file is the question (R18).
        ...(settle ? {} : { scanLimit: f.eof }),
        ...knownOf(f),
    });
    // Counted, never logged: "recovered" = the roots named a work tree the gate granted; "unresolved" = a firing that carried roots and still has no repo.
    const rootsNote = f.keys === undefined && f.roots !== undefined ? (turnEnd !== f.cwd && resolution.targets.length > 0 ? "recovered" : "unresolved") : undefined;
    if (resolution.targets.length === 0) {
        // Not a failure. But a firing that had a repo and never got a real slug is the one case `status` must be able to name.
        return { kind: "done", class: f.keys !== undefined && f.slug === undefined ? "undeliverable" : "nothing-granted", ...(rootsNote === undefined ? {} : { roots: rootsNote }) };
    }
    if (rootsNote === "recovered") {
        // The hook stamps `.live` for the turn-end repo it resolves; this firing's hook resolved none, so stamp it as of the HOOK's time (`f.at`), for the
        // repo the gate granted. The post-commit ladder reads it.
        const top = gitToplevel(turnEnd);
        if (top !== null && resolution.targets.some((t) => t.kind === "repo" && (t.ledgerKey === top || t.worktrees.includes(top)))) {
            const root = agentForTranscript(cfg.home, cfg.env, f.transcript);
            stampLive(cfg.home, { repoKey: top, sessionId: f.sid }, f.at, root === UNKNOWN_AGENT_ID ? undefined : root);
        }
    }
    // The RECORD's targets: they stay when one is stopped or its consent withdrawn between two steps. With no baseline nothing is sent: a loss could not be told.
    const holes = rememberHoles(resolution.record.targets);
    if (holes === "lock-lost")
        return { kind: "lost" };
    if (holes === "unwritable")
        return { kind: "threw", class: CURSOR_UNWRITABLE };
    /** The account has none of this turn's repositories (`holds.ts`). */
    const waiting = (step) => {
        // The turn behind it can be another one's. What this one owes stays in the ledgers and goes before anything later of the same repository. Only the last turn keeps asking.
        if (!isLastLine)
            return { kind: "done", class: "held" };
        // ⛔ One look reads 8 MiB of a file, and the repository that the account has can be named behind that: it doesn't wait for the others.
        if (resolution.gotFurther)
            return { kind: "more", held: true };
        // Nor for a commit that couldn't be listed, which keeps the search where it was, for a few tries.
        return resolution.record.unlisted === undefined ? step : { ...step, held: [] };
    };
    // A computer that was in local mode: a session from then that went on takes its first part along, with its commits.
    let only = null;
    if (wasLocalOnce(cfg.home)) {
        const { localPartFirst } = await import("./history_first.js");
        const first = await localPartFirst({ home: cfg.home, env: cfg.env, url: cfg.url, credential: load.credential, sessionId: f.sid, transcript: f.transcript, targets: resolution.targets, agent: agentForTranscript(cfg.home, cfg.env, f.transcript), timeoutMs: cfg.requestTimeoutMs ?? REQUEST_TIMEOUT_MS, heartbeat, hook: { at: f.at, event: named, main: f.eof, rest: eof, sub: f.sub } });
        const isHeld = first?.kind === "later" && first.held === true;
        // This hook's commits belong to its turn. At the next prompt they would count as from an earlier one, and be dropped. Where the account has to have the
        // repository first, they would be given up after a week.
        const isLeft = ({ ledgerKey }) => isHeld || (first?.kind === "some" && (first.waits.has(ledgerKey) || first.held.has(ledgerKey)));
        for (const target of resolution.targets)
            if (isLeft(target))
                promoteFor(cfg.home, input, target, { at: f.at, prior: f.prior });
        if (first?.kind === "some") {
            resolution = { ...resolution, targets: resolution.targets.filter((target) => !isLeft(target)) };
            if (resolution.targets.length === 0)
                return { kind: "done", class: "noop", ...(rootsNote === undefined ? {} : { roots: rootsNote }) };
            only = first.only?.sub ?? null;
        }
        else if (isHeld) {
            // As below: it stays owed, and the turns behind it go.
            return waiting({ kind: "later", held: resolution.targets.map(({ slug }) => slug) });
        }
        else if (first?.kind === "lost")
            return first;
        else if (first !== null)
            return { kind: "later", ...(first.retryAfterMs === undefined ? {} : { retryAfterMs: first.retryAfterMs }) };
    }
    const results = await deliverFiring({
        ctx,
        input,
        url: cfg.url,
        credential: load.credential,
        resolution,
        eof,
        event,
        isSessionEnd,
        pace: { kind: "unbounded", timeoutMs: cfg.requestTimeoutMs ?? REQUEST_TIMEOUT_MS },
        asOf: { at: f.at, prior: f.prior, ...(only !== null ? { subCap: only } : settle || f.sub === undefined ? {} : { subCap: f.sub }) },
        heartbeat,
    });
    const fingerprint = credentialFingerprint(load.credential);
    noteExpiry(cfg, fingerprint, results);
    // Before the fold: a step that has more to send, or fails, never gets to the seal phase.
    closes.reopen(results.filter((r) => r.delivery.kind === "attempted").map((r) => r.target.ledgerKey));
    // A sub-agent's file that fails holds the firings behind this one no longer than it holds the main file (`mainWaits`): it stays owed and goes first with
    // the next one. With none behind it, this firing keeps asking.
    const folded = foldResults(results, !isLastLine && subagentWaitOver(f.at, Date.now()));
    if (folded.kind === "later" && folded.held !== undefined)
        return waiting(folded);
    const refused = results.flatMap((r) => [r.delivery, ...r.subagents.deliveries]).some((d) => d.kind === "attempted" && d.disposition === "never");
    const withNote = (o) => (o.kind === "done" ? { ...o, ...(rootsNote === undefined ? {} : { roots: rootsNote }), ...(refused ? { refused } : {}) } : o);
    // ⛔ THE SEAL PHASE (last-turn seal plan, D2): a settled last-line SessionEnd says THIS process wrote its last record, so the worker asks the server to
    // file the last turn. Inside this function, BEFORE the cursor moves (A1): a failed seal must not consume the SessionEnd line. Only the worker's own step
    // (`sealStem`); `finalize` and `backfill` replay through the same step with no seal, because they close the session themselves (A12).
    if (folded.kind === "done" && sealStem !== null && settle && (folded.class === "delivered" || folded.class === "noop")) {
        const sealed = await sealPhase({ cfg, stem: sealStem, read, results, resolution, credential: load.credential, cwd: turnEnd, heartbeat, closes });
        if (sealed !== null)
            return withNote(sealed);
    }
    // A target whose bytes are refused keeps the SessionEnd line, but its siblings are done and are sealed now, once.
    if (folded.kind === "later" && folded.refusalHeld === true && sealStem !== null && settle) {
        const sealed = await sealPhase({ cfg, stem: sealStem, read, results, resolution, credential: load.credential, cwd: turnEnd, heartbeat, closes, waiting: true });
        if (sealed !== null && sealed.kind !== "done" && !(sealed.kind === "later" && sealed.refusalHeld === true))
            return sealed;
        if (sealed?.kind === "later")
            return { ...folded, retryAfterMs: Math.min(folded.retryAfterMs ?? 0, sealed.retryAfterMs ?? 0) };
    }
    // The fingerprint (a hash, never the credential) lets the next hook say "revoked" only about the credential it is about to use.
    return folded.kind === "fatal" && folded.why === "rejected" ? { ...folded, fingerprint } : withNote(folded);
}
/**
 * The bytes that arrived after the hook: `(from, size]`, at most `SEAL_GROWTH_MAX_BYTES + 1` of them (more than the limit is all a dialect needs to say no).
 * `null` is "could not tell" (the file shrank, a short read, an error): the guard treats it as no seal.
 */
function readGrowth(path, from, size) {
    if (size < from)
        return null;
    if (size === from)
        return Buffer.alloc(0);
    const want = Math.min(size - from, SEAL_GROWTH_MAX_BYTES + 1);
    let fd = null;
    try {
        fd = openSync(onDisk(path), "r");
        const buf = Buffer.alloc(want);
        let got = 0;
        while (got < want) {
            const n = readSync(fd, buf, got, want - got, from + got);
            if (n <= 0)
                break;
            got += n;
        }
        return got === want ? buf : null;
    }
    catch {
        return null;
    }
    finally {
        if (fd !== null) {
            try {
                closeSync(fd);
            }
            catch {
                /* a read-only descriptor */
            }
        }
    }
}
/**
 * How long until the soonest of these refused ranges may be asked again, or null when none of them is held by a refusal (`Delivery.refusalHeld`).
 * The soonest, not the longest: a range that is not due makes no request, so asking early costs nothing.
 */
export function refusalHolds(deliveries) {
    const waits = deliveries.flatMap((d) => (d.kind === "attempted" && d.refusalHeld === true ? [d.retryAfterMs ?? 0] : []));
    return waits.length === 0 ? null : Math.min(...waits);
}
/** The same for one close. */
export function refusalHoldOf(closed) {
    return "delivery" in closed ? refusalHolds([closed.delivery]) : null;
}
/** How one target's close came out, in the step's terms (OV5). `null`: this target is done with nothing to report. */
export function sealOutcome(closed) {
    switch (closed.kind) {
        case "sealed":
        case "already":
        // An older server acknowledges nothing: the bytes are delivered, the session is NOT closed. The cursor moves; `endedAt` stays and `status` lists it.
        case "unacknowledged":
            return { kind: "sealed" };
        case "lock-lost":
            return { kind: "lost" };
        // Only the drain sets a byte budget, and it reads `paused` itself, before this: no seal now.
        case "paused":
            return null;
        case "refused":
            return { kind: "later", ...(closed.delivery.kind === "attempted" && closed.delivery.retryAfterMs !== undefined ? { retryAfterMs: closed.delivery.retryAfterMs } : {}) };
        case "subagents-held": {
            const d = closed.delivery;
            if (d.kind === "stopped" || (d.kind === "attempted" && d.disposition === "fatal"))
                return { kind: "fatal", why: "rejected" };
            // A sub-agent stream the server has not APPROVED is a recorded hold, not a failure to back off from (as `foldResults` reads it): retrying it for ever would
            // keep the SessionEnd line, and every firing behind it, from being consumed. No seal now; the drain seals it once the hold clears.
            if (isWaiting(d))
                return null;
            return { kind: "later", ...(d.kind === "attempted" && d.retryAfterMs !== undefined ? { retryAfterMs: d.retryAfterMs } : {}) };
        }
        case "not-delivered": {
            const d = closed.delivery;
            if (d.kind === "attempted") {
                if (d.disposition === "later")
                    return isWaiting(d) ? null : { kind: "later", ...(d.retryAfterMs === undefined ? {} : { retryAfterMs: d.retryAfterMs }) };
                if (d.disposition === "fatal")
                    return { kind: "fatal", why: "rejected" };
                return null;
            }
            if (d.kind === "nothing-to-send" && (d.why === "read-failed" || d.why === "unwritable"))
                return { kind: "threw", class: `seal:${d.why}` };
            if (d.kind === "nothing-to-send" && d.why === "lock-lost")
                return { kind: "lost" };
            return null;
        }
        // `stopped` (a rejected credential held this target), `never-captured`: the seal is not ours to make.
        default:
            return null;
    }
}
/**
 * The seal guard shared by the worker's seal and the drain's: the TRANSCRIPT's dialect (A8, never the firing's agent) judges the bytes that arrived since
 * the hook (`from` = the firing's `eof`). Every failure to tell is `false`: no seal, today's behaviour.
 */
export function sealGuardAllows(cfg, transcript, from, size) {
    const growth = readGrowth(transcript, from, size);
    return growth !== null && dialectFor(agentForTranscript(cfg.home, cfg.env, transcript)).growthAllowsSeal(growth);
}
/**
 * ONE target's seal: `closeSession` with `seal`, the commit pin at the firing's time (SC-4), the worker's fixed timeout (A14), sub-agents completed first
 * (A13) and the worker's variants of the spool rules (OV8). Shared by the worker's seal phase and the drain's seal (R8). `eof` is the file's size for a
 * repo target; a FOLDER target stops at what the resolver scanned and never goes below `sentOffset`, because `nextSpan` reads an `eof` behind `sentOffset`
 * as a replaced file (OV4).
 */
export async function closeForSeal(args) {
    const { cfg, target, resolution } = args;
    const scan = scannedOffsets(resolution.record.scan);
    const spec = closeSpecOf(target, scan, { record: resolution.record, isolates: dialectIsolates(cfg.home, cfg.env, args.transcript), capRepos: false });
    const sentOffset = fileState(loadSessionState(cfg.home, { repoKey: target.ledgerKey, sessionId: args.sessionId }), "main").sentOffset;
    const eof = spec.sizeCap === undefined ? args.size : Math.max(sentOffset, Math.min(args.size, spec.sizeCap.main ?? 0));
    const transcriptAgent = agentForTranscript(cfg.home, cfg.env, args.transcript);
    return closeSession({
        home: cfg.home,
        env: cfg.env,
        nodeVersion: cfg.nodeVersion,
        agentId: transcriptAgent === "unknown" ? args.agent : transcriptAgent,
        cwd: args.cwd,
        url: cfg.url,
        credential: args.credential,
        projectKey: spec.projectKey,
        redactionRoots: spec.redactionRoots,
        repoSlug: spec.repoSlug,
        sessionId: args.sessionId,
        transcriptPath: args.transcript,
        eof,
        seal: true,
        allowNeverCaptured: args.allowNeverCaptured,
        worktrees: spec.worktrees,
        ...(spec.sizeCap === undefined ? {} : { sizeCap: spec.sizeCap }),
        ...(spec.isolation === undefined ? {} : { isolation: spec.isolation }),
        asOfAt: args.at,
        requestTimeoutMs: cfg.requestTimeoutMs ?? REQUEST_TIMEOUT_MS,
        byWorker: true,
        heartbeat: args.heartbeat,
        ...(args.mayContinue === undefined ? {} : { mayContinue: args.mayContinue }),
    });
}
/**
 * THE SEAL, per target (plan item 2). The caller has delivered the firing and the fold says done. For each target whose main bytes are caught up:
 *   a. the file's size S; b. the log has no later line (a later line is a resume or a double firing: no seal here); c. the dialect (from the TRANSCRIPT's
 *   path, A8) says the growth `(firing.eof, S]` is not a conversation; d. `closeForSeal`.
 * Every guard failure is `null` (no seal; today's behaviour). Returns `null` when nothing was asked of the server, so the caller keeps the fold.
 */
async function sealPhase(args) {
    const { cfg, stem, read, results, resolution, credential, cwd, heartbeat } = args;
    const f = read.firing;
    const caughtUp = results.filter((r) => r.reason.kind === "caught-up");
    if (caughtUp.length === 0)
        return null;
    const size = fileSize(f.transcript);
    if (size === null)
        return null;
    const later = readFirings(cfg.home, stem, read.end);
    if (later.firings.length > 0 || later.blockedByNewer)
        return null;
    if (!sealGuardAllows(cfg, f.transcript, f.eof, size))
        return null;
    let requested = false;
    let refusedMs;
    const ended = [];
    for (const { target } of caughtUp) {
        // Its close ended in an earlier step of this firing, and nothing new was sent for it since.
        if (args.closes.ended().includes(target.ledgerKey))
            continue;
        const closed = await closeForSeal({
            cfg,
            target,
            resolution,
            sessionId: f.sid,
            transcript: f.transcript,
            size,
            at: f.at,
            cwd,
            agent: f.agent,
            credential,
            allowNeverCaptured: false,
            heartbeat,
        });
        // A refused target waits by itself: the ones after it are sealed now, and the SessionEnd line stays for it.
        const refusal = refusalHoldOf(closed);
        if (refusal !== null) {
            refusedMs = Math.min(refusedMs ?? Infinity, refusal);
            continue;
        }
        const step = sealOutcome(closed);
        if (step !== null && step.kind !== "sealed") {
            args.closes.remember(ended);
            return step;
        }
        ended.push(target.ledgerKey);
        if (step !== null)
            requested = true;
    }
    if (refusedMs !== undefined || args.waiting === true)
        args.closes.remember(ended);
    if (refusedMs !== undefined)
        return { kind: "later", retryAfterMs: refusedMs, refusalHeld: true };
    // An acknowledged seal put a request on the wire: it is reported as delivered with `requested`, so the worker paces it even after a `noop`.
    return requested ? { kind: "done", class: "delivered", requested: true } : null;
}
/**
 * `credential_ending` (plan §3.7): a 2xx carries where the credential stands (`X-Credential-Expires`). The worker remembers it in the SIDECAR (never
 * in `credentials.json`, which nothing but `auth` writes) and the next hook says so from 14 days before the end. Never throws.
 */
function noteExpiry(cfg, fingerprint, results) {
    try {
        const ok = [...results.map((r) => r.delivery), ...results.flatMap((r) => r.subagents.deliveries)].find((d) => d.kind === "attempted" && d.disposition === "ok" && d.credentialExpires != null);
        if (ok !== undefined && ok.kind === "attempted" && ok.credentialExpires != null) {
            noteCredentialExpiry(cfg.home, cfg.env, fingerprint, ok.credentialExpires, new Date());
        }
    }
    catch {
        // A sidecar that cannot be written costs one warning, not a delivery.
    }
}
/** `known` only when the hook had a REAL slug: a `local:` fallback must never become a target's sticky identity (C17 #13b). */
function knownOf(f) {
    if (f.keys === undefined || f.slug === undefined)
        return {};
    const slug = f.slug;
    return { known: { keys: { worktree: f.keys.worktree, consent: f.keys.consent }, slugOf: () => slug } };
}
/** Fold the per-target reasons (and the sub-agent deliveries) of one `deliverFiring` call into the step's decision. Pure. */
export function foldResults(results, leaveFailingSubagents = false) {
    const reasons = results.map((r) => r.reason.kind);
    if (reasons.includes("lock-lost"))
        return { kind: "lost" };
    const leave = leaveFailingSubagents && !reasons.includes("waits");
    const subagents = results.flatMap((r) => r.subagents.deliveries).filter((d) => !(leave && d.kind === "attempted" && d.disposition === "later"));
    // A sub-agent delivery that did not PROGRESS (the lock was lost, or its span could not be read or its ledger written) is not "done": the next firing's
    // main would seal a turn whose sub-agent bytes are still owed (plan §3.3). Folded like main's `not-progressed`, so it is counted toward the 3-throw skip.
    if (subagents.some((d) => d.kind === "nothing-to-send" && d.why === "lock-lost"))
        return { kind: "lost" };
    const subFatal = subagents.some((d) => d.kind === "attempted" && d.disposition === "fatal");
    if (reasons.includes("fatal") || subFatal)
        return { kind: "fatal", why: "rejected" };
    // The account has none of this session's repositories: all of it stays owed, as when the server can't be reached. One that it has goes on, and what waits
    // follows with the session's next hook or the idle drain.
    const every = [...results.map((r) => r.delivery), ...subagents];
    if (results.length > 0 && results.every((r) => [r.delivery, ...r.subagents.deliveries].some((d) => d.kind === "attempted" && d.held === true))) {
        return { kind: "later", held: results.map((r) => r.target.slug), ...(every.some((d) => d.kind === "attempted" && d.asked === true) ? { requested: true } : {}) };
    }
    // A sub-agent file the server has not approved is a RECORDED hold (its bytes stay owed), not a failure to back off from.
    const later = every.some((d) => d.kind === "attempted" && d.disposition === "later" && d.refusalHeld !== true && !isWaiting(d));
    const refusedMs = refusalHolds(every);
    // `more` on any delivery, main included: a `never` that skipped one range (too large, or refused to the last try) says so when bytes follow it.
    const more = reasons.includes("more-owed") || every.some((d) => d.kind === "attempted" && d.more === true);
    const goOn = every.some((d) => d.kind === "attempted" && d.disposition === "ok") ? { kind: "more" } : { kind: "more", skippedOnly: true };
    // A range refused by a 400 keeps this firing, but not its siblings: while one of them has more to send the step goes on at once, and the refused
    // range makes no request until it is due (`deliverChunk`).
    if (!later && refusedMs !== null)
        return more ? goOn : { kind: "later", retryAfterMs: refusedMs, refusalHeld: true };
    if (later) {
        // The server's `Retry-After`, the LARGEST one seen in this step (main or sub-agent): asking sooner re-sends a body of up to 8 MiB to the VM that just throttled us.
        const waits = every.flatMap((d) => (d.kind === "attempted" && d.disposition === "later" && d.refusalHeld !== true && d.retryAfterMs !== undefined ? [d.retryAfterMs] : []));
        return waits.length === 0 ? { kind: "later" } : { kind: "later", retryAfterMs: Math.max(...waits) };
    }
    // The server took it and our ledger couldn't be written: nothing moves on here, the next step would send the same bytes again.
    const unsaved = every.find((d) => d.kind === "attempted" && d.stuck !== undefined);
    if (unsaved?.kind === "attempted")
        return { kind: "threw", class: `not-progressed:${unsaved.stuck}` };
    // Before what can't be read: three throws skip the firing, and with it what still moves on.
    if (more)
        return goOn;
    const notProgressed = results.find((r) => r.reason.kind === "not-progressed");
    if (notProgressed !== undefined)
        return { kind: "threw", class: `not-progressed:${notProgressed.reason.why}` };
    const subStuck = subagents.find((d) => d.kind === "nothing-to-send" && (d.why === "read-failed" || d.why === "unwritable"));
    if (subStuck !== undefined && subStuck.kind === "nothing-to-send")
        return { kind: "threw", class: `not-progressed:sub-${subStuck.why}` };
    // Nothing was attempted anywhere (main or sub-agent) => this firing delivered nothing new.
    const attempted = every.some((d) => d.kind === "attempted" && d.held !== true);
    if (reasons.length > 0 && reasons.every((kind) => kind === "held"))
        return { kind: "done", class: "held", ...(attempted ? { requested: true } : {}) };
    if (!attempted)
        return { kind: "done", class: "noop" };
    return { kind: "done", class: "delivered" };
}
/** A safety bound, not a limit anyone should meet: a firing is consumed or the loop stops, so it is finite. */
const MAX_REPLAY_STEPS = 100_000;
/**
 * U5b — REPLAY A SESSION'S WHOLE LOG UNDER A LOCK THE CALLER ALREADY HOLDS (`finalize`, `backfill`). The same `stepUnderLock` the worker
 * runs, so promotion has one call site, looped until the log is empty. `finalize` and `backfill` call it BEFORE they read the spool union or
 * decide whether the session exists: after U6 the hook no longer promotes or writes the state file, so without this a one-shot's pending
 * commit line would miss the sealing request, and `--session` would call a session the worker has not reached "unknown".
 *
 * `clean`: nothing is owed. This includes a firing of ANOTHER identity (`foreign`): that worker's credential is not ours to use, and the bytes
 * it covers are sent by the close itself, which drains from `sentOffset` to the end of the file.
 * `stopped`: anything that left a firing of OUR identity unconsumed (`later`, `fatal`, `threw`, `lost`) or a line of a NEWER build this one
 * cannot read. The caller reports it and sends no `final`: sealing would strand what the stopped firing still owes.
 */
export async function replayAllUnderLock(cfg, sessionId, held) {
    const stem = sessionFileStem(sessionId);
    for (let steps = 0; steps < MAX_REPLAY_STEPS; steps += 1) {
        const step = await stepUnderLock(cfg, stem, held, false);
        switch (step.kind) {
            case "idle":
            case "foreign":
                return { kind: "clean", steps };
            case "done":
            case "more":
                continue;
            default:
                return { kind: "stopped", step };
        }
    }
    return { kind: "stopped", step: { kind: "threw", class: "replay-bound", elapsedMs: 0 } };
}
//# sourceMappingURL=replay.js.map