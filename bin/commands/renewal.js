/**
 * Is this machine's sign-in to be made again, though its upload credential works? `connect` asks before it decides there is nothing to do.
 * A renewal replaces both credentials, so they always belong to one machine record.
 */
import { sameLogin } from "../github_login.js";
import { cliServerOf } from "../oauth/cli_signin.js";
import { authorizedAccessToken } from "../oauth/authorized.js";
import { discover, mcpUrl } from "../oauth/discovery.js";
import { loadSession } from "../oauth/session.js";
import { HTTP_TIMEOUT_MS } from "../oauth/signin.js";
import { recordedAccount } from "../upload_account.js";
import { readingEndsAtMs, RENEW_WITHIN_MS } from "../reading_end.js";
import { signedInAccount } from "./sign_in.js";
export function namesAnother(home, github) {
    const now = signedInAccount(home);
    return now === null || !sameLogin(now, github);
}
export async function renewalDue(ctx, input) {
    const endpoint = mcpUrl(ctx.env);
    if (endpoint === null)
        return false;
    const due = input.asked || twoAccounts(ctx.home) || (input.github !== null && namesAnother(ctx.home, input.github)) || (await readingIsOver(ctx, endpoint, input.fetch));
    if (!due)
        return false;
    // A server with no sign-in for the CLI records no machines either, so every sign-in there would look old on every run.
    const found = await discover(endpoint, { fetch: input.fetch, timeoutMs: HTTP_TIMEOUT_MS });
    return found.kind === "ok" && cliServerOf(found.metadata) !== null;
}
/**
 * Do the two credentials belong to two accounts? A pasted credential of another account leaves that, and so does a sign-in that died
 * between its two saves. Each half works by itself, so nothing else would notice that this machine uploads to one account and reads another.
 */
function twoAccounts(home) {
    const load = loadSession(home);
    const reads = load.kind === "ok" ? load.session.account : undefined;
    const uploads = recordedAccount(home);
    return reads !== undefined && uploads !== null && !sameLogin(reads, uploads);
}
async function readingIsOver(ctx, endpoint, fetch) {
    const load = loadSession(ctx.home);
    // Signed in before machines were recorded, or never: this machine can upload and can't read.
    if (load.kind !== "ok" || load.session.machineId === undefined)
        return true;
    const ends = readingEndsAtMs(ctx.home);
    if (ends !== null && ends - ctx.now().getTime() < RENEW_WITHIN_MS)
        return true;
    const authorized = await authorizedAccessToken({ home: ctx.home, endpoint, fetch, nowMs: () => ctx.now().getTime() });
    // Only an answer that says so ends it. A server that can't be reached says nothing about the sign-in.
    return authorized.kind === "expired" || authorized.kind === "no-session";
}
//# sourceMappingURL=renewal.js.map