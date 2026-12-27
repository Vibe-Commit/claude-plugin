/**
 * `vibecommit erase <conversation>`: a whole session, its text and its title, and `--cancel` for one that is still waiting.
 *
 * ⛔ WHO RUNS IT DECIDES WHEN IT IS DELETED. A person alone at a terminal who says yes deletes it at once. Anywhere else, which is how agents
 * run commands, and at a terminal that an agent opened or that can't be told from one, the session is hidden at once and deleted a day later,
 * so an erase nobody wanted can be taken back.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { runningAgent } from "../agents/registry.js";
import { COMMANDS, shortDate } from "../copy/index.js";
import { ACCOUNT, ERASE, ERASE_HERE } from "../copy/account.js";
import { HISTORY } from "../copy/history.js";
import { LOCAL } from "../copy/local.js";
import { changeErased, isErased } from "../erased_list.js";
import { EXIT } from "../exit.js";
import { endPairs, isSettled, readDone, movedAs } from "../history_state.js";
import { channelCommand } from "../install.js";
import { looksAtLocal, machineDir, modeAt, readMode } from "../mode.js";
import { eraseIn } from "../oauth/account.js";
import { clearLeftUnpacked } from "../packed_sessions.js";
import { sessionFileStem } from "../paths.js";
import { readStateAt } from "../state.js";
import { HTTP_TIMEOUT_MS } from "../oauth/signin.js";
import { terminalSafe } from "../printable.js";
import { WRAP_COLUMNS, wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { renderVerbHelp } from "../verb_help.js";
import { eraseLocalCopy, keepLocalCopy, localCopyOf } from "./erase_copy.js";
import { failAccount, noAnswer, requestAccount, saysYes } from "./account_request.js";
import { writeLines } from "./context.js";
/** How long the command waits for a delete it started. A long session takes the server some minutes. */
const WAIT_MS = 30_000;
const LOOK_EVERY_MS = 2_000;
/** The local package deletes before it answers, and may have to wait for another process first. */
const HERE_TIMEOUT_MS = 60_000;
/** The words for the mode this computer is in. */
const wordsFor = (ctx) => (modeAt(ctx.home) === "local" ? ERASE_HERE : ERASE);
/** Was this session uploaded from this computer, before it switched or with its history? Only the cloud's own folder knows. Null: it was never used. */
function uploadedBefore(home, sessionId) {
    const moved = movedAs(home, sessionId);
    if (moved !== undefined && isSettled(moved))
        return "yes";
    const sessions = join(machineDir(home), "state", "sessions");
    try {
        const folders = readdirSync(sessions);
        const name = `${sessionFileStem(sessionId)}.json`;
        return folders.some((folder) => Object.values(readStateAt(join(sessions, folder, name)).files).some(({ sentOffset }) => sentOffset > 0)) ? "yes" : "maybe";
    }
    catch {
        return null;
    }
}
/** What an ID can be made of, and so what a printed command can repeat. The server says whether there is such a session. */
const ID = /^[A-Za-z0-9-]{1,64}$/;
export async function erase(ctx, argv, deps) {
    const words = wordsFor(ctx);
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "erase"; // an identifier, not a literal, at the writer: `copy-inline-literals` follows argument positions
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    const [id, ...more] = argv.filter((token) => !token.startsWith("-"));
    if (id === undefined || more.length > 0 || !ID.test(id)) {
        return failAccount(ctx, EXIT.usage, "ERASE_NEEDS_CONVERSATION", words.usageWhat, words.usageWhy, words.usageFix, [COMMANDS.eraseShape]);
    }
    const here = modeAt(ctx.home) === "local";
    if (here)
        deps = { ...deps, timeoutMs: deps.timeoutMs ?? HERE_TIMEOUT_MS };
    if (argv.includes("--cancel"))
        return await cancel(ctx, deps, id);
    const rerun = asTyped(ctx, COMMANDS.erase(id));
    const looked = await ask(ctx, deps, "/erasure/session/preview", { conversation_id: id }, rerun, false);
    if (typeof looked === "number")
        return looked;
    if (looked.status === "done")
        return say(ctx, words.alreadyErased);
    if (looked.status === "deleting")
        return say(ctx, words.started);
    const alsoHere = here || readMode(ctx.home).kind !== "ok" ? null : await localCopyOf(ctx.home, id);
    const asks = canAsk(ctx);
    const atOnce = asks && runningAgent(ctx.env, deps.ancestry) === null;
    const waiting = looked.status === "waiting";
    // Asked again by an agent, it would only get the answer it got: hidden, and due when it was.
    if (waiting && !atOnce) {
        // ⛔ Asked for here on its own. A cancel in the account takes back only what the erase there had started.
        if (here)
            endPairs(ctx.home, id);
        return say(ctx, words.alreadyWaiting(dueText(looked)), cancelLine(ctx, id));
    }
    if (asks) {
        const about = waiting ? words.alreadyWaiting(dueText(looked)) : words.heading;
        const then = waiting ? [] : ["", ...wrap(atOnce ? words.atOnce : words.afterADay, 2)];
        writeLines(ctx.stdout, [...wrap(about, 2), ...details(ctx, looked, alsoHere !== null), ...then, ""]);
        if (!(await saysYes(ctx, waiting ? words.nowQuestion : words.question))) {
            writeLines(ctx.stdout, ["", ...wrap(words.declined, 2)]);
            return EXIT.ok;
        }
        writeLines(ctx.stdout, [""]);
    }
    if (here)
        endPairs(ctx.home, id);
    // A reading that was killed can have left a readable copy of a session.
    if (here)
        clearLeftUnpacked(ctx.home);
    // ⛔ The list first: once the session is deleted, only the list keeps it from being recorded again.
    if (here && (looked.session === null || !changeErased(ctx.home, { add: [looked.session] })))
        return failAccount(ctx, EXIT.failure, "STATE_FOLDER_UNWRITABLE", ERASE_HERE.listWhat, ERASE_HERE.listWhy);
    const asked = await ask(ctx, deps, "/erasure/session", { conversation_id: id, when: atOnce ? "now" : "later" }, rerun, true);
    // Whether it was asked for or not: a greeting of the package can have taken it off meanwhile, when an earlier erase of it was cancelled.
    if (here)
        changeErased(ctx.home, { add: [looked.session] });
    if (typeof asked === "number")
        return asked;
    const copy = here ? uploadedBefore(ctx.home, looked.session) : null;
    const toCloud = channelCommand(ctx.env, ctx.selfPath, LOCAL.toCloudCommand);
    const inAccount = (is) => {
        if (!looksAtLocal(ctx.home))
            return (is === "yes" ? ERASE_HERE.cloudCopy : ERASE_HERE.cloudMaybe)(toCloud);
        const there = movedAs(ctx.home, looked.session)?.conversation;
        return (is === "yes" ? HISTORY.inAccount : HISTORY.maybeInAccount)(channelCommand(ctx.env, ctx.selfPath, there === undefined ? COMMANDS.eraseShape : COMMANDS.erase(there)));
    };
    const eraseHere = async () => {
        if (alsoHere !== null && alsoHere !== "unreadable" && (await eraseLocalCopy(ctx.home, id, alsoHere, atOnce ? "now" : "later")))
            return atOnce ? HISTORY.erasedHere : HISTORY.hiddenHere;
        return HISTORY.notErasedHere(channelCommand(ctx.env, ctx.selfPath, HISTORY.eraseHereCommand(readDone(ctx.home).find(({ conversation }) => conversation === id.toLowerCase())?.local ?? id)));
    };
    const elsewhere = alsoHere !== null ? [await eraseHere()] : copy === null ? [] : [inAccount(copy)];
    // With its copy here it is on this computer's list, whatever the package answered: then nothing more of it goes to the account either.
    const isListed = alsoHere !== null && alsoHere !== "unreadable" && isErased(ctx.home, alsoHere.session);
    const open = (isListed ? ERASE_HERE : words).stillOpen(channelCommand(ctx.env, ctx.selfPath, COMMANDS.off));
    if (atOnce)
        return say(ctx, asked.status === "done" || (!here && (await isDeleted(ctx, deps, id))) ? words.erased : words.finishing, open, ...elsewhere);
    // With nobody to ask, what was erased has not been on screen yet.
    if (!asks)
        writeLines(ctx.stdout, [...details(ctx, { ...looked, turns: asked.turns, alsoIn: asked.alsoIn }, alsoHere !== null), ""]);
    // Somebody else asked for it at once in the meantime.
    if (asked.status === "done")
        return say(ctx, words.alreadyErased);
    if (asked.status === "deleting")
        return say(ctx, words.started, open);
    return say(ctx, words.hidden(dueText(asked)), ...(asks ? [] : [words.whatStays]), open, ...elsewhere, cancelLine(ctx, id));
}
async function cancel(ctx, deps, id) {
    const words = wordsFor(ctx);
    const answer = await requestAccount(ctx, deps, "/erasure/session/cancel", { conversation_id: id });
    if (answer.kind !== "ok")
        return refused(ctx, answer, asTyped(ctx, COMMANDS.eraseCancel(id)), true);
    if (answer.doc.status === "cancelled" && modeAt(ctx.home) === "local")
        endPairs(ctx.home, id);
    // Off the list only now: until the cancel is saved, the session must not be recorded.
    if (answer.doc.status === "cancelled") {
        // The package has saved the cancel, and takes the ID off the list with its next start.
        const isOff = modeAt(ctx.home) !== "local" || typeof answer.doc.session_id !== "string" || changeErased(ctx.home, { remove: [answer.doc.session_id] });
        if (!isOff)
            return failAccount(ctx, EXIT.failure, "STATE_FOLDER_UNWRITABLE", ERASE_HERE.stillListedWhat, ERASE_HERE.stillListedWhy);
        const copy = modeAt(ctx.home) === "cloud" ? await keepLocalCopy(ctx.home, id) : null;
        const notes = copy?.kind === "hidden" ? [HISTORY.stillHiddenHere(channelCommand(ctx.env, ctx.selfPath, HISTORY.cancelHereCommand(copy.id)))] : copy?.kind === "listed" ? [`${ERASE_HERE.stillListedWhat} ${ERASE_HERE.stillListedWhy}`] : [];
        say(ctx, words.cancelled, ...notes);
        return notes.length === 0 ? EXIT.ok : EXIT.failure;
    }
    if (answer.doc.status === "none")
        return say(ctx, words.nothingWaiting);
    // It did not do what was asked, so a script can tell.
    say(ctx, words.started);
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
    const words = wordsFor(ctx);
    if (answer.kind !== "refused")
        return noAnswer(ctx, answer, rerun, changes);
    if (answer.error === "not_found")
        return failAccount(ctx, EXIT.failure, "ERASE_NOT_FOUND", words.notFoundWhat, words.notFoundWhy);
    if (answer.error !== "not_allowed")
        return noAnswer(ctx, answer, rerun, changes);
    const org = answer.doc.org_name;
    return failAccount(ctx, EXIT.failure, "ERASE_NOT_ALLOWED", words.notAllowedWhat(typeof org === "string" ? terminalSafe(org) : null), words.notAllowedWhy);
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
const cancelLine = (ctx, id) => wordsFor(ctx).toCancel(channelCommand(ctx.env, ctx.selfPath, asTyped(ctx, COMMANDS.eraseCancel(id))));
/** From the cloud's mode only `--local` reaches the copy on this computer. */
const asTyped = (ctx, command) => (looksAtLocal(ctx.home) ? command.replace(/^vibecommit erase\b/, "$& --local") : command);
/** Enough of the session to recognize it by, then what else the erase touches and what it doesn't. */
function details(ctx, session, both) {
    const words = wordsFor(ctx);
    const rows = [
        [words.date, session.atMs === null ? null : shortDate(session.atMs, ctx.now().getTime())],
        [words.agent, session.agent === null ? null : ACCOUNT.agent(session.agent)],
        [words.repository, session.repo],
        [words.firstPrompt, session.firstPrompt],
        [words.turns, session.turns === 0 ? null : String(session.turns)],
    ];
    const room = WRAP_COLUMNS - 18;
    const row = ([label, value]) => {
        if (value === null)
            return [];
        const line = terminalSafe(value).replace(/\s+/g, " ").trim();
        return [`    ${label.padEnd(14)}${line.length > room ? `${line.slice(0, room - 1)}…` : line}`];
    };
    const { alsoIn, teamCopy } = session;
    const notes = [...(alsoIn > 0 ? [words.alsoIn(alsoIn)] : []), ...(teamCopy === null ? [] : [words.teamCopy(teamCopy.name === null ? null : terminalSafe(teamCopy.name))]), both ? HISTORY.eraseBoth : words.localCopy];
    return ["", ...rows.flatMap(row), "", ...notes.flatMap((note) => wrap(note, 2))];
}
/** `13 Dec, 20:31 UTC`: in a day's wait the hour matters. UTC, as every other time the CLI prints. */
export const dueText = (session) => (session.dueMs === null ? "—" : atText(session.dueMs));
export const atText = (ms) => `${shortDate(ms, ms)}, ${new Date(ms).toISOString().slice(11, 16)} UTC`;
//# sourceMappingURL=erase.js.map