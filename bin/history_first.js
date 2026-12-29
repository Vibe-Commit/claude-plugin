/**
 * A SESSION THAT BEGAN IN LOCAL MODE GOES ON IN THE CLOUD'S. The cloud uploads a session whole, from its first line. But only Local's copy says which commits
 * belong to the part from before the switch, and a place in the account is given once and for good. So before a hook's upload sends the first byte of such a
 * session, Local's part goes from Local's copy with its commits (`history_upload.ts`), and the hook's upload goes on where that one ended. It is asked before
 * the first upload for each repository, so it doesn't matter who goes on with the session, when, or what was answered to the offer. A session that was in the
 * cloud before local mode too has a part there: then only what comes after that goes from Local's copy.
 *
 * ⛔ Whatever sends a session asks here first: the upload worker for a hook (`replay.ts`) and for what is left over (`drain.ts`), and `finalize`. A way that
 * doesn't ask sends nothing (`locals_first.ts`). `connect`'s test capture leaves these sessions out, because nobody has said yes to anything yet.
 *
 * ⛔ Only while Local's copy is still the beginning of the agent's file, line by line. Where the file was replaced, the upload would go on at a place that means
 * something else. Then the session is uploaded as any other, without Local's links, and is counted with those. So it is without Local's package, or when that
 * gives no answer for a while: nothing recorded in the cloud's mode waits for it longer.
 */
import { closeSync, openSync, readSync, statSync } from "node:fs";
import { canonicalHookEvent, dialectFor } from "./agents/registry.js";
import { deletedLastAt, isErased } from "./erased_list.js";
import { readFirings } from "./firing.js";
import { SESSION_END_EVENT } from "./hooks/session_end.js";
import { cloudName, endOf, historyAccount, localExport, saveMoved } from "./history_moves.js";
import { isSettled, isUpto, mayWait, readDone, readNow, saveNow } from "./history_state.js";
import { askConversation, uploadCopy, withLabels } from "./history_upload.js";
import { endPackage } from "./local_package.js";
import { withPaths } from "./history_lines.js";
import { isCopyOfDeleted } from "./deleted_copies.js";
import { hasMoreInLocal, hasRestInLocal, isDeletedFromLocal, isFromLocal, isOlder, letSessionGo, localEnd } from "./locals_first.js";
import { normalizeSlug } from "./consent.js";
import { deleteDue, modeChanged, switchesToCloud, wasLocalAt, wasLocalOnce, wentLocalAfter } from "./mode.js";
import { HOOK_WAITS_MS } from "./mode_switch.js";
import { isHeld, REPOSITORY_NOT_GRANTED } from "./holds.js";
import { askedAgain } from "./open_turns.js";
import { onDisk } from "./packed_sessions.js";
import { isWrittenAfter } from "./pending_bound.js";
import { markDelivered } from "./policy.js";
import { noteNotGranted } from "./post.js";
import { overwriteSecretsInSpan } from "./secrets/overwrite.js";
import { forgetCommits, prependSpool, WIRE_RUNGS } from "./spool.js";
import { fileState, loadSessionState, saveSessionState, withFileState } from "./state.js";
import { findSubagentTranscripts, standingNow } from "./session_targets.js";
import { isNewWithoutList, promptsIn, recordedTo, timesOf, typedFrom } from "./typed_prompts.js";
/** An agent whose records have no times: that it worked since says that somebody went on. An ending doesn't, unless its log has more. */
const workedSince = (home, sessionId, hook, since) => hook.event !== SESSION_END_EVENT ||
    readFirings(home, sessionId).firings.some(({ firing }) => firing.at >= since && firing.at <= hook.at && canonicalHookEvent(dialectFor(firing.agent), firing.event) !== SESSION_END_EVENT);
/**
 * No switch to the cloud is noted before this hook of a deleted session. Is it really from before local mode? ⛔ Only when a switch to local mode is noted after it,
 * and it is older than the last delete: the notes are lost with the mode file, and a round through local mode makes new ones. And not when it is older than a note is
 * kept: then it can be from between two times in local mode.
 */
