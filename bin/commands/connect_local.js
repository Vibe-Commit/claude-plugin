/**
 * `connect --local`, `connect --cloud`, and plain `connect` on a computer in local mode.
 *
 * To local: find the package and hear that it works, before anything changes; switch (`to_local.ts`); then choose what is recorded. No step makes a request.
 * Naming the mode is the decision, so nothing asks whether to go on, and whoever leaves the list without a choice is in local mode with nothing recorded.
 *
 * To the cloud: only when no old copy of this client is left, because one doesn't know which sessions were erased. After that it is the cloud's own `connect`.
 */
import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { isShellSafeToken } from "../args.js";
import { findOldCopies, lookForOldCopies } from "../client_copies.js";
import { purgeCloudQueue } from "../commit_outbox.js";
import { grantProject, grantsUnreadable, isCaptureAllowed, isLocalSlug, readAccountState, readGrants, updateGrants, EMPTY_GRANTS } from "../consent.js";
import { COMMANDS, SCAN, URLS } from "../copy/index.js";
import { HISTORY } from "../copy/history.js";
import { LOCAL } from "../copy/local.js";
import { UNASKED } from "../copy/sign_in.js";
import { loadCredential } from "../credential.js";
import { EXIT } from "../exit.js";
import { firingSessions, readFirings } from "../firing.js";
import { excludedFolders, grantedFolders } from "../folder_grants.js";
import { resolveRepoSlug } from "../git.js";
import { mergePending } from "../grants_sync.js";
import { syncForVerb } from "../grants_verb.js";
import { channelCommand, connectCommandFor, resolveOnPath } from "../install.js";
import { endPackage, greetPackage } from "../local_package.js";
import { saveLocalSignIn } from "../local_sign_in.js";
import { choiceSaved, machineCapture, machineSummary, readPerClone } from "../machine_state.js";
import { cloudFile, deleteDue, enterMode, isFileAt, machineDir, modeAt, modeNow, personsEnv, readMode, SIGN_IN_FILES, startNothingThatConnects } from "../mode.js";
import { stayLocal, switchToCloud } from "../mode_switch.js";
import { switchToLocal } from "../to_local.js";
import { readingNow } from "../old_sessions.js";
import { copyToLocal, fireForWaitingCommits, waitingCommits } from "../open_turns.js";
import { ingestUrl } from "../post.js";
import { buildModel, isNoChange, NO_CHANGE } from "../picker.js";
import { terminalSafe } from "../printable.js";
import { SESSION_LIVE_WINDOW_MS } from "../spool.js";
import { renderErrorBlock, tildePath, truncatePath, wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { scaledMs } from "../timer_scale.js";
import { uploadIdentity } from "../upload_account.js";
import { uploaderView } from "../uploader_view.js";
import { applyTools, chooseTools, toolsExit, toolsLeftOut, unaskedToolsLines } from "./agent_tools.js";
import { agentHookBeat, atHome, cancelled, connect, connectRerunOf, grantsUnreadableBlock, HERE, installOneCommitHook, readNames, setupBeatStart, toolsRun } from "./connect.js";
import { applyChange, choose, installCommitHooksForReport, offAgainLines, onSlugs, pickFromNames, pickUnasked, turnedOnBy } from "./connect_picker.js";
import { writeLines } from "./context.js";
import { waitingLines } from "./off_local.js";
import { leftToRead, startAndSay } from "./read_old_sessions.js";
import { pickerNotListedLines, sawNoSession, scanMachine } from "./scan.js";
import { oldCopyBlock } from "./status_local.js";
import { folderName, startUnasked } from "./unasked.js";
import { offerHistory } from "./upload_history.js";
export async function connectInMode(ctx, options, deps) {
    return options.mode === "cloud" ? await toCloud(ctx, options, deps) : await recordHere(ctx, options, deps);
}
const here = (ctx, command) => channelCommand(ctx.env, ctx.selfPath, command);
function refuse(ctx, code, what, why, fixes) {
    writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code, what, why: [...why], fixLabel: LOCAL.fixLabel, fixes: fixes.map((fix) => here(ctx, fix)) }, ctx.colour));
    return EXIT.failure;
}
// ---------------------------------------------------------------------------
// To the cloud
// ---------------------------------------------------------------------------
const WAITS_FOR_QUEUE_MS = 20_000;
/** What local mode still has to save is saved before the switch. Returns what couldn't be: the next look at the records saves it (`why --local`). */
async function saveWhatWaits(ctx) {
    const { home, env } = ctx;
    const until = Date.now() + scaledMs(WAITS_FOR_QUEUE_MS);
    const url = ingestUrl(env);
    if (url !== null && deleteDue(home) === null) {
        const { findTranscript } = await import("./finalize.js");
        fireForWaitingCommits(home, { env, identity: uploadIdentity(home, { url, env }), findTranscript: (id) => findTranscript(home, env, id) });
    }
    for (;;) {
        const { behind, commits } = uploaderView(home, env, ctx.now().getTime());
        const left = { sessions: behind.sessions, commits: commits.waiting };
        const time = until - Date.now();
        if (modeAt(home) !== "local" || deleteDue(home) !== null || left.sessions + left.commits === 0 || time <= 0)
            return left;
        // Another worker may have it: then it is waited for.
        const { runUploadWorker } = await import("./upload_worker.js");
        await runUploadWorker({ home, env, nodeVersion: ctx.nodeVersion, selfPath: ctx.selfPath, totalMs: time }).catch(() => undefined);
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
}
async function toCloud(ctx, options, deps) {
    const { mode: _done, ...rest } = options;
    if (modeAt(ctx.home) !== "cloud") {
        const old = findOldCopies(ctx);
        if (old.length > 0) {
            writeLines(ctx.stderr, oldCopyBlock(ctx, old, LOCAL.notCloudWhat, LOCAL.notCloudWhy, LOCAL.toCloudCommand));
            return EXIT.failure;
        }
        const left = await saveWhatWaits(ctx);
        endPackage(ctx.home);
        // ⛔ Before anything can send it. Local mode's worker deletes it by the same rule, but maybe none ran in all that time.
        purgeCloudQueue(ctx.home, ctx.now().getTime());
        try {
            switchToCloud(ctx.home);
        }
        catch {
            return refuse(ctx, "STATE_FOLDER_UNWRITABLE", LOCAL.unwritableWhat, [LOCAL.unwritableWhy], []);
        }
        enterMode(ctx.home, ctx.env);
        writeLines(ctx.stdout, wrap(LOCAL.nowCloud, 2));
        if (left.sessions + left.commits > 0)
            writeLines(ctx.stdout, ["", ...wrap(HISTORY.notSaved(left.sessions, left.commits), 2)]);
    }
    const code = await connect(ctx, rest, deps);
    if (loadCredential({ env: ctx.env, home: ctx.home }).kind === "ok")
        await offerHistory(ctx, options.uploadHistory ?? null, { fetch: globalThis.fetch });
    else
        writeLines(ctx.stdout, ["", ...wrap(LOCAL.noSignInYet(channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect), here(ctx, LOCAL.connectCommand)), 2)]);
    return code;
}
// ---------------------------------------------------------------------------
// To this computer
// ---------------------------------------------------------------------------
const PACKAGE = "@vibe-commit/local";
const realOf = (path) => {
    try {
        return path === null ? null : realpathSync(path);
    }
    catch {
        return null;
    }
};
/** The package's program in this folder, when the package is there. */
function programIn(folder) {
    try {
        const { name, main } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
        if (name !== PACKAGE || typeof main !== "string")
            return null;
        const program = join(folder, main);
        return statSync(program).isFile() ? program : null;
    }
    catch {
        return null;
    }
}
/** Where npm put the package: beside this client, beside the one a person starts, under the Node that runs this, or where it was last time. npm isn't asked. */
export function findPlace(ctx) {
    const beside = [ctx.selfPath, resolveOnPath(ctx.env, "vibecommit")].flatMap((path) => {
        const index = realOf(path);
        return index === null ? [] : [join(dirname(dirname(dirname(index))), "local")];
    });
    const prefix = dirname(dirname(process.execPath));
    const saved = readMode(ctx.home);
    const last = saved.kind === "ok" && saved.file.program !== undefined ? [dirname(saved.file.program)] : [];
    for (const folder of [...beside, join(prefix, "lib", "node_modules", PACKAGE), join(dirname(process.execPath), "node_modules", PACKAGE), ...last]) {
        const program = programIn(folder);
        if (program !== null)
            return { program, node: process.execPath };
    }
    return null;
}
function cloudLeft(ctx) {
    const signedIn = [...SIGN_IN_FILES, ...SIGN_IN_FILES.map(cloudFile)].some((name) => isFileAt(join(machineDir(ctx.home), name)));
    // A damaged mode file: nobody can say which of the two folders was in use.
    if (modeAt(ctx.home) !== "cloud")
        return { signedIn, sessions: 0, commits: 0, running: 0, recorded: [], byFolder: [] };
    const now = ctx.now().getTime();
    const view = uploaderView(ctx.home, ctx.env, now);
    const capture = machineCapture(ctx.home);
    const live = firingSessions(ctx.home).filter((stem) => {
        const last = readFirings(ctx.home, stem, 0).firings.at(-1)?.firing;
        return last !== undefined && last.event.toLowerCase() !== "sessionend" && now - last.at < SESSION_LIVE_WINDOW_MS;
    });
    return {
        signedIn,
        sessions: view.behind.sessions,
        commits: view.commits.waiting,
        running: live.length,
        recorded: capture.kind === "on" ? [...capture.grants.owners.map((owner) => `${owner}/`), ...capture.repoEntries.flatMap(({ slug }) => slug ?? [])] : [],
        byFolder: capture.kind === "on" ? [...capture.repoEntries.flatMap(({ slug, path }) => (slug === null && path !== null ? [path] : [])), ...capture.folders].map((path) => tildePath(path, ctx.home)) : [],
    };
}
const NAMES_SHOWN = 10;
function switchedLines(ctx, was, deleted) {
    const now = machineCapture(ctx.home);
    const on = new Set(now.kind === "on" ? [...now.grants.owners.map((owner) => `${owner}/`), ...now.repoEntries.map(({ slug }) => slug)] : []);
    const covered = (name) => on.has(name) || on.has(`${name.split("/")[0]}/`);
    const byName = was.recorded.filter((name) => !covered(name));
    const left = [...byName, ...was.byFolder];
    const names = left.length > NAMES_SHOWN ? [...left.slice(0, NAMES_SHOWN), `and ${left.length - NAMES_SHOWN} more`] : left;
    return renderErrorBlock({
        kind: "ok",
        what: LOCAL.switchedWhat,
        why: [
            ...(deleted ? (was.signedIn ? [LOCAL.signInDeleted(URLS.settings)] : []) : [LOCAL.signInLeft]),
            ...(was.sessions + was.commits > 0 ? [LOCAL.queueLeft(was.sessions, was.commits)] : []),
            ...(was.running > 0 ? [LOCAL.running(was.running)] : []),
            ...(left.length > 0 ? [LOCAL.noLonger(names.map((name) => terminalSafe(name)).join(", "))] : []),
        ],
        ...(byName.length > 0 ? { fixLabel: LOCAL.recordThem, fixes: [channelCommand(ctx.env, ctx.selfPath, `${COMMANDS.connect} ${byName.filter(isShellSafeToken).join(" ")}`)] } : {}),
    }, ctx.colour);
}
/** What of the cloud's options means nothing here. */
const needsAccount = (options) => (options.github != null ? "connect --github" : options.device === true ? "connect --device" : options.signIn === true ? "connect --sign-in" : null);
async function recordHere(ctx, options, deps) {
    const account = needsAccount(options);
    if (account !== null) {
        writeLines(ctx.stderr, wrap(LOCAL.noAccount(account, here(ctx, LOCAL.toCloudCommand)), 2));
        return EXIT.usage;
    }
    startNothingThatConnects();
    const names = await readNames(ctx, options.names ?? [], options);
    if (names.kind === "exit")
        return names.code;
    const place = findPlace(ctx);
    if (place === null)
        return refuse(ctx, "LOCAL_PACKAGE_UNUSABLE", LOCAL.notInstalledWhat, [LOCAL.notInstalledWhy], [LOCAL.updateCommand, LOCAL.connectCommand]);
    const said = await greetPackage(ctx.home, { place });
    if (typeof said === "string")
        return refuse(ctx, "LOCAL_PACKAGE_UNUSABLE", LOCAL.notWorkingWhat, [LOCAL.notWorkingWhy(said)], [LOCAL.updateCommand, LOCAL.connectCommand]);
    // Asked for while this command waited for the package.
    const due = deleteDue(ctx.home);
    if (due !== null) {
        writeLines(ctx.stderr, waitingLines(ctx, due));
        return EXIT.failure;
    }
    // `connect --cloud` in another window, while this one waited.
    const stopped = () => {
        writeLines(ctx.stderr, ["", ...wrap(LOCAL.changedMeanwhile, 2)]);
        return EXIT.failure;
    };
    const was = modeAt(ctx.home) === "local" ? null : cloudLeft(ctx);
    if (was === null && modeNow(ctx.home) !== "local")
        return stopped();
    const lists = was === null ? [] : waitingCommits(ctx.home);
    let deleted = true;
    try {
        const done = was === null ? stayLocal(ctx.home, place) : await switchToLocal(ctx.home, place);
        if (done === null)
            return stopped();
        deleted = done;
        enterMode(ctx.home, ctx.env);
        // Two files, and a stop between them leaves one: so both, each time. They are the same words on every computer.
        saveLocalSignIn(ctx.home);
    }
    catch {
        return refuse(ctx, "STATE_FOLDER_UNWRITABLE", LOCAL.unwritableWhat, [LOCAL.unwritableWhy], [LOCAL.connectCommand]);
    }
    const { code, scanned } = await chooseHere(ctx, options, deps, names);
    if (modeNow(ctx.home) !== "local")
        return stopped();
    copyToLocal(ctx.home, lists);
    if (was === null && !deleted)
        writeLines(ctx.stdout, ["", ...wrap(LOCAL.signInLeft, 2)]);
    if (was !== null && (was.signedIn || !deleted || was.sessions + was.commits + was.recorded.length + was.byFolder.length > 0))
        writeLines(ctx.stdout, ["", ...switchedLines(ctx, was, deleted)]);
    if (personsEnv(ctx.env).VIBECOMMIT_TOKEN !== undefined)
        writeLines(ctx.stdout, ["", ...wrap(LOCAL.tokenIgnored, 2)]);
    // After the hooks: `connect` has just pointed what it could at this copy.
    const old = lookForOldCopies(ctx);
    if (old.length === 0) {
        // Also when an agent's tools couldn't be added: what is recorded is chosen, and the old sessions belong to it.
        if (scanned !== null)
            await offerOldSessions(ctx, options, scanned, was !== null);
        return code;
    }
    writeLines(ctx.stdout, ["", ...oldCopyBlock(ctx, old, LOCAL.notLocalYetWhat, LOCAL.notLocalYetWhy)]);
    if (options.readOldSessions === true)
        writeLines(ctx.stdout, wrap(LOCAL.oldLater(here(ctx, LOCAL.readOldOption)), 2));
    return code === EXIT.ok ? EXIT.notConnected : code;
}
/**
 * The sessions from before VibeCommit was here. Asked about where somebody can answer; anywhere else nothing is read without the option, and the output names it.
 * Not in every later `connect`: only when the mode was named, or this run is the first in local mode.
 */
