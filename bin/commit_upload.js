/**
 * DELIVERING THE OUTBOX — `POST /ingest/v1/commits` (contract section D2-D4).
 *
 * One step is one request: one repository's records, at most 16 and 4 MiB. The upload worker calls it when no session has work; it never
 * runs on a hook's clock, so it takes its own time and backs off like a `later`.
 *
 * ⛔ **CONSENT AND IDENTITY ARE ASKED AGAIN BEFORE EVERY SEND, including the retry after a 413.** A record was made under the consent of its moment; the user may have turned the
 * repository off, or switched account, since. A record is deleted when THIS MACHINE no longer allows it (the repository is turned off here, or no basis is left at all, as after a picker
 * removal), or when THIS identity's own refusal or confirmed grants snapshot says so. It is only held back, unsent, while the machine-wide account state (a refusal any account's transcript
 * recorded, a snapshot's exclusion) or a grant not yet delivered says wait, until it expires. A 413 retry is a whole new step, so every check runs again against the files still there.
 *
 * ⛔ **THE QUEUE IS CHOSEN FROM HEADERS.** Only the records of one request are read in full; the rest of the queue is never opened.
 *
 * ⛔ **THE BODY IS BUILT FROM AN ALLOW-LIST, NEVER BY SUBTRACTION.** Only the fields of contract D2 leave the machine, each checked for its type; anything else a record carries (a
 * drifted version's extra field, a nested object) is not sent. The body is never logged or printed, and the only thing read back is a capped, validated JSON receipt.
 *
 * What leaves the outbox: a receipt that is exactly contract D4's grammar (one result per entry, each with the id of the entry at its position, `stored`, `duplicate` or `rejected`), a 400
 * `invalid_commits_request` (the server read the request and its envelope is wrong, so the batch is a client defect), a 403 `repository_excluded` (THIS identity's records of that
 * repository only), and a record that still gets a 413 alone. Everything else stays: a receipt that does not fit is no receipt at all, and nothing of the batch is deleted on one.
 *
 * ⛔ **ANY OTHER 400 SAYS NOTHING ABOUT THE RECORDS.** An HTTP server answers a bare one when the request breaks off on the way, and the same bytes sent again are stored. It is `later`,
 * with no count of its own: the repository backs off alone, and a record that is never taken ends at its own expiry.
 */
import { readErased } from "./erased_list.js";
import { noteGrantEpoch, queuedRecordStanding, readAccountState, writeAccountState } from "./consent.js";
import { loadCredential } from "./credential.js";
import { clearOutboxFor, outboxHasWork, readOutboxIndex, readOutboxRecord, removeObservations } from "./commit_outbox.js";
import { noteTaken, REPOSITORY_NOT_GRANTED } from "./holds.js";
import { dropLineKey } from "./line_keys.js";
import { withMachineLockOrProceed } from "./machine_lock.js";
import { modeAt } from "./mode.js";
import { MAX_ERROR_BODY_BYTES, noteNotGranted, readCappedJson, credentialFingerprint } from "./post.js";
import { boundIdentity } from "./upload_account.js";
import { CLIENT_VERSION, CLIENT_VERSION_HEADER } from "./version.js";
export const COMMITS_PATH = "/ingest/v1/commits";
export const MAX_OBSERVATIONS_PER_REQUEST = 16;
/** The server refuses a body over 4 MiB (413); a batch is closed a little under it. */
export const MAX_BODY_BYTES = 3.5 * 1024 * 1024;
export const COMMITS_TIMEOUT_MS = 30_000;
/** The one 400 that is about the request itself (contract D4): sent again, it is refused again. */
const INVALID_COMMITS_REQUEST = "invalid_commits_request";
const SHA = /^[0-9a-f]{40}$/;
const HEX16 = /^[0-9a-f]{16}$/;
const HEX32 = /^[0-9a-f]{32}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SKIPS = new Set(["no_key", "shallow", "partial_clone", "merge", "diff_failed", "over_bytes", "over_lines", "over_time"]);
const isStr = (v) => typeof v === "string";
/**
 * The wire form of a record, built field by field from contract D2: `at` goes as `hashed_at`; `v`, `exp`, `repo` and the local-only `consent` do not go; nothing else does either.
 * A field of the wrong type is left out, not repaired.
 */
