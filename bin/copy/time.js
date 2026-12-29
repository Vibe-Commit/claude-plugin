/**
 * Relative ages, for the one row that has one — `CR-021`, style guide §10.3.
 *
 * In `copy/` and not in a command body because it produces USER-FACING TEXT,
 * which is the whole rule this directory exists for (`strings.ts`'s header): a
 * quoted string inside a verb is the CR-090 precondition-1 violation. It is a
 * function rather than a constant for the same reason `unsupportedRuntime` is —
 * the sentence is templated on a value.
 *
 * No `Intl.RelativeTimeFormat`. Its output is locale-dependent, and §13.4's rule
 * that identical commands emit identical bytes is what makes screenshots, issue
 * pastes and golden-file tests comparable. A fixed English phrase is the same
 * choice `renderHelp` already makes by never reflowing to `stdout.columns`.
 */
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/**
 * How long ago `thenMs` was, as one phrase.
 *
 * Deliberately coarse: the caller is a human asking "is capture working?", and a
 * second-precision answer invites a precision the record does not have — the
 * stamp is written when the client's POST returned, not when the server sealed
 * the turn.
 *
 * A future timestamp (a clock that moved backwards, a state file copied between
 * machines) reads as `just now` rather than as a negative age. It is the one
 * answer that is never wrong in a way that misleads.
 */
export function relativeAge(thenMs, nowMs) {
    const elapsed = nowMs - thenMs;
    if (elapsed < MINUTE_MS)
        return "just now";
    if (elapsed < HOUR_MS)
        return plural(Math.floor(elapsed / MINUTE_MS), "minute");
    if (elapsed < DAY_MS)
        return plural(Math.floor(elapsed / HOUR_MS), "hour");
    return plural(Math.floor(elapsed / DAY_MS), "day");
}
function plural(count, unit) {
    return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/**
 * `25 Sep` within the current year, `25 Sep 2024` for an older one — style guide
 * §10.1's day-month-year order, design review D26.
 *
 * ⛔ **UTC and a fixed English table**, for the reason `endDateText` gives: a
 * local date moves with the machine's timezone and `toLocaleDateString` with its
 * locale, and §13.4 wants identical commands to emit identical bytes. `now` is an
 * argument because a golden file that read the clock would be a different file
 * every January.
 */
export function shortDate(ms, nowMs) {
    const d = new Date(ms);
    const day = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
    return d.getUTCFullYear() === new Date(nowMs).getUTCFullYear()
        ? day
        : `${day} ${d.getUTCFullYear()}`;
}
/** A moment to come, by this computer's own clock: `23:51`, `00:20 tomorrow`, and after that with its date: `14 Jan 2031, 23:51`. Never too early: a minute that has begun is over. */
export const clockAfter = (ms, nowMs) => clockAt(Math.ceil(ms / MINUTE_MS) * MINUTE_MS, nowMs);
/** The same for one that has been: `15:12` today, else `28 Dec, 15:12`. */
export function clockAt(ms, nowMs) {
    const [at, now] = [new Date(ms), new Date(nowMs)];
    const time = [at.getHours(), at.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
    const isIn = (days) => at.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() + days).toDateString();
    return isIn(0) ? time : isIn(1) ? `${time} tomorrow` : `${shortDate(at.getTime() - at.getTimezoneOffset() * MINUTE_MS, nowMs)}, ${time}`;
}
//# sourceMappingURL=time.js.map