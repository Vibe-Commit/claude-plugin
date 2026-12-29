/**
 * `vibecommit status` and `vibecommit off` — the screen, `CR-021`.
 *
 * Style guide §10.3 draws it and D65 makes that drawing the ruling, so this
 * module renders it rather than designing it: four questions in fixed order
 * (on for *this* repo? last successful send? where do I look? what do I type to
 * fix it?), then the revoke link, on §13.5's `LABEL_GUTTER`.
 *
 * ## What is deliberately NOT on the screen
 *
 * §10.3's `last sent` row reads `4 minutes ago · 3 turns · seq 41`. **The turn
 * count is not rendered and must not be.** Counting turns means parsing the
 * transcript's NDJSON and deciding what a turn is, and that is the analysis the
 * client is barred from holding — D60 §D6: *the client may render; it may not
 * analyze, hash, or canonicalize*. The one recorded deviation is `CR-024d`'s
 * redaction parse, authorised by name; there is no such authorisation here, and
 * the server is the only thing holding sealed turns to count. The age and the
 * `seq` are both facts this client already wrote down, so both render.
 *
 * ## Absence is not a blank
 *
 * When nothing has been delivered for this repo the row is OMITTED and
 * `STATUS.neverSent` says so in a sentence. No sixth absence phrasing is
 * invented here: `CR-112` (W8) owns the five-absence grammar as one set, and
 * adding a variant now is what that task exists to prevent.
 */
import { revokeRepoLocally } from "../grants_apply.js";
import { realpathSync } from "node:fs";
import { ARGS, COMMANDS, FINALIZE, OFF, STATUS, URLS, clockAt, relativeAge } from "../copy/index.js";
import { LOCAL } from "../copy/local.js";
import { renderVerbHelp } from "../verb_help.js";
import { shownToken } from "../args.js";
import { authCommandFor, channelCommand } from "../install.js";
import { credentialFingerprint, ingestUrl } from "../post.js";
import { GrantsUnreadableError, excludeSlug, grantsUnreadable, isCaptureAllowed, isLocalSlug, normalizeSlug, ownerOfSlug, readAccountState, slugGrantedHere, readAllowList, readGrants, revokeProject, onHereOnly, } from "../consent.js";
import { excludeFolder, isFolderGranted } from "../folder_grants.js";
import { mergePending } from "../grants_sync.js";
import { fetchCaptureRoute } from "../capture_route.js";
import { endDateText, endingSoon, metaFor } from "../credential_meta.js";
import { loadCredential, savedCredentialExists } from "../credential.js";
import { EXIT } from "../exit.js";
import { onceRepoSlug, remoteSlugOfCommonDir, resolveRepoSlug, strictRepoSlug } from "../git.js";
import { emitJson } from "../json.js";
import { DROP_REASONS, readDropped } from "../dropped_tally.js";
import { readInferredSkipped } from "../inferred_tally.js";
import { readPruneTally } from "../pending_prune.js";
import { resolveProjectKeys } from "../project.js";
import { uploaderJson, uploaderRows, uploaderView } from "../uploader_view.js";
import { commitsWaitingForRepo, heldAtEndForRepo, inferredUnacknowledgedForRepo, lastReceiptForRepo, lastSendForRepo, leanHeldForRepo, leanSessionsForRepo, openTailForRepo, resumeDamagedForRepo, stuckForRepo, stoppedForRepo, stuckSpoolLinesForRepo, writtenOffForRepo, } from "../state.js";
import { LABEL_GUTTER, WRAP_COLUMNS, glyph, labelled, paint, renderErrorBlock, tildePath, truncatePath, wrap, } from "../term.js";
import { credentialProblem, credentialProblemBlock, rejectedCredentialBlock } from "./credential_problem.js";
import { captureBasis, machineCapture } from "../machine_state.js";
import { accountStatusLines, revokeThisMachine } from "./status_account.js";
import { accountRowsFor, machineStatus } from "./status_machine.js";
import { heldSince } from "../holds.js";
import { writeFailure, writeLines } from "./context.js";
import { turnOnThere } from "./held.js";
import { historyView } from "../history_state.js";
import { modeAt, readMode } from "../mode.js";
import { historyLines } from "./upload_history.js";
import { localView } from "./status_local.js";
import { stoppedSyncReason } from "./sync_reason.js";
import { agentConfigWarnLines, agentOwnWayLines, hookStateLines, setupUnfinished, setupUnfinishedJson, setupUnfinishedLines } from "./status_hooks.js";
import { heldSessionLines, heldSessions } from "../held_sessions.js";
import { oldSignInLines } from "../old_sign_in.js";
import { setupState } from "../setup_state.js";
import { syncForVerb } from "../grants_verb.js";
/** §10.3 indents the gutter rows four columns under the state line. */
const ROW_INDENT = 4;
/**
 * The real `status`: one bounded sync, then the screen (slice 2, S4). `status` stays a synchronous renderer over local files —
 * the sync only refreshes the files it reads — so every other caller keeps its synchronous contract.
 */
export async function statusVerb(ctx, argv, deps) {
    // `--help` reads and writes nothing, the network included.
    if (argv.includes("--help") || argv.includes("-h"))
        return status(ctx, argv);
    const sync = await syncForVerb(ctx, argv.includes("--json"), deps);
    // T51b (A74): where this repository's captures go, from the server's shared predicate. Prose only: `--json` stays as it was.
    const json = argv.includes("--json");
    // Local mode has no account and no destination to ask about: the package says how it is instead.
    if (modeAt(ctx.home) === "local")
        return status(ctx, argv, sync, null, [], await localView(ctx));
    const [route, account] = json ? [null, []] : await Promise.all([routeForStatus(ctx, deps), accountStatusLines(ctx, deps)]);
    // A computer that was in local mode: how far its history is.
    const history = json || readMode(ctx.home).kind !== "ok" ? [] : await historyLines(ctx, historyView(ctx.home));
    return status(ctx, argv, sync, route, [...account, ...history]);
}
/**
 * One bounded read of `GET /ingest/v1/capture/route` for the repo `status` is run in. `null` (no line at all) when there is nothing
 * to ask: not in a work tree, capture off here (a switch that is Off prints no destination line, §4.6), no usable credential or
 * ingest address. Never throws.
 */