export function wireObservation(record, isGone = () => false) {
    const r = record;
    const out = { id: r.id, kind: r.kind };
    if (Number.isSafeInteger(r.at) && r.at >= 0)
        out.hashed_at = r.at;
    if (isStr(r.sha) && SHA.test(r.sha))
        out.sha = r.sha;
    if (Array.isArray(r.parents) && r.parents.every((p) => isStr(p) && SHA.test(p)))
        out.parents = r.parents;
    if (isStr(r.committed_at))
        out.committed_at = r.committed_at;
    if (isStr(r.checkout) && HEX32.test(r.checkout))
        out.checkout = r.checkout;
    if (Array.isArray(r.paths) && r.paths.every(isStr))
        out.paths = r.paths;
    if (Array.isArray(r.files)) {
        const files = r.files.flatMap((f) => {
            const o = f;
            return o !== null && typeof o === "object" && isStr(o.path) && Array.isArray(o.tags) && o.tags.every((t) => isStr(t) && HEX16.test(t)) ? [{ path: o.path, tags: o.tags }] : [];
        });
        if (files.length > 0)
            out.files = files;
    }
    const key = r.key;
    if (key !== undefined && key !== null && typeof key === "object" && Number.isSafeInteger(key.v) && isStr(key.scope) && UUID.test(key.scope))
        out.key = { v: key.v, scope: key.scope };
    if (Number.isSafeInteger(r.nv))
        out.nv = r.nv;
    if (isStr(r.skip) && SKIPS.has(r.skip))
        out.skip = r.skip;
    if (Array.isArray(r.sessions)) {
        out.sessions = r.sessions.flatMap((s) => {
            const o = s;
            return o !== null && typeof o === "object" && isStr(o.agent) && isStr(o.id) && !isGone(o.id) ? [{ agent: o.agent, id: o.id }] : [];
        });
    }
    if (Array.isArray(r.pairs)) {
        out.pairs = r.pairs.flatMap((p) => {
            const o = p;
            return o !== null && typeof o === "object" && isStr(o.ancestor) && isStr(o.successor) && SHA.test(o.ancestor) && SHA.test(o.successor) ? [{ ancestor: o.ancestor, successor: o.successor }] : [];
        });
    }
    return out;
}
/**
 * The headers of the records this account may send now, oldest first. A record whose repository the user has since turned off on this machine, or that has no basis left at all (a
 * picker removal), is deleted here; a record that is only held back stays. Reads headers, never a body. Never throws.
 */
export function sendableEntries(cfg) {
    try {
        const now = (cfg.now ?? Date.now)();
        if (!outboxHasWork(cfg.home, cfg.identity))
            return [];
        const standings = new Map();
        const out = [];
        const doomed = [];
        for (const entry of readOutboxIndex(cfg.home, cfg.identity, now)) {
            const key = `${entry.consent ?? ""}\0${entry.repo}`;
            let standing = standings.get(key);
            if (standing === undefined) {
                standing = queuedRecordStanding(cfg.home, { worktree: "", consent: entry.consent ?? "" }, entry.repo);
                standings.set(key, standing);
            }
            if (standing === "granted")
                out.push(entry);
            else if (standing === "gone")
                doomed.push(entry.path);
        }
        removeObservations(doomed);
        return out;
    }
    catch {
        return [];
    }
}
function retryAfterOf(res) {
    const seconds = Number(res.headers.get("retry-after"));
    return Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, 300) * 1000 : undefined;
}
function errorCodeOf(body) {
    if (body === null || typeof body !== "object")
        return null;
    const error = body.error;
    if (typeof error === "string")
        return error;
    if (error !== null && typeof error === "object" && typeof error.code === "string")
        return error.code;
    return null;
}
const STATUSES = new Set(["stored", "duplicate", "rejected"]);
const TAGS = new Set(["stored", "dropped", "none"]);
const REASONS = new Set(["invalid", "unsupported_hash", "conflict"]);
const TAG_REASONS = new Set(["key_retired", "key_unknown", "nv", "expired"]);
/**
 * The receipt exactly as contract D4's grammar has it, or null. ⛔ A receipt with any entry that is off-contract is no receipt: a `rejected` with no valid reason would otherwise delete a
 * record the server never judged, and a result whose id is not the request entry's at its position is a receipt for something else. So nothing is deleted on one.
 * `expected` is the ids of the request's entries, in order: there is exactly one result for each.
 */
