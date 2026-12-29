/**
 * `vibecommit finalize` — the CALLER asserts a session is over (`TODOS[146]`, VD decision 5).
 *
 * ## ⛔ THE DEFECT, AND WHY THE ANSWER IS A VERB
 *
 * The server holds the last turn of a delta as a tentative tail, because a chunk boundary is not a turn
 * boundary, and seals a turn when a following prompt opens the next one — or when the caller says the session is
 * over. A session that is never followed by another prompt (a one-shot `claude -p`, the last turn of any session
 * that is not resumed) seals NOTHING without that: no capture, no turn, no commit edge, however many commits it made.
 *
 * Since the last-turn seal release the upload worker says it for a session whose end hook fired: `SessionEnd` says
 * THIS process wrote its last record (its `reason` is `"other"` whether or not a resume follows, so the seal never
 * reads it; it reads the log and the bytes that grew after the hook instead), and the worker's seal phase and idle
 * drain call `closeSession`, the code below. This verb remains for what they cannot reach: a session killed outright
 * (no end hook fires), and a script that wants a confirmed exit code. A script that just ran `claude -p` still knows it is done.
 *
 * This verb sends that assertion as `X-Session-Final: 1` on the session's MAIN stream and keeps what the
 * server answers: `sealed` (the last turn is now recorded), `already` (nothing was left open — a repeat is
 * a no-op), or silence (an older server, which ignores the header). ⛔ Silence is NOT success, and has its
 * own exit code: a script must be able to separate a close that was confirmed from a delivery that merely hoped.
 *
 * ## What it reuses, and why it is not a second pipeline
 *
 * The same consent gate, credential, spool, pending-promotion and rewrite-spool as a `Stop` hook, so a
 * commit the hook was holding rides THIS request and binds on the turn it seals. Sub-agent streams go
 * FIRST: the server folds them into the parent turn when it seals it, so sealing before they arrive would
 * seal a poorer turn.
 *
 * ## What it refuses to do
 *
 * - Guess. `--latest` closes the ONE session that delivered in the last 24 hours and lists them when there
 *   are several — the attribution ladder's rule: ambiguity is named, never picked.
 * - Touch a session this repo never captured, or one still being written (`--force` overrides the second:
 *   closing a live session seals a turn that is not complete, and a later resume opens a new turn rather
 *   than extending it).
 * - Read anywhere but the agent's own transcript root (`admitsTranscript`, the same confinement as a hook).
 */
import { rerunLine } from "../args.js";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { findPiSession } from "../agents/pi.js";
import { AmbiguousCodexSession, findCodexRollout } from "../agents/codex_cli.js";
import { DEFAULT_AGENT_ID, admitsTranscript, agentForTranscript, dialectFor, transcriptRoots } from "../agents/registry.js";
import { BACKFILL, COMMANDS, CREDENTIAL, ERRORS, FINALIZE, REJECTED, relativeAge } from "../copy/index.js";
import { renderVerbHelp } from "../verb_help.js";
import { grantsUnreadable, hasAnyConsent, isCaptureAllowed, normalizeSlug, unreadableGrantsDeny } from "../consent.js";
import { authCommandFor, channelCommand, connectCommandFor } from "../install.js";
import { envCredentialToken, loadCredential, readSecretFile } from "../credential.js";
import { deletedPath, isErased, readErased } from "../erased_list.js";
import { EXIT } from "../exit.js";
import { onceRepoSlug, onceStrictRepoSlug } from "../git.js";
import { confinementRoots, fileSize, sendTimeoutMs, wait } from "../hooks/entry.js";
import { terminalSafe } from "../printable.js";
import { deletedAs } from "../deleted_copies.js";
import { isDeletedFromLocal, isFromLocal, takeOffDeleted } from "../locals_first.js";
import { deleteDue, switchesToCloud, wasLocalOnce } from "../mode.js";
import { promptsIn, recordedTo, timesOf, typedFrom } from "../typed_prompts.js";
import { STALE_MARGIN_MS, claimSessionWriter } from "../hooks/fire_lock.js";
import { firingSessions, readFirings } from "../firing.js";
import { recordedAccount, uploadIdentity } from "../upload_account.js";
import { REQUEST_TIMEOUT_MS, replayAllUnderLock, waitsForAccount } from "../replay.js";
import { FOLDER_REPOSITORY_FORBIDDEN } from "../policy.js";
import { loadTargetRecord, LockLostError, dialectIsolates, onlyWorkTree, resolveTargets, stopKeyOf, stopTarget } from "../session_targets.js";
import { ANTIGRAVITY_APPS, antigravityRoot, antigravityTranscript, credentialsPath, repoSessionsDir, sessionStatePath } from "../paths.js";
import { ingestUrl } from "../post.js";
import { resolveProjectKeys } from "../project.js";
import { loadSessionState, openTailForRepo, stuckForRepo } from "../state.js";
import { renderErrorBlock, tildePath, wrap } from "../term.js";
import { notAGitRepoBlock, writeFailure, writeLines } from "./context.js";
import { askAboutHeld, turnOnThere, waitingNames } from "./held.js";
import { credentialProblem } from "./credential_problem.js";
import { SEND_BUDGET_MS, closeSession, closeSpecOf, observedIsolation, subagentSizes } from "../close_session.js";
/** A transcript modified this recently is a session still being written. */
export const STILL_WRITING_MS = 5_000;
// U6b (found by U8's C26): the check reads a FRESH `ctx.now()`. It used the `nowMs` taken when the verb started, BEFORE the wait for the session's writer
// lock, so after a 150 s wait behind a killed worker's lock a transcript minutes old was refused as 'changed a moment ago'.
/** `--latest` considers sessions that delivered inside this window. */
const LATEST_WINDOW_MS = 24 * 60 * 60 * 1000;
/** The id becomes a filename component; keep it to what a session id is. */
const SESSION_ID = /^[A-Za-z0-9._-]{1,128}$/;
function parseArgs(argv) {
    let session = null;
    let latest = false;
    let force = false;
    for (let i = 0; i < argv.length; i += 1) {
        const a = argv[i];
        if (a === "--latest")
            latest = true;
        else if (a === "--force")
            force = true;
        else if (a === "--session") {
            const v = argv[i + 1];
            if (v === undefined)
                return null;
            session = v;
            i += 1;
        }
        else if (a.startsWith("--session="))
            session = a.slice("--session=".length);
        else
            return null;
    }
    // Plain `finalize` (no option) is allowed (screen 4.18). `--session` with `--latest` is refused, and `--force` needs a target: a bare
    // `finalize --force` would close the one candidate without naming it, past the `stillWriting` guard (native Eng voice E5).
    if (session !== null && latest)
        return null;
    if (force && session === null && !latest)
        return null;
    return { session, latest, force };
}
/**
 * How long the verb waits for another writer of the same session before it says so and stops. The upload worker can hold a session for one
 * IN-FLIGHT REQUEST (`REQUEST_TIMEOUT_MS`), and yields between deltas only by sleeping longer than the 20 ms poll, so the wait must outlast a
 * request or `finalize` would give up on exactly the session the worker is busy with. (It was 30 s when the longest holder was a hook.)
 */
