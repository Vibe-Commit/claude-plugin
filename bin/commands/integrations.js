/**
 * `vibecommit integrations`: connect GitHub Copilot or CodeRabbit so it can read the VibeCommit record while it reviews a pull request.
 *
 *   integrations                                                 the connections and when each last read
 *   integrations connect copilot --repo owner/name
 *   integrations connect coderabbit --repo owner/name [--repo owner/other] [--renew]
 *   integrations check copilot --repo owner/name
 *   integrations disconnect copilot --repo owner/name
 *   integrations disconnect coderabbit [--repo owner/name] [--scope-removed]
 *
 * ⛔ AN AGENT CAN RUN IT END TO END. No terminal is needed and nothing stops to ask. At a terminal it shows what the bot can read and who
 *   receives it and asks, with no as the default (D232). Without one it prints the same notice and goes on.
 * ⛔ THE TOKEN IS NEVER PRINTED. The server returns it once; it goes to `gh` on standard input (Copilot) or into one request to CodeRabbit, and
 *   nowhere else. The CodeRabbit API key is read from `CODERABBIT_API_KEY`, used for those requests, and never stored or printed.
 * ⛔ SIGN-IN: the saved read sign-in, exactly as `machines` and `erase` use it (`oauth/account.ts`). With none, the command prints the sign-in
 *   command and exits 3, as `read` does. It never prompts and never starts a sign-in of its own.
 * ⛔ A LATER STEP THAT FAILS UNDOES THE NEW CONNECTION. A new token is ended and a written secret is deleted; a renewed token that couldn't be
 *   put in place says so and prints the rerun with `--renew`, because a plain `connect` would find the old secret and hand out nothing.
 *
 * The setup text (the skill, the Copilot block, CodeRabbit's guidance, the steps left for a person) comes from the server and is printed as it
 * arrives. Nothing here says either bot works: nothing has been tried against a live one.
 */