async function routeForStatus(ctx, deps) {
    try {
        const keys = resolveProjectKeys(ctx.cwd);
        if (keys === null)
            return null;
        if (!isCaptureAllowed(ctx.home, keys, onceRepoSlug(keys.worktree)))
            return null;
        const load = loadCredential({ env: ctx.env, home: ctx.home });
        if (load.kind !== "ok")
            return null;
        const url = ingestUrl(ctx.env);
        if (url === null)
            return null;
        // L9 (rv-capstep): the STRICT slug. `resolveRepoSlug` answers a guess when git fails (a timeout, a missing binary), and a guessed slug reaches the server as
        // `not_github`, a destination sentence about the wrong repository. A lookup that could not be made is "couldn't check", never a guessed reason.
        const slug = strictRepoSlug(keys.worktree);
        if (slug === null)
            return { kind: "unavailable" };
        return await fetchCaptureRoute(url, load.credential, slug, {
            fetch: deps.fetch,
            timeoutMs: deps.timeoutMs,
        });
    }
    catch {
        return { kind: "unavailable" };
    }
}
export function status(ctx, argv = [], sync = { kind: "skipped" }, route = null, 
/** `accountStatusLines`: printed as they are, on either screen. */
account = [], 
/** What local mode has to say, in the place of the dashboard's row. Null in the cloud. */
local = null) {
    // `TODOS[184]`. Check-first, before any git/credential/consent resolution — same ordering principle
    // every other verb's `--help` check uses. Reads and writes nothing.
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "status"; // an identifier, not a literal, at the writer: `copy-inline-literals` follows argument positions
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    // ⛔ THIS SCREEN USES BOTH ROLES AT ONCE (`D184 §1`), which is why the whole
    // function is not flipped: `on` below is CONSENT STATE and keys on the git
    // common dir, while the repo row, the send scan and the `--json` document are
    // REPO IDENTITY and stay on the worktree toplevel. The `--json` field is
    // literally named `toplevel`, so moving it would make the document lie.
    const keys = resolveProjectKeys(ctx.cwd);
    // 0.7.0, D6 · 2A: from a folder that is not a work tree `status` answers for the MACHINE, instead of "Not a git repository".
    if (keys === null)
        return machineStatus(ctx, argv, sync, undefined, account, local);
    const projectKey = keys.worktree;
    // ⛔ CONSENT STATE, on the common dir. A worktree of a consented clone must
    // report ON here, because the hook that runs there is now admitted — a
    // `status` still keyed on the toplevel would tell that user they are
    // disconnected while their session was being captured.
    //
    // ⛔ THE GATE IS `isCaptureAllowed` (0.7.0): the same decision the hooks make, so `status` cannot say "on" over a
    // clone the hook is refusing (an excluded slug, an unreadable `grants.json`) or "off" over one it is admitting.
    const on = isCaptureAllowed(ctx.home, keys, onceRepoSlug(projectKey));
    // CR-PRB T9a (plan §4.4a): the one setup predicate. Its commit-hook check (b) looks at this clone only when this repo is on.
    const setup = setupState({
        home: ctx.home,
        env: ctx.env,
        selfPath: ctx.selfPath,
        // #15 (CR-PRB1): an admitted clone is captured even when grants.json is unreadable (`isCaptureAllowed`), so its checks still run.
        grantsOn: on || machineCapture(ctx.home).kind === "on",
        toplevels: on ? [projectKey] : [],
        syncUnauthorized: false,
    });
    // Branch (a) only: the heading says setup is unfinished. Repairs never change it (ENG-3).
    const unfinished = on && setupUnfinished(setup);
    // ⛔ `ok` IS A HEALTH CLAIM, NOT ONLY A CONSENT ONE (`CR-228`, `TODOS[142]`).
    // The line beside the glyph is consent state and stays so; the glyph is what a
    // user reads as "fine". It printed `ok` over a session that had written off
    // 323,147 bytes, beside "No session has been recorded yet." — a sentence a
    // freshly connected repo prints too, so it told the user nothing. And a repo
    // that delivered SOMETHING first prints a `last sent` age instead: no hint at
    // all (VD). So the loss is reported as a byte count, which day one cannot
    // produce. Repo identity, like the send scan below, so the worktree toplevel.
    const writtenOff = writtenOffForRepo(ctx.home, projectKey);
    // ⛔ AND A HOLD AT `SessionEnd` IS NOT `ok` EITHER (`CR-228` part 1). Without
    // this line the fix would only move the failure: Gate A's session now ends
    // with `gapCount: 0` and its bytes HELD, and a glyph that read only the gap
    // counter would print `ok` over it again — the same defect with a longer fuse.
    const heldAtEnd = heldAtEndForRepo(ctx.home, projectKey);
    // ⭐ `TODOS[145]`/`[146]` — AND A SESSION THAT ENDED WITH ITS LAST TURN OPEN, when that costs something.
    // The delivery "succeeded" (nothing is held, nothing is written off), the server accepted every byte, and
    // nothing can ever bind: the glyph used to read `ok` over exactly that. Only the two losses are raised (a
    // one-shot session that sealed nothing, or commits still waiting) — see `openTailForRepo`.
    const openTail = openTailForRepo(ctx.home, projectKey, ctx.now().getTime());
    const waiting = commitsWaitingForRepo(ctx.home, projectKey, ctx.now().getTime());
    // `TODOS[175]`: counts of orphan waiting lines discarded in the last 7 days (null = none).
    const discarded = readPruneTally(ctx.home, projectKey, ctx.now().getTime());
    // Multi-session attribution (T5): commit lines this machine saw and did not link to a session, by reason (null = none while the newest is under 7 days old).
    const dropped = readDropped(ctx.home, projectKey, ctx.now().getTime());
    // `TODOS[177]`: squashes made by `git reset --soft` that were detected but could not be linked (null = none in the last 7 days).
    const inferredSkipped = readInferredSkipped(ctx.home, projectKey, ctx.now().getTime());
    // `TODOS[177]` follow-up: inferred pairs spooled right now, waiting on an ack that has not (yet) confirmed them.
    const inferredUnacknowledged = inferredUnacknowledgedForRepo(ctx.home, projectKey);
    // ⛔ NO `inferredSetAsideForRepo` LIVE GAUGE HERE (VL, 2026-10-08, VG's double-count finding, item (b)): it read
    // the SAME information `inferred_skipped.set_aside` already tallies durably, producing two JSON keys and two
    // sentences for one event. The tally is the ONE source of truth now; `inferredUnacknowledged` above stays,
    // since "still waiting" and "the server gave up" are two different facts.
    // `TODOS[182]`: commits/rewrites/inferred pairs held back right now because a session went `lean`, broken
    // out by kind — VG's B1/VL's V3 ruling is that this is the ONLY place they are counted: `waiting`/
    // `inferredUnacknowledged` above already exclude a lean session's data entirely (`commitsWaitingForRepo`/
    // `inferredUnacknowledgedForRepo`'s own docblocks), so there is no double-count to guard against here. A
    // live gauge is correct — nothing deletes `.spool.jsonl`/`.rewrites.jsonl` while unresolved
    // (`leanHeldForRepo`'s own docblock), so there is no file for a durable tally to outlive.
    const leanHeld = leanHeldForRepo(ctx.home, projectKey);
    const leanHeldTotal = leanHeld.commits + leanHeld.rewrites + leanHeld.inferred;
    // `TODOS[184]`: bytes stuck in a live session's backlog, or a session nobody has retried in a while —
    // the gap VL's original report named (`ok` plus total silence over real held data). Byte-range
    // partition (VG's D1), never `endedAt` — see `stuckForRepo`'s own docblock.
    const nowMs = ctx.now().getTime();
    const stuck = stuckForRepo(ctx.home, projectKey, nowMs);
    const leanSessions = leanSessionsForRepo(ctx.home, projectKey);
    const resumeDamaged = resumeDamagedForRepo(ctx.home, projectKey);
    // `TODOS[184]` (VG's S8 fix): the subset of `commitsWaitingForRepo`'s own count that belongs to a
    // stuck session. Named inside `liveStuck`/`heldIdle`'s own sentence instead, below — never double
    // counted, never touching `commitsWaitingForRepo` or its JSON number.
    const stuckSpoolLines = stuckSpoolLinesForRepo(ctx.home, projectKey, nowMs);
    const receipt = lastReceiptForRepo(ctx.home, projectKey);
    const load = loadCredential({ env: ctx.env, home: ctx.home });
    const hereOnly = on && local === null && load.kind === "ok" && onHereOnly(ctx.home, resolveRepoSlug(projectKey));
    // `11A`: a standing 401 stop for THE CREDENTIAL IN USE. Keyed on its fingerprint like the stop
    // itself, so a reconnect clears it with nothing to reset — which is how the user sees the fix worked.
    const fingerprint = load.kind === "ok" ? credentialFingerprint(load.credential) : null;
    const stopped = fingerprint === null ? null : stoppedForRepo(ctx.home, projectKey, fingerprint);
    const authCommand = authCommandFor(ctx.env, ctx.selfPath);
    // `CR-234d` (12A): the credential nears its absolute cap. A warning, not a stop — capture still works —
    // from what the hook last heard (`X-Credential-Expires`), so it is as fresh as the last capture.
    const endsAt = fingerprint === null ? null : endingSoon(metaFor(ctx.home, fingerprint), ctx.now().getTime());
    const endsText = endsAt === null ? null : endDateText(endsAt);
    const kind = !unfinished &&
        on &&
        !hereOnly &&
        stopped === null &&
        endsText === null &&
        writtenOff.gaps === 0 &&
        heldAtEnd.bytes === 0 &&
        openTail.ids.length === 0 &&
        leanHeldTotal === 0 &&
        stuck.liveStuck.bytes === 0 &&
        stuck.heldIdle.bytes === 0 &&
        resumeDamaged === 0 &&
        local?.fault == null
        ? "ok"
        : "warn";
    // Slice 2 (S4): not on here, but the last synced account state grants it. One answer for the text row and the `--json` basis.
    const accountOnly = !on && grantedOnAccountOnly(ctx.home, resolveRepoSlug(projectKey));
    const lines = [
        `  ${paint(ctx.colour, kind, glyph(ctx.colour, kind))} ${paint(ctx.colour, "strong", local?.fault === "deleting" ? LOCAL.deleteHeading : unfinished ? STATUS.setupUnfinishedHeading : on ? STATUS.onForRepo : STATUS.offForRepo)}`,
        ...(unfinished ? setupUnfinishedLines(ctx) : []),
        labelled(ROW_INDENT, STATUS.repoLabel, repoValue(ctx, projectKey)),
        ...(on
            ? [labelled(ROW_INDENT, STATUS.basisLabel, basisValue(ctx, projectKey))]
            : accountOnly
                ? [labelled(ROW_INDENT, STATUS.basisLabel, STATUS.basisAccountOnly)]
                : []),
    ];
    // T51b: the destination sentence, only for a repo that is on (an Off switch prints none). A 401 says nothing here: the credential's
    // own screen owns it. Anything else that did not answer says so, and never guesses a reason.
    if (hereOnly) {
        const name = normalizeSlug(resolveRepoSlug(projectKey));
        const since = heldSince(ctx.home, name, nowMs);
        lines.push(...wrap(STATUS.onHereOnly(turnOnThere(ctx, [name]), since === null ? null : clockAt(since, nowMs)), ROW_INDENT));
    }
    else if (on && route !== null && route.kind !== "unauthorized") {
        lines.push(...wrap(route.kind === "ok" ? STATUS.routeLine(route.reason, route.orgName, route.ownerName) : STATUS.routeUnavailable, ROW_INDENT));
    }
    // Question 2: the last successful send FOR THIS REPO. `status` has no
    // session_id — it is interactive — so this is a scan of the repo's session
    // files rather than a lookup (`lastSendForRepo`).
    const lastSend = lastSendForRepo(ctx.home, projectKey);
    if (lastSend !== null) {
        lines.push(labelled(ROW_INDENT, local === null ? STATUS.lastSuccessLabel : LOCAL.savedLabel, STATUS.lastSuccessValue(relativeAge(lastSend.at, ctx.now().getTime()))));
    }
    // U7 (plan §3.8): the background uploader, machine-wide, computed from firing logs against ledgers and the worker's lock, never from its own claim.
    const upload = uploaderView(ctx.home, ctx.env, ctx.now().getTime());
    const held = argv.includes("--json") ? heldSessions(ctx.home, ctx.env, ctx.now().getTime()) : 0;
    lines.push(...uploaderRows(upload, ctx.now().getTime(), ROW_INDENT, local !== null));
    lines.push(...(local === null ? [labelled(ROW_INDENT, STATUS.dashboardLabel, paint(ctx.colour, "accent", URLS.dashboard))] : local.rows));
    // F6: the account rows, after the repo's own rows, only when there is something to say.
    lines.push(...accountRowsFor(ctx, sync));
    // §13.3 — `--json` emits NOTHING BUT the JSON document on stdout, so the
    // screen assembled above is DISCARDED rather than printed beside it.
    //
    // The credential fault below still refuses, and it refuses the same way it
    // does in prose: §13.6's block to stderr, nothing on stdout, exit 1. A failure
    // is not an answer, so it gets no document — `src/json.ts`'s docblock states
    // that split and why it is a builder's reading of §13.3 rather than a ruling.
    //
    // ⚠ `last_send` is `null` when nothing has been delivered, never a zeroed
    // object: absence here is *nothing has been sent*, and a `{ at_ms: 0 }` would
    // be a timestamp claim. §13.2's glyph rule has no glyph on this surface, so
    // `outcome` carries the on/off distinction the glyph carries on screen.
    if (argv.includes("--json")) {
        if (load.kind !== "ok" && load.kind !== "absent") {
            writeFailure(ctx, credentialProblemBlock(load, authCommand), "status");
            return EXIT.failure;
        }
        emitJson(ctx.stdout, "status", on ? "on" : "off", {
            scope: "repo",
            repo: resolveRepoSlug(projectKey),
            toplevel: projectKey,
            // 0.7.0, D6: why this repo is on — `owner`, `repo` or `per_clone`; `null` when it is off. A contract change,
            // recorded in `json-read-verbs.test.ts`.
            // Slice 2 (S4): `"account_not_here"` when the repo is not on but the account grants it (the machine document's
            // `account_not_here` key, spelled the same). A new value of an existing key: a contract change for the 0.8.0 release list.
            basis: on ? basisKind(ctx, projectKey) : accountOnly ? "account_not_here" : null,
            // Admin approval is retired (spec §5.3, A78): always `null`. The key stays so a reader of the 0.7.0+ document keeps its shape.
            org_pending: null,
            last_send: lastSend === null ? null : { at_ms: lastSend.at, seq: lastSend.seq },
            // U7 (plan §3.8). Always an object; `sessions_checked` is the denominator, so an empty scan cannot read as clean. ⛔ A contract change,
            // recorded in `json-read-verbs.test.ts`.
            uploader: uploaderJson(upload),
            // Only when there is something to say: the key set is a pinned contract.
            ...(held > 0 ? { held_since_local_mode: held } : {}),
            ...(hereOnly ? { not_in_account: true } : {}),
            ...(local === null ? { dashboard: URLS.dashboard } : { local: local.json }),
            // `CR-216/U3`. A SOURCE NAME, never the credential — `IngestCredential.source`
            // is documented safe to log for exactly this. `null` is "no credential",
            // which is a different answer from either source and must not collapse into
            // one. D98 detection 3 holds the key set; this key is a contract change and
            // `json-read-verbs.test.ts` records it as one.
            credential: load.kind === "ok" ? load.credential.source : null,
            // CR-PRB T9a (DX-1): present only when branch (a) holds. Every other key, and the exit, are unchanged.
            ...setupUnfinishedJson(ctx, setup),
            // `CR-228`. Always an object, zeros included: unlike `last_send`, "nothing
            // written off" is a measured answer and not an absence. ⛔ A contract
            // change, recorded in `json-read-verbs.test.ts` beside `credential`'s.
            written_off: {
                bytes: writtenOff.bytes,
                gaps: writtenOff.gaps,
                sessions: writtenOff.sessions,
            },
            held_at_end: { bytes: heldAtEnd.bytes, sessions: heldAtEnd.sessions },
            // `TODOS[145]`/`[146]`. `last_receipt.sealed` is `true` (the newest delivery sealed a capture), `false`
            // (it sealed nothing) or `null` (an older server sent no receipt); the whole key is `null` when nothing
            // has been delivered. ⛔ A contract change, recorded in `json-read-verbs.test.ts`.
            last_receipt: receipt === null ? null : { at_ms: receipt.at, sealed: receipt.sealed },
            commits_waiting: waiting,
            // `TODOS[175]`. Always an object, zeros included. ⛔ A contract change, recorded in `json-read-verbs.test.ts`.
            discarded_stale: { lines: discarded?.lines ?? 0, files: discarded?.files ?? 0 },
            // Multi-session attribution (T5). Always an object, zeros included, one key per reason. ⛔ A contract change, recorded in `json-read-verbs.test.ts`.
            dropped_commits: Object.fromEntries([["total", dropped?.total ?? 0], ...DROP_REASONS.map((reason) => [reason, dropped?.[reason] ?? 0])]),
            inferred_skipped: {
                oversize: inferredSkipped?.oversize ?? 0,
                sha256: inferredSkipped?.sha256 ?? 0,
                set_aside: inferredSkipped?.set_aside ?? 0,
                pruned: inferredSkipped?.pruned ?? 0,
            },
            inferred_unacknowledged: inferredUnacknowledged,
            // `TODOS[182]`. A single number — the sum of commits/rewrites/inferred pairs held back by `lean`
            // (`status`'s TEXT names the parts; the JSON contract stays one key). A contract change, recorded in
            // `json-read-verbs.test.ts`.
            lean_held: leanHeldTotal,
            open_tail: { sessions: openTail.ids.length, ids: openTail.ids },
            // `TODOS[184]`. Additive — always objects, zeros included, same precedent as `held_at_end`/
            // `written_off`. `commits_waiting` above is UNTOUCHED: it is still `commitsWaitingForRepo`'s own
            // number, never reduced for a stuck session's lines (those are named in the TEXT only, §3's note).
            live_stuck: { bytes: stuck.liveStuck.bytes, sessions: stuck.liveStuck.sessions },
            held_idle: { bytes: stuck.heldIdle.bytes, sessions: stuck.heldIdle.sessions },
            lean_sessions: leanSessions,
            // `11A`. `null` when no session is held by a 401 for the credential in use, else how many and
            // when the newest stop was. ⛔ A contract change, recorded in `json-read-verbs.test.ts` (FC12).
            credential_stopped: stopped === null ? null : { sessions: stopped.sessions, at_ms: stopped.atMs },
        });
        return on ? EXIT.ok : EXIT.notConnected;
    }
    lines.push(...(local?.problem ?? []));
    if (load.kind !== "ok" && load.kind !== "absent") {
        writeLines(ctx.stdout, lines);
        writeLines(ctx.stderr, credentialProblem(load, ctx.colour, authCommand));
        return EXIT.failure;
    }
    // `TODOS[184]` (VL's D4 ruling): built once, placed in one of two spots below depending on whether
    // `neverSent` prints. Each line also names the stuck-session subset of `commitsWaitingForRepo`'s count
    // (VG's S8 fix) — `stuckCommitsTotal` below is subtracted from `waiting` for `commitsWaiting`'s own
    // sentence so neither double-counts the other.
    const stuckLines = [];
    if (stuck.liveStuck.bytes > 0) {
        stuckLines.push("", ...wrap(STATUS.liveStuck(stuck.liveStuck.bytes, stuck.liveStuck.sessions, stuckSpoolLines.liveCommits, stuck.liveStuck.ids), 2));
    }
    if (stuck.heldIdle.bytes > 0) {
        stuckLines.push("", ...wrap(STATUS.heldIdle(stuck.heldIdle.bytes, stuck.heldIdle.sessions, stuckSpoolLines.idleCommits, channelCommand(ctx.env, ctx.selfPath, FINALIZE.commandSessionBase), stuck.heldIdle.ids), 2));
    }
    const stuckCommitsTotal = stuckSpoolLines.liveCommits + stuckSpoolLines.idleCommits;
    // Absence is a SENTENCE, not a blank row. Triggered on the send record rather
    // than on the credential: a repo that has delivered and then lost its
    // credential has still recorded a session, and saying otherwise would be false.
    if (on && lastSend === null) {
        lines.push("", ...wrap(STATUS.neverSent, 2));
        // `TODOS[184]` (D4): immediately after `neverSent`, same precedent `writtenOff` already follows it by.
        lines.push(...stuckLines);
    }
    // `CR-228`. After `neverSent`, deliberately: in the measured failure both are
    // true at once, and "nothing recorded" followed by why is the order that reads
    // as one account. Shown OFF as well — consent withdrawn later does not undo a
    // loss that happened while it was on.
    if (writtenOff.gaps > 0) {
        lines.push("", ...wrap(STATUS.writtenOff(writtenOff.bytes, writtenOff.sessions), 2));
    }
    if (heldAtEnd.bytes > 0) {
        lines.push("", ...wrap(STATUS.heldAtEnd(heldAtEnd.bytes, heldAtEnd.sessions), 2));
    }
    if (resumeDamaged > 0)
        lines.push("", ...wrap(STATUS.resumeDamaged(resumeDamaged), 2));
    // `TODOS[184]` (D4): the delivery-health group's own slot, right after `heldAtEnd` — but only here when
    // `neverSent` did NOT already print it above.
    if (!(on && lastSend === null)) {
        lines.push(...stuckLines);
    }
    // `TODOS[145]`/`[146]`: the consequence first (a session is over and its last turn never closed), then the
    // neutral fact (commits are waiting for a turn). Both omitted when zero — absence here is the healthy case.
    if (openTail.ids.length > 0) {
        lines.push("", ...wrap(STATUS.openTail(openTail.ids.length, channelCommand(ctx.env, ctx.selfPath, COMMANDS.finalize)), 2));
    }
    else if (waiting - stuckCommitsTotal > 0) {
        lines.push("", ...wrap(STATUS.commitsWaiting(waiting - stuckCommitsTotal), 2));
    }
    if (inferredSkipped !== null) {
        lines.push("", ...wrap(STATUS.inferredSkipped(inferredSkipped.oversize, inferredSkipped.sha256, inferredSkipped.set_aside, inferredSkipped.pruned), 2));
    }
    if (inferredUnacknowledged > 0) {
        lines.push("", ...wrap(STATUS.inferredUnacknowledged(inferredUnacknowledged), 2));
    }
    if (leanHeldTotal > 0) {
        lines.push("", ...wrap(STATUS.leanHeld(leanHeld.commits, leanHeld.rewrites, leanHeld.inferred), 2));
    }
    if (discarded !== null && discarded.lines > 0) {
        lines.push("", ...wrap(STATUS.discardedStale(discarded.lines), 2));
    }
    if (dropped !== null && dropped.total > 0) {
        lines.push("", ...wrap(STATUS.droppedCommits(dropped.total, dropped.held_ambiguous), 2));
    }
    // `CR-216/U3`. Same precedent as `neverSent` above: a SENTENCE, not a fifth
    // gutter row — §10.3 draws four questions in a fixed order and the order is the
    // feature. Only when the env var is actually overriding something: CI sets the
    // variable deliberately with no file to shadow and must not be nagged for it.
    if (load.kind === "ok" && load.credential.source === "env" && savedCredentialExists(ctx.home)) {
        lines.push("", ...wrap(STATUS.credentialShadowed, 2));
    }
    if (endsText !== null) {
        // capture 0.17.6 A3 (P7 FINAL): a VIBECOMMIT_TOKEN credential cannot be renewed with `auth` (it saves a file the variable overrides).
        const envEnding = load.kind === "ok" && load.credential.source === "env";
        lines.push("", ...wrap(envEnding ? STATUS.credentialEndingEnv(endsText) : STATUS.credentialEnding(endsText, authCommand), 2));
    }
    if (stopped !== null && fingerprint !== null) {
        lines.push("", ...rejectedCredentialBlock({
            home: ctx.home,
            fingerprint,
            nowMs,
            authCommand,
            source: load.kind === "ok" ? load.credential.source : "file",
            colour: ctx.colour,
            standing: true,
        }));
    }
    // 0.7.0. Loud, because the hook that is refusing cannot say why: an unreadable `grants.json` stops every clone
    // that has a remote, whatever `projects.json` holds.
    if (grantsUnreadable(ctx.home)) {
        lines.push("", ...wrap(STATUS.grantsUnreadable(channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect)), 2));
    }
    // 0.7.0, `SessionStart`: a missing registration (npm channel only), commit hooks that are off, or `core.hooksPath`.
    lines.push(...hookStateLines(ctx, setup, on));
    // T8 (4.2, DX-13): an agent config this installer refuses or cannot write (outside the 4.4a predicate).
    lines.push(...agentConfigWarnLines(ctx));
    if (on)
        lines.push(...agentOwnWayLines(ctx));
    lines.push(...account, ...heldSessionLines(ctx), ...oldSignInLines(ctx));
    lines.push("", ...actionLines(ctx, on));
    writeLines(ctx.stdout, lines);
    return on ? EXIT.ok : EXIT.notConnected;
}
/**
 * §10.3's repo row: `owner/name (git toplevel ~/path)`.
 *
 * The slug is `CR-019d`'s — the same value that goes on the wire as
 * `X-Repo-Slug` — so what `status` shows is what the server will resolve, which
 * is the point of `status` being the debugging tool (D57 §DX1). A repo with no
 * GitHub remote shows its `local:` identity rather than hiding it: that IS the
 * answer to "why does the dashboard not show my repo under its name?".
 *
 * The path is truncated from the LEFT (§13.4) against what the line actually has
 * left, not a fixed 60, so the row cannot exceed 80 columns for a long slug.
 */
