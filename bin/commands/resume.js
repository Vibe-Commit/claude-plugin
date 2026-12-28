/**
 * `vibecommit resume [conversation] [--in agent]`: go on with a recorded session in another agent.
 *
 * Find the session (the one named, the one picked, or the newest that isn't running), close its last turn when it is on this computer, read it from the
 * record with the MCP tool `resume_session`, write it as a session of the agent it goes on in (`resume/load.ts`), and open that agent.
 *
 *   - THE PAGES are read as `read` reads them (`read.ts`): the same waits, limits, errors and kept place. The kept place is under `~/.vibecommit`, sealed,
 *     and nothing of the conversation is ever written into the project.
 *   - A SESSION THAT GOES ON FROM ANOTHER is loaded with it, up to `MAX_EARLIER` back. Each is its own read, with its own access check.
 *   - WHO RUNS IT: a person at a terminal picks the session and the agent, and the agent opens. An agent, or no terminal, is asked nothing and refused
 *     nothing: it gets the command that opens the session.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { DIALECTS, runningAgent } from "../agents/registry.js";
import { readEntries } from "../agents/session_listing.js";
import { agentsNamed } from "../args.js";
import { writeFileAtomic } from "../atomic_write.js";
import { AGENT_FLAG_NAMES, AGENT_NAMES, HISTORY_TOOLS } from "../copy/history_tools.js";
import { COMMANDS, READ, relativeAge, SIGNIN } from "../copy/index.js";
import { RESUME } from "../copy/resume.js";
import { EXIT } from "../exit.js";
import { onceStrictRepoSlug } from "../git.js";
import { readTools } from "../history_tools.js";
import { channelCommand, resolveOnPath } from "../install.js";
import { modeAt, personsEnv } from "../mode.js";
import { mcpUrl } from "../oauth/discovery.js";
import { readWithSession } from "../oauth/signin.js";
import { terminalSafe } from "../printable.js";
import { resolveProjectKeys } from "../project.js";
import { closeLastTurn, keepsNewest, quietFor } from "../resume/close_picked.js";
import { load, PROGRAMS, resumeFolder } from "../resume/load.js";
import { compose, MAX_LOADED_BYTES, messageBytes, recordedFrom } from "../resume/session_file.js";
import { sealKey } from "../seal_key.js";
import { wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { renderVerbHelp } from "../verb_help.js";
import { writeLines } from "./context.js";
import { STILL_WRITING_MS } from "./finalize.js";
import { arr, callPage, errorCopy, fail, int, nextOf, obj, PARTIAL_MAX_AGE_MS, partialName, sealPartial, stopOnSignal, stoppedCopy, str, takePartial } from "./read.js";
export const RESUME_TOOL = "resume_session";
/** How many conversations back a chain of continued sessions is read. */
export const MAX_EARLIER = 5;
/** How long the close of the last turn may take before the read goes on without it. */
const CLOSE_LIMIT_MS = 60_000;
/** How many answers in a row a question refuses before it gives up. */
const MAX_MISSES = 10;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const AGENT_IDS = DIALECTS.map(({ id }) => id);
function parseArgs(argv) {
    let conversation = null;
    let agent = null;
    for (let i = 0; i < argv.length; i += 1) {
        const a = argv[i];
        if (a === "--in" || a.startsWith("--in=")) {
            const named = agentsNamed(a === "--in" ? (argv[++i] ?? "") : a.slice("--in=".length), AGENT_IDS);
            if (!("ids" in named) || named.ids.length !== 1)
                return "agent";
            agent = named.ids[0];
        }
        else if (!a.startsWith("-")) {
            const id = UUID.exec(a)?.[0];
            if (id === undefined || conversation !== null)
                return "conversation";
            conversation = id.toLowerCase();
        }
    }
    return { conversation, agent };
}
/** The command that opens the session, ready to paste. */
const typed = ({ program, args }) => [program, ...args.map((arg) => (/^[A-Za-z0-9_./:=-]+$/.test(arg) ? arg : `'${arg.replaceAll("'", `'\\''`)}'`))].join(" ");
export async function resumeVerb(ctx, argv, deps) {
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "resume";
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    const args = parseArgs(argv);
    if (typeof args === "string") {
        return fail(ctx, errorCopy("RESUME_INVALID_ARGUMENT", RESUME.usageWhat, args === "agent" ? RESUME.badAgentWhy : RESUME.badConversationWhy, RESUME.usageFix, [RESUME.usage]), EXIT.usage);
    }
    const endpoint = mcpUrl(ctx.env);
    if (endpoint === null) {
        return fail(ctx, errorCopy("SIGNIN_SERVICE_NOT_FOUND", SIGNIN.noServerWhat, SIGNIN.noServerRefusedWhy, SIGNIN.noServerRefusedFix, [SIGNIN.noServerRefusedCommand]), EXIT.failure);
    }
    const installed = AGENT_IDS.filter((id) => resolveOnPath(ctx.env, PROGRAMS[id]) !== null);
    const names = installed.map((id) => AGENT_NAMES[id]).join(", ");
    if (installed.length === 0)
        return fail(ctx, { ...errorCopy("RESUME_NO_AGENT", RESUME.noAgentWhat, RESUME.noAgentWhy, "", []), fixLabel: "" }, EXIT.failure);
    if (args.agent !== null && !installed.includes(args.agent)) {
        return fail(ctx, errorCopy("RESUME_NO_AGENT", RESUME.notInstalledWhat(AGENT_NAMES[args.agent]), RESUME.installed(names), RESUME.usageFix, [RESUME.rerunCommand(args.conversation, AGENT_FLAG_NAMES[installed[0]])]), EXIT.failure);
    }
    const running = runningAgent(ctx.env, deps.ancestry);
    const asks = canAsk(ctx) && running === null;
    const own = DIALECTS.find(({ id }) => id === running)?.sessionIdFromEnv(ctx.env) ?? null;
    const clock = deps.clock ?? (() => performance.now());
    const sleep = deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    const flag = args.agent === null ? null : AGENT_FLAG_NAMES[args.agent];
    const used = { startedAt: clock(), pages: 0, waited: 0 };
    const run = (conversation) => ({
        ctx,
        endpoint,
        tool: RESUME_TOOL,
        isPage: (doc) => (conversation === null ? Array.isArray(doc.sessions) : Array.isArray(doc.turns) && str(obj(doc.conversation).conversation_id) !== null),
        usage: RESUME.usage,
        read: deps.read ?? readWithSession,
        sleep,
        clock,
        rerun: RESUME.rerunCommand(conversation, flag),
        used,
    });
    const stopped = (page, rerun) => page.kind === "exit" ? page.code : fail(ctx, page.kind === "stopped" ? stoppedCopy(page, rerun) : errorCopy("READ_CONVERSATION_CHANGED", READ.changedWhat, READ.changedWhy, READ.rerunFix, [rerun]), EXIT.failure);
    // 1. Which session.
    const keys = resolveProjectKeys(ctx.cwd);
    const here = keys === null ? null : onceStrictRepoSlug(keys.worktree)();
    let picked = args.conversation;
    if (picked === null) {
        const unknown = keys !== null && here === null;
        if (unknown && !asks) {
            // the newest session of every repository could be anything: nobody is there to see that it is the wrong one
            return fail(ctx, errorCopy("RESUME_REPOSITORY_UNKNOWN", RESUME.repositoryUnknownWhat, RESUME.repositoryUnknownWhy, RESUME.nameOneFix, [RESUME.usage]), EXIT.failure);
        }
        const s = run(null);
        const listed = await callPage(s, { ...(here === null ? {} : { repo: here }), ...(own === null ? {} : { caller_session: own }) });
        if (listed.kind !== "page")
            return stopped(listed, s.rerun);
        const sessions = arr(listed.doc.sessions).map(obj);
        if (sessions.length === 0) {
            return fail(ctx, errorCopy("RESUME_NOTHING_RECORDED", RESUME.nothingWhat(here ?? RESUME.everywhere), RESUME.nothingWhy, RESUME.nothingFix, [COMMANDS.status]), EXIT.failure);
        }
        if (unknown)
            writeLines(ctx.stdout, ["", ...wrap(RESUME.repositoryUnknown, 2)]);
        const askedAt = clock();
        const found = asks ? await pick(ctx, sessions, here) : await newestAtRest(ctx, run, sessions, own);
        // the time a person takes to pick is not the command's
        if (asks)
            used.startedAt += clock() - askedAt;
        if (typeof found !== "string") {
            if (found === null)
                return fail(ctx, errorCopy("RESUME_NOTHING_RECORDED", RESUME.allRunningWhat, RESUME.allRunningWhy, RESUME.usageFix, [RESUME.usage]), EXIT.failure);
            return "kind" in found ? stopped(found, s.rerun) : found.code;
        }
        picked = found;
    }
    // 2. Its last turn, then all of it.
    const s = run(picked);
    const got = await readAll(s, picked, deps, { cwd: ctx.cwd });
    if (typeof got === "number")
        return got;
    if ("kind" in got)
        return stopped(got, s.rerun);
    const { recorded, earlier, last, from, repo } = got;
    // 3. Which agent.
    let agent = args.agent;
    if (agent === null && asks && installed.length > 1) {
        const answer = await choose(ctx, RESUME.openIn(installed.map((id, i) => `${i + 1} ${AGENT_NAMES[id]}`).join("  ")), installed.length);
        if (answer === null)
            return cancelled(ctx);
        agent = installed[answer];
    }
    agent ??= installed.find((id) => id === running) ?? installed.find((id) => id !== from) ?? installed[0];
    // 4. Load it, say what came of it, open it.
    const composed = compose(recorded, [...(last === "here" ? [] : [(last === "local" ? RESUME.newestPartNotHere : RESUME.lastTurnNotHere)(picked)]), ...(earlier === null ? [] : [RESUME.earlierNotLoaded(earlier)])]);
    const opening = await load({ home: ctx.home, env: ctx.env, agent, program: resolveOnPath(ctx.env, PROGRAMS[agent]), cwd: ctx.cwd, conversation: picked, from, messages: composed.messages, nowMs: ctx.now().getTime(), startNothing: !asks && modeAt(ctx.home) !== "cloud" });
    const missing = recorded.at(-1)?.turns.filter((t) => t.status !== "served") ?? [];
    const say = (text) => writeLines(ctx.stdout, wrap(text, 2));
    if (opening.loaded) {
        say(RESUME.loaded(composed.turnsLoaded, composed.turnsTotal, composed.turnCut, AGENT_NAMES[agent]));
        if (recorded.length > 1)
            say(RESUME.withEarlier(recorded.length - 1));
    }
    else
        say(RESUME.opensWithMessage(AGENT_NAMES[agent]));
    if (last !== "here")
        say(last === "local" ? RESUME.lastTurnLocal : RESUME.lastTurnMissing);
    if (missing.length > 0)
        say(RESUME.turnsMissing(missing.map((t) => `turn ${t.turn} (${terminalSafe(t.reason ?? t.status)})`).join(", ")));
    if (repo !== null && repo !== here)
        say(RESUME.otherRepository(terminalSafe(repo), here ?? RESUME.thisFolder));
    const tools = readTools(ctx, agent).state;
    // a command is there to be run: on one line, and never wrapped
    if (tools !== "added" && tools !== "plugin" && (!opening.loaded || !composed.whole || earlier !== null)) {
        say(HISTORY_TOOLS.leftOut(AGENT_NAMES[agent], ""));
        const command = channelCommand(ctx.env, ctx.selfPath, `${COMMANDS.connect} --agents ${AGENT_FLAG_NAMES[agent]}`);
        writeLines(ctx.stdout, [RESUME.command(command)]);
    }
    if (!asks) {
        writeLines(ctx.stdout, [RESUME.toOpen(typed(opening))]);
        return EXIT.ok;
    }
    say(RESUME.opening);
    const ended = await (deps.open ?? openHere)(opening, ctx);
    if (ended === 0)
        return EXIT.ok;
    const [what, fix] = ended === null ? [RESUME.didNotStart(AGENT_NAMES[agent]), RESUME.runItFix] : [RESUME.ended(AGENT_NAMES[agent], ended), RESUME.openAgainFix];
    return fail(ctx, errorCopy("RESUME_NO_AGENT", what, "", fix, [typed(opening)]), EXIT.failure);
}
// ---------------------------------------------------------------------------
// Which session, which agent
// ---------------------------------------------------------------------------
const conversationOf = (session) => UUID.exec(str(session.conversation) ?? "")?.[0] ?? "";
/** A person's pick from the list, or how the command ends. */
async function pick(ctx, sessions, here) {
    const now = ctx.now().getTime();
    const rows = sessions.map((one) => {
        const label = terminalSafe(str(one.label) ?? RESUME.noLabel);
        const age = Date.parse(str(one.last_at) ?? "");
        const agent = str(one.agent) ?? "";
        return [AGENT_NAMES[agent] ?? terminalSafe(agent), Number.isNaN(age) ? "" : relativeAge(age, now), RESUME.turns(int(one.turns_total) ?? 0), label];
    });
    const width = (column) => Math.max(...rows.map((row) => row[column].length));
    const lines = rows.map((row, i) => `    ${RESUME.row(String(i + 1).padStart(2), row[0].padEnd(width(0)), row[1].padEnd(width(1)), row[2].padStart(width(2)), row[3])}`);
    writeLines(ctx.stdout, ["", ...wrap(RESUME.heading(here ?? RESUME.everywhere), 2), ...lines.map((line) => (line.length > 80 ? `${line.slice(0, 79)}…` : line)), ""]);
    const answer = await choose(ctx, RESUME.which, sessions.length);
    return answer === null ? { code: cancelled(ctx) } : conversationOf(sessions[answer]);
}
const cancelled = (ctx) => {
    writeLines(ctx.stdout, ["", ...wrap(RESUME.cancelled, 2)]);
    return EXIT.failure;
};
/** A number from 1 to `of`, as an index; null when the person gave up. */
async function choose(ctx, question, of) {
    for (let misses = 0; misses < MAX_MISSES; misses += 1) {
        let answer;
        try {
            answer = (await ctx.ask(`  ${question}`)).trim();
        }
        catch {
            return null;
        }
        if (answer === "")
            return null;
        if (/^\d{1,3}$/.test(answer) && Number(answer) >= 1 && Number(answer) <= of)
            return Number(answer) - 1;
        writeLines(ctx.stdout, wrap(RESUME.notUnderstood(terminalSafe(answer)), 2));
    }
    return null;
}
/** The newest session that isn't running: not the one this command runs in, and not one whose file is still being written. Null: all of them are. */
async function newestAtRest(ctx, run, sessions, own) {
    for (const one of sessions) {
        const conversation = conversationOf(one);
        const page = await callPage(run(conversation), { conversation: `conversation:${conversation}`, turns: "1" });
        if (page.kind !== "page")
            return page;
        const id = str(obj(page.doc.conversation).session_id);
        if (id === null)
            return conversation;
        const quiet = quietFor(ctx, id);
        if (id !== own && (quiet === null || quiet >= STILL_WRITING_MS))
            return conversation;
    }
    return null;
}
/** Every page of the picked conversation, and of those it goes on from. A number: a failure that was printed. */
async function readAll(s, picked, deps, at) {
    const { ctx } = s;
    const first = { conversation: `conversation:${picked}` };
    const key = createHash("sha256").update(`resume\0${picked}`).digest("hex").slice(0, 16);
    const folder = resumeFolder(ctx.home);
    dropOldPlaces(folder, ctx.now().getTime());
    const kept = takePartial(join(folder, partialName(key)), key, first.conversation, ctx.home, ctx.now().getTime());
    let pages = kept === null || kept.turnNext === null ? [] : kept.turnDocs;
    let next = pages.length === 0 ? first : kept.turnNext;
    if (pages.length > 0)
        writeLines(ctx.stderr, [RESUME.resuming(pages.length)]);
    const save = () => {
        const seal = pages.length === 0 || next === null ? null : sealKey(ctx.home, true);
        if (seal === null)
            return;
        try {
            mkdirSync(folder, { recursive: true, mode: 0o700 });
            const place = { v: 2, key, outlineDocs: [], outlineNext: null, turnDocs: pages, requestedTo: 0, turnNext: next };
            writeFileAtomic(join(folder, partialName(key)), sealPartial(place, ctx.now().getTime(), seal), 0o600);
        }
        catch {
            // Not kept: the next run starts over.
        }
    };
    const unhook = (deps.onStop ?? stopOnSignal)(save);
    try {
        let restarts = 0;
        let tried = false;
        let closed = pages.length > 0;
        let gone = false;
        /** Every conversation asked for, so that two that name each other, or a wrong answer, end the chain. */
        const asked = new Set([picked, ...recordedFrom(pages).map((one) => one.conversation)]);
        while (next !== null) {
            const page = await callPage(s, next, pages.length > 0 && nextOf(pages.at(-1)) === null);
            if (page.kind === "gone") {
                // an earlier conversation, and not one this person can read
                gone = true;
                break;
            }
            if (page.kind === "restart") {
                restarts += 1;
                if (restarts > 1)
                    return page;
                pages = [];
                next = first;
                asked.clear();
                asked.add(picked);
                continue;
            }
            if (page.kind !== "page") {
                if (page.kind === "stopped")
                    save();
                return page;
            }
            const about = obj(page.doc.conversation);
            const session = str(about.session_id);
            if (!closed) {
                closed = true;
                // the turn that is open now is on no page yet: close it, then ask again. Whether it is there now, that page says.
                if (about.closed === false && session !== null)
                    tried = await (deps.close ?? closeLastTurn)({ ...ctx, cwd: at.cwd }, session, CLOSE_LIMIT_MS, s.sleep);
                if (tried !== false)
                    continue;
            }
            pages.push(page.doc);
            next = nextOf(page.doc) ?? earlierOf(pages, asked);
        }
        const recorded = recordedFrom(pages).reverse();
        const about = obj(pages.filter((page) => obj(page.conversation).conversation_id === recorded.at(-1).conversation).at(-1).conversation);
        const session = str(about.session_id);
        const isLocal = about.closed === false ? tried === "local" : session !== null && keepsNewest({ ...ctx, cwd: at.cwd }, session);
        return { recorded, earlier: gone ? null : recorded[0].continuedFrom, last: isLocal ? "local" : about.closed === false ? "missing" : "here", from: str(about.agent) ?? "", repo: str(about.repo) };
    }
    finally {
        unhook();
    }
}
/** The first page of the conversation the last one read goes on from, while there is room for it. */
function earlierOf(pages, asked) {
    const recorded = recordedFrom(pages);
    const from = recorded.at(-1)?.continuedFrom ?? null;
    if (from === null || recorded.length > MAX_EARLIER || asked.has(from) || messageBytes(recorded) >= MAX_LOADED_BYTES)
        return null;
    asked.add(from);
    return { conversation: `conversation:${from}` };
}
/** A kept place is text of a conversation: one that nobody came back for is not left lying. */
function dropOldPlaces(folder, nowMs) {
    for (const entry of readEntries(folder) ?? []) {
        const path = join(folder, entry.name);
        try {
            if (entry.isFile() && entry.name.startsWith(".partial-") && nowMs - statSync(path).mtimeMs > PARTIAL_MAX_AGE_MS)
                rmSync(path, { force: true });
        }
        catch {
            // Gone already.
        }
    }
}
/** Start the agent in this terminal and wait for it. */
function openHere({ program, args }, ctx) {
    return new Promise((resolve) => {
        // Ctrl+C is the agent's: this command only waits.
        const ignore = () => { };
        process.on("SIGINT", ignore);
        const end = (how) => {
            process.off("SIGINT", ignore);
            resolve(how);
        };
        const child = spawn(program, [...args], { cwd: ctx.cwd, env: personsEnv(ctx.env), stdio: "inherit" });
        child.on("error", () => end(null));
        child.on("close", (code, signal) => end(code ?? signal));
    });
}
//# sourceMappingURL=resume.js.map