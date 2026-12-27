/**
 * Sign this machine in through GitHub: what `connect` and `auth` do on a server with the CLI's own sign-in.
 *
 * ```
 *   which account ─► SSH key ─► approved ─► right account? ─► the person says yes ─► credential ─► save both ─► end the old pair
 *                      └─► browser ──┘
 * ```
 *
 *  - ⛔ NOTHING IS SAVED BEFORE THE YES, and every way out before the save ends the new sign-in on the server: nobody holds it any more.
 *  - The read sign-in and the upload credential are always from one sign-in, so one machine record on the server ends both.
 *  - Where nobody can be asked, running the command was the yes. The browser is then handed to a process of its own (`background_sign_in.ts`),
 *    because an agent stops waiting for a command long before a person has found their second factor.
 */
import { hostname as osHostname } from "node:os";
import { isAffirmative } from "../consent.js";
import { AUTH, COMMANDS, CONNECT, SIGNIN } from "../copy/index.js";
import { LOCAL } from "../copy/local.js";
import { GITHUB_SIGNIN, NOTICE } from "../copy/sign_in.js";
import { envTokenSet, loadCredential } from "../credential.js";
import { loadedFingerprints, metaFor, recordCredentialMeta } from "../credential_meta.js";
import { gitRemoteUrl } from "../git.js";
import { findGithubAccount, sshHostOf } from "../github_account.js";
import { isGithubLogin, sameLogin } from "../github_login.js";
import { channelCommand, signInAsCommandFor } from "../install.js";
import { approveInBrowser, approveWithKey } from "../oauth/cli_signin.js";
import { endSession } from "../oauth/end_session.js";
import { renderPage, showPage } from "../oauth/local_page.js";
import { machineLabel, mintUrl, requestMint } from "../oauth/mint.js";
import { retireCredential, selfRevokeOutcome } from "../oauth/retire.js";
import { beginSignIn, loadSession, saveSignIn } from "../oauth/session.js";
import { HTTP_TIMEOUT_MS, SIGNIN_DEADLINE_MS } from "../oauth/signin.js";
import { credentialFingerprint } from "../post.js";
import { noticeLines } from "./notice.js";
import { paint, renderErrorBlock, wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { recordedAccount, recordedSince } from "../upload_account.js";
import { CLIENT_VERSION } from "../version.js";
import { forgetOldAccount, printSwitch } from "./account_switch.js";
import { mintWhy } from "./browser_credential.js";
import { writeLines } from "./context.js";
import { connectMintBlock, mintCode, saveForAccount, savedChoicesLines, withMintTail } from "./finish_mint.js";
/** How long a person has to unlock or touch an SSH key. An agent's command has 90 seconds in all, so there the key gets less. */
const KEY_WAIT_MS = { asked: 60_000, unasked: 30_000 };
/**
 * The account this machine is signed in to, when anything here can say. ⛔ The record of the uploads first: every save writes it, a pasted
 * credential's too, and writes it before anything else. So where the two credentials belong to two accounts, it has the later choice.
 */
export function signedInAccount(home) {
    const recorded = recordedAccount(home);
    if (recorded !== null)
        return recorded;
    const session = loadSession(home);
    if (session.kind === "ok" && session.session.account !== undefined)
        return session.session.account;
    const load = loadCredential({ env: {}, home });
    const account = load.kind === "ok" ? (metaFor(home, credentialFingerprint(load.credential))?.account ?? null) : null;
    return account !== null && isGithubLogin(account) ? account : null;
}
const FAILED = { kind: "failed" };
const DECLINED = { kind: "declined" };
const netOf = (ctx, deps) => ({
    fetch: deps.fetch ?? fetch,
    timeoutMs: HTTP_TIMEOUT_MS,
    nowMs: () => ctx.now().getTime(),
});
function fail(ctx, connectPath, block) {
    writeLines(ctx.stderr, ["", ...renderErrorBlock({ kind: "bad", ...block, why: [...block.why, ...savedChoicesLines(connectPath)] }, ctx.colour)]);
    return FAILED;
}
/** Null: Ctrl+C, which is a no. */
async function ask(ctx, question) {
    try {
        return await ctx.ask(question);
    }
    catch {
        return null;
    }
}
const askYes = async (ctx, question) => isAffirmative((await ask(ctx, `  ${question} ${paint(ctx.colour, "muted", CONNECT.consentAnswers)} `)) ?? "");
/** The account to sign in as, typed or confirmed. `undefined`: Ctrl+C, or nothing usable after three tries. */
async function askAccount(ctx, found) {
    for (let tries = 0; tries < 3; tries += 1) {
        const typed = await ask(ctx, `  ${GITHUB_SIGNIN.accountPrompt(found)}`);
        if (typed === null)
            return undefined;
        const login = typed.trim().replace(/^@/, "");
        if (login === "")
            return found;
        if (isGithubLogin(login))
            return login;
        writeLines(ctx.stdout, wrap(GITHUB_SIGNIN.notALogin, 2));
    }
    return undefined;
}
export async function signInThroughGithub(ctx, input, deps) {
    const person = canAsk(ctx);
    const saved = loadSession(ctx.home);
    const firstTime = saved.kind !== "ok" || saved.session.machineId === undefined;
    if (person && firstTime && input.noticeShown !== true) {
        writeLines(ctx.stdout, ["", ...noticeLines(ctx.colour), ""]);
        if (!(await askYes(ctx, CONNECT.consentPrompt))) {
            writeLines(ctx.stdout, ["", ...wrap(GITHUB_SIGNIN.notAgreed, 2)]);
            return DECLINED;
        }
    }
    const found = await findGithubAccount({ named: input.github ?? null, signedIn: signedInAccount(ctx.home), cwd: ctx.cwd, env: ctx.env });
    let account = found?.login ?? null;
    let mustMatch = found?.source === "flag" || found?.source === "signed-in";
    if (person && !mustMatch) {
        const typed = await askAccount(ctx, account);
        if (typed === undefined) {
            writeLines(ctx.stdout, ["", ...wrap(GITHUB_SIGNIN.notAgreed, 2)]);
            return DECLINED;
        }
        mustMatch = typed !== null && typed !== account;
        account = typed;
    }
    // Numbered before anything waits: from here on a newer sign-in can start and finish first, and then it is the one that stays.
    const begun = await beginSignIn(ctx.home);
    if (begun.kind === "busy")
        return fail(ctx, input.connectPath, { code: "SIGNIN_BUSY", what: SIGNIN.busyWhat, why: [SIGNIN.busyWhy], fixLabel: SIGNIN.busyFix, fixes: [input.rerun] });
    const machine = { label: machineLabel((deps.hostname ?? osHostname)()), cliVersion: CLIENT_VERSION, hadTerminal: person };
    const job = (keyFingerprint) => ({
        server: input.server,
        endpoint: input.endpoint,
        attempt: begun.attempt,
        machine,
        account,
        mustMatch,
        keyFingerprint,
        firstTime,
        rerun: input.rerun,
        endsAtMs: ctx.now().getTime() + (deps.deadlineMs ?? SIGNIN_DEADLINE_MS),
    });
    let keyFingerprint = null;
    if (account !== null) {
        const login = account;
        const alias = sshHostOf(gitRemoteUrl(ctx.cwd) ?? "");
        const key = await approveWithKey(input.server, {
            login,
            machine,
            home: ctx.home,
            env: ctx.env,
            sshHosts: [...new Set(["github.com", ...(alias === null ? [] : [alias])])],
            canAsk: person,
            keyWaitMs: deps.keyWaitMs ?? (person ? KEY_WAIT_MS.asked : KEY_WAIT_MS.unasked),
            onSigning: () => writeLines(ctx.stdout, ["", ...wrap(GITHUB_SIGNIN.withKey(login), 2), ...(person ? wrap(GITHUB_SIGNIN.unlockKey, 2) : [])]),
        }, netOf(ctx, deps));
        if (key.kind === "approved")
            return await finish(ctx, job(null), key.approved, null, input, deps);
        if (key.kind === "account-disabled")
            return disabled(ctx, input.connectPath);
        keyFingerprint = key.keyFingerprint ?? null;
        const why = {
            "no-account": GITHUB_SIGNIN.noAccount(login),
            "no-key": GITHUB_SIGNIN.noKey(login),
            "not-signed": GITHUB_SIGNIN.notSigned,
            server: GITHUB_SIGNIN.keyFailed,
        }[key.why];
        writeLines(ctx.stdout, ["", ...wrap(keyFingerprint === null ? why : GITHUB_SIGNIN.machineRevoked, 2)]);
        // Nobody has that name, so GitHub is not asked for it either.
        if (key.why === "no-account" && !mustMatch)
            account = null;
    }
    if (input.openBrowser === null)
        return noWayIn(ctx, input, account);
    if (!person) {
        const { signInInBackground } = await import("./background_sign_in.js");
        return await signInInBackground(ctx, job(keyFingerprint), deps);
    }
    return await signInInBrowser(ctx, job(keyFingerprint), input, deps, (url) => {
        writeLines(ctx.stdout, ["", ...wrap(GITHUB_SIGNIN.opening, 2), `  ${paint(ctx.colour, "accent", url)}`, ...wrap(GITHUB_SIGNIN.waiting, 2)]);
    });
}
function disabled(ctx, connectPath) {
    return fail(ctx, connectPath, { code: "SIGNIN_ACCOUNT_DISABLED", what: GITHUB_SIGNIN.disabledWhat, why: [GITHUB_SIGNIN.disabledWhy] });
}
function noWayIn(ctx, input, account) {
    // With no account there was no key to look for, so the first thing missing is the name.
    const unnamed = account === null;
    return fail(ctx, input.connectPath, {
        code: "SIGNIN_NO_WAY_IN",
        what: GITHUB_SIGNIN.noWayInWhat,
        why: unnamed ? [GITHUB_SIGNIN.noAccountFound] : [GITHUB_SIGNIN.noWayInForwardFix],
        fixLabel: unnamed ? GITHUB_SIGNIN.nameAccountFix : GITHUB_SIGNIN.noWayInKeyFix,
        fixes: [unnamed ? signInAsCommandFor(ctx.env, ctx.selfPath, COMMANDS.accountShape) : input.rerun],
    });
}
const FAILED_PAGE = { title: GITHUB_SIGNIN.pageFailedTitle, lines: [GITHUB_SIGNIN.pageFailed], links: [] };
/** What the browser is told once the account is known. The notice is on the first one only: a renewal agreed to it long ago. */
const accountPage = (job, approved, line) => ({
    title: GITHUB_SIGNIN.pageTitle(approved.account),
    lines: [line, ...(job.firstTime ? NOTICE.lines : [])],
    links: job.firstTime ? NOTICE.links : [],
});
/** The browser half, from the address to the save. Runs where the listener is: this process, or the background one. */
export async function signInInBrowser(ctx, job, input, deps, onUrl) {
    const open = input.openBrowser;
    if (open === null)
        return noWayIn(ctx, { connectPath: input.connectPath, rerun: job.rerun }, job.account);
    const outcome = await approveInBrowser(job.server, {
        login: job.account,
        machine: job.machine,
        keyFingerprint: job.keyFingerprint,
        deadlineMs: Math.max(1, job.endsAtMs - ctx.now().getTime()),
        openBrowser: open,
        onUrl,
        failed: FAILED_PAGE,
        notOurs: SIGNIN.browserRefused,
    }, netOf(ctx, deps));
    if (outcome.kind === "approved")
        return await finish(ctx, job, outcome.approved, outcome.show, input, deps);
    return browserFailed(ctx, job, outcome, input.connectPath);
}
function browserFailed(ctx, job, outcome, connectPath) {
    const again = (code, what, why, fixLabel) => fail(ctx, connectPath, { code, what, why: [withMintTail(why)], fixLabel, fixes: [job.rerun] });
    switch (outcome.kind) {
        case "no-browser":
            return noWayIn(ctx, { connectPath, rerun: job.rerun }, job.account);
        case "timeout":
            return again("SIGNIN_TIMED_OUT", SIGNIN.timeoutWhat, SIGNIN.timeoutWhy, SIGNIN.timeoutFix);
        case "denied":
            if (outcome.error === "account_disabled")
                return disabled(ctx, connectPath);
            if (outcome.error === "access_denied")
                return again("SIGNIN_DENIED", SIGNIN.deniedWhat, GITHUB_SIGNIN.deniedWhy, SIGNIN.deniedFix);
            return again("SIGNIN_UNREACHABLE", SIGNIN.unreachableWhat, GITHUB_SIGNIN.serverErrorWhy, SIGNIN.deniedFix);
        case "rejected":
            return again("SIGNIN_CLIENT_REFUSED", SIGNIN.rejectedWhat, SIGNIN.rejectedWhy, SIGNIN.deniedFix);
        case "unreachable":
            return again("SIGNIN_UNREACHABLE", SIGNIN.unreachableWhat, SIGNIN.unreachableWhy, SIGNIN.unreachableFix);
        case "malformed":
            return again("SIGNIN_ANSWER_UNUSABLE", SIGNIN.malformedWhat, SIGNIN.malformedWhy, SIGNIN.deniedFix);
    }
}
/** Everything after somebody is approved. `show` answers the browser that is waiting for a page, when there is one. */
async function finish(ctx, job, approved, show, input, deps) {
    const net = netOf(ctx, deps);
    const command = (text) => channelCommand(ctx.env, ctx.selfPath, text);
    const end = () => endSession(job.server.endpoints.revocation_endpoint, approved.tokens.refresh, net);
    if (job.mustMatch && job.account !== null && !sameLogin(approved.account, job.account)) {
        await end();
        await show?.({ ...FAILED_PAGE, lines: [GITHUB_SIGNIN.wrongAccountWhat(approved.account, job.account), GITHUB_SIGNIN.pageFailed] });
        return fail(ctx, input.connectPath, {
            code: "SIGNIN_WRONG_ACCOUNT",
            what: GITHUB_SIGNIN.wrongAccountWhat(approved.account, job.account),
            why: [GITHUB_SIGNIN.wrongAccountWhy],
            fixLabel: GITHUB_SIGNIN.wrongAccountFix,
            fixes: [job.rerun, signInAsCommandFor(ctx.env, ctx.selfPath, approved.account)],
        });
    }
    if (canAsk(ctx)) {
        await show?.(accountPage(job, approved, GITHUB_SIGNIN.pageBackToTerminal));
        // `g` asks its own question, after it has shown what this account captures.
        if (input.hold === undefined) {
            writeLines(ctx.stdout, [""]);
            if (!(await askYes(ctx, GITHUB_SIGNIN.confirm(approved.account)))) {
                writeLines(ctx.stdout, ["", ...wrap((await end()) ? GITHUB_SIGNIN.declined : GITHUB_SIGNIN.declinedNotEnded(command(COMMANDS.machines)), 2)]);
                return DECLINED;
            }
        }
    }
    const minted = await requestMint(mintUrl(job.endpoint), approved.tokens.access, job.machine.label, net);
    if (minted.kind !== "ok") {
        await end();
        if (!canAsk(ctx))
            await show?.(FAILED_PAGE);
        const block = input.connectPath === undefined ? null : connectMintBlock(minted, input.connectPath, job.endpoint, ctx.now(), AUTH.mintFailedWhatDevice);
        if (block === null)
            return fail(ctx, input.connectPath, { code: mintCode(minted), what: AUTH.mintFailedWhatDevice, why: [withMintTail(mintWhy(minted))], fixLabel: SIGNIN.deniedFix, fixes: [job.rerun] });
        writeLines(ctx.stderr, ["", ...renderErrorBlock(block, ctx.colour)]);
        return FAILED;
    }
    const { credential, facts } = minted;
    const session = {
        tokens: approved.tokens,
        issuer: job.server.issuer,
        tokenEndpoint: job.server.tokenEndpoint,
        attempt: job.attempt,
        account: approved.account,
        machineId: approved.machineId,
        uploadCredential: credentialFingerprint(credential),
        signedInAtMs: net.nowMs(),
    };
    const meta = () => void recordCredentialMeta(ctx.home, credentialFingerprint(credential), { expires_at: facts.expiresAt, credential_id: facts.credentialId, org_id: null, account: approved.account, seen_at: ctx.now().toISOString() }, loadedFingerprints(ctx.home, ctx.env));
    if (input.hold !== undefined) {
        if (!input.hold.record(credential, job.endpoint))
            return { kind: "unrecorded", revoked: await end() };
        meta();
        writeLines(ctx.stdout, ["", ...wrap(GITHUB_SIGNIN.held(approved.account), 2)]);
        const save = async (alongside) => {
            const kept = await saveSignIn(ctx.home, session, alongside);
            if (kept.kind !== "saved")
                return "not-saved";
            // `g` is offered only where there is no upload credential, so an earlier read sign-in is all there can be to end.
            await endReplaced(job, { session: kept.replaced, credential: null }, credential, false, net);
            return "saved";
        };
        return { kind: "held", credential, signIn: { save, end } };
    }
    const before = { account: signedInAccount(ctx.home), sinceMs: recordedSince(ctx.home) };
    const replaced = { credential: null };
    const saved = await saveSignIn(ctx.home, session, () => {
        // ⛔ The pair on disk NOW, under the lock: another sign-in may have been saved since this one began, and nobody else would end it.
        const load = loadCredential({ env: {}, home: ctx.home });
        replaced.credential = load.kind === "ok" ? load.credential : null;
        saveForAccount(ctx, credential, approved.account, input.prior);
        return true;
    });
    if (saved.kind !== "saved") {
        await end();
        if (!canAsk(ctx))
            await show?.(FAILED_PAGE);
        if (saved.kind === "busy")
            return fail(ctx, input.connectPath, { code: "SIGNIN_BUSY", what: SIGNIN.busyWhat, why: [SIGNIN.busyWhy], fixLabel: SIGNIN.busyFix, fixes: [job.rerun] });
        if (saved.kind === "mode-changed") {
            writeLines(ctx.stderr, ["", ...wrap(LOCAL.switchedMeanwhile, 2)]);
            return FAILED;
        }
        // This machine IS signed in, by the sign-in that started later. The caller goes on with that one.
        writeLines(ctx.stdout, ["", ...wrap(SIGNIN.superseded, 2)]);
        const load = loadCredential({ env: {}, home: ctx.home });
        return load.kind === "ok" ? { kind: "saved", credential: load.credential } : FAILED;
    }
    meta();
    const switched = before.account !== null && !sameLogin(before.account, approved.account);
    if (switched)
        forgetOldAccount(ctx.home);
    const earlier = await endReplaced(job, { session: saved.replaced, credential: replaced.credential }, credential, switched, net);
    writeLines(ctx.stdout, [
        "",
        ...renderErrorBlock({
            kind: "ok",
            what: GITHUB_SIGNIN.signedIn(approved.account),
            why: [
                ...(approved.newAccount ? [GITHUB_SIGNIN.newAccount] : []),
                ...(earlier === "ended" ? [] : [earlier === "other-server" ? GITHUB_SIGNIN.otherServer : GITHUB_SIGNIN.earlierNotEnded(command(COMMANDS.machines))]),
                ...(envTokenSet(ctx.env) ? [GITHUB_SIGNIN.envTokenUploads] : []),
            ],
        }, ctx.colour),
        // A person confirmed the account a moment ago. An agent's run chose it, so it says how to put a wrong one right.
        ...(canAsk(ctx) ? [] : wrap(GITHUB_SIGNIN.otherAccount(signInAsCommandFor(ctx.env, ctx.selfPath, COMMANDS.accountShape)), 4)),
    ]);
    if (switched && before.account !== null)
        printSwitch(ctx, { was: before.account, now: approved.account, sinceMs: before.sinceMs });
    const done = accountPage(job, approved, GITHUB_SIGNIN.pageSignedIn);
    if (show !== null) {
        if (!canAsk(ctx))
            await show(done);
    }
    else if (job.firstTime && input.openBrowser !== null) {
        await showPage(renderPage(done), input.openBrowser);
    }
    return { kind: "saved", credential, signedInAs: { account: approved.account, machineId: approved.machineId } };
}
/**
 * End the pair this sign-in replaced. The upload credential first: ended after its machine, it would read "revoked" on the website, not
 * "replaced". `not-ended`: the server did not say both are over.
 */
async function endReplaced(job, old, replacement, switched, net) {
    // ⛔ A credential goes only to the server that made it, and the sign-in beside it is what says which that is.
    if (old.session !== null && old.session.issuer !== job.server.issuer)
        return "other-server";
    let credentialEnded = old.credential === null;
    if (old.credential !== null) {
        // The new credential may retire the old one of the same account. One of another account ends itself.
        credentialEnded = !switched && (await retireCredential(job.endpoint, replacement, old.credential, net)).kind === "retired";
        if (!credentialEnded)
            credentialEnded = ["retired", "gone"].includes((await selfRevokeOutcome(job.endpoint, old.credential, net)).kind);
    }
    if (old.session === null)
        return credentialEnded ? "ended" : "not-ended";
    const sessionEnded = await endSession(job.server.endpoints.revocation_endpoint, old.session.tokens.refresh, net);
    // Ending a machine ends its upload credential too, whatever the credential's own route said.
    return sessionEnded && (credentialEnded || old.session.machineId !== undefined) ? "ended" : "not-ended";
}
//# sourceMappingURL=sign_in.js.map