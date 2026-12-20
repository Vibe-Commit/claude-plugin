/**
 * `vibecommit integrations`: connect GitHub Copilot or CodeRabbit so it can read the VibeCommit record while it reviews a pull request.
 *
 *   integrations                                                 the connections and when each last read
 *   integrations connect copilot --repo owner/name
 *   integrations connect coderabbit --repo owner/name [--repo owner/other] [--renew]
 *   integrations check copilot --repo owner/name
 *   integrations disconnect copilot --repo owner/name
 *   integrations disconnect coderabbit --repo owner/name
 *
 * ⛔ CODERABBIT HAS ONE CONNECTION PER REPOSITORY, each with its own token and its own saved connection in CodeRabbit. Several `--repo` are done one
 *   after another: one that fails leaves the ones before it connected, and a failure they would all share stops the run and names what wasn't tried.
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
import { parseConnection, parseConnections, parseRepoSetup, parseSetup } from "../integrations/setup.js";
import { failAccount, noAnswer as noAnswerWith, requestAccount, saysYes } from "./account_request.js";
import { writeLines } from "./context.js";
/** The statuses the review routes use for their own refusals (400 bad request, 409 a repository that can't be connected, 429 too often, 503 GitHub). */
const ALSO = [400, 409, 429, 503];
const TOKEN_SHAPE = /^vcrb_[A-Za-z0-9_-]{43}$/;
const SLUG = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;
/** The most CodeRabbit repositories one run names: each is a request of its own, with its own GitHub checks. */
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
    for (let i = 0; i < argv.length; i += 1) {
        const a = argv[i];
        if (a === "--renew")
            renew = true;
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
        return repos.length > 0 || renew ? { what: T.usageWhat(repos[0] !== undefined ? shownRepo(repos[0]) : "--renew"), why: T.usageWhy } : { verb: "list" };
    if (verb !== "connect" && verb !== "check" && verb !== "disconnect")
        return { what: T.usageWhat(shownArgument(verb)), why: T.usageWhy };
    if (bot !== "copilot" && bot !== "coderabbit")
        return { what: T.needsBotWhat, why: null };
    // A flag that does nothing for this command is a mistake, found before any request: `--renew` is for `connect`.
    if (renew && verb !== "connect")
        return { what: T.flagNotHereWhat("--renew"), why: T.flagNotHereWhy("--renew", "connect") };
    if (verb === "check")
        return bot !== "copilot" ? { what: T.checkCopilotOnlyWhat, why: null } : repos.length !== 1 ? { what: T.needsRepoWhat, why: null } : { verb, repo: repos[0] };
    if (verb === "connect") {
        if (repos.length === 0)
            return { what: T.needsRepoWhat, why: null };
        if (bot === "copilot" && repos.length !== 1)
            return { what: T.copilotOneRepoWhat, why: null };
        // GitHub's names are one name in any case.
        const named = [...new Map(repos.map((r) => [r.toLowerCase(), r])).values()];
        if (named.length > MAX_CODERABBIT_REPOS)
            return { what: T.tooManyReposWhat(MAX_CODERABBIT_REPOS), why: null };
        return { verb, bot, repos: named, renew };
    }
    if (repos.length === 0 || (bot === "copilot" && repos.length !== 1))
        return { what: T.needsRepoWhat, why: null };
    if (repos.length > 1)
        return { what: T.usageWhat(shownRepo(repos[1])), why: T.usageWhy };
    return { verb, bot, repo: repos[0] };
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
            return await run.disconnect(parsed.bot, parsed.repo);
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
const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();
/**
 * The connections that hold a repository under this name NOW. Never by the name one was made under: after a rename that name can belong to another
 * repository, and a repeated command must not reach on to a second one.
 */
function connectionsOf(conns, bot, repo) {
    return conns.filter((c) => c.bot === bot && c.repositories.some((r) => sameName(r.repository, repo)));
}
/** What the marks on same-named entries say: another listed connection's repository, ones of this repository under another id, and the rest. */
function sortMarks(marks, at) {
    const holder = marks.map((m) => at.others.get(m.connectionId)).find((r) => r !== undefined && r !== "") ?? null;
    const mine = (m) => m.account === at.account && sameName(m.repository, at.saved);
    return { holder, earlier: marks.filter(mine), foreign: marks.filter((m) => !mine(m)) };
}
const named = (marks) => [...new Set(marks.map((m) => terminalSafe(m.repository)))].join(", ");
class Run {
    ctx;
    deps;
    constructor(ctx, deps) {
        this.ctx = ctx;
        this.deps = deps;
    }
    /** True once a connection is known to exist (a renewal, or one on the list): a refusal then leaves it as it was, so it says "changed", not "connected". */
    existing = false;
    /** The repository a failure is about, in a run of several; else null. */
    subject = null;
    /** The repository now held by a connection that was made under the name being connected, or null. The server refuses that name while it is there. */
    holder = null;
    /** Set by a failure the next repository would meet too (the sign-in, the server not reached, the organization, too many requests, the key). */
    shared = false;
    /** A failure block; "Nothing was connected." becomes "Nothing was changed." when there is a connection already. */
    failing(code, what, why, fixLabel, fixes = []) {
        let text = why === null || !this.existing ? why : why.replaceAll("Nothing was connected.", "Nothing was changed.");
        // In a run of several repositories, the ones before may be connected: the sentence is about this one only.
        const one = this.subject;
        if (text !== null && one !== null)
            text = text.replaceAll("Nothing was connected.", `${one} wasn't connected.`).replaceAll("Nothing was changed.", `${one} wasn't changed.`).replaceAll("nothing is left connected", `${one} is not left connected`);
        const headline = one === null ? what : what.replaceAll("nothing was connected", `${one} wasn't connected`);
        return fail(this.ctx, EXIT.failure, code, headline, text, fixLabel, fixes);
    }
    gh = () => this.deps.gh ?? ghRunner(this.ctx.env);
    cmd = (text) => channelCommand(this.ctx.env, this.ctx.selfPath, text);
    async request(route, body) {
        const answer = await requestAccount(this.ctx, this.deps, route, body, ALSO);
        if (answer.kind === "not-authorized" || answer.kind === "unreachable" || (answer.kind === "refused" && (answer.error === "organization_not_available" || answer.error === "rate_limited")))
            this.shared = true;
        return answer;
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
                if (reason === "name_in_use" && this.holder !== null)
                    return this.failing("INTEGRATION_REPO_NOT_READY", T.notReadyWhat(repo), T.notReadyWhy[reason] ?? null, T.coderabbitInUseFix, [this.cmd(T.accountCommands.disconnect("coderabbit", this.holder))]);
                return this.failing("INTEGRATION_REPO_NOT_READY", T.notReadyWhat(repo), T.notReadyWhy[reason] ?? null);
            case "rate_limited":
                return this.failing("RECORD_SERVICE_ERROR", T.rateLimitedWhat, T.rateLimitedWhy, T.againFix, [rerun]);
            case "github_unavailable":
                return this.failing("INTEGRATION_GITHUB_DOWN", T.githubUnavailableWhat, null, T.againFix, [rerun]);
            default:
                return noAnswer(this.ctx, { kind: "failed" }, unknownRerun, true);
        }
    }
    /** The list, or the exit of the failure it has printed. An unreadable answer is a failure, never an empty list. */
    async connections(rerun, repository = null) {
        // With a repository the server fills in that repository's settings page in the setup text it sends, and says what CodeRabbit needs for it.
        const answer = await this.request("/review-connections/list", repository === null ? {} : { repository });
        if (answer.kind === "refused")
            return this.refused(answer, rerun);
        if (answer.kind !== "ok")
            return noAnswer(this.ctx, answer, rerun, false);
        const conns = parseConnections(answer.doc);
        const setup = parseSetup(answer.doc.setup);
        return conns === null || setup === null ? noAnswer(this.ctx, { kind: "failed" }, rerun, false) : { conns, setup, repositorySetup: parseRepoSetup(answer.doc.repository_setup) };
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
        const out = [`  ${paint(this.ctx.colour, "strong", name)}  ${terminalSafe(c.githubAccount)}`, ...wrap(T.repositoriesLine(c.repositories.map((r) => terminalSafe(r.repository)).join(", "), c.repositories.length > 1), 4)];
        out.push(...wrap(this.stateText(c, now), 4));
        if (c.state !== "ended" && c.accessEndsAtMs !== null)
            out.push(...wrap(T.accessEnds(shortDate(c.accessEndsAtMs, now)), 4));
        return out;
    }
    /** Where a connection stands, in one sentence. */
    stateText(c, now) {
        const bad = c.repositories.find((r) => r.access !== "ok");
        const why = (access) => T.why[access] ?? T.whyFallback;
        const shown = terminalSafe(bad?.repository ?? c.repositories[0]?.repository ?? "");
        return (c.state === "waiting"
            ? T.waiting(c.createdAtMs === null ? "" : shortDate(c.createdAtMs, now))
            : c.state === "working"
                ? T.working(c.lastRead?.pullRequest != null ? T.readPullRequest(c.lastRead.pullRequest) : T.readConversation, c.lastRead === null ? "" : relativeAge(c.lastRead.atMs, now))
                : c.state === "ended"
                    ? T.ended(c.endedAtMs === null ? "" : shortDate(c.endedAtMs, now))
                    : c.state === "paused"
                        ? // A repository on another GitHub account doesn't come back by itself; the others do.
                            bad?.access === "other_account"
                                ? T.pausedMoved(shown)
                                : T.paused(shown, why(bad?.access ?? ""))
                        : T.stopped(shown, why(bad?.access ?? "")));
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
        // `per_repository` says this build knows a CodeRabbit connection is one repository's. The server gives no token to a request without it.
        const answer = await this.request("/review-connections/connect", { bot, repositories: repos, ...(bot === "coderabbit" ? { per_repository: true } : {}), ...(renew ? { renew: true } : {}) });
        if (answer.kind === "refused")
            return this.refused(answer, rerun, lostRerun);
        if (answer.kind !== "ok")
            return noAnswer(this.ctx, answer, lostRerun, true);
        const conn = parseConnection(answer.doc.connection);
        const setup = parseSetup(answer.doc.setup);
        const status = answer.doc.status;
        const token = typeof answer.doc.token === "string" && TOKEN_SHAPE.test(answer.doc.token) ? answer.doc.token : null;
        const issued = status === "created" || status === "renewed";
        const known = issued || status === "already_connected";
        // An answer about another bot than the one asked for isn't this request's answer.
        if (conn === null || conn.bot !== bot || setup === null || typeof status !== "string" || !known || (issued && token === null))
            return noAnswer(this.ctx, { kind: "failed" }, lostRerun, true);
        return { status, conn, token, setup };
    }
    /** End a connection this run made, so nothing is left that nobody holds a token for. Says so when that fails too. */
    async undo(connectionId) {
        const answer = await this.request("/review-connections/disconnect", { connection_id: connectionId, reason: "setup_failed" });
        return answer.kind === "ok";
    }
    /**
     * A connection of this repository's name is in CodeRabbit that this command can't replace: nothing was connected, and it is left alone. `ends`: the
     * commands that end a new token that couldn't be ended. Delete advice is given for one made by hand. One marked for another account or repository is
     * to be left. One marked for this repository under another connection id may be an earlier one, or another VibeCommit organization's live one, so
     * deleting it is only advised on that condition.
     */
    notOurs(pick, at, rerun, tail, ends) {
        const join = (...parts) => parts.filter((x) => x !== null && x !== "").join(" ");
        const what = T.coderabbitNotOursWhat(at.name, at.shown);
        const { holder, earlier, foreign } = sortMarks(pick.marks, at);
        const fail = (why, fixLabel, fixes) => this.failing("CODERABBIT_FAILED", what, join(why, tail), ends.length > 0 ? (fixes.length > ends.length ? T.endThenRunFix : T.endFix) : fixLabel ?? undefined, ends.length > 0 ? [...ends, ...fixes.filter((f) => !ends.includes(f))] : fixes);
        // Another of our connections holds it: ending that one frees the name, and stops that repository until it is connected again.
        if (holder !== null)
            return fail(T.coderabbitInUseWhy(terminalSafe(holder)), T.coderabbitInUseFix, ends.length > 0 ? [] : [this.cmd(T.accountCommands.disconnect("coderabbit", holder))]);
        const alsoLeave = foreign.length > 0 ? T.coderabbitAlsoElsewhere(named(foreign)) : "";
        if (pick.ambiguous)
            return fail(T.coderabbitTwoWhy, T.coderabbitNotOursFix, [rerun]);
        if (pick.unmarked)
            return fail(join(T.coderabbitNotOursWhy, alsoLeave), T.coderabbitNotOursFix, [rerun]);
        if (earlier.length > 0)
            return fail(join(T.coderabbitEarlierWhy(earlier.map((m) => m.connectionId).join(", "), URLS.codeRabbitIntegration), alsoLeave), T.coderabbitEarlierFix, [rerun]);
        return fail(T.coderabbitNotOursElsewhereWhy(named(foreign), URLS.codeRabbitIntegration), null, []);
    }
    /**
     * A later step failed. A new connection is said to be ended only when ending it worked, and a renewed one is the person's own and stays. `placed`:
     * the renewed token is already saved, so the rerun is a plain `connect` and the line about a missing token isn't said.
     */
    stepFailed(step, status, undone, rerun, extra = null, placed = false, undoCommand = null, secretLeft = null) {
        // `secretLeft`: the token was ended but the secret that held it couldn't be deleted. The connection is gone, so no disconnect command is printed.
        // A token that couldn't be ended is ended with a command on a line of its own, before the rerun.
        const ends = undoCommand === null ? [] : [undoCommand];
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
                return this.stepFailed(T.stepSecret, made.status, made.status === "created" && (await this.undo(made.conn.id)), rerun, null, false, this.cmd(T.accountCommands.disconnect("copilot", repo)));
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
            return this.stepFailed(T.stepSkill, made.status, undone, placed ? this.rerun("copilot", [repo], false) : rerun, reason, placed, this.cmd(T.accountCommands.disconnect("copilot", repo)), secretLeft);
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
        const rerun = this.rerun("coderabbit", repos, renew);
        const owner = repos[0].split("/")[0].toLowerCase();
        const ownerShown = terminalSafe(repos[0].split("/")[0]);
        // One run has one API key, and a key belongs to one CodeRabbit organization.
        if (repos.some((r) => r.split("/")[0].toLowerCase() !== owner))
            return this.failing("INTEGRATION_ACCOUNTS_DIFFER", T.differentAccountsWhat, T.notAdminWhy);
        const key = this.ctx.env.CODERABBIT_API_KEY;
        const haveKey = typeof key === "string" && key !== "";
        // A new connection and a new token both need CodeRabbit's key. Found out before any token is made, from what the server says now.
        const before = await this.connections(rerun);
        if (typeof before === "number")
            return before;
        const dueMs = this.ctx.now().getTime() + 14 * 24 * 60 * 60 * 1000;
        const planned = repos.map((repo) => {
            const held = connectionsOf(before.conns, "coderabbit", repo)[0];
            const others = new Map(before.conns.filter((c) => c.bot === "coderabbit" && c.id !== held?.id).map((c) => [c.id.toLowerCase(), c.repositories[0]?.repository ?? ""]));
            const needsToken = held === undefined || held.state === "ended" || renew || (held.accessEndsAtMs !== null && held.accessEndsAtMs <= dueMs);
            const madeAs = new Set(before.conns.filter((c) => c.bot === "coderabbit" && c.id !== held?.id && c.state !== "ended" && c.setup !== null && sameName(c.setup.repository, repo)).map((c) => c.repositories[0]?.repository ?? ""));
            return { repo, held, needsToken, moved: held?.repositories[0]?.access === "other_account", others, madeAs };
        });
        const needed = planned.filter((p) => p.needsToken && !p.moved);
        this.existing = renew || planned.some((p) => p.held !== undefined);
        if (needed.length > 0 && !haveKey)
            return this.failing("CODERABBIT_KEY_NEEDED", T.keyNeededWhat, T.keyNeededWhy);
        // With a key, CodeRabbit is asked BEFORE any token is made or renewed: is the key for this GitHub account? A key belongs to one CodeRabbit
        // organization, and a token put into another one's is lost to us and handed to them. A run that needs no token goes on without the key when it
        // can't be confirmed, as it does with no key: nothing is sent to CodeRabbit for it.
        let cr = null;
        if (haveKey) {
            const asked = codeRabbit(this.deps.fetch, codeRabbitBase(this.ctx.env), key);
            const me = await asked.me();
            const account = me.kind === "ok" ? accountOf(me.value) : null;
            if (account === owner)
                cr = asked;
            else if (needed.length > 0) {
                const why = me.kind === "refused" && isDenied(me.status)
                    ? T.coderabbitDenied(me.status, URLS.codeRabbitIntegration, true)
                    : `${account === null ? T.keyAccountWhyUnknown : T.keyAccountWhyOther(terminalSafe(account), ownerShown)} ${T.keyAccountHow}`;
                return this.failing("CODERABBIT_KEY_ACCOUNT", T.keyAccountWhat(ownerShown), why, T.keyAccountFix(ownerShown), [rerun]);
            }
        }
        if (!(await this.notice("coderabbit", repos)))
            return EXIT.ok;
        const asked = { renew, owner, haveKey, cr };
        let exit = EXIT.ok;
        const done = [];
        const not = [];
        for (const [i, one] of planned.entries()) {
            this.subject = planned.length > 1 ? terminalSafe(one.repo) : null;
            const code = await this.connectRepository(one, asked);
            (code === EXIT.ok ? done : not).push(terminalSafe(one.repo));
            if (code !== EXIT.ok)
                exit = code;
            if (!this.shared)
                continue;
            const rest = repos.slice(i + 1);
            if (rest.length > 0)
                say(this.ctx, ["", ...line(T.notTried(rest.map((r) => terminalSafe(r)).join(", "))), `    ${terminalSafe(this.rerun("coderabbit", rest, renew))}`]);
            break;
        }
        // A run of several that didn't all go through ends with what was done and what wasn't.
        if (planned.length > 1 && not.length > 0)
            say(this.ctx, ["", ...line(T.ranSummary(done.join(", "), not.join(", ")))]);
        return exit;
    }
    /** One repository: its connection here, its token, and its connection in CodeRabbit. */
    async connectRepository(one, asked) {
        const { repo, held, needsToken } = one;
        const { renew, owner, haveKey, cr } = asked;
        const shownName = terminalSafe(repo);
        const ownerShown = terminalSafe(repo.split("/")[0]);
        const rerun = this.rerun("coderabbit", [repo], renew);
        const disconnect = this.cmd(T.accountCommands.disconnect("coderabbit", repo));
        this.existing = renew || held !== undefined;
        this.holder = [...one.others.values()].find((r) => r !== "" && one.madeAs.has(r)) ?? null;
        // Only the disconnect is printed: a connect with the name typed here is refused until git knows the new one.
        if (one.moved)
            return this.failing("INTEGRATION_REPO_NOT_READY", T.notReadyWhat(shownName), T.movedWhy, T.movedFix, [disconnect]);
        // The server's name for this repository's connection in CodeRabbit: from its connection, or, with none yet, asked for by name. Never built here.
        let setup = held?.setup ?? null;
        if (held === undefined) {
            const named = await this.connections(rerun, repo);
            if (typeof named === "number")
                return named;
            setup = named.repositorySetup;
        }
        if (setup === null)
            return noAnswer(this.ctx, { kind: "failed" }, rerun, false);
        const name = terminalSafe(setup.serverName);
        const entry = { name, shown: shownName, account: owner, saved: setup.repository, others: one.others };
        let target = { kind: "create" };
        let listed = [];
        let checked = false;
        if (cr !== null) {
            const all = await cr.find(setup);
            if (all.kind === "ok") {
                checked = true;
                listed = all.value;
                target = pickConnection(all.value, owner, held?.id ?? null);
                // A connection that isn't ours blocks only a run that needs a token.
                if (target.kind === "blocked" && needsToken)
                    return this.notOurs(target, entry, rerun, null, []);
            }
            else if (needsToken) {
                if (all.kind === "refused" && (isDenied(all.status) || all.status === 429))
                    this.shared = true;
                const why = all.kind === "no-answer" ? T.coderabbitBeforeNoAnswer : isDenied(all.status) ? T.coderabbitDenied(all.status, URLS.codeRabbitIntegration, false) : T.coderabbitBeforeRefused(all.status);
                return this.failing("CODERABBIT_FAILED", T.coderabbitFailedWhat, why, T.stepFailedFix, [rerun]);
            }
        }
        const made = await this.connectCall("coderabbit", [repo], renew);
        if (typeof made === "number")
            return made;
        const answered = made.conn.repositories[0]?.repository ?? "";
        // An answer about another repository isn't this request's answer.
        if (!sameName(answered, repo) && !sameName(made.conn.setup?.repository ?? "", repo))
            return noAnswer(this.ctx, { kind: "failed" }, this.rerun("coderabbit", [repo], true), true);
        // The server's own answer is compared with what was checked: nothing is sent to CodeRabbit if the connection is for another account (the repository
        // moved), if it has another name than the one looked for, or if a token came for a connection that isn't ours or was never checked. A new
        // connection is ended again, and a renewal's old token has ended already.
        const moved = checked && made.conn.githubAccount.toLowerCase() !== owner;
        const renamed = made.token !== null && made.conn.setup?.serverName !== setup.serverName;
        // Picked again with the id the server answered: a token only ever goes over the entry of its own connection.
        const last = made.token !== null && checked ? pickConnection(listed, owner, made.conn.id) : target;
        const unowned = made.token !== null && checked && last.kind === "blocked";
        const unchecked = made.token !== null && haveKey && !checked;
        if (moved || renamed || unowned || unchecked) {
            const created = made.status === "created";
            const undone = created ? await this.undo(made.conn.id) : false;
            const stuck = created && !undone;
            const tail = created ? (undone ? T.stepFailedUndone : T.notUndone) : made.status === "renewed" ? T.stepFailedRenew : null;
            const join = (...parts) => parts.filter((x) => x !== null).join(" ");
            if (moved) {
                const account = terminalSafe(made.conn.githubAccount.toLowerCase());
                return this.failing("CODERABBIT_KEY_ACCOUNT", T.keyAccountWhat(account), join(T.keyMovedWhy(ownerShown, account), tail), stuck ? T.endFix : undefined, stuck ? [disconnect] : []);
            }
            if (renamed)
                return this.failing("INTEGRATION_STEP_FAILED", T.stepFailedWhat(T.stepCodeRabbit), join(T.serverNameChangedWhy, tail), stuck ? T.endThenRunFix : T.stepFailedFix, stuck ? [disconnect, rerun] : [rerun]);
            if (unchecked)
                return this.failing("CODERABBIT_KEY_ACCOUNT", T.keyAccountWhat(ownerShown), join(T.keyAccountWhyUnknown, T.keyAccountHow, tail), stuck ? T.endThenRunFix : T.keyAccountFix(ownerShown), stuck ? [disconnect, rerun] : [rerun]);
            return this.notOurs(last, entry, rerun, tail, stuck ? [disconnect] : []);
        }
        if (made.token !== null) {
            if (cr === null)
                return this.stepFailed(T.stepCodeRabbit, made.status, made.status === "created" && (await this.undo(made.conn.id)), this.rerun("coderabbit", [repo], made.status === "renewed"), T.keyNeededHow, false, disconnect);
            // `renamed` above: a token goes on only when the answer carries a setup of the name that was looked for.
            const own = made.conn.setup;
            const saved = await cr.save(own, made.token, last.kind === "replace" ? { id: last.id, updatedAt: last.updatedAt } : null, { account: owner, repository: own.repository, connectionId: made.conn.id });
            if (saved.kind !== "ok") {
                // The request may have been made, so a connection may be there. A new connection is ended here (and said so only when that worked); a renewed
                // one is the person's own and stays.
                const created = made.status === "created";
                const undone = created ? await this.undo(made.conn.id) : false;
                const stuck = created && !undone;
                if (saved.kind === "refused" && (isDenied(saved.status) || saved.status === 429))
                    this.shared = true;
                const sentence = [
                    saved.kind === "no-answer" ? (created ? T.coderabbitNoAnswerNew(name) : T.coderabbitNoAnswerRenew) : T.coderabbitRefusedWhy(saved.status),
                    created ? (undone ? T.stepFailedUndone : T.notUndone) : made.status === "renewed" ? T.stepFailedRenew : null,
                    saved.kind === "refused" && isDenied(saved.status) ? T.coderabbitDeniedTodo(saved.status, URLS.codeRabbitIntegration, false) : null,
                ];
                const again = this.rerun("coderabbit", [repo], made.status === "renewed");
                return this.failing("CODERABBIT_FAILED", T.coderabbitFailedWhat, sentence.filter((x) => x !== null).join(" "), stuck ? T.endThenRunFix : T.stepFailedFix, stuck ? [disconnect, again] : [again]);
            }
            say(this.ctx, line(saved.value === "created" ? T.coderabbitCreated(name) : T.coderabbitUpdated(name)));
        }
        // What happened is said first: a connection that was there already is a success whatever CodeRabbit's list holds.
        const bot = T.botName("coderabbit");
        say(this.ctx, [
            "",
            ...line(made.status === "created" ? T.connected(bot, shownName) : made.status === "renewed" ? T.renewedFor(bot, shownName) : T.alreadyConnectedTo(bot, shownName)),
            ...this.steps((made.conn.setup ?? setup).stepsForPerson),
        ]);
        // No token was made, so is the connection still in CodeRabbit? With the key it is looked for there, and only one whose mark holds this account and
        // this connection's id counts. Without a key, or with one that isn't confirmed, nothing is sent to CodeRabbit and it isn't checked.
        if (made.status === "already_connected" && made.token === null) {
            const lost = this.rerun("coderabbit", [repo], true);
            if (!checked) {
                const why = cr !== null ? T.coderabbitNotCheckedList : haveKey ? T.coderabbitNotCheckedKey(ownerShown) : T.coderabbitNotChecked;
                say(this.ctx, ["", ...line(why), `    ${terminalSafe(lost)}`]);
            }
            else if (!listed.some((f) => f.mark !== null && f.mark.account === owner && f.mark.connectionId === made.conn.id.toLowerCase())) {
                const { holder, earlier, foreign } = sortMarks(target.kind === "blocked" ? target.marks : [], entry);
                const unmarked = target.kind === "blocked" && target.unmarked;
                // One made by hand under this name: it can't be told whether it is this one, and nothing says to delete it.
                if (unmarked)
                    say(this.ctx, ["", ...line(T.coderabbitCannotTell(name))]);
                else if (listed.length === 0)
                    return this.failing("CODERABBIT_FAILED", T.coderabbitMissingWhat, T.coderabbitMissingWhy(shownName, name), T.stepFailedFix, [lost]);
                // Another connection's, or another account's or repository's: it is left, nothing says to delete it, and no command that would be refused is printed.
                else if (holder !== null || earlier.length === 0)
                    say(this.ctx, ["", ...line(T.coderabbitNoneHere(shownName, name, holder !== null ? terminalSafe(holder) : named(foreign), URLS.codeRabbitIntegration))]);
                else
                    return this.failing("CODERABBIT_FAILED", T.coderabbitMissingWhat, T.coderabbitEarlierWhy(earlier.map((m) => m.connectionId).join(", "), URLS.codeRabbitIntegration), T.coderabbitEarlierFix, [lost]);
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
    async disconnect(bot, repo) {
        const rerun = this.cmd(T.accountCommands.disconnect(bot, repo));
        const got = await this.connections(rerun, bot === "coderabbit" ? repo : null);
        if (typeof got === "number")
            return got;
        // A connection made under this name whose repository has another one now: named, with its command, and nothing is changed.
        const renamedTo = bot === "coderabbit" && connectionsOf(got.conns, bot, repo).length === 0
            ? got.conns.find((c) => c.bot === bot && c.setup !== null && sameName(c.setup.repository, repo))?.repositories[0]?.repository
            : undefined;
        if (renamedTo !== undefined)
            return fail(this.ctx, EXIT.failure, "INTEGRATION_NOT_CONNECTED", T.notConnectedWhat(repo), T.renamedWhy(terminalSafe(renamedTo)), T.renamedFix, [this.cmd(T.accountCommands.disconnect(bot, renamedTo))]);
        // A CodeRabbit connection whose token ran out is still there to be ended and cleaned up.
        const found = connectionsOf(got.conns, bot, repo).filter((c) => bot === "coderabbit" || c.state !== "ended");
        const conn = found[0];
        // Two CodeRabbit connections can list one name (a repository moved between accounts). Which is meant can't be told, so neither is ended.
        if (bot === "coderabbit" && found.length > 1) {
            return fail(this.ctx, EXIT.failure, "INTEGRATION_NOT_CONNECTED", T.severalWhat(repo), T.severalWhy(found.map((c) => `${terminalSafe(c.githubAccount)} (connection ${c.id})`).join(", "), URLS.codeRabbitIntegration));
        }
        if (conn === undefined) {
            // Nothing live in THIS organization: nothing is deleted. The secret or the CodeRabbit connection could belong to a live connection of another
            // VibeCommit organization, which this list can't see. If an earlier run stopped halfway, what to check is the by-hand list.
            const byHand = bot === "copilot" ? got.setup.copilot.leftByHand : (got.repositorySetup?.leftByHand ?? got.setup.coderabbit.leftByHand);
            const code = fail(this.ctx, EXIT.failure, "INTEGRATION_NOT_CONNECTED", T.notConnectedWhat(repo), null);
            if (byHand.length > 0)
                say(this.ctx, ["", ...wrap(T.checkByHandLead, 2), ...byHand.flatMap((text, i) => wrap(T.step(i + 1, terminalSafe(text)), 4))]);
            return code;
        }
        const others = new Map(got.conns.filter((c) => c.bot === bot && c.id !== conn.id).map((c) => [c.id.toLowerCase(), c.repositories[0]?.repository ?? ""]));
        return await this.end(bot, repo, conn, got.setup, rerun, others);
    }
    /** End one connection, then clean up what it left on the other side. */
    async end(bot, repo, conn, listed, rerun, others) {
        const answer = await this.request("/review-connections/disconnect", { connection_id: conn.id, repository: repo });
        if (answer.kind === "refused") {
            return answer.error === "not_allowed" || answer.error === "not_found" || answer.error === "repository_not_on_connection"
                ? fail(this.ctx, EXIT.failure, "INTEGRATION_NOT_CONNECTED", T.notConnectedWhat(repo), answer.error === "not_allowed" ? T.notAllowedWhy : null)
                : this.refused(answer, rerun);
        }
        if (answer.kind !== "ok")
            return this.lostChange(answer, rerun);
        const status = answer.doc.status;
        const done = parseConnection(answer.doc.connection);
        const setup = parseSetup(answer.doc.setup);
        if (done === null || setup === null || (status !== "disconnected" && status !== "already_ended"))
            return this.lostChange({ kind: "failed" }, rerun);
        say(this.ctx, ["", ...line(status === "already_ended" ? T.alreadyEnded : T.disconnected(T.botName(bot), terminalSafe(conn.repositories.map((r) => r.repository).join(", "))))]);
        const left = [];
        if (bot === "copilot")
            left.push(...(await this.cleanUpCopilot(conn.repositories[0]?.repository ?? repo, setup)));
        // Also when it had ended already: what it left in CodeRabbit is still there, and only an entry marked with its id is deleted.
        else
            left.push(...(await this.cleanUpCodeRabbit(done.setup ?? conn.setup, listed, conn.githubAccount, conn.id, others)));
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
    /** The repository's CodeRabbit connection goes too, when the key is set; its Review scope is the person's either way. */
    async cleanUpCodeRabbit(own, listed, githubAccount, connectionId, others) {
        const key = this.ctx.env.CODERABBIT_API_KEY;
        const left = [...(own?.leftAfterDisconnect ?? listed.coderabbit.leftAfterDisconnect)];
        // Without the key, or when the connection couldn't be deleted: what to do by hand, not "run the command again" (nothing runs again for this).
        const byHand = [...(own?.leftByHand ?? listed.coderabbit.leftByHand)];
        if (typeof key !== "string" || key === "" || own === null)
            return byHand;
        const cr = codeRabbit(this.deps.fetch, codeRabbitBase(this.ctx.env), key);
        const account = githubAccount.toLowerCase();
        // Our token has ended already. The connection in CodeRabbit is deleted only when the key is confirmed to be for this account AND the connection is
        // marked as this one (its account and our connection's id). Otherwise nothing is deleted there, and the person is given the by-hand list.
        const me = await cr.me();
        if ((me.kind === "ok" ? accountOf(me.value) : null) !== account)
            return [T.disconnectKeyAccount(terminalSafe(githubAccount)), ...byHand];
        const found = await cr.find(own);
        if (found.kind !== "ok")
            return byHand;
        if (found.value.length === 0)
            return left;
        const ours = found.value.find((f) => f.mark !== null && f.mark.account === account && f.mark.connectionId === connectionId.toLowerCase());
        if (ours === undefined) {
            const name = terminalSafe(own.serverName);
            const marks = found.value.flatMap((f) => (f.mark === null ? [] : [f.mark]));
            const unmarked = found.value.some((f) => f.mark === null);
            const { holder, earlier, foreign } = sortMarks(marks, { name, shown: name, account, saved: own.repository, others });
            // Another listed connection's: nothing says to delete it, or to change its scope.
            if (holder !== null)
                return [T.disconnectInUse(name, terminalSafe(holder))];
            // Made by hand: the by-hand list, which holds the Review scope step, with the ones to leave named.
            if (unmarked)
                return [T.disconnectNotMarked(name), ...(foreign.length > 0 ? [T.coderabbitAlsoElsewhere(named(foreign))] : []), ...byHand];
            // This repository's under another id: only on the condition, and without the server's lines, which speak of deleting it.
            if (earlier.length > 0)
                return [T.disconnectEarlier(name, earlier.map((m) => m.connectionId).join(", "), URLS.codeRabbitIntegration)];
            // Another account's or repository's: left alone, with the Review scope step.
            return [T.disconnectMarkedElsewhere(name, named(foreign)), ...left];
        }
        const removed = await cr.remove(ours.id);
        if (removed.kind === "ok") {
            say(this.ctx, line(T.coderabbitDeleted));
            return left;
        }
        return byHand;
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