const isFromBeforeLocal = (home, at) => at >= Date.now() - HOOK_WAITS_MS && at < (deletedLastAt(home) ?? -Infinity) && wentLocalAfter(home, at);
/**
 * ⛔ HAS SOMEBODY GONE ON WITH THE SESSION SINCE THE SWITCH TO THE CLOUD? Only then a hook speaks for all of it, and what local mode recorded goes up with it. That
 * is so when somebody typed a prompt since, before the hook came; the switch is the last one before the hook. No other event says it, `Stop` neither: a turn can
 * have been running at the switch, or begin by itself.
 *
 * Else a repository only gets what it lacks when nothing in that is local mode's: no prompt from before the switch, and nothing that local mode recorded. Or when
 * the account has Local's copy already, because somebody said yes since that switch. The others wait for a yes or for the next prompt, and what waits for them stays.
 */
function mayGo(r, hook) {
    const { home, env, sessionId, transcript } = r;
    const switches = switchesToCloud(home);
    const since = switches.filter((at) => at <= hook.at).at(-1);
    // An older client's, from a time in local mode.
    if (wasLocalAt(home, hook.at))
        return [];
    // No switch is noted, or the clock was ahead at the last one: no hook's time says anything then.
    const isCopy = isCopyOfDeleted(home, env, sessionId, transcript);
    if ((switches.at(-1) ?? Infinity) > Date.now() && (isCopy || isFromLocal(home, sessionId)))
        return [];
    const isDeleted = isDeletedFromLocal(home, sessionId) && !isNewWithoutList(home, env, sessionId, transcript);
    // From before local mode.
    if (since === undefined)
        return (isDeleted || isCopy) && !isFromBeforeLocal(home, hook.at) ? [] : r.targets;
    // ⛔ What was deleted lies in front of the new prompt, and an agent can sum it up behind it. So a new prompt doesn't let it go either.
    if (isDeleted || isCopy)
        return [];
    const [timeOf, from] = [timesOf(home, env, transcript), typedFrom(home, transcript, since)];
    const size = statSync(transcript, { throwIfNoEntry: false })?.size ?? 0;
    const end = localEnd(home, sessionId);
    const account = historyAccount(home, r.url, env, r.credential);
    const moved = end === null ? [] : readDone(home).filter((one) => one.id === sessionId && one.account === account && isSettled(one) && isUpto(one, end) && (one.agreedMs ?? 0) >= since).map(({ repo }) => normalizeSlug(cloudName(repo)));
    let wentOn = null;
    return r.targets.filter(({ ledgerKey: repoKey, slug }) => {
        const { sentOffset } = fileState(loadSessionState(home, { repoKey, sessionId }), "main");
        if (moved.includes(normalizeSlug(slug)))
            return true;
        if (!hasRestInLocal(home, { repoKey, sessionId }, size) && !promptsIn(transcript, sentOffset > size ? 0 : sentOffset, hook.main, from, timeOf).before)
            return true;
        return (wentOn ??= timeOf === null ? workedSince(home, sessionId, hook, since) : promptsIn(transcript, 0, hook.main, from, timeOf, recordedTo(home, sessionId, size), hook.at).typed);
    });
}
/** Would something of it stay here, if a hook came for it now? For whoever is about to suggest that it be named. */
export const staysHere = (r) => wasLocalOnce(r.home) && mayGo({ ...r, hook: null, timeoutMs: 0, heartbeat: () => true }, { at: Date.now(), event: SESSION_END_EVENT, main: statSync(r.transcript).size }).length < r.targets.length;
/**
 * The session may go as far as a hook from before the last switch saw it (`isOlder`). ⛔ Not what is in that place now, when the agent wrote its file anew since: then
 * a record there is later than the hook. Nothing of such a file goes. Null: it's the session's own. Where an agent's records have no times, only the size is known.
 */
