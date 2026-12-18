/**
 * THE ONE-TIME NOTICE THAT EXISTING GRANTS NOW COVER MORE (D33, plan decision 6).
 *
 * This release uploads every commit made in a granted repository (not only those made while a session recorded), with the session ids in the environment and
 * keyed line hashes. Existing grants widen with it: no prompt and no rerun (the CLI never halts, 12-12). What this does instead is tell the person once, in the
 * last lines of the next `status` or `auth`, what is now sent and how to turn it off.
 *
 *   - **A `connect` that printed the new disclosure** records that the notice is not needed (`markCommitScopeNoticeSeen`); one that printed nothing new (no change, or run by an
 *     agent with nothing added) does not, so it cannot hide the notice.
 *   - **A machine with no consent at all** has nothing that widened: nothing printed, nothing marked.
 *   - **Once.** A marker is written when the notice is printed or made unnecessary. A marker that cannot be written costs one more print.
 *   - **Only on an interactive terminal** (a piped `status` writes nothing), never in a hook, never under `--json`, never after an error: the caller (`cli.ts`) prints it only after a verb succeeded, beside the update nudge.
 *
 * Never throws; every failure is "no lines".
 */
import { mkdirSync, existsSync } from "node:fs";
import { writeFileAtomic } from "./atomic_write.js";
import { hasAnyConsent } from "./consent.js";
import { COMMIT_SCOPE_NOTICE } from "./copy/index.js";
import { channelCommand } from "./install.js";
import { commitScopeNoticePath, stateDir } from "./paths.js";
import { paint, wrap } from "./term.js";
function mark(ctx, printed) {
    try {
        mkdirSync(stateDir(ctx.home), { recursive: true, mode: 0o700 });
        writeFileAtomic(commitScopeNoticePath(ctx.home), `${JSON.stringify({ at: ctx.now().toISOString(), printed })}\n`, 0o600);
    }
    catch {
        // one more print next time
    }
}
/** Set when this process printed the consent disclosure (`connect`, the picker, an unasked run). Held in memory: nothing is written before the person has answered. */
let disclosureShown = false;
/** The disclosure was just printed. A `connect` that goes on to succeed records that the notice is not needed (`commitScopeNotice`). */
export function noteDisclosureShown() {
    disclosureShown = true;
}
/**
 * The lines to print after a successful `status` or `auth`, or `[]`. `connect` never prints it: it printed the disclosure itself, and when this run did, a successful run marks the notice
 * as not needed. A `connect` that printed nothing new (no change, or an agent-run one with nothing added) marks nothing, so it cannot hide the notice.
 */
export function commitScopeNotice(ctx, verb) {
    try {
        if (existsSync(commitScopeNoticePath(ctx.home)))
            return [];
        if (verb === "connect") {
            // Only a person looking at the disclosure has been told: an agent-run or piped `connect` printed it to nobody, so it must not use the notice up.
            if (disclosureShown && ctx.stdout.isTTY === true)
                mark(ctx, false);
            return [];
        }
        // ⛔ `status` WRITES NOTHING (its design assumes it), so the marker is only ever written where the person is looking: an interactive terminal, the same rule as the update
        // nudge. A piped or agent-run `status` or `auth` neither prints the notice nor marks it.
        if (ctx.stdout.isTTY !== true)
            return [];
        // Nothing granted: nothing widened. Not marked either: whatever grants it later is `connect`, which shows the disclosure and marks it.
        if (!hasAnyConsent(ctx.home))
            return [];
        const lines = [
            "",
            ...wrap(COMMIT_SCOPE_NOTICE.heading, 2),
            ...wrap(COMMIT_SCOPE_NOTICE.body, 2),
            ...wrap(COMMIT_SCOPE_NOTICE.off, 2),
            `    ${paint(ctx.colour, "accent", channelCommand(ctx.env, ctx.selfPath, COMMIT_SCOPE_NOTICE.offCommand))}`,
        ];
        mark(ctx, true);
        return lines;
    }
    catch {
        return [];
    }
}
//# sourceMappingURL=commit_scope_notice.js.map