async function offerOldSessions(ctx, options, scanned, first) {
    const asked = options.readOldSessions === true;
    if (!asked && (options.noBackfill === true || (options.mode !== "local" && !first)))
        return;
    const { count, outside, again, notes, plan } = leftToRead(ctx, () => scanned);
    const found = LOCAL.oldFound(count - outside, outside);
    const say = (lines) => writeLines(ctx.stdout, lines.length === 0 ? [] : ["", ...lines.flatMap((line) => wrap(line, 2))]);
    if (count === 0) {
        if (asked && again)
            startAndSay(ctx, 0, plan);
        else if (asked)
            say([LOCAL.nothingOld]);
        return say(notes);
    }
    if (asked || readingNow(ctx.home)?.running === true) {
        startAndSay(ctx, count, plan);
        return say(notes);
    }
    const later = LOCAL.oldLeft(count, here(ctx, LOCAL.readOldOption));
    if (!canAsk(ctx))
        return say([`${found} ${later}`, ...notes]);
    say([found, ...notes]);
    // Ctrl+C here is a no: the mode is on, and what is recorded is chosen.
    const answer = await ctx.ask(`  ${LOCAL.oldQuestion(count)}`).catch(() => "n");
    if (/^\s*(y(es)?)?\s*$/i.test(answer))
        startAndSay(ctx, count, plan);
    else
        say([later]);
}
/** The clone this runs in, when it has no name of its own, isn't recorded and wasn't named. */
function unnamedHere(ctx, options, names) {
    if (names.kind === "clone" || (options.names ?? []).length > 0 || names.keys === null || atHome(ctx))
        return null;
    const slug = resolveRepoSlug(names.keys.worktree);
    return isLocalSlug(slug) && !isCaptureAllowed(ctx.home, names.keys, () => slug) ? names.keys : null;
}
const TAKES_BACK_MS = 5_000;
/**
 * The repositories that are off only by the package's list. `off` puts one on this client's own list and has the package put it on its list, whose answer is kept and
 * asked by every hook. Whoever chooses it again takes it off the first one, so what is only on the second is what the package hasn't been told.
 */