function repoValue(ctx, toplevel) {
    const slug = resolveRepoSlug(toplevel);
    const shown = tildePath(toplevel, ctx.home);
    const overhead = ROW_INDENT + LABEL_GUTTER + STATUS.repoToplevel(slug, "").length;
    let budget = Math.max(12, WRAP_COLUMNS - overhead);
    let value = STATUS.repoToplevel(slug, truncatePath(shown, budget));
    // Fit the row by BYTES as well as by columns, and pay the difference only on
    // rows that actually truncate. `truncatePath`'s `…` is one column but three
    // UTF-8 bytes, so a row filled to exactly 80 columns is 82 bytes — which
    // passes §13.4 (a terminal renders one column) and fails the byte-counting
    // `awk` check the verify recipe uses. BSD awk counts bytes whatever the
    // locale, so satisfying the stricter measure is cheaper than arguing about
    // which one is right: it costs at most two columns, and only here.
    while (ROW_INDENT + LABEL_GUTTER + Buffer.byteLength(value) > WRAP_COLUMNS && budget > 12) {
        budget -= 1;
        value = STATUS.repoToplevel(slug, truncatePath(shown, budget));
    }
    return value;
}
/**
 * Slice 2 (S4), brief §3.3: this repo is NOT on here, but the last synced account state grants it (the repo, or its owner) and
 * neither the account nor this machine has turned it off. The account never admits a repo by itself (R3-22), so the row names
 * the gap and the fix row below it is `connect`. It does not change the exit code: a repo that is not on is `notConnected`.
 */
