/**
 * ONE PREDICATE FOR "IS CAPTURE ALLOWED FOR THIS REPOSITORY, BY NAME, NOW".
 *
 * The commit observation step is admitted by `isCaptureAllowed`, which knows the clone it runs in. Everything that later works from a repository NAME alone (the wanted-key list, the slugs a
 * grants request names, the keys a reply may cache) has no clone to ask, so it asks this: the repository is allowed when a grant names it (`repos`, or its owner) or a clone of its own is still
 * consented to (a per-clone consent whose remote is this repository), and no deny list names it. A repository the user turned off is therefore never named to the server, whichever list the
 * name came from.
 */
import { normalizeSlug, ownerOfSlug, readAccountState, readGrants } from "./consent.js";
import { unnamedSlugsOf } from "./git.js";
import { readPerClone } from "./machine_state.js";
import { modeAt } from "./mode.js";
/**
 * The predicate for one call: grants and the account record are read once, and the per-clone consents are resolved to their remotes at most once, and only when a name needs them (each
 * resolution is a `git remote get-url`, so a hook asking about many names must not pay for each). A resolution lasts as long as the closure, which a caller makes per call and drops.
 */
export function slugConsent(home) {
    const read = readGrants(home);
    const account = readAccountState(home);
    const grants = read.kind === "ok" ? read.grants : null;
    let perCloneSlugs = null;
    return (slug) => {
        const name = normalizeSlug(slug);
        if (name === "" || read.kind === "unreadable")
            return false;
        const denied = [grants?.excluded ?? [], grants?.refused ?? [], account.refused, account.account?.excluded ?? []].some((list) => list.includes(name));
        if (denied)
            return false;
        if (grants !== null && (grants.repos.includes(name) || grants.owners.includes(ownerOfSlug(name))))
            return true;
        const unnamed = (commonDir) => (modeAt(home) === "local" ? unnamedSlugsOf(commonDir).map(normalizeSlug) : []);
        perCloneSlugs ??= new Set(readPerClone(home).flatMap((c) => (c.slug === null ? unnamed(c.commonDir) : [normalizeSlug(c.slug)])));
        return perCloneSlugs.has(name);
    };
}
/** The names in `slugs` capture is allowed for now, in order. */
export function allowedSlugs(home, slugs) {
    const allowed = slugConsent(home);
    return slugs.filter((slug) => allowed(slug));
}
//# sourceMappingURL=slug_consent.js.map