/**
 * THE SCOPED LINE-HASH KEYS, cached on this machine, one file per UPLOAD IDENTITY.
 *
 * The server issues one key per (capturer, destination org, repository) after it has routed and checked the grant, and returns them as `line_keys` in
 * `GET /ingest/v1/grants` and `POST /ingest/v1/grants/sync` (contract section D1). The hook hashes with the cached key and never asks for one.
 *
 * ⛔ **A CACHE IS ONE ACCOUNT'S ON ONE SERVER.** The file is named by the upload identity (`upload_account.ts`: the ingest address, the credential's source and the account), so
 * another account, another token or another server finds none of these keys, and a grants request never names another account's repositories. A switch of account also clears them.
 *
 * ⛔ **A KEY IS A SECRET OF THE SAME KIND AS A CREDENTIAL.** The folder and the file are checked the way `credential.ts` checks `credentials.json`: the folder private, the file a
 * regular file (never a link, a FIFO or a directory) with no group or world access, and a size bound on the read. Anything else, malformed or over-permissive, is "no key": the
 * hook then sends nothing about lines. A key is never logged, never printed and never leaves this file except into an in-memory HMAC.
 *
 * ⛔ **THE CURRENT GRANTS DECIDE WHICH KEYS STAY** (D1, revocation): after a reply a key is dropped when the account's grants no longer cover its repository or exclude it, whether or not
 * the request named it, and when the request named it and the reply does not list it.
 */
import { createHash } from "node:crypto";
import { chmodSync, closeSync, constants, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, rmSync, statSync, fstatSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { normalizeSlug, ownerOfSlug } from "./consent.js";
import { withMachineLock, withMachineLockOrProceed } from "./machine_lock.js";
import { modeAt } from "./mode.js";
import { allowedSlugs, slugConsent } from "./slug_consent.js";
import { checkoutKeyOf, keyBytes } from "./line_tags.js";
import { checkoutKeySentDir, lineKeysDir, lineKeysPath, lineKeysWantedPath, rootDir } from "./paths.js";
import { physicalPath } from "./physical_path.js";
import { ingestUrl } from "./post.js";
import { uploadIdentity } from "./upload_account.js";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const IDENTITY = /^[0-9A-Za-z._-]{1,128}$/;
const MAX_KEYS = 100;
/** A hundred keys are about 15 KiB; a file over this is not ours. */
const MAX_FILE_BYTES = 256 * 1024;
/** The upload identity for this environment, or null when no ingest address resolves. */
export function identityOfEnv(home, env) {
    const url = ingestUrl(env);
    return url === null ? null : uploadIdentity(home, { url, env });
}
function validKey(value) {
    if (value === null || typeof value !== "object" || Array.isArray(value))
        return null;
    const o = value;
    if (typeof o.repo !== "string" || typeof o.scope !== "string" || typeof o.key !== "string")
        return null;
    if (typeof o.v !== "number" || !Number.isSafeInteger(o.v) || o.v < 1)
        return null;
    const repo = normalizeSlug(o.repo);
    if (repo === "" || !UUID.test(o.scope) || keyBytes(o.key) === null)
        return null;
    return { repo, scope: o.scope, v: o.v, key: o.key };
}
/**
 * The `line_keys` of a grants reply body. `undefined` when the reply has none (an older server: the cache is left as it was); an entry that is not
 * in the contract's shape is skipped, never fatal.
 */
export function parseLineKeys(body) {
    if (body === null || typeof body !== "object" || Array.isArray(body))
        return undefined;
    const o = body;
    if (!Array.isArray(o.line_keys))
        return undefined;
    const keys = [];
    for (const item of o.line_keys.slice(0, MAX_KEYS)) {
        const k = validKey(item);
        if (k !== null && !keys.some((x) => x.repo === k.repo))
            keys.push(k);
    }
    const omitted = typeof o.line_keys_omitted === "number" && Number.isSafeInteger(o.line_keys_omitted) && o.line_keys_omitted > 0 ? o.line_keys_omitted : 0;
    return { keys, omitted };
}
/**
 * The text of a file that holds secrets, or null: the same checks as `credential.ts` `readSecretFile`. The state folders must not be open to others, the file is looked at with `lstat`
 * (nothing behind a link is read, nothing that is not a regular file is opened), and the read is bounded and does not follow a link raced in after the check.
 */
function readPrivate(home, path) {
    try {
        for (const dir of [rootDir(home), lineKeysDir(home)])
            if ((statSync(dir).mode & 0o077) !== 0)
                return null;
        const seen = lstatSync(path);
        if (!seen.isFile() || (seen.mode & 0o077) !== 0 || seen.size > MAX_FILE_BYTES)
            return null;
        const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
        try {
            const opened = fstatSync(fd);
            if (!opened.isFile() || opened.ino !== seen.ino || opened.size > MAX_FILE_BYTES)
                return null;
            const buffer = Buffer.alloc(opened.size);
            let read = 0;
            while (read < buffer.length) {
                const n = readSync(fd, buffer, read, buffer.length - read, read);
                if (n === 0)
                    break;
                read += n;
            }
            return buffer.subarray(0, read).toString("utf8");
        }
        finally {
            closeSync(fd);
        }
    }
    catch {
        return null;
    }
}
/** This identity's cache, or an empty list. Never throws. */
export function readLineKeys(home, identity) {
    try {
        if (!IDENTITY.test(identity))
            return [];
        const raw = readPrivate(home, lineKeysPath(home, identity));
        if (raw === null)
            return [];
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== "object" || !Array.isArray(parsed.keys))
            return [];
        const out = [];
        for (const item of parsed.keys) {
            const k = validKey(item);
            if (k !== null && !out.some((x) => x.repo === k.repo))
                out.push(k);
        }
        return out;
    }
    catch {
        return [];
    }
}
/** The key cached for a repository under this identity, or null. Never throws. */
export function lineKeyFor(home, identity, slug) {
    const repo = normalizeSlug(slug);
    if (repo === "")
        return null;
    return readLineKeys(home, identity).find((k) => k.repo === repo) ?? null;
}
function writeKeys(home, identity, keys) {
    const path = lineKeysPath(home, identity);
    if (keys.length === 0) {
        rmSync(path, { force: true });
        return;
    }
    mkdirSync(lineKeysDir(home), { recursive: true, mode: 0o700 });
    chmodSync(lineKeysDir(home), 0o700);
    writeFileAtomic(path, `${JSON.stringify({ v: 1, keys })}\n`, 0o600);
    chmodSync(path, 0o600);
}
const covers = (snapshot, repo) => !snapshot.excluded.includes(repo) && (snapshot.repos.includes(repo) || snapshot.owners.includes(ownerOfSlug(repo)));
/**
 * Record what a reply said, for one identity. `asked` is every slug the request named (a `repo` parameter or `key_repos`); `snapshot` is the account's grants as the same reply gave them.
 * A cached key is replaced by the reply's, and dropped when the request named it and the reply does not list it, or when the snapshot no longer covers it (or excludes it): a revoked
 * repository loses its key whether or not this request happened to name it. A key the reply left out for size, still covered and not named, stays. Returns whether the cache changed.
 * **NEVER THROWS**: a key that cannot be written is a key the hook does not have, which sends no line hashes.
 */