function grantedOnAccountOnly(home, slug) {
    if (isLocalSlug(slug))
        return false;
    const name = normalizeSlug(slug);
    const account = readAccountState(home).account;
    if (account === null)
        return false;
    const read = readGrants(home);
    if (read.kind === "ok" && read.grants.excluded.includes(name))
        return false;
    if (account.excluded.includes(name))
        return false;
    return account.repos.includes(name) || account.owners.includes(ownerOfSlug(name));
}
/** The `basis` row's value (D6): which of the three reasons admits this repo. */
function basisValue(ctx, projectKey) {
    const basis = captureBasis(ctx.home, resolveRepoSlug(projectKey));
    return basis.kind === "owner" ? STATUS.basisOwner(basis.owner, basis.turnedOff) : basis.kind === "repo" ? STATUS.basisRepo : STATUS.basisClone;
}
/** The `--json` spelling of the same three reasons. */
function basisKind(ctx, projectKey) {
    const basis = captureBasis(ctx.home, resolveRepoSlug(projectKey));
    return basis.kind === "clone" ? "per_clone" : basis.kind;
}
/**
 * The two trailing actions, aligned as one pair — §10.3 draws their values in a
 * shared column, which only holds if both labels pad to the longer of the two.
 *
 * When capture is OFF the first line is the reconnect command instead: there is
 * nothing to turn off, and §10.3 only draws the on-state.
 */
