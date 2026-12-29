/**
 * `vibecommit backfill` — style guide §10.14, design review D14 · 8A, D15 · 9A; capture 0.7.0, PR 5.
 *
 * Claude Code keeps about 30 days of transcripts and then deletes them. This uploads the ones still on this machine,
 * for the repositories the user chose, once they say yes — and says plainly what goes up of the commits those
 * sessions made (`outside_commits.ts`). It is offered by `connect` (`backfillForConnect`, for its seam) and is a verb in its own right.
 *
 * ## What it is made of
 *
 * - **Which sessions** come from the scan engine (`scanMachine`): folder names and Codex's index, no transcript opened.
 *   Only repos the consent gate admits (`isCaptureAllowed`) are offered, and only sessions with unsent bytes. A session in
 *   a clone with no reflog, over the 50 MiB cap, or from Cursor is left OUT of the count and named in a muted line, so the
 *   offer never promises an upload the run would skip.
 * - **How one is sent** is `closeSession` (the code `finalize` runs): sub-agent streams first, then the main stream, then
 *   — for a session quiet for 30 minutes, or finished and never followed by a hook (`closesWith`) — the seal. Through `deliver()` with `byHook: false`, each clone's own
 *   confinement roots, and the hooks' own offset ledger, so a re-run sends only what is new.
 * - **Each session goes through its OWN agent's dialect** (transport, redaction profile, confinement root); the file is
 *   admitted only if it lies under that agent's transcript root (`admitsTranscript`), which for Codex is
 *   `~/.codex/sessions`.
 * - **The consent gate runs again before EACH session.** The offer is a plan; `vibecommit off` in another terminal during a
 *   long run must stop the rest of that repo, so `uploadOne` asks `isCaptureAllowed` first.
 *
 * ## ⛔ The one transcript read before an upload (exception 1)
 *
 * Alexander ruled (2026-10-24 10:53 EST) that the deleted-sibling case — a folder whose original path is gone and whose
 * encoded name now resolves to a different surviving repo — is CLOSED, not accepted. So, after both the grant y/N and the
 * backfill y/N, one session at a time just before its upload, a Claude Code session has ONE value read from its
 * transcript: the `cwd` of the first record that carries one (`firstRecordedCwd`). It uploads only if that path is
 * absolute, exists, is a git work tree, and is the same clone (common dir) the folder was matched to. This is an exception
 * to D60 §D6 (the client may display transcripts but not analyze them), exception 1: the scan, the picker and the offer open
 * no transcript, and nothing else is read from this one. Codex and Antigravity need no folder check (their indexes already hold the real folder);
 * its exception 2 (P11, 2026-12-04, `paths.ts`) reads a rollout's FIRST LINE, after the same yes and checks, only to tell a
 * session of its own from a sub-agent that travels under its parent's (`codexAdmission`). Cursor records no folder at all (measured, STATIC), so its sessions are never uploaded and are counted instead.
 */
import { lstatSync, realpathSync } from "node:fs";
import { basename, isAbsolute } from "node:path";
import { classifyCodexRollout, codexThreadRows } from "../agents/codex_children.js";
import { codexThreadIdOf } from "../agents/codex_cli.js";
import { isAnotherPiFile } from "../agents/pi_held.js";
import { loadCodexThreadNotes, saveCodexThreadNotes } from "../codex_children_state.js";
import { admitsTranscript, agentIsolatesRecords, DIALECTS, runningAgent } from "../agents/registry.js";
import { BACKFILL, COMMANDS, FINALIZE, REJECTED, SCAN, URLS, shortDate } from "../copy/index.js";
import { captureStanding, grantsUnreadable, hasAnyConsent, isCaptureAllowed } from "../consent.js";
import { folderStandingOf } from "../folder_grants.js";
import { envCredentialToken, loadCredential } from "../credential.js";
import { EXIT } from "../exit.js";
import { firstReflogSeconds, onceStrictRepoSlug, strictProbe, unlessSilent } from "../git.js";
import { FOLDER_REPOSITORY_FORBIDDEN, planChunk } from "../policy.js";
import { CAPTURE_NOT_APPROVED, ingestUrl } from "../post.js";
import { antigravityConversationOf, isCodexFoldId, packedCopyOf, piSessionOf, sessionFileStem } from "../paths.js";
import { commandAncestry } from "../command_ancestry.js";
import { resolveProjectKeys } from "../project.js";
import { TOP_LEVEL_CWD_ONLY, capOf, codexFoldSkipOf, findSubagentTranscriptsChecked, forgetCodexFoldSkips, groupKey, loadTargetRecord, scanTranscriptKeys, stopKeyOf, stopTarget, workTreeRootOf } from "../session_targets.js";
import { SESSION_LIVE_WINDOW_MS } from "../spool.js";
import { hookFired, repliesEnded, runsThisCommand } from "../unhooked.js";
import { forgetOffer } from "../machine_state.js";
import { fileSize, recordCutter } from "../hooks/entry.js";
import { fileState, loadSessionState, sealIsCurrent, sentStreams } from "../state.js";
import { HISTORY } from "../copy/history.js";
import { LOCAL } from "../copy/local.js";
import { isCopyOfDeleted } from "../deleted_copies.js";
import { isAllInCloud, isDeletedFromLocal, isLocals, subagentsInLocal } from "../locals_first.js";
import { isSettled, readDone } from "../history_state.js";
import { deletedPath, isErased, readErased } from "../erased_list.js";
import { modeAt, readMode } from "../mode.js";
import { onDisk, withUnpacked } from "../packed_sessions.js";
import { terminalSafe } from "../printable.js";
import { glyph, paint, renderErrorBlock, tildePath, truncateMiddle, truncatePath, wrap, WRAP_COLUMNS } from "../term.js";
import { canAsk } from "../terminal.js";
import { recallStep } from "./agent_tools.js";
import { writeLines } from "./context.js";
import { askAboutHeld, waitingNames } from "./held.js";
import { credentialProblem } from "./credential_problem.js";
import { authCommandFor, channelCommand, connectCommandFor } from "../install.js";
import { uploadIdentity } from "../upload_account.js";
import { closeSession, closeSpecOf, subagentSizes, unreadableSubagents } from "../close_session.js";
import { ingestUrlUnavailableBlock, resolveSessionTargets } from "./finalize.js";
import { olderThanClone, scanMachine } from "./scan.js";
import { renderVerbHelp } from "../verb_help.js";
/** A transcript larger than this on disk is not offered (the 50 MiB policy cap). Sub-agent streams are not capped. */
const MAX_SESSION_BYTES = 50 * 1024 * 1024;
/** Local mode reads a file of any size, in pieces: the largest sessions hold a good part of the commits. */
const maxSessionBytes = (home) => (modeAt(home) === "local" ? Infinity : MAX_SESSION_BYTES);
/** How long a repo's upload runs before the static `…` line appears (§10.14: "over 4 s"). */
const SLOW_REPO_MS = 4_000;
/** So many unreadable files are named under the summary, one for a session. */
const UNREADABLE_NAMED = 5;
/** The folder check gives up on a transcript that records no `cwd` in its first few MiB. Fails closed. */
const FOLDER_CHECK_MAX_BYTES = 4 * 1024 * 1024;
/** The widest a repo name is drawn before it is cut in the middle (D27). */
const SLUG_MAX = 36;
const ROW_INDENT = 4;
const FOLDER_INDENT = 6;
const COLUMN_GAP = 3;
/** The least a folder path is cut to, so a very wide agents column never leaves it a stub. */
const PATH_MIN = 12;
// ---------------------------------------------------------------------------
// Which sessions
// ---------------------------------------------------------------------------
/** The session id the agent's own hook would report for this file, so the offset ledger is the same one. */
function sessionIdOf(agent, path) {
    const stem = basename(path, ".jsonl");
    if (agent === "codex-cli") {
        // `rollout-<timestamp>-<thread id>.jsonl`: the thread id is the trailing UUID (measured: it is the hook's `session_id`).
        return codexThreadIdOf(path);
    }
    if (agent === "antigravity")
        return antigravityConversationOf(path);
    if (agent === "pi")
        return piSessionOf(path);
    // Claude Code: `<session id>.jsonl`. Cursor: `<conversation id>/<conversation id>.jsonl`.
    return stem === "" ? null : stem;
}
/** How much larger a session is than its packed copy: 3.2 times, over the 1,246 on the author's machine, and rather too much than too little. */
const UNPACKED_TIMES = 4;
/** A regular file's size and time. `lstat`, so a symlink is not a session; metadata only, except of a packed session after the yes (`onDisk`). */
function statFile(path) {
    try {
        const stat = lstatSync(onDisk(path));
        return stat.isFile() ? { size: stat.size, mtimeMs: stat.mtimeMs } : null;
    }
    catch {
        const packed = packedCopyOf(path);
        return packed === null ? null : { size: packed.size * UNPACKED_TIMES, mtimeMs: packed.mtimeMs, packed: packed.size };
    }
}
const isOverSize = (home, found) => (found.packed ?? found.size) > maxSessionBytes(home);
/**
 * Has all of this stream gone to the session's ledger `state`? Of a packed one, whose size nobody knows before it is read: something went, and the session was
 * closed after its last line. A close sends everything first.
 */
function allSent(state, fileKey, found) {
    const { sentOffset } = fileState(state, fileKey);
    return found.packed === undefined ? sentOffset >= found.size : sentOffset > 0 && sealIsCurrent(state) && state.finalized.at >= found.mtimeMs;
}
/**
 * Plan the offer from a scan. ⛔ Opens no transcript: a session's size is its `lstat`, and "unsent" is a comparison with the
 * offset ledger the hooks already keep — a state file, not a transcript.
 */