export function applyLineKeys(home, identity, reply, asked, snapshot) {
    try {
        if (!IDENTITY.test(identity))
            return false;
        const before = readLineKeys(home, identity);
        const named = new Set(asked.map(normalizeSlug));
        const listed = new Set(reply.keys.map((k) => k.repo));
        const kept = before.filter((k) => !listed.has(k.repo) && !named.has(k.repo) && (snapshot === undefined || modeAt(home) === "local" || covers(snapshot, k.repo)));
        const next = [...reply.keys, ...kept];
        if (JSON.stringify(next) === JSON.stringify(before))
            return false;
        writeKeys(home, identity, next);
        return true;
    }
    catch {
        return false;
    }
}
/** Forget one repository's key under this identity, or every key of an owner when `slug` ends in `/` except those in `keep`. Never throws. */
export function dropLineKey(home, identity, slug, keep = new Set()) {
    try {
        if (!IDENTITY.test(identity))
            return;
        const repo = normalizeSlug(slug);
        const hit = (k) => (repo.endsWith("/") ? k.repo.startsWith(repo) && !keep.has(k.repo) : k.repo === repo);
        const before = readLineKeys(home, identity);
        if (before.some(hit))
            writeKeys(home, identity, before.filter((k) => !hit(k)));
    }
    catch {
        // nothing to say: a key that stays is dropped by the next reply that does not cover it
    }
}
/** The identities that hold a cache. Never throws. */
function cachedIdentities(home) {
    try {
        return readdirSync(lineKeysDir(home)).filter((n) => n.endsWith(".json") && !n.endsWith(".wanted.json")).map((n) => n.slice(0, -5));
    }
    catch {
        return [];
    }
}
/** The identities that hold a wanted list. Never throws. */
function wantedIdentities(home) {
    try {
        return readdirSync(lineKeysDir(home)).filter((n) => n.endsWith(".wanted.json")).map((n) => n.slice(0, -".wanted.json".length));
    }
    catch {
        return [];
    }
}
/** Forget one repository (or an owner's, except `keep`) from this identity's wanted list. Never throws. */
function dropWanted(home, identity, slug, keep) {
    try {
        const repo = normalizeSlug(slug);
        const hit = (s) => (repo.endsWith("/") ? s.startsWith(repo) && !keep.has(s) : s === repo);
        const before = readKeysWanted(home, identity);
        const left = before.filter((s) => !hit(s));
        if (left.length === before.length)
            return;
        if (left.length === 0)
            rmSync(lineKeysWantedPath(home, identity), { force: true });
        else
            writeFileAtomic(lineKeysWantedPath(home, identity), `${JSON.stringify(left)}\n`, 0o600);
    }
    catch {
        // the request filters the list against the current consent as well
    }
}
/**
 * `off` or a picker removal: forget a repository's (or an owner's) key, and its place in the wanted list, under EVERY identity. It is one step of `revokeRepoLocally` (`grants_apply.ts`), which
 * holds the machine lock and records the revocation. Never throws.
 */
