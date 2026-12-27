/**
 * `connect`'s step for the history tools: which agents get them, what was done, and what to ask an agent next. The work on each agent's setup
 * is in `history_tools.ts`.
 *
 * Finding an agent on the machine is not permission to give it the person's history. At a terminal the person picks. Anywhere else only the
 * agent that runs the command gets the tools, and only when it sets the machine up; `--agents` names others, and names them later.
 */
import { DIALECTS, runningAgent } from "../agents/registry.js";
import { COMMANDS, shortDate } from "../copy/index.js";
import { LOCAL } from "../copy/local.js";
import { AGENT_FLAG_NAMES, AGENT_NAMES, HISTORY_TOOLS } from "../copy/history_tools.js";
import { addTools, entryIsDead, readTools, removeTools, startsMcp, staysPut, undoTools, writtenByConnect } from "../history_tools.js";
import { EXIT } from "../exit.js";
import { channelCommand, installThenConnectAgents } from "../install.js";
import { machineCapture } from "../machine_state.js";
import { terminalSafe } from "../printable.js";
import { paint, renderErrorBlock, tildePath, wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { lastSendOnMachine } from "../state.js";
import { writeLines } from "./context.js";
export function startTools(ctx, deps, named, agentFlag, setUp) {
    if (deps === undefined)
        return null;
    const told = DIALECTS.find(({ id }) => agentFlag === `--agent=${id}`)?.id;
    return { named, running: () => told ?? runningAgent(ctx.env, deps.ancestry), setUp, add: [], remove: [], gained: [], missed: false, uploaded: [] };
}
const everyAgent = (ctx) => DIALECTS.map(({ id }) => readTools(ctx, id));
const hasTools = (agent) => agent.state === "added" || agent.state === "plugin";
const namesOf = (agents) => agents.map((id) => AGENT_FLAG_NAMES[id]).join(",");
const connectAgents = (ctx, names) => channelCommand(ctx.env, ctx.selfPath, `${COMMANDS.connect} --agents ${names}`);
/** How many answers in a row the question refuses before it gives up, as the picker's typed prompt does. */
const MAX_MISSES = 10;
/**
 * Settle which agents get the tools. False: the person pressed Ctrl+C.
 *
 * `asks`: this run may ask. A run that named repositories on a machine that is set up is about those, and so is a renewal, unless no agent
 * has the tools yet.
 */
export async function chooseTools(ctx, run, asks) {
    if (run.named !== null) {
        run.add = run.named;
        return true;
    }
    if (!canAsk(ctx)) {
        const running = run.setUp ? null : run.running();
        if (running !== null && running !== "unknown" && readTools(ctx, running).state !== "off")
            run.add = [running];
        return true;
    }
    const agents = everyAgent(ctx).filter((agent) => agent.present);
    if (asks === "no" || (asks === "unless-some-have" && agents.some(hasTools)))
        return true;
    const choices = agents.filter((agent) => agent.state !== "plugin");
    if (choices.length === 0)
        return true;
    // Enter picks every agent only where the question about everything is still to come, with its default of No.
    const enterPicksAll = !run.setUp;
    const word = (agent) => (agent.state === "plugin" ? HISTORY_TOOLS.byPlugin : agent.state === "added" ? HISTORY_TOOLS.has : "");
    writeLines(ctx.stdout, [
        "",
        ...wrap(HISTORY_TOOLS.heading, 2),
        "",
        ...agents.map((agent) => `    ${String(choices.indexOf(agent) + 1 || " ")}  ${AGENT_NAMES[agent.agentId].padEnd(14)}${paint(ctx.colour, "muted", word(agent))}`.trimEnd()),
        "",
        ...wrap(HISTORY_TOOLS.access, 2),
        "",
    ]);
    for (let misses = 0; misses < MAX_MISSES; misses += 1) {
        let answer;
        try {
            answer = await ctx.ask(`  ${HISTORY_TOOLS.answers(enterPicksAll)}`);
        }
        catch {
            return false;
        }
        const picked = parsePick(answer, choices, enterPicksAll);
        if (typeof picked === "string") {
            writeLines(ctx.stdout, wrap(HISTORY_TOOLS.notUnderstood(terminalSafe(picked)), 2));
            continue;
        }
        if (picked === null)
            return true;
        run.add = picked.map((agent) => agent.agentId);
        const has = (agent) => hasTools(agent) || (agent.entry !== null && startsMcp(agent.entry));
        run.remove = choices.filter((agent) => has(agent) && !picked.includes(agent)).map((agent) => agent.agentId);
        return true;
    }
    return false;
}
/** The agents picked, `null` for "as it is", or the token that is none of the choices. */
function parsePick(answer, choices, enterPicksAll) {
    const tokens = answer.toLowerCase().split(/[\s,]+/).filter((token) => token !== "");
    if (tokens.length === 0)
        return enterPicksAll ? choices : null;
    if (tokens.length === 1 && tokens[0] === HISTORY_TOOLS.all)
        return choices;
    if (tokens.length === 1 && tokens[0] === HISTORY_TOOLS.none)
        return [];
    const picked = new Set();
    for (const token of tokens) {
        const agent = /^\d+$/.test(token) ? choices[Number(token) - 1] : undefined;
        if (agent === undefined)
            return token;
        picked.add(agent);
    }
    return choices.filter((agent) => picked.has(agent));
}
/**
 * What a run puts right by itself, picked or not: an entry `connect` wrote that the plugin has made a second one, and one that names a Node
 * or a package that is gone. ⛔ Never one that still works: it may belong to an install that stays, and this one may be a trial.
 */
function toPutRight(ctx) {
    return everyAgent(ctx)
        .filter(({ state, entry }) => writtenByConnect(entry) && (state === "plugin" || (entry !== null && entryIsDead(entry) && staysPut(ctx))))
        .map(({ agentId }) => agentId);
}
export const toolsToDo = (ctx, run) => run !== null && run.add.length + run.remove.length + toPutRight(ctx).length > 0;
/** The exit of a run that did its other work: `--agents` is something to do, like a repository that was named. */
export const toolsExit = (code, run) => (code === EXIT.ok && run?.missed === true ? EXIT.failure : code);
/** Do it and say it. An agent whose setup could not be changed gets the line that changes it, and the rest of the run goes on. */
export async function applyTools(ctx, run) {
    if (run === null)
        return;
    const rows = [];
    const blocks = [];
    const waiting = [];
    const row = (agentId, word) => void rows.push(`    ${AGENT_NAMES[agentId].padEnd(14)}${word}`);
    const putRight = toPutRight(ctx);
    for (const { id } of DIALECTS) {
        const before = readTools(ctx, id);
        const second = before.state === "plugin" && writtenByConnect(before.entry);
        const removing = run.remove.includes(id) || second;
        if (!removing && !run.add.includes(id) && !putRight.includes(id))
            continue;
        const change = removing ? await removeTools(ctx, id) : await addTools(ctx, id, run.add.includes(id));
        const stillOff = change.kind === "added" && readTools(ctx, id).state === "off";
        if ((change.kind === "added" || change.kind === "folders-left") && before.state !== "added" && !stillOff)
            run.gained.push(id);
        if (change.kind === "needs-package")
            waiting.push(id);
        if (run.named?.includes(id) === true && !["added", "already", "plugin", "removed", "by-hand"].includes(change.kind))
            run.missed = true;
        row(id, stillOff ? HISTORY_TOOLS.stillOff : second && change.kind === "removed" ? HISTORY_TOOLS.byPlugin : wordFor(change, removing));
        if (change.kind === "failed")
            blocks.push("", ...failedBlock(ctx, id, change, removing));
        if (change.kind === "by-hand") {
            const what = (removing ? LOCAL.toolsOutByHand : LOCAL.toolsByHand)(AGENT_NAMES[id]);
            blocks.push("", ...renderErrorBlock({ kind: "warn", what, why: [], fixLabel: HISTORY_TOOLS.runThis, fixes: [terminalSafe(change.byHand)] }, ctx.colour));
        }
        if (change.kind === "folders-left") {
            for (const { folder, byHand } of change.left) {
                const what = HISTORY_TOOLS.folderLeftWhat(AGENT_NAMES[id], terminalSafe(tildePath(folder, ctx.home)));
                blocks.push("", ...renderErrorBlock({ kind: "warn", what, why: [], fixLabel: HISTORY_TOOLS.runThis, fixes: [terminalSafe(byHand)] }, ctx.colour));
            }
        }
    }
    if (rows.length === 0)
        return;
    if (waiting.length > 0) {
        const agents = waiting.map((id) => AGENT_NAMES[id]).join(" and ");
        blocks.push("", ...wrap(HISTORY_TOOLS.packageFirst(agents), 2), `    ${paint(ctx.colour, "accent", installThenConnectAgents(namesOf(waiting)))}`);
    }
    writeLines(ctx.stdout, ["", ...wrap(HISTORY_TOOLS.reportHeading, 2), ...rows, ...blocks]);
}
function wordFor(change, removing) {
    switch (change.kind) {
        case "added":
            return HISTORY_TOOLS.added;
        case "already":
            return HISTORY_TOOLS.already;
        case "removed":
            return HISTORY_TOOLS.removed;
        case "plugin":
            return HISTORY_TOOLS.byPlugin;
        case "needs-package":
            return HISTORY_TOOLS.needsPackage;
        case "absent":
            return HISTORY_TOOLS.absent;
        case "by-hand":
            return LOCAL.byHand;
        case "folders-left":
            return HISTORY_TOOLS.foldersLeft;
        case "failed":
            return removing ? HISTORY_TOOLS.notRemoved : HISTORY_TOOLS.failed;
    }
}
function failedBlock(ctx, id, change, removing) {
    const file = change.file === null ? null : tildePath(change.file, ctx.home);
    const label = file === null ? HISTORY_TOOLS.runThis : removing ? HISTORY_TOOLS.removeFromFile(file) : HISTORY_TOOLS.addToFile(file);
    const what = (removing ? HISTORY_TOOLS.notRemovedWhat : HISTORY_TOOLS.failedWhat)(AGENT_NAMES[id]);
    return renderErrorBlock({ kind: "warn", what, why: [], fixLabel: label, fixes: [terminalSafe(change.byHand)] }, ctx.colour);
}
/** Where nobody could be asked: who can read the history now, and how to undo that. */
export function unaskedToolsLines(ctx, run) {
    const lines = [];
    for (const id of run.gained) {
        const undo = undoTools(ctx, id);
        const agent = AGENT_NAMES[id];
        lines.push("", ...wrap(HISTORY_TOOLS.canRead(agent), 2), ...wrap("command" in undo ? HISTORY_TOOLS.undo(agent, undo.command) : HISTORY_TOOLS.undoInFile(agent, tildePath(undo.file, ctx.home)), 2));
    }
    return lines;
}
/** How to add the agent that ran this, when it was left without the tools because nothing was named. Null when there is nothing to add. */
export function toolsLeftOut(ctx, run) {
    if (run.named !== null || run.add.length > 0)
        return null;
    const running = run.running();
    if (running !== null && running !== "unknown") {
        return hasTools(readTools(ctx, running)) ? null : HISTORY_TOOLS.leftOut(AGENT_NAMES[running], connectAgents(ctx, AGENT_FLAG_NAMES[running]));
    }
    return run.setUp || everyAgent(ctx).some(hasTools) ? null : HISTORY_TOOLS.notRecognized(connectAgents(ctx, HISTORY_TOOLS.anyAgent));
}
/**
 * ⛔ Nobody is sent to Cursor with a question about their own work. A search never returns the session that runs it. In Cursor's desktop app
 * nothing says which one that is (`cursor_calls.ts`), so the server leaves out every session the person recorded, and this command can't
 * know whether the person uses the app or the command line.
 */
const recallsOwnWork = (id) => id !== "cursor";
/** The agents that have the tools and can find the person's own work with them. */
const recallers = (ctx) => everyAgent(ctx).filter(hasTools).map(({ agentId }) => agentId).filter(recallsOwnWork);
/** The next step `connect` ends on, or null when no agent has the tools, when nothing about them is new, or when nothing is recorded. */
export function nextStep(ctx, run) {
    if (run === null)
        return null;
    const step = recallStep(ctx, run.uploaded, run.gained, run.running);
    if (step !== null)
        return step;
    if (machineCapture(ctx.home).kind !== "on")
        return null;
    const reader = run.gained.find(recallsOwnWork);
    // Not set up can also be a computer whose choice was deleted, at the switch to local mode for one. What it had uploaded is in the account all the same.
    if (run.setUp || lastSendOnMachine(ctx.home) !== null)
        return reader === undefined ? null : HISTORY_TOOLS.startThenRecall(AGENT_NAMES[reader]);
    if (reader !== undefined)
        return HISTORY_TOOLS.nothingYetStart(AGENT_NAMES[reader]);
    // By its name: this can be read by an agent that can't recall it, Cursor too.
    const readers = recallers(ctx);
    const running = canAsk(ctx) ? null : run.running();
    const named = readers.find((id) => id === running) ?? readers[0];
    return named === undefined ? null : HISTORY_TOOLS.nothingYet(AGENT_NAMES[named]);
}
/**
 * A question about a session that was just uploaded, for an agent that has the tools: one that is not the session's own where there is one,
 * because recalling another agent's work is what the tools are for. `mustStart`: the agents that only load the tools in a new session.
 */
export function recallStep(ctx, uploaded, mustStart, runs) {
    const readers = recallers(ctx);
    const newest = [...uploaded].sort((a, b) => b.atMs - a.atMs);
    if (readers.length === 0 || newest[0] === undefined)
        return null;
    const running = canAsk(ctx) ? null : runs();
    const reader = readers.find((id) => id === running) ?? readers.find((id) => id !== newest[0]?.agent) ?? readers[0];
    const session = newest.find(({ agent }) => agent !== reader) ?? newest[0];
    const question = HISTORY_TOOLS.question(AGENT_NAMES[session.agent], terminalSafe(session.where), shortDate(session.atMs, ctx.now().getTime()));
    return (mustStart === "all" || mustStart.includes(reader) ? HISTORY_TOOLS.startThenAsk : HISTORY_TOOLS.ask)(AGENT_NAMES[reader], question);
}
//# sourceMappingURL=agent_tools.js.map