function parseReceipts(body, expected) {
    if (body === null || typeof body !== "object" || Array.isArray(body))
        return null;
    const o = body;
    if (o.schema !== 1 || !Array.isArray(o.results) || typeof o.refresh_keys !== "boolean" || o.results.length !== expected.length)
        return null;
    const results = [];
    for (const [i, item] of o.results.entries()) {
        if (item === null || typeof item !== "object")
            return null;
        const r = item;
        if (!isStr(r.status) || !STATUSES.has(r.status) || !isStr(r.tags) || !TAGS.has(r.tags))
            return null;
        if (!Number.isSafeInteger(r.paths_dropped) || r.paths_dropped < 0)
            return null;
        if (r.status === "rejected" && !(isStr(r.reason) && REASONS.has(r.reason)))
            return null;
        if (r.status !== "rejected" && r.reason !== undefined)
            return null;
        // A null id is for an entry with no usable id, which the server rejects as invalid; anything else must be this request's id at this position.
        if (r.id === null) {
            if (r.status !== "rejected" || r.reason !== "invalid")
                return null;
        }
        else if (r.id !== expected[i])
            return null;
        // A reason belongs to a dropped result on a stored observation; a duplicate's dropped result has none.
        if (r.tags === "dropped" && r.status === "stored") {
            if (!(isStr(r.tags_reason) && TAG_REASONS.has(r.tags_reason)))
                return null;
        }
        else if (r.tags_reason !== undefined)
            return null;
        results.push({ id: r.id, status: r.status, tags: r.tags });
    }
    return { results, refreshKeys: o.refresh_keys };
}
/**
 * The next batch: the records of the first sendable repository that is not held back, in order, within the request bounds. Only these records are read in full; the rest of the queue
 * is never opened.
 */