export function planBackfill(ctx, scanFn = scanMachine) {
    const scanned = scanFn(ctx.home, ctx.env);
    // Asked of git here and not read from the scan: `connect`'s seam hands this the picker's repos and not the scan's whole answer.
    const reflogOf = new Map();
    const firstReflogOf = (clone) => {
        if (!reflogOf.has(clone))
            reflogOf.set(clone, unlessSilent(() => firstReflogSeconds(clone, strictProbe)));
        return reflogOf.get(clone) ?? null;
    };
    const keysOf = new Map();
    const keysFor = (clone) => {
        if (!keysOf.has(clone))
            keysOf.set(clone, unlessSilent(() => resolveProjectKeys(clone, true)));
        return keysOf.get(clone) ?? null;
    };
    let gitSilent = scanned.notListed.gitSilentSessions ?? 0;
    let recordUnreadable = 0;
    /** A second file with the id of a recorded session (`agents/pi_held.ts`) is not offered, and neither is one whose record can't be read. */
    const isTaken = (path) => {
        try {
            return isAnotherPiFile(ctx.home, path);
        }
        catch {
            recordUnreadable += 1;
            return true;
        }
    };
    const repos = [];
    const noReflog = new Map();
    const notes = loadCodexThreadNotes(ctx.home);
    let total = 0;
    let cursorSessions = 0;
    let overSize = 0;
    const local = modeAt(ctx.home) === "local";
    const wasLocal = readMode(ctx.home).kind === "ok";
    const erased = readErased(ctx.home);
    // One that local mode recorded goes with the links of its commits (`upload_history.ts`). From here it would go without, and they couldn't follow.
    const heldHere = new Set();
    const isHeld = (sessionId) => !local && wasLocal && isLocals(ctx.home, sessionId) && heldHere.add(sessionId) !== undefined;
    const deletedHere = new Set();
    const isDeletedHere = (sessionId) => sessionId !== null && isDeletedFromLocal(ctx.home, sessionId) && deletedHere.add(sessionId) !== undefined;
    // A Codex sub-agent goes with its session, so it stays with it too. That one is counted, this one isn't.
    const parentOf = !local && wasLocal ? subagentsInLocal(ctx.home) : new Map();
    const staysWithParent = (sessionId) => {
        const parentId = !local && wasLocal ? (notes.get(sessionId)?.parent ?? parentOf.get(sessionId)) : undefined;
        return parentId !== undefined && (isDeletedFromLocal(ctx.home, parentId) || (isLocals(ctx.home, parentId) && !isAllInCloud(ctx.home, parentId)));
    };
    const isGone = (sessionId) => erased === "unreadable" || (sessionId !== null && (erased.has(sessionId) || isHeld(sessionId) || staysWithParent(sessionId)));
    const sentWhole = [];
    const waiting = new Set(waitingNames(ctx.home));
    const notInAccount = [];
    for (const repo of local ? [...scanned.repos, ...(scanned.withoutRemote ?? [])] : scanned.repos) {
        if (waiting.has(repo.slug)) {
            notInAccount.push(repo.slug);
            continue;
        }
        const candidates = [];
        const admitted = new Map();
        for (const member of repo.members ?? []) {
            const keys = keysFor(member.clone);
            // The scan found a repository here, so "none" is no answer either.
            if (keys === null || keys === "silent") {
                gitSilent += 1;
                continue;
            }
            if (!admitted.has(member.clone)) {
                admitted.set(member.clone, isCaptureAllowed(ctx.home, keys, () => repo.slug));
            }
            if (admitted.get(member.clone) !== true)
                continue;
            const found = statFile(member.session.path);
            if (found === null || isTaken(member.session.path))
                continue;
            const sessionId = sessionIdOf(member.agent, member.session.path);
            if (isGone(sessionId))
                continue;
            if (sessionId === null ? found.size === 0 : allSent(loadSessionState(ctx.home, { repoKey: member.clone, sessionId }), "main", found)) {
                const first = local && member.agent !== "cursor" ? firstReflogOf(member.clone) : null;
                if (typeof first === "number" && !olderThanClone(found.mtimeMs, first))
                    sentWhole.push({ ...candidateOf(member, repo.slug, sessionId, found), firstReflogSec: first });
                continue;
            }
            if (member.agent === "codex-cli" && sessionId !== null && codexChildSettled(ctx.home, notes, sessionId, found))
                continue;
            if (member.agent === "cursor") {
                cursorSessions += 1;
                continue;
            }
            // A clone with no reflog skips backfill entirely: its transcripts cannot be told from a previous repo's at the same path.
            const firstReflogSec = firstReflogOf(member.clone);
            if (firstReflogSec === "silent") {
                gitSilent += 1;
                continue;
            }
            if (firstReflogSec === null) {
                noReflog.set(member.clone, (noReflog.get(member.clone) ?? 0) + 1);
                continue;
            }
            // ⛔ The scan's own test once more: it makes none where git told it that there is no reflog, whatever the reason.
            if (olderThanClone(found.mtimeMs, firstReflogSec))
                continue;
            if (isOverSize(ctx.home, found)) {
                overSize += 1;
                continue;
            }
            if (isDeletedHere(sessionId))
                continue;
            candidates.push({ ...candidateOf(member, repo.slug, sessionId, found), firstReflogSec });
        }
        if (candidates.length === 0)
            continue;
        // Oldest first: the order a re-run resumes in.
        candidates.sort((a, b) => a.mtimeMs - b.mtimeMs || (a.path < b.path ? -1 : 1));
        repos.push({ slug: repo.slug, candidates });
        total += candidates.length;
    }
    const outside = [];
    const parent = planParentSessions(ctx, scanned, notes, isTaken, isGone, isDeletedHere, outside);
    total += parent.length;
    return {
        repos,
        parent,
        total,
        cursorSessions,
        overSize,
        gitSilent,
        recordUnreadable,
        folderGone: countFolderGone(ctx.home, scanned.withoutFolder ?? [], isGone),
        ...(local ? { sent: sentWhole, outside } : {}),
        ...(notInAccount.length === 0 ? {} : { notInAccount }),
        ...(heldHere.size === 0 ? {} : { heldHere: { count: countNotMoved(ctx.home, heldHere), command: channelCommand(ctx.env, ctx.selfPath ?? "", LOCAL.toCloudCommand) } }),
        ...(deletedHere.size === 0 ? {} : { deletedHere: deletedHere.size }),
        noReflog: [...noReflog.entries()].map(([path, sessions]) => ({ path, sessions })).sort((a, b) => (a.path < b.path ? -1 : 1)),
    };
}
/** Those that no account has yet. */
function countNotMoved(home, sessions) {
    const moved = new Set(readDone(home).flatMap((one) => (isSettled(one) ? [one.id] : [])));
    return [...sessions].filter((id) => !moved.has(id)).length;
}
/** How many sessions whose folder is gone never went. The ones recorded while their folder was there are not left out of anything. */
function countFolderGone(home, members, isGone) {
    if (members.length === 0)
        return 0;
    const sent = sentStreams(home);
    return members.filter(({ agent, session }) => {
        const id = sessionIdOf(agent, session.path);
        return !isGone(id) && (id === null || !(sent.has(sessionFileStem(id)) || sent.has(`agent-${id}`)));
    }).length;
}
/**
 * The sessions run from folders outside every repository, minus those already fully delivered. ⛔ Opens no transcript. Offered only
 * where this machine consents to anything at all. Only a dialect that can isolate records (Claude Code and Codex; see `isolatesContentRecords`):
 * Cursor records no folder, so it is not offered. A session whose target
 * record says it is settled with every target's ledger at its end is done; one that touched nothing chosen is re-checked each run
 * (cheap, and a later grant may change the answer), which the offer says plainly.
 */
function planParentSessions(ctx, scanned, notes, isTaken, isGone, isDeletedHere, 
/** Filled with the ones that are done. */
doneOnes) {
    const nowMs = (ctx.now ?? (() => new Date()))().getTime();
    if (!hasAnyConsent(ctx.home))
        return [];
    const out = [];
    for (const folder of scanned.folders ?? []) {
        for (const member of folder.members ?? []) {
            // ⛔ C28: only a dialect that can isolate records (`isolatesContentRecords`) is offered here: a parent-folder session is judged by the
            // repos its records name, and a dialect that cannot keep one repo's copy free of another's would send every repo it named the
            // others' prompts and output. Such a session is uploaded, if at all, by the in-repo path, to the repo it ended in.
            if (!agentIsolatesRecords(member.agent))
                continue;
            const found = statFile(member.session.path);
            if (found === null || isOverSize(ctx.home, found) || isTaken(member.session.path))
                continue;
            const sessionId = sessionIdOf(member.agent, member.session.path);
            if (sessionId === null || isGone(sessionId))
                continue;
            if (member.agent === "codex-cli" && codexChildSettled(ctx.home, notes, sessionId, found))
                continue;
            const done = parentDone(ctx.home, ctx.env, sessionId, member.session.path, found, nowMs - found.mtimeMs >= SESSION_LIVE_WINDOW_MS);
            if (!done && isDeletedHere(sessionId))
                continue;
            (done ? doneOnes : out).push({
                agent: member.agent,
                sessionId,
                path: member.session.path,
                dir: folder.path,
                mtimeMs: found.mtimeMs,
                startedMs: member.session.startedMs ?? member.session.mtimeMs,
                size: found.size,
            });
        }
    }
    return out.sort((a, b) => a.mtimeMs - b.mtimeMs || (a.path < b.path ? -1 : 1));
}
/**
 * A Codex thread a previous run found to be a sub-agent, with nothing left for a run to do (`codex_children_state.ts`): sent with its
 * parent to its current size, judged unable to fold, or naming no parent. Opens no transcript: notes and ledgers only.
 */
function codexChildSettled(home, notes, threadId, found) {
    const note = notes.get(threadId);
    if (note === undefined)
        return false;
    if (note.parent === null || note.skip !== undefined)
        return true;
    return ledgersOf(home, note.parent).some((state) => allSent(state, `agent-${threadId}`, found));
}
/**
 * Has this target's ledger sent EVERY stream of the session to its end (C29 ii)? The main stream to `mainEof` and each delegated file to
 * its own size, or to its ceiling (`capOf`) where there is one (a folder never sends past what was scanned).
 */
function streamsSentTo(state, mainEof, subs, sizeCap) {
    if (fileState(state, "main").sentOffset < mainEof)
        return false;
    for (const sub of subs) {
        const to = sizeCap === undefined ? sub.size : Math.min(sub.size, capOf(sizeCap, sub.fileKey));
        if (fileState(state, sub.fileKey).sentOffset < to)
            return false;
    }
    return true;
}
/**
 * Nothing a backfill could add for this session, under TODAY's consent and the file's CURRENT size (C18 #9, #10). Needs no transcript
 * read: it is decided from the session's target record and its ledgers.
 *
 *   - discovery is settled (the whole transcript was read and no root is waiting);
 *   - every repo root the record names that is GRANTED NOW has a target whose ledger has sent to the current end of the file and
 *     holds nothing back. A repo granted after the session was last uploaded has no target yet, so the session is offered again,
 *     and the run then uploads only the repos that still owe bytes;
 *   - the folder decision still holds: a folder target is done only when the scan reached the current end AND its ledger sent that
 *     far (bytes appended since are offered, not skipped for ever), and a session that named no repository at all whose launch
 *     folder is granted now but has no folder target yet is not done.
 */
