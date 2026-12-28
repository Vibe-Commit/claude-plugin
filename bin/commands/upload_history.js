/**
 * MOVING LOCAL MODE'S HISTORY TO AN ACCOUNT: what `connect --cloud` offers, and the process of its own that does it (`__upload-history`).
 *
 * Nothing goes without a yes: a person's at a terminal, or `--upload-history=<repository>`. Then each session goes once to each chosen repository it worked in
 * (`history_upload.ts`). ⛔ Before each one it is asked again whether it may: the mode, the account, the repository, the list of erased sessions, a delete that
 * waits. What is done is written down after each session, so a stop anywhere goes on from there, and nothing goes twice.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { constants, setPriority } from "node:os";
import { fetchCaptureRoute } from "../capture_route.js";
import { normalizeSlug } from "../consent.js";
import { HISTORY } from "../copy/history.js";
import { LOCAL } from "../copy/local.js";
import { loadCredential } from "../credential.js";
import { isErased } from "../erased_list.js";
import { takeOffDeleted } from "../locals_first.js";
import { historyView, agreedTo, claimMove, copyName, covers, isSettled, isStillAsked, isUpto, mayWait, moveWaits, noteDone, openPlan, readDone, readNow, readPlan, saveCounted, saveNow, savePlan, stopPlan, troubleSince } from "../history_state.js";
import { queueCommits, withPaths } from "../history_lines.js";
import { agentEnds, asker, cloudName, endOf, historyAccount, isChosen, listSessions, localExport, saveMoved } from "../history_moves.js";
import { uploadCopy, withLabels } from "../history_upload.js";
import { claimSessionWriter } from "../hooks/fire_lock.js";
import { channelCommand } from "../install.js";
import { endPackage, historyPath, runInBackground } from "../local_package.js";
import { deleteDue, modeAt, modeChanged } from "../mode.js";
import { askedAgain } from "../open_turns.js";
import { ingestUrl } from "../post.js";
import { terminalSafe } from "../printable.js";
import { REQUEST_TIMEOUT_MS, SESSION_BEAT_MS, SESSION_LOCK_STALE_MS } from "../replay.js";
import { forgetCommits, SESSION_LIVE_WINDOW_MS } from "../spool.js";
import { labelled, wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { scaledMs, setTimerScaleFromEnv } from "../timer_scale.js";
import { boundIdentity } from "../upload_account.js";
import { wakeUploader, withoutGitLocalEnv } from "../uploader_wake.js";
import { saysYes } from "./account_request.js";
import { waitingLines } from "./off_local.js";
import { writeLines } from "./context.js";
/** The waits while the server or the network is away. After the last one it stops, and the next upload worker starts it again. */
const WAITS_MS = [2_000, 5_000, 15_000, 60_000, 300_000];
const BEAT_MS = 60_000;
const ROUTE_MS = 3_000;
/** How long the commits' queue may take to get shorter. */
const [ROOM_MS, ROOM_WAITS] = [15_000, 40];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, scaledMs(ms)));
async function sessionsHere(home) {
    try {
        return await listSessions(asker(home));
    }
    catch {
        return null;
    }
    finally {
        endPackage(home);
    }
}
// ---------------------------------------------------------------------------
// The offer
// ---------------------------------------------------------------------------
const NAMES_SHOWN = 10;
/** How many requests at the same time. */
const AT_ONCE = 10;
const named = (names) => [...names.slice(0, NAMES_SHOWN), ...(names.length > NAMES_SHOWN ? [HISTORY.more(names.length - NAMES_SHOWN)] : [])].map((name) => terminalSafe(name)).join(", ");
/** After `connect --cloud` with a sign-in: what can be uploaded, the question or the command, and what stays here. `asked`: the repositories an agent named. */
export async function offerHistory(ctx, asked, deps) {
    const { home, env } = ctx;
    const say = (...lines) => writeLines(ctx.stdout, lines.flatMap((line) => ["", ...wrap(line, 2)]));
    // Whoever named a repository hears why nothing happens.
    const due = deleteDue(home);
    if (due !== null) {
        if (asked === null)
            return;
        say(HISTORY.beingDeleted);
        return writeLines(ctx.stdout, ["", ...waitingLines(ctx, due)]);
    }
    if (!existsSync(historyPath(home)))
        return asked === null ? undefined : say(HISTORY.nothingHere);
    const load = loadCredential({ env, home });
    const url = ingestUrl(env);
    if (load.kind !== "ok" || url === null)
        return;
    const command = (text) => channelCommand(env, ctx.selfPath, text);
    const listed = await sessionsHere(home);
    if (listed === null)
        return say(HISTORY.notRead);
    const { sessions, unreadable } = listed;
    // What went already isn't offered again. What couldn't be taken is tried once more when somebody names its repository.
    const account = historyAccount(home, url, env, load.credential);
    if (account === null)
        return say(HISTORY.signInChanges);
    const before = readDone(home).filter((one) => one.account === account && one.kind !== "known");
    const goes = (one, repo) => !isErased(home, one.session_id) && !before.some((done) => done.id === one.session_id && done.repo === repo && isUpto(done, endOf(one)) && (isSettled(done) || (done.kind === "left" && asked === null)));
    const byRepo = new Map();
    for (const one of sessions)
        if (!isErased(home, one.session_id))
            for (const repo of one.repos)
                byRepo.set(repo, (byRepo.get(repo) ?? 0) + (goes(one, repo) ? 1 : 0));
    if (byRepo.size === 0)
        return unreadable > 0 ? say(HISTORY.unreadable(unreadable)) : asked === null ? undefined : say(HISTORY.nothingHere);
    const names = new Map([...byRepo.keys()].map((repo) => [repo, cloudName(repo)]));
    const chosen = [...byRepo].filter(([repo]) => isChosen(home, names.get(repo))).sort((a, b) => b[1] - a[1]);
    const isSame = (a, b) => normalizeSlug(a) === normalizeSlug(b);
    const inScope = asked === null ? chosen : chosen.filter(([repo]) => asked.some((one) => isSame(one, repo) || isSame(one, names.get(repo))));
    const wanted = inScope.filter(([, count]) => count > 0);
    // All of it went before, and nobody asked for more.
    if (asked === null && wanted.length === 0 && before.length > 0)
        return;
    if (asked !== null && wanted.length === 0 && inScope.length > 0)
        say(HISTORY.nothingLeft(named(inScope.map(([repo]) => names.get(repo)))));
    const missing = (asked ?? []).filter((one) => !chosen.some(([repo]) => isSame(one, repo) || isSame(one, names.get(repo))));
    const others = [...byRepo.keys()].filter((repo) => !chosen.some(([one]) => one === repo)).map((repo) => names.get(repo));
    if (missing.length > 0)
        say(HISTORY.unknownRepo(named(missing)));
    /** Null: nobody was asked. */
    let yes = null;
    if (wanted.length > 0) {
        // ⛔ Every one is named before the question: the yes is for all of them.
        const where = [];
        for (let from = 0; from < wanted.length; from += AT_ONCE) {
            where.push(...(await Promise.all(wanted.slice(from, from + AT_ONCE).map(async ([repo]) => {
                const route = await fetchCaptureRoute(url, load.credential, names.get(repo), { fetch: deps.fetch, timeoutMs: ROUTE_MS });
                return route.kind !== "ok" ? null : route.destination === "personal" ? HISTORY.personal : route.orgName;
            }))));
        }
        const copies = sessions.flatMap((one) => wanted.flatMap(([repo]) => (one.repos.includes(repo) && goes(one, repo) ? [{ id: one.session_id, repo, end: endOf(one), agents: agentEnds(one) }] : [])));
        const count = new Set(copies.map(({ id }) => id)).size;
        writeLines(ctx.stdout, ["", ...wrap(HISTORY.heading(count), 2), ...wanted.flatMap(([repo, n], i) => wrap(HISTORY.row(terminalSafe(names.get(repo)), n, where[i] ?? null), 4))]);
        say(HISTORY.whole, HISTORY.resumed, HISTORY.linesOnly);
        if (asked !== null)
            yes = true;
        else if (canAsk(ctx)) {
            if (openPlan(home, account) !== null)
                say(HISTORY.alsoStops);
            writeLines(ctx.stdout, [""]);
            yes = await saysYes(ctx, HISTORY.question);
        }
        const how = command(HISTORY.uploadCommand(wanted.map(([repo]) => names.get(repo)).join(",")));
        const status = command(LOCAL.statusCommand);
        const agreed = yes === null ? openPlan(home, account) : null;
        if (yes === true) {
            savePlan(home, { identity: account, repos: Object.fromEntries(wanted.map(([repo]) => [repo, names.get(repo)])), sessions: copies });
            startMove(ctx);
            say(HISTORY.started(status));
        }
        else if (agreed !== null) {
            startMove(ctx);
            say(HISTORY.goesOn(status));
            if (!copies.every((one) => agreed.sessions.some((other) => copyName(other) === copyName(one) && covers(other, one))))
                say(HISTORY.notInIt(how));
        }
        else
            say(yes === false && stopPlan(home, account) ? HISTORY.noMore(how) : HISTORY.how(how));
    }
    if (others.length > 0)
        say(HISTORY.notChosen(named(others)));
    if (unreadable > 0)
        say(HISTORY.unreadable(unreadable));
    say(HISTORY.stays(command(HISTORY.whyLocal), command(HISTORY.readLocal)));
}
/** Start it, unless it runs already. It outlives this command. */
export function startMove(ctx) {
    if (ctx.selfPath === "" || !existsSync(historyPath(ctx.home)) || !moveWaits(ctx.home))
        return;
    const child = spawn(process.execPath, [ctx.selfPath, "__upload-history"], { detached: true, stdio: "ignore", windowsHide: true, cwd: ctx.home, env: withoutGitLocalEnv(ctx.env) });
    child.on("error", () => undefined);
    child.unref();
}
/** What couldn't go with the sessions that are in the account, whichever yes they were part of, and also when no upload is asked for any more. */
function leftOut({ home, env }) {
    const [load, url] = [loadCredential({ env, home }), ingestUrl(env)];
    const account = readPlan(home)?.identity ?? (load.kind === "ok" && url !== null ? historyAccount(home, url, env, load.credential) : null);
    const last = [...new Map(readDone(home).filter((one) => one.account === account && isSettled(one) && !isErased(home, one.id)).map((one) => [copyName(one), one])).values()];
    const [without, partly] = [last.reduce((sum, one) => sum + (one.without ?? 0), 0), last.filter((one) => one.partly === true).length];
    return [...(without > 0 ? [HISTORY.without(without)] : []), ...(partly > 0 ? [HISTORY.partly(partly)] : [])];
}
/** What `status` says about it. */
export async function historyLines(ctx, view) {
    // Deleted since: there is nothing left to go on with.
    if (!existsSync(historyPath(ctx.home)))
        return [];
    // Does it still give none? An answer takes the note away.
    if (troubleSince(ctx.home) !== null)
        await sessionsHere(ctx.home);
    const trouble = troubleSince(ctx.home) !== null ? ["", ...wrap(HISTORY.trouble, 2), `  ${LOCAL.fixLabel}:`, `    ${LOCAL.updateCommand}`] : [];
    const missing = leftOut(ctx).flatMap((note) => ["", ...wrap(note, 2)]);
    if (view === null)
        return [...missing, ...trouble];
    const done = view.moved + view.there + view.left;
    const plan = readPlan(ctx.home);
    const goOn = channelCommand(ctx.env, ctx.selfPath, HISTORY.uploadCommand(Object.values(plan?.repos ?? {}).join(",")));
    const row = view.running ? HISTORY.running(done, view.of) : view.finished && done >= view.of ? HISTORY.moved(view.moved) : null;
    const notes = [
        ...(row === null ? [HISTORY.stopped(done, view.of, goOn)] : []),
        ...(view.running && view.waits && done < view.of ? [HISTORY.waits] : []),
        ...(view.there > 0 ? [HISTORY.there(view.there)] : []),
        ...(view.left > 0 ? [HISTORY.left(view.left)] : []),
    ];
    return [...(row === null ? [] : [labelled(4, HISTORY.label, row)]), ...notes.flatMap((note) => ["", ...wrap(note, 2)]), ...missing, ...trouble];
}
// ---------------------------------------------------------------------------
// The process
// ---------------------------------------------------------------------------
class Stopped extends Error {
}
/** Everything the plan names, until it is done or can't go on. What somebody adds meanwhile is moved too. */
export async function moveHistory(home, env, now = Date.now, selfPath = "") {
    for (let plan = readPlan(home); plan !== null;) {
        const isAsked = await movePlan(home, env, plan, now, selfPath);
        // ⛔ A no ended it, and a yes can have come since, which started nobody because this one was still running.
        const next = isAsked ? readPlan(home) : openPlan(home, plan.identity);
        if (next === null || next.identity !== plan.identity || (isAsked && next.sessions.every((one) => plan.sessions.some((other) => copyName(other) === copyName(one) && covers(other, one)))))
            return;
        plan = next;
    }
}
/** False: it stopped because this plan isn't asked for any more. */
async function movePlan(home, env, plan, now, selfPath) {
    const url = ingestUrl(env);
    if (url === null || modeAt(home) !== "cloud")
        return true;
    const claim = claimMove(home);
    if (claim === null)
        return true;
    let isAsked = true;
    const beat = setInterval(() => claim.refresh(), BEAT_MS);
    const ask = asker(home);
    /** Repositories the account doesn't take yet: the next process asks again. */
    const notYet = new Set();
    /** Copies the package doesn't give now. */
    let held = 0;
    /** ⛔ Asked before each request: what was true when somebody said yes may not be any more. */
    const may = () => !modeChanged(home) && deleteDue(home) === null && (isAsked = isStillAsked(home, plan)) && claim.refresh();
    const isOurs = (credential) => historyAccount(home, url, env, credential) === plan.identity;
    const planned = new Map(plan.sessions.map((one) => [copyName(one), one]));
    const plannedEnd = ({ session_id: id }, repo) => planned.get(copyName({ id, repo }))?.end;
    const isDone = (session, repo) => readDone(home).some((one) => one.account === plan.identity && one.id === session.session_id && one.repo === repo && one.kind !== "known" && isUpto(one, plannedEnd(session, repo) ?? 0));
    /** ⛔ It went on in local mode since the yes. Another process could do nothing with it either: `status` counts it as left, and names the command that offers it again. */
    const wentOn = (session) => reposOf(session).some((repo) => !isDone(session, repo) && !covers(planned.get(copyName({ id: session.session_id, repo })), { end: endOf(session), agents: agentEnds(session) }));
    /** ⛔ All of Local's copy as it is now, for each repository, and by a yes: only then is one that was deleted before a session like any other again. */
    const takeOffIfDone = (session) => {
        const done = readDone(home).filter((one) => one.account === plan.identity && one.id === session.session_id && isSettled(one) && isUpto(one, endOf(session))).map(({ repo }) => repo);
        if (reposOf(session).length > 0 && reposOf(session).every((repo) => done.includes(repo)))
            takeOffDeleted(home, session.session_id);
    };
    const reposOf = (one) => one.repos.filter((repo) => repo in plan.repos && plannedEnd(one, repo) !== undefined);
    const goOn = () => {
        if (!may())
            throw new Stopped();
    };
    try {
        goOn();
        const listed = await listSessions(ask);
        if (listed === null)
            return true;
        const lastMs = (one) => one.last_ms ?? 0;
        // The last turn is closed with the session. One that ran a moment ago may still be going on, so it waits, and the others go first.
        const quietIn = (one) => Math.max(0, lastMs(one) + SESSION_LIVE_WINDOW_MS - now());
        const sessions = listed.sessions.sort((a, b) => quietIn(a) - quietIn(b) || lastMs(b) - lastMs(a));
        // What was erased since is no part of it any more.
        const count = (finished, waits = false) => {
            const here = new Set(sessions.flatMap((one) => (isErased(home, one.session_id) ? [] : reposOf(one).map((repo) => copyName({ id: one.session_id, repo })))));
            saveCounted(home, plan.sessions.filter((one) => here.has(copyName(one))).length, finished, waits);
        };
        goOn();
        count(false);
        for (const session of sessions) {
            const id = session.session_id;
            // One that a stop left there.
            takeOffIfDone(session);
            if (isErased(home, id) || reposOf(session).every((repo) => isDone(session, repo)))
                continue;
            if (wentOn(session))
                continue;
            const waits = quietIn(session) > 0;
            if (waits) {
                count(false, true);
                await sleep(quietIn(session));
            }
            goOn();
            // ⛔ After a yes for more, what stands there is that answer's.
            if (waits && historyView(home)?.waits === true)
                count(false);
            if (isErased(home, id))
                continue;
            const found = await localExport(home, id).catch(() => ({ kind: "busy" }));
            // Erased meanwhile.
            if (found.kind === "none")
                continue;
            if (found.kind !== "ok") {
                await hold(session, reposOf(session).filter((repo) => !isDone(session, repo)), found.kind === "busy");
                continue;
            }
            // Asked again: it can have gone on while this waited, or what still had to be saved was.
            if (wentOn(found.exported.session))
                continue;
            for (const repo of reposOf(session))
                if (!notYet.has(repo))
                    await moveCopy({ id, repo, slug: plan.repos[repo] }, found.exported);
            takeOffIfDone(found.exported.session);
        }
        for (const [repo, slug] of Object.entries(plan.repos))
            if (!notYet.has(repo) && isChosen(home, slug)) {
                goOn();
                await tellCommits(slug);
            }
        goOn();
        count(notYet.size === 0 && held === 0);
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
    return isAsked;
    /** The package doesn't give this session. The others don't wait for it, unless it gives nothing at all, and it doesn't wait for good. */
    async function hold(session, repos, isBusy) {
        if (isBusy && (await listSessions(ask)) === null)
            throw new Stopped();
        const id = session.session_id;
        if (isBusy && mayWait(home, id))
            held += 1;
        else
            for (const repo of repos)
                noteDone(home, { account: plan.identity, id, repo, kind: "left", upto: endOf(session) });
    }
    /** The upload worker sends them. */
    async function tellCommits(slug) {
        const load = loadCredential({ env, home });
        const identity = load.kind === "ok" ? boundIdentity(home, { url: url, env }, load.credential) : null;
        if (load.kind !== "ok" || identity === null || !isOurs(load.credential))
            throw new Stopped();
        let waits = 0;
        await queueCommits({
            home, env, credential: load.credential, identity, slug, nowMs: now(),
            makeRoom: async () => {
                goOn();
                wakeUploader(selfPath, home, env, true);
                await sleep(ROOM_MS);
                return (waits += 1) < ROOM_WAITS;
            },
        });
        wakeUploader(selfPath, home, env, true);
    }
    async function moveCopy({ id, repo, slug }, exported) {
        const left = () => noteDone(home, { account: plan.identity, id, repo, kind: "left", upto: endOf(exported.session) });
        // Counted anew whenever the account got further: a long session on a poor connection is no session that can't be uploaded.
        let furthest = 0;
        for (let tries = 0;; tries += 1) {
            goOn();
            if (isDone(exported.session, repo))
                return;
            const load = loadCredential({ env, home });
            if (load.kind !== "ok" || !isOurs(load.credential))
                throw new Stopped();
            if (!isChosen(home, slug))
                return left();
            const lock = await claimSessionWriter(home, id, { staleAfterMs: SESSION_LOCK_STALE_MS, deadlineAtMs: Date.now() + scaledMs(10_000), wait: sleep });
            // A request can take longer than the lock lasts by itself.
            const beatLock = setInterval(() => lock?.refresh(), scaledMs(SESSION_BEAT_MS));
            const release = () => {
                clearInterval(beatLock);
                lock?.release();
            };
            // It went on meanwhile, and that upload took this part along (`history_first.ts`).
            if (isDone(exported.session, repo))
                return release();
            const sent = lock === null ? { kind: "later" } : await uploadCopy({
                url: url,
                credential: load.credential,
                ask,
                exported: withPaths(home, slug, repo, withLabels(exported, repo)),
                repo,
                slug,
                waits: askedAgain(home, id, slug),
                under: readNow(home, id, repo),
                before: () => may() && isOurs(load.credential) && isChosen(home, slug) && !isErased(home, id) && lock.refresh(),
                held: () => lock.refresh(),
                note: (under) => saveNow(home, { id, repo, ...under }),
                named: (conversation) => saveMoved(home, { upto: endOf(exported.session), account: plan.identity, id, repo, result: { kind: "known", conversation }, local: exported.session.conversation_id }),
                timeoutMs: REQUEST_TIMEOUT_MS,
            });
            // Somebody else has the session: nothing is written down for it, and the next try asks the account how far it is.
            const result = lock?.refresh() === false ? { kind: "later" } : sent;
            // ⛔ Before anybody else has the session: an upload worker drops what it sent by the number of lines, and these mustn't go from under it.
            if (result.kind === "moved")
                forgetCommits(home, id, result.shas);
            if (result.kind === "moved" || result.kind === "there")
                saveMoved(home, { upto: endOf(exported.session), account: plan.identity, id, repo, result, local: exported.session.conversation_id, agreedMs: agreedTo(home, { id, repo }) });
            release();
            switch (result.kind) {
                case "moved":
                case "there":
                    return;
                case "refused":
                case "unreadable":
                    return isErased(home, id) ? undefined : left();
                case "signed-out":
                    throw new Stopped();
                case "stopped":
                    if (isErased(home, id))
                        return;
                    if (!isChosen(home, slug))
                        return left();
                    throw new Stopped();
                case "later":
                    // The account doesn't take this repository. That doesn't change while this process waits.
                    if (result.status === 403)
                        return void notYet.add(repo);
                    if ((result.reached ?? 0) > furthest) {
                        furthest = result.reached;
                        tries = 0;
                    }
                    if (tries === WAITS_MS.length) {
                        // One session that the server refuses doesn't hold up the others.
                        if (result.status === 400)
                            return left();
                        if (result.local === true)
                            return await hold(exported.session, [repo], true);
                        throw new Stopped();
                    }
                    await sleep(Math.max(WAITS_MS[tries], result.retryAfterMs ?? 0));
            }
        }
    }
}
/** The process entry. Never prints: a detached process has nobody to tell, and `status` shows what is left. */
export async function runUploadHistory(home, env, selfPath) {
    try {
        setTimerScaleFromEnv(env);
        setPriority(constants.priority.PRIORITY_LOW);
    }
    catch {
        // Then it runs like any other.
    }
    runInBackground();
    await moveHistory(home, env, Date.now, selfPath).catch(() => undefined);
}
//# sourceMappingURL=upload_history.js.map