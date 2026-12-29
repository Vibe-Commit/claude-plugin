/**
 * THE COMMIT OUTBOX — observations waiting for the uploader (contract section E5).
 *
 * One JSON file per observation under `state/commit-outbox/<identity>/<id>.json`, mode 0600 in a 0700 folder. `<identity>` is the upload identity
 * (`upload_account.ts`), so a record belongs to the account that was signed in when it was made and a switched account never sends it.
 *
 * ⛔ **ONE FILE PER RECORD, because the hook appends while the uploader removes.** A shared file needs a lock, and the hook may not wait for one
 * inside the user's `git commit`. A record is written whole and atomically; the uploader deletes exactly the files it was told were stored.
 *
 * ⛔ **A FILE IS A HEADER LINE AND A BODY LINE.** The header (id, kind, at, exp, repo and the consent key, well under 8 KiB) is what the uploader and the sweeps read to choose and
 * check records, so a queue of large records is never read whole: only the records of one request are read in full, and a rewrite hook reads none.
 *
 * ⛔ **KEYED TAGS ARE THE MOST A RECORD HOLDS** — no message, no author, no diff text, no unkeyed hash. It rests here for at most 14 days
 * (`exp`). `off` and a revocation clear it. The records of another account stay until their own expiry and are never sent with this account's credential.
 */
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { writtenSince } from "./firing.js";
import { withMachineLock } from "./machine_lock.js";
import { cloudFile, hasModeFile, machineDir, usesLocalRoot } from "./mode.js";
import { commitObservedPath, commitOutboxDir, OUTBOX, outboxRoot, stateDir } from "./paths.js";
export const OUTBOX_TTL_MS = 14 * 24 * 60 * 60 * 1000;
/** The most records one account's outbox holds; over it a new record is not written. */
export const OUTBOX_MAX_RECORDS = 1000;
export const SKIP_REASONS = ["no_key", "shallow", "partial_clone", "merge", "diff_failed", "over_bytes", "over_lines", "over_time"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const IDENTITY = /^[0-9A-Za-z._-]{1,128}$/;
function dirOf(home, identity) {
    return IDENTITY.test(identity) ? commitOutboxDir(home, identity) : null;
}
function fileCount(dir) {
    try {
        return readdirSync(dir).length;
    }
    catch {
        return 0;
    }
}
/** Where commits wait for this mode's uploader. On a computer that has been in local mode also where an older client writes them, and some may be left to move (`hideOutbox`). */
const placesOf = (home) => [outboxRoot(home), ...(hasModeFile(home) ? [join(machineDir(home), "state", OUTBOX)] : [])];
/** What `off` and a revocation clear. ⛔ In local mode only its own: the same repository can have commits that wait for the cloud. */
const clearedAt = (home) => (usesLocalRoot(home) ? [outboxRoot(home)] : placesOf(home));
/** Every file of EVERY identity in these outboxes. */
function* filesIn(roots) {
    for (const root of roots) {
        for (const identity of namesIn(root))
            for (const name of namesIn(join(root, identity)))
                yield { root, identity, name };
    }
}
function namesIn(dir) {
    try {
        return readdirSync(dir);
    }
    catch {
        return [];
    }
}
/**
 * Delete every record of EVERY identity that is older than its 14 days (by the file's own age, one `stat` each). Run on every write and when the worker starts, so a full outbox of
 * expired records frees itself and an identity nobody reads again does not keep its files past the promise. On a computer that has been in local mode also where
 * an older client writes them: nobody sends those (`hideOutbox`). Never throws.
 */
export function purgeExpired(home, nowMs, roots = placesOf(home)) {
    let removed = 0;
    for (const { root, identity, name } of filesIn(roots)) {
        const path = join(root, identity, name);
        try {
            if (nowMs - statSync(path).mtimeMs > OUTBOX_TTL_MS) {
                rmSync(path, { force: true });
                removed += 1;
            }
        }
        catch {
            // gone already
        }
    }
    return removed;
}
/**
 * At the first switch to local mode: what waits goes where an older client doesn't look (`outboxRoot`), each file as it is, its age too. ⛔ Only what was there at
 * that moment. This client has written there since, so what lies in the old place later is an older one's, which can have noted it in local mode. It stays and
 * goes by its 14 days. False: something couldn't be moved, and is still to be (`moveOwedOutbox`). Never throws.
 */
export function hideOutbox(home, upToMs) {
    const state = join(machineDir(home), "state");
    let isDone = true;
    const isGone = (error) => ["ENOENT", "ENOTDIR"].includes(error.code ?? "");
    const names = (dir) => {
        try {
            return readdirSync(dir);
        }
        catch (error) {
            isDone &&= isGone(error);
            return [];
        }
    };
    for (const identity of names(join(state, OUTBOX))) {
        for (const name of names(join(state, OUTBOX, identity))) {
            const path = join(state, OUTBOX, identity, name);
            try {
                // A file's time has parts of a millisecond, and `upToMs` has none.
                if (Math.floor(statSync(path).mtimeMs) > upToMs)
                    continue;
                const dir = join(state, cloudFile(OUTBOX), identity);
                mkdirSync(dir, { recursive: true, mode: 0o700 });
                renameSync(path, join(dir, name));
            }
            catch (error) {
                isDone &&= isGone(error) && !existsSync(path);
            }
        }
    }
    return isDone;
}
/**
 * In local mode nobody sends what still waits for the cloud, so nobody would delete it either. Its files go by the same 14 days, by their age alone: none is
 * opened. Commits, and the notes of which sessions wait. Never throws.
 */
export function purgeCloudQueue(home, nowMs) {
    const state = join(machineDir(home), "state");
    purgeExpired(home, nowMs, [join(state, OUTBOX), join(state, cloudFile(OUTBOX))]);
    const notes = join(state, "notices", "_session-targets");
    try {
        for (const name of readdirSync(notes)) {
            // ⛔ A log goes with the note of how far it was read, by the log's age: that note alone would make the first lines of the next log look read. The record of
            // where the session goes is deleted too, and first: with no log beside it nothing says whose it was, and the idle upload takes it for its own.
            const stem = /^(.+)\.firings\.(?:jsonl|cursor)$/.exec(name)?.[1];
            if (stem === undefined)
                continue;
            const [log, cursor] = [join(notes, `${stem}.firings.jsonl`), join(notes, `${stem}.firings.cursor`)];
            const written = statSync(log, { throwIfNoEntry: false })?.mtimeMs;
            if (written !== undefined && nowMs - written <= OUTBOX_TTL_MS)
                continue;
            for (const path of [join(notes, `${stem}.targets`), cursor, log])
                rmSync(path, { force: true });
        }
    }
    catch {
        // no queue
    }
}
// ---------------------------------------------------------------------------
// The shas this identity observed (what a rewrite's collapsed intermediates are matched against)
// ---------------------------------------------------------------------------
/** The most shas kept per identity: a bounded record, not a scan of the outbox. */
export const OBSERVED_MAX = 2000;
/** The read bound of that record. The writer keeps well under it ({@link OBSERVED_WRITE_BYTES}), so the reader never refuses a file the writer wrote. */
const OBSERVED_MAX_BYTES = 512 * 1024;
const OBSERVED_WRITE_BYTES = 384 * 1024;
/** The entries as a file, the oldest dropped until it fits the write bound. */
function observedFile(entries) {
    let keep = entries;
    for (;;) {
        const text = `${JSON.stringify({ v: 1, shas: keep })}\n`;
        if (Buffer.byteLength(text, "utf8") <= OBSERVED_WRITE_BYTES || keep.length <= 1)
            return text;
        keep = keep.slice(Math.max(1, Math.ceil(keep.length * 0.1)));
    }
}
function readObserved(home, identity) {
    try {
        if (!IDENTITY.test(identity))
            return [];
        const path = commitObservedPath(home, identity);
        if (statSync(path).size > OBSERVED_MAX_BYTES)
            return [];
        const parsed = JSON.parse(readFileSync(path, "utf8"));
        const list = parsed?.shas;
        if (!Array.isArray(list))
            return [];
        return list.flatMap((e) => {
            const o = e;
            return o !== null && typeof o === "object" && typeof o.sha === "string" && typeof o.repo === "string" && Number.isSafeInteger(o.at) ? [{ sha: o.sha, repo: o.repo, at: o.at }] : [];
        });
    }
    catch {
        return [];
    }
}
/**
 * Remember that this identity observed commit `sha`, for 14 days and at most {@link OBSERVED_MAX} of them, so a later rewrite can tell an intermediate it observed from one it did not
 * whether or not the observation has been delivered since. The record holds shas and repository names only. Never throws.
 */
export function noteObservedSha(home, identity, repo, sha, nowMs) {
    try {
        if (!IDENTITY.test(identity))
            return;
        const kept = readObserved(home, identity).filter((e) => nowMs - e.at <= OUTBOX_TTL_MS && e.sha !== sha);
        const next = [...kept, { sha, repo, at: nowMs }].slice(-OBSERVED_MAX);
        mkdirSync(dirname(commitObservedPath(home, identity)), { recursive: true, mode: 0o700 });
        writeFileAtomic(commitObservedPath(home, identity), observedFile(next), 0o600);
    }
    catch {
        // a rewrite then collapses less: an intermediate stays visible, never lost
    }
}
/** The shas this identity observed in the last 14 days. One bounded file read, no outbox record. Never throws. */
export function observedShas(home, identity, nowMs) {
    return new Set(readObserved(home, identity).filter((e) => nowMs - e.at <= OUTBOX_TTL_MS).map((e) => e.sha));
}
/** The identities that have an observed-sha file. */
function observedIdentities(home) {
    try {
        return readdirSync(dirname(commitObservedPath(home, "x"))).filter((n) => n.endsWith(".json")).map((n) => n.slice(0, -5));
    }
    catch {
        return [];
    }
}
/** Drop the observed-sha entries of one identity for which `drop` says so; the file goes when none is left. Never throws. */
function dropObserved(home, identity, drop) {
    try {
        const before = readObserved(home, identity);
        const after = before.filter((e) => !drop(e));
        if (after.length === before.length)
            return;
        if (after.length === 0)
            rmSync(commitObservedPath(home, identity), { force: true });
        else
            writeFileAtomic(commitObservedPath(home, identity), observedFile(after), 0o600);
    }
    catch {
        // none recorded
    }
}
/** `off` or a removal: forget the observed shas of a repository (or of an owner when `repo` ends in `/`, except `keep`), under every identity (or one). Never throws. */
function forgetObserved(home, repo, keep, onlyIdentity) {
    for (const identity of onlyIdentity === undefined ? observedIdentities(home) : [onlyIdentity]) {
        dropObserved(home, identity, (e) => (repo.endsWith("/") ? e.repo.startsWith(repo) && !keep.has(e.repo) : e.repo === repo));
    }
}
/** The 14 days of the observed-sha files, enforced on disk for EVERY identity (an account nobody runs a hook for again keeps nothing past it). Run when a worker starts. Never throws. */
export function purgeObservedExpired(home, nowMs) {
    for (const identity of observedIdentities(home))
        dropObserved(home, identity, (e) => nowMs - e.at > OUTBOX_TTL_MS);
}
/** How long a count waits for the machine lock; a busy lock only loses a count. */
const SKIP_COUNT_WAIT_MS = 100;
/**
 * Count something the observation step skipped on purpose (`status` can say it), `n` at a time. The read and the write are one step under the machine lock the CLI uses and the file is written
 * by temp file and rename, so two hooks cannot overwrite each other's count nor leave half a file. A lock that stays busy loses the count. Best effort, never throws.
 */
export function noteObservationSkipped(home, reason, n = 1) {
    try {
        if (!(n >= 1))
            return;
        const path = join(stateDir(home), "commit-observation-skips.json");
        withMachineLock(home, SKIP_COUNT_WAIT_MS, () => {
            let counts = {};
            try {
                counts = JSON.parse(readFileSync(path, "utf8"));
            }
            catch {
                counts = {};
            }
            counts[reason] = (typeof counts[reason] === "number" ? counts[reason] : 0) + Math.floor(n);
            mkdirSync(stateDir(home), { recursive: true, mode: 0o700 });
            writeFileAtomic(path, `${JSON.stringify(counts)}\n`, 0o600);
        });
    }
    catch {
        // a count that cannot be written is only a count
    }
}
/** Write one record. False when it could not be (full, unwritable): the caller has nothing to do about it. Never throws. */
export function appendObservation(home, identity, record, nowMs = Date.now()) {
    try {
        const dir = dirOf(home, identity);
        if (dir === null || !UUID.test(record.id))
            return false;
        mkdirSync(stateDir(home), { recursive: true, mode: 0o700 });
        mkdirSync(dir, { recursive: true, mode: 0o700 });
        // Before the count: a full outbox of expired records must not stop the next commit from being written.
        purgeExpired(home, nowMs);
        if (fileCount(dir) >= OUTBOX_MAX_RECORDS) {
            noteObservationSkipped(home, "outbox_full");
            return false;
        }
        writeFileAtomic(join(dir, `${record.id}.json`), `${JSON.stringify(headerOf(record))}\n${JSON.stringify(record)}\n`, 0o600);
        return true;
    }
    catch {
        return false;
    }
}
/** The longest header line read; a file whose first line is longer is not ours. */
const HEADER_MAX_BYTES = 8192;
function headerOf(record) {
    return { v: 1, id: record.id, kind: record.kind, at: record.at, exp: record.exp, repo: record.repo, ...(record.consent === undefined ? {} : { consent: record.consent }) };
}
/** The first line of a record file, read from at most {@link HEADER_MAX_BYTES} bytes, and validated against the file's own name. Throws when it is not a record's. */
function readHeader(path, id) {
    const fd = openSync(path, "r");
    try {
        const buf = Buffer.alloc(HEADER_MAX_BYTES);
        const n = readSync(fd, buf, 0, HEADER_MAX_BYTES, 0);
        const end = buf.subarray(0, n).indexOf(0x0a);
        if (end < 0)
            throw new Error("shape");
        const h = JSON.parse(buf.subarray(0, end).toString("utf8"));
        if (h.v !== 1 || h.id !== id || typeof h.exp !== "number" || typeof h.at !== "number" || typeof h.repo !== "string" || (h.kind !== "commit" && h.kind !== "rewrite"))
            throw new Error("shape");
        return { id, kind: h.kind, at: h.at, exp: h.exp, repo: h.repo, ...(typeof h.consent === "string" ? { consent: h.consent } : {}) };
    }
    finally {
        closeSync(fd);
    }
}
/**
 * The headers of the records waiting, oldest first, at most `limit`: one small read each, never a body. A record past its expiry, or a file that is not a record, is deleted as it
 * is met. Never throws.
 */
export function readOutboxIndex(home, identity, nowMs, limit = OUTBOX_MAX_RECORDS) {
    const out = [];
    try {
        const dir = dirOf(home, identity);
        if (dir === null)
            return out;
        for (const name of readdirSync(dir)) {
            if (!name.endsWith(".json"))
                continue;
            const path = join(dir, name);
            try {
                const header = readHeader(path, name.slice(0, -5));
                if (header.exp <= nowMs) {
                    rmSync(path, { force: true });
                    continue;
                }
                out.push({ ...header, path, bytes: statSync(path).size });
            }
            catch {
                // A half-written temp file is not named `.json`; a file that is named so and unreadable is not ours to keep.
                try {
                    if (nowMs - statSync(path).mtimeMs > 60_000)
                        rmSync(path, { force: true });
                }
                catch {
                    // gone already
                }
            }
        }
    }
    catch {
        return out;
    }
    out.sort((a, b) => a.at - b.at);
    return out.slice(0, limit);
}
/**
 * One record read in full, or null. A file that cannot be READ (busy, a transient error) is left where it is; one that was read and is not a record's is deleted. Never throws.
 */
export function readOutboxRecord(entry) {
    let raw;
    try {
        raw = readFileSync(entry.path, "utf8");
    }
    catch {
        return null;
    }
    try {
        const record = JSON.parse(raw.slice(raw.indexOf("\n") + 1));
        if (record.v !== 1 || record.id !== entry.id || record.repo !== entry.repo)
            throw new Error("shape");
        return record;
    }
    catch {
        removeObservations([entry.path]);
        return null;
    }
}
/** The records waiting, oldest first, at most `limit`, each read in full. Prefer {@link readOutboxIndex}; this is for a caller that needs every body. Never throws. */
export function readOutbox(home, identity, nowMs, limit = OUTBOX_MAX_RECORDS) {
    const out = [];
    for (const entry of readOutboxIndex(home, identity, nowMs, limit)) {
        const record = readOutboxRecord(entry);
        if (record !== null)
            out.push({ record, path: entry.path });
    }
    return out;
}
/** How many records wait for this account. A directory read, no parse. Never throws. */
export function outboxWaiting(home, identity) {
    try {
        const dir = dirOf(home, identity);
        return dir === null ? 0 : readdirSync(dir).filter((name) => name.endsWith(".json")).length;
    }
    catch {
        return 0;
    }
}
/** The records waiting for this account that were written between `since` and now. A directory read and one `stat` each, no parse. Never throws. */
export function outboxWrittenSince(home, identity, since) {
    try {
        const dir = dirOf(home, identity);
        if (dir === null)
            return [];
        const paths = readdirSync(dir).filter((name) => name.endsWith(".json")).map((name) => join(dir, name));
        return paths.filter((path) => writtenSince(statSync(path, { throwIfNoEntry: false })?.mtimeMs ?? 0, since));
    }
    catch {
        return [];
    }
}
/** Is anything waiting for this account? A directory read, no parse. Never throws. */
export function outboxHasWork(home, identity) {
    try {
        const dir = dirOf(home, identity);
        return dir !== null && readdirSync(dir).some((name) => name.endsWith(".json"));
    }
    catch {
        return false;
    }
}
/** A cheap stamp of the account's outbox folder: it changes when a record is added or removed, and costs one `stat`. `null` when there is none. Never throws. */
export function outboxStamp(home, identity) {
    try {
        const dir = dirOf(home, identity);
        if (dir === null)
            return null;
        const s = statSync(dir);
        return `${s.mtimeMs}:${s.size}`;
    }
    catch {
        return null;
    }
}
/** Delete records by file. Never throws. */
export function removeObservations(paths) {
    for (const path of paths) {
        try {
            rmSync(path, { force: true });
        }
        catch {
            // the next pass meets it again
        }
    }
}
/**
 * Delete the records of one repository, or of an owner when `repo` ends in `/`. `keep` is repositories of that owner that stay granted by name, whose records are left.
 * `onlyIdentity` limits it to one account's records (a refusal is that account's); without it every identity's go (`off`, a picker removal). Never throws.
 */
export function clearOutboxFor(home, repo, keep = new Set(), onlyIdentity) {
    let removed = 0;
    for (const { root, identity, name } of filesIn(clearedAt(home))) {
        if (onlyIdentity !== undefined && identity !== onlyIdentity)
            continue;
        const path = join(root, identity, name);
        try {
            const of = readHeader(path, name.slice(0, -5)).repo;
            if (repo.endsWith("/") ? of.startsWith(repo) && !keep.has(of) : of === repo) {
                rmSync(path, { force: true });
                removed += 1;
            }
        }
        catch {
            // not a record
        }
    }
    forgetObserved(home, repo, keep, onlyIdentity);
    return removed;
}
/**
 * Delete this identity's records, and its observed shas, of every repository for which `uncovered` says so (a confirmed grants snapshot no longer covers it). The records are chosen from
 * headers only, and a repository whose records have all been delivered still loses its observed shas. Returns how many records went. Never throws.
 */
export function clearOutboxWhere(home, identity, uncovered) {
    let removed = 0;
    const verdicts = new Map();
    const judge = (repo) => {
        let gone = verdicts.get(repo);
        if (gone === undefined) {
            gone = uncovered(repo);
            verdicts.set(repo, gone);
        }
        return gone;
    };
    for (const { root, identity: whose, name } of filesIn(clearedAt(home))) {
        if (whose !== identity || !name.endsWith(".json"))
            continue;
        const path = join(root, whose, name);
        try {
            if (judge(readHeader(path, name.slice(0, -5)).repo)) {
                rmSync(path, { force: true });
                removed += 1;
            }
        }
        catch {
            // not a record
        }
    }
    dropObserved(home, identity, (e) => judge(e.repo));
    return removed;
}
//# sourceMappingURL=commit_outbox.js.map