function offInPackageOnly(home, { excluded, pending }) {
    const waiting = pending.filter(({ op, kind }) => op === "exclude" && kind === "repo").map(({ value }) => value);
    return [...new Set([...(readAccountState(home).account?.excluded ?? []), ...waiting])].filter((slug) => !excluded.includes(slug));
}
/** Tell the package which of them are on again. Returns those it hasn't taken back in time: nothing is recorded there. */
async function turnOnInPackage(ctx, waitsMs = TAKES_BACK_MS) {
    const off = () => {
        const read = readGrants(ctx.home);
        return read.kind === "ok" ? offInPackageOnly(ctx.home, read.grants) : [];
    };
    const until = Date.now() + waitsMs;
    for (;;) {
        if (off().length === 0)
            return [];
        updateGrants(ctx.home, (g) => ({ ...g, pending: mergePending(g.pending, offInPackageOnly(ctx.home, g).map((value) => ({ op: "include", kind: "repo", value })), ctx.now()) }));
        await syncForVerb(ctx, false, { fetch: globalThis.fetch });
        const left = off();
        if (left.length === 0 || Date.now() >= until)
            return left;
        // Another process has it.
        await new Promise((resolve) => setTimeout(resolve, 200));
    }
}
/** The choice, the hooks and the tools, in local mode. */
async function chooseHere(ctx, options, deps, names) {
    const rerun = connectRerunOf(ctx, options);
    if (grantsUnreadable(ctx.home)) {
        writeLines(ctx.stderr, grantsUnreadableBlock(ctx, rerun));
        return { code: EXIT.failure, scanned: null };
    }
    // The list is lost, and what was off stays off until somebody chooses it: written now, so that the choice below sees it.
    if (readGrants(ctx.home).kind === "missing" && (readAccountState(ctx.home).account?.excluded ?? []).length > 0)
        updateGrants(ctx.home, (g) => g);
    // Before anything is looked at or shown: one that was chosen again earlier, and that the package never heard of, isn't off.
    await turnOnInPackage(ctx, 0);
    const setUp = choiceSaved(ctx.home);
    const tools = toolsRun(ctx, options, deps);
    const unasked = canAsk(ctx) ? null : startUnasked();
    const unnamed = unnamedHere(ctx, options, names);
    // A computer that is set up gains nothing by itself where nobody can say yes.
    const clone = names.kind === "clone" ? names.keys : canAsk(ctx) || !setUp ? unnamed : null;
    if (unasked !== null && clone === null && unnamed !== null)
        unasked.leftOut = { name: folderName(unnamed.worktree, ctx.home), add: HERE, turnedOff: false };
    const repo = names.kind === "names" ? names.here : null;
    writeLines(ctx.stdout, ["", `  ${SCAN.beat}   ${SCAN.beatDone}`]);
    const scanned = (deps.scan ?? scanMachine)(ctx.home, ctx.env);
    const read = readGrants(ctx.home);
    const model = buildModel({
        repos: scanned.repos,
        grants: read.kind === "ok" ? read.grants : EMPTY_GRANTS,
        perClone: readPerClone(ctx.home),
        notListed: pickerNotListedLines(scanned.notListed, connectCommandFor(ctx.env, ctx.selfPath)),
        sawNothing: sawNoSession(scanned.notListed, ctx.home),
        here: repo,
        accountNotHere: [],
        folders: scanned.folders ?? [],
        grantedFolders: grantedFolders(ctx.home),
        excludedFolders: excludedFolders(ctx.home),
        folderLabel: (path) => truncatePath(tildePath(path, ctx.home), 46),
        tempRoots: ctx.tempRoots ?? [],
    });
    const onlyTools = options.agents != null && (options.names ?? []).length === 0 && setUp;
    let pick = { kind: "none" };
    if (clone !== null)
        grantProject(ctx.home, clone.consent, ctx.now());
    else if (names.kind === "names" && names.named.length > 0)
        pick = pickFromNames(ctx, model, names.named);
    else if (unasked !== null)
        pick = pickUnasked(ctx, model, repo, names.kind === "names" ? names.keys : null, unasked);
    else if (!onlyTools)
        pick = await choose(ctx, options, deps, model, false, { header: false }, true);
    if (pick.kind === "cancel") {
        cancelled(ctx);
        writeLines(ctx.stdout, ["", ...stateLines(ctx)]);
        return { code: EXIT.failure, scanned: null };
    }
    const change = pick.kind === "change" ? pick.change : NO_CHANGE;
    if (!isNoChange(change))
        applyChange(ctx, model, change, false);
    const turnedOn = turnedOnBy(ctx, model, change);
    const stillOff = await turnOnInPackage(ctx);
    if (tools !== null && !(await chooseTools(ctx, tools, (options.names ?? []).length > 0 && setUp ? "no" : "yes")))
        return { code: cancelled(ctx), scanned: null };
    if (machineCapture(ctx.home).kind === "on") {
        const on = onSlugs(ctx, model, change);
        const clones = [...new Set([...scanned.repos.filter(({ slug }) => on(slug.toLowerCase())).flatMap((one) => one.clones.map(({ path }) => path)), ...(repo?.kind === "repo" && on(repo.slug.toLowerCase()) ? [repo.toplevel] : [])])];
        setupBeatStart(ctx, true);
        agentHookBeat(ctx, rerun, clone !== null ? installOneCommitHook(ctx, clone.worktree) : clones.length > 0 ? installCommitHooksForReport(ctx, clones, rerun) : null);
    }
    await applyTools(ctx, tools);
    if (stillOff.length > 0)
        return { code: refuse(ctx, "LOCAL_PACKAGE_UNUSABLE", LOCAL.stillOffWhat(terminalSafe(stillOff.join(", "))), [LOCAL.stillOffWhy], [LOCAL.turnOnCommand(stillOff.filter(isShellSafeToken))]), scanned: null };
    const stillOn = turnedOnBy(ctx, model, change);
    const gone = turnedOn.filter((name) => !stillOn.includes(name));
    if (gone.length > 0)
        writeLines(ctx.stderr, ["", ...offAgainLines(ctx, gone)]);
    writeLines(ctx.stdout, ["", ...stateLines(ctx)]);
    if (unasked !== null)
        writeLines(ctx.stdout, [...unaskedLines(ctx, unasked), ...(tools === null ? [] : unaskedToolsLines(ctx, tools))]);
    const without = tools === null || unasked === null ? null : toolsLeftOut(ctx, tools);
    if (without !== null)
        writeLines(ctx.stdout, ["", ...wrap(without, 2)]);
    return { code: toolsExit(gone.length > 0 ? EXIT.failure : EXIT.ok, tools), scanned };
}
/** What is recorded now, and what to do next. */
function stateLines(ctx) {
    const capture = machineCapture(ctx.home);
    if (capture.kind !== "on")
        return renderErrorBlock({ kind: "ok", what: LOCAL.recordsNothingWhat, why: [LOCAL.recordsNothing(channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect))] }, ctx.colour);
    return [
        ...renderErrorBlock({ kind: "ok", what: LOCAL.recordsWhat(machineSummary(capture)), why: [LOCAL.recordsWhy] }, ctx.colour),
        ...wrap(LOCAL.stop(channelCommand(ctx.env, ctx.selfPath, COMMANDS.off)), 2),
        ...wrap(LOCAL.nextStep(here(ctx, LOCAL.whyCommand)), 2),
    ];
}
const FOUND_SHOWN = 10;
/** Where nobody could be asked: what this run left out, and how to add it. */
function unaskedLines(ctx, run) {
    const add = (what) => channelCommand(ctx.env, ctx.selfPath, `${COMMANDS.connect} ${what}`);
    if (run.leftOut !== null)
        return ["", ...wrap((run.leftOut.turnedOff ? UNASKED.staysOff : UNASKED.notAdded)(terminalSafe(run.leftOut.name), add(run.leftOut.add)), 2)];
    if (run.found.length === 0)
        return [];
    return [
        "",
        ...wrap(UNASKED.found, 2),
        ...run.found.slice(0, FOUND_SHOWN).map((slug) => `    ${terminalSafe(slug)}`),
        ...(run.found.length > FOUND_SHOWN ? wrap(UNASKED.more(run.found.length - FOUND_SHOWN, channelCommand(ctx.env, ctx.selfPath, COMMANDS.scan)), 4) : []),
        ...wrap(UNASKED.add(add(UNASKED.repository)), 2),
    ];
}
//# sourceMappingURL=connect_local.js.map