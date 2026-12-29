/**
 * WHAT THE ACCOUNT DOESN'T TAKE WAITS HERE.
 *
 * After `off acme/` on another computer, or in Settings, the server refuses this one's uploads with `repository_not_granted`. Sending the same text again and
 * again helps nobody, and giving it up after a day would lose it. So the first refusal is noted with its name, and nothing goes under that name until the account
 * has it again. Everything stays owed meanwhile, as when the server can't be reached.
 *
 * ⛔ ONLY THE SERVER'S OWN REFUSAL HOLDS A NAME, and only the one that was sent. The account's list ends a hold and never begins one.
 * It is kept with the list of the sign-in that was refused (`grantsAccountPath`) and ends with it: at a switch to local mode, and whenever a sign-in is saved
 * (`dropHolds`).
 * A file that can't be read holds nothing.
 */
import { readFileSync } from "node:fs";
import { writeFileAtomic } from "./atomic_write.js";
import { accountGrants, normalizeSlug, readAccountState, writeAccountState } from "./consent.js";
import { savedAccountPath } from "./paths.js";
import { backoffMs } from "./policy.js";
import { scaledMs } from "./timer_scale.js";
/** The server's code on a 403: the account has no yes for this name. */
export const REPOSITORY_NOT_GRANTED = "repository_not_granted";
/** How often the list is asked for while its last answer lacks a name that is held. */
export const HELD_ASK_MS = 15 * 60_000;
/** The same once another answer has said that the list changed. */
const NEWS_MS = 30_000;
/** ⛔ Nothing stays here for good because a question fails: with no list for this long, one upload is tried as if nothing were held. */
const TRY_ANYWAY_MS = 60 * 60_000;
const heardAt = (state) => Date.parse(state.account?.synced_at ?? "") || 0;
/** ⛔ A noted time later than now comes from a clock that has been put right since, and says nothing: 0. The second is for two processes at once. */
const known = (at, nowMs) => (at <= nowMs + 1_000 ? at : 0);
/** ⛔ The one question before a request: does the text that goes under this name wait? */
export function isHeld(home, slug, nowMs) {
    const state = readAccountState(home);
    const hold = state.held?.[normalizeSlug(slug)];
    if (hold === undefined || hold.open === true)
        return false;
    return !((state.failed ?? 0) > 0 && nowMs - Math.max(known(hold.at, nowMs), known(heardAt(state), nowMs)) >= TRY_ANYWAY_MS);
}
const waiting = (state) => Object.entries(state.held ?? {}).flatMap(([slug, { open }]) => (open === true ? [] : [slug]));
/** The names that wait. */
export const heldNames = (home) => waiting(readAccountState(home));
/** Since when this name is held (epoch ms), or null: it isn't, or nobody knows since when. */
export function heldSince(home, slug, nowMs) {
    const hold = readAccountState(home).held?.[normalizeSlug(slug)];
    return hold === undefined || hold.open === true ? null : known(hold.since, nowMs) || null;
}
function change(home, next) {
    try {
        const state = readAccountState(home);
        const held = next(state.held ?? {});
        if (held !== null)
            writeAccountState(home, { ...state, held });
    }
    catch {
        // Not noted: the next upload is refused once more, and notes it.
    }
}
/** The server refused an upload under this name. */
export function noteRefusal(home, slug, nowMs) {
    change(home, (held) => {
        const name = normalizeSlug(slug);
        const before = held[name];
        // Refused again although the list had it: the next list may not open it at once, or the two would go in circles.
        const again = before?.open === true || before?.again === true;
        const since = before === undefined || before.open === true ? 0 : known(before.since, nowMs);
        return { ...held, [name]: { since: since || nowMs, at: nowMs, ...(again ? { again: true } : {}) } };
    });
}
/** The server took an upload under this name. */
export function noteTaken(home, slug) {
    change(home, (held) => {
        const { [normalizeSlug(slug)]: taken, ...rest } = held;
        return taken === undefined ? null : rest;
    });
}
/**
 * ⛔ Another sign-in is being saved: what waited for the one before holds nothing for it, whether or not anybody can say whose it is. What it isn't allowed either is
 * refused once more, and that notes it again. The saved sign-in's list, by its name: a token in this shell has a list of its own.
 */
export function dropHolds(home) {
    try {
        const path = savedAccountPath(home);
        const { held, ...rest } = JSON.parse(readFileSync(path, "utf8"));
        if (held !== undefined)
            writeFileAtomic(path, `${JSON.stringify(rest, null, 2)}\n`, 0o600);
    }
    catch {
        // No list, or none that can be read: it holds nothing.
    }
}
/** What a new list of the account leaves of the state: a name that it has isn't held any more. `nowMs`: when it is applied, not when it was asked for. */
export function afterList({ held = {} }, account, nowMs) {
    const isOpen = (slug, hold) => !account.excluded.includes(slug) && accountGrants(account, slug) && (hold.again !== true || nowMs - known(hold.at, nowMs) >= scaledMs(HELD_ASK_MS));
    return { held: Object.fromEntries(Object.entries(held).map(([slug, hold]) => [slug, isOpen(slug, hold) ? { ...hold, open: true } : hold])) };
}
/** Is it time to ask for the list because something is held? After a question without an answer soon again, with growing pauses. */
export function heldListIsDue(state, nowMs) {
    if (waiting(state).length === 0)
        return false;
    const passed = nowMs - Math.max(known(Date.parse(state.last_get_at ?? "") || 0, nowMs), known(heardAt(state), nowMs));
    const pause = (state.failed ?? 0) > 0 ? backoffMs(state.failed, () => 0.5) : state.stale ? NEWS_MS : HELD_ASK_MS;
    return passed >= scaledMs(pause);
}
//# sourceMappingURL=holds.js.map