/**
 * The consent gate — D56 plan §D19, D65 §DR7.
 *
 * **It runs BEFORE anything reads `transcript_path`.** That ordering is the whole
 * control: a gate that runs after the read has already read the thing it was
 * gating. `hooks/entry.ts` calls `isProjectAllowed` before it touches the
 * transcript, and `test/consent.test.ts` asserts the transcript file is never
 * opened on the unconsented path.
 *
 * Three rules, in order of how easily they break (style guide §10.2):
 *   1. **The default is `N`.** A consent prompt whose default is yes is not a
 *      consent prompt.
 *   2. **Non-TTY refuses**, with exit 2 (DESIGN.md §13.7). Never proceed.
 *   3. Storage is an allow list keyed on the CONSENT KEY — absence is a NO.
 *      Nothing here can fail open: every error path returns "not allowed".
 *
 * ## ⛔ The key is `resolveProjectKeys(dir).consent`, NOT the git toplevel (D184)
 *
 * A toplevel key differs per `git worktree`, and with no wildcards and
 * absence-means-no that meant an agent session inside a worktree captured
 * **nothing** — silently, by design, because an unconsented repo must not nag.
 * The consent key is the canonicalised git COMMON DIR instead: shared by a main
 * clone and every worktree linked to it, and `M2` shows the post-commit install
 * already had that same reach.
 *
 * ⛔ **This file stays key-agnostic — it stores the string it is given.** The
 * canonicalisation that stops `.git` from being every main clone's key lives in
 * `project.ts` where the value is produced, because a key is only as good as the
 * one place that can mint it. What changes here is the CONTRACT: callers pass
 * `.consent`, and the parameter is named for it so a toplevel passed by habit
 * reads wrong at the call site.
 *
 * ## ⛔ A SECOND KEY, AND ONE DOOR: `isCaptureAllowed` (0.7.0, D1 · B)
 *
 * A repo can now also be admitted by its SLUG (`owner/repo`) through
 * `grants.json`, so any clone of it matches, not only the one that ran
 * `connect`. Every gate asks `isCaptureAllowed`; `isProjectAllowed` is the
 * common-dir half of it and nothing outside this file calls it
 * (`test/consent-gates.test.ts` scans for exactly that). Two keys behind two
 * doors is how `post_rewrite.ts` was missed once.
 *
 * ⚠ **No migration for allow lists written under the old key**, and that is a
 * decision rather than an omission: pre-launch there are zero users and zero
 * rows (`project_pre_launch_no_data`), so there is nothing to migrate. See
 * `resolveProjectKeys`.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { inTurn } from "./choices_lock.js";
import { modeAt } from "./mode.js";
import { grantedFolders } from "./folder_grants.js";
import { credentialsPath, grantsAccountPath, grantsPath, projectsPath, rootDir, savedAccountPath } from "./paths.js";
import { stripTrailing } from "./text_tail.js";
import { isPrintableName } from "./printable.js";
/**
 * Read the allow list. **Every failure returns an empty list**, which means "no
 * project is consented" — a corrupt or unreadable file must not be able to grant
 * capture on a repo the user never approved.
 */
export function readAllowList(home) {
    let raw;
    try {
        raw = readFileSync(projectsPath(home), "utf8");
    }
    catch {
        return {};
    }
    try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
            return {};
        const out = {};
        for (const [key, value] of Object.entries(parsed)) {
            if (value !== null && typeof value === "object" && !Array.isArray(value)) {
                const at = value.at;
                out[key] = { at: typeof at === "string" ? at : "" };
            }
        }
        return out;
    }
    catch {
        return {};
    }
}
/** Absence is a NO. There is no wildcard and no "all projects" key. */
export function isProjectAllowed(home, consentKey) {
    if (consentKey === null)
        return false;
    return Object.prototype.hasOwnProperty.call(readAllowList(home), consentKey);
}
/** Record consent for one project. 0700 on the directory, 0600 on the file. */
export function grantProject(home, consentKey, now) {
    const path = projectsPath(home);
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    chmodSync(rootDir(home), 0o700);
    inTurn(home, () => {
        const next = {
            ...readAllowList(home),
            [consentKey]: { at: now.toISOString() },
        };
        const text = `${JSON.stringify(next, null, 2)}\n`;
        // Atomic: a kill between the temp write and the rename leaves the old file whole,
        // where an in-place write left a torn file that reads back as "no consent".
        return { value: undefined, write: () => writeFileAtomic(path, text, 0o600) };
    });
}
/** Revoke consent for one project (`vibecommit off`). */
export function revokeProject(home, consentKey) {
    // Asked first without the lock: on a computer where nothing was ever chosen, `off` makes no folder.
    if (!isProjectAllowed(home, consentKey))
        return false;
    const path = projectsPath(home);
    const without = (there) => {
        const next = { ...there };
        delete next[consentKey];
        writeFileAtomic(path, `${JSON.stringify(next, null, 2)}\n`, 0o600);
    };
    const offAgain = () => {
        if (!isProjectAllowed(home, consentKey))
            return false;
        without(readAllowList(home));
        return true;
    };
    inTurn(home, () => {
        const there = readAllowList(home);
        return { value: undefined, write: () => without(there), offAgain };
    });
    return true;
}
export const EMPTY_GRANTS = {
    disclosed_at: null,
    owners: [],
    repos: [],
    excluded: [],
    refused: [],
    pending: [],
    synced_at: null,
};
/**
 * ⛔ **THE ONE NORMALIZATION.** The whole host-qualified slug, lowercased, for every host — the identity the
 * server already stores (`resolve_repository` sets `v_slug := lower(trim(...))`). Owners, repos, exclusions,
 * every `grants.json` write and slice 2's server comparison all go through this, so two clones whose remotes
 * differ only in case are one repo on both sides.
 */