const WRITER_WAIT_MS = REQUEST_TIMEOUT_MS + 30_000;
/** How often the verb re-stamps the session lock it holds, from a timer (F4): well inside `holderStaleMs()`. */
export const LOCK_BEAT_MS = 15_000;
/**
 * ⛔ HOW LONG THE VERB'S WRITER LOCK MAY SIT UNTOUCHED before another writer may take it from a holder presumed dead (C25).
 *
 * The verb HEARTBEATS the lock (`FireClaim.refresh`, same nonce) before every request, every delegated file, every target and every
 * root the resolver names, so what matters is the LONGEST GAP between two heartbeats, not the length of the job. That gap is one
 * request (`sendTimeoutMs(SEND_BUDGET_MS, 0)` = 36 s at most) or one root's naming (a few git calls at 5 s each, one ssh at 2 s),
 * plus the local read, redaction and compression of one delta: well under a minute. The bound is TWICE the request gap plus the
 * hook margin (76 s): slack for a slow disk without leaving a dead holder's lock in the way for long. It is stamped into the lock
 * (C18 #2), so a hook contender honours it instead of its own seven seconds, and `fire_lock.ts` caps it at ten minutes whatever
 * a file claims. It used to be the whole send budget plus the margin (62 s) with NO heartbeat, so a session that took longer than
 * that, a long backfill of a large transcript, was reclaimed while its holder was still sending, and two writers ran at once.
 */
function holderStaleMs() {
    return 2 * (sendTimeoutMs(SEND_BUDGET_MS, 0) + STALE_MARGIN_MS);
}
/** Resolver calls one `finalize` makes while discovery is still moving (each reads a bounded window). */
/**
 * A SAFETY bound on the interactive resolver loop, not a limit anyone should meet (C18 #11). The loop ends when discovery is settled or
 * a round changes nothing the resolver keeps; every round either advances a scan cursor, resolves a root, or counts a bounded failure,
 * so it is finite. A fixed 16 meant a transcript naming more than 128 repositories returned unsettled and uploaded only some targets.
 */
const RESOLVE_ROUNDS_MAX = 100_000;
/**
 * U5b — TAKE THE SESSION'S ONE WRITER LOCK, THEN REPLAY ITS UNCONSUMED FIRINGS under it. Shared by `finalize` and `backfill`, and called BEFORE
 * either reads the spool union or asks whether the session exists: after U6 the hook records a firing and writes nothing else, so a one-shot
 * session's pending commit line is promoted, and its state file created, only by a replay. The release goes into `releases` either way.
 *
 * `busy`: another writer held the session for the whole wait. `replay-stopped`: a firing was left unconsumed (see `replayAllUnderLock`), and
 * the caller must report it and send NO `final`. `replay` absent: nothing is replayed (no usable credential or ingest address yet; the caller
 * answers that its own way).
 */
export async function takeSessionLock(env, sessionId, releases, replay) {
    const claim = await claimSessionWriter(env.home, sessionId, {
        staleAfterMs: holderStaleMs(),
        deadlineAtMs: Date.now() + WRITER_WAIT_MS,
        wait,
    });
    if (claim === null)
        return { kind: "busy" };
    // ⛔ U6b (F4): A TIMER BEAT FOR THE WHOLE TIME THE VERB HOLDS THE LOCK. The replay's requests run up to `REQUEST_TIMEOUT_MS` (120 s) and
    // `replayAllUnderLock` beats only between requests, while this lock's stale bound is `holderStaleMs()` (76 s): the worker could reclaim the session
    // under a live holder and re-send the same span under a second seq. The beat is cleared with the release.
    const beat = setInterval(() => claim.refresh(), LOCK_BEAT_MS);
    beat.unref();
    releases.push(() => {
        clearInterval(beat);
        claim.release();
    });
    if (replay !== undefined) {
        const replayed = await replayAllUnderLock(replay, sessionId, claim);
        if (replayed.kind === "stopped")
            return replayed.step.kind === "lost" ? { kind: "busy" } : { kind: "replay-stopped", step: replayed.step };
    }
    return { kind: "held", held: { refresh: () => claim.refresh() } };
}
/**
 * Take the session's one writer lock (O5) and resolve every target the session names, as a session that is OVER (`end` mode, the
 * only mode that may decide a folder target). The lock is released by the caller's `releases`, after the sends. Shared by
 * `finalize` and `backfill`: one resolver loop, so a session is judged the same whichever verb closes it.
 * `busy`: another writer held the session for the whole wait.
 */
export async function resolveSessionTargets(env, sessionId, transcriptPath, known, releases, options = {}) {
    let held = options.held;
    if (held === undefined) {
        const taken = await takeSessionLock(env, sessionId, releases, options.replay);
        if (taken.kind !== "held")
            return taken;
        held = taken.held;
    }
    const lock = held;
    const heartbeat = () => lock.refresh();
    const base = {
        home: env.home,
        env: env.env,
        sessionId,
        transcriptPath,
        turnEndCwd: env.turnEndCwd,
        mode: "end",
        nowMs: env.nowMs,
        heartbeat,
        ...(known === null ? {} : { known }),
    };
    // Each call reads one bounded window AND resolves at most a bounded number of roots, so a fully-scanned transcript can still have
    // a queue of unresolved roots (the granted repo may be the last of twenty). Keep going until discovery is SETTLED, and stop
    // only when a call changed nothing the resolver keeps: not the cursors, not the queue, not the roots, not the failure counts.
    //
    // ⛔ The queue's ORDER is not progress (C21 iv): failed roots rotate to the back, so a round in which every tried root fails again
    // changes only the order. `unresolved` is compared as a SET, and a root's failure counts once per invocation (`counted`), so each
    // round either moves a cursor, resolves a root, counts a NEW failure, or the loop stops. The record keeps its rotated order.
    // A commit that couldn't be listed (`unlisted`) makes the next round read the same part again, a few times: each of these tries is progress, or the rest of a long session
    // would never be read, and its copies would be closed without it. Once all of it is read, that commit is left to a later run.
    const progress = (r) => JSON.stringify([
        r.record.scan,
        [...r.record.unresolved].sort(),
        Object.keys(r.record.roots),
        r.record.failures,
        r.record.oversize,
        r.targets.length,
        r.record.unlisted,
    ]);
    const counted = new Set();
    const round0 = { ...base, countedThisInvocation: counted };
    let res;
    try {
        res = resolveTargets(round0);
        for (let round = 1; round < RESOLVE_ROUNDS_MAX && !res.exhausted; round += 1) {
            if (!heartbeat())
                return { kind: "busy" };
            const next = resolveTargets(round0);
            const same = progress(next) === progress(res);
            res = next;
            if (same)
                break;
        }
    }
    catch (error) {
        // C25: the lock was lost while naming a root, before the resolver wrote anything. Another writer has the session: stop.
        if (error instanceof LockLostError)
            return { kind: "busy" };
        throw error;
    }
    const record = res.record;
    const isolates = dialectIsolates(env.home, env.env, transcriptPath);
    const targets = res.targets.filter((target) => record.stopped[stopKeyOf(target)] === undefined);
    return {
        kind: "ok",
        targets,
        unscannedSubagents: dialectFor(agentForTranscript(env.home, env.env, transcriptPath)).delegatedTranscripts === "parent-link",
        scan: Object.fromEntries(Object.entries(record.scan).map(([fileKey, cursor]) => [fileKey, cursor.offset])),
        record,
        isolates,
        capRepos: isolates,
        heartbeat,
    };
}
/**
 * 0.17.4 (P6 ruling): the credential faults that mean `~/.vibecommit` ITSELF could not be read: closed, unchecked, or not a folder (ENOTDIR
 * from the file's lstat after the folder's stat succeeded). Exactly these: a fault of the FILE (refused, not a file, form, any other read
 * error) does not explain why the consent read failed.
 */
export function folderFault(load) {
    return load.cause === "folder-closed" || load.cause === "folder-unchecked" || (load.cause === "read-failed" && load.code === "ENOTDIR");
}
/**
 * 0.17.4 r1 rv174-2 (P7 FINAL; P6's code): a folder fault while VIBECOMMIT_TOKEN is the credential in use. The fault is this repository's
 * consent (grants.json, projects.json and the folder grants all live in ~/.vibecommit); the fixes are 0.17.3's for the same cause.
 */
