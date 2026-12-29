/**
 * WHAT `vibecommit status` SAYS ABOUT THE BACKGROUND UPLOADER — U7 (plan §3.8).
 *
 * ⛔ COMPUTED FROM FIRING LOGS AGAINST LEDGERS, NEVER FROM THE WORKER'S OWN CLAIM. A worker that died mid-step leaves a status file that says
 * "running" forever; trusting it would show a dead uploader as healthy (memory: live-state-must-prove-it-is-current). So "how far behind" is the
 * firings nobody has consumed (the hook's own record) measured against what the ledgers say was acknowledged, and "is it running" is the worker's
 * LOCK being fresh (`uploaderAlive`, which dates the lock the way the hook does), with the status file consulted only for WHEN and HOW the last
 * attempts went.
 *
 * `sessions_checked` is the denominator: how many firing logs were looked at. An empty scan (0 of 0) is a different answer than "checked 40, all caught up",
 * and the JSON says which.
 *
 * Counts, classes and times only. No session id, path or body leaves this module.
 */
import { STATUS, relativeAge } from "./copy/index.js";
import { LOCAL } from "./copy/local.js";
import { firingSessions, readCursor, readFirings } from "./firing.js";
import { outboxWaiting } from "./commit_outbox.js";
import { normalizeSlug } from "./consent.js";
import { heldNames } from "./holds.js";
import { allowedSlugs } from "./slug_consent.js";
import { uploaderAlive } from "./hooks/fire_lock.js";
import { otherAccountOf, uploadIdentity } from "./upload_account.js";
import { ingestUrl } from "./post.js";
import { loadTargetRecord } from "./session_targets.js";
import { fileState, loadSessionState } from "./state.js";
import { labelled } from "./term.js";
import { readUploaderStatus } from "./uploader_status.js";
/** What the server confirmed. ⛔ Not `done:written-off` or `drain:written-off`: some of those bytes were never taken. */
const DELIVERED = new Set(["done:delivered", "drain:delivered", "more"]);
function problemOf(klass) {
    if (klass === "later" || klass === "drain:later")
        return "no_answer";
    if (klass.startsWith("fatal:") || klass === "drain:fatal")
        return "credential";
    if (klass.startsWith("threw:") || klass === "escaped")
        return "error";
    return null;
}
export function uploaderView(home, env, nowMs) {
    const url = ingestUrl(env);
    const stems = firingSessions(home);
    let sessions = 0;
    let bytes = 0;
    const waits = new Set(heldNames(home));
    const notInAccount = new Set();
    let isAllWaiting = true;
    for (const stem of stems) {
        const cursor = readCursor(home, stem);
        const owed = readFirings(home, stem, cursor.offset).firings;
        if (owed.length === 0)
            continue;
        const last = owed[owed.length - 1].firing;
        // It waits for another account of this machine, so this uploader will never send it and is not behind on it (`upload_account.ts`).
        if (url !== null && otherAccountOf(home, { url, env }, last.id) !== null)
            continue;
        sessions += 1;
        // What the NEWEST owed firing wants delivered, less what the slowest of the session's ledgers has acknowledged. A session the worker has not
        // reached has no record yet: all of it is owed.
        const record = loadTargetRecord(home, last.sid);
        const acked = record === null || record.targets.length === 0
            ? 0
            : Math.min(...record.targets.map((target) => fileState(loadSessionState(home, { repoKey: target.ledgerKey, sessionId: last.sid }), "main").sentOffset));
        bytes += Math.max(0, last.eof - acked);
        const names = (record?.targets ?? []).map(({ slug }) => normalizeSlug(slug));
        if (names.length === 0 || names.some((name) => !waits.has(name)))
            isAllWaiting = false;
        else
            for (const name of names)
                notInAccount.add(name);
    }
    const identity = url === null ? null : uploadIdentity(home, { url, env });
    const status = identity === null ? null : readUploaderStatus(home, identity);
    const alive = identity !== null && uploaderAlive(home, identity, nowMs);
    const outcomes = status?.outcomes ?? [];
    const ack = [...outcomes].reverse().find((outcome) => DELIVERED.has(outcome.class)) ?? null;
    const attempt = outcomes.length === 0 ? null : outcomes[outcomes.length - 1];
    const problem = attempt === null ? null : problemOf(attempt.class);
    const waiting = identity === null ? 0 : outboxWaiting(home, identity);
    const dropped = status?.counts.outbox_dropped ?? 0;
    // A turn that waits doesn't keep its session in the queue when another repository's turn came after it: then only the hold itself says that something is owed.
    const all = !isAllWaiting || waiting > 0 ? [] : sessions > 0 ? [...notInAccount] : allowedSlugs(home, [...waits]);
    let state;
    // Commit records waiting are work the uploader owes as much as a session is: a machine with only commits is not "up to date" while they wait, and never beside a count of records it dropped.
    if (sessions === 0 && waiting === 0 && dropped === 0 && all.length === 0)
        state = "up_to_date";
    else if (!alive)
        state = "not_running";
    else if (all.length > 0 || (problem === "no_answer" && (ack === null || attempt === null || attempt.at >= ack.at)))
        state = "waiting_to_retry";
    else
        state = "sending";
    const lastOutbox = [...outcomes].reverse().find((outcome) => outcome.session === "outbox") ?? null;
    const commits = {
        waiting,
        rejected: status?.counts.outbox_rejected ?? 0,
        tagsDropped: status?.counts.outbox_tags_dropped ?? 0,
        dropped,
        retrying: waiting > 0 && lastOutbox !== null && lastOutbox.class === "outbox:later",
    };
    return {
        state,
        notInAccount: all,
        commits,
        heartbeatAgeMs: status === null ? null : Math.max(0, nowMs - status.heartbeatAt),
        behind: { sessions, bytes, sessionsChecked: stems.length },
        lastAckAtMs: ack === null ? null : ack.at,
        lastAttempt: attempt === null ? null : { atMs: attempt.at, outcome: attempt.class, problem, elapsedMs: attempt.elapsedMs },
    };
}
/** The `--json` `uploader` object (plan §3.8). `last_attempt.status` is `null`: the worker records the class of an attempt, not an HTTP status (a recorded deviation). */
export function uploaderJson(view) {
    return {
        state: view.state,
        heartbeat_age_ms: view.heartbeatAgeMs,
        behind: { sessions: view.behind.sessions, bytes: view.behind.bytes, sessions_checked: view.behind.sessionsChecked },
        // Only when there is something to say, so a machine with no commit records reports exactly what it always did.
        ...(view.commits.waiting > 0 || view.commits.rejected > 0 || view.commits.tagsDropped > 0 || view.commits.dropped > 0
            ? { commits: { waiting: view.commits.waiting, rejected: view.commits.rejected, tags_dropped: view.commits.tagsDropped, dropped: view.commits.dropped, retrying: view.commits.retrying } }
            : {}),
        last_ack_at_ms: view.lastAckAtMs,
        last_attempt: view.lastAttempt === null ? null : { at_ms: view.lastAttempt.atMs, outcome: view.lastAttempt.outcome, status: null, elapsed_ms: view.lastAttempt.elapsedMs },
    };
}
/** The screen rows: none until something has ever been recorded for upload (an empty scan says nothing, and the JSON still reports `sessions_checked: 0`). */
export function uploaderRows(view, nowMs, indent, local = false) {
    if (local) {
        const { waiting, rejected, dropped } = view.commits;
        return [
            ...(view.behind.sessionsChecked === 0 ? [] : [LOCAL.saving({ state: view.state, sessions: view.behind.sessions })]),
            ...(waiting + rejected + dropped === 0 ? [] : [LOCAL.savingCommits(waiting, rejected + dropped)]),
        ].map((value, i) => labelled(indent, i === 0 ? LOCAL.savingLabel : "", value));
    }
    const commitRow = view.commits.waiting > 0 || view.commits.rejected > 0 || view.commits.tagsDropped > 0 || view.commits.dropped > 0
        ? [labelled(indent, STATUS.uploadLabel, STATUS.uploadCommits(view.commits.waiting, view.commits.rejected, view.commits.tagsDropped, view.commits.dropped, view.commits.retrying))]
        : [];
    if (view.behind.sessionsChecked === 0)
        return commitRow;
    const rows = [
        labelled(indent, STATUS.uploadLabel, STATUS.uploadValue({
            state: view.state,
            sessions: view.behind.sessions,
            bytes: view.behind.bytes,
            ackAge: view.lastAckAtMs === null ? null : relativeAge(view.lastAckAtMs, nowMs),
            attemptAge: view.lastAttempt === null ? null : relativeAge(view.lastAttempt.atMs, nowMs),
            problem: view.lastAttempt?.problem ?? null,
            notInAccount: view.notInAccount.join(", "),
        })),
    ];
    if (view.state === "not_running" && view.notInAccount.length === 0)
        rows.push(labelled(indent, "", STATUS.uploadNotRunning));
    return [...rows, ...(commitRow.length > 0 ? [labelled(indent, "", STATUS.uploadCommits(view.commits.waiting, view.commits.rejected, view.commits.tagsDropped, view.commits.dropped, view.commits.retrying))] : [])];
}
//# sourceMappingURL=uploader_view.js.map