/** What `why` does more in local mode: before the question it tells the package what git knows about the commits, and with the answer it says what is known about the ones with no session. */
import { COMMANDS, shortDate } from "../copy/index.js";
import { LOCAL } from "../copy/local.js";
import { channelCommand } from "../install.js";
import { looksAtLocal, modeAt } from "../mode.js";
import { readingNow } from "../old_sessions.js";
import { terminalSafe } from "../printable.js";
import { resolveProjectKeys } from "../project.js";
/** The newest ones, so that somebody waits for seconds. The rest come with the next question. */
const MERGES_AT_MOST = 5;
/** Returns the merges it hasn't come to. */
export async function tellAboutCommits(ctx, root, repo, commits) {
    if (modeAt(ctx.home) !== "local")
        return [];
    const keys = resolveProjectKeys(root);
    if (keys === null)
        return [];
    // Not told is an answer with less in it, and the question itself says whether the package works.
    const told = await (await import("../repository_facts.js")).tellFacts({ home: ctx.home, env: ctx.env, repo, commonDir: keys.consent, shas: commits, nowMs: ctx.now().getTime(), mergesAtMost: MERGES_AT_MOST });
    return told?.later ?? [];
}
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const rows = (value) => (Array.isArray(value) ? value.filter(isRecord) : []);
const short = (sha) => (typeof sha === "string" ? terminalSafe(sha).slice(0, 7) : "?");
const count = (value) => (typeof value === "number" && value >= 0 ? value : 0);
/** The page's `local` part in sentences. The cloud sends none. A part this build can't read is left out. */
export function localAnswerLines(ctx, page, later = []) {
    const local = isRecord(page) && isRecord(page.local) ? page.local : null;
    if (local === null)
        return { lines: [], said: new Set() };
    const none = (...why) => rows(local.none).filter((one) => why.includes(String(one.why)) && !later.includes(String(one.sha))).map((one) => short(one.sha)).join(", ");
    // The package knows the sessions it was told about. Only this side knows whether somebody is reading, and that there are sessions it hasn't heard of yet.
    const reading = readingNow(ctx.home);
    const readOn = looksAtLocal(ctx.home) ? null : channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill);
    const stopped = reading !== null && !reading.running && reading.done < reading.of;
    const oldest = typeof local.oldest_ms === "number" ? shortDate(local.oldest_ms, ctx.now().getTime()) : null;
    // One row for each commit of a squashed branch.
    const copies = new Map();
    for (const one of rows(local.same_change)) {
        const { of, sources } = copies.get(short(one.sha)) ?? { of: count(one.of), sources: [] };
        copies.set(short(one.sha), { of, sources: [...sources, short(one.source)] });
    }
    const said = [
        [reading?.running === true || stopped ? "" : none("no_session"), LOCAL.noSession],
        [none("older_than_oldest"), (shas) => LOCAL.olderThanOldest(shas, oldest)],
        [none("made_on_github"), LOCAL.madeOnGithub],
        [later.map(short).join(", "), LOCAL.githubLater],
        [none("two_sessions"), LOCAL.twoSessions],
        reading?.running === true
            ? [none("still_reading", "no_session"), (shas) => LOCAL.stillReading(shas, reading.done, reading.of)]
            : [stopped ? none("still_reading", "no_session") : none("still_reading"), (shas) => LOCAL.notAllRead(shas, readOn)],
        [Array.isArray(local.no_edit_found) ? local.no_edit_found.map(short).join(", ") : "", LOCAL.noEditFound],
    ];
    const unread = reading === null && none("no_session", "older_than_oldest") !== "" ? [LOCAL.neverRead(readOn)] : [];
    const lines = [
        ...[...copies].map(([sha, { of, sources }]) => LOCAL.sameChange(sha, sources, of)),
        ...said.flatMap(([shas, words]) => (shas === "" ? [] : [words(shas)])),
        ...unread,
        ...rows(local.prompts_not_shown).filter((one) => count(one.count) > 0).map((one) => LOCAL.promptsNotShown(short(one.sha), count(one.count))),
    ];
    return { lines, said: new Set([...rows(local.none), ...rows(local.same_change)].map(({ sha }) => String(sha))) };
}
//# sourceMappingURL=why_local.js.map