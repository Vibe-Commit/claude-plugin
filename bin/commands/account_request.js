/** Asking the account routes (`oauth/account.ts`) from a command, and saying why there was no answer. */
import { SIGNIN } from "../copy/index.js";
import { ACCOUNT } from "../copy/account.js";
import { isAffirmative } from "../consent.js";
import { EXIT } from "../exit.js";
import { channelCommand, signInCommandFor } from "../install.js";
import { askAccount } from "../oauth/account.js";
import { mcpUrl } from "../oauth/discovery.js";
import { HTTP_TIMEOUT_MS } from "../oauth/signin.js";
import { renderErrorBlock } from "../term.js";
import { writeLines } from "./context.js";
/** It never throws: a command that only asks, and one that has already changed something, both go on with what they know. */
export async function requestAccount(ctx, deps, route, body, also) {
    const endpoint = mcpUrl(ctx.env);
    if (endpoint === null)
        return { kind: "unreachable" };
    try {
        return await askAccount({ home: ctx.home, endpoint, fetch: deps.fetch, nowMs: () => ctx.now().getTime(), timeoutMs: deps.timeoutMs ?? HTTP_TIMEOUT_MS }, route, body, also);
    }
    catch {
        // The sign-in was renewed on the way and could not be saved.
        return { kind: "failed" };
    }
}
/** A failure block on stderr. Each fix is a command, printed as this install runs it. */
export function failAccount(ctx, exit, code, what, why, fixLabel, fixes = []) {
    const commands = fixes.map((fix) => channelCommand(ctx.env, ctx.selfPath, fix));
    writeLines(ctx.stderr, renderErrorBlock({ kind: "bad", code, what, why: why === null ? [] : [why], ...(fixLabel === undefined ? {} : { fixLabel, fixes: commands }) }, ctx.colour));
    return exit;
}
/**
 * Why the server gave no usable answer, and the exit code for it. `rerun` is the command to run again; `changes`: it was asked to change
 * something, so an answer that was lost does not mean that nothing happened.
 */
export function noAnswer(ctx, answer, rerun, changes, signInCommand) {
    const fail = (exit, code, what, why, fixLabel, fixes) => failAccount(ctx, exit, code, what, why, fixLabel, fixes);
    const lost = changes ? ACCOUNT.unreachableWhy : null;
    if (answer.kind === "unreachable")
        return fail(EXIT.failure, "RECORD_SERVICE_UNREACHABLE", ACCOUNT.unreachableWhat, lost, ACCOUNT.againFix, [rerun]);
    if (answer.kind !== "not-authorized")
        return fail(EXIT.failure, "RECORD_SERVICE_ERROR", ACCOUNT.failedWhat, lost, ACCOUNT.againFix, [rerun]);
    const { authorized } = answer;
    const signIn = signInCommand ?? signInCommandFor(ctx.env, ctx.selfPath);
    switch (authorized.kind) {
        case "no-session":
            return fail(EXIT.notConnected, "NOT_SIGNED_IN", ACCOUNT.signedOutWhat, ACCOUNT.signedOutWhy, ACCOUNT.signInFix, [signIn]);
        case "expired":
            if (authorized.machineRevoked === true)
                return fail(EXIT.notConnected, "MACHINE_REVOKED", ACCOUNT.revokedWhat, ACCOUNT.revokedWhy);
            if (authorized.error === "sign_in_again")
                return fail(EXIT.notConnected, "SIGNIN_ENDED", ACCOUNT.olderWhat, ACCOUNT.olderWhy, ACCOUNT.signInFix, [signIn]);
            return fail(EXIT.notConnected, "SIGNIN_ENDED", ACCOUNT.endedWhat, ACCOUNT.endedWhy, ACCOUNT.signInFix, [signIn]);
        case "busy":
            return fail(EXIT.failure, "SIGNIN_BUSY", SIGNIN.busyWhat, null, SIGNIN.busyFix, [rerun]);
        case "unreachable":
        case "malformed":
            // Renewing the sign-in came first, so the request was never sent.
            return fail(EXIT.failure, "RECORD_SERVICE_UNREACHABLE", ACCOUNT.unreachableWhat, null, ACCOUNT.againFix, [rerun]);
    }
}
/** A yes, at a terminal. Ctrl+C is a no. */
export async function saysYes(ctx, question) {
    try {
        return isAffirmative(await ctx.ask(`  ${question}`));
    }
    catch {
        writeLines(ctx.stdout, [""]);
        return false;
    }
}
//# sourceMappingURL=account_request.js.map