/** What `status` says in local mode: where the sessions are kept and how many there are, and what keeps the package from saving more. */
import { existsSync } from "node:fs";
import { COMMANDS } from "../copy/index.js";
import { LOCAL } from "../copy/local.js";
import { channelCommand } from "../install.js";
import { lookForOldCopies } from "../client_copies.js";
import { greetPackage, historyPath, packageFault } from "../local_package.js";
import { readIn, readingNow } from "../old_sessions.js";
import { deleteDue, personsEnv } from "../mode.js";
import { labelled, renderErrorBlock, tildePath, wrap } from "../term.js";
import { terminalSafe } from "../printable.js";
import { waitingLines } from "./off_local.js";
const INDENT = 4;
const NOTHING_YET = { bytes: 0, sessions: { read: 0, waiting: 0, unreadable: 0 }, notReadYet: 0 };
function size(bytes) {
    if (bytes < 1_000_000)
        return `${Math.ceil(bytes / 1_000)} KB`;
    return bytes < 1_000_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${(bytes / 1_000_000_000).toFixed(1)} GB`;
}
/** The older copies of this client, what they keep from happening, and what to do about each. `again`: the command to run after the copies are gone, when recording doesn't start by itself. */
export function oldCopyBlock(ctx, copies, what, why, again = null) {
    return renderErrorBlock({
        kind: "warn",
        what,
        why: [why, ...copies.map(({ path }) => LOCAL.copyAt(terminalSafe(tildePath(path, ctx.home)))), ...(copies.some(({ found }) => found === "plugin") ? [LOCAL.restartClaude] : [])],
        fixLabel: LOCAL.fixLabel,
        fixes: [...copies.flatMap(({ fix }) => fix ?? []), ...(again === null ? [] : [channelCommand(ctx.env, ctx.selfPath, again)])],
    }, ctx.colour);
}
export async function localView(ctx) {
    const due = deleteDue(ctx.home);
    if (due !== null)
        return { fault: "deleting", rows: [labelled(INDENT, LOCAL.modeLabel, LOCAL.deleteMode)], problem: ["", ...waitingLines(ctx, due)], json: { problem: "deleting", delete_due_ms: due } };
    // The package makes its folder when it starts. After everything was deleted, asking alone shouldn't bring one back.
    const said = existsSync(historyPath(ctx.home)) ? await greetPackage(ctx.home, { size: true }) : (packageFault(ctx.home) ?? NOTHING_YET);
    const old = lookForOldCopies(ctx);
    const token = personsEnv(ctx.env).VIBECOMMIT_TOKEN === undefined ? [] : ["", ...wrap(LOCAL.tokenIgnored, 2)];
    const mode = labelled(INDENT, LOCAL.modeLabel, old.length > 0 ? LOCAL.modeNotYet : LOCAL.modeValue);
    const copies = old.length === 0 ? [] : ["", ...oldCopyBlock(ctx, old, LOCAL.notLocalYetWhat, LOCAL.notLocalYetWhy)];
    if (typeof said === "string") {
        return {
            fault: said,
            rows: [mode],
            problem: ["", ...wrap(LOCAL.fault(said), 2), `  ${LOCAL.fixLabel}:`, ...LOCAL.fixes(said).map((command) => `    ${channelCommand(ctx.env, ctx.selfPath, command)}`), ...copies, ...token],
            json: { problem: said, old_copies: old.map(({ path }) => path) },
        };
    }
    const { read, unreadable } = said.sessions;
    const reading = readingNow(ctx.home);
    const goOn = channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill);
    // `backfill` tries the failed ones again with the rest.
    const left = reading === null || reading.running ? null : reading.done < reading.of ? LOCAL.readingStopped(readIn(reading), reading.of, goOn) : reading.failed > 0 ? LOCAL.readingFailed(reading.failed, goOn) : null;
    const earlier = reading === null ? null : reading.running ? LOCAL.reading(readIn(reading), reading.of) : reading.nowhere > 0 ? LOCAL.readNowhere(reading.nowhere) : null;
    return {
        fault: old.length > 0 ? "old-copy" : null,
        rows: [mode, labelled(INDENT, LOCAL.keptLabel, LOCAL.kept(size(said.bytes ?? 0), read + said.notReadYet)), ...(said.notReadYet === 0 ? [] : [labelled(INDENT, "", LOCAL.keptSearchable(read))]), ...(earlier === null ? [] : [labelled(INDENT, LOCAL.earlierLabel, earlier)])],
        problem: [...copies, ...(left === null ? [] : ["", ...wrap(left, 2)]), ...((reading?.never ?? 0) > 0 ? ["", ...wrap(LOCAL.neverReadable(reading.never), 2)] : []), ...(unreadable > 0 ? ["", ...wrap(LOCAL.unreadable(unreadable), 2)] : []), ...token],
        json: { problem: old.length > 0 ? "old-copy" : null, old_copies: old.map(({ path }) => path), bytes: said.bytes, sessions: said.sessions, reading },
    };
}
//# sourceMappingURL=status_local.js.map