export function normalizeSlug(slug) {
    return slug.trim().toLowerCase();
}
/** An owner as stored: normalized, and without the trailing `/` the picker displays (`alexvibecommit/`). */
export function normalizeOwner(owner) {
    return stripTrailing(normalizeSlug(owner), "/");
}
/** `local:` slugs name a path, not a repo: no grant can match one, and their consent stays per clone. */
export function isLocalSlug(slug) {
    return slug.startsWith("local:");
}
/** Can commits be recorded under this name? In the cloud a repository with no remote has no name anybody else knows. On this computer it has one like any other. */
export function namesARepository(home, slug) {
    return slug !== "" && (!isLocalSlug(slug) || modeAt(home) === "local");
}
/** The owner part of a slug: everything before the last `/`. `""` when there is none. */
export function ownerOfSlug(slug) {
    const cut = slug.lastIndexOf("/");
    return cut <= 0 ? "" : slug.slice(0, cut);
}
function stringList(value, normalize) {
    if (!Array.isArray(value))
        return null;
    const out = [];
    for (const item of value) {
        if (typeof item !== "string")
            return null;
        const n = normalize(item);
        if (n !== "" && !out.includes(n))
            out.push(n);
    }
    return out;
}
const PENDING_OPS = new Set(["grant", "revoke", "exclude", "include"]);
/**
 * `pending`: ABSENT is none (every 0.7.0 file), but a field that is there and malformed is `null` — the caller reads the
 * whole file as unreadable, the same rule as the other lists, since a queue we cannot read may hold a grant we are holding.
 */
function parsePending(value) {
    if (value === undefined)
        return [];
    if (!Array.isArray(value))
        return null;
    const out = [];
    for (const item of value) {
        if (item === null || typeof item !== "object" || Array.isArray(item))
            return null;
        const { op, kind, value: v, at } = item;
        if (typeof op !== "string" || !PENDING_OPS.has(op))
            return null;
        if (kind !== "owner" && kind !== "repo")
            return null;
        if (typeof v !== "string" || typeof at !== "string")
            return null;
        if ((op === "exclude" || op === "include") && kind !== "repo")
            return null;
        const clean = kind === "owner" ? normalizeOwner(v) : normalizeSlug(v);
        if (clean === "")
            return null;
        out.push({ op: op, kind, value: clean, at });
    }
    return out;
}
/**
 * The seven fields this version knows and REBUILDS on every write (`pending` and `synced_at` are slice 2's); every other top-level key
 * of `grants.json` is carried through untouched.
 */
const KNOWN_GRANTS_KEYS = new Set(["disclosed_at", "owners", "repos", "excluded", "refused", "pending", "synced_at"]);
/**
 * `readGrants` plus the top-level keys it does not know, in file order. One read and one parse, so `updateGrants`
 * rewrites exactly the file it read. `extras` is empty unless `read` is `ok`.
 */
function readGrantsWithExtras(home) {
    const none = [];
    let raw;
    try {
        raw = readFileSync(grantsPath(home), "utf8");
    }
    catch (error) {
        return { read: error.code === "ENOENT" ? { kind: "missing" } : { kind: "unreadable" }, extras: none };
    }
    try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
            return { read: { kind: "unreadable" }, extras: none };
        const o = parsed;
        // A missing list is NOT read as empty: a typo'd `exclude` key would otherwise silently drop every
        // exclusion. All four are required, extra keys are ignored.
        const owners = stringList(o.owners, normalizeOwner);
        const repos = stringList(o.repos, normalizeSlug);
        const excluded = stringList(o.excluded, normalizeSlug);
        const refused = stringList(o.refused, normalizeSlug);
        const pending = parsePending(o.pending);
        const syncedAt = o.synced_at === undefined ? null : o.synced_at;
        const at = o.disclosed_at;
        if (owners === null || repos === null || excluded === null || refused === null || pending === null) {
            return { read: { kind: "unreadable" }, extras: none };
        }
        if (at !== null && typeof at !== "string")
            return { read: { kind: "unreadable" }, extras: none };
        if (syncedAt !== null && typeof syncedAt !== "string")
            return { read: { kind: "unreadable" }, extras: none };
        return {
            read: { kind: "ok", grants: { disclosed_at: at, owners, repos, excluded, refused, pending, synced_at: syncedAt } },
            extras: Object.entries(o).filter(([key]) => !KNOWN_GRANTS_KEYS.has(key)),
        };
    }
    catch {
        return { read: { kind: "unreadable" }, extras: none };
    }
}
export function readGrants(home) {
    return readGrantsWithExtras(home).read;
}
/** True when a `grants.json` is present and unusable — the state `status` reports and a SessionStart notice names. */
export function grantsUnreadable(home) {
    return readGrants(home).kind === "unreadable";
}
/**
 * 0.17.4 (P6 ruling): does an UNREADABLE `grants.json` deny this clone? `isCaptureAllowed`'s own rule, and the one `finalize` names its
 * refusal by, so the two cannot drift: it does for a clone with a remote; a `local:` clone is still decided by `projects.json`.
 * `slug` is already normalized (`normalizeSlug`).
 */
export function unreadableGrantsDeny(slug) {
    return !isLocalSlug(slug);
}
export const EMPTY_ACCOUNT_STATE = { account: null, refused: [], stale: false, last_get_at: null };
/** N3 (c) (CR-PRB2): a stored name a 0.16.0 client wrote with a control character is dropped on read, as the snapshot parse drops it. */
function printableNames(list) {
    return list === null ? null : list.filter(isPrintableName);
}
function parseAccountGrants(value) {
    if (value === null)
        return null;
    if (typeof value !== "object" || Array.isArray(value))
        return undefined;
    const o = value;
    const owners = printableNames(stringList(o.owners, normalizeOwner));
    const repos = printableNames(stringList(o.repos, normalizeSlug));
    const excluded = printableNames(stringList(o.excluded, normalizeSlug));
    if (owners === null || repos === null || excluded === null)
        return undefined;
    if (typeof o.epoch !== "number" || !Number.isSafeInteger(o.epoch) || o.epoch < 0)
        return undefined;
    if (typeof o.synced_at !== "string")
        return undefined;
    return { owners, repos, excluded, epoch: o.epoch, synced_at: o.synced_at };
}
function parseHolds(value) {
    if (value === null || typeof value !== "object")
        return null;
    const holds = Object.entries(value).flatMap(([slug, hold]) => {
        if (!isPrintableName(slug) || !Number.isFinite(hold?.since) || !Number.isFinite(hold?.at))
            return [];
        return [[slug, { since: hold.since, at: hold.at, ...(hold.open === true ? { open: true } : {}), ...(hold.again === true ? { again: true } : {}) }]];
    });
    return holds.length === 0 ? null : Object.fromEntries(holds);
}
/** Read it. **NEVER THROWS, and any failure — missing, unreadable, not JSON, any field off-shape — is the empty state.** */
export function readAccountState(home) {
    try {
        const own = grantsAccountPath(home);
        // Before lists had owners there was one for every sign-in. Where only a token was ever used, it is the token's.
        const path = existsSync(own) || existsSync(credentialsPath(home)) ? own : savedAccountPath(home);
        const parsed = JSON.parse(readFileSync(path, "utf8"));
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
            return EMPTY_ACCOUNT_STATE;
        const o = parsed;
        const account = o.account === undefined ? null : parseAccountGrants(o.account);
        const refused = o.refused === undefined ? [] : printableNames(stringList(o.refused, normalizeSlug));
        const last = o.last_get_at === undefined ? null : o.last_get_at;
        if (account === undefined || refused === null)
            return EMPTY_ACCOUNT_STATE;
        if (o.stale !== undefined && typeof o.stale !== "boolean")
            return EMPTY_ACCOUNT_STATE;
        if (last !== null && typeof last !== "string")
            return EMPTY_ACCOUNT_STATE;
        const held = parseHolds(o.held);
        return { account, refused, stale: o.stale === true, last_get_at: last, ...(held === null ? {} : { held }), ...(typeof o.failed === "number" && o.failed > 0 ? { failed: o.failed } : {}) };
    }
    catch {
        return EMPTY_ACCOUNT_STATE;
    }
}
/** Write it whole: normalized, atomic, 0600. Throws on an I/O failure (the destination is then untouched). */
export function writeAccountState(home, state) {
    const clean = {
        account: state.account === null
            ? null
            : {
                owners: [...new Set(state.account.owners.map(normalizeOwner).filter((o) => o !== ""))],
                repos: [...new Set(state.account.repos.map(normalizeSlug).filter((r) => r !== ""))],
                excluded: [...new Set(state.account.excluded.map(normalizeSlug).filter((x) => x !== ""))],
                epoch: state.account.epoch,
                synced_at: state.account.synced_at,
            },
        refused: [...new Set(state.refused.map(normalizeSlug).filter((x) => x !== "" && !isLocalSlug(x)))],
        stale: state.stale,
        last_get_at: state.last_get_at,
        ...(Object.keys(state.held ?? {}).length === 0 ? {} : { held: state.held }),
        ...((state.failed ?? 0) > 0 ? { failed: state.failed } : {}),
    };
    const path = grantsAccountPath(home);
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    writeFileAtomic(path, `${JSON.stringify(clean, null, 2)}\n`, 0o600);
}
/**
 * A hook saw `repository_excluded` for this slug: remember it, so this machine stops reading that repo's transcripts until
 * the next sync says otherwise. **NEVER THROWS** — it runs on the hook's path, where a failed write only means the server
 * refuses the next upload too. `local:` slugs are never recorded (there is no repo identity to refuse).
 */
export function recordRefused(home, slug) {
    const name = normalizeSlug(slug);
    if (name === "" || isLocalSlug(name))
        return;
    try {
        const current = readAccountState(home);
        if (current.refused.includes(name))
            return;
        writeAccountState(home, { ...current, refused: [...current.refused, name] });
    }
    catch {
        // The hook goes on: nothing was written, and the next refusal tries again.
    }
}
/**
 * A hook saw `X-Grant-Epoch` on a server answer (an ingest 2xx, or a grants refusal): if it is not the epoch this machine last
 * recorded, mark the account state `stale`, which is what SessionStart's one bounded `GET` looks for (`session_grants.ts`).
 * A machine with no recorded account state counts as epoch 0, as the server does when a user has no grants row.
 *
 * Writes `grants-account.json` and never `grants.json` (see `AccountState`), only when something changed — so a Stop hook that sees
 * the same epoch every turn does no file write at all — and only ever sets `stale`; the GET (or a sync) clears it. **NEVER THROWS**:
 * it runs on the hook's path, and a lost mark only means the next answer marks it again.
 */
export function noteGrantEpoch(home, epoch) {
    if (epoch === null || epoch === undefined || !Number.isSafeInteger(epoch) || epoch < 0)
        return;
    try {
        const current = readAccountState(home);
        if (current.stale)
            return;
        if (epoch === (current.account?.epoch ?? 0))
            return;
        writeAccountState(home, { ...current, stale: true });
    }
    catch {
        // The hook goes on: nothing was written, and the next answer marks it again.
    }
}
/**
 * True when the last synced account state (the last 200) already grants this repo, or its owner. ⚠ Read only to avoid a NEEDLESS
 * hold — say an owner grant was queued and refused with a 400 while the server already admits this repo — and never to admit: the
 * account's grants do not admit anything on this machine.
 */
export function accountGrants(a, name) {
    return a !== null && (a.repos.includes(name) || a.owners.includes(ownerOfSlug(name)));
}
/** Does the account, as last heard, have no yes for this repository, or for an owner spelled `owner/`? False while nothing is known of it. */
export function accountLacks(home, name) {
    const state = readAccountState(home);
    return state.account !== null && !accountGrants(state.account, name);
}
/** On by this machine's choices, and the account has no yes for it: it was turned off elsewhere. The server takes nothing then. Not while the word is on its way. */
export function onHereOnly(home, slug) {
    const read = readGrants(home);
    const name = normalizeSlug(slug);
    return !isLocalSlug(name) && read.kind === "ok" && read.grants.synced_at !== null && accountLacks(home, name) && !grantPendingFor(read.grants.pending, name);
}
/** True when a queued `grant` op names this slug, or its owner. */
function grantPendingFor(pending, name) {
    const owner = ownerOfSlug(name);
    return pending.some((p) => p.op === "grant" && (p.kind === "repo" ? p.value === name : p.value === owner));
}
/**
 * Does the hold of `isCaptureAllowed` (step 3) apply to ANYTHING on this machine right now? True when the machine has synced
 * (`synced_at` is set) and a queued `grant` op names an owner or a repo the last synced account state does not already grant
 * (the same two conditions the per-slug hold uses: a synced machine, and the account not already admitting it). "0.8.0 truth
 * fixes" R2-2: `connect`'s untold line says sessions wait only when something actually waits. Reads `grants.json` and
 * `grants-account.json`; an unreadable `grants.json` holds nothing here (the gate denies for its own reason).
 */
export function holdsAny(home) {
    const read = readGrants(home);
    if (read.kind !== "ok" || read.grants.synced_at === null)
        return false;
    const state = readAccountState(home);
    // `accountGrants` is the gate's own predicate: an owner op is asked as `owner/` (its owner is `owner`, and no account repo is spelled that way).
    return read.grants.pending.some((p) => p.op === "grant" && !accountGrants(state.account, p.kind === "repo" ? p.value : `${p.value}/`));
}
/**
 * ⛔ **THE ONE ADMISSION DECISION.** Every gate calls this; `entry.ts`, `post_commit.ts`, `post_rewrite.ts` (twice),
 * `finalize.ts`, `status.ts` and `connect.ts` are the seven call sites. Absence is a NO and every error path denies.
 *
 * Precedence:
 *  1. A MISSING `grants.json` is empty (0.6.x machines keep capturing on their common-dir consent). A PRESENT file
 *     that cannot be read denies every clone that has a slug, whatever `projects.json` says.
 *  2. A denied slug is denied, whatever the basis: `grants.json`'s `excluded` (and its legacy `refused`), the account file's
 *     `refused`, or the account's own `excluded`.
 *  3. On a machine that HAS SYNCED (`grants.synced_at` is set), a slug with a `grant` still PENDING (queued, not yet delivered to
 *     the account) is held back when that grant is the slug's ONLY local basis, i.e. the clone has no common-dir consent: its
 *     spans stay unsent with their offset unchanged, and go once a sync delivers the grant. It is not held either when the last
 *     synced account state already grants the repo or its owner (the server admits it, so a queued grant that was refused must
 *     not hold it for ever).
 *     ⭐ **A MACHINE THAT HAS NEVER SYNCED HOLDS NOTHING** (VQ, "0.8.0 truth fixes" F1): the server refuses only a credential that
 *     has synced (`grants_synced_at`), so before the first sync the hold protects nothing and would only defer uploads, for ever
 *     against a server without the routes. Such a machine decides capture by its own choices, as under 0.7.0.
 *     ⭐ **WHY A COMMON-DIR CONSENT LIFTS THE HOLD** (VQ's ruling): a remote repo gets a common-dir consent only from pre-0.8.0
 *     flows (0.8.0's in-repo `connect` pre-ticks the picker, which writes GRANTS). The first sync uploads those consented slugs, so
 *     either this credential has not synced, and the server never refuses anything for it, or the first sync already granted the
 *     slug, and holding it would only delay bytes the server accepts.
 *  4. Otherwise: admitted on the common-dir consent, or on a slug matched by `owners` or `repos`. ⛔ The account's own
 *     `owners`/`repos` are NOT consulted — a repo only the account grants is not captured on this machine (per-machine naming).
 *
 * `local:` slugs never match a grant and keep common-dir consent alone. They are also not subject to
 * exclusion or to an unreadable file: there is no repo identity to exclude.
 *
 * `grants-account.json` is read on every call and an unreadable one is the empty state, never a denial (`AccountState`).
 *
 * ⚠ **`slug` MAY BE A THUNK, and the hooks pass one.** Computing a slug can spawn `git remote get-url` and `ssh -G`,
 * which is real time on a hook's budget; a machine with no `grants.json` (every 0.6.x machine) needs none of it, and
 * neither does a clone with no consent and no grants to match. The slug is asked for only when the answer depends on it.
 * Pass a memoized thunk (`git.ts`'s `onceRepoSlug`) so the caller's own later use shares the one spawn.
 *
 * `keys` is the `resolveProjectKeys` result the caller already holds, so the confinement roots it derives afterwards
 * come from the very resolution this gate used (`D184 §3`).
 */
export function isCaptureAllowed(home, keys, slug) {
    if (keys === null)
        return false;
    const byClone = isProjectAllowed(home, keys.consent);
    const read = readGrants(home);
    const resolve = () => normalizeSlug(typeof slug === "function" ? slug() : slug);
    if (read.kind === "unreadable")
        return unreadableGrantsDeny(resolve()) ? false : byClone;
    const grants = read.kind === "ok" ? read.grants : EMPTY_GRANTS;
    const account = readAccountState(home);
    const denyLists = [grants.excluded, grants.refused, account.refused, account.account?.excluded ?? []];
    const mayDeny = denyLists.some((list) => list.length > 0);
    const mayHold = !byClone && grants.synced_at !== null && grants.pending.some((p) => p.op === "grant");
    if (!mayDeny && !mayHold && (byClone || (grants.owners.length === 0 && grants.repos.length === 0)))
        return byClone;
    const name = resolve();
    if (isLocalSlug(name))
        return byClone;
    if (denyLists.some((list) => list.includes(name)))
        return false;
    if (!byClone && grants.synced_at !== null && grantPendingFor(grants.pending, name) && !accountGrants(account.account, name))
        return false;
    return byClone || grants.repos.includes(name) || grants.owners.includes(ownerOfSlug(name));
}
/**
 * Does this machine's consent name the repository `slug` through a grant, with no deny list naming it? The grant side of
 * `isCaptureAllowed` only: a repo the grants list (`repos`, or its owner), and no list denies it. Denied by this file's
 * `excluded` and `refused`, the account's `refused`, and the account's own `excluded` (`grants-account.json`). Shared by `off`'s
 * "was it on" check (status.ts) and `auth`'s pending-offer summary (auth.ts, ENG-44). A pending grant not yet synced is not counted
 * here, unlike the in-repo gate; a name from elsewhere has no clone key to consult, so this is the honest answer.
 */
export function slugGrantedHere(home, slug) {
    const read = readGrants(home);
    if (read.kind !== "ok")
        return false;
    const name = normalizeSlug(slug);
    const account = readAccountState(home);
    const denied = [read.grants.excluded, read.grants.refused, account.refused, account.account?.excluded ?? []].some((list) => list.includes(name));
    if (denied)
        return false;
    return read.grants.repos.includes(name) || read.grants.owners.includes(ownerOfSlug(name));
}
/**
 * Does this machine hold ANY capture consent at all? The hook asks BEFORE it opens a transcript or writes a byte of state: a
 * machine that has granted nothing (no `projects.json` entry, no slug or owner grant) must not read or index a single session
 * (any-folder capture widens what a hook reads, never who it reads it for).
 *
 * ⚠ An unreadable `grants.json` counts as "yes": it may hold exclusions we cannot see, and the resolver denies on it.
 */
export function hasAnyConsent(home) {
    if (Object.keys(readAllowList(home)).length > 0)
        return true;
    if (grantedFolders(home).length > 0)
        return true;
    const read = readGrants(home);
    if (read.kind === "unreadable")
        return true;
    const grants = read.kind === "ok" ? read.grants : EMPTY_GRANTS;
    return grants.repos.length > 0 || grants.owners.length > 0;
}
export function captureStanding(home, keys, slug) {
    if (isCaptureAllowed(home, keys, slug))
        return "granted";
    const read = readGrants(home);
    const name = normalizeSlug(typeof slug === "function" ? slug() : slug);
    if (isLocalSlug(name))
        return "undecided";
    if (read.kind === "unreadable")
        return "denied";
    const grants = read.kind === "ok" ? read.grants : EMPTY_GRANTS;
    const account = readAccountState(home);
    const denied = [grants.excluded, grants.refused, account.refused, account.account?.excluded ?? []];
    if (denied.some((list) => list.includes(name)))
        return "denied";
    const basis = isProjectAllowed(home, keys.consent) || grants.repos.includes(name) || grants.owners.includes(ownerOfSlug(name));
    return basis ? "held" : "undecided";
}
/**
 * Where a repository stands for SENDING the commit records already queued for it: `granted` (`isCaptureAllowed`), `wait` (a basis exists and a later answer may allow it, so the record is
 * kept and not sent) or `gone` (this machine's own choice ended it: the repository is turned off in `grants.json`, or no basis is left at all, as after a picker removal).
 *
 * ⛔ ONLY THIS MACHINE'S OWN CHOICES MAKE A RECORD `gone`. The account's `refused` list and its snapshot's `excluded` (`grants-account.json`) are machine-wide state any account's transcript
 * refusal or grants read writes, so they hold a record back (`isCaptureAllowed` says no) and never delete one. An unreadable `grants.json` waits. Never writes.
 */
export function queuedRecordStanding(home, keys, slug) {
    if (isCaptureAllowed(home, keys, slug))
        return "granted";
    const read = readGrants(home);
    if (read.kind === "unreadable")
        return "wait";
    const grants = read.kind === "ok" ? read.grants : EMPTY_GRANTS;
    const name = normalizeSlug(slug);
    if (grants.excluded.includes(name) || grants.refused.includes(name))
        return "gone";
    const basis = isProjectAllowed(home, keys.consent) || grants.repos.includes(name) || grants.owners.includes(ownerOfSlug(name));
    return basis ? "wait" : "gone";
}
const PENDING_OFFER_KEY = "pending_offer";
const PENDING_OFFER_KINDS = new Set(["owner", "repo", "folder"]);
/** One entry's value in its stored form: an owner or a repo as the grants normalise them, a folder as given. */
function pendingValue(kind, value) {
    if (kind === "owner")
        return normalizeOwner(value);
    if (kind === "repo")
        return normalizeSlug(value);
    return value;
}
/** The entries in stored form, without the empty ones, and without a repeat of a kind and value already listed. */
function cleanPendingOffer(entries) {
    const seen = new Set();
    const out = [];
    for (const entry of entries) {
        const value = pendingValue(entry.kind, entry.value);
        if (value === "")
            continue;
        const id = JSON.stringify([entry.kind, value]);
        if (seen.has(id))
            continue;
        seen.add(id);
        out.push({ kind: entry.kind, value });
    }
    return out;
}
/** The stored `pending_offer` value read back, or `null` for ANY bad shape: a non-list, a non-object entry, a wrong kind, or a value that is not a non-empty string once normalised. */
function parsePendingOffer(value) {
    if (!Array.isArray(value))
        return null;
    const entries = [];
    for (const item of value) {
        if (item === null || typeof item !== "object" || Array.isArray(item))
            return null;
        const { kind, value: raw } = item;
        if (typeof kind !== "string" || !PENDING_OFFER_KINDS.has(kind) || typeof raw !== "string")
            return null;
        const clean = pendingValue(kind, raw);
        if (clean === "")
            return null;
        entries.push({ kind: kind, value: clean });
    }
    return cleanPendingOffer(entries);
}
/**
 * The offer's list, read leniently (4.4a, ENG-26). Returns the stored entries, or `[]` for ANY bad shape: no file, an unreadable
 * file, a file that is not a JSON object, no `pending_offer` key, a key that is not a list, or any one entry that is bad (one bad
 * entry empties the whole list, so a half-garbage list never offers half). Never throws and never writes. Only `connect`'s offer
 * reads it; `status`, the setup predicate and the hooks never do.
 */
export function readPendingOffer(home) {
    let raw;
    try {
        raw = readFileSync(grantsPath(home), "utf8");
    }
    catch {
        return [];
    }
    try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
            return [];
        return parsePendingOffer(parsed[PENDING_OFFER_KEY]) ?? [];
    }
    catch {
        return [];
    }
}
/** `updateGrants` refuses to rewrite a file it cannot read: overwriting would silently drop exclusions it never saw. */
export class GrantsUnreadableError extends Error {
    constructor() {
        super("grants.json is present and cannot be read");
        this.name = "GrantsUnreadableError";
    }
}
/**
 * What a change turned off, as a change of its own: it gives the list with those off, or undefined where they are. Undefined when the change turned nothing off.
 * ⛔ Never what the change turned on, also when it did both: that is written once (`choices_lock.ts`).
 */
function turnedOff(before, after) {
    const missing = (from, list) => list.filter((one) => !from.includes(one));
    const [excluded, owners, repos] = [missing(before.excluded, after.excluded), missing(after.owners, before.owners), missing(after.repos, before.repos)];
    const same = (a, b) => a.op === b.op && a.kind === b.kind && a.value === b.value;
    const told = after.pending.filter((op) => (op.op === "exclude" || op.op === "revoke") && !before.pending.some((one) => same(one, op)));
    if (excluded.length + owners.length + repos.length + told.length === 0)
        return undefined;
    // ⛔ What the account is told is off is off here too: `off` queues its word in a write of its own, and by then the file says so already.
    const named = (op, kind, list) => [...new Set([...list, ...told.filter((one) => one.op === op && one.kind === kind).map(({ value }) => value)])];
    const [offRepos, noOwners, noRepos] = [named("exclude", "repo", excluded), named("revoke", "owner", owners), named("revoke", "repo", repos)];
    // The account has one last word for a repository being off or not, and one for a name being granted or not (`mergePending`).
    const undoes = (one) => told.some((op) => op.kind === one.kind && op.value === one.value && one.op === (op.op === "exclude" ? "include" : "grant"));
    return (there) => {
        const untold = told.filter((op) => !there.pending.some((one) => same(one, op)));
        const isOff = missing(there.excluded, offRepos).length === 0 && !noOwners.some((one) => there.owners.includes(one)) && !noRepos.some((one) => there.repos.includes(one));
        if (isOff && untold.length === 0 && !there.pending.some(undoes))
            return undefined;
        return {
            ...there,
            owners: missing(noOwners, there.owners),
            repos: missing(noRepos, there.repos),
            excluded: [...there.excluded, ...missing(there.excluded, offRepos)],
            pending: [...there.pending.filter((one) => !undoes(one)), ...untold],
        };
    };
}
/**
 * Read-modify-write `grants.json`. 0700 on the directory, 0600 on the file, atomic (a hook reading while a verb saves
 * sees the old file or the new, never half). Entries are normalized and de-duplicated on the way out.
 *
 * ⛔ **Throws `GrantsUnreadableError` rather than start from empty** when the file is present and unusable: a rewrite
 * would turn "denies everything" into "admits on common-dir consent" without the user having decided anything.
 *
 * ⛔ **Keeps the top-level keys it does not know**, verbatim and uninterpreted, after the five it rebuilds (which always
 * win). A newer version's file read by this one is written back whole: dropping a key it added would silently undo its
 * state. One command after the other (`choices_lock.ts`), so `change` is given what is there at that moment, and can be asked again.
 *
 * ⛔ **`patch` sets `pending_offer` in the SAME write** (ENG-26): a list replaces the key (normalised and de-duplicated), an
 * empty list or `null` deletes it. Omitted, the file's own `pending_offer` is kept exactly as read, like any other unknown key,
 * so every caller that passes no patch writes the same bytes as before. One that adds to the list passes a function, so that it adds to what is there by then.
 */
export function updateGrants(home, change, patch) {
    const path = grantsPath(home);
    // `Object.fromEntries` defines own properties, so even a key named `__proto__` is written back as data.
    const save = (grants, more) => writeFileAtomic(path, `${JSON.stringify(Object.fromEntries([...Object.entries(grants), ...more]), null, 2)}\n`, 0o600);
    return inTurn(home, () => {
        const { read, extras } = readGrantsWithExtras(home);
        const given = typeof patch === "function" ? patch() : patch;
        if (read.kind === "unreadable")
            throw new GrantsUnreadableError();
        // ⛔ A lost list takes every "off" with it, and the package still has them. A new one begins with those, or `connect` would take what isn't on it for chosen again.
        const lost = modeAt(home) === "local" ? { ...EMPTY_GRANTS, excluded: readAccountState(home).account?.excluded ?? [] } : EMPTY_GRANTS;
        const before = read.kind === "ok" ? read.grants : lost;
        const next = change(before);
        const clean = {
            disclosed_at: next.disclosed_at,
            owners: [...new Set(next.owners.map(normalizeOwner).filter((o) => o !== ""))],
            repos: [...new Set(next.repos.map(normalizeSlug).filter((r) => r !== ""))],
            excluded: [...new Set(next.excluded.map(normalizeSlug).filter((x) => x !== ""))],
            refused: [...new Set(next.refused.map(normalizeSlug).filter((x) => x !== ""))],
            pending: next.pending.flatMap((p) => {
                const value = p.kind === "owner" ? normalizeOwner(p.value) : normalizeSlug(p.value);
                return value === "" ? [] : [{ ...p, value }];
            }),
            synced_at: next.synced_at,
        };
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
        chmodSync(rootDir(home), 0o700);
        const kept = given === undefined ? extras : extras.filter(([key]) => key !== PENDING_OFFER_KEY);
        const offer = given === undefined ? [] : cleanPendingOffer(given.pending_offer ?? []);
        const off = turnedOff(before, clean);
        const offAgain = () => {
            const there = readGrantsWithExtras(home);
            const now = there.read.kind === "unreadable" ? undefined : off?.(there.read.kind === "ok" ? there.read.grants : EMPTY_GRANTS);
            if (now === undefined)
                return false;
            save(now, there.extras);
            return true;
        };
        return { value: clean, write: () => save(clean, [...kept, ...(offer.length > 0 ? [[PENDING_OFFER_KEY, offer]] : [])]), ...(off === undefined ? {} : { offAgain }) };
    });
}
/**
 * `vibecommit off`: the slug joins `excluded`. Returns true when that changed the list. `tell` adds the word for the account to what waits to be sent. ⛔ In the same
 * write: a `connect` between two writes would turn the repository on here, and the account would hear afterwards that it is off.
 */
export function excludeSlug(home, slug, tell) {
    const name = normalizeSlug(slug);
    let changed = false;
    updateGrants(home, (g) => {
        changed = !g.excluded.includes(name);
        const told = tell === undefined ? g : { ...g, pending: tell(g.pending) };
        return changed ? { ...told, excluded: [...g.excluded, name] } : told;
    });
    return changed;
}
/**
 * Interpret an answer to the consent prompt. **Only an explicit yes is a yes.**
 * Empty (the user pressed return) is NO, which is what makes `[y/N]` honest.
 */
export function isAffirmative(answer) {
    const a = answer.trim().toLowerCase();
    return a === "y" || a === "yes";
}
//# sourceMappingURL=consent.js.map