function batchOf(home, sendable, limit, hold) {
    const first = sendable.find((e) => !hold.has(e.repo));
    if (first === undefined)
        return null;
    const repo = first.repo;
    const batch = [];
    let bytes = 0;
    for (const entry of sendable) {
        if (entry.repo !== repo)
            continue;
        if (batch.length >= Math.min(limit, MAX_OBSERVATIONS_PER_REQUEST))
            break;
        // Sized from the file before any body is read: a record that would not fit is never opened, so an unselected record is neither read nor, on a failed read, touched.
        if (batch.length > 0 && bytes + entry.bytes > MAX_BODY_BYTES)
            break;
        const record = readOutboxRecord(entry);
        if (record === null)
            continue;
        batch.push({ entry, record });
        bytes += entry.bytes;
    }
    if (batch.length === 0)
        return null;
    const erased = readErased(home);
    const isGone = (id) => erased === "unreadable" || erased.has(id);
    const body = JSON.stringify({ schema: 1, repo, observations: batch.map((b) => wireObservation(b.record, isGone)) });
    return { repo, batch, body };
}
/** The read-modify-write of the account record is one step under the machine lock; the worker goes on without it when it stays busy (the flag is only a prompt to ask again). */
function markKeysStale(home) {
    try {
        withMachineLockOrProceed(home, 1_000, () => writeAccountState(home, { ...readAccountState(home), stale: true }));
    }
    catch {
        // the next epoch change marks it again
    }
}
/** One request. See the file header for what leaves the outbox. Never throws. */
export async function commitUploadStep(cfg) {
    const now = cfg.now ?? Date.now;
    const startedAt = now();
    const elapsed = () => Math.max(0, now() - startedAt);
    try {
        const sendable = sendableEntries(cfg);
        if (sendable.length === 0)
            return { kind: "idle" };
        const load = loadCredential({ env: cfg.env, home: cfg.home });
        if (load.kind !== "ok")
            return { kind: "fatal", why: "no-credential", elapsedMs: elapsed() };
        // ⛔ Asked AFTER loading the credential, as `replay.ts` does: a switched account must not send the old account's records with the new credential.
        if (boundIdentity(cfg.home, { url: cfg.url, env: cfg.env }, load.credential) !== cfg.identity) {
            return { kind: "fatal", why: "account-changed", elapsedMs: elapsed() };
        }
        return await send(cfg, load.credential, sendable, elapsed);
    }
    catch {
        return { kind: "later", elapsedMs: elapsed() };
    }
}
/** Tell the local package what git knows about the commits of this request. False: it gave no answer. */
async function factsOf(cfg, { repo, batch }) {
    const { tellFacts } = await import("./repository_facts.js");
    const clones = new Map();
    for (const { entry, record } of batch) {
        if (entry.consent === undefined)
            continue;
        const shas = [record.sha, ...(record.pairs ?? []).flatMap(({ ancestor, successor }) => [ancestor, successor])].filter((sha) => sha !== undefined);
        clones.set(entry.consent, [...(clones.get(entry.consent) ?? []), ...shas]);
    }
    for (const [commonDir, shas] of clones) {
        if ((await tellFacts({ home: cfg.home, env: cfg.env, repo, commonDir, shas, nowMs: (cfg.now ?? Date.now)() })) === null)
            return false;
    }
    return true;
}
async function send(cfg, credential, sendable, elapsed) {
    const next = batchOf(cfg.home, sendable, cfg.batchLimit ?? MAX_OBSERVATIONS_PER_REQUEST, cfg.holdRepos ?? new Set());
    if (next === null)
        return { kind: "idle" };
    // In local mode nobody else asks git about them. First, so commits that are saved have their facts.
    if (modeAt(cfg.home) === "local" && !(await factsOf(cfg, next)))
        return { kind: "later", elapsedMs: elapsed(), repo: next.repo };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), cfg.requestTimeoutMs ?? COMMITS_TIMEOUT_MS);
    try {
        let res;
        try {
            res = await (cfg.fetch ?? fetch)(new URL(COMMITS_PATH, cfg.url).toString(), {
                method: "POST",
                headers: {
                    // The request boundary: the credential's plaintext is used here and in `post.ts`.
                    authorization: `Bearer ${credential.expose()}`,
                    "content-type": "application/json",
                    accept: "application/json",
                    [CLIENT_VERSION_HEADER.toLowerCase()]: CLIENT_VERSION,
                },
                body: next.body,
                signal: controller.signal,
                redirect: "error",
            });
        }
        catch {
            return { kind: "later", elapsedMs: elapsed(), repo: next.repo };
        }
        noteGrantEpoch(cfg.home, Number(res.headers.get("x-grant-epoch")) || null);
        const paths = next.batch.map((b) => b.entry.path);
        if (res.status === 200) {
            const receipt = parseReceipts(await readCappedJson(res, controller.signal, MAX_ERROR_BODY_BYTES), next.batch.map((b) => b.record.id));
            // One receipt per observation, in order, each with the id of the entry at its position (contract D4). Anything else is not a receipt for this request: every record stays.
            if (receipt === null)
                return { kind: "later", elapsedMs: elapsed(), repo: next.repo };
            let rejected = 0;
            let tagsDropped = 0;
            for (const r of receipt.results) {
                if (r.status === "rejected")
                    rejected += 1;
                if (r.tags === "dropped")
                    tagsDropped += 1;
            }
            removeObservations(paths);
            noteTaken(cfg.home, next.repo);
            if (receipt.refreshKeys)
                markKeysStale(cfg.home);
            return { kind: "delivered", elapsedMs: elapsed(), sent: paths.length, rejected, tagsDropped, repo: next.repo };
        }
        if (res.status === 401)
            return { kind: "fatal", why: "rejected", elapsedMs: elapsed(), fingerprint: credentialFingerprint(credential) };
        if (res.status === 400 && errorCodeOf(await readCappedJson(res, controller.signal, MAX_ERROR_BODY_BYTES)) === INVALID_COMMITS_REQUEST) {
            removeObservations(paths);
            return { kind: "dropped", elapsedMs: elapsed(), count: paths.length, repo: next.repo };
        }
        if (res.status === 413) {
            if (next.batch.length > 1) {
                // A whole new step with one observation: consent, identity and the files themselves are checked again, and the worker's holds still apply.
                return await commitUploadStep({ ...cfg, batchLimit: 1 });
            }
            removeObservations(paths);
            return { kind: "dropped", elapsedMs: elapsed(), count: 1, repo: next.repo };
        }
        if (res.status === 403) {
            const code = errorCodeOf(await readCappedJson(res, controller.signal, MAX_ERROR_BODY_BYTES));
            if (code === "repository_excluded") {
                // ⛔ THIS ACCOUNT's refusal: its own records and its own key. Another account's records of the same repository, and the machine-wide refusal list, are not touched.
                const removed = clearOutboxFor(cfg.home, next.repo, new Set(), cfg.identity);
                dropLineKey(cfg.home, cfg.identity, next.repo);
                // Every record removed is counted, not only the request's.
                return { kind: "dropped", elapsedMs: elapsed(), count: Math.max(removed, paths.length), repo: next.repo };
            }
            if (code === REPOSITORY_NOT_GRANTED)
                noteNotGranted({ home: cfg.home, env: cfg.env, credential }, next.repo, (cfg.now ?? Date.now)());
            return { kind: "later", elapsedMs: elapsed(), retryAfterMs: retryAfterOf(res), repo: next.repo };
        }
        return { kind: "later", elapsedMs: elapsed(), retryAfterMs: retryAfterOf(res), repo: next.repo };
    }
    finally {
        clearTimeout(timer);
    }
}
//# sourceMappingURL=commit_upload.js.map