function stateFolderBlock(folder) {
    const base = { kind: "bad", code: "CREDENTIAL_FOLDER_UNREADABLE", what: FINALIZE.stateFolderWhat };
    switch (folder.cause) {
        case "folder-closed":
            return { ...base, why: [FINALIZE.stateFolderClosedWhy], fixLabel: CREDENTIAL.folderClosedFix, fixes: [COMMANDS.chmodDirectory] };
        case "folder-unchecked":
            return { ...base, why: [FINALIZE.stateFolderUncheckedWhy], fixLabel: CREDENTIAL.folderUncheckedFix };
        default:
            // read-failed ENOTDIR (folderFault's third case): something other than a folder is at ~/.vibecommit.
            return { ...base, why: [FINALIZE.stateFolderNotAFolderWhy], fixLabel: CREDENTIAL.notAFileFix };
    }
}
export async function finalize(ctx, argv, other) {
    const releases = [];
    try {
        return await finalizeBody(ctx, argv, releases, other);
    }
    finally {
        for (const release of releases) {
            try {
                release();
            }
            catch {
                // A lock that cannot be released ages out by itself.
            }
        }
    }
}
async function finalizeBody(ctx, argv, releases, other) {
    // `TODOS[184]`. Check-first, before `parseArgs`/anything else — the ONE change this ticket makes to
    // `finalize`. Reads and writes nothing; every other line below (`parseArgs`, session resolution, the
    // seal call, the drain loop, every exit code and receipt string) is byte-identical to 0.4.4 for any
    // `argv` that does not literally contain `--help`/`-h` (pinned by T10's differential).
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "finalize"; // an identifier, not a literal, at the writer: `copy-inline-literals` follows argument positions
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    const args = parseArgs(argv);
    if (args === null) {
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "FINALIZE_NEEDS_TARGET",
            what: FINALIZE.needTarget,
            why: [],
            fixLabel: FINALIZE.needTargetFix,
            fixes: [FINALIZE.commandSessionAny, COMMANDS.finalizeLatest].map((fix) => channelCommand(ctx.env, ctx.selfPath, fix)),
        }, ctx.colour));
        return EXIT.usage;
    }
    const nowMs = ctx.now().getTime();
    /** 0.17.8 (P11): several Codex rollouts carry the id. Nothing is picked and nothing is sent. */
    const ambiguousSession = (sessionId, count) => {
        writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code: "FINALIZE_AMBIGUOUS_SESSION", what: FINALIZE.ambiguousSession(sessionId, count), why: [FINALIZE.ambiguousSessionWhy] }, ctx.colour));
        return EXIT.usage;
    };
    const stillWriting = (sessionId) => {
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "FINALIZE_STILL_WRITING",
            what: FINALIZE.stillWriting,
            why: [],
            fixLabel: FINALIZE.stillWritingFix,
            fixes: [channelCommand(ctx.env, ctx.selfPath, FINALIZE.commandSessionForce(sessionId))],
        }, ctx.colour));
        return EXIT.usage;
    };
    // ANY-FOLDER (A-T3): at the three places this verb used to refuse because the folder it ran in is not the session's repo, a
    // `--session <id>` whose transcript exists is resolved by the SAME resolver the hook uses. Only `--session`: `--latest` names a
    // session through THIS repo's ledgers, so it has nothing to look up elsewhere. No targets (or no transcript) leaves the
    // ORIGINAL refusal and its exit code exactly as they were.
    // C25: the heartbeat of the session lock `resolveSessionTargets` took, handed to every `closeSession`. Absent only when no resolver
    // ran (a plain in-repo close of a session picked by `--latest`), which holds no session lock to keep.
    let heartbeat;
    // U5b: the session's lock when it was taken EARLY (before the state-file check, so a replay can create the state file). Every later
    // `resolveSessionTargets` for the same session resolves under it instead of claiming a second time (a lock is not re-entrant).
    let held;
    /** What the session's recorded firings are replayed with; `undefined` when there is no usable credential or ingest address yet (the verb answers that its own way, below, with its own exit code). */
    const replayConfig = () => {
        const replayUrl = ingestUrl(ctx.env);
        if (replayUrl === null || loadCredential({ env: ctx.env, home: ctx.home }).kind !== "ok")
            return undefined;
        return { home: ctx.home, env: ctx.env, nodeVersion: ctx.nodeVersion, identity: uploadIdentity(ctx.home, { url: replayUrl, env: ctx.env }), url: replayUrl };
    };
    const prepareAnyFolder = async () => {
        if (args.session === null || !SESSION_ID.test(args.session))
            return { kind: "none" };
        const sessionId = args.session;
        // ⛔ NOTHING IS READ FOR A MACHINE THAT HAS GRANTED NOTHING (C18 #5): the resolver reads the transcript for evidence, so the same
        // gate the hook has comes first, before any transcript is looked for or opened and before any state is written.
        if (!hasAnyConsent(ctx.home))
            return { kind: "none" };
        let transcriptPath;
        try {
            transcriptPath = findTranscript(ctx.home, ctx.env, sessionId);
        }
        catch (err) {
            if (err instanceof AmbiguousCodexSession)
                return { kind: "ambiguous", sessionId, count: err.count };
            throw err;
        }
        if (transcriptPath === null)
            return { kind: "none" };
        try {
            if (!args.force && ctx.now().getTime() - statSync(transcriptPath).mtimeMs < STILL_WRITING_MS)
                return { kind: "still-writing", sessionId };
        }
        catch {
            return { kind: "none" };
        }
        const eof = fileSize(transcriptPath);
        if (eof === null)
            return { kind: "none" };
        // ⛔ `turnEndCwd` is NULL (C18 #1): the CLI's cwd is where the person TYPED this, not where the session ended. Passing it made
        // `finalize --session S` run inside granted repo B create a B target for a session that never touched B. Which repos a session
        // belongs to comes from the session's own records only; the cwd repo's own close is the ledger-gated branch below.
        const replay = replayConfig();
        const waits = replay === undefined ? null : waitsForAccount(replay, sessionId);
        if (waits !== null)
            return { kind: "other-account", sessionId, account: waits };
        const subagentsAtStart = subagentSizes(ctx.home, ctx.env, transcriptPath);
        const resolved = await resolveSessionTargets({ home: ctx.home, env: ctx.env, nowMs: ctx.now().getTime(), turnEndCwd: null }, sessionId, transcriptPath, null, releases, {
            ...(replay === undefined ? {} : { replay }),
            ...(held === undefined ? {} : { held }),
        });
        if (resolved.kind === "busy")
            return { kind: "busy" };
        if (resolved.kind === "replay-stopped")
            return { kind: "replay-stopped", step: resolved.step };
        heartbeat = resolved.heartbeat;
        if (resolved.targets.length === 0)
            return { kind: "none" };
        return { kind: "ready", sessionId, transcriptPath, eof, subagentsAtStart, specs: resolved.targets.map((target) => closeSpecOf(target, resolved.scan, resolved)) };
    };
    /** `heldIn`: this session's repositories aren't in the account (`holds.ts`). Running it again helps only after that has changed. */
    const notDeliveredBlock = (again, heldIn = null) => {
        const its = heldIn === null ? [] : (loadTargetRecord(ctx.home, heldIn)?.targets ?? []).map(({ slug }) => normalizeSlug(slug));
        const names = heldIn === null ? [] : waitingNames(ctx.home).filter((name) => its.includes(name));
        const [why, fixLabel, first] = names.length === 0 ? [[], FINALIZE.retryFix, []] : [[FINALIZE.notInAccount(names.map((name) => terminalSafe(name)).join(", "), names.length)], FINALIZE.notInAccountFix(names.length), [turnOnThere(ctx, names)]];
        writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code: "DELIVERY_FAILED", what: FINALIZE.notDelivered, why, fixLabel, fixes: [...first, channelCommand(ctx.env, ctx.selfPath, again)] }, ctx.colour));
        return EXIT.failure;
    };
    const busyBlock = (heldIn = null) => notDeliveredBlock(args.session === null ? FINALIZE.commandSessionAny : FINALIZE.commandSession(args.session), heldIn);
    /** U5b: a recorded firing could not be replayed, so NOTHING is sealed: the firings after it still owe their pending lines. */
    // capture 0.17.5 A2 (P7 FINAL; P6: L26 allows it): a rejected VIBECOMMIT_TOKEN is fixed by the variable, never by `auth` (whose file the
    // variable shadows). `envCredentialToken` is the predicate `loadCredential` itself chooses the variable by.
    const rejectedFix = () => envCredentialToken(ctx.env) !== null
        ? { fixLabel: REJECTED.fixLabelEnv, fixes: [COMMANDS.unsetToken] }
        : { fixLabel: FINALIZE.credentialStoppedFix, fixes: [authCommandFor(ctx.env, ctx.selfPath)] };
    /**
     * The session waits for another account this machine was signed in to. ⛔ NOTHING IS SENT: `backfill` is the one command that gives a
     * session to the account signed in now, because there a person chose it.
     */
    const otherAccountBlock = (sessionId, account) => {
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "FINALIZE_OTHER_ACCOUNT",
            what: FINALIZE.otherAccount(sessionId, account),
            why: [FINALIZE.otherAccountWhy(recordedAccount(ctx.home))],
            fixLabel: FINALIZE.otherAccountFix,
            fixes: [channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)],
        }, ctx.colour));
        return EXIT.failure;
    };
    const replayStoppedBlock = (step, session = args.session) => {
        // `account-changed` here is a credential that is not the one saved with the account on record. A new one ends that too.
        if (step.kind === "fatal" && (step.why === "rejected" || step.why === "account-changed")) {
            writeLines(ctx.stderr, renderErrorBlock({
                kind: "bad",
                code: step.why === "rejected" ? "CREDENTIAL_REJECTED" : "FINALIZE_OTHER_ACCOUNT",
                what: FINALIZE.credentialStopped,
                why: [],
                ...rejectedFix(),
            }, ctx.colour));
            return EXIT.failure;
        }
        return busyBlock(step.kind === "later" && step.held !== undefined ? session : null);
    };
    const refuseAnyFolder = (prepared) => {
        if (prepared.kind === "still-writing")
            return stillWriting(prepared.sessionId);
        if (prepared.kind === "ambiguous")
            return ambiguousSession(prepared.sessionId, prepared.count);
        if (prepared.kind === "busy")
            return busyBlock();
        if (prepared.kind === "replay-stopped")
            return replayStoppedBlock(prepared.step);
        if (prepared.kind === "other-account")
            return otherAccountBlock(prepared.sessionId, prepared.account);
        return null;
    };
    const erasedLine = (sessionId) => {
        writeLines(ctx.stdout, wrap(FINALIZE.erased(sessionId), 2));
        return EXIT.ok;
    };
    if (args.session !== null && isErased(ctx.home, args.session))
        return erasedLine(args.session);
    let anyFolder = { kind: "none" };
    const keys = resolveProjectKeys(ctx.cwd);
    if (keys === null) {
        anyFolder = await prepareAnyFolder();
        const refused = refuseAnyFolder(anyFolder);
        if (refused !== null)
            return refused;
        if (anyFolder.kind !== "ready") {
            writeFailure(ctx, notAGitRepoBlock(ctx));
            return EXIT.failure;
        }
    }
    const projectKey = keys === null ? null : keys.worktree;
    const slugOf = projectKey === null ? null : onceRepoSlug(projectKey);
    if (keys !== null && slugOf !== null && !isCaptureAllowed(ctx.home, keys, slugOf)) {
        anyFolder = await prepareAnyFolder();
        const refused = refuseAnyFolder(anyFolder);
        if (refused !== null)
            return refused;
        if (anyFolder.kind !== "ready") {
            // 0.17.4 (P6 ruling): when this repo's consent could not be READ, "not connected" is false. First the folder: if reading the
            // credential file says `~/.vibecommit` itself is closed, unchecked or not a folder, every read in it failed, consent's included, so
            // its block (the same call as below, the same fix) names the real fault. Then an unreadable grants.json that denies this repo by
            // isCaptureAllowed's own rule. Otherwise the consent was readable, and NOT_CONNECTED is true.
            // r1 rv174-2 (P6): the folder is classified by reading the FILE (`readSecretFile`), never through `loadCredential`, which returns
            // VIBECOMMIT_TOKEN without touching the folder: an env token must not hide a folder every consent read failed in.
            const folder = readSecretFile(ctx.home, credentialsPath(ctx.home));
            if (folder.kind === "unreadable" && folderFault(folder)) {
                // With VIBECOMMIT_TOKEN in use (item 1's shared helper: a blank one counts as unset) the credential WAS read, so the 0.17.3 folder
                // blocks ("…so the credential was not read.") are false; the fault is the consent (P7 FINAL, rv174-2). Without it, 0.17.3's blocks.
                writeLines(ctx.stderr, envCredentialToken(ctx.env) !== null
                    ? renderErrorBlock(stateFolderBlock(folder), ctx.colour)
                    : credentialProblem(folder, ctx.colour, authCommandFor(ctx.env, ctx.selfPath)));
                return EXIT.notConnected;
            }
            if (grantsUnreadable(ctx.home) && unreadableGrantsDeny(normalizeSlug(slugOf()))) {
                const finalizeVerb = "finalize"; // an identifier, not a literal, at the writer (`copy-inline-literals`)
                writeLines(ctx.stderr, renderErrorBlock({
                    kind: "bad",
                    code: "GRANTS_UNREADABLE",
                    what: FINALIZE.grantsUnreadableWhat,
                    why: [FINALIZE.grantsUnreadableWhy],
                    fixLabel: BACKFILL.grantsUnreadableFixLabel,
                    // 0.17.5 item 5e (P6 scope): the command as typed, its target and `--force` included (`rerunLine`). Plain `finalize` picks
                    // its own session, so after `--session S` it could close a different one. `--session <id>` when a typed token is not shell-safe
                    // (the session id is not checked yet here).
                    fixes: [channelCommand(ctx.env, ctx.selfPath, rerunLine(finalizeVerb, argv, FINALIZE.commandSessionAny))],
                }, ctx.colour));
                return EXIT.notConnected;
            }
            // "This repository is not allowed to be captured": the repo's own consent, not the machine's credential.
            writeLines(ctx.stderr, renderErrorBlock({
                kind: "bad",
                code: "NOT_CONNECTED",
                what: ERRORS.notConnected,
                why: [],
                fixLabel: ERRORS.notConnectedFix,
                fixes: [connectCommandFor(ctx.env, ctx.selfPath)],
            }, ctx.colour));
            return EXIT.notConnected;
        }
    }
    const load = loadCredential({ env: ctx.env, home: ctx.home });
    if (load.kind !== "ok") {
        // PR 7 (Q1): a credential that is PRESENT but unusable gets the precise block `status`, `connect` and `backfill` print
        // (the exit stays 3); no credential at all is `NO_CREDENTIAL`. A credential the SERVER rejects loads `ok` and reaches the
        // send, so it is not here — and no local "known rejected" check is added (that would turn exit 1 into exit 3).
        writeLines(ctx.stderr, load.kind === "absent"
            ? renderErrorBlock({
                kind: "bad",
                code: "NO_CREDENTIAL",
                what: BACKFILL.notConnectedWhat,
                why: [],
                fixLabel: BACKFILL.notConnectedFixLabel,
                fixes: [connectCommandFor(ctx.env, ctx.selfPath)],
            }, ctx.colour)
            : credentialProblem(load, ctx.colour, authCommandFor(ctx.env, ctx.selfPath)));
        return EXIT.notConnected;
    }
    const url = ingestUrl(ctx.env);
    if (url === null) {
        writeLines(ctx.stderr, ingestUrlUnavailableBlock(ctx));
        return EXIT.failure;
    }
    await askAboutHeld(ctx);
    // ── Which session. ──
    let sessionId;
    // By its ID or from the list. One that this command picks by itself, nobody named.
    let isNamed = args.session !== null && other === undefined;
    let transcriptPath;
    let eof;
    // Before the reading that sets how far each file may go (`CloseSessionInput.subagentsAtStart`).
    let subagentsAtStart;
    let specs;
    if (anyFolder.kind === "ready") {
        ({ sessionId, transcriptPath, eof, subagentsAtStart, specs } = anyFolder);
    }
    else {
        // Here the cwd IS an allowed repo (the two gates above passed), so `keys`, `projectKey` and `slugOf` exist.
        if (keys === null || projectKey === null || slugOf === null)
            return EXIT.failure;
        if (args.session !== null) {
            if (!SESSION_ID.test(args.session)) {
                writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code: "FINALIZE_BAD_SESSION_ID", what: FINALIZE.badSessionId, why: [] }, ctx.colour));
                return EXIT.usage;
            }
            sessionId = args.session;
        }
        else {
            // Plain `finalize` (no option) takes its candidates from `status`'s own rules and never offers the session it runs inside (ENG-35).
            // `--latest` keeps its own set, as it always has.
            const recent = args.latest ? recentSessions(ctx.home, projectKey, nowMs) : plainCandidates(ctx.home, ctx.env, projectKey, nowMs);
            if (recent.length === 0) {
                writeLines(ctx.stderr, renderErrorBlock({
                    kind: "bad",
                    code: "FINALIZE_NO_RECENT_SESSION",
                    what: FINALIZE.noRecentSession,
                    why: [],
                    fixLabel: FINALIZE.noRecentSessionFix,
                    fixes: [channelCommand(ctx.env, ctx.selfPath, FINALIZE.commandSessionAny)],
                }, ctx.colour));
                return EXIT.usage;
            }
            // CLI UX PR-B round prb1 #1 (ENG-31): the list is a question, so it needs a terminal on stdout as well as stdin. A piped stdout
            // takes the several-sessions block below, with its own what and why, and writes no question.
            const outputPiped = !args.latest && ctx.stdinIsTty && ctx.stdout.isTTY !== true;
            const [repoKey, slug] = [projectKey, slugOf()];
            const { staysHere } = recent.length > 1 ? await import("../history_first.js") : { staysHere: null };
            const stays = recent.filter(({ id }) => {
                try {
                    const transcript = staysHere === null ? null : findTranscript(ctx.home, ctx.env, id);
                    return transcript !== null && staysHere({ home: ctx.home, env: ctx.env, url, credential: load.credential, sessionId: id, transcript, agent: agentForTranscript(ctx.home, ctx.env, transcript), targets: [{ kind: "repo", ledgerKey: repoKey, slug }] });
                }
                catch {
                    // Nobody can say. Its command would not find it either.
                    return false;
                }
            });
            const as = new Map(stays.map((one) => [one, deletedOf(ctx, one.id)]));
            const [deleted, copies, unknown] = ["itself", "copy", "unknown"].map((kind) => stays.filter((one) => as.get(one) === kind));
            const isWaiting = deleteDue(ctx.home) !== null;
            const local = stays.length - deleted.length - copies.length - unknown.length;
            if (recent.length > 1 && !args.latest && ctx.stdinIsTty && !outputPiped) {
                // Screen 4.18: the list, and one number closes that session. The rest of the verb is the same as `--session <id>`.
                const chosen = await chooseSession(ctx, recent, nowMs, (one) => (unknown.includes(one) ? FINALIZE.pickUnknown : deleted.includes(one) ? FINALIZE.pickDeleted(isWaiting) : copies.includes(one) ? FINALIZE.pickDeletedCopy(isWaiting) : stays.includes(one) ? FINALIZE.pickLocal : null));
                if (typeof chosen === "number")
                    return chosen;
                sessionId = chosen.id;
                isNamed = true;
            }
            else if (recent.length > 1) {
                const named = recent.filter((one) => !stays.includes(one));
                // Several and no terminal (or `--latest`, which never lists): the same block, with a runnable line per candidate (DX-18) for the
                // plain verb. `--latest` keeps its placeholder, as it always has.
                writeLines(ctx.stderr, renderErrorBlock({
                    kind: "bad",
                    code: "FINALIZE_SEVERAL_RECENT",
                    what: outputPiped ? FINALIZE.outputNotTerminalWhat : FINALIZE.severalRecent,
                    why: [...(outputPiped ? [FINALIZE.outputNotTerminalWhy] : []), ...named.map((r) => FINALIZE.recentRow(r.id, Math.round((nowMs - r.at) / 60000))), ...(local > 0 ? [FINALIZE.severalStayLocal(local)] : []), ...(deleted.length > 0 ? [FINALIZE.severalDeleted(deleted.length, isWaiting)] : []), ...(copies.length > 0 ? [FINALIZE.severalDeletedCopies(copies.length, isWaiting)] : []), ...(unknown.length > 0 ? [FINALIZE.severalUnknown(unknown.length)] : [])],
                    ...(named.length === 0 ? {} : { fixLabel: FINALIZE.severalRecentFix }),
                    fixes: named.length === 0
                        ? []
                        : args.latest
                            ? [channelCommand(ctx.env, ctx.selfPath, FINALIZE.commandSessionAny)]
                            : named.map((r) => channelCommand(ctx.env, ctx.selfPath, FINALIZE.commandSession(r.id))),
                }, ctx.colour));
                return EXIT.usage;
            }
            else {
                sessionId = recent[0].id;
            }
        }
        // ── U5b: THE SESSION'S RECORDED FIRINGS ARE REPLAYED FIRST, under its lock, before anything asks whether the session exists. After U6 the
        //    hook writes no state file and promotes nothing, so a session the worker has not reached has neither, and `--session` would answer
        //    FINALIZE_UNKNOWN_SESSION for it. A replay that stops early ends the verb here with no `final`. ──
        const replay = replayConfig();
        if (isErased(ctx.home, sessionId))
            return erasedLine(sessionId);
        const waits = replay === undefined ? null : waitsForAccount(replay, sessionId);
        if (waits !== null)
            return otherAccountBlock(sessionId, waits);
        const early = await takeSessionLock({ home: ctx.home }, sessionId, releases, replay);
        if (early.kind === "busy")
            return busyBlock();
        if (early.kind === "replay-stopped")
            return replayStoppedBlock(early.step, sessionId);
        held = early.held;
        heartbeat = held.refresh;
        // ── The session must be one THIS repo captured (it has a state file here) and its transcript must be findable inside the agent's own root. ──
        const state = sessionStatePath(ctx.home, { repoKey: projectKey, sessionId });
        if (state === null || !existsSync(state)) {
            // A session this folder's repo never captured may still belong to other repos it named (any-folder capture).
            anyFolder = await prepareAnyFolder();
            const refused = refuseAnyFolder(anyFolder);
            if (refused !== null)
                return refused;
            if (anyFolder.kind !== "ready") {
                if (!isNamed && (waitsInLocal(ctx, sessionId) || deletedOf(ctx, sessionId) !== null)) {
                    staysLocalBlock(ctx, sessionId);
                    other?.staysLocal();
                    return EXIT.failure;
                }
                writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code: "FINALIZE_UNKNOWN_SESSION", what: FINALIZE.unknownSession(sessionId), why: [] }, ctx.colour));
                return EXIT.usage;
            }
        }
        if (anyFolder.kind === "ready") {
            ({ transcriptPath, eof, subagentsAtStart, specs } = anyFolder);
        }
        else {
            let found;
            try {
                found = findTranscript(ctx.home, ctx.env, sessionId);
            }
            catch (err) {
                if (err instanceof AmbiguousCodexSession)
                    return ambiguousSession(sessionId, err.count);
                throw err;
            }
            const missing = (what) => {
                writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code: "FINALIZE_TRANSCRIPT_MISSING", what, why: [] }, ctx.colour));
                return EXIT.failure;
            };
            if (found === null)
                return missing(FINALIZE.transcriptMissing(sessionId));
            transcriptPath = found;
            try {
                if (!args.force && ctx.now().getTime() - statSync(transcriptPath).mtimeMs < STILL_WRITING_MS)
                    return stillWriting(sessionId);
            }
            catch {
                return EXIT.failure;
            }
            const size = fileSize(transcriptPath);
            if (size === null)
                return EXIT.failure;
            eof = size;
            subagentsAtStart = subagentSizes(ctx.home, ctx.env, transcriptPath);
            // The session's other repos (parent-folder turns touched them too): resolved by the one resolver, under the one session lock.
            // This repo's own ledger target is closed exactly as before; a resolved target for the same repo REPLACES it (the hook's own
            // ledger choice), and a resolver that finds nothing leaves exactly today's single target.
            const resolved = await resolveSessionTargets({ home: ctx.home, env: ctx.env, nowMs: ctx.now().getTime(), turnEndCwd: null }, sessionId, transcriptPath, { keys, slugOf: onceStrictRepoSlug(keys.worktree) }, releases, { held });
            if (resolved.kind === "busy")
                return busyBlock();
            if (resolved.kind === "replay-stopped")
                return replayStoppedBlock(resolved.step, sessionId);
            heartbeat = resolved.heartbeat;
            // ⛔ An agent whose records don't say where they ran (Cursor, Antigravity): what is still unsent may be from any repository its turns ended in, and
            // only the hook of the turn that follows knows. So it is sent to this one only when the session is known to have worked here and nowhere else.
            if (!resolved.capRepos && onlyWorkTree(resolved.record) !== projectKey)
                return missing(FINALIZE.lastTurnUnplaced(sessionId));
            const own = resolved.targets.find((target) => target.worktrees.includes(projectKey) || target.ledgerKey === projectKey);
            const redactionRoots = confinementRoots(keys);
            const manual = {
                projectKey,
                redactionRoots,
                repoSlug: slugOf(),
                worktrees: [projectKey],
                allowNeverCaptured: false,
                isolation: observedIsolation({ kind: "repo", ownRoots: redactionRoots, multi: onlyWorkTree(resolved.record) !== projectKey, calls: resolved.record.calls, folders: resolved.record.folders }, resolved.scan, resolved),
                target: null,
            };
            specs = [
                own === undefined ? manual : closeSpecOf(own, resolved.scan, resolved),
                ...resolved.targets.filter((target) => target !== own).map((target) => closeSpecOf(target, resolved.scan, resolved)),
            ];
        }
    }
    // ── Deliver: promote what was pending, then sub-agents FIRST, then the main stream with the assertion. ──
    // ⛔ NO PENDING-LINE PROMOTION HERE, deliberately: promotion keeps ONE call site (`deliverTarget`; `post-commit-spool.test.ts` pins it by name, so this comment must not spell it), and this verb reaches it only
    // through a REPLAY of the session's recorded firings (U5b, above). Before U6 every hook fire ran it inline and the session necessarily
    // had a state file, so a first-turn commit was promoted by the first `Stop` that wrote one; after U6 the hook records a firing and the
    // replay is what promotes. No firing means no promotion, so a dead session still never reaches it (`post-commit-spool.test.ts`, D208).
    const outcomes = [];
    // ⛔ LEAST RECENTLY SENT FIRST (C18 #8), as the hook orders its targets: resolver order is discovery order, and a session with many
    // targets would always serve the same first ones if the credential or the clock ran out part-way. Never-sent targets (0) go first.
    const lastSentAt = (spec) => {
        const state = loadSessionState(ctx.home, { repoKey: spec.projectKey, sessionId });
        return Math.max(0, ...Object.values(state.files).map((file) => file.lastSentAt));
    };
    specs = specs
        .map((spec, index) => ({ spec, index, at: lastSentAt(spec) }))
        .sort((a, b) => a.at - b.at || a.index - b.index)
        .map((entry) => entry.spec);
    // Where the first target that is held keeps its notes.
    let notes = null;
    // A session from local mode takes its first part from there, with its commits.
    if (!isNamed && isDeletedFromLocal(ctx.home, sessionId) && waitsInLocal(ctx, sessionId)) {
        staysLocalBlock(ctx, sessionId);
        other?.staysLocal();
        return EXIT.failure;
    }
    if (wasLocalOnce(ctx.home)) {
        const { localPartFirst } = await import("../history_first.js");
        const first = await localPartFirst({
            home: ctx.home, env: ctx.env, url, credential: load.credential, sessionId, transcript: transcriptPath, agent: agentForTranscript(ctx.home, ctx.env, transcriptPath), timeoutMs: REQUEST_TIMEOUT_MS,
            targets: specs.flatMap(({ projectKey: ledgerKey, repoSlug: slug, target }) => (slug === null ? [] : [{ kind: target?.kind ?? "repo", ledgerKey, slug }])),
            heartbeat: heartbeat ?? (() => true),
            hook: isNamed ? "named" : { at: Date.now(), event: "SessionEnd", main: eof },
        });
        const { waits, held: refused } = first?.kind === "some" ? first : { waits: new Set(), held: new Set() };
        if (first !== null && (first.kind !== "some" || refused.size > 0))
            outcomes.push(first.kind === "lost" ? { kind: "lock-lost" } : { kind: "not-delivered", delivery: { kind: "nothing-to-send" } });
        if (first !== null)
            specs = first.kind === "some" ? specs.filter(({ projectKey }) => !waits.has(projectKey) && !refused.has(projectKey)) : [];
        if (waits.size > 0) {
            staysLocalBlock(ctx, sessionId);
            other?.staysLocal();
            if (specs.length + outcomes.length === 0)
                return EXIT.failure;
        }
    }
    for (const spec of specs) {
        const closedOne = await closeSession({
            subagentsAtStart,
            home: ctx.home,
            env: ctx.env,
            nodeVersion: ctx.nodeVersion,
            agentId: ctx.agentId ?? DEFAULT_AGENT_ID,
            cwd: ctx.cwd,
            url,
            credential: load.credential,
            projectKey: spec.projectKey,
            redactionRoots: spec.redactionRoots,
            repoSlug: spec.repoSlug,
            sessionId,
            transcriptPath,
            eof: spec.sizeCap === undefined ? eof : Math.min(eof, spec.sizeCap.main ?? 0),
            seal: true,
            allowNeverCaptured: spec.allowNeverCaptured,
            worktrees: spec.worktrees,
            ...(spec.sizeCap === undefined ? {} : { sizeCap: spec.sizeCap }),
            ...(spec.isolation === undefined ? {} : { isolation: spec.isolation }),
            ...(heartbeat === undefined ? {} : { heartbeat }),
        });
        if (closedOne.kind === "subagents-held")
            notes ??= repoSessionsDir(ctx.home, spec.projectKey);
        // C25: the session's lock was taken from us. Stop BEFORE the next target's write; this outcome is the verb's answer.
        if (closedOne.kind === "lock-lost") {
            outcomes.push(closedOne);
            break;
        }
        // C3: the server refused THIS target for good. It is stopped (recorded, never retried), and it does not fail the others.
        if (spec.target !== null &&
            "delivery" in closedOne &&
            closedOne.delivery.kind === "attempted" &&
            closedOne.delivery.detail?.code === FOLDER_REPOSITORY_FORBIDDEN) {
            // C35 (iii): recording the stop is a WRITE, so only while the session is still ours. A lost lock reports the refusal and leaves it
            // for the next holder, who meets the same 403.
            if (heartbeat === undefined || heartbeat())
                stopTarget(ctx.home, sessionId, spec.target, FOLDER_REPOSITORY_FORBIDDEN, Date.now());
            continue;
        }
        // A credential refused on a sub-agent's file is what a refused main file is: nothing of this session goes any more.
        const refused = closedOne.kind === "subagents-held" && (closedOne.delivery.kind === "stopped" || (closedOne.delivery.kind === "attempted" && closedOne.delivery.disposition === "fatal"));
        outcomes.push(refused ? { kind: "stopped" } : closedOne);
        if (refused || closedOne.kind === "stopped")
            break; // a fatal class for the credential: no other target can send either
    }
    // ONE answer: the first target that did not close cleanly, else one line for all of them.
    const closed = outcomes.find((outcome) => outcome.kind !== "sealed" && outcome.kind !== "already") ??
        (outcomes.length === 0
            ? { kind: "never-captured" }
            : {
                ...(outcomes.find((outcome) => outcome.kind === "sealed") ?? outcomes[0]),
                setAsidePairs: outcomes.reduce((sum, outcome) => sum + ("setAsidePairs" in outcome ? outcome.setAsidePairs : 0), 0),
            });
    // ── What the server said. ──
    if (closed.kind === "stopped") {
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "CREDENTIAL_REJECTED",
            what: FINALIZE.credentialStopped,
            why: [],
            ...rejectedFix(),
        }, ctx.colour));
        return EXIT.failure;
    }
    if (closed.kind === "sealed" || closed.kind === "already") {
        // ⛔ Not before the account said that it has the whole session: until then a deleted one stays as it is, and can be named again.
        if (isNamed)
            takeOffDeleted(ctx.home, sessionId);
        writeLines(ctx.stdout, wrap(closed.kind === "sealed" ? FINALIZE.closed(sessionId) : FINALIZE.alreadyClosed(sessionId), 2));
        if (closed.setAsidePairs > 0)
            writeLines(ctx.stderr, wrap(FINALIZE.inferredSetAside(closed.setAsidePairs), 2));
        return EXIT.ok;
    }
    if (closed.kind === "refused") {
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "FINALIZE_REFUSED",
            what: FINALIZE.refused,
            why: [],
            fixLabel: FINALIZE.retryFix,
            fixes: [channelCommand(ctx.env, ctx.selfPath, FINALIZE.commandSession(sessionId))],
        }, ctx.colour));
        return EXIT.failure;
    }
    if (closed.kind === "unacknowledged") {
        // 2xx and no acknowledgement: an older server. Delivered, NOT closed — and the exit code says so.
        const isDeleted = isNamed && isDeletedFromLocal(ctx.home, sessionId);
        const again = isDeleted ? { why: [FINALIZE.notAcknowledgedDeleted(deleteDue(ctx.home) !== null)], fixLabel: FINALIZE.notAcknowledgedDeletedFix, fixes: [channelCommand(ctx.env, ctx.selfPath, FINALIZE.commandSession(sessionId))] } : { why: [] };
        writeLines(ctx.stderr, renderErrorBlock({ kind: "warn", what: FINALIZE.notAcknowledged, ...again }, ctx.colour));
        return EXIT.unacknowledged;
    }
    if (closed.kind === "subagents-held") {
        // Held, never closed without it: no later upload can file that work in its turn. Run by hand, so it says which file and what to do. A part may have gone
        // before the reading or the saving failed (`stuck`).
        const { delivery } = closed;
        const why = delivery.kind === "nothing-to-send" ? delivery.why : delivery.kind === "attempted" ? delivery.stuck : undefined;
        const [what, fixLabel] = why === "read-failed" ? [FINALIZE.subagentUnreadable(sessionId), FINALIZE.subagentUnreadableFix]
            : why === "unwritable" ? [FINALIZE.subagentNotSaved(sessionId), FINALIZE.subagentNotSavedFix(terminalSafe(tildePath(notes ?? "", ctx.home)))]
                : why === "subagents-left" ? [FINALIZE.subagentLeft(sessionId), FINALIZE.subagentLeftFix]
                    : [FINALIZE.subagentNotSent(sessionId), FINALIZE.subagentNotSentFix];
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "FINALIZE_SUBAGENT_HELD",
            what,
            why: [...(closed.path === undefined ? [] : [terminalSafe(closed.path)]), FINALIZE.subagentWhy],
            fixLabel,
            fixes: [channelCommand(ctx.env, ctx.selfPath, FINALIZE.commandSession(sessionId))],
        }, ctx.colour));
        return EXIT.failure;
    }
    // Anything else did not deliver (`not-delivered`, or `lock-lost` (C25: another writer took the session; the retry command is the
    // right advice and no new line is needed); `finalize` never asks for the outcomes only a backfill can get).
    return notDeliveredBlock(FINALIZE.commandSession(sessionId), "delivery" in closed && closed.delivery.kind === "attempted" && closed.delivery.held === true ? sessionId : null);
}
/** This command picked a session that has something from local mode, and nobody went on with it, or what local mode recorded was deleted. ⛔ No command: an agent would run it. */
function staysLocalBlock(ctx, sessionId) {
    const as = deletedOf(ctx, sessionId);
    const what = (as === "unknown" ? FINALIZE.staysUnknown : as === "itself" ? FINALIZE.staysDeleted : as === "copy" ? FINALIZE.staysDeletedCopy : FINALIZE.staysLocal)(sessionId, deleteDue(ctx.home) !== null);
    writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code: "FINALIZE_LOCAL_SESSION", what, why: [] }, ctx.colour));
}
/** `unknown`: the list of deleted sessions can't be read, so it could be any. */
function deletedOf({ home, env }, sessionId) {
    if (isDeletedFromLocal(home, sessionId))
        return readErased(home, deletedPath(home)) === "unreadable" ? "unknown" : "itself";
    try {
        const path = findTranscript(home, env, sessionId);
        return path === null ? null : deletedAs(home, env, sessionId, path);
    }
    catch {
        // Several files carry its ID.
        return null;
    }
}
/** The same of a session that the cloud never had. Local mode recorded it, or it was still in its first turn at the switch. ⛔ Not when somebody typed in it since: the block says that nobody did. */
function waitsInLocal({ home, env }, sessionId) {
    if (!wasLocalOnce(home))
        return false;
    try {
        const path = findTranscript(home, env, sessionId);
        if (path === null)
            return isFromLocal(home, sessionId);
        const size = fileSize(path) ?? 0;
        const { typed, before } = promptsIn(path, 0, size, typedFrom(home, path, switchesToCloud(home).at(-1) ?? Infinity), timesOf(home, env, path), recordedTo(home, sessionId, size), Date.now());
        return !typed && (before || isFromLocal(home, sessionId));
    }
    catch {
        // Several files carry its ID.
        return isFromLocal(home, sessionId);
    }
}
/**
 * PR 7 (Q2): the ingest address in the environment is one this client refuses to send to. Shared with `backfill`, which
 * stops on the same condition. The fix names the variable to correct or unset — retrying cannot help.
 */
