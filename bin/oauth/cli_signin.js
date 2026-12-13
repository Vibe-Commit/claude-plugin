/**
 * The CLI's own two ways to sign in, up to the moment somebody is signed in: an SSH key on this machine, or GitHub in the browser. Both end
 * in the same one-time code, and so in the same `Approved`.
 *
 * ⛔ NOTHING IS SAVED HERE. What comes back is in memory until the caller has checked the account, and a caller that does not keep it ends
 * it on the server (`endSession`).
 */
import { endSession } from "./end_session.js";
import { renderPage } from "./local_page.js";
import { listenForCallback } from "./loopback.js";
import { generatePkce, generateState } from "./pkce.js";
import { signInWithKey } from "./ssh_signin.js";
import { buildAuthorizeUrl, exchangeCode } from "./token.js";
/** Null when the server has no sign-in of its own for the CLI, and the website's is used, as before. */
export function cliServerOf(metadata) {
    const { issuer, token_endpoint: tokenEndpoint, vibecommit_cli: endpoints } = metadata;
    return endpoints === undefined ? null : { issuer, tokenEndpoint, endpoints };
}
async function exchange(server, input, net) {
    const answer = await exchangeCode(server.tokenEndpoint, input, { fetch: net.fetch, timeoutMs: net.timeoutMs, nowMs: net.nowMs() });
    if (answer.kind === "denied")
        return { kind: "rejected", error: answer.error };
    if (answer.kind !== "ok")
        return { kind: answer.kind };
    if (answer.signedInAs === undefined) {
        // Tokens with nobody's name on them can't be checked against the account that was asked for, so they are not kept.
        await endSession(server.endpoints.revocation_endpoint, answer.tokens.refresh, net);
        return { kind: "malformed" };
    }
    return { kind: "approved", approved: { tokens: answer.tokens, ...answer.signedInAs } };
}
export async function approveWithKey(server, input, net) {
    const pkce = generatePkce();
    const signed = await signInWithKey({ ...input, issuer: server.issuer, endpoints: server.endpoints, challenge: pkce.challenge, fetch: net.fetch, timeoutMs: net.timeoutMs });
    if (signed.kind !== "code")
        return signed;
    const exchanged = await exchange(server, { code: signed.code, codeVerifier: pkce.verifier, redirectUri: signed.redirectUri }, net);
    return exchanged.kind === "approved" ? exchanged : { kind: "browser", why: "server" };
}
export async function approveInBrowser(server, input, net) {
    const pkce = generatePkce();
    const state = generateState();
    const loopback = await listenForCallback({
        expectedState: state,
        expectedIssuer: server.issuer,
        deadlineMs: input.deadlineMs,
        page: { done: "", refused: input.notOurs },
        hold: true,
    });
    let shown = false;
    try {
        const { label, cliVersion, hadTerminal } = input.machine;
        const url = buildAuthorizeUrl(server.endpoints.authorization_endpoint, {
            challenge: pkce.challenge,
            state,
            redirectUri: loopback.redirectUri,
            extra: {
                machine_label: label,
                cli_version: cliVersion,
                had_terminal: String(hadTerminal),
                ...(input.login === null ? {} : { login: input.login }),
                ...(input.keyFingerprint === null ? {} : { key_fingerprint: input.keyFingerprint }),
            },
        });
        if (!input.openBrowser(url))
            return { kind: "no-browser" };
        input.onUrl(url);
        const callback = await loopback.result;
        if (callback.kind === "timeout")
            return { kind: "timeout" };
        if (callback.kind === "denied")
            return callback;
        const exchanged = await exchange(server, { code: callback.code, codeVerifier: pkce.verifier, redirectUri: loopback.redirectUri }, net);
        if (exchanged.kind !== "approved")
            return exchanged;
        shown = true;
        return { ...exchanged, show: (page) => loopback.answer(renderPage(page)) };
    }
    finally {
        if (!shown)
            await loopback.answer(renderPage(input.failed));
    }
}
//# sourceMappingURL=cli_signin.js.map