function actionLines(ctx, on) {
    // In local mode there is no account to revoke anything at.
    const revoke = modeAt(ctx.home) === "local" ? [] : [revokeThisMachine(ctx)];
    const pairs = on
        ? [
            [STATUS.turnOffLabel, channelCommand(ctx.env, ctx.selfPath, COMMANDS.off)],
            ...revoke,
        ]
        : [
            [STATUS.fixCommandLabel, channelCommand(ctx.env, ctx.selfPath, modeAt(ctx.home) === "local" ? LOCAL.addHereCommand : COMMANDS.connect)],
            ...revoke,
        ];
    const width = Math.max(...pairs.map(([label]) => label.length));
    return pairs.map(([label, value]) => {
        const painted = value.startsWith("https://") ? paint(ctx.colour, "accent", value) : value;
        return `  ${`${label}:`.padEnd(width + 2)}${painted}`;
    });
}
/**
 * `TODOS[184]` (VG's F1, VL's ruling): `off`'s own mirror of `index.ts`'s `--no-color` argv parse —
 * that call site (`argv.includes("--no-color")`, feeding `resolveColour`) is the authority this list
 * copies; it does not import a shared constant from `term.ts`, because `index.ts` ties "is this a
 * global flag" to "turn colour off" for every future entry there, and `off` must not inherit that
 * coupling. If a second global flag is ever added at `index.ts`'s site, add it here too.
 */