import { relativeAge, shortDate } from "../copy/index.js";
import { INTEGRATIONS as T } from "../copy/integrations.js";
import { URLS } from "../copy/strings.js";
import { EXIT } from "../exit.js";
import { channelCommand, readSignInCommandFor } from "../install.js";
import { terminalSafe } from "../printable.js";
import { paint, wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { renderVerbHelp } from "../verb_help.js";
import { shownToken } from "../args.js";
import { accountOf, codeRabbit, codeRabbitBase, pickConnection } from "../integrations/coderabbit.js";
import { adminAccount, changeSkill, copilotMcpConfiguration, deleteSecret, ghRunner, ghSupport, openSkillPullRequest, secretPresent, SKILL_BRANCH, setSecret, skillInstalled } from "../integrations/gh.js";
import { parseConnection, parseConnections, parseSetup } from "../integrations/setup.js";
import { failAccount, noAnswer as noAnswerWith, requestAccount, saysYes } from "./account_request.js";
import { writeLines } from "./context.js";
/** The statuses the review routes use for their own refusals (400 bad request, 409 a repository that can't be connected, 503 GitHub). */
const ALSO = [400, 409, 503];
const TOKEN_SHAPE = /^vcrb_[A-Za-z0-9_-]{43}$/;
const SLUG = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;
/** CodeRabbit's server takes at most this many repositories on one connection. */
const MAX_CODERABBIT_REPOS = 10;
/** What a usage error may repeat of a stray argument: a word the command knows, or the shape of a flag. Anything else could be a key someone pasted. */
const KNOWN_WORDS = new Set(["connect", "check", "disconnect", "copilot", "coderabbit", "list"]);
const FLAG_SHAPE = /^--?[a-z][a-z-]{0,20}$/;
/** CodeRabbit refused the key or what it may do. */
const isDenied = (status) => status === 401 || status === 403;
/** The text of an argument a usage error names, or null when it can't be shown: it is not a known word or a flag. */
function shownArgument(argument) {
    return KNOWN_WORDS.has(argument) || FLAG_SHAPE.test(argument) ? terminalSafe(shownToken(argument)) : null;
}
/** A `--repo` value is shown only when it has the one `/` of owner/name; a key typed there has none. */
function shownRepo(value) {
    return value.split("/").length === 2 ? terminalSafe(shownToken(value)) : null;
}
function parse(argv) {
    const repos = [];
    const bare = [];
    let renew = false;
    let scopeRemoved = false;
    for (let i = 0; i < argv.length; i += 1) {
        const a = argv[i];
        if (a === "--renew")
            renew = true;
        else if (a === "--scope-removed")
            scopeRemoved = true;
        else if (a === "--repo")
            repos.push(argv[(i += 1)] ?? "");
        else if (a.startsWith("--repo="))
            repos.push(a.slice("--repo=".length));
        else if (!a.startsWith("-"))
            bare.push(a);
    }
    const bad = repos.find((r) => !SLUG.test(r));
    if (bad !== undefined)
        return { what: T.badRepoWhat(shownRepo(bad)), why: null };
    const [verb, bot, ...extra] = bare;
    if (extra.length > 0)
        return { what: T.usageWhat(shownArgument(extra[0])), why: T.usageWhy };
    if (verb === undefined)
        return repos.length > 0 || renew || scopeRemoved ? { what: T.usageWhat(repos[0] !== undefined ? shownRepo(repos[0]) : renew ? "--renew" : "--scope-removed"), why: T.usageWhy } : { verb: "list" };
    if (verb !== "connect" && verb !== "check" && verb !== "disconnect")
        return { what: T.usageWhat(shownArgument(verb)), why: T.usageWhy };
    if (bot !== "copilot" && bot !== "coderabbit")
        return { what: T.needsBotWhat, why: null };
    // A flag that does nothing for this command is a mistake, found before any request: `--renew` is for `connect`, `--scope-removed` for
    // `disconnect coderabbit --repo`.
    if (renew && verb !== "connect")
        return { what: T.flagNotHereWhat("--renew"), why: T.flagNotHereWhy("--renew", "connect") };
    if (scopeRemoved && !(verb === "disconnect" && bot === "coderabbit" && repos.length === 1))
        return { what: T.flagNotHereWhat("--scope-removed"), why: T.flagNotHereWhy("--scope-removed", "disconnect coderabbit --repo owner/name") };
    if (verb === "check")
        return bot !== "copilot" ? { what: T.checkCopilotOnlyWhat, why: null } : repos.length !== 1 ? { what: T.needsRepoWhat, why: null } : { verb, repo: repos[0] };
    if (verb === "connect") {
        if (repos.length === 0)
            return { what: T.needsRepoWhat, why: null };
        if (bot === "copilot" && repos.length !== 1)
            return { what: T.copilotOneRepoWhat, why: null };
        if (new Set(repos).size > MAX_CODERABBIT_REPOS)
            return { what: T.tooManyReposWhat(MAX_CODERABBIT_REPOS), why: null };
        return { verb, bot, repos: [...new Set(repos)], renew };
    }
    if (bot === "copilot" && repos.length !== 1)
        return { what: T.needsRepoWhat, why: null };
    if (repos.length > 1)
        return { what: T.usageWhat(shownRepo(repos[1])), why: T.usageWhy };
    return { verb, bot, repo: repos[0] ?? null, scopeRemoved };
}
export async function integrations(ctx, argv, deps) {
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "integrations"; // an identifier, not a literal, at the writer: `copy-inline-literals` follows argument positions
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    const parsed = parse(argv.filter((token) => token !== "--no-color"));
    if ("what" in parsed)
        return fail(ctx, EXIT.usage, "UNRECOGNIZED_ARGUMENT", parsed.what, parsed.why, T.usageFix, [T.helpCommand]);
    const run = new Run(ctx, deps);
    switch (parsed.verb) {
        case "list":
            return await run.list();
        case "connect":
            return parsed.bot === "copilot" ? await run.connectCopilot(parsed.repos[0], parsed.renew) : await run.connectCodeRabbit(parsed.repos, parsed.renew);
        case "check":
            return await run.check(parsed.repo);
        case "disconnect":
            return await run.disconnect(parsed.bot, parsed.repo, parsed.scopeRemoved);
    }
}
/** No usable answer. The sign-in command printed is `read`'s (`connect --sign-in`), not plain `connect`: this command reads with the read sign-in too. */
function noAnswer(ctx, answer, rerun, changes) {
    return noAnswerWith(ctx, answer, rerun, changes, readSignInCommandFor(ctx.env, ctx.selfPath));
}
function fail(ctx, exit, code, what, why, fixLabel, fixes = []) {
    return failAccount(ctx, exit, code, what, why, fixLabel, fixes);
}
const say = (ctx, lines) => writeLines(ctx.stdout, lines);
const line = (text) => wrap(terminalSafe(text), 2);
class Run {
    ctx;
    deps;
    constructor(ctx, deps) {
        this.ctx = ctx;
        this.deps = deps;
    }
    /** True once a connection is known to exist (a renewal, or one on the list): a refusal then leaves it as it was, so it says "changed", not "connected". */
    existing = false;
    /** A failure block; "Nothing was connected." becomes "Nothing was changed." when there is a connection already. */
    failing(code, what, why, fixLabel, fixes = []) {
        return fail(this.ctx, EXIT.failure, code, what, why === null || !this.existing ? why : why.replaceAll("Nothing was connected.", "Nothing was changed."), fixLabel, fixes);
    }
    gh = () => this.deps.gh ?? ghRunner(this.ctx.env);
    cmd = (text) => channelCommand(this.ctx.env, this.ctx.selfPath, text);
    request(route, body) {
        return requestAccount(this.ctx, this.deps, route, body, ALSO);
    }
    /** Why the server refused, as a failure block; the exit is 1 for every one of them. */
    refused(answer, rerun, unknownRerun = rerun) {
        const { error, doc } = answer;
        const repo = typeof doc.repository === "string" ? terminalSafe(doc.repository) : "";
        const reason = typeof doc.reason === "string" ? doc.reason : "";
        switch (error) {
            case "organization_not_available":
                return this.failing("INTEGRATIONS_UNAVAILABLE", T.unavailableWhat, null);
            case "not_github_admin":
                return this.failing("INTEGRATION_NOT_ADMIN", T.notAdminWhat(repo), T.notAdminWhy);
            case "repository_public":
                return this.failing("INTEGRATION_REPO_PUBLIC", T.publicWhat(repo), T.notAdminWhy);
            case "repository_not_ready":
                return this.failing("INTEGRATION_REPO_NOT_READY", T.notReadyWhat(repo), T.notReadyWhy[reason] ?? null);
            case "repositories_in_different_accounts":
                return this.failing("INTEGRATION_ACCOUNTS_DIFFER", T.differentAccountsWhat, T.notAdminWhy);
            case "github_unavailable":
                return this.failing("INTEGRATION_GITHUB_DOWN", T.githubUnavailableWhat, null, T.againFix, [rerun]);
            default:
                return noAnswer(this.ctx, { kind: "failed" }, unknownRerun, true);
        }
    }
    /** The list, or the exit of the failure it has printed. An unreadable answer is a failure, never an empty list. */
    async connections(rerun, repository = null) {
        // With a repository the server fills in that repository's settings page in the setup text it sends.
        const answer = await this.request("/review-connections/list", repository === null ? {} : { repository });
        if (answer.kind === "refused")
            return this.refused(answer, rerun);
        if (answer.kind !== "ok")
            return noAnswer(this.ctx, answer, rerun, false);
        const conns = parseConnections(answer.doc);
        const setup = parseSetup(answer.doc.setup);
        return conns === null || setup === null ? noAnswer(this.ctx, { kind: "failed" }, rerun, false) : { conns, setup };
    }
    // ── list ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    async list() {
        const got = await this.connections(T.accountCommands.list);
        if (typeof got === "number")
            return got;
        if (got.conns.length === 0) {
            say(this.ctx, line(T.none));
            return EXIT.ok;
        }
        const now = this.ctx.now().getTime();
        for (const c of got.conns)
            say(this.ctx, ["", ...this.describe(c, now)]);
        return EXIT.ok;
    }
    describe(c, now) {
        const name = T.botName(c.bot);
        const out = [`  ${paint(this.ctx.colour, "strong", name)}  ${terminalSafe(c.githubAccount)}`, ...wrap(T.repositoriesLine(c.repositories.map((r) => terminalSafe(r.repository)).join(", ")), 4)];
        const state = this.stateText(c, now);
        out.push(...wrap(state, 4));
        // Paused only by repositories already removed: one runnable command for each, since each `--repo` confirms only the one it names.
        if (c.state === "paused" && !c.repositories.some((r) => r.access !== "ok") && c.waitingOnScope.length > 0) {
            out.push(...wrap(T.confirmWith, 4), ...c.waitingOnScope.map((r) => `      ${terminalSafe(this.cmd(T.accountCommands.disconnect("coderabbit", r.repository, " --scope-removed")))}`));
        }
        if (c.state !== "ended" && c.accessEndsAtMs !== null)
            out.push(...wrap(T.accessEnds(shortDate(c.accessEndsAtMs, now)), 4));
        if (c.waitingOnScope.length > 0)
            out.push(...wrap(T.waitingOnScope(c.waitingOnScope.map((r) => terminalSafe(r.repository)).join(", ")), 4));
        return out;
    }
    /** Where a connection stands, in one sentence. */
    stateText(c, now) {
        const listedBad = c.repositories.find((r) => r.access !== "ok");
        const bad = listedBad ?? c.waitingOnScope.find((r) => r.access !== "ok");
        const why = (access) => T.why[access] ?? T.whyFallback;
        return (c.state === "waiting"
            ? T.waiting(c.createdAtMs === null ? "" : shortDate(c.createdAtMs, now))
            : c.state === "working"
                ? T.working(c.lastRead?.pullRequest != null ? T.readPullRequest(c.lastRead.pullRequest) : T.readConversation, c.lastRead === null ? "" : relativeAge(c.lastRead.atMs, now))
                : c.state === "ended"
                    ? T.ended(c.endedAtMs === null ? "" : shortDate(c.endedAtMs, now))
                    : c.state === "paused"
                        ? // Paused by a repository that is still on the connection: it has to be removed. Paused by ones already removed: only the confirmation is
                            // left, so every one that waits is named and nobody is told to remove it again.
                            listedBad !== undefined
                                ? T.paused(terminalSafe(listedBad.repository), why(listedBad.access))
                                : T.pausedWaiting(c.waitingOnScope.map((r) => terminalSafe(r.repository)).join(", "), c.waitingOnScope.length > 1)
                        : T.stopped(terminalSafe(bad?.repository ?? c.repositories[0]?.repository ?? ""), why(bad?.access ?? "")));
    }
    // ── the notice (D232) ──────────────────────────────────────────────────────────────────────────────────────────────────────────
    /** False when a person at a terminal said no. Without a terminal it prints the notice and goes on. */
    async notice(bot, repos) {
        const list = repos.join(", ");
        say(this.ctx, ["", ...line(bot === "copilot" ? T.noticeCopilot(list) : T.noticeCodeRabbit(list))]);
        if (!canAsk(this.ctx))
            return true;
        if (await saysYes(this.ctx, T.question))
            return true;
        say(this.ctx, ["", ...line(T.declined)]);
        return false;
    }
    // ── connect ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    rerun(bot, repos, renew) {
        return this.cmd(T.accountCommands.connect(bot, repos, renew ? " --renew" : ""));
    }
    /** The connect request. Returns the parsed answer, or the exit of the failure printed. */
    async connectCall(bot, repos, renew) {
        const rerun = this.rerun(bot, repos, renew);
        // A request that was sent and got no usable answer may still have been written: the token it made would be lost, and a plain rerun would only
        // find `already_connected`. `--renew` makes a new one and is always safe, so that is the rerun printed.
        const lostRerun = this.rerun(bot, repos, true);
        const answer = await this.request("/review-connections/connect", { bot, repositories: repos, ...(renew ? { renew: true } : {}) });
        if (answer.kind === "refused")
            return this.refused(answer, rerun, lostRerun);
        if (answer.kind !== "ok")
            return noAnswer(this.ctx, answer, lostRerun, true);
        const conn = parseConnection(answer.doc.connection);
        const setup = parseSetup(answer.doc.setup);
        const status = answer.doc.status;
        const token = typeof answer.doc.token === "string" && TOKEN_SHAPE.test(answer.doc.token) ? answer.doc.token : null;
        const issued = status === "created" || status === "renewed";
        const known = issued || status === "repository_added" || status === "already_connected";
        // An answer about another bot than the one asked for isn't this request's answer.
        if (conn === null || conn.bot !== bot || setup === null || typeof status !== "string" || !known || (issued && token === null))
            return noAnswer(this.ctx, { kind: "failed" }, lostRerun, true);
        const added = Array.isArray(answer.doc.added_repositories) ? answer.doc.added_repositories.filter((s) => typeof s === "string") : [];
        return { status, conn, token, added, setup };
    }
    /** End a connection this run made, so nothing is left that nobody holds a token for. Says so when that fails too. */
    async undo(connectionId) {
        const answer = await this.request("/review-connections/disconnect", { connection_id: connectionId, reason: "setup_failed" });
        return answer.kind === "ok";
    }
    /** One command for each repository of the new CodeRabbit connection: ending it takes removing each of them, and each names its repository. */
    undoCommands(conn, repos) {
        const named = conn.repositories.length > 0 ? conn.repositories.map((r) => r.repository) : repos;
        return named.map((r) => this.cmd(T.accountCommands.disconnect("coderabbit", r, "")));
    }
    /** A connection named VibeCommit is in CodeRabbit that this command didn't make for this account: nothing was connected, and it is left alone. `ends`: the commands that end a new token that couldn't be ended. */
    notOurs(pick, ownerShown, rerun, tail, ends = []) {
        const accounts = pick.elsewhere.map((a) => terminalSafe(a)).join(", ");
        const join = (...parts) => parts.filter((x) => x !== null).join(" ");
        if (pick.elsewhere.length > 0 && !pick.unmarked)
            return this.failing("CODERABBIT_FAILED", T.coderabbitNotOursElsewhereWhat(ownerShown, accounts), join(T.coderabbitNotOursElsewhereWhy, tail), ends.length > 0 ? T.endFix : undefined, ends);
        const why = join(T.coderabbitNotOursWhy, pick.elsewhere.length > 0 ? T.coderabbitAlsoElsewhere(accounts) : null, tail);
        return this.failing("CODERABBIT_FAILED", T.coderabbitNotOursWhat(ownerShown), why, ends.length > 0 ? T.endThenRunFix : T.coderabbitNotOursFix, [...ends, rerun]);
    }
    /**
     * A later step failed. A new connection is said to be ended only when ending it worked, and a renewed one is the person's own and stays. `placed`:
     * the renewed token is already saved, so the rerun is a plain `connect` and the line about a missing token isn't said.
     */
    stepFailed(step, status, undone, rerun, extra = null, placed = false, undoCommand = null, secretLeft = null) {
        // `secretLeft`: the token was ended but the secret that held it couldn't be deleted. The connection is gone, so no disconnect command is printed.
        // A token that couldn't be ended is ended with commands that each stand on a line of their own, before the rerun.
        const ends = typeof undoCommand === "string" ? [undoCommand] : undoCommand ?? [];
        const notEnded = status === "created" && !undone && secretLeft === null && ends.length > 0;
        const why = status === "created" ? (undone ? T.stepFailedUndone : secretLeft !== null ? T.stepFailedSecretLeft(secretLeft) : notEnded ? T.notUndone : null) : status === "renewed" ? (placed ? T.tokenPlaced : T.stepFailedRenew) : null;
        return this.failing("INTEGRATION_STEP_FAILED", T.stepFailedWhat(step), [why, extra].filter((s) => s !== null).join(" ") || null, notEnded ? T.endThenRunFix : T.stepFailedFix, notEnded ? [...ends, rerun] : [rerun]);
    }
    async connectCopilot(repo, renew) {
        this.existing = renew;
        // The sign-in comes first, before `gh` and the notice: with none, the command prints the sign-in command and exits 3, as `read` does (C11).
        const signedIn = await this.connections(this.rerun("copilot", [repo], renew));
        if (typeof signedIn === "number")
            return signedIn;
        const gh = this.gh();
        // Before any token is made: this machine can write the secret, and some signed-in account is an admin of the repository.
        const support = await ghSupport(gh);
        if (support.kind !== "ok") {
            return support.kind === "missing"
                ? this.failing("GH_UNAVAILABLE", T.ghMissingWhat, T.ghOldWhy, T.ghUpgradeFix, [this.rerun("copilot", [repo], renew)])
                : this.failing("GH_UNAVAILABLE", T.ghOldWhat(support.version), T.ghOldWhy, T.ghUpgradeFix, [this.rerun("copilot", [repo], renew)]);
        }
        const auth = await adminAccount(gh, repo);
        if (auth === null)
            return this.failing("GH_NO_ADMIN_ACCOUNT", T.ghNoAdminWhat(repo), T.ghNoAdminWhy, T.ghNoAdminFix, [this.rerun("copilot", [repo], renew)]);
        if (!(await this.notice("copilot", [repo])))
            return EXIT.ok;
        let made = await this.connectCall("copilot", [repo], renew);
        if (typeof made === "number")
            return made;
        let secret = made.setup.copilot.secretName;
        let secretWritten = false;
        // Connected already: the secret is checked, and a missing one needs a new token.
        if (made.token === null) {
            const present = await secretPresent(gh, auth, repo, secret);
            if (present === false) {
                const again = await this.connectCall("copilot", [repo], true);
                if (typeof again === "number")
                    return again;
                made = again;
                secret = made.setup.copilot.secretName;
            }
            else if (present === null) {
                // Couldn't tell whether the secret is there: not a success, as in `check`.
                return this.failing("INTEGRATION_STEP_FAILED", T.stepFailedWhat(T.stepCheckSecret), T.checkSecretUnknown(secret), T.stepFailedFix, [this.rerun("copilot", [repo], renew)]);
            }
            else {
                say(this.ctx, line(T.secretPresent(secret)));
            }
        }
        const rerun = this.rerun("copilot", [repo], made.status === "renewed");
        const hold = made.token;
        if (hold !== null) {
            // The whole header, on standard input.
            secretWritten = await setSecret(gh, auth, repo, secret, `${made.setup.copilot.authorizationScheme} ${hold}`);
            if (!secretWritten)
                return this.stepFailed(T.stepSecret, made.status, made.status === "created" && (await this.undo(made.conn.id)), rerun, null, false, this.cmd(T.accountCommands.disconnect("copilot", repo, "")));
            say(this.ctx, line(T.secretSet(secret)));
        }
        const skill = await changeSkill(gh, auth, repo, made.setup.copilot.skill, "add");
        if (skill.kind === "failed" || skill.kind === "markers" || skill.kind === "branch-busy" || skill.kind === "open-other-way") {
            const reason = skill.kind === "markers" ? T.skillMarkersWhy(made.setup.copilot.skill.path) : skill.kind === "branch-busy" ? T.skillBranchBusyWhy(SKILL_BRANCH) : skill.kind === "open-other-way" ? T.skillOtherWayWhy(skill.url) : null;
            const ended = made.status === "created" && (await this.undo(made.conn.id));
            const secretLeft = ended && secretWritten && !(await deleteSecret(gh, auth, repo, secret)) ? secret : null;
            const undone = ended && secretLeft === null;
            // A renewed token is already in the secret: only the pull request is left, so the rerun is a plain `connect`.
            const placed = made.status === "renewed" && secretWritten;
            return this.stepFailed(T.stepSkill, made.status, undone, placed ? this.rerun("copilot", [repo], false) : rerun, reason, placed, this.cmd(T.accountCommands.disconnect("copilot", repo, "")), secretLeft);
        }
        say(this.ctx, line(skill.kind === "opened" ? T.skillOpened(skill.url) : skill.kind === "open" ? T.skillWaiting(skill.url) : T.skillPresent));
        const c = made.setup.copilot;
        say(this.ctx, [
            "",
            ...line(made.status === "created" ? T.connected(T.botName("copilot"), repo) : made.status === "renewed" ? T.renewed(T.botName("copilot")) : T.alreadyConnected(T.botName("copilot"))),
            "",
            ...wrap(T.blockLead(terminalSafe(c.settingsPage)), 2),
            ...JSON.stringify(c.configBlock, null, 2).split("\n").map((l) => `    ${terminalSafe(l)}`),
            ...this.steps(c.stepsForPerson),
        ]);
        return EXIT.ok;
    }
    async connectCodeRabbit(repos, renew) {
        const key = this.ctx.env.CODERABBIT_API_KEY;
        const haveKey = typeof key === "string" && key !== "";
        const base = codeRabbitBase(this.ctx.env);
        const rerun = this.rerun("coderabbit", repos, renew);
        // A new connection and a new token both need CodeRabbit's key. Found out before any token is made, from what the server says now.
        const before = await this.connections(rerun);
        if (typeof before === "number")
            return before;
        const owner = repos[0].split("/")[0].toLowerCase();
        const ownerShown = terminalSafe(repos[0].split("/")[0]);
        // A connection whose token ran out (`ended`: unused or expired; a disconnected one isn't listed at all) still exists, and a new token reads its
        // repositories too: it counts for the notice, and it needs a new token.
        const mineHere = before.conns.filter((c) => c.bot === "coderabbit" && c.githubAccount.toLowerCase() === owner);
        const found = mineHere.find((c) => c.state !== "ended") ?? mineHere[0];
        this.existing = renew || found !== undefined;
        const dueMs = this.ctx.now().getTime() + 14 * 24 * 60 * 60 * 1000;
        const needsToken = found === undefined || found.state === "ended" || renew || (found.accessEndsAtMs !== null && found.accessEndsAtMs <= dueMs);
        if (needsToken && !haveKey)
            return this.failing("CODERABBIT_KEY_NEEDED", T.keyNeededWhat, T.keyNeededWhy);
        // With a key, CodeRabbit is asked BEFORE any token is made or renewed, whatever the server turns out to say: is the key for this GitHub account, and
        // is the connection already there ours? A key belongs to one CodeRabbit organization, and a token put into another one's is lost to us and handed to them.
        // A run that needs no token goes on without the key when it can't be confirmed, as it does with no key: nothing is sent to CodeRabbit for it.
        let target = { kind: "create" };
        let listed = [];
        let checked = false;
        if (haveKey) {
            const asked = codeRabbit(this.deps.fetch, base, key, before.setup);
            const me = await asked.me();
            const account = me.kind === "ok" ? accountOf(me.value) : null;
            if (account !== owner) {
                if (needsToken) {
                    const why = me.kind === "refused" && isDenied(me.status)
                        ? T.coderabbitDenied(me.status, URLS.codeRabbitIntegration, true)
                        : `${account === null ? T.keyAccountWhyUnknown : T.keyAccountWhyOther(terminalSafe(account), ownerShown)} ${T.keyAccountHow}`;
                    return this.failing("CODERABBIT_KEY_ACCOUNT", T.keyAccountWhat(ownerShown), why, T.keyAccountFix(ownerShown), [rerun]);
                }
            }
            else {
                const all = await asked.find();
                if (all.kind === "ok") {
                    checked = true;
                    listed = all.value;
                    target = pickConnection(all.value, owner);
                    // A connection that isn't ours blocks only a run that needs a token: adding a repository to a working by-hand connection makes none.
                    if (target.kind === "blocked" && needsToken)
                        return this.notOurs(target, ownerShown, rerun, null);
                }
                else if (needsToken) {
                    const why = all.kind === "no-answer" ? T.coderabbitBeforeNoAnswer : isDenied(all.status) ? T.coderabbitDenied(all.status, URLS.codeRabbitIntegration, false) : T.coderabbitBeforeRefused(all.status);
                    return this.failing("CODERABBIT_FAILED", T.coderabbitFailedWhat, why, T.stepFailedFix, [rerun]);
                }
            }
        }
        // The notice names every repository the connection will read: the ones on it already and the new ones. A bot reading one reads all of them.
        const everyone = [...new Set([...(found?.repositories.map((r) => r.repository) ?? []), ...repos])];
        if (!(await this.notice("coderabbit", everyone)))
            return EXIT.ok;
        const made = await this.connectCall("coderabbit", repos, renew);
        if (typeof made === "number")
            return made;
        const names = repos.join(", ");
        const undoWith = this.undoCommands(made.conn, repos);
        // The server's own answer is compared with what the key was checked for: nothing is sent to CodeRabbit if the connection is for another account (the
        // repositories moved), or if a token came for a connection that isn't ours or that was never checked. A new connection is ended again, and a renewal's
        // old token has ended already.
        const moved = checked && made.conn.githubAccount.toLowerCase() !== owner;
        const unowned = made.token !== null && checked && target.kind === "blocked";
        const unchecked = made.token !== null && haveKey && !checked;
        if (moved || unowned || unchecked) {
            const created = made.status === "created";
            const undone = created ? await this.undo(made.conn.id) : false;
            const stuck = created && !undone;
            const tail = created ? (undone ? T.stepFailedUndone : T.notUndone) : made.status === "renewed" ? T.stepFailedRenew : null;
            const join = (...parts) => parts.filter((x) => x !== null).join(" ");
            if (moved) {
                const account = terminalSafe(made.conn.githubAccount.toLowerCase());
                return this.failing("CODERABBIT_KEY_ACCOUNT", T.keyAccountWhat(account), join(T.keyMovedWhy(ownerShown, account), tail), stuck ? T.endFix : undefined, stuck ? undoWith : []);
            }
            if (unchecked)
                return this.failing("CODERABBIT_KEY_ACCOUNT", T.keyAccountWhat(ownerShown), join(T.keyAccountWhyUnknown, T.keyAccountHow, tail), stuck ? T.endThenRunFix : T.keyAccountFix(ownerShown), stuck ? [...undoWith, rerun] : [rerun]);
            return this.notOurs(target, ownerShown, rerun, tail, stuck ? undoWith : []);
        }
        if (made.token !== null) {
            if (!haveKey)
                return this.stepFailed(T.stepCodeRabbit, made.status, made.status === "created" && (await this.undo(made.conn.id)), this.rerun("coderabbit", repos, made.status === "renewed"), T.keyNeededWhy, false, undoWith);
            const cr = codeRabbit(this.deps.fetch, base, key, made.setup);
            const saved = await cr.save(made.token, target.kind === "replace" ? { id: target.id, updatedAt: target.updatedAt } : null, { account: owner, connectionId: made.conn.id });
            if (saved.kind !== "ok") {
                // The request may have been made, so a connection may be there. A new connection is ended here (and said so only when that worked); a renewed
                // one is the person's own and stays.
                const created = made.status === "created";
                const undone = created ? await this.undo(made.conn.id) : false;
                const stuck = created && !undone;
                const sentence = [
                    saved.kind === "no-answer" ? (created ? T.coderabbitNoAnswerNew : T.coderabbitNoAnswerRenew) : T.coderabbitRefusedWhy(saved.status),
                    created ? (undone ? T.stepFailedUndone : T.notUndone) : made.status === "renewed" ? T.stepFailedRenew : null,
                ];
                const again = this.rerun("coderabbit", repos, made.status === "renewed");
                return this.failing("CODERABBIT_FAILED", T.coderabbitFailedWhat, sentence.filter((x) => x !== null).join(" "), stuck ? T.endThenRunFix : T.stepFailedFix, stuck ? [...undoWith, again] : [again]);
            }
            say(this.ctx, line(saved.value === "created" ? T.coderabbitCreated : T.coderabbitUpdated));
        }
        // What happened is said first: a repository that was added, or a connection that was there already, is a success whatever CodeRabbit's list holds.
        const bot = T.botName("coderabbit");
        say(this.ctx, [
            "",
            ...line(made.status === "created" ? T.connected(bot, names) : made.status === "renewed" ? T.renewed(bot) : made.status === "repository_added" ? T.repositoryAdded(made.added.join(", ")) : T.alreadyConnected(bot)),
            ...this.steps(made.setup.coderabbit.stepsForPerson),
        ]);
        // No token was made, so is the connection still in CodeRabbit, and is it the one this command made for this connection? With the key it is looked for
        // there, and only a connection whose mark holds this account and this connection's id counts. Without a key, or with one that isn't confirmed, nothing
        // is sent to CodeRabbit and it isn't checked.
        if ((made.status === "already_connected" || made.status === "repository_added") && made.token === null) {
            const lost = this.rerun("coderabbit", repos, true);
            if (!checked) {
                say(this.ctx, ["", ...line(haveKey ? T.coderabbitNotCheckedKey(ownerShown) : T.coderabbitNotChecked), `    ${terminalSafe(lost)}`]);
            }
            else if (!listed.some((f) => f.mark !== null && f.mark.account === owner && f.mark.connectionId === made.conn.id.toLowerCase())) {
                // Only connections made by hand: it can't be told whether one is this one, and nothing says to delete it. Only another account's: none for this one
                // here. None at all, or an old mark: the failure stays, and says the repository was added.
                if (target.kind === "blocked" && target.unmarked)
                    say(this.ctx, ["", ...line(T.coderabbitCannotTell)]);
                else if (target.kind === "blocked")
                    say(this.ctx, ["", ...line(T.coderabbitNoneForOwner(ownerShown)), `    ${terminalSafe(lost)}`]);
                else
                    return this.failing("CODERABBIT_FAILED", T.coderabbitMissingWhat, made.status === "repository_added" ? T.coderabbitMissingWhyAdded : T.coderabbitMissingWhy, T.stepFailedFix, [lost]);
            }
        }
        return EXIT.ok;
    }
    steps(items) {
        return items.length === 0 ? [] : ["", ...wrap(T.stepsLead, 2), ...items.flatMap((text, i) => wrap(T.step(i + 1, terminalSafe(text)), 4))];
    }
    // ── check ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    async check(repo) {
        const got = await this.connections(this.cmd(T.accountCommands.check(repo)), repo);
        if (typeof got === "number")
            return got;
        const conn = got.conns.find((c) => c.bot === "copilot" && c.repositories.some((r) => r.repository.toLowerCase() === repo.toLowerCase()));
        if (conn === undefined)
            return fail(this.ctx, EXIT.failure, "INTEGRATION_NOT_CONNECTED", T.notConnectedWhat(repo), null, T.againFix, [this.rerun("copilot", [repo], false)]);
        const gh = this.gh();
        const support = await ghSupport(gh);
        if (support.kind !== "ok")
            return fail(this.ctx, EXIT.failure, "GH_UNAVAILABLE", support.kind === "missing" ? T.ghMissingWhat : T.ghOldWhat(support.version), T.ghOldWhy, T.ghUpgradeFix, [this.cmd(T.accountCommands.check(repo))]);
        const auth = await adminAccount(gh, repo);
        if (auth === null)
            return fail(this.ctx, EXIT.failure, "GH_NO_ADMIN_ACCOUNT", T.ghNoAdminWhat(repo), T.ghNoAdminWhy, T.ghNoAdminFix, [this.cmd(T.accountCommands.check(repo))]);
        const c = got.setup.copilot;
        // A connection that isn't waiting or working can't be read by Copilot, whatever is set up on GitHub's side: say why.
        const live = conn.state === "waiting" || conn.state === "working";
        if (!live)
            say(this.ctx, line(this.stateText(conn, this.ctx.now().getTime())));
        // Each read is true, false or unknown. An unknown read says `Couldn't check`, never "is not there", and the exit is 1.
        const configured = await copilotMcpConfiguration(gh, auth, repo);
        const hasBlock = configured === "unknown" ? null : configured !== null && sameJson(pick(configured, ["mcpServers", "vibecommit"]), pick(c.configBlock, ["mcpServers", "vibecommit"]));
        const secret = await secretPresent(gh, auth, repo, c.secretName);
        const skill = await skillInstalled(gh, auth, repo, c.skill);
        const lines = [
            ...line(hasBlock === null ? T.checkBlockUnknown : hasBlock ? T.checkFound : T.checkMissing),
            ...line(secret === true ? T.secretPresent(c.secretName) : secret === false ? T.checkSecretMissing(c.secretName) : T.checkSecretUnknown(c.secretName)),
            ...line(skill === null ? T.checkSkillUnknown : skill ? T.skillPresent : T.skillMissing),
        ];
        say(this.ctx, lines);
        const ok = live && hasBlock === true && secret === true && skill === true;
        if (hasBlock === false)
            say(this.ctx, ["", ...wrap(T.blockLead(terminalSafe(c.settingsPage)), 2), ...JSON.stringify(c.configBlock, null, 2).split("\n").map((l) => `    ${terminalSafe(l)}`)]);
        return ok ? EXIT.ok : EXIT.failure;
    }
    // ── disconnect ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
    /**
     * No usable answer to a disconnect or a confirmation: it may have been done. The same command is not printed, and nothing says it is safe to run again:
     * with another connection listing the repository, a second run could change that one. The list says what is left.
     */
    lostChange(answer, rerun) {
        if (answer.kind !== "unreachable" && answer.kind !== "failed")
            return noAnswer(this.ctx, answer, rerun, true);
        return fail(this.ctx, EXIT.failure, answer.kind === "unreachable" ? "RECORD_SERVICE_UNREACHABLE" : "RECORD_SERVICE_ERROR", answer.kind === "unreachable" ? T.lostUnreachableWhat : T.lostFailedWhat, T.lostWhy, T.seeWhatIsLeft, [this.cmd(T.accountCommands.list)]);
    }
    async disconnect(bot, repo, scopeRemoved) {
        const flags = scopeRemoved ? " --scope-removed" : "";
        const rerun = this.cmd(T.accountCommands.disconnect(bot, repo, flags));
        const got = await this.connections(rerun);
        if (typeof got === "number")
            return got;
        const every = got.conns.filter((c) => c.bot === bot);
        const mine = every.filter((c) => c.state !== "ended");
        const named = (list) => list.find((r) => repo !== null && r.repository.toLowerCase() === repo.toLowerCase());
        // After a repository moves between two GitHub accounts, two connections can list it. The one changed is the one where it is waiting for its scope
        // (with --scope-removed); else, of those that list it, the first whose GitHub account isn't the owner in the name given (what a transfer leaves
        // behind), else the first; a waiting one only when none lists it. A confirmation that waits nowhere changes nothing when there are several connections.
        const listing = mine.filter((c) => named(c.repositories) !== undefined);
        const waiting = mine.filter((c) => named(c.waitingOnScope) !== undefined);
        const owner = repo === null ? "" : repo.split("/")[0].toLowerCase();
        const leftBehind = bot === "coderabbit" ? listing.find((c) => c.githubAccount.toLowerCase() !== owner) : undefined;
        const notWaiting = scopeRemoved && repo !== null && waiting.length === 0 && every.length > 1;
        // Run-out connections count too: with one working and one run-out connection, which is meant can't be told.
        const conn = repo === null ? (every.length === 1 ? mine[0] : undefined) : scopeRemoved ? waiting[0] ?? (notWaiting ? undefined : leftBehind ?? listing[0]) : leftBehind ?? listing[0] ?? waiting[0];
        if (conn === undefined) {
            // Nothing live in THIS organization: nothing is deleted. The secret or the CodeRabbit connection could belong to a live connection of another
            // VibeCommit organization, which this list can't see. If an earlier run stopped halfway, what to check is the by-hand list.
            const byHand = bot === "copilot" ? got.setup.copilot.leftByHand : got.setup.coderabbit.leftByHand;
            // Ambiguous only without `--repo` and with several connections; with `--repo` the answer is that this one isn't connected, and the by-hand list is for it.
            const ambiguous = repo === null && every.length > 1;
            const code = notWaiting
                ? fail(this.ctx, EXIT.failure, "INTEGRATION_NOT_CONNECTED", T.notWaitingWhat(terminalSafe(repo ?? "")), T.notWaitingWhy, T.seeWhatIsLeft, [this.cmd(T.accountCommands.list)])
                : ambiguous
                    ? fail(this.ctx, EXIT.failure, "INTEGRATION_NOT_CONNECTED", T.moreThanOneWhat(every.map((c) => terminalSafe(c.githubAccount)).join(", ")), T.moreThanOneWhy)
                    : fail(this.ctx, EXIT.failure, "INTEGRATION_NOT_CONNECTED", repo === null ? T.noConnectionWhat : T.notConnectedWhat(repo), null);
            if (byHand.length > 0 && !ambiguous && !notWaiting)
                say(this.ctx, ["", ...wrap(T.checkByHandLead, 2), ...byHand.flatMap((text, i) => wrap(T.step(i + 1, terminalSafe(text)), 4))]);
            return code;
        }
        // A repository already removed whose scope is only now confirmed: that is the confirmation, not a second removal.
        const confirmOnly = scopeRemoved && repo !== null && conn.waitingOnScope.some((r) => r.repository.toLowerCase() === repo.toLowerCase()) && !conn.repositories.some((r) => r.repository.toLowerCase() === repo.toLowerCase());
        const answer = confirmOnly
            ? await this.request("/review-connections/confirm-scope", { connection_id: conn.id, repositories: [repo] })
            : await this.request("/review-connections/disconnect", { connection_id: conn.id, ...(repo === null ? {} : { repository: repo }), ...(scopeRemoved && repo !== null ? { scope_removed: true } : {}) });
        if (answer.kind === "refused") {
            return answer.error === "not_allowed" || answer.error === "not_found" || answer.error === "repository_not_on_connection"
                ? fail(this.ctx, EXIT.failure, "INTEGRATION_NOT_CONNECTED", repo === null ? T.noConnectionWhat : T.notConnectedWhat(repo), answer.error === "not_allowed" ? T.notAllowedWhy : null)
                : this.refused(answer, rerun);
        }
        if (answer.kind !== "ok")
            return this.lostChange(answer, rerun);
        const status = confirmOnly ? "scope_confirmed" : answer.doc.status;
        const done = parseConnection(answer.doc.connection);
        const setup = confirmOnly ? got.setup : parseSetup(answer.doc.setup);
        if (done === null || setup === null || typeof status !== "string")
            return this.lostChange({ kind: "failed" }, rerun);
        const ended = status === "disconnected" || status === "already_ended";
        const name = T.botName(bot);
        say(this.ctx, [
            "",
            ...line(confirmOnly ? T.scopeConfirmed : status === "repository_removed" ? T.repositoryRemoved(repo ?? "") : status === "already_ended" ? T.alreadyEnded : T.disconnected(name, conn.repositories.map((r) => r.repository).join(", "))),
            ...(scopeRemoved && !confirmOnly && repo !== null ? line(T.scopeConfirmed) : []),
            ...(bot === "coderabbit" ? line(T.changedAccount(terminalSafe(conn.githubAccount))) : []),
        ]);
        const left = [];
        if (bot === "copilot" && ended)
            left.push(...(await this.cleanUpCopilot(conn.repositories[0]?.repository ?? repo ?? "", setup)));
        if (bot === "coderabbit" && status === "disconnected")
            left.push(...(await this.cleanUpCodeRabbit(setup, conn.githubAccount, conn.id)));
        // Once the connection has ended there is nothing left to confirm here: a confirmation command would be one that can't run.
        if (bot === "coderabbit" && !ended && (status === "repository_removed" || done.waitingOnScope.length > 0) && !scopeRemoved) {
            say(this.ctx, ["", ...line(T.scopeStillWaiting), `    ${terminalSafe(this.cmd(T.accountCommands.disconnect("coderabbit", repo ?? done.waitingOnScope[0]?.repository ?? null, " --scope-removed")))}`]);
        }
        if (left.length > 0)
            say(this.ctx, ["", ...wrap(T.leftLead, 2), ...left.flatMap((text, i) => wrap(T.step(i + 1, terminalSafe(text)), 4))]);
        return EXIT.ok;
    }
    /** After the token has ended: the secret and the skill section, with what could not be done left in the list. */
    async cleanUpCopilot(repo, setup) {
        const gh = this.gh();
        const auth = (await ghSupport(gh)).kind === "ok" ? await adminAccount(gh, repo) : null;
        // The command chooses which lines to show: the server's `left_after_disconnect` is static text that says the same to everyone, including a person
        // who never pasted a block or had a pull request to merge, so it is not printed here. Each line is said only when it can be true.
        if (auth === null)
            return [T.cleanUpByHand(setup.copilot.secretName), T.cleanUpPastedBlockMaybe];
        const configured = await copilotMcpConfiguration(gh, auth, repo);
        // The block stays on the list unless GitHub says there is none: that setting can't always be read.
        const left = configured === "unknown" ? [T.cleanUpPastedBlockMaybe] : configured === null || pick(configured, ["mcpServers", "vibecommit"]) === undefined ? [] : [T.cleanUpPastedBlock];
        if (await deleteSecret(gh, auth, repo, setup.copilot.secretName))
            say(this.ctx, line(T.secretDeleted(setup.copilot.secretName)));
        // A delete that failed because there is no secret leaves nothing to do; one that can't be told stays on the list.
        else if ((await secretPresent(gh, auth, repo, setup.copilot.secretName)) !== false)
            left.unshift(T.cleanUpSecretByHand(setup.copilot.secretName));
        const skill = await changeSkill(gh, auth, repo, setup.copilot.skill, "remove");
        if (skill.kind === "opened") {
            say(this.ctx, line(T.skillRemovalOpened(skill.url)));
            left.unshift(T.cleanUpMergeRemoval(skill.url));
        }
        else if (skill.kind === "failed" || skill.kind === "markers" || skill.kind === "branch-busy")
            left.unshift(skill.kind === "markers" ? T.skillMarkersWhy(setup.copilot.skill.path) : skill.kind === "branch-busy" ? T.skillBranchBusyAfterDisconnect(SKILL_BRANCH) : T.cleanUpSkillByHand);
        else if (skill.kind === "open" || skill.kind === "open-other-way")
            left.unshift(T.cleanUpOpenSkillPr(skill.url));
        else {
            // Nothing to remove from the default branch. The pull request that adds the skill may still be open, and merging it later would put it back.
            const open = await openSkillPullRequest(gh, auth, repo);
            if (open !== null && open !== "unknown")
                left.unshift(T.cleanUpOpenSkillPr(open.url));
        }
        return left;
    }
    /** The CodeRabbit connection goes too, when the key is set; the Review scope is the person's either way. */
    async cleanUpCodeRabbit(setup, githubAccount, connectionId) {
        const key = this.ctx.env.CODERABBIT_API_KEY;
        const base = codeRabbitBase(this.ctx.env);
        const left = [...setup.coderabbit.leftAfterDisconnect];
        // Without the key, or when the connection couldn't be deleted: what to do by hand, not "run the command again" (nothing runs again for this).
        if (typeof key !== "string" || key === "")
            return [...setup.coderabbit.leftByHand];
        const cr = codeRabbit(this.deps.fetch, base, key, setup);
        const account = githubAccount.toLowerCase();
        // Our token has ended already. The connection in CodeRabbit is deleted only when the key is confirmed to be for this account AND the connection is
        // marked as this one (its account and our connection's id). Otherwise nothing is deleted there, and the person is given the by-hand list.
        const me = await cr.me();
        if ((me.kind === "ok" ? accountOf(me.value) : null) !== account)
            return [T.disconnectKeyAccount(terminalSafe(githubAccount)), ...setup.coderabbit.leftByHand];
        const listed = await cr.find();
        if (listed.kind !== "ok")
            return [...setup.coderabbit.leftByHand];
        if (listed.value.length === 0)
            return left;
        const ours = listed.value.find((f) => f.mark !== null && f.mark.account === account && f.mark.connectionId === connectionId.toLowerCase());
        if (ours === undefined) {
            // Marked for another account or connection: named, and to be left alone, with no line that says to delete it. Unmarked (made by hand): the by-hand
            // list, which still holds the Review scope step. With both kinds, the one to leave is named first.
            const elsewhere = [...new Set(listed.value.flatMap((f) => (f.mark === null ? [] : [f.mark.account])))].map((a) => terminalSafe(a)).join(", ");
            const unmarked = listed.value.some((f) => f.mark === null);
            if (elsewhere === "")
                return [T.disconnectNotMarked, ...setup.coderabbit.leftByHand];
            return unmarked ? [T.disconnectMarkedElsewhere(elsewhere), T.disconnectNotMarkedAlso, ...setup.coderabbit.leftByHand] : [T.disconnectMarkedElsewhere(elsewhere), ...left];
        }
        const removed = await cr.remove(ours.id);
        if (removed.kind === "ok") {
            say(this.ctx, line(T.coderabbitDeleted));
            return left;
        }
        return [...setup.coderabbit.leftByHand];
    }
}
/** A value at a path of keys, or undefined. */
function pick(v, path) {
    let at = v;
    for (const key of path) {
        if (at === null || typeof at !== "object")
            return undefined;
        at = at[key];
    }
    return at;
}
/** Equal as JSON, whatever the key order or spacing of the pasted block. */
function sameJson(a, b) {
    if (a === undefined || b === undefined)
        return false;
    if (Array.isArray(a) || Array.isArray(b))
        return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => sameJson(x, b[i]));
    if (a !== null && b !== null && typeof a === "object" && typeof b === "object") {
        const [ka, kb] = [Object.keys(a), Object.keys(b)];
        return ka.length === kb.length && ka.every((k) => k in b && sameJson(a[k], b[k]));
    }
    return a === b;
}
//# sourceMappingURL=integrations.js.map