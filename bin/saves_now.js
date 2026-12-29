/**
 * In local mode: is something that a hook has just written down still being saved? The hook returns at once and the worker saves it a moment later, so a question that
 * comes in between is asked once more when that is done (`guard.ts`).
 *
 * ⛔ ONLY WHAT WAS WRITTEN IN THE LAST SECONDS, BY ITS OWN TIME, and only what was there when the question was answered. What has waited longer waits for something else
 * (a repository that was turned off, a worker that can't start), and every question would wait for it in vain.
 */
import { existsSync } from "node:fs";
import { outboxWrittenSince } from "./commit_outbox.js";
import { WAITS } from "./copy/index.js";
import { firingSessions, readCursor, readFirings } from "./firing.js";
import { sessionFiringsPath } from "./paths.js";
import { ingestUrl } from "./post.js";
import { sayWait } from "./terminal.js";
import { otherAccountOf, uploadIdentity } from "./upload_account.js";
/** A save takes a second or two, more on a busy computer. */
const JUST_NOW_MS = 10_000;
/** Somebody waits for the answer. */
const WAITS_MS = 5_000;
const STEP_MS = 100;
const SAY_AFTER_MS = 1_000;
export function savesNow(home, env) {
    const url = ingestUrl(env);
    if (url === null)
        return [];
    const since = Date.now() - JUST_NOW_MS;
    const sessions = firingSessions(home, since).flatMap((stem) => {
        const last = readFirings(home, stem, readCursor(home, stem).offset).firings.at(-1);
        if (last === undefined || otherAccountOf(home, { url, env }, last.firing.id) !== null)
            return [];
        return [() => readCursor(home, stem).offset >= last.end || !existsSync(sessionFiringsPath(home, stem))];
    });
    const identity = uploadIdentity(home, { url, env });
    return [...sessions, ...(identity === null ? [] : outboxWrittenSince(home, identity, since)).map((path) => () => !existsSync(path))];
}
/** `before`: what was being saved when the question was asked. True once some of that, or of what came since, is saved: the question is worth asking again. */
export async function whenSaved(home, env, before) {
    const all = [...before, ...savesNow(home, env)];
    const startedAt = Date.now();
    let told = false;
    for (;;) {
        const left = all.filter((saved) => !saved());
        const waited = Date.now() - startedAt;
        // The clock can be set back while this waits.
        if (left.length === 0 || waited < 0 || waited >= WAITS_MS)
            return left.length < all.length;
        if (!told && waited >= SAY_AFTER_MS) {
            sayWait(WAITS.stillSaving);
            told = true;
        }
        await new Promise((resolve) => setTimeout(resolve, STEP_MS));
    }
}
//# sourceMappingURL=saves_now.js.map