const OFF_RECOGNIZED_GLOBAL_FLAGS = ["--no-color"];
function offLocal(ctx, argv, checkName) {
    // `TODOS[184]`. `off` used to take no `argv` at all, so EVERY trailing token — including `--help` landing here by accident —
    // silently revoked consent. `--help`/`-h` print the shared screen and change nothing; any other flag is refused, also changing
    // nothing: a revoke must never run on an argument this verb did not parse. T15 (4.15): one bare token is a repository name.
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "off"; // an identifier, not a literal, at the writer: `copy-inline-literals` follows argument positions
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return { kind: "exit", code: EXIT.ok };
    }
    // `--no-color` is a global flag 0.4.4's `off` (which parsed no argv at all) tolerated by construction.
    const rest = argv.filter((arg) => !OFF_RECOGNIZED_GLOBAL_FLAGS.includes(arg));
    if (rest.some((arg) => arg.startsWith("-"))) {
        writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code: "UNRECOGNIZED_ARGUMENT", what: OFF.unrecognizedArgWhat, why: [OFF.unrecognizedArgWhy, OFF.nothingChanged] }, ctx.colour));
        return { kind: "exit", code: EXIT.usage };
    }
    if (rest.length >= 2)
        return refuseSeveralNames(ctx, rest, checkName);
    if (rest.length === 1)
        return offNamed(ctx, rest[0], checkName);
    const keys = resolveProjectKeys(ctx.cwd);
    const folder = keys === null ? realpathSync(ctx.cwd) : null;
    if (folder !== null && isFolderGranted(ctx.home, folder)) {
        // A folder in no repository, as `connect .` and the picker turn one on.
        excludeFolder(ctx.home, folder, ctx.now());
        writeLines(ctx.stdout, [...wrap(OFF.doneFolder, 2), ...wrap(OFF.note, 2), ...wrap(OFF.wayBackLocal(channelCommand(ctx.env, ctx.selfPath, COMMANDS.connectHere)), 2)]);
        return { kind: "exit", code: EXIT.ok };
    }
    if (keys === null) {
        // D31 · 25B. Outside a work tree there is no repository to turn off, and the picker is where an owner or
        // another repo is unticked. Exit 2: this is the verb used wrongly, not a failure of the machine.
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "OFF_NEEDS_REPO",
            what: OFF.outsideRepoWhat,
            why: [OFF.outsideRepoWhy(channelCommand(ctx.env, ctx.selfPath, OFF.nameCommandPattern))],
            fixLabel: OFF.outsideRepoFixLabel,
            fixes: [channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect)],
        }, ctx.colour));
        return { kind: "exit", code: EXIT.usage };
    }
    const slug = normalizeSlug(resolveRepoSlug(keys.worktree));
    // Asked BEFORE anything is revoked: "was it on" decides whether there is an exclusion to record at all, and the
    // answer after the revoke would always be no.
    const wasOn = isCaptureAllowed(ctx.home, keys, slug);
    // ⛔ THE REVOKE SIDE, AND IT MUST DELETE THE KEY `connect` WROTE (`D184 §9`).
    // `revokeProject` deletes by exact string and reports `false` when the key is
    // absent — so a revoke still keyed on the toplevel would find nothing, print
    // "already off", and LEAVE THE GRANT IN PLACE. The user believes they
    // withdrew consent; capture continues. That is the worse direction of this
    // same bug, and it is the second mutation the cells below pin.
    let changed = revokeProject(ctx.home, keys.consent);
    if (isLocalSlug(slug)) {
        // No remote, no identity to turn off but this clone's own: 0.6.x behaviour, byte for byte.
        writeLines(ctx.stdout, [
            ...wrap(changed ? OFF.done : OFF.alreadyOff, 2),
            ...wrap(OFF.note, 2),
            ...wrap(OFF.wayBackLocal(channelCommand(ctx.env, ctx.selfPath, COMMANDS.connectHere)), 2),
        ]);
        return { kind: "exit", code: EXIT.ok };
    }
    // ⛔ A repo with a remote is turned off BY SLUG, so the exclusion does not depend on `grants.json` alone: every
    // OTHER clone on this machine whose consent survives in `projects.json` and names the same repo loses it too.
    // An entry whose directory is gone or has no readable remote is unknown, and unknown matches nothing.
    for (const other of Object.keys(readAllowList(ctx.home))) {
        const otherSlug = remoteSlugOfCommonDir(other);
        if (otherSlug !== null && normalizeSlug(otherSlug) === slug) {
            changed = revokeProject(ctx.home, other) || changed;
        }
    }
    // An unreadable `grants.json` reads as "not on" above (it denies), but the user's `off` still has to be recorded, or
    // be reported as not recorded: `excludeSlug` throws on it rather than rewrite a file whose exclusions it cannot see.
    //
    // Slice 2: a repo the ACCOUNT has turned off is not "on" here either (`account.excluded` denies), yet the user running `off`
    // in it is asking for it to be off on THIS machine too, so that is recorded as well.
    const accountWasOff = accountHasOff(ctx, slug);
    let recorded = false;
    if (wasOn || accountWasOff || offHereWithAccount(ctx, slug) || grantsUnreadable(ctx.home)) {
        try {
            changed = excludeSlug(ctx.home, slug, tellOff(ctx, slug)) || changed;
            recorded = true;
        }
        catch (error) {
            if (!(error instanceof GrantsUnreadableError))
                throw error;
            // Fail closed already holds (an unreadable file denies this clone), and the clones' own consent is withdrawn
            // above. What is missing is the record, and a rewrite would drop exclusions we cannot see.
            writeLines(ctx.stderr, renderErrorBlock({
                kind: "bad",
                code: "GRANTS_UNREADABLE",
                what: OFF.grantsUnreadableWhat,
                why: [OFF.grantsUnreadableWhy],
                fixLabel: OFF.grantsUnreadableFixLabel,
                fixes: [channelCommand(ctx.env, ctx.selfPath, COMMANDS.off)],
            }, ctx.colour));
            return { kind: "exit", code: EXIT.failure };
        }
    }
    return { kind: "slug", slug, changed, recorded, accountWasOff, named: false };
}
/** The repositories on this machine whose clone's consent names this slug (`git.ts`'s remote, read from each clone's common dir). */
function clonesOfSlug(home, slug) {
    return Object.keys(readAllowList(home)).filter((other) => {
        const otherSlug = remoteSlugOfCommonDir(other);
        return otherSlug !== null && normalizeSlug(otherSlug) === slug;
    });
}
/** The refusal block for `off`, printed on stderr, exit 2. Nothing else is read or written before it. */
function refuseOff(ctx, block) {
    writeLines(ctx.stderr, renderErrorBlock(block, ctx.colour));
    return { kind: "exit", code: EXIT.usage };
}
/** DX-10 (T15): two or more names. The fix is the command with the first well-formed repository given, else `--help`. */
function refuseSeveralNames(ctx, names, checkName) {
    const first = names.map((name) => checkName(name)).find((check) => check.ok && check.kind === "repo");
    const fix = first?.ok === true ? OFF.offCommand(first.key) : ARGS.helpCommand("off");
    return refuseOff(ctx, {
        kind: "bad",
        code: "UNRECOGNIZED_ARGUMENT",
        what: ARGS.unrecognizedWhat(shownToken(names[1]), "off"),
        why: [OFF.unrecognizedArgWhy, OFF.nothingChanged],
        fixLabel: first?.ok === true ? ARGS.fixLabelCorrected : ARGS.fixLabel,
        fixes: [channelCommand(ctx.env, ctx.selfPath, fix)],
    });
}
/** Off in the account as far as this machine knows: from its last list, or from an upload the account refused since then. */
function accountHasOff(ctx, slug) {
    const state = readAccountState(ctx.home);
    return state.account?.excluded.includes(slug) === true || state.refused.includes(slug);
}
/** The word for the account, when there is one to tell. It waits in the file, so a sync that can't happen (offline, a first sync waiting for a terminal) loses nothing. */
function tellOff(ctx, slug) {
    if (loadCredential({ env: ctx.env, home: ctx.home }).kind === "absent")
        return undefined;
    return (pending) => mergePending(pending, [{ op: "exclude", kind: "repo", value: slug }], ctx.now());
}
/** Turned off on this machine before, and there is an account that may still have it on: it is told again. Local mode has none. */
function offHereWithAccount(ctx, slug) {
    const read = readGrants(ctx.home);
    return read.kind === "ok" && read.grants.excluded.includes(slug) && modeAt(ctx.home) !== "local" && loadCredential({ env: ctx.env, home: ctx.home }).kind !== "absent";
}
/** One name: a refused one names the token and offers its fix target; an accepted repository is turned off by slug. `offVerb` takes an owner. */
function offNamed(ctx, token, checkName) {
    const check = checkName(token);
    if (!check.ok) {
        return refuseOff(ctx, {
            kind: "bad",
            code: "UNRECOGNIZED_ARGUMENT",
            what: ARGS.unrecognizedWhat(shownToken(token), "off"),
            why: [OFF.unrecognizedArgWhy, OFF.nothingChanged],
            fixLabel: check.target === null ? ARGS.fixLabel : ARGS.fixLabelCorrected,
            fixes: [channelCommand(ctx.env, ctx.selfPath, check.target === null ? ARGS.helpCommand("off") : OFF.offCommand(check.target))],
        });
    }
    const slug = check.key;
    const matched = clonesOfSlug(ctx.home, slug);
    const accountWasOff = accountHasOff(ctx, slug);
    // "On" is decided before anything is written: a clone whose consent names the repository, or the grants. Nothing on: nothing to undo.
    const wasOn = matched.length > 0 || slugGrantedHere(ctx.home, slug);
    // The same condition as the in-repo path (an unreadable file may hold exclusions we cannot see, so it is not "not on").
    if (!wasOn && !accountWasOff && !offHereWithAccount(ctx, slug) && !grantsUnreadable(ctx.home)) {
        writeLines(ctx.stdout, wrap(OFF.nameNotOn(slug), 2));
        return { kind: "exit", code: EXIT.ok };
    }
    let changed = false;
    for (const other of matched)
        changed = revokeProject(ctx.home, other) || changed;
    let recorded = false;
    try {
        changed = excludeSlug(ctx.home, slug, tellOff(ctx, slug)) || changed;
        recorded = true;
    }
    catch (error) {
        if (!(error instanceof GrantsUnreadableError))
            throw error;
        // The same block as the in-repo path, with the words true from anywhere: the fix names the slug, and the exit is 1 (failed), not 2.
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "GRANTS_UNREADABLE",
            what: OFF.grantsUnreadableWhat,
            why: [OFF.namedGrantsUnreadableWhy(matched.length > 0)],
            fixLabel: OFF.grantsUnreadableFixLabel,
            fixes: [channelCommand(ctx.env, ctx.selfPath, OFF.offCommand(slug))],
        }, ctx.colour));
        return { kind: "exit", code: EXIT.failure };
    }
    return { kind: "slug", slug, changed, recorded, accountWasOff, named: true };
}
/** D-OFFBACK (3G): the way back after every success, through `channelCommand`, so a plugin install names its own command. */
function wayBackLines(ctx, slug) {
    return wrap(OFF.wayBack(channelCommand(ctx.env, ctx.selfPath, `${COMMANDS.connect} ${slug}`)), 2);
}
/** The words for a machine with no credential (and for `off()`): the name's own lines, or the in-repo ones. */
function localWords(local) {
    if (local.named && local.accountWasOff)
        return OFF.nameAlreadyOffAccount(local.slug);
    return local.changed ? OFF.doneSlug(local.slug) : OFF.alreadyOff;
}
/** `off`, local only: no credential means no account to tell, and its words are the 0.7.0 ones byte for byte. */
export function off(ctx, argv = []) {
    // The synchronous form has no name checker (it would need the picker, which is loaded only by `offVerb`), so a name is refused here.
    const local = offLocal(ctx, argv, () => ({ ok: false, target: null }));
    if (local.kind === "exit")
        return local.code;
    forgetCommitWork(ctx, local.slug);
    writeLines(ctx.stdout, [...wrap(localWords(local), 2), ...wrap(OFF.note, 2), ...wayBackLines(ctx, local.slug)]);
    return EXIT.ok;
}
/** Turning a repository (or an owner, `owner/`) off also drops what was waiting to be sent about its commits, and its cached line keys. Never throws. */
function forgetCommitWork(ctx, name, keep = new Set()) {
    revokeRepoLocally(ctx.home, name, keep);
}
/**
 * `off acme/`: the owner's grant goes, on this machine and, with a credential, on the account. Repositories of it that were chosen one by
 * one, or by a clone of their own, are grants of their own and stay on, so the output names them.
 */
