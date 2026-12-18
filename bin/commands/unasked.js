/**
 * How `connect` ends where nobody could be asked: what it did is on screen already, so this is what applies to it, how to undo it, and what
 * is left for the person to decide. An agent reads it and passes it on, so the one question is the last line.
 */
import { noteDisclosureShown } from "../commit_scope_notice.js";
import { COMMANDS } from "../copy/index.js";
import { GITHUB_SIGNIN, UNASKED } from "../copy/sign_in.js";
import { channelCommand } from "../install.js";
import { terminalSafe } from "../printable.js";
import { tildePath, truncatePath, wrap } from "../term.js";
import { EXIT } from "../exit.js";
import { choiceSaved, forgetOffer, machineCapture, offersStillGranted } from "../machine_state.js";
import { nextStep, toolsExit, toolsLeftOut, unaskedToolsLines } from "./agent_tools.js";
import { disclosure } from "./connect.js";
import { writeLines } from "./context.js";
import { noticeLines } from "./notice.js";
export const startUnasked = (given = {}) => ({
    added: [],
    signedInAs: null,
    found: [],
    leftOut: null,
    waiting: null,
    noBackfill: given.noBackfill === true,
});
/** Keep what the sign-in came to, for the last lines and the exit. */
export function noteSignIn(run, got) {
    run.waiting = got.waiting ?? null;
    if (got.kind === "credential")
        run.signedInAs = got.signedInAs ?? null;
}
/** Print the last lines, and answer the exit code: one that is not done yet says so, whatever else the run finished. */
export function endUnasked(ctx, run, picker, code, tools = null) {
    if (run.noBackfill)
        forgetOffer(ctx.home);
    printUnasked(ctx, run, picker, tools, code === EXIT.ok ? (nextStep(ctx, tools) ?? nothingCaptured(ctx, run)) : null);
    return code === EXIT.ok && run.waiting !== null ? EXIT.notConnected : toolsExit(code, tools);
}
/** What to say when this machine records nothing after the run, unless a line above already gives the command that changes it. */
export function nothingCaptured(ctx, run) {
    if (machineCapture(ctx.home).kind !== "none" || (run !== null && (run.found.length > 0 || run.leftOut !== null)))
        return null;
    const connect = channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect);
    const named = `${connect} ${UNASKED.repository}`;
    return choiceSaved(ctx.home) ? UNASKED.nothingCapturedNow(named) : UNASKED.nothingCaptured(connect, named);
}
/** A folder as these lines name it: from `~`, and cut from the left when it is long. */
export const folderName = (path, home) => truncatePath(tildePath(path, home), 46);
/** Enough to choose from without scrolling an agent's context away. `scan` lists them all. */
const FOUND_SHOWN = 10;
/** `picker`: the repositories have names, so the text about what is uploaded is the picker's. */
export function printUnasked(ctx, run, picker, tools = null, next = null) {
    const connect = (what) => channelCommand(ctx.env, ctx.selfPath, `${COMMANDS.connect} ${what}`);
    const lines = [];
    if (run.added.length > 0) {
        const [first, ...more] = run.added;
        const what = more.length > 0 ? UNASKED.name : (first?.off ?? "");
        const off = channelCommand(ctx.env, ctx.selfPath, `${COMMANDS.off} ${what}`.trimEnd());
        noteDisclosureShown();
        lines.push("", ...disclosure(ctx, picker), ...wrap(UNASKED.stop(run.added.map(({ name }) => terminalSafe(name)).join(", "), off), 2));
    }
    else if (run.signedInAs !== null || run.waiting === "first") {
        lines.push("", ...noticeLines(ctx.colour), "");
    }
    if (run.signedInAs !== null) {
        const revoke = COMMANDS.machinesRevoke(run.signedInAs.machineId.slice(0, 8));
        lines.push(...wrap(GITHUB_SIGNIN.endSignIn(channelCommand(ctx.env, ctx.selfPath, revoke)), 2));
    }
    if (tools !== null)
        lines.push(...unaskedToolsLines(ctx, tools));
    if (run.leftOut !== null) {
        const name = terminalSafe(run.leftOut.name);
        lines.push("", ...wrap((run.leftOut.turnedOff ? UNASKED.staysOff : UNASKED.notAdded)(name, connect(run.leftOut.add)), 2));
    }
    if (run.found.length > 0) {
        const scan = channelCommand(ctx.env, ctx.selfPath, COMMANDS.scan);
        lines.push("", ...wrap(UNASKED.found, 2), ...run.found.slice(0, FOUND_SHOWN).map((slug) => `    ${terminalSafe(slug)}`));
        if (run.found.length > FOUND_SHOWN)
            lines.push(...wrap(UNASKED.more(run.found.length - FOUND_SHOWN, scan), 4));
        lines.push(...wrap(UNASKED.add(connect(UNASKED.repository)), 2));
    }
    // ⛔ What is left for the agent to do is the last thing it reads: the next step, then its own command, then the question for the person.
    // That question comes from the record, not from this run: the run that added something may have ended before its sign-in did. `backfill`
    // ends on the next step itself.
    const earlier = offersStillGranted(ctx.home).length > 0;
    const leftOut = tools === null ? null : toolsLeftOut(ctx, tools);
    for (const line of [earlier ? null : next, leftOut])
        if (line !== null)
            lines.push("", ...wrap(line, 2));
    if (earlier)
        lines.push("", ...wrap(UNASKED.askAboutEarlier(channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)), 2));
    writeLines(ctx.stdout, lines);
}
//# sourceMappingURL=unasked.js.map