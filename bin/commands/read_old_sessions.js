/**
 * READING OLD SESSIONS IN LOCAL MODE: the process of its own that `backfill` and `connect --local` start once somebody said yes (`__read-old-sessions`).
 *
 *   1. The package looks through every old session of the chosen repositories for commit commands. Git says which of the IDs it found are commits here, and what
 *      it knows about them. After that, a question can say that a session is still to be read, and which.
 *   2. Each session goes in the way `backfill` sends one: newest first, those a question asked for before the rest, and each closed with its end.
 *   3. Sessions run from outside a repository come through step 1 last, because only reading them shows whether they touched a chosen one.
 *   4. One that touched none can have worked in a work tree that is gone. When the package links a commit in a chosen repository to it, that is where it belongs.
 *
 * ⛔ Nothing is remembered as looked through for good. After a power cut some of it can be missing, so each run goes through all the files again; the same file
 * twice changes nothing.
 *
 * One runs at a time, at the lowest priority. It prints nothing: `status` shows how far it is (`old_sessions.ts`).
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { constants, setPriority } from "node:os";
import { Writable } from "node:stream";
import { classifyCodexRollout } from "../agents/codex_children.js";
import { lookForOldCopies } from "../client_copies.js";
import { grantsUnreadable, isCaptureAllowed, normalizeSlug } from "../consent.js";
import { BACKFILL, COMMANDS } from "../copy/index.js";
import { LOCAL } from "../copy/local.js";
import { loadCredential } from "../credential.js";
import { EXIT } from "../exit.js";
import { resolveRepoSlug, unlessSilent } from "../git.js";
import { hookClones } from "../hook_clones.js";
import { channelCommand } from "../install.js";
import { endPackage, greetPackage, runInBackground } from "../local_package.js";
import { isStoppedForDelete, modeAt, modeChanged, personsEnv } from "../mode.js";
import { claimReading, clearDeadLock, holdFor, leftBefore, neverRead, readingNow, readList, saveList, saveProgress, takeAskedFor } from "../old_sessions.js";
import { onDisk, withUnpacked } from "../packed_sessions.js";
import { ingestUrl } from "../post.js";
import { terminalSafe } from "../printable.js";
import { resolveProjectKeys } from "../project.js";
import { findCommits, tellFacts } from "../repository_facts.js";
import { findSubagentTranscriptsChecked, loadTargetRecord } from "../session_targets.js";
import { fileState, loadSessionState } from "../state.js";
import { tildePath, wrap } from "../term.js";
import { scaledMs, setTimerScaleFromEnv } from "../timer_scale.js";
import { withoutGitLocalEnv } from "../uploader_wake.js";
import { admitSession, finishCodexChildren, planBackfill, startRun, uploadOne, uploadParent } from "./backfill.js";
import { grantsUnreadableBlock } from "./connect.js";
import { writeLines } from "./context.js";
import { oldCopyBlock } from "./status_local.js";
const SCAN_PATH = "/local/v1/scan-old-sessions";
/** One look, by the contract's count and by what is read in a few seconds. */
const SCAN_FILES = 64;
const SCAN_BYTES = 256 * 1024 * 1024;
const SCAN_MS = 10 * 60_000;
const REQUEST_MS = 120_000;
/** The waits while the package can't save: another process has it, or the disk is full. After the last one the reading stops, and `status` says how to go on. */
const WAITS_MS = [2_000, 5_000, 15_000, 30_000];
const BEAT_MS = 60_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, scaledMs(ms)));
/** Start it, unless it runs already. It outlives this command. */
export function startReading(ctx) {
    if (readingNow(ctx.home)?.running === true)
        return;
    clearDeadLock(ctx.home);
    const child = spawn(process.execPath, [ctx.selfPath, "__read-old-sessions"], { detached: true, stdio: "ignore", windowsHide: true, cwd: ctx.home, env: withoutGitLocalEnv(personsEnv(ctx.env)) });
    child.on("error", () => undefined);
    if (child.pid !== undefined)
        holdFor(ctx.home, child.pid);
    child.unref();
}
/** How many earlier sessions are left to read, how many of them were run outside a repository, and what to say about the ones that can't be. `again`: some were read before, and their commits can be looked for once more. */
export function leftToRead(ctx, scan) {
    const plan = planBackfill(ctx, scan);
    const before = leftBefore(ctx.home);
    return {
        plan,
        count: plan.total,
        outside: (plan.parent ?? []).length,
        // The last reading's numbers stay until the next one, also when nothing of what it left is there any more. And only a reading notes the ones git said nothing about.
        again: (plan.sent ?? []).length + (plan.outside ?? []).length + before.left.length + before.outside + before.silent + (plan.gitSilent ?? 0) > 0,
        notes: [
            ...(plan.cursorSessions > 0 ? [LOCAL.cursorOld] : []),
            ...plan.noReflog.map(({ path, sessions }) => LOCAL.noReflog(sessions, terminalSafe(tildePath(path, ctx.home)))),
            ...((plan.folderGone ?? 0) > 0 ? [LOCAL.folderGone(plan.folderGone)] : []),
            ...((plan.gitSilent ?? 0) > 0 ? [LOCAL.gitSilent(plan.gitSilent)] : []),
        ],
    };
}
/** Say that it runs, and start it when it doesn't. ⛔ What it is about is noted before it starts: one that dies at once would leave no sign that somebody said yes, and a question would be told that nothing is left. */
export function startAndSay(ctx, count, plan) {
    const status = channelCommand(ctx.env, ctx.selfPath, LOCAL.statusCommand);
    const now = readingNow(ctx.home);
    if (now?.running === true)
        return writeLines(ctx.stdout, ["", ...wrap(LOCAL.readingAlready(now.done, now.of, status), 2)]);
    try {
        begin(ctx.home, plan);
    }
    catch {
        // It does this itself.
    }
    startReading(ctx);
    writeLines(ctx.stdout, ["", ...wrap(count > 0 ? LOCAL.readingStarted(count, status) : LOCAL.lookingAgain, 2)]);
}
/** `backfill` in local mode. Nothing leaves the computer, so running it is the yes. */
export async function backfillHere(ctx) {
    if (grantsUnreadable(ctx.home)) {
        writeLines(ctx.stderr, grantsUnreadableBlock(ctx, channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)));
        return EXIT.failure;
    }
    const said = await greetPackage(ctx.home);
    const old = lookForOldCopies(ctx);
    if (typeof said === "string" || old.length > 0) {
        writeLines(ctx.stdout, typeof said === "string" ? [...wrap(LOCAL.fault(said), 2), `  ${LOCAL.fixLabel}:`, ...LOCAL.fixes(said).map((fix) => `    ${channelCommand(ctx.env, ctx.selfPath, fix)}`)] : oldCopyBlock(ctx, old, LOCAL.notLocalYetWhat, LOCAL.notLocalYetWhy, COMMANDS.backfill));
        return EXIT.failure;
    }
    const { count, again, notes, plan } = leftToRead(ctx);
    if (count === 0 && !again)
        writeLines(ctx.stdout, ["", ...wrap(LOCAL.nothingOld, 2)]);
    else
        startAndSay(ctx, count, plan);
    if (notes.length > 0)
        writeLines(ctx.stdout, ["", ...notes.flatMap((note) => wrap(note, 2))]);
    return count === 0 && !again ? EXIT.empty : EXIT.ok;
}
/** What the code of `backfill` needs around it, in a process that shows nothing and asks nobody. */
function silentContext(home, env) {
    const nowhere = () => new Writable({ write: (_chunk, _encoding, done) => done() });
    return {
        env,
        home,
        cwd: home,
        nodeVersion: process.versions.node,
        colour: false,
        stdinIsTty: false,
        stdout: nowhere(),
        stderr: nowhere(),
        ask: () => Promise.reject(new Error("nobody to ask")),
        now: () => new Date(),
        selfPath: process.argv[1] ?? "",
    };
}
function runFor(home, env) {
    const load = loadCredential({ env, home });
    const url = ingestUrl(env);
    return modeAt(home) !== "local" || load.kind !== "ok" || url === null ? null : startRun(silentContext(home, env), { url, credential: load.credential, requestTimeoutMs: REQUEST_MS });
}
const send = (run, one) => ("clone" in one ? uploadOne(run, one) : uploadParent(run, one));
/** Some of the listed sessions, now, for a question that waits for them. True: at least one of them came in. */
export async function readThese(home, env, listed) {
    const run = runFor(home, env);
    if (run === null)
        return false;
    let any = false;
    for (const one of listed)
        any = (await send(run, one)).kind === "uploaded" || any;
    return any;
}
/** A session's own file and its sub-agents', where their bytes are. */
function filesOf({ home, env }, { agent, path, sessionId, size }) {
    if (sessionId === null)
        return [];
    const files = [{ path, file: "main", size }, ...findSubagentTranscriptsChecked(home, env, path).found.map((one) => ({ path: one.path, file: one.fileKey, size: one.size }))];
    return files.map((one) => ({ ...one, path: onDisk(one.path), agent, session_id: sessionId }));
}
/** At most `SCAN_FILES` and `SCAN_BYTES` together; a larger file goes alone. */
export function batchesOf(files) {
    const batches = [];
    let bytes = Infinity;
    for (const file of files) {
        if (bytes + file.size > SCAN_BYTES || batches.at(-1).length === SCAN_FILES) {
            batches.push([]);
            bytes = 0;
        }
        batches.at(-1).push(file);
        bytes += file.size;
    }
    return batches;
}
/** Let the package look through these files. Returns the commit IDs it found, or null when it gave no answer. */
async function lookThrough(url, files) {
    try {
        const response = await fetch(new URL(SCAN_PATH, url), {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json" },
            body: JSON.stringify({ schema: 1, files: files.map(({ size: _size, ...file }) => file) }),
            signal: AbortSignal.timeout(SCAN_MS),
        });
        if (response.status !== 200)
            return null;
        const { files: said } = (await response.json());
        return (said ?? []).flatMap(({ commands }) => (commands ?? []).flatMap(({ ids }) => (Array.isArray(ids) ? ids.filter((id) => typeof id === "string" && /^[0-9a-f]{7,40}$/.test(id)) : [])));
    }
    catch {
        return null;
    }
}
/** Ask until there is an answer, or it has been waited for long enough. */
async function patiently(ask, isNone) {
    let answer = await ask();
    for (const wait of WAITS_MS) {
        if (!isNone(answer))
            break;
        await sleep(wait);
        answer = await ask();
    }
    return answer;
}
/** What became of a session that isn't read. `never`: its file is gone, or the package doesn't take it. `not ours`: it's erased, turned off, or no session at all. */
function unreadAs(result) {
    switch (result.kind) {
        case "failed":
            return result.refused === true ? "never" : NOT_OURS.includes(result.reason) ? "not ours" : "left";
        case "skipped":
            return result.reason === BACKFILL.fileGone ? "never" : result.reason === BACKFILL.parentBusy || result.reason === BACKFILL.couldntBeRead ? "left" : "not ours";
        case "held":
        case "stopped":
        case "rejected":
            return "left";
        default:
            return "not ours";
    }
}
const NOT_OURS = [BACKFILL.unrecognisedFileName, BACKFILL.noRepoIdentity, BACKFILL.repositoryForbidden];
const placeOf = (one) => ("clone" in one ? { slug: one.slug, commonDir: one.commonDir, clone: one.clone } : null);
const neverOf = (one) => ({ id: one.sessionId, lastMs: one.mtimeMs, path: one.path, ...placeOf(one) });
/** The numbers for the questions, from the sessions themselves. */
function unreadOf(left, never) {
    const places = new Map();
    let outside = 0;
    for (const one of left) {
        const place = placeOf(one);
        if (place === null)
            outside += 1;
        else {
            const key = JSON.stringify(place);
            places.set(key, { ...place, count: (places.get(key)?.count ?? 0) + 1 });
        }
    }
    return { left: [...places.values()], outside, never: [...never.values()] };
}
/**
 * Sessions that the last reading left, and whose files are gone since: no plan has them any more. That one kept only how many it left, so of the files that are gone
 * and of which nothing was sent there are never more than that.
 */
function goneSince(home, planned) {
    const [list, before] = [readList(home), leftBefore(home)];
    const isGone = ({ path, sessionId }) => sessionId !== null && !existsSync(onDisk(path));
    const samePlace = (one, place) => "clone" in one && one.slug === place.slug && one.commonDir === place.commonDir && one.clone === place.clone;
    const inRepos = before.left.flatMap(({ count, ...place }) => list.repos
        .filter((one) => samePlace(one, place) && isGone(one) && fileState(loadSessionState(home, { repoKey: one.clone, sessionId: one.sessionId }), "main").sentOffset === 0)
        .slice(0, Math.max(0, count - planned.filter((one) => samePlace(one, place)).length)));
    const outside = list.parents.filter((one) => isGone(one) && loadTargetRecord(home, one.sessionId) === null).slice(0, before.outside);
    return [...inRepos, ...outside].map(neverOf);
}
const newestFirst = (list) => [...list].sort((a, b) => b.mtimeMs - a.mtimeMs);
/** The list of a reading and its first number, on disk. Done by the command that starts it and once more by the reading, which can find other sessions by then. */
function begin(home, plan) {
    const repos = newestFirst(plan.repos.flatMap(({ candidates }) => candidates));
    const parents = newestFirst(plan.parent ?? []);
    const waiting = (plan.outside ?? []).filter(({ sessionId }) => (loadTargetRecord(home, sessionId)?.targets ?? []).length === 0);
    // ⛔ Before the new list and number take the place of the old ones.
    const never = new Map([...neverRead(home), ...goneSince(home, [...repos, ...parents])].map((one) => [one.id, one]));
    const [all, silent] = [plan.total + waiting.length, plan.gitSilent ?? 0];
    saveList(home, { repos, parents });
    saveProgress(home, { done: 0, of: all + silent, failed: 0, nowhere: 0, ...unreadOf([...repos, ...parents, ...waiting], never), silent });
    return { repos, parents, waiting, all, never };
}
/** Thrown where going on makes no sense now: the package gives no answer, the mode was switched, another process does this. */
class Stopped extends Error {
}
class OldSessionReader {
    run;
    beat;
    silent;
    places = new Map();
    ids = new Set();
    /** To be tried again by the next reading, by their files. ⛔ `status` counts these, and names the way on: the package sends people there while something is left. */
    missed = new Map();
    /** From the readings before too, by their IDs. */
    never;
    constructor(run, beat, 
    /** The ones git said nothing about. The plan has only their number. */
    silent, never) {
        this.run = run;
        this.beat = beat;
        this.silent = silent;
        this.never = new Map(never);
    }
    /** Every result comes here, so that a session that is read after all counts nowhere any more. */
    note(one, result) {
        const as = result.kind === "uploaded" || result.kind === "deferred" ? null : unreadAs(result);
        this.missed.delete(one.path);
        if (one.sessionId !== null)
            this.never.delete(one.sessionId);
        if (as === "left")
            this.missed.set(one.path, one);
        else if (as === "never" && one.sessionId !== null)
            this.never.set(one.sessionId, neverOf(one));
    }
    /** ⛔ Every number the reading leaves comes through here, so that none forgets the ones git said nothing about. `of` holds them, and they are never done. */
    save(progress, left) {
        const { done, of, nowhere, ended } = progress;
        const silent = this.silent;
        saveProgress(this.run.ctx.home, { done: ended === true ? done + silent : done, of: of + silent, failed: this.missed.size + (ended === true ? silent : 0), nowhere, ...unreadOf(left, this.never), silent });
    }
    goOn() {
        if (modeChanged(this.run.ctx.home) || isStoppedForDelete(this.run.ctx.home) || !this.beat())
            throw new Stopped();
    }
    addPlace(repo, commonDir, clone) {
        this.places.set(commonDir, { repo, commonDir, clone });
    }
    /** The chosen repositories, also those that no session leads to: one that ran elsewhere can have a commit there. */
    addChosen() {
        const { home } = this.run.ctx;
        for (const path of hookClones(home)) {
            const keys = unlessSilent(() => resolveProjectKeys(path, true));
            if (keys === null || keys === "silent" || this.places.has(keys.consent))
                continue;
            const repo = unlessSilent(() => normalizeSlug(resolveRepoSlug(keys.worktree, true)));
            if (repo !== "silent" && isCaptureAllowed(home, keys, () => repo))
                this.addPlace(repo, keys.consent, keys.worktree);
        }
    }
    /** Each of these that `admits` allows. Codex's go one session at a time, because a packed one can be read only while it is worked on. */
    async lookAt(sessions, admits) {
        const { ctx } = this.run;
        await this.look(sessions.filter((one) => one.agent !== "codex-cli" && admits(one)).flatMap((one) => filesOf(ctx, one)));
        for (const one of sessions) {
            if (one.agent === "codex-cli")
                await withUnpacked(ctx.home, async () => (admits(one) ? this.look(filesOf(ctx, one)) : undefined));
        }
    }
    async look(files) {
        for (const batch of batchesOf(files)) {
            this.goOn();
            const ids = await patiently(() => lookThrough(this.run.url, batch), (answer) => answer === null);
            if (ids === null)
                throw new Stopped();
            for (const id of ids)
                this.ids.add(id);
        }
    }
    /** ⛔ Every commit that fits, each time: the package decides only about the ones a request names. Returns where the sessions it linked have a commit. */
    async tell() {
        const { home, env, now } = this.run.ctx;
        const linked = new Map();
        for (const place of this.places.values()) {
            const { repo, commonDir } = place;
            this.goOn();
            const { fits, ambiguous } = findCommits(commonDir, [...this.ids]);
            if (fits.size + ambiguous.length === 0)
                continue;
            const told = await patiently(() => tellFacts({ home, env, repo, commonDir, shas: [...fits], fits, ambiguous, nowMs: now().getTime() }), (answer) => answer === null);
            if (told === null)
                throw new Stopped();
            for (const { session_id: id } of told.links)
                linked.set(id, (linked.get(id) ?? new Set()).add(place));
        }
        return linked;
    }
    /**
     * `of`: these and the `waiting` ones, which only have to be placed. ⛔ A session from outside the repositories is done once it is placed (`placeByCommits`), not
     * when it is read: until then nobody knows where its commits are, and a reading that stops there has something left.
     */
    async readAll(all, of, waiting) {
        const { home } = this.run.ctx;
        const outside = [];
        const left = new Map(all.map((one) => [one.path, one]));
        const again = new Set();
        let stuck = 0;
        const progress = () => this.save({ done: of - waiting.length - outside.length - left.size, of, nowhere: 0 }, [...left.values(), ...this.missed.values(), ...outside, ...waiting]);
        progress();
        while (left.size > 0) {
            this.goOn();
            const asked = new Set(takeAskedFor(home));
            const wanted = asked.size === 0 ? [] : [...left.values()].filter(({ sessionId }) => sessionId !== null && asked.has(sessionId));
            for (const one of wanted.length > 0 ? wanted : [left.values().next().value]) {
                const result = await patiently(() => send(this.run, one), ({ kind }) => kind === "stopped");
                // One session can be the reason. A second one in a row is not.
                stuck = result.kind === "stopped" || result.kind === "rejected" ? stuck + 1 : 0;
                if (stuck === 2)
                    throw new Stopped();
                left.delete(one.path);
                this.note(one, result);
                const busy = result.kind === "skipped" && result.reason === BACKFILL.parentBusy;
                if (busy && !again.has(one.path)) {
                    // A question or a hook has it. Once more, at the end.
                    again.add(one.path);
                    this.missed.delete(one.path);
                    left.set(one.path, one);
                }
                else if (!("clone" in one) && (result.kind === "uploaded" || (result.kind === "skipped" && (result.reason === BACKFILL.parentTouchedNothing || result.reason === BACKFILL.parentOtherRepository))))
                    outside.push(one);
                progress();
            }
        }
        const byPath = new Map(all.map((one) => [one.path, one]));
        const children = this.run.children.map(({ path }) => byPath.get(path));
        for (const [i, result] of (await finishCodexChildren(this.run)).entries()) {
            const one = children[i];
            if (one !== undefined)
                this.note(one, result);
        }
        progress();
        return outside;
    }
    /** Look for the commits of these sessions, and save each also for the chosen repositories that have one and that it isn't saved for. */
    async placeByCommits(sessions) {
        await this.lookAt(sessions, () => true);
        const linked = await this.tell();
        let nowhere = 0;
        for (const one of sessions) {
            const targets = loadTargetRecord(this.run.ctx.home, one.sessionId)?.targets ?? [];
            const places = [...(linked.get(one.sessionId) ?? [])];
            let missed = false;
            for (const { repo, commonDir, clone } of places) {
                if (targets.some((target) => normalizeSlug(target.slug) === repo || target.commonDir === commonDir))
                    continue;
                this.goOn();
                const { kind } = await patiently(() => uploadOne(this.run, { ...one, slug: repo, commonDir, clone, dir: clone, byCommit: true }), (result) => result.kind === "stopped");
                missed ||= kind !== "uploaded";
            }
            if (missed)
                this.missed.set(one.path, one);
            else if (targets.length + places.length === 0)
                nowhere += 1;
        }
        return nowhere;
    }
}
/** Every old session that this computer's choices allow, from the first look to the last file. */
export async function readOldSessions(home, env) {
    const claim = claimReading(home);
    if (claim === null)
        return;
    const beat = setInterval(() => claim.refresh(), BEAT_MS);
    try {
        const run = runFor(home, env);
        if (run === null)
            return;
        const { ctx } = run;
        const plan = planBackfill(ctx);
        const { repos, parents, waiting, all, never } = begin(home, plan);
        const before = plan.outside ?? [];
        const reader = new OldSessionReader(run, claim.refresh, plan.gitSilent ?? 0, never);
        reader.addChosen();
        await reader.lookAt(newestFirst([...repos, ...(plan.sent ?? [])]), (one) => {
            const admitted = admitSession(run, one).kind === "admitted" && (one.agent !== "codex-cli" || classifyCodexRollout(one.path, run.codexIndex()).kind === "root");
            if (admitted)
                reader.addPlace(one.slug, one.commonDir, one.clone);
            return admitted;
        });
        await reader.tell();
        const outside = await reader.readAll(newestFirst([...repos, ...parents]), all, waiting);
        for (const { sessionId } of outside) {
            for (const { slug, ledgerKey, commonDir } of loadTargetRecord(home, sessionId)?.targets ?? []) {
                if (commonDir !== null && isCaptureAllowed(home, { worktree: ledgerKey, consent: commonDir }, () => slug))
                    reader.addPlace(slug, commonDir, ledgerKey);
            }
        }
        const nowhere = outside.length + before.length === 0 ? 0 : await reader.placeByCommits([...outside, ...before]);
        reader.save({ done: all, of: all, nowhere, ended: true }, reader.missed.values());
    }
    catch (error) {
        if (!(error instanceof Stopped))
            throw error;
    }
    finally {
        clearInterval(beat);
        endPackage(home);
        claim.release();
    }
}
/** The process entry. Never prints: a detached process has nobody to tell, and `status` shows what is left. */
export async function runReadOldSessions(home, env) {
    try {
        setTimerScaleFromEnv(env);
        setPriority(constants.priority.PRIORITY_LOW);
    }
    catch {
        // Then it runs like any other.
    }
    runInBackground();
    await readOldSessions(home, env).catch(() => undefined);
}
//# sourceMappingURL=read_old_sessions.js.map