async function offOwner(ctx, owner, deps) {
    const name = `${owner}/`;
    if (grantsUnreadable(ctx.home)) {
        const fixes = [channelCommand(ctx.env, ctx.selfPath, OFF.offCommand(name))];
        writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code: "GRANTS_UNREADABLE", what: OFF.grantsUnreadableWhat, why: [OFF.ownerGrantsUnreadableWhy], fixLabel: OFF.grantsUnreadableFixLabel, fixes }, ctx.colour));
        return EXIT.failure;
    }
    const before = readGrants(ctx.home);
    const wasOn = before.kind === "ok" && before.grants.owners.includes(owner);
    const tells = loadCredential({ env: ctx.env, home: ctx.home }).kind !== "absent";
    if (wasOn)
        (await import("./connect_picker.js")).stopOwner(ctx, owner, tells);
    // What an earlier `off` could not send goes out now, so it is asked again here and the output says how that went.
    const now = readGrants(ctx.home);
    const owed = now.kind === "ok" && now.grants.pending.some(({ kind, value }) => kind === "owner" && value === owner);
    const sync = tells ? await syncForVerb(ctx, false, deps) : null;
    // Asked also when it was off here already: it is on now only if another command turned it on since.
    const again = onAgain(ctx, name);
    if (again !== null)
        return again;
    // Local mode has no account and no other computers.
    const here = modeAt(ctx.home) === "local";
    const synced = sync?.kind === "ran" && sync.result.kind === "synced";
    const lines = wrap(!wasOn && !owed ? OFF.nameNotOn(name) : synced && !here ? OFF.doneOwnerAccount(name) : wasOn ? OFF.doneSlug(name) : OFF.nameNotOn(name), 2);
    if (!here && sync !== null && !synced && owed)
        lines.push(...notSentLines(ctx, sync, "owner"));
    const capture = machineCapture(ctx.home);
    const still = capture.kind === "on" ? capture.repoEntries.flatMap(({ slug }) => (slug !== null && ownerOfSlug(normalizeSlug(slug)) === owner ? [normalizeSlug(slug)] : [])) : [];
    // Repositories of this owner that stay on by name keep their waiting records and keys.
    forgetCommitWork(ctx, name, new Set(still));
    if (still.length > 0)
        lines.push(...wrap(OFF.stillOn(still.join(", "), channelCommand(ctx.env, ctx.selfPath, OFF.offCommand(still[0]))), 2));
    if (wasOn)
        lines.push(...wrap(OFF.note, 2), ...wayBackLines(ctx, name));
    writeLines(ctx.stdout, lines);
    return EXIT.ok;
}
/** Another command turned it on after this one had turned it off. ⛔ Then nothing may say that it's off. Null: it still is. */
function onAgain(ctx, name) {
    const read = readGrants(ctx.home);
    if (read.kind !== "ok" || (name.endsWith("/") ? !read.grants.owners.includes(name.slice(0, -1)) : read.grants.excluded.includes(name)))
        return null;
    writeLines(ctx.stderr, [...wrap(OFF.onAgain(name), 2), ...wrap(OFF.offOnceMore(channelCommand(ctx.env, ctx.selfPath, OFF.offCommand(name))), 2)]);
    return EXIT.failure;
}
/**
 * The account was not told. "It will retry" is true only of a write that could not be sent or was not attempted; a 400, a 401, a body over
 * the cap or an unreadable `grants.json` stops it ("0.8.0 truth fixes" F5), and the sentence must not promise a retry that will fail the
 * same way. R2-1: then say WHY, as `connect` does. An over-cap body or an unreadable file has no reason line of its own.
 */