function parentDone(home, env, sessionId, transcriptPath, found, quiet) {
    const record = loadTargetRecord(home, sessionId);
    if (record === null || !record.settled)
        return false;
    // Of a packed session: what the scan saw is all of it, when the scan came after its last line.
    if (found.packed !== undefined && record.updatedAt < found.mtimeMs)
        return false;
    const size = found.packed === undefined ? found.size : (record.scan.main?.size ?? -1);
    // ⛔ C29 (i): THE SCAN MUST HAVE SEEN EVERY STREAM AS IT IS NOW. `settled` says the streams that were scanned were read to their end;
    // it says nothing about a delegated file that appeared, or a file that GREW, since. Each stream's cursor remembers the size it
    // scanned (`size`), so a stream whose file is a different size now has unread bytes, and a stream with no cursor at all was never read.
    // A directory that cannot be LISTED is not an empty one (C17 #2): the delegated streams are unknown, so the session is not done.
    // `plan`: before the yes, so no Codex child's first line is read here; a child is offered on its own row and judged after the yes.
    const listing = findSubagentTranscriptsChecked(home, env, transcriptPath, "plan");
    if (listing.listFailed)
        return false;
    const subs = listing.found;
    let scanCurrent = record.scan.main?.size === size;
    for (const sub of subs)
        if (record.scan[sub.fileKey]?.size !== sub.size)
            scanCurrent = false;
    // The one exception is C21 #3: a FOLDER target the server refused for good can never be sent, so bytes appended after the refusal do
    // not bring the session back (they could only ever be sent under that same folder).
    const folderRefused = record.targets.some((t) => t.kind === "folder" && record.stopped[stopKeyOf(t)] !== undefined);
    if (!scanCurrent && !folderRefused)
        return false;
    // ⛔ C29 (ii), the same rule for what was SENT: every stream of the target (main and each delegated file), not main alone.
    const sentToEnd = (target) => {
        const state = loadSessionState(home, { repoKey: target.ledgerKey, sessionId });
        // ⛔ C35 (v): A QUIET SESSION IS NOT DONE UNTIL IT IS SEALED. An upload made while the transcript was recent or running leaves the target
        // unfinalized; once the file has been quiet for the live window `uploadParent` would seal it, so the session must be offered again
        // for that. (One left open in the middle of an answer is not offered for that: `quiet` is false.)
        return state.endHold === null && streamsSentTo(state, size, subs, undefined) && (sealIsCurrent(state) || !quiet);
    };
    const owed = new Set();
    for (const info of Object.values(record.roots)) {
        if (info.state !== "repo")
            continue;
        if (captureStanding(home, { worktree: info.toplevel, consent: info.commonDir }, info.slug) !== "granted")
            continue;
        owed.add(groupKey(info));
    }
    for (const key of owed) {
        const target = record.targets.find((t) => t.kind === "repo" && t.groupKey === key);
        // A target the server refused for good (C3: `record.stopped`) owes nothing: it can never be sent, and `status` names it. Without
        // this the session would be offered again on every run and then reported with the wrong reason.
        if (target !== undefined && record.stopped[stopKeyOf(target)] !== undefined)
            continue;
        if (target === undefined || !sentToEnd(target))
            return false;
    }
    const noRepoNamed = Object.keys(record.roots).length === 0 && record.unresolved.length === 0;
    const folder = record.targets.find((t) => t.kind === "folder");
    if (folder !== undefined) {
        if (record.stopped[stopKeyOf(folder)] !== undefined)
            return true;
        if (noRepoNamed && folderStandingOf(home, folder.folder ?? "") === "granted") {
            return record.scan.main?.offset === size && sentToEnd(folder);
        }
        return true;
    }
    if (noRepoNamed && record.launchFolder !== null) {
        try {
            if (folderStandingOf(home, realpathSync(record.launchFolder)) === "granted")
                return false;
        }
        catch {
            // A launch folder that is gone cannot be a folder target.
        }
    }
    return true;
}
function candidateOf(member, slug, sessionId, found) {
    return {
        agent: member.agent,
        slug,
        sessionId,
        path: member.session.path,
        dir: member.dir,
        clone: member.clone,
        commonDir: member.commonDir,
        mtimeMs: found.mtimeMs,
        startedMs: member.session.startedMs ?? member.session.mtimeMs,
        size: found.size,
    };
}
// ---------------------------------------------------------------------------
// The offer
// ---------------------------------------------------------------------------
const AGENT_ORDER = DIALECTS.map((dialect) => dialect.id);
function folderRows(repo) {
    const byDir = new Map();
    for (const candidate of repo.candidates) {
        const counts = byDir.get(candidate.dir) ?? { "claude-code": 0, "codex-cli": 0, cursor: 0, antigravity: 0, pi: 0 };
        counts[candidate.agent] += 1;
        byDir.set(candidate.dir, counts);
    }
    const sum = (counts) => AGENT_ORDER.reduce((n, id) => n + counts[id], 0);
    return [...byDir.entries()]
        .map(([dir, counts]) => ({ dir, counts }))
        // The folder with the most sessions first, then by path, so the order is the same on every run.
        .sort((a, b) => sum(b.counts) - sum(a.counts) || (a.dir < b.dir ? -1 : 1));
}
/** The muted lines under the repo list: what is NOT offered, and why. Each is a claims row. */
function notOfferedLines(plan, colour, home) {
    const lines = [];
    if (plan.cursorSessions > 0)
        lines.push(...wrap(BACKFILL.cursorNotUploaded(plan.cursorSessions), ROW_INDENT));
    if (plan.overSize > 0)
        lines.push(...wrap(BACKFILL.overSizeNote(plan.overSize), ROW_INDENT));
    for (const clone of plan.noReflog) {
        // Left-cut to leave room for the sentence around it (§13.4); the clone's last segments identify it.
        lines.push(...wrap(BACKFILL.noReflogNote(clone.sessions, truncatePath(tildePath(clone.path, home), 40)), ROW_INDENT));
    }
    if (plan.heldHere !== undefined && plan.heldHere.count > 0)
        lines.push(...wrap(HISTORY.heldHere(plan.heldHere.count, plan.heldHere.command), ROW_INDENT));
    if (plan.deletedHere !== undefined) {
        const words = readErased(home, deletedPath(home)) === "unreadable" ? HISTORY.deletedListUnreadable : HISTORY.deletedHere;
        lines.push(...wrap(words(plan.deletedHere), ROW_INDENT));
    }
    if (plan.notInAccount !== undefined)
        lines.push(...wrap(BACKFILL.notInAccount(plan.notInAccount.map((name) => terminalSafe(name)).join(", "), plan.notInAccount.length), ROW_INDENT));
    if ((plan.folderGone ?? 0) > 0)
        lines.push(...wrap(BACKFILL.folderGoneNote(plan.folderGone), ROW_INDENT));
    return lines.map((line) => paint(colour, "muted", line));
}
/**
 * The offer, as lines (§10.14, as VQ redrew it after the PR 5 review). SGR roles: `text` the repo rows and the question,
 * `muted` the folder rows and the not-offered lines. `nowMs` is an argument so a golden file pins the clock.
 *
 * ## Widths
 *
 * ⛔ A folder path is cut from the LEFT to fit 80 columns whatever the slug width (§13.4, D27): the folder column is never
 * narrowed to the slug column. The right-hand text (counts, agents) starts at one shared column: the slug column, or further
 * right if a path needs it, and never so far that a line passes 80.
 */