function letGoAsSeen({ home, env, sessionId, transcript }, targets, { at, main, sub, rest = main }) {
    const times = timesOf(home, env, transcript);
    const timeOf = times ?? (() => null);
    const isAnew = (path, file, to) => {
        const size = statSync(path, { throwIfNoEntry: false })?.size ?? Infinity;
        return targets.some(({ ledgerKey: repoKey }) => {
            const { sentOffset } = fileState(loadSessionState(home, { repoKey, sessionId }), file);
            return isWrittenAfter(path, sentOffset > size ? 0 : sentOffset, Math.min(to, size), at, timeOf);
        });
    };
    if (isAnew(transcript, "main", main))
        return null;
    const still = Object.fromEntries(findSubagentTranscripts(home, env, transcript).flatMap(({ fileKey, path }) => {
        // A hook with too many of them names no sizes. Then a file goes when all of it is from before the hook.
        const to = sub !== undefined ? sub[fileKey] : times === null ? undefined : statSync(path, { throwIfNoEntry: false })?.size;
        return to === undefined || isAnew(path, fileKey, to) ? [] : [[fileKey, to]];
    }));
    const only = { at, main: rest, sub: still };
    for (const { ledgerKey: repoKey } of targets)
        letSessionGo(home, { repoKey, sessionId }, only);
    return only;
}
/** What the client itself wrote over a line it withheld. There the two can't be the same. */
const WITHHELD = "[OUT-OF-TREE";
/** Is this piece of Local's copy what the agent's file has there? Both with secrets overwritten by the rules of now, which never change a length. */
function isSame(copy, raw) {
    const [a, b] = [overwriteSecretsInSpan(Buffer.from(copy)), overwriteSecretsInSpan(raw)];
    if (a.equals(b))
        return true;
    for (let from = 0; from < a.length;) {
        const end = a.indexOf(0x0a, from) === -1 ? a.length : a.indexOf(0x0a, from) + 1;
        const line = a.subarray(from, end);
        if (!line.equals(b.subarray(from, end)) && !(line.includes(WITHHELD) && b.indexOf(0x0a, from) === end - 1))
            return false;
        from = end;
    }
    return true;
}
function opened(path) {
    try {
        return openSync(onDisk(path), "r");
    }
    catch {
        return null;
    }
}
/** Is every saved byte of this file still at its place in the agent's own file? Throws when the package gives no answer now: that says nothing about the file. */
async function isStart(ask, sessionId, file, path) {
    const fd = opened(path);
    if (fd === null)
        return false;
    try {
        const end = file.spans.at(-1)?.[1] ?? 0;
        for (let from = 0; from < end;) {
            const { status, headers, body } = await ask({ schema: 1, session_id: sessionId, file: file.file, from });
            const at = Number(headers["x-from"]);
            if (status === 503)
                throw new Error("no answer");
            if (status !== 200 || !Number.isSafeInteger(at) || at < from || body.length === 0)
                return false;
            const raw = Buffer.alloc(body.length);
            if (readSync(fd, raw, 0, raw.length, at) !== raw.length || !isSame(body, raw))
                return false;
            from = at + body.length;
        }
        return true;
    }
    finally {
        closeSync(fd);
    }
}
/** The session without the files that are no longer what Local saved. Null: that's so for the main one. */
async function stillThere(r, exported, ask) {
    const paths = new Map([["main", r.transcript], ...findSubagentTranscripts(r.home, r.env, r.transcript).map(({ fileKey, path }) => [fileKey, path])]);
    const files = [];
    for (const file of exported.session.files) {
        const path = paths.get(file.file);
        if (path !== undefined && (await isStart(ask, r.sessionId, file, path)))
            files.push(file);
        else if (file.file === "main")
            return null;
    }
    return { ...exported, session: { ...exported.session, files } };
}
/** The account doesn't take this repository now. */
const HELD = "held";
/** Null: go on with the upload, to all targets and to the end. Never throws. ⛔ `deliver` sends nothing of a session from local mode before this said so. */
export async function localPartFirst(r) {
    const { home, hook, sessionId } = r;
    if (!wasLocalOnce(home))
        return null;
    const targets = hook === "named" ? r.targets : hook !== null ? mayGo(r, hook) : isFromLocal(home, sessionId) || isCopyOfDeleted(home, r.env, sessionId, r.transcript) ? [] : r.targets;
    const isOld = hook !== null && hook !== "named" && isOlder(home, hook.at);
    const only = isOld && targets.length > 0 ? letGoAsSeen(r, targets, hook) : null;
    const going = isOld && only === null ? [] : targets;
    const held = new Set();
    if (!isOld) {
        const answer = await dealWith({ ...r, targets: going }, held);
        if (answer !== null)
            return answer;
        for (const target of going)
            if (!held.has(target))
                letSessionGo(home, { repoKey: target.ledgerKey, sessionId });
        if (held.size > 0 && held.size === going.length)
            return { kind: "later", ...(going.every(({ slug }) => isHeld(home, slug, Date.now())) ? { held: true } : {}) };
    }
    const keysOf = (some) => new Set([...some].map(({ ledgerKey }) => ledgerKey));
    return held.size === 0 && only === null && going.length === r.targets.length ? null : { kind: "some", held: keysOf(held), waits: keysOf(r.targets.filter((target) => !going.includes(target))), only };
}
async function dealWith(request, held) {
    const { home, sessionId } = request;
    // The agent wrote its file again, and shorter: Local's copy is no start of it, and what the cloud has was settled when it went.
    const size = statSync(request.transcript, { throwIfNoEntry: false })?.size;
    const isShorter = size !== undefined && size < (localEnd(home, sessionId) ?? 0);
    const owed = request.targets.filter(({ kind, ledgerKey: repoKey }) => kind === "repo" && hasMoreInLocal(home, { repoKey, sessionId }) && !(isShorter && fileState(loadSessionState(home, { repoKey, sessionId }), "main").sentOffset > 0));
    // What waits for the account isn't asked for again (`holds.ts`), and Local's package isn't started for it.
    const begins = owed.filter(({ slug }) => !isHeld(home, slug, Date.now()));
    for (const target of owed)
        if (!begins.includes(target))
            held.add(target);
    if (begins.length === 0)
        return null;
    const account = historyAccount(home, request.url, request.env, request.credential);
    // The sign-in is being changed: whoever has it next asks again.
    if (account === null)
        return { kind: "later" };
    const r = { ...request, account };
    try {
        const found = await localExport(home, sessionId);
        if (found.kind === "none")
            return null;
        // The package answers, and can't give this one: it won't later either.
        if (found.kind !== "ok")
            return await (found.kind === "busy" ? noAnswer : allWithout)(r, begins, held);
        const exported = await stillThere(r, found.exported, found.ask);
        for (const target of begins) {
            const next = exported === null ? await goWithout(r, target, { local: found.exported.session.conversation_id, repo: repoOf(found.exported, target) }) : await sendPart(r, target, exported, found.ask);
            if (next === HELD)
                held.add(target);
            else if (next !== null)
                return next;
        }
        return null;
    }
    catch {
        return await noAnswer(r, begins, held);
    }
    finally {
        endPackage(home);
    }
}
/** The repository's name in local mode. */
const repoOf = ({ session }, { slug }) => session.repos.find((one) => normalizeSlug(cloudName(one)) === normalizeSlug(slug));
/** Is it still this process's to upload, for this account, and allowed? ⛔ Asked before each request: any of it can change between two. */
const may = ({ home, url, env, credential, sessionId, heartbeat, account }, { slug, ledgerKey }) => !modeChanged(home) && !isErased(home, sessionId) && deleteDue(home) === null && standingNow(home, sessionId, ledgerKey, slug) === "granted" && historyAccount(home, url, env, credential) === account && heartbeat();
/** ⛔ "Lost" ends the whole worker, so it is only for a session that somebody else has now. Whatever else stops this one, the others go on. */
const stopped = ({ heartbeat }) => (heartbeat() ? { kind: "later" } : { kind: "lost" });
function laterOf(r, { slug }, { retryAfterMs, status, code }) {
    if (status !== 403)
        return { kind: "later", ...(retryAfterMs === undefined ? {} : { retryAfterMs }) };
    if (code === REPOSITORY_NOT_GRANTED)
        noteNotGranted(r, slug, Date.now());
    return HELD;
}
async function sendPart(r, target, exported, ask) {
    const { home, sessionId } = r;
    const local = exported.session.conversation_id;
    const repo = repoOf(exported, target);
    if (repo === undefined)
        return null;
    const result = await uploadCopy({
        url: r.url,
        credential: r.credential,
        ask,
        exported: withPaths(home, target.slug, repo, withLabels(exported, repo)),
        repo,
        slug: target.slug,
        goesOn: true,
        waits: askedAgain(home, sessionId, target.slug),
        under: readNow(home, sessionId, repo),
        before: () => may(r, target),
        held: r.heartbeat,
        note: (under) => saveNow(home, { id: sessionId, repo, ...under }),
        named: (conversation) => saveMoved(home, { upto: Math.max(endOf(exported.session), localEnd(home, sessionId) ?? 0), account: r.account, id: sessionId, repo, result: { kind: "known", conversation }, local }),
        timeoutMs: r.timeoutMs,
    });
    switch (result.kind) {
        case "stopped":
            return stopped(r);
        case "later":
            if (result.local !== true)
                return laterOf(r, target, result);
            return mayWait(home, sessionId) ? { kind: "later" } : await goWithout(r, target, { local, repo });
        // The upload that follows hears the same, and says so.
        case "signed-out":
            return null;
        case "refused":
        case "unreadable":
            return await goWithout(r, target, { local, repo });
    }
    const key = { repoKey: target.ledgerKey, sessionId };
    // The turn that was open at the switch closes with a later request, and its commits go with that one, as a commit hook's do.
    const open = result.reached.open.flatMap(({ sha, at_ms: at, byte, evidence, paths }) => {
        const attribution = WIRE_RUNGS.find((rung) => rung === evidence);
        return attribution === undefined || byte === null ? [] : [{ sha, branch: null, at: at === null ? "" : new Date(at).toISOString(), files: paths ?? [], attribution, observedPos: byte, ...(at === null ? {} : { observedAt: at }) }];
    });
    if (result.kind === "moved")
        forgetCommits(home, sessionId, result.shas);
    // Not written down: the next try asks how far the account is, and hears of these again.
    if (open.length > 0 && !prependSpool(home, key, open))
        return { kind: "later" };
    let state = loadSessionState(home, key);
    for (const [file, end] of Object.entries(result.reached.files))
        state = withFileState(state, file, markDelivered(fileState(state, file), end, Date.now()));
    if (!saveSessionState(home, key, { ...state, seq: Math.max(state.seq, result.reached.seq) }))
        return { kind: "later" };
    saveMoved(home, { upto: Math.max(endOf(exported.session), localEnd(home, sessionId) ?? 0), account: r.account, id: sessionId, repo, result, local, agreedMs: r.hook === "named" ? Date.now() : r.hook?.at });
    return null;
}
/** The package's trouble, and not the network's: only that has an end. */
async function noAnswer(r, targets, held) {
    return mayWait(r.home, r.sessionId) ? { kind: "later" } : await allWithout(r, targets, held);
}
async function allWithout(r, targets, held) {
    for (const target of targets) {
        const next = await goWithout(r, target);
        if (next === HELD)
            held.add(target);
        else if (next !== null)
            return next;
    }
    return null;
}
/** The session goes as any other. Which one it is in the account is asked first, so that `erase` there still finds the copy here. ⛔ That says nothing about its text, which goes only afterwards. */
async function goWithout(r, target, { local, repo = normalizeSlug(target.slug) } = {}) {
    const { home, sessionId } = r;
    const asked = await askConversation({ url: r.url, credential: r.credential, slug: target.slug, session: { session_id: sessionId, agent: r.agent }, before: () => may(r, target), held: r.heartbeat, timeoutMs: r.timeoutMs });
    if ("kind" in asked)
        return asked.kind === "later" ? laterOf(r, target, asked) : asked.kind === "stopped" ? stopped(r) : null;
    const key = { repoKey: target.ledgerKey, sessionId };
    const state = loadSessionState(home, key);
    if (!saveSessionState(home, key, { ...state, seq: Math.max(state.seq, asked.seq) }))
        return { kind: "later" };
    saveMoved(home, { upto: localEnd(home, sessionId) ?? 0, account: r.account, id: sessionId, repo, result: { kind: "known", ...(asked.conversation === undefined ? {} : { conversation: asked.conversation }) }, local });
    return null;
}
//# sourceMappingURL=history_first.js.map