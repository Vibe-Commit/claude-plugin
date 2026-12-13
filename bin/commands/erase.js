/**
 * `vibecommit erase <conversation>`: a whole session, its text and its title, and `--cancel` for one that is still waiting.
 *
 * ⛔ WHO RUNS IT DECIDES WHEN IT IS DELETED. A person alone at a terminal who says yes deletes it at once. Anywhere else, which is how agents
 * run commands, and at a terminal that an agent opened or that can't be told from one, the session is hidden at once and deleted a day later,
 * so an erase nobody wanted can be taken back.
 */
import { runningAgent } from "../agents/registry.js";
import { COMMANDS, shortDate } from "../copy/index.js";
import { ACCOUNT, ERASE } from "../copy/account.js";
import { EXIT } from "../exit.js";
import { channelCommand } from "../install.js";
import { eraseIn } from "../oauth/account.js";
import { HTTP_TIMEOUT_MS } from "../oauth/signin.js";
import { terminalSafe } from "../printable.js";
import { WRAP_COLUMNS, wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { renderVerbHelp } from "../verb_help.js";
import { failAccount, noAnswer, requestAccount, saysYes } from "./account_request.js";
import { writeLines } from "./context.js";
/** How long the command waits for a delete it started. A long session takes the server some minutes. */
const WAIT_MS = 30_000;
const LOOK_EVERY_MS = 2_000;
/** What an ID can be made of, and so what a printed command can repeat. The server says whether there is such a session. */
const ID = /^[A-Za-z0-9-]{1,64}$/;
export async function erase(ctx, argv, deps) {
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "erase"; // an identifier, not a literal, at the writer: `copy-inline-literals` follows argument positions
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    const [id, ...more] = argv.filter((token) => !token.startsWith("-"));
    if (id === undefined || more.length > 0 || !ID.test(id)) {
        return failAccount(ctx, EXIT.usage, "ERASE_NEEDS_CONVERSATION", ERASE.usageWhat, ERASE.usageWhy, ERASE.usageFix, [COMMANDS.eraseShape]);
    }
    if (argv.includes("--cancel"))
        return await cancel(ctx, deps, id);
    const rerun = COMMANDS.erase(id);
    const looked = await ask(ctx, deps, "/erasure/session/preview", { conversation_id: id }, rerun, false);
    if (typeof looked === "number")
        return looked;
    if (looked.status === "done")
        return say(ctx, ERASE.alreadyErased);
    if (looked.status === "deleting")
        return say(ctx, ERASE.started);
    const asks = canAsk(ctx);
    const atOnce = asks && runningAgent(ctx.env, deps.ancestry) === null;
    const waiting = looked.status === "waiting";
    // Asked again by an agent, it would only get the answer it got: hidden, and due when it was.
    if (waiting && !atOnce)
        return say(ctx, ERASE.alreadyWaiting(dueText(looked)), cancelLine(ctx, id));
    if (asks) {
        const about = waiting ? ERASE.alreadyWaiting(dueText(looked)) : ERASE.heading;
        const then = waiting ? [] : ["", ...wrap(atOnce ? ERASE.atOnce : ERASE.afterADay, 2)];
        writeLines(ctx.stdout, [...wrap(about, 2), ...details(ctx, looked), ...then, ""]);
        if (!(await saysYes(ctx, waiting ? ERASE.nowQuestion : ERASE.question))) {
            writeLines(ctx.stdout, ["", ...wrap(ERASE.declined, 2)]);
            return EXIT.ok;
        }
        writeLines(ctx.stdout, [""]);
    }
    const asked = await ask(ctx, deps, "/erasure/session", { conversation_id: id, when: atOnce ? "now" : "later" }, rerun, true);
    if (typeof asked === "number")
        return asked;
    const open = ERASE.stillOpen(channelCommand(ctx.env, ctx.selfPath, COMMANDS.off));
    if (atOnce)
        return say(ctx, (await isDeleted(ctx, deps, id)) ? ERASE.erased : ERASE.finishing, open);
    // With nobody to ask, what was erased has not been on screen yet.
    if (!asks)
        writeLines(ctx.stdout, [...details(ctx, { ...looked, turns: asked.turns, alsoIn: asked.alsoIn }), ""]);
    // Somebody else asked for it at once in the meantime.
    if (asked.status === "done")
        return say(ctx, ERASE.alreadyErased);
    if (asked.status === "deleting")
        return say(ctx, ERASE.started, open);
    return say(ctx, ERASE.hidden(dueText(asked)), ...(asks ? [] : [ERASE.whatStays]), open, cancelLine(ctx, id));
}
async function cancel(ctx, deps, id) {
    const answer = await requestAccount(ctx, deps, "/erasure/session/cancel", { conversation_id: id });
    if (answer.kind !== "ok")
        return refused(ctx, answer, COMMANDS.eraseCancel(id), true);
    if (answer.doc.status === "cancelled")
        return say(ctx, ERASE.cancelled);
    if (answer.doc.status === "none")
        return say(ctx, ERASE.nothingWaiting);
    // It did not do what was asked, so a script can tell.
    say(ctx, ERASE.started);
    return EXIT.failure;
}
/** The session and its state, or the exit of the failure that was printed. */
async function ask(ctx, deps, route, body, rerun, changes) {
    const answer = await requestAccount(ctx, deps, route, body);
    if (answer.kind !== "ok")
        return refused(ctx, answer, rerun, changes);
    return eraseIn(answer.doc) ?? noAnswer(ctx, { kind: "failed" }, rerun, changes);
}
function refused(ctx, answer, rerun, changes) {
    if (answer.kind !== "refused")
        return noAnswer(ctx, answer, rerun, changes);
    if (answer.error === "not_found")
        return failAccount(ctx, EXIT.failure, "ERASE_NOT_FOUND", ERASE.notFoundWhat, ERASE.notFoundWhy);
    if (answer.error !== "not_allowed")
        return noAnswer(ctx, answer, rerun, changes);
    const org = answer.doc.org_name;
    return failAccount(ctx, EXIT.failure, "ERASE_NOT_ALLOWED", ERASE.notAllowedWhat(typeof org === "string" ? terminalSafe(org) : null), ERASE.notAllowedWhy);
}
/** Wait for the delete this run started, by the clock: one look can take seconds. Not "done" in time means the server is still at it. */
async function isDeleted(ctx, deps, id) {
    const sleep = deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    const endsAt = ctx.now().getTime() + WAIT_MS;
    for (;;) {
        await sleep(LOOK_EVERY_MS);
        const left = endsAt - ctx.now().getTime();
        if (left <= 0)
            return false;
        const timeoutMs = Math.min(left, deps.timeoutMs ?? HTTP_TIMEOUT_MS);
        const answer = await requestAccount(ctx, { ...deps, timeoutMs }, "/erasure/session/preview", { conversation_id: id });
        if (answer.kind === "ok" && eraseIn(answer.doc)?.status === "done")
            return true;
        // The sign-in has ended, so no later look gets an answer.
        if (answer.kind === "not-authorized" && ["expired", "no-session"].includes(answer.authorized.kind))
            return false;
    }
}
function say(ctx, ...sentences) {
    writeLines(ctx.stdout, sentences.flatMap((sentence, i) => [...(i === 0 ? [] : [""]), ...wrap(sentence, 2)]));
    return EXIT.ok;
}
const cancelLine = (ctx, id) => ERASE.toCancel(channelCommand(ctx.env, ctx.selfPath, COMMANDS.eraseCancel(id)));
/** Enough of the session to recognize it by, then what else the erase touches and what it doesn't. */
function details(ctx, session) {
    const rows = [
        [ERASE.date, session.atMs === null ? null : shortDate(session.atMs, ctx.now().getTime())],
        [ERASE.agent, session.agent === null ? null : ACCOUNT.agent(session.agent)],
        [ERASE.repository, session.repo],
        [ERASE.firstPrompt, session.firstPrompt],
        [ERASE.turns, session.turns === 0 ? null : String(session.turns)],
    ];
    const room = WRAP_COLUMNS - 18;
    const row = ([label, value]) => {
        if (value === null)
            return [];
        const line = terminalSafe(value).replace(/\s+/g, " ").trim();
        return [`    ${label.padEnd(14)}${line.length > room ? `${line.slice(0, room - 1)}…` : line}`];
    };
    const { alsoIn, teamCopy } = session;
    const notes = [...(alsoIn > 0 ? [ERASE.alsoIn(alsoIn)] : []), ...(teamCopy === null ? [] : [ERASE.teamCopy(teamCopy.name === null ? null : terminalSafe(teamCopy.name))]), ERASE.localCopy];
    return ["", ...rows.flatMap(row), "", ...notes.flatMap((note) => wrap(note, 2))];
}
/** `13 Dec, 20:31 UTC`: in a day's wait the hour matters. UTC, as every other time the CLI prints. */
export function dueText(session) {
    if (session.dueMs === null)
        return "—";
    const at = new Date(session.dueMs);
    return `${shortDate(session.dueMs, session.dueMs)}, ${at.toISOString().slice(11, 16)} UTC`;
}
//# sourceMappingURL=erase.js.map