export function renderOffer(plan, options) {
    const { colour, home, nowMs } = options;
    const countsOf = (repo) => `${BACKFILL.notYetUploaded(repo.candidates.length)} · ${SCAN.since(shortDate(Math.min(...repo.candidates.map((candidate) => candidate.startedMs)), nowMs))}`;
    const agentsOf = (counts) => AGENT_ORDER.filter((id) => counts[id] > 0)
        .map((id) => `${SCAN.agent[id]} ${counts[id]}`)
        .join(" · ");
    const folders = plan.repos.map((repo) => folderRows(repo));
    const widestRight = Math.max(0, ...plan.repos.map(countsOf).map((text) => text.length), ...folders.flatMap((rows) => rows.map((row) => agentsOf(row.counts).length)));
    // The column the right-hand text may start at without passing 80.
    const limit = WRAP_COLUMNS - widestRight;
    const slugWidth = Math.max(8, Math.min(SLUG_MAX, ...[Math.max(0, ...plan.repos.map((repo) => repo.slug.length))], limit - ROW_INDENT - COLUMN_GAP));
    const pathCap = Math.max(PATH_MIN, limit - FOLDER_INDENT - 2);
    const pathOf = (dir) => truncatePath(tildePath(dir, home), pathCap);
    const longestPath = Math.max(0, ...folders.flatMap((rows) => rows.map((row) => pathOf(row.dir).length)));
    const column = Math.max(ROW_INDENT + slugWidth + COLUMN_GAP, FOLDER_INDENT + longestPath + 2);
    // T7 (4.9): inside `connect` (`standalone: false`) the offer is the optional one: its own heading and note. Standalone is unchanged.
    const inConnect = options.standalone === false;
    const lines = [""];
    if (plan.repos.length > 0) {
        lines.push(...(inConnect ? [`  ${paint(colour, "strong", BACKFILL.offerHeadingOptional)}`] : wrap(BACKFILL.offerHeading(plan.repos.length, true), 2)), "");
    }
    for (const [index, repo] of plan.repos.entries()) {
        lines.push(`${" ".repeat(ROW_INDENT)}${paint(colour, "text", `${truncateMiddle(repo.slug, slugWidth).padEnd(column - ROW_INDENT)}${countsOf(repo)}`)}`);
        for (const row of folders[index]) {
            lines.push(`${" ".repeat(FOLDER_INDENT)}${paint(colour, "muted", `${pathOf(row.dir).padEnd(column - FOLDER_INDENT)}${agentsOf(row.counts)}`)}`);
        }
    }
    const parent = plan.parent ?? [];
    if (parent.length > 0) {
        // R4: sessions run from folders outside a repository. Their repositories are not known until the transcript is read, after the
        // yes, so this block says what will be CHECKED and what the check can find: never a promise of an upload.
        if (plan.repos.length > 0)
            lines.push("");
        lines.push(...wrap(BACKFILL.parentHeading(parent.length), 2), "");
        const byDir = new Map();
        for (const candidate of parent)
            byDir.set(candidate.dir, (byDir.get(candidate.dir) ?? 0) + 1);
        const rows = [...byDir.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
        const parentCap = Math.max(PATH_MIN, WRAP_COLUMNS - ROW_INDENT - COLUMN_GAP - BACKFILL.parentRowCounts(99999).length);
        const shown = rows.map(([dir, count]) => ({ path: truncatePath(tildePath(dir, home), parentCap), count }));
        const width = Math.max(...shown.map((row) => row.path.length));
        for (const row of shown) {
            lines.push(`${" ".repeat(ROW_INDENT)}${paint(colour, "text", `${row.path.padEnd(width + COLUMN_GAP)}${BACKFILL.parentRowCounts(row.count)}`)}`);
        }
        lines.push("", ...wrap(BACKFILL.parentNote, ROW_INDENT).map((line) => paint(colour, "muted", line)));
    }
    const notOffered = notOfferedLines(plan, colour, home);
    if (notOffered.length > 0)
        lines.push("", ...notOffered);
    lines.push("", ...(inConnect ? BACKFILL.uploadNoteOptional : BACKFILL.uploadNote).map((line) => `  ${line}`), "");
    return lines;
}
// ---------------------------------------------------------------------------
// The folder check — exception 1. It no longer reads a transcript itself.
// ---------------------------------------------------------------------------
/**
 * The `cwd` of the transcript's first record that has one. ⛔ ONE VALUE, and ONE READER: this is a call to
 * `scanTranscriptKeys` (`session_targets.ts`, R13 · D15 · A), the only code that reads a field out of a transcript, with
 * the spec narrowed to a top-level `cwd` and nothing else, so the 10-24 one-value reading of D60 §D6 exception 1 is exactly
 * what backfill's own check still does. `none` (no record carries one in the first `FOLDER_CHECK_MAX_BYTES`) and
 * `unreadable` (the file cannot be opened) both fail closed — the session is skipped — but they are different facts and
 * are told apart.
 */
export function firstRecordedCwd(path) {
    const scan = scanTranscriptKeys(path, 0, FOLDER_CHECK_MAX_BYTES, TOP_LEVEL_CWD_ONLY, {
        first: true,
        includeUnterminatedTail: true,
    });
    if (scan.kind === "unreadable")
        return { kind: "unreadable" };
    const found = scan.hits.find((hit) => hit.kind === "cwd");
    return found === undefined ? { kind: "none" } : { kind: "found", cwd: found.value };
}
/**
 * Does the folder the session recorded still resolve to the clone it was matched to? "silent": git didn't say.
 *
 * ⛔ The recorded value must be ABSOLUTE. A relative one (`.`) would resolve against whatever directory this process runs in,
 * and a crafted transcript could then name the clone it is run from.
 */
function folderMatches(recorded, commonDir) {
    if (!isAbsolute(recorded))
        return false;
    try {
        const folder = realpathSync(recorded);
        return unlessSilent(() => resolveProjectKeys(folder, true)?.consent === commonDir);
    }
    catch {
        // Deleted, or not reachable: a folder that is not this clone.
        return false;
    }
}
// ---------------------------------------------------------------------------
// One session
// ---------------------------------------------------------------------------
/**
 * Is the session closed with this upload? Never the one that runs this command (§6). Else when its file has been quiet for 30 minutes, or when no hook ever fired
 * for it, and so none will close it, and nothing in it is still being answered. Asked under the session's lock, after what its hooks left was sent.
 * `open`: nobody else closes it either. ⛔ Not said of the session that runs this command: its agent would read how to close its own turn in the middle.
 */
function closesWith(ctx, found, path, sessionId, ledgerKeys) {
    const nowMs = ctx.now().getTime();
    const hooked = hookFired(ctx.home, sessionId, ledgerKeys);
    const over = nowMs - found.mtimeMs >= SESSION_LIVE_WINDOW_MS || (!hooked && repliesEnded(ctx.home, ctx.env, path, found.size, nowMs));
    const running = runsThisCommand(ctx.env, sessionId);
    return { seal: over && !running, open: !over && !hooked && !running };
}
const unreadable = (path) => ({ kind: "failed", reason: BACKFILL.subagentUnreadable, ...(path === null ? {} : { unread: path }) });
/** The disposition classes of §10.14, from what the close returned. `open`: the session's id, when the close left its last turn open and nobody else closes it. */
function classify(outcome, open) {
    // Nothing went, and not because everything had: true under every outcome, also a `delivered` that owed no seal.
    // The same where a part went and the rest is stuck.
    if ("delivery" in outcome) {
        const { delivery } = outcome;
        const why = delivery.kind === "nothing-to-send" ? delivery.why : delivery.kind === "attempted" ? delivery.stuck : undefined;
        if (why === "read-failed") {
            return outcome.kind === "subagents-held" ? unreadable(outcome.path ?? null) : { kind: "failed", reason: BACKFILL.couldntBeRead };
        }
        if (why === "unwritable")
            return { kind: "failed", reason: BACKFILL.stateNotSaved };
        if (why === "subagents-left")
            return { kind: "failed", reason: BACKFILL.subagentLeft };
    }
    switch (outcome.kind) {
        case "stopped":
            return { kind: "rejected" };
        case "delivered":
            return { kind: "uploaded", ...(open === undefined ? {} : { open }) };
        case "sealed":
        case "already":
        case "refused":
        case "unacknowledged":
            return { kind: "uploaded" };
        case "never-captured":
            return { kind: "failed", reason: BACKFILL.refusedByServer };
        case "paused":
        // Never here: backfill sets no byte budget (`CloseSessionInput.mayContinue`). Read as busy: a later run uploads what is left.
        case "lock-lost":
            // C25: another writer took the session while this run held it; nothing more was written. The session is "busy", as when the
            // lock could not be had at all, and a later run uploads what is left.
            return { kind: "skipped", reason: BACKFILL.parentBusy };
        case "not-delivered":
        case "subagents-held": {
            const delivery = outcome.delivery;
            if (delivery.kind === "stopped")
                return { kind: "rejected" };
            if (delivery.kind === "nothing-to-send")
                return { kind: "uploaded" };
            if (delivery.kind === "no-repo")
                return { kind: "failed", reason: BACKFILL.noRepoIdentity };
            if (delivery.disposition === "ok")
                return { kind: "uploaded" };
            if (delivery.disposition === "fatal")
                return { kind: "rejected" };
            if (delivery.disposition === "later") {
                // A 403 is `later` by status (`policy.ts`), so the two refusals that share it are told apart by their CODE: an older
                // server's `capture_not_approved` (approval is retired, A78, but nothing is dropped) HOLDS the repo with the generic hold
                // line; a repo another org owns FAILS the session with its reason (`resolve_repository`'s ownership oracle). Neither is
                // "the server is busy", which is what stops a run.
                if (delivery.detail?.code === CAPTURE_NOT_APPROVED)
                    return { kind: "held" };
                // The account doesn't have its repository, which says nothing about the sessions behind it.
                if (delivery.held === true)
                    return { kind: "failed", reason: BACKFILL.notOnThere };
                if (delivery.detail?.code === "repository_forbidden") {
                    return { kind: "failed", reason: BACKFILL.repositoryForbidden };
                }
                // A 400 that may not be final is about this session's bytes, not about the server: this session failed for now, and the run goes on.
                if (delivery.refusalHeld === true)
                    return { kind: "failed", reason: BACKFILL.refusedByServer, refused: true };
                return { kind: "stopped", unreachable: delivery.unreachable === true };
            }
            return { kind: "failed", reason: BACKFILL.refusedByServer, refused: true };
        }
    }
}
/** The most of a stream any of the session's target ledgers has sent. */
function sentAcrossTargets(home, sessionId, fileKey) {
    return Math.max(0, ...ledgersOf(home, sessionId).map((state) => fileState(state, fileKey).sentOffset));
}
/** What each target of the session was sent. */
const ledgersOf = (home, sessionId) => (loadTargetRecord(home, sessionId)?.targets ?? []).map(({ ledgerKey }) => loadSessionState(home, { repoKey: ledgerKey, sessionId }));
const CODEX_SKIP_REASON = {
    header: BACKFILL.codexHeaderUnreadable,
    "no-parent": BACKFILL.codexNoParent,
    "parent-unmatched": BACKFILL.codexParentUnmatched,
};
/**
 * ⛔ D60 §D6 EXCEPTION 2 (P11, 2026-12-04; `paths.ts`): is this Codex rollout a session of its own, or a sub-agent that travels under its
 * parent's session? Its first line says, and it is read only here: after the yes, the consent check and the admission rules before
 * this call. A rollout that is not a root is never uploaded under its own id: a child goes with its parent (the parent's close sends
 * it first, `findSubagentTranscriptsChecked`), and one that cannot be told or matched is skipped with its reason.
 */
function codexAdmission(run, path, closeParent, refusalOf) {
    const what = classifyCodexRollout(path, run.codexIndex());
    if (what.kind === "root")
        return null;
    if (what.kind === "skip") {
        // A sub-agent naming no parent never will: noted, so it is not offered again. The other skips are re-checked on the next run.
        const own = codexThreadIdOf(path);
        if (what.why === "no-parent" && own !== null && isCodexFoldId(own))
            run.learned.set(own, { parent: null });
        return { kind: "skipped", reason: CODEX_SKIP_REASON[what.why] };
    }
    const fileKey = `agent-${what.childId}`;
    run.learned.set(what.childId, { parent: what.parentId });
    const parentId = what.parentId;
    run.children.push({
        parentId,
        childId: what.childId,
        fileKey,
        path,
        sentBefore: sentAcrossTargets(run.ctx.home, parentId, fileKey),
        closeParent: (parentPath) => closeParent(parentPath, parentId),
        refusal: (parentPath) => (parentPath === undefined ? refusalOf(path, what.childId) : refusalOf(parentPath, parentId)),
    });
    return { kind: "deferred" };
}
/**
 * A Codex sub-agent's outcome, once every session of the run has gone: sent with its parent this run, already sent before it, or
 * skipped: its parent was not uploaded; it ran in a different folder from its parent (`findCodexChildren` looks only in the parent's
 * folder: a stated residual); or the discovery judged it unable to fold (`codexChildMayFold`: its parent's session was declared over
 * before it started, or went a day without a delivery and was never declared over). `parentClose` is the close `closeCodexParents`
 * ran for it, if any. A child the discovery never judged is never noted: the next run judges it again.
 */
function codexChildResult(run, child, parentClose) {
    const home = run.ctx.home;
    // Before what was sent: a part may have gone, and the rest not.
    if (parentClose?.kind === "failed" || parentClose?.kind === "held" || (parentClose !== undefined && isNoNow(parentClose)))
        return parentClose;
    const sent = sentAcrossTargets(home, child.parentId, child.fileKey);
    // ⛔ Before the file is measured, which unpacks it.
    const refused = sent > 0 ? child.refusal() : null;
    if (refused !== null && isNoNow(refused))
        return sent > child.sentBefore ? { kind: "uploaded" } : refused;
    const part = sent > 0 && recordsAfter(child.path, sent);
    if (!part && sent > child.sentBefore)
        return { kind: "uploaded" };
    if (!part && sent > 0)
        return { kind: "skipped", reason: BACKFILL.codexAlreadySent };
    if (!part && sentAcrossTargets(home, child.parentId, "main") === 0)
        return { kind: "skipped", reason: BACKFILL.codexParentNotUploaded };
    if (codexFolderDiffers(run, child)) {
        run.learned.set(child.childId, { parent: child.parentId, skip: "folder" });
        return { kind: "skipped", reason: CODEX_CHILD_SKIP_REASON.folder };
    }
    // Whenever that part went: this run may have sent it before it met the child.
    if (part)
        return { kind: "failed", reason: BACKFILL.codexPartSent };
    const verdict = codexFoldSkipOf(child.parentId, child.fileKey);
    if (verdict === undefined) {
        // The discovery did not skip it and it did not go: the discovery never listed it. Not noted: the next run tries again.
        return { kind: "skipped", reason: BACKFILL.codexParentUnmatched };
    }
    run.learned.set(child.childId, { parent: child.parentId, skip: verdict });
    return { kind: "skipped", reason: CODEX_CHILD_SKIP_REASON[verdict] };
}
/** Somebody turned it off, erased it or deleted it since the yes. */
const isNoNow = (result) => result.kind === "skipped" && [BACKFILL.turnedOff, BACKFILL.erased, BACKFILL.deletedHere, BACKFILL.deletedCopy].some((reason) => reason === result.reason);
/** Is there more to send after `sent`? Not a last line that was never finished and is longer than a request may be: it never goes. Nor a file that is gone. */
function recordsAfter(path, sent) {
    const size = fileSize(path) ?? 0;
    if (size <= sent)
        return false;
    try {
        return planChunk(recordCutter(path), sent, size).kind !== "wait";
    }
    catch {
        return true;
    }
}
/** The child's index row names a different folder from its parent's. */
function codexFolderDiffers(run, child) {
    const index = run.codexIndex();
    const own = index?.get(child.childId);
    const parent = index?.get(child.parentId);
    return own !== undefined && parent !== undefined && own.cwd !== parent.cwd;
}
/**
 * The parents this run never took through discovery, judged now, once each: a child offered alone (its parent already sent to its end,
 * so not in the offer) is otherwise never discovered, and would be judged on nothing. The parent's discovery runs (its line-1 reads were
 * made by `codexAdmission` already); only a parent with one of these children LISTED (it can fold) is closed, to send it. A parent whose
 * children cannot fold is not closed: a close would send a seal for nothing.
 */
async function closeCodexParents(run) {
    const { home, env } = run.ctx;
    const closed = new Map();
    const judged = new Set();
    for (const child of run.children) {
        if (run.closed.has(child.parentId) || judged.has(child.parentId))
            continue;
        if (sentAcrossTargets(home, child.parentId, child.fileKey) > child.sentBefore || codexFolderDiffers(run, child))
            continue;
        const parent = run.codexIndex()?.get(child.parentId);
        if (parent === undefined)
            continue;
        judged.add(child.parentId);
        // ⛔ AGAIN, BEFORE THE DISCOVERY, WHICH UNPACKS AND READS THEM: other sessions went since these were met, and somebody can have said no.
        const refused = child.refusal(parent.rollout) ?? run.children.flatMap((c) => (c.parentId === child.parentId ? (c.refusal() ?? []) : [])).find(isNoNow);
        if (refused !== undefined) {
            closed.set(child.parentId, refused);
            continue;
        }
        await withUnpacked(home, async () => {
            const listing = findSubagentTranscriptsChecked(home, env, parent.rollout);
            const owed = new Set(run.children.filter((c) => c.parentId === child.parentId).map((c) => c.fileKey));
            if (listing.listFailed || !listing.found.some((stream) => owed.has(stream.fileKey)))
                return;
            closed.set(child.parentId, await child.closeParent(parent.rollout));
        });
    }
    return closed;
}
const CODEX_CHILD_SKIP_REASON = {
    late: BACKFILL.codexParentSealed,
    idle: BACKFILL.codexSessionIdle,
    folder: BACKFILL.codexOtherFolder,
};
/**
 * U5b — what a session's recorded firings are replayed with (`finalize.takeSessionLock`), under the lock `resolveSessionTargets` takes, BEFORE
 * the close reads the spool union: after U6 the hook promotes nothing and writes no state file, so a replay is the only thing that does.
 */
function replayConfigOf(run) {
    const { ctx } = run;
    return { home: ctx.home, env: ctx.env, nodeVersion: ctx.nodeVersion, identity: uploadIdentity(ctx.home, { url: run.url, env: ctx.env }), url: run.url };
}
/** A replay that left a firing unconsumed: no close, so no seal over lines it still owes. A rejected credential is the run's `rejected`. */
function replayStopped(step) {
    return step.kind === "fatal" && step.why === "rejected" ? { kind: "rejected" } : { kind: "failed", reason: BACKFILL.replayStopped };
}
/**
 * The server refuses a close on a request that it already had, whose answer got lost: it writes nothing twice. By then the ledger is at the file's end, so asked
 * once more it is an empty request of its own. In the same run, because no later one is offered the session.
 */
async function closeOnce(run, input) {
    const outcome = await run.close(input);
    return outcome.kind === "refused" ? run.close(input) : outcome;
}
/** When it was last written to. ⛔ By the names in its folder alone: nothing is unpacked before every question about the session is answered. */
const quietSince = (path) => {
    try {
        const stat = lstatSync(path, { throwIfNoEntry: false });
        return stat?.isFile() === true ? stat.mtimeMs : stat === undefined ? (packedCopyOf(path)?.mtimeMs ?? null) : null;
    }
    catch {
        // A folder that can't be looked into any more. It costs this session, and not the ones after it.
        return null;
    }
};
/** The session's file, unpacked where Codex packed it, or why it can't be sent. */
function readableFile(home, path) {
    const found = statFile(path);
    if (found === null)
        return { kind: "skipped", reason: BACKFILL.fileGone };
    if (found.packed !== undefined)
        return { kind: "failed", reason: BACKFILL.couldntBeRead };
    // The plan leaves these out; the file may have grown since, so the run still holds the line.
    return isOverSize(home, found) ? { kind: "skipped", reason: BACKFILL.overSize } : found;
}
const isResult = (answer) => "kind" in answer;
/** The questions about a session that need no look into it, as things are now. */
function askAgain({ ctx }, candidate) {
    const quiet = quietSince(candidate.path);
    if (quiet === null)
        return { kind: "skipped", reason: BACKFILL.fileGone };
    if (!admitsTranscript(ctx.home, ctx.env, candidate.path)) {
        return { kind: "skipped", reason: BACKFILL.outsideAgentFolder };
    }
    if (candidate.sessionId === null)
        return { kind: "failed", reason: BACKFILL.unrecognisedFileName };
    if (isErased(ctx.home, candidate.sessionId))
        return { kind: "skipped", reason: BACKFILL.erased };
    if (isDeletedFromLocal(ctx.home, candidate.sessionId))
        return { kind: "skipped", reason: BACKFILL.deletedHere };
    // ⛔ The plan's test for this file too: a Codex sub-agent's candidate comes here again with its parent's, which the plan may have left out.
    if (candidate.firstReflogSec !== undefined && olderThanClone(quiet, candidate.firstReflogSec))
        return { kind: "skipped", reason: BACKFILL.olderThanClone };
    const keys = unlessSilent(() => resolveProjectKeys(candidate.clone, true));
    if (keys === "silent")
        return { kind: "failed", reason: BACKFILL.gitSilent };
    if (keys === null)
        return { kind: "failed", reason: BACKFILL.noRepoIdentity };
    // ⛔ THE CONSENT GATE AGAIN, BEFORE ANYTHING IS READ. The offer was planned a while ago; `vibecommit off` (or a removed grant)
    // since then must stop the rest of this repo, not just the ones not yet offered.
    if (!isCaptureAllowed(ctx.home, keys, () => candidate.slug))
        return { kind: "skipped", reason: BACKFILL.turnedOff };
    return { keys, sessionId: candidate.sessionId };
}
/** May this session be read for its repository, as things are now? Every test the offer made, and the two that wait for the yes. */
export function admitSession(run, candidate) {
    const asked = askAgain(run, candidate);
    if (isResult(asked))
        return asked;
    const found = readableFile(run.ctx.home, candidate.path);
    if ("kind" in found)
        return found;
    if (isCopyOfDeleted(run.ctx.home, run.ctx.env, asked.sessionId, candidate.path))
        return { kind: "skipped", reason: BACKFILL.deletedCopy };
    // Exception 1. A session of Claude Code or Pi says where it started inside its own transcript; Codex's index already did.
    if (candidate.byCommit !== true && (candidate.agent === "claude-code" || candidate.agent === "pi")) {
        const recorded = run.readCwd(candidate.path);
        if (recorded.kind === "unreadable")
            return { kind: "skipped", reason: BACKFILL.couldntBeRead };
        if (recorded.kind === "none")
            return { kind: "skipped", reason: BACKFILL.folderNotRecorded };
        const matches = folderMatches(recorded.cwd, candidate.commonDir);
        if (matches === "silent")
            return { kind: "failed", reason: BACKFILL.gitSilent };
        if (!matches)
            return { kind: "skipped", reason: BACKFILL.folderDiffers };
    }
    return { kind: "admitted", found, ...asked };
}
export const uploadOne = (run, candidate) => withUnpacked(run.ctx.home, () => uploadInRepo(run, candidate));
async function uploadInRepo(run, candidate) {
    const { ctx } = run;
    const admitted = admitSession(run, candidate);
    if (admitted.kind !== "admitted")
        return admitted;
    const { found, keys, sessionId } = admitted;
    // Exception 2: a Codex sub-agent travels under its parent's session, never its own.
    if (candidate.agent === "codex-cli") {
        const codex = codexAdmission(run, candidate.path, (path, parentId) => uploadOne(run, { ...candidate, path, sessionId: parentId }), (path, id) => {
            const asked = askAgain(run, { ...candidate, path, sessionId: id });
            return isResult(asked) ? asked : null;
        });
        if (codex !== null)
            return codex;
    }
    // ⛔ EVERY BACKFILL UPLOAD GOES THROUGH THE ONE RESOLVER, UNDER THE SESSION'S ONE WRITER LOCK (C18 #3). This path used to call
    // `closeSession` with `keys.worktree` directly: no lock (it could interleave with a live hook on the same session) and no sticky
    // ledger (a session the hook already adopted another work tree's ledger for would start a second ledger and re-send from 0). The
    // resolver gives the target this repo already has for the session, ledger and slug included.
    //
    // ⛔ NO FALLBACK UPLOAD (C21 #1). When the resolver returns no target for this repo, the session is SKIPPED: nothing is sent and no
    // ledger is written. It returns none when the strict slug failed (git timed out: the old fallback answered `local:<hash>`, a WRONG
    // repository identity that a later hook would then adopt along with its ledger) or when the root was deferred (a fresh ledger at
    // `keys.worktree` is the double send that deferral exists to prevent). The next run, with git answering, uploads it properly.
    run.closed.add(sessionId);
    const releases = [];
    try {
        // `turnEndCwd` is the folder the OFFER verified this session belongs to (the agent's own index, or the first `cwd` the transcript
        // records): the evidence that put it in this repo's offer, handed to the resolver so a transcript with no `cwd` of its own still
        // resolves. It cannot name a repo the offer did not (the candidate is this repo's) and it is no fallback identity.
        const resolved = await resolveSessionTargets({ home: ctx.home, env: ctx.env, nowMs: ctx.now().getTime(), turnEndCwd: candidate.dir }, sessionId, candidate.path, { keys, slugOf: onceStrictRepoSlug(keys.worktree) }, releases, { replay: replayConfigOf(run) });
        if (resolved.kind === "busy")
            return { kind: "skipped", reason: BACKFILL.parentBusy };
        if (resolved.kind === "replay-stopped")
            return replayStopped(resolved.step);
        const heartbeat = resolved.heartbeat;
        // This repo's target: one of its work trees, or any work tree of the same git common dir (a session recorded in a LINKED work tree
        // belongs to the clone the offer was made for).
        const own = resolved.targets.find((target) => target.kind === "repo" &&
            (target.worktrees.includes(keys.worktree) || target.ledgerKey === keys.worktree || target.commonDir === keys.consent));
        if (own === undefined)
            return { kind: "failed", reason: BACKFILL.noRepoIdentity };
        const spec = closeSpecOf(own, resolved.scan, resolved);
        const { seal, open } = closesWith(ctx, found, candidate.path, sessionId, [spec.projectKey]);
        const outcome = await closeOnce(run, {
            home: ctx.home,
            env: ctx.env,
            nodeVersion: ctx.nodeVersion,
            agentId: candidate.agent,
            cwd: candidate.dir,
            url: run.url,
            credential: run.credential,
            projectKey: spec.projectKey,
            redactionRoots: spec.redactionRoots,
            repoSlug: spec.repoSlug,
            sessionId,
            transcriptPath: candidate.path,
            eof: found.size,
            seal,
            allowNeverCaptured: true,
            ...(run.requestTimeoutMs === undefined ? {} : { requestTimeoutMs: run.requestTimeoutMs }),
            worktrees: spec.worktrees,
            ...(spec.isolation === undefined ? {} : { isolation: spec.isolation }),
            heartbeat,
        });
        return classify(outcome, open ? sessionId : undefined);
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
/**
 * One parent-folder session (R4): find, by the resolver `finalize` and the hook use, every granted repository it touched (and the
 * folder, when it touched none and the folder is granted), then close it once per target through `closeSession`, so a
 * multi-repo session uploads once per granted repo with each repo's own redaction scope. ⛔ The first read of this transcript
 * happens HERE, after the yes and after the consent check, one session at a time.
 */
export const uploadParent = (run, candidate) => withUnpacked(run.ctx.home, () => uploadFromOutside(run, candidate));
/** `askAgain`, for a session from outside of any repository. */
function refusalOutside({ ctx }, candidate) {
    if (quietSince(candidate.path) === null)
        return { kind: "skipped", reason: BACKFILL.fileGone };
    if (isErased(ctx.home, candidate.sessionId))
        return { kind: "skipped", reason: BACKFILL.erased };
    if (isDeletedFromLocal(ctx.home, candidate.sessionId))
        return { kind: "skipped", reason: BACKFILL.deletedHere };
    if (!admitsTranscript(ctx.home, ctx.env, candidate.path))
        return { kind: "skipped", reason: BACKFILL.outsideAgentFolder };
    // ⛔ NOTHING IS READ without some consent on the machine (`vibecommit off` everywhere since the offer leaves nothing to find).
    return hasAnyConsent(ctx.home) ? null : { kind: "skipped", reason: BACKFILL.turnedOff };
}
/** Why a session from outside of any repository goes nowhere. The folder it was started in can be chosen all the same: then a repository it named kept it out. */
function nothingChosen(home, record) {
    try {
        if (Object.keys(record.roots).length > 0 && record.launchFolder !== null && folderStandingOf(home, realpathSync(record.launchFolder)) === "granted")
            return BACKFILL.parentOtherRepository;
    }
    catch {
        // The folder is gone, so it can't be a chosen one.
    }
    return BACKFILL.parentTouchedNothing;
}
async function uploadFromOutside(run, candidate) {
    const { ctx } = run;
    const refused = refusalOutside(run, candidate);
    if (refused !== null)
        return refused;
    const found = readableFile(ctx.home, candidate.path);
    if ("kind" in found)
        return found;
    if (isCopyOfDeleted(ctx.home, ctx.env, candidate.sessionId, candidate.path))
        return { kind: "skipped", reason: BACKFILL.deletedCopy };
    // Exception 2, as in `uploadOne`.
    if (candidate.agent === "codex-cli") {
        const codex = codexAdmission(run, candidate.path, (path, sessionId) => uploadParent(run, { ...candidate, path, sessionId }), (path, sessionId) => refusalOutside(run, { ...candidate, path, sessionId }));
        if (codex !== null)
            return codex;
    }
    // ⛔ The scan was told that this folder is in no repository. If it is in one, the session belongs to that one's offer: only there is it asked whether it
    // is older than the clone, and so may be another repository's. The disk says it, not git, which may be wrong twice.
    if (workTreeRootOf(candidate.dir, new Map()) !== null)
        return { kind: "failed", reason: BACKFILL.gitSilent };
    run.closed.add(candidate.sessionId);
    const releases = [];
    try {
        // Before the reading that sets how far each file may go (`CloseSessionInput.subagentsAtStart`).
        const subagentsAtStart = subagentSizes(ctx.home, ctx.env, candidate.path);
        const resolved = await resolveSessionTargets({ home: ctx.home, env: ctx.env, nowMs: ctx.now().getTime(), turnEndCwd: null }, candidate.sessionId, candidate.path, null, releases, { replay: replayConfigOf(run) });
        if (resolved.kind === "busy")
            return { kind: "skipped", reason: BACKFILL.parentBusy };
        if (resolved.kind === "replay-stopped")
            return replayStopped(resolved.step);
        const heartbeat = resolved.heartbeat;
        if (resolved.targets.length === 0) {
            // What can't be read may name a repository that was chosen, and nobody may answer for the folder without it.
            const unread = unreadableSubagents(ctx.home, ctx.env, candidate.path, null);
            return unread === null ? { kind: "skipped", reason: nothingChosen(ctx.home, resolved.record) } : unreadable(unread.path);
        }
        const { seal, open } = closesWith(ctx, found, candidate.path, candidate.sessionId, resolved.targets.map((target) => target.ledgerKey));
        const results = [];
        for (const target of resolved.targets) {
            const spec = closeSpecOf(target, resolved.scan, resolved);
            // ⛔ A target that is already delivered to the end of what this run would send, and already sealed when this run would seal
            // (or would not seal), owes nothing (C18 #9): a repo chosen LATER brings the session back into the offer, and only the repos
            // that still owe bytes are uploaded. Re-closing the others would send each an empty final request for nothing.
            const toEof = spec.sizeCap === undefined ? found.size : Math.min(found.size, spec.sizeCap.main ?? 0);
            const ledger = loadSessionState(ctx.home, { repoKey: spec.projectKey, sessionId: candidate.sessionId });
            // ⛔ C29 (ii): ONLY WHEN EVERY STREAM IS AT ITS END. Main alone said "delivered" for a session whose delegated files (new since, or
            // never sent) still owed bytes, and the target was skipped with them unsent.
            // A listing that FAILED (EACCES, EIO) is "unknown", never "no delegated streams": the target is not skipped, and `run.close` handles it.
            const subListing = findSubagentTranscriptsChecked(ctx.home, ctx.env, candidate.path);
            if (!subListing.listFailed &&
                ledger.endHold === null &&
                streamsSentTo(ledger, toEof, subListing.found, spec.sizeCap) &&
                (sealIsCurrent(ledger) || !seal)) {
                results.push({ kind: "uploaded" });
                continue;
            }
            const outcome = await closeOnce(run, {
                home: ctx.home,
                env: ctx.env,
                nodeVersion: ctx.nodeVersion,
                agentId: candidate.agent,
                cwd: candidate.dir,
                url: run.url,
                credential: run.credential,
                projectKey: spec.projectKey,
                redactionRoots: spec.redactionRoots,
                repoSlug: spec.repoSlug,
                sessionId: candidate.sessionId,
                transcriptPath: candidate.path,
                eof: spec.sizeCap === undefined ? found.size : Math.min(found.size, spec.sizeCap.main ?? 0),
                seal,
                allowNeverCaptured: true,
                ...(run.requestTimeoutMs === undefined ? {} : { requestTimeoutMs: run.requestTimeoutMs }),
                worktrees: spec.worktrees,
                subagentsAtStart,
                ...(spec.sizeCap === undefined ? {} : { sizeCap: spec.sizeCap }),
                ...(spec.isolation === undefined ? {} : { isolation: spec.isolation }),
                heartbeat,
            });
            // C25: the lock was taken from us. Stop BEFORE the next target's write.
            if (outcome.kind === "lock-lost") {
                results.push(classify(outcome));
                break;
            }
            // C3: the server refused THIS folder target for good. Stopped and recorded; it does not fail the session or the run.
            if ("delivery" in outcome &&
                outcome.delivery.kind === "attempted" &&
                outcome.delivery.detail?.code === FOLDER_REPOSITORY_FORBIDDEN) {
                // C35 (iii): the stop is a write, so only while the session is still ours (the 403 is reported either way).
                if (heartbeat())
                    stopTarget(ctx.home, candidate.sessionId, target, FOLDER_REPOSITORY_FORBIDDEN, Date.now());
                results.push({ kind: "skipped", reason: BACKFILL.parentFolderRefused });
                continue;
            }
            const result = classify(outcome, open ? candidate.sessionId : undefined);
            results.push(result);
        }
        // One answer for the session: a stop of the run wins, then a failure; else it uploaded if anything did.
        return (results.find((r) => r.kind === "rejected") ??
            results.find((r) => r.kind === "stopped") ??
            results.find((r) => r.kind === "held") ??
            results.find((r) => r.kind === "failed") ??
            // C25: a lock lost part-way leaves a target unsent, so the session is not "uploaded" however many targets went first. It is
            // busy: a later run finds what is still owed (`parentDone` reads the ledgers) and sends it.
            results.find((r) => r.kind === "skipped" && r.reason === BACKFILL.parentBusy) ??
            results.find((r) => r.kind === "uploaded" && r.open !== undefined) ??
            results.find((r) => r.kind === "uploaded") ??
            results[0]);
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
const newTally = () => ({
    uploaded: 0,
    held: 0,
    stopped: false,
    unreachable: false,
    rejected: false,
    skipped: new Map(),
    failed: new Map(),
});
const bump = (into, key) => void into.set(key, (into.get(key) ?? 0) + 1);
function tallyLine(tally) {
    const parts = [];
    if (tally.uploaded > 0)
        parts.push(BACKFILL.uploaded(tally.uploaded));
    for (const [reason, count] of tally.skipped)
        parts.push(BACKFILL.skipped(count, reason));
    if (tally.held > 0)
        parts.push(BACKFILL.held(tally.held));
    for (const [reason, count] of tally.failed)
        parts.push(BACKFILL.failed(count, reason));
    if (tally.stopped)
        parts.push(BACKFILL.stopped);
    return parts.join(" · ");
}
const sumOf = (map) => [...map.values()].reduce((n, v) => n + v, 0);
/** Ctrl+C for the run: the injected signal, or a real SIGINT listener that is removed on the way out. */
function interruption(deps) {
    if (deps.signal !== undefined)
        return { signal: deps.signal, dispose: () => undefined };
    const controller = new AbortController();
    const onSigint = () => {
        // A second Ctrl+C is "now": the first one waits for the session in flight.
        if (controller.signal.aborted)
            process.exit(EXIT.ok);
        controller.abort();
    };
    process.on("SIGINT", onSigint);
    return { signal: controller.signal, dispose: () => void process.off("SIGINT", onSigint) };
}
/**
 * Ask, then upload. Everything `backfill` and `connect` share. `connect` calls it AFTER its own grant y/N and its
 * "Capture is on" block (through `backfillForConnect`), and chooses its closing URL from `end`.
 */
export async function runBackfill(ctx, deps = {}) {
    const stop = (exit, end, uploaded = 0) => ({ exit, end, uploaded });
    // Not connected is a fact about the machine, so it is answered first.
    const load = loadCredential({ env: ctx.env, home: ctx.home });
    if (load.kind === "absent") {
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "NO_CREDENTIAL",
            what: BACKFILL.notConnectedWhat,
            why: [BACKFILL.notConnectedWhy],
            fixLabel: BACKFILL.notConnectedFixLabel,
            fixes: [connectCommandFor(ctx.env, ctx.selfPath)],
        }, ctx.colour));
        return stop(EXIT.notConnected, "refused");
    }
    if (load.kind !== "ok") {
        writeLines(ctx.stderr, credentialProblem(load, ctx.colour, authCommandFor(ctx.env, ctx.selfPath)));
        return stop(EXIT.notConnected, "refused");
    }
    const url = ingestUrl(ctx.env);
    if (url === null) {
        writeLines(ctx.stderr, ingestUrlUnavailableBlock(ctx));
        return stop(EXIT.failure, "refused");
    }
    // An unreadable `grants.json` denies every repo that has a remote, so "nothing to upload" would be a false answer.
    if (grantsUnreadable(ctx.home)) {
        writeLines(ctx.stderr, renderErrorBlock({
            kind: "bad",
            code: "GRANTS_UNREADABLE",
            what: BACKFILL.grantsUnreadableWhat,
            why: [BACKFILL.grantsUnreadableWhy],
            fixLabel: BACKFILL.grantsUnreadableFixLabel,
            fixes: [channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)],
        }, ctx.colour));
        return stop(EXIT.failure, "refused");
    }
    await askAboutHeld(ctx);
    const plan = planBackfill(ctx, deps.scanMachine ?? scanMachine);
    const silent = plan.gitSilent ?? 0;
    const unread = plan.recordUnreadable ?? 0;
    if (unread > 0)
        writeLines(ctx.stdout, ["", ...wrap(BACKFILL.recordUnreadableNote(unread), 2)]);
    if (silent > 0)
        writeLines(ctx.stdout, ["", ...wrap(BACKFILL.gitSilentNote(silent, channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)), 2)]);
    if (plan.total === 0) {
        // ⛔ Not "nothing to upload" where something wasn't looked at. After a silent git the offer stays open, as after any run with more to do.
        const all = silent + unread + (plan.notInAccount?.length ?? 0) === 0;
        const end = stop(all ? EXIT.empty : EXIT.ok, silent > 0 ? "stopped" : "nothing");
        // T7 (4.9): inside `connect` nothing-to-offer is silent: the ending is the same as a run with nothing to offer (the recap and URL).
        if (deps.fromConnect === true)
            return end;
        const notes = notOfferedLines(plan, ctx.colour, ctx.home);
        if (all)
            writeLines(ctx.stdout, ["", ...wrap(BACKFILL.nothingToUpload, 2)]);
        if (notes.length > 0)
            writeLines(ctx.stdout, ["", ...notes]);
        return end;
    }
    writeLines(ctx.stdout, renderOffer(plan, {
        colour: ctx.colour,
        home: ctx.home,
        nowMs: ctx.now().getTime(),
        standalone: deps.fromConnect !== true,
    }));
    const { signal, dispose } = interruption(deps);
    try {
        // Nobody to ask: running it is the yes, the list above says what goes, and this says how to take one back.
        if (!canAsk(ctx)) {
            const result = await upload(ctx, plan, { url, credential: load.credential }, deps, signal);
            if (result.uploaded > 0)
                writeLines(ctx.stdout, ["", ...wrap(BACKFILL.toErase(channelCommand(ctx.env, ctx.selfPath, COMMANDS.eraseShape)), 2)]);
            return result;
        }
        let answer;
        try {
            const question = deps.fromConnect === true ? BACKFILL.questionOptional(plan.total) : BACKFILL.question(plan.total);
            answer = await ctx.ask(`  ${paint(ctx.colour, "text", question)}`);
        }
        catch {
            // Ctrl+C at the question rejects the prompt. Capture is on, so this is a stop and not a failure.
            writeLines(ctx.stdout, ["", ...wrap(BACKFILL.interrupted(channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)), 2)]);
            return stop(EXIT.ok, "interrupted");
        }
        if (!/^\s*y(es)?\s*$/i.test(answer)) {
            const backfillCommand = channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill);
            const declined = deps.fromConnect === true ? BACKFILL.declinedOptional(backfillCommand) : BACKFILL.declined(backfillCommand);
            writeLines(ctx.stdout, ["", ...wrap(declined, 2)]);
            return stop(EXIT.ok, "declined");
        }
        return await upload(ctx, plan, { url, credential: load.credential }, deps, signal);
    }
    finally {
        dispose();
    }
}
async function upload(ctx, plan, connection, deps, signal) {
    const run = startRun(ctx, connection, deps);
    try {
        return await uploadGroups(ctx, plan, run, deps, signal);
    }
    finally {
        saveCodexThreadNotes(ctx.home, run.learned);
    }
}
export function startRun(ctx, connection, deps = {}) {
    // The Codex children's skip reasons are this run's own discoveries, never an earlier run's in the same process.
    forgetCodexFoldSkips();
    return {
        ctx,
        ...(connection.requestTimeoutMs === undefined ? {} : { requestTimeoutMs: connection.requestTimeoutMs }),
        url: connection.url,
        credential: connection.credential,
        close: deps.closeSession ?? closeSession,
        readCwd: deps.readCwd ?? firstRecordedCwd,
        codexIndex: (() => {
            let index;
            return () => (index === undefined ? (index = codexThreadRows(ctx.home, ctx.env)) : index);
        })(),
        children: [],
        closed: new Set(),
        learned: new Map(),
    };
}
/** The Codex sub-agents a run met, once every session has had its turn. Their notes are saved with it. */
export async function finishCodexChildren(run) {
    const parentCloses = await closeCodexParents(run);
    const results = [];
    for (const child of run.children)
        results.push(await withUnpacked(run.ctx.home, () => codexChildResult(run, child, parentCloses.get(child.parentId))));
    saveCodexThreadNotes(run.ctx.home, run.learned);
    return results;
}
async function uploadGroups(ctx, plan, run, deps, signal) {
    const parent = plan.parent ?? [];
    const offersCodex = [...plan.repos.flatMap((repo) => repo.candidates), ...parent].some((candidate) => candidate.agent === "codex-cli");
    const names = [
        ...plan.repos.map((repo) => repo.slug),
        ...(parent.length > 0 ? [BACKFILL.parentLabel] : []),
        ...(offersCodex ? [BACKFILL.codexSubagentsLabel] : []),
    ];
    const column = ROW_INDENT + Math.min(SLUG_MAX, Math.max(...names.map((name) => name.length))) + COLUMN_GAP;
    const nameLine = (name, text) => `${" ".repeat(ROW_INDENT)}${truncateMiddle(name, column - ROW_INDENT - COLUMN_GAP).padEnd(column - ROW_INDENT)}${text}`;
    /** A repo's sessions, then the parent-folder group. */
    const groups = [
        ...plan.repos.map((repo) => ({ name: repo.slug, slug: repo.slug, items: repo.candidates })),
        ...(parent.length > 0 ? [{ name: BACKFILL.parentLabel, slug: null, items: parent }] : []),
    ];
    writeLines(ctx.stdout, [...wrap(BACKFILL.runHeading(plan.total), 2)]);
    let uploaded = 0;
    let skipped = 0;
    let held = 0;
    let failed = 0;
    const open = [];
    const unread = new Set();
    /** What a person can do about the sessions that didn't go, or not to their end. However the run ends: no later one says it of an open session. */
    const leftBehind = () => {
        const again = channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill);
        for (const path of [...unread].slice(0, UNREADABLE_NAMED))
            writeLines(ctx.stdout, wrap(BACKFILL.subagentUnreadableNote(terminalSafe(tildePath(path, ctx.home)), again), 4));
        if (unread.size > UNREADABLE_NAMED)
            writeLines(ctx.stdout, wrap(BACKFILL.subagentUnreadableMore(unread.size - UNREADABLE_NAMED), 4));
        if (open.length > 0)
            writeLines(ctx.stdout, wrap(BACKFILL.lastTurnOpenNote(open.length, again), 4));
        for (const id of open)
            writeLines(ctx.stdout, [`      ${channelCommand(ctx.env, ctx.selfPath, FINALIZE.commandSession(terminalSafe(id)))}`]);
    };
    for (const group of groups) {
        const tally = newTally();
        let slowShown = false;
        const timer = setTimeout(() => {
            // A static line, overwritten once when the repo finishes — and only where an overwrite is possible (§13.8).
            slowShown = true;
            ctx.stdout.write(`${paint(ctx.colour, "muted", nameLine(group.name, "…"))}`);
        }, deps.slowAfterMs ?? SLOW_REPO_MS);
        let heldRepo = false;
        try {
            for (const candidate of group.items) {
                if (signal.aborted)
                    break;
                // A repo held by the server is held whole: the rest of it is not even tried. The parent-folder group is not (its targets differ).
                const result = heldRepo && group.slug !== null
                    ? { kind: "held" }
                    : "clone" in candidate
                        ? await uploadOne(run, candidate)
                        : await uploadParent(run, candidate);
                if (result.kind === "deferred")
                    continue;
                if (result.kind === "uploaded") {
                    tally.uploaded += 1;
                    if (result.open !== undefined)
                        open.push(result.open);
                    deps.onUploaded?.({ agent: candidate.agent, where: "clone" in candidate ? candidate.slug : tildePath(candidate.dir, ctx.home), atMs: candidate.mtimeMs });
                }
                else if (result.kind === "skipped")
                    bump(tally.skipped, result.reason);
                else if (result.kind === "failed") {
                    bump(tally.failed, result.reason);
                    if (result.unread !== undefined)
                        unread.add(result.unread);
                }
                else if (result.kind === "held") {
                    tally.held += 1;
                    if (group.slug !== null)
                        heldRepo = true;
                }
                else {
                    // `stopped` (the server asked to try later, or could not be reached) and `rejected` (the credential was refused)
                    // end the whole run.
                    tally.stopped = true;
                    tally.rejected = result.kind === "rejected";
                    tally.unreachable = result.kind === "stopped" && result.unreachable;
                    break;
                }
            }
        }
        finally {
            clearTimeout(timer);
        }
        if (signal.aborted && !tally.stopped) {
            if (slowShown)
                ctx.stdout.write("\n");
            leftBehind();
            writeLines(ctx.stdout, ["", ...wrap(BACKFILL.interrupted(channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)), 2)]);
            return { exit: EXIT.ok, end: "interrupted", uploaded: uploaded + tally.uploaded };
        }
        uploaded += tally.uploaded;
        skipped += sumOf(tally.skipped);
        held += tally.held;
        failed += sumOf(tally.failed);
        const role = tally.held > 0 || tally.stopped ? "warn" : "text";
        const line = paint(ctx.colour, role, nameLine(group.name, tallyLine(tally)));
        // Overwrite the `…` line in place on a terminal; elsewhere it stays and the result prints beneath it.
        ctx.stdout.write(slowShown && ctx.colour ? `\r${line}\n` : `${slowShown ? "\n" : ""}${line}\n`);
        if (tally.stopped) {
            leftBehind();
            return stopRun(ctx, plan, uploaded, tally, deps.fromConnect === true);
        }
    }
    // The Codex sub-agents, judged now that every parent session has had its turn: one line, under its own label.
    if (run.children.length > 0) {
        const tally = newTally();
        const parentCloses = await closeCodexParents(run);
        for (const child of run.children) {
            const result = await withUnpacked(ctx.home, () => codexChildResult(run, child, parentCloses.get(child.parentId)));
            if (result.kind === "uploaded")
                tally.uploaded += 1;
            else if (result.kind === "skipped")
                bump(tally.skipped, result.reason);
            else if (result.kind === "failed") {
                bump(tally.failed, result.reason);
                if (result.unread !== undefined)
                    unread.add(result.unread);
            }
            else if (result.kind === "held")
                tally.held += 1;
        }
        uploaded += tally.uploaded;
        skipped += sumOf(tally.skipped);
        held += tally.held;
        failed += sumOf(tally.failed);
        writeLines(ctx.stdout, [paint(ctx.colour, "text", nameLine(BACKFILL.codexSubagentsLabel, tallyLine(tally)))]);
    }
    const clean = held === 0 && failed === 0;
    const summary = BACKFILL.summary(uploaded, plan.total, skipped, held, failed);
    const kind = clean ? "ok" : "warn";
    writeLines(ctx.stdout, ["", `  ${paint(ctx.colour, kind, glyph(ctx.colour, kind))} ${summary}`]);
    leftBehind();
    if (held > 0) {
        writeLines(ctx.stdout, [
            ...wrap(BACKFILL.holdNote, 4).map((l) => paint(ctx.colour, "muted", l)),
            `      ${paint(ctx.colour, "accent", channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill))}`,
        ]);
    }
    return { exit: EXIT.ok, end: "uploaded", uploaded };
}
/**
 * A server `later` ended the run, the server could not be reached, or the credential was refused: the resume fix goes last
 * (§13.6). ⛔ The block states only what landed: `uploaded` is sessions the server took.
 */