export function ingestUrlUnavailableBlock(ctx) {
    return renderErrorBlock({
        kind: "bad",
        code: "INGEST_URL_UNAVAILABLE",
        what: FINALIZE.ingestUrlWhat,
        why: [FINALIZE.ingestUrlWhy],
        fixLabel: FINALIZE.ingestUrlFix,
        fixes: [FINALIZE.ingestUrlCommand],
    }, ctx.colour);
}
/**
 * The candidates for plain `finalize` (screen 4.18): `--latest`'s set, plus the sessions `status` names for this repo (`openTail` and `heldIdle`),
 * de-duplicated, newest first. The session the environment names (`CLAUDE_CODE_SESSION_ID`, ENG-35) is never a candidate: an agent that runs
 * `finalize` from inside a live session would otherwise find its own session, and with one candidate only the `stillWriting` guard stands
 * between it and closing it. A `status` id that is not a valid session id is left out, since `finalize --session <id>` would refuse it.
 */
function plainCandidates(home, env, repoKey, nowMs) {
    const at = new Map(recentSessions(home, repoKey, nowMs).map((r) => [r.id, r.at]));
    for (const id of [...openTailForRepo(home, repoKey, nowMs).ids, ...stuckForRepo(home, repoKey, nowMs).heldIdle.ids]) {
        if (!at.has(id))
            at.set(id, stateFileTime(home, repoKey, id));
    }
    const own = env.CLAUDE_CODE_SESSION_ID;
    return [...at]
        .filter(([id]) => SESSION_ID.test(id) && id !== own)
        .map(([id, t]) => ({ id, at: t }))
        .sort((x, y) => y.at - x.at || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
}
/** When a session's state file was last written, for a candidate that `--latest`'s window does not hold. `0` when it cannot be read. */
function stateFileTime(home, repoKey, sessionId) {
    const path = sessionStatePath(home, { repoKey, sessionId });
    if (path === null)
        return 0;
    try {
        return statSync(path).mtimeMs;
    }
    catch {
        return 0;
    }
}
/** Ask a question; `null` when the prompt was aborted (Ctrl+C rejects, and nobody answered). A local copy: `connect`'s helper would pull in the picker. */
async function askOrNull(ctx, question) {
    try {
        return await ctx.ask(question);
    }
    catch {
        return null;
    }
}
/** How many answers in a row the list will refuse before it gives up (the picker's rule). */
const LIST_MAX_MISSES = 10;
/**
 * Screen 4.18: the list of several candidates, and the one number that closes one. Returns the chosen session, or the exit code the verb
 * ends with (Enter closes nothing, exit 0; Ctrl+C and ten misses, exit 1). Only one number is accepted; anything else re-asks.
 */
async function chooseSession(ctx, candidates, nowMs, markOf) {
    writeLines(ctx.stdout, [
        "",
        `  ${FINALIZE.pickHeading}`,
        "",
        ...candidates.map((c, i) => `    ${[FINALIZE.pickRow(i + 1, c.id.slice(0, 8), relativeAge(c.at, nowMs)), markOf(c)].filter((part) => part !== null).join("   ")}`),
        "",
        ...wrap(FINALIZE.pickWarning, 2),
        ...(candidates.some((one) => markOf(one) !== null) ? wrap(FINALIZE.pickNote, 2) : []),
        "",
        `  ${FINALIZE.pickPrompt}`,
    ]);
    let misses = 0;
    for (;;) {
        const answer = await askOrNull(ctx, `  ${FINALIZE.promptMark}`);
        if (answer === null) {
            writeLines(ctx.stdout, ["", ...wrap(FINALIZE.cancelled, 2)]);
            return EXIT.failure;
        }
        const typed = answer.trim();
        if (typed === "") {
            writeLines(ctx.stdout, wrap(FINALIZE.nothingClosed, 2));
            return EXIT.ok;
        }
        const n = /^\d+$/.test(typed) ? Number(typed) : NaN;
        if (Number.isInteger(n) && n >= 1 && n <= candidates.length) {
            writeLines(ctx.stdout, [""]);
            return { id: candidates[n - 1].id };
        }
        writeLines(ctx.stdout, wrap(FINALIZE.notUnderstood(/^\d+$/.test(typed) ? FINALIZE.noRow(typed) : typed), 2));
        misses += 1;
        if (misses >= LIST_MAX_MISSES) {
            writeLines(ctx.stdout, ["", ...wrap(FINALIZE.cancelled, 2)]);
            return EXIT.failure;
        }
    }
}
/**
 * Sessions of this repo that were touched in the last 24 h, newest first. "Touched" is a state file, the hook's `.live` stamp, or a recorded
 * firing whose turn ended in this repo (U5b): after U6 a session the worker has not reached has no state file, and listing state files alone
 * would let `--latest` seal an OLDER session while the newest was invisible, where today it refuses with "several recent".
 */
function recentSessions(home, repoKey, nowMs) {
    const seen = new Map();
    const note = (id, at) => {
        if (nowMs - at <= LATEST_WINDOW_MS)
            seen.set(id, Math.max(seen.get(id) ?? 0, at));
    };
    const dir = repoSessionsDir(home, repoKey);
    let entries = [];
    try {
        if (dir !== null)
            entries = readdirSync(dir);
    }
    catch {
        entries = [];
    }
    for (const entry of entries) {
        const stem = entry.endsWith(".json") ? entry.slice(0, -".json".length) : entry.endsWith(".live") ? entry.slice(0, -".live".length) : null;
        if (stem === null || dir === null)
            continue;
        try {
            note(stem, statSync(join(dir, entry)).mtimeMs);
        }
        catch {
            /* a vanished file is not recent */
        }
    }
    for (const stem of firingSessions(home)) {
        const last = readFirings(home, stem, 0).firings.at(-1)?.firing;
        if (last !== undefined && last.keys?.worktree === repoKey)
            note(last.sid, last.at);
    }
    return [...seen].map(([id, at]) => ({ id, at })).sort((x, y) => y.at - x.at);
}
/**
 * `<root>/<project dir>/<session>.jsonl` under any of the agents' transcript roots, confined as a hook's is, or Cursor's
 * `<root>/<project dir>/agent-transcripts/<session>/<session>.jsonl` (or without the folder of its own, as its session source accepts too).
 *
 * Then an Antigravity conversation, which is a folder of that name, and a Pi session, whose file name ends with the id.
 *
 * 0.17.8: when that finds nothing, a Codex rollout by thread id (`findCodexRollout`: the id is checked before any path is built, and
 * several rollouts throw `AmbiguousCodexSession` rather than one being picked), admitted by the same registry gate. The loop above is
 * unchanged, so a Claude Code session resolves exactly as before. Exported for the paired-test harness, which waits on the file this
 * returns before it runs `finalize` (the still-writing check reads the same file).
 */
export function findTranscript(home, env, sessionId) {
    for (const root of transcriptRoots(home, env)) {
        let dirs;
        try {
            dirs = readdirSync(root);
        }
        catch {
            continue;
        }
        for (const d of dirs) {
            const file = `${sessionId}.jsonl`;
            for (const candidate of [join(root, d, file), join(root, d, "agent-transcripts", sessionId, file), join(root, d, "agent-transcripts", file)]) {
                if (existsSync(candidate) && admitsTranscript(home, env, candidate))
                    return candidate;
            }
        }
    }
    for (const app of ANTIGRAVITY_APPS) {
        const candidate = antigravityTranscript(join(antigravityRoot(home), app), sessionId);
        if (candidate !== null && admitsTranscript(home, env, candidate))
            return candidate;
    }
    const pi = findPiSession(home, env, sessionId);
    if (pi !== null && admitsTranscript(home, env, pi))
        return pi;
    const rollout = findCodexRollout(home, env, sessionId);
    return rollout !== null && admitsTranscript(home, env, rollout) ? rollout : null;
}
//# sourceMappingURL=finalize.js.map