function notSentLines(ctx, sync, about = "repository") {
    const stopped = sync.kind === "ran" && ["rejected", "unauthorized", "too-large", "unreadable"].includes(sync.result.kind);
    const said = {
        repository: stopped ? OFF.notSentStopped : OFF.notSentYet,
        repeated: stopped ? OFF.repeatNotSentStopped : OFF.repeatNotSentYet,
        owner: stopped ? OFF.ownerNotSentStopped : OFF.ownerNotSentYet,
    }[about];
    return [...wrap(said, 2), ...(stopped && sync.kind === "ran" ? (stoppedSyncReason(ctx, sync.result) ?? []) : [])];
}
/**
 * The real `off` (slice 2, S4, brief §2 and §5): the local turn-off first, then — on a machine that has a credential — the
 * exclusion is queued for the account and synced once (3 s, silent on failure; a failed write stays queued and is retried by
 * the next verb). T15: the same, from any folder, when the person names the repository.
 */
export async function offVerb(ctx, argv, deps) {
    const { checkName } = await import("../picker.js");
    const names = argv.filter((arg) => !arg.startsWith("-"));
    const only = names.length === 1 && argv.every((arg) => names.includes(arg) || OFF_RECOGNIZED_GLOBAL_FLAGS.includes(arg)) ? checkName(names[0]) : null;
    if (only?.ok === true && only.kind === "owner")
        return await offOwner(ctx, only.key, deps);
    const local = offLocal(ctx, argv, checkName);
    if (local.kind === "exit")
        return local.code;
    const { slug, changed, recorded, accountWasOff, named } = local;
    forgetCommitWork(ctx, slug);
    const hasCredential = loadCredential({ env: ctx.env, home: ctx.home }).kind !== "absent";
    if (!hasCredential) {
        writeLines(ctx.stdout, [...wrap(localWords(local), 2), ...wrap(OFF.note, 2), ...wayBackLines(ctx, slug)]);
        return EXIT.ok;
    }
    const sync = await syncForVerb(ctx, false, deps);
    const again = recorded ? onAgain(ctx, slug) : null;
    if (again !== null)
        return again;
    // Local mode has no account and no other computers.
    if (modeAt(ctx.home) === "local") {
        writeLines(ctx.stdout, [...wrap(localWords(local), 2), ...wrap(OFF.note, 2), ...wayBackLines(ctx, slug)]);
        return EXIT.ok;
    }
    const synced = sync.kind === "ran" && sync.result.kind === "synced" ? sync.result : null;
    const lines = [];
    // It was off here already, and the account is told once more.
    const repeated = recorded && !changed && !accountWasOff;
    if (named && accountWasOff) {
        lines.push(...wrap(OFF.nameAlreadyOffAccount(slug), 2));
    }
    else if (repeated) {
        lines.push(...wrap(synced !== null ? OFF.alreadyOffTold(slug) : OFF.alreadyOffHere(slug), 2));
    }
    else if (!changed) {
        lines.push(...wrap(OFF.alreadyOff, 2));
    }
    else if (accountWasOff) {
        lines.push(...wrap(OFF.alreadyOffAccount, 2));
    }
    else {
        lines.push(...wrap(synced !== null ? OFF.doneSlugAccount(slug) : OFF.doneSlug(slug), 2));
    }
    if (synced !== null && changed && !accountWasOff && synced.unsyncedMachines > 0) {
        lines.push(...wrap(OFF.unsyncedOthers(synced.unsyncedMachines), 2));
    }
    if (synced === null && recorded)
        lines.push(...notSentLines(ctx, sync, repeated ? "repeated" : "repository"));
    lines.push(...wrap(OFF.note, 2));
    lines.push(...wayBackLines(ctx, slug));
    writeLines(ctx.stdout, lines);
    return EXIT.ok;
}
//# sourceMappingURL=status.js.map