function stopRun(ctx, plan, uploaded, tally, fromConnect) {
    const notUploaded = plan.total - uploaded;
    const block = tally.rejected
        ? renderErrorBlock({
            kind: "bad",
            code: "CREDENTIAL_REJECTED",
            what: BACKFILL.credentialStoppedWhat,
            why: [BACKFILL.credentialStoppedWhy],
            // capture 0.17.5 A2 (P7 FINAL; P6: L26 allows it): a rejected VIBECOMMIT_TOKEN is fixed by the variable, never by `auth` or `connect`
            // (`envCredentialToken` is the predicate `loadCredential` chooses it by). A file keeps W7's fix.
            ...(envCredentialToken(ctx.env) !== null
                ? { fixLabel: REJECTED.fixLabelEnv, fixes: [COMMANDS.unsetToken] }
                : {
                    fixLabel: BACKFILL.credentialStoppedFixLabel,
                    // W7 (P6 review, #7): inside connect's run the remedy is connect's (it re-signs in); the standalone verb keeps auth's.
                    fixes: [fromConnect ? connectCommandFor(ctx.env, ctx.selfPath) : authCommandFor(ctx.env, ctx.selfPath), channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)],
                }),
        }, ctx.colour)
        : renderErrorBlock({
            kind: "warn",
            what: BACKFILL.stopWhat(uploaded, plan.total),
            why: [tally.unreachable ? BACKFILL.stopWhyUnreachable(notUploaded) : BACKFILL.stopWhy(notUploaded)],
            fixLabel: BACKFILL.stopFixLabel,
            fixes: [channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)],
        }, ctx.colour);
    writeLines(ctx.stdout, ["", ...block]);
    return { exit: EXIT.failure, end: "stopped", uploaded };
}
const NOTHING_NOT_LISTED = {
    noRemote: [],
    ambiguousSessions: 0,
    missingFolderSessions: 0,
    nonRepoSessions: 0,
    gitSilentSessions: 0,
    pathReusedSessions: 0,
    noReflogClones: [],
    unindexedSessions: 0,
    unreadableAgents: [],
};
/**
 * `connect`'s backfill step. It is handed the repos `connect`'s own scan found (the picker's), asks the backfill y/N
 * and runs, so the picker's scan is not repeated. It owns its Ctrl+C: stopping a backfill is `ran`, and the run has
 * already printed the stop line. A no, nothing waiting, and a refusal are all `declined`: `connect` ends on `/app`.
 *
 * ⚠ The consent gate runs HERE, over what `connect` just granted, not over what the scan saw before the grant: a repo the
 * user did not choose is dropped by `planBackfill` however it got into `repos`; so is a clone with no reflog, which the plan asks
 * git about itself.
 */
export async function backfillForConnect(ctx, repos, 
/** The folders outside every repository `connect`'s own scan found: their sessions are the parent-folder offer (R4). */
folders = [], deps = {}) {
    const result = await runBackfill(ctx, {
        ...deps,
        fromConnect: true,
        scanMachine: () => ({ repos, folders, notListed: NOTHING_NOT_LISTED }),
    });
    switch (result.end) {
        case "declined":
        case "nothing":
        case "refused":
            return { kind: "declined" };
        case "stopped":
            return { kind: "stopped", uploaded: result.uploaded };
        default:
            return { kind: "ran", uploaded: result.uploaded };
    }
}
// ---------------------------------------------------------------------------
// The verb
// ---------------------------------------------------------------------------
/**
 * `vibecommit backfill`. Exit `0` done (held sessions included), `1` stopped with the resume
 * fix, `2` no terminal, `3` not connected, `4` nothing to upload. It ends on the dashboard URL after a completed run or a
 * no, and on its resume fix after a stop.
 */
export async function backfill(ctx, argv = [], deps = {}) {
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "backfill"; // an identifier, not a literal, at the writer: `copy-inline-literals` follows argument positions
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    if (modeAt(ctx.home) === "local")
        return await (await import("./read_old_sessions.js")).backfillHere(ctx);
    // T22 (CLI UX PR-B): `--no-color` is the global flag. capture 0.17.5 (item 8, P6): every OTHER argument is refused by main()'s shared
    // check before this verb runs (cli.ts checkArgs, args.ts FLAG_TABLE.backfill = [] and POSITIONALS.backfill = "refuse"), so the refusal this
    // verb used to print could not be reached from any command line; it and its two strings are gone (test/args-check.test.ts walks the tokens).
    const uploaded = [];
    const result = await runBackfill(ctx, { onUploaded: (session) => void uploaded.push(session), ...deps });
    // Answered, so no later `connect` asks about them again. A run that was stopped or interrupted leaves the question open.
    if (["uploaded", "nothing", "declined"].includes(result.end))
        forgetOffer(ctx.home);
    if (result.end === "uploaded" || result.end === "interrupted") {
        writeLines(ctx.stdout, ["", `  ${paint(ctx.colour, "accent", result.uploaded > 0 ? URLS.conversations : URLS.dashboard)}`]);
    }
    else if (result.end === "declined") {
        writeLines(ctx.stdout, ["", `  ${paint(ctx.colour, "accent", URLS.dashboard)}`]);
    }
    // ⛔ Not after a run that failed: its last line is the way to go on with it.
    if (result.exit !== EXIT.ok)
        return result.exit;
    // An agent given the tools a moment ago, by the `connect` that led here, loads them when a session starts.
    const next = recallStep(ctx, uploaded, "all", () => runningAgent(ctx.env, deps.ancestry ?? commandAncestry));
    if (next !== null)
        writeLines(ctx.stdout, ["", ...wrap(next, 2)]);
    return result.exit;
}
//# sourceMappingURL=backfill.js.map