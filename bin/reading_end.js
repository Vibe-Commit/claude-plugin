/** When the sign-in stops reading, as this machine knows it. Small and without the network: the session-start hook loads it. */
import { loadSession } from "./oauth/session.js";
const DAY_MS = 24 * 60 * 60 * 1_000;
/** The server ends reading this long after the sign-in, whatever is renewed in between. */
export const READING_LASTS_MS = 90 * DAY_MS;
/** From this long before that, `status` and the note at a session's start give the date and the command, so the command must do something. */
export const RENEW_WITHIN_MS = 7 * DAY_MS;
/** Epoch ms, or null when this machine can't say. */
export function readingEndsAtMs(home) {
    const load = loadSession(home);
    return load.kind === "ok" && load.session.signedInAtMs !== undefined ? load.session.signedInAtMs + READING_LASTS_MS : null;
}
/** The end, when it is less than a week away and has not come. */
export function readingEndsSoonMs(home, nowMs) {
    const ends = readingEndsAtMs(home);
    return ends !== null && ends > nowMs && ends - nowMs < RENEW_WITHIN_MS ? ends : null;
}
//# sourceMappingURL=reading_end.js.map