export function dropLineKeyEverywhere(home, slug, keep = new Set()) {
    for (const identity of cachedIdentities(home))
        dropLineKey(home, identity, slug, keep);
    for (const identity of wantedIdentities(home))
        dropWanted(home, identity, slug, keep);
}
/** An account switch: every cache goes. Never throws. */
export function clearAllLineKeys(home) {
    try {
        rmSync(lineKeysDir(home), { recursive: true, force: true });
    }
    catch {
        // the files are named by identity, so a leftover is read by nobody else
    }
}
// ---------------------------------------------------------------------------
// Repositories a hook found without a key
// ---------------------------------------------------------------------------
const MAX_WANTED = 16;
/** The slugs a hook of this identity wants a key for. Never throws. */
export function readKeysWanted(home, identity) {
    try {
        if (!IDENTITY.test(identity))
            return [];
        const raw = readPrivate(home, lineKeysWantedPath(home, identity));
        if (raw === null)
            return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string").map(normalizeSlug).filter((s) => s !== "").slice(0, MAX_WANTED) : [];
    }
    catch {
        return [];
    }
}
/**
 * The wanted slugs a grants request may name: those capture is allowed for now, by the same predicate the observation was admitted under, per-clone consents included (`slug_consent.ts`).
 * The list is a note from a past moment; consent may have changed since, and a repository the user turned off is never named to the server. One predicate serves the whole list, so the
 * per-clone remotes are resolved once, not once per name. Never throws.
 */
export function wantedNow(home, identity) {
    try {
        return allowedSlugs(home, readKeysWanted(home, identity));
    }
    catch {
        return [];
    }
}
/** How long a hook waits for the machine lock to note a wanted slug; a busy lock only means the next hook notes it. */
const NOTE_WANTED_WAIT_MS = 150;
/**
 * A hook found `slug` with no cached key (an owner grant covers it, and nothing named it): the next grants read names it. **THE HOOK'S PART IS ONE SMALL WRITE**: append the slug if it is not
 * listed and the list is not full, and nothing else. It asks no consent question (each would be a `git remote get-url`), and a list of slugs capture is no longer allowed for is pruned by the
 * worker (`pruneWanted`), not here. The read and the write are one step under the machine lock, so a reply clearing the list cannot be undone by a stale copy. Never throws.
 */
export function noteKeyWanted(home, identity, slug) {
    try {
        if (!IDENTITY.test(identity))
            return false;
        const repo = normalizeSlug(slug);
        if (repo === "")
            return false;
        const locked = withMachineLock(home, NOTE_WANTED_WAIT_MS, () => {
            const stored = readKeysWanted(home, identity);
            if (stored.includes(repo) || stored.length >= MAX_WANTED)
                return false;
            writeWanted(home, identity, [...stored, repo]);
            return true;
        });
        return locked.kind === "ran" && locked.value;
    }
    catch {
        return false;
    }
}
/**
 * Take the slugs capture is no longer allowed for off this identity's wanted list, so a list of repositories nobody will ask about cannot starve a new one. The worker calls it, not a hook:
 * it resolves per-clone remotes. Never throws.
 */
export function pruneWanted(home, identity) {
    try {
        // Consent is judged BEFORE the lock (it spawns git for per-clone remotes); only the read-and-write of the list is under it.
        const allowed = slugConsent(home);
        const stored = readKeysWanted(home, identity);
        const verdicts = new Map(stored.map((s) => [s, allowed(s)]));
        if (![...verdicts.values()].includes(false))
            return;
        withMachineLockOrProceed(home, 1_000, () => {
            const now = readKeysWanted(home, identity);
            const kept = now.filter((s) => verdicts.get(s) !== false);
            if (kept.length !== now.length)
                writeWanted(home, identity, kept);
        });
    }
    catch {
        // the request filters the list against the current consent as well
    }
}
function writeWanted(home, identity, list) {
    if (list.length === 0) {
        rmSync(lineKeysWantedPath(home, identity), { force: true });
        return;
    }
    mkdirSync(lineKeysDir(home), { recursive: true, mode: 0o700 });
    chmodSync(lineKeysDir(home), 0o700);
    writeFileAtomic(lineKeysWantedPath(home, identity), `${JSON.stringify(list)}\n`, 0o600);
}
/** These slugs were asked about; whatever the server answered, ask no more (a repository nobody granted would be asked about for ever). Never throws. */
export function clearKeysWanted(home, identity, asked) {
    try {
        const gone = new Set(asked.map(normalizeSlug));
        const left = readKeysWanted(home, identity).filter((s) => !gone.has(s));
        if (left.length === 0)
            rmSync(lineKeysWantedPath(home, identity), { force: true });
        else
            writeFileAtomic(lineKeysWantedPath(home, identity), `${JSON.stringify(left)}\n`, 0o600);
    }
    catch {
        // asked again next time
    }
}
/**
 * The `x-checkout-key` header value for a session upload (D25, contract E3): `<key version>.<32 hex>`. Only for a repository target with exactly one work tree and a cached key for its
 * slug under this identity; anything else is `null` and the header is not sent. Never throws.
 */
export function checkoutKeyHeader(home, identity, target) {
    try {
        if (target.kind !== "repo" || target.multi === true || target.worktrees.length !== 1)
            return null;
        const stored = lineKeyFor(home, identity, target.slug);
        const key = stored === null ? null : keyBytes(stored.key);
        if (stored === null || key === null)
            return null;
        const top = target.worktrees[0];
        return `${stored.v}.${checkoutKeyOf(key, physicalPath(top) ?? top)}`;
    }
    catch {
        return null;
    }
}
/** How long a "this session sent a key" marker lives: past any session that could still be sending. */
const SENT_MARKER_DAYS = 30;
function sentMarkerPath(home, identity, sessionId, slug) {
    const name = createHash("sha256").update(`${identity}\0${sessionId}\0${normalizeSlug(slug)}`).digest("hex").slice(0, 32);
    return join(checkoutKeySentDir(home), name);
}
/** Drop markers older than {@link SENT_MARKER_DAYS}. Best effort. */
function pruneSentMarkers(home, nowMs) {
    try {
        const dir = checkoutKeySentDir(home);
        for (const name of readdirSync(dir)) {
            try {
                if (nowMs - statSync(join(dir, name)).mtimeMs > SENT_MARKER_DAYS * 86_400_000)
                    rmSync(join(dir, name), { force: true });
            }
            catch {
                // next time
            }
        }
    }
    catch {
        // no folder
    }
}
/**
 * The `x-checkout-key` value for one main-stream request of a session: {@link checkoutKeyHeader}'s value, which is recorded as sent; or the literal `none` when this session sent a key
 * before and none applies now (the repository became multi-worktree, or the cached key was dropped), so the server clears the key it holds (WA2/M3: an absent header means "no change"); or
 * `null` for a session that never sent one. `none` keeps going out on that session's requests until a key is sent again, so one lost request cannot leave the old key in place. Never throws.
 */
export function checkoutKeyHeaderFor(home, identity, sessionId, target, nowMs = Date.now()) {
    try {
        const marker = sentMarkerPath(home, identity, sessionId, target.slug);
        const value = checkoutKeyHeader(home, identity, target);
        if (value !== null) {
            if (!existsSync(marker)) {
                mkdirSync(checkoutKeySentDir(home), { recursive: true, mode: 0o700 });
                writeFileAtomic(marker, "", 0o600);
                pruneSentMarkers(home, nowMs);
            }
            else {
                const at = new Date(nowMs);
                utimesSync(marker, at, at);
            }
            return value;
        }
        return existsSync(marker) ? "none" : null;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=line_keys.js.map