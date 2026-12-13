/**
 * What this machine captures, as the machine-level verbs need it (0.7.0, PR 3): `auth` outside a repo (D32), `status` from
 * any folder (D6) and the picker's "No changes" line all say the same thing about the same facts, so they ask here.
 *
 * Reads `grants.json` and `projects.json` and, for each per-clone consent, the clone's remote (one `git remote get-url`
 * apiece). Opens no transcript, and writes nothing but the end of an offer (`forgetOffer`).
 */
import { existsSync } from "node:fs";
import { dirname } from "node:path";
import { EMPTY_GRANTS, GrantsUnreadableError, isLocalSlug, normalizeSlug, ownerOfSlug, readAccountState, readAllowList, readGrants, readPendingOffer, slugGrantedHere, updateGrants, } from "./consent.js";
import { excludedFolders, folderStandingOf, grantedFolders } from "./folder_grants.js";
import { projectsPath } from "./paths.js";
import { resolveProjectKeys } from "./project.js";
import { readStoppedFolders, readUndecidedNames } from "./session_targets.js";
import { remoteSlugOfCommonDir } from "./git.js";
import { PICKER } from "./copy/index.js";
export function readPerClone(home) {
    return Object.keys(readAllowList(home)).map((commonDir) => ({ commonDir, slug: remoteSlugOfCommonDir(commonDir) }));
}
/**
 * ⛔ **Counts what ADMITS capture, not what is written down.** An excluded slug is not on whatever else says so; a repo an
 * owner grant covers is counted once, under the owner; a per-clone consent whose clone has no remote (`local:`) is still a
 * repo that is on, and counts as one.
 */
export function machineCapture(home) {
    const read = readGrants(home);
    if (read.kind === "unreadable")
        return { kind: "unreadable" };
    const grants = read.kind === "ok" ? read.grants : EMPTY_GRANTS;
    const perClone = readPerClone(home);
    const excluded = new Set(grants.excluded);
    const owners = grants.owners;
    const entries = new Map();
    for (const slug of grants.repos) {
        if (!excluded.has(slug) && !owners.includes(ownerOfSlug(slug))) {
            entries.set(slug, { key: slug, slug, commonDir: null, state: "slug", path: null });
        }
    }
    for (const entry of perClone) {
        const slug = entry.slug === null ? null : normalizeSlug(entry.slug);
        if (slug === null || isLocalSlug(slug)) {
            const key = `local:${entry.commonDir}`;
            entries.set(key, {
                key,
                slug: null,
                commonDir: entry.commonDir,
                state: existsSync(entry.commonDir) ? "no-remote" : "missing",
                path: dirname(entry.commonDir),
            });
        }
        else if (!excluded.has(slug) && !owners.includes(ownerOfSlug(slug)) && !entries.has(slug)) {
            entries.set(slug, { key: slug, slug, commonDir: entry.commonDir, state: "slug", path: null });
        }
    }
    const folders = grantedFolders(home);
    if (owners.length === 0 && entries.size === 0 && folders.length === 0)
        return { kind: "none" };
    return { kind: "on", grants, perClone, owners: owners.length, repos: entries.size, repoEntries: [...entries.values()], folders };
}
/**
 * The names `status` lists as "not chosen yet": what the resolver recorded as undecided in the last `sinceMs`, MINUS anything
 * that has been decided since (granted, turned off, declined, or a clone that no longer exists). Names only, read from the target
 * records: no transcript is opened. Re-checked against today's consent, so declining a folder or granting a repo removes it the
 * moment it is done, not when the record ages out (P1, A-T5 review: a declined folder must not read "undecided" forever).
 */
export function undecidedNow(home, sinceMs) {
    const read = readGrants(home);
    const grants = read.kind === "ok" ? read.grants : EMPTY_GRANTS;
    const account = readAccountState(home);
    const denied = [grants.excluded, grants.refused, account.refused, account.account?.excluded ?? []];
    const perCloneSlugs = new Set(readPerClone(home).flatMap((c) => (c.slug === null ? [] : [normalizeSlug(c.slug)])));
    const allowed = readAllowList(home);
    const out = [];
    for (const name of readUndecidedNames(home, sinceMs)) {
        if (name.kind === "folder") {
            if (folderStandingOf(home, name.name) === "undecided")
                out.push({ kind: "folder", name: name.name });
            continue;
        }
        if (name.name.startsWith("/")) {
            // A repo with no remote is named by its work tree. One that is gone cannot be connected, so it is not offered.
            const keys = resolveProjectKeys(name.name);
            if (keys !== null && !Object.prototype.hasOwnProperty.call(allowed, keys.consent))
                out.push({ kind: "repo", name: name.name });
            continue;
        }
        const slug = normalizeSlug(name.name);
        const decided = denied.some((list) => list.includes(slug)) ||
            grants.repos.includes(slug) ||
            grants.owners.includes(ownerOfSlug(slug)) ||
            perCloneSlugs.has(slug);
        if (!decided)
            out.push({ kind: "repo", name: name.name });
    }
    return out;
}
/** What still waits for an answer about its earlier sessions (`pending_offer`), without what has been turned off since. */
export function offersStillGranted(home) {
    const read = readGrants(home);
    if (read.kind !== "ok")
        return [];
    const folders = new Set(grantedFolders(home));
    return readPendingOffer(home).filter(({ kind, value }) => kind === "owner" ? read.grants.owners.includes(value) : kind === "folder" ? folders.has(value) : slugGrantedHere(home, value));
}
/** The offer was made, or there is nothing in it: the next run starts without one. */
export function forgetOffer(home) {
    if (readPendingOffer(home).length === 0)
        return;
    try {
        updateGrants(home, (g) => g, { pending_offer: null });
    }
    catch (error) {
        if (!(error instanceof GrantsUnreadableError))
            throw error;
    }
}
/**
 * Did somebody choose on this machine what is captured? Then a run that names nothing adds nothing, also when everything was turned off since.
 * A `grants.json` that only a sync wrote, after a sign-in, holds no choice. `projects.json` is only written by one: turning off the last
 * repository with no remote leaves it there, empty.
 */
export function choiceSaved(home) {
    if (machineCapture(home).kind !== "none" || excludedFolders(home).length > 0 || existsSync(projectsPath(home)))
        return true;
    const read = readGrants(home);
    return read.kind === "ok" && (read.grants.disclosed_at !== null || read.grants.excluded.length > 0);
}
/** `1 owner and 2 repos` — or the empty string when nothing is on. A granted folder adds `and 1 folder`. */
export function machineSummary(capture) {
    return capture.kind === "on" ? PICKER.summary(capture.owners, capture.repos, capture.folders.length) : "";
}
/**
 * Meaningful only for a clone `isCaptureAllowed` admits. An owner grant outranks a repo grant, which outranks a per-clone
 * consent — the broadest reason first, so `status` names what would have to be removed to turn the repo off by grant.
 */
export function captureBasis(home, slug) {
    const read = readGrants(home);
    if (read.kind === "ok" && !isLocalSlug(slug)) {
        const name = normalizeSlug(slug);
        const owner = ownerOfSlug(name);
        if (read.grants.owners.includes(owner))
            return { kind: "owner", owner, turnedOff: deniedUnder(home, read.grants, owner) };
        if (read.grants.repos.includes(name))
            return { kind: "repo" };
    }
    return { kind: "clone" };
}
/** The distinct repositories under `owner` that the capture decision denies (`isCaptureAllowed`'s deny lists, in one place). */
function deniedUnder(home, grants, owner) {
    const account = readAccountState(home);
    const lists = [grants.excluded, grants.refused, account.refused, account.account?.excluded ?? []];
    const names = new Set(lists.flat().map(normalizeSlug).filter((name) => !isLocalSlug(name) && ownerOfSlug(name) === owner));
    return names.size;
}
/**
 * The granted folders `status` names as refused: what the target records stopped in the last `sinceMs`, MINUS any folder that is no
 * longer granted (excluded, or removed), so a folder the user has since turned off does not read as refused for ever. A record the
 * drain forgot (DRAIN_FORGET_MS) is not listed either: names only, read from the target records, no transcript is opened.
 */
export function refusedFoldersNow(home, sinceMs) {
    return readStoppedFolders(home, sinceMs)
        .filter((stop) => folderStandingOf(home, stop.folder) === "granted")
        .map((stop) => ({ folder: stop.folder, at: stop.at }));
}
//# sourceMappingURL=machine_state.js.map