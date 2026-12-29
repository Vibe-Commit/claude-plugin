/**
 * The sign-in flow, and the refresh that keeps it alive.
 *
 * ```
 *   discover  ──►  PKCE + state  ──►  loopback listener on 127.0.0.1:0
 *       │                                      │
 *       │                          browser ────┘  code + state + iss
 *       ▼                                      ▼
 *   authorize URL  ─────────────────────►  exchange  ──►  session.json
 * ```
 *
 * Every step's failure is a NAMED outcome rather than an exception, because each
 * one wants a different fix line: an unreachable discovery document is "the
 * server is down", a denied grant is "you declined", and a malformed token
 * response is ours to fix, not the user's.
 *
 * Keeping a sign-in alive is `authorized.ts`, which `vibecommit mcp` loads without this file's browser and listener.
 */
import { spawn } from "node:child_process";
import { discover } from "./discovery.js";
import { listenForCallback } from "./loopback.js";
import { authorizedAccessToken, rotateUnderLock } from "./authorized.js";
import { generatePkce, generateState } from "./pkce.js";
import { mintUrl, requestMint } from "./mint.js";
import { scrubbedArguments } from "../mcp/scrub_call.js";
import { callTool } from "./read.js";
import { beginSignIn, saveSignIn } from "./session.js";
import { endSession } from "./end_session.js";
import { buildAuthorizeUrl, exchangeCode } from "./token.js";
export { authorizedAccessToken } from "./authorized.js";
/**
 * How long the browser round trip may take. It contains a full identity-provider
 * login — reading an email, a password manager, possibly a second factor — so
 * the bound is a human's attention span rather than a network budget. Five
 * minutes is long enough not to punish a slow login and short enough that an
 * abandoned attempt does not leave a listener bound for the rest of the session.
 */
export const SIGNIN_DEADLINE_MS = 5 * 60_000;
/** How long each HTTP step gets. Discovery and the code exchange are both fast. */
export const HTTP_TIMEOUT_MS = 10_000;
/**
 * Open a URL in the platform browser.
 *
 * Detached and with its streams discarded: the browser is not this process's
 * child in any meaningful sense, and leaving a pipe attached would keep the CLI
 * alive until the browser exits — which on a long-running browser is forever.
 * Returns false rather than throwing when there is nothing to open with, because
 * a headless machine is a perfectly ordinary place to run this and the URL
 * printed to the terminal is a complete fallback.
 */
export function openBrowser(url) {
    const command = process.platform === "darwin" ? "open" : process.platform === "win32" ? "start" : "xdg-open";
    try {
        const child = spawn(command, [url], { detached: true, stdio: "ignore" });
        // An ENOENT from `spawn` arrives asynchronously as an 'error' event, not as
        // a throw. Without this handler it becomes an unhandled exception on a
        // machine that simply has no `xdg-open` — a crash instead of a fallback.
        child.on("error", () => { });
        child.unref();
        return true;
    }
    catch {
        return false;
    }
}
/** Discovery's failure, flattened to the shape the caller renders. */
function noServer(d) {
    return { kind: "no-server", detail: d.kind === "unreachable" ? "unreachable" : d.detail };
}
/** A token-endpoint failure, flattened the same way. */
function fromToken(outcome) {
    if (outcome.kind === "denied")
        return { kind: "rejected", error: outcome.error };
    return outcome.kind === "unreachable" ? { kind: "unreachable" } : { kind: "malformed" };
}
/**
 * Run one sign-in, end to end.
 *
 * The listener is started BEFORE the browser is opened and closed in a
 * `finally`, so there is no window in which the redirect can arrive at a port
 * nobody is listening on, and no path on which a socket outlives the attempt.
 */
export async function signIn(deps) {
    const timeoutMs = deps.timeoutMs ?? HTTP_TIMEOUT_MS;
    const discovery = await discover(deps.mcpEndpoint, { fetch: deps.fetch, timeoutMs });
    if (discovery.kind !== "ok")
        return noServer(discovery);
    const { issuer, authorization_endpoint, token_endpoint, vibecommit_cli } = discovery.metadata;
    // Numbered before the browser opens: the wait below is where a newer sign-in can start and finish.
    const begun = await beginSignIn(deps.home);
    if (begun.kind === "busy")
        return { kind: "busy" };
    const pkce = generatePkce();
    const state = generateState();
    const loopback = await listenForCallback({
        expectedState: state,
        expectedIssuer: issuer,
        deadlineMs: deps.deadlineMs ?? SIGNIN_DEADLINE_MS,
        page: deps.page,
    });
    let callback;
    try {
        const url = buildAuthorizeUrl(authorization_endpoint, {
            challenge: pkce.challenge,
            state,
            redirectUri: loopback.redirectUri,
            ...(deps.orgId === undefined ? {} : { orgId: deps.orgId }),
        });
        const opened = deps.openBrowser(url);
        if (!opened && deps.fallbackOnNoBrowser === true)
            return { kind: "no-browser" };
        deps.onAuthorizeUrl(url, opened);
        callback = await loopback.result;
    }
    finally {
        loopback.close();
    }
    if (callback.kind === "timeout")
        return { kind: "timeout" };
    if (callback.kind === "denied")
        return { kind: "denied", error: callback.error };
    const exchanged = await exchangeCode(token_endpoint, {
        code: callback.code,
        codeVerifier: pkce.verifier,
        // Byte-identical to the one presented at authorize — the server compares
        // them and answers `invalid_grant` on any difference.
        redirectUri: loopback.redirectUri,
    }, { fetch: deps.fetch, timeoutMs, nowMs: deps.nowMs() });
    if (exchanged.kind !== "ok")
        return fromToken(exchanged);
    const session = { tokens: exchanged.tokens, issuer, tokenEndpoint: token_endpoint, attempt: begun.attempt };
    const saved = await saveSignIn(deps.home, session);
    if (saved.kind === "saved")
        return { kind: "ok", session };
    // Nobody will hold these tokens again, so end them on the server. Best effort: a server without the route has nothing to call.
    if (vibecommit_cli !== undefined) {
        await endSession(vibecommit_cli.revocation_endpoint, session.tokens.refresh, { fetch: deps.fetch, timeoutMs });
    }
    // Nothing was to be saved alongside it, so nothing could refuse.
    return saved.kind === "refused" ? { kind: "busy" } : saved;
}
/**
 * Call a read tool with the signed-in user's token: refresh ONCE, retry ONCE.
 *
 * The bound is STRUCTURAL rather than a counter — two `callTool` statements, no
 * loop — because "retry until it works" against an endpoint that keeps answering
 * 401 is how a client turns one expired token into a revoked family.
 *
 * The second attempt exists because a token can be fresh by the clock and
 * rejected anyway: a revoked family, a rotated signing key, or a machine whose
 * clock is simply wrong. Those look identical from here, and one retry after a
 * genuine rotation resolves all three or fails honestly.
 */
export async function readWithSession(mcpEndpoint, name, args, given) {
    const deps = { ...given, endpoint: mcpEndpoint };
    const first = await authorizedAccessToken(deps);
    if (first.kind !== "ok")
        return { kind: "not-authorized", authorized: first };
    // ⛔ Here and not in each command, so that no secret in a branch, a path or a typed word leaves the machine, whoever asks.
    const sent = scrubbedArguments(name, args);
    const outcome = await callTool(mcpEndpoint, first.access, name, sent, deps.read);
    if (outcome.kind !== "unauthorized")
        return outcome;
    const second = await rotateUnderLock(deps, first.refresh);
    if (second.kind !== "ok")
        return { kind: "not-authorized", authorized: second };
    return await callTool(mcpEndpoint, second.access, name, sent, deps.read);
}
/**
 * Buy this machine's ingest credential with the signed-in user's token —
 * `CR-226`. Refresh ONCE, retry ONCE, exactly `readWithSession`'s shape and for
 * the same reason: two statements and no loop, so a server that keeps refusing
 * cannot walk this client into a family revoke.
 *
 * ⚠ `wrong-client` is retried alongside `unauthorized`, and that is not a
 * convenience. A session signed in before the server began stamping a client
 * claim holds an access token without one, which the mint route refuses; the
 * refresh grant re-issues it WITH the claim, because the claim comes from the
 * family's row. Without this, every CLI signed in before the route shipped would
 * be refused its first mint for up to fifteen minutes.
 *
 * ⚠ Both retried outcomes are refusals that happen BEFORE the server writes, so
 * retrying cannot mint twice.
 */
export async function mintWithSession(mcpEndpoint, label, given) {
    const deps = { ...given, endpoint: mcpEndpoint };
    const endpoint = mintUrl(mcpEndpoint);
    const first = await authorizedAccessToken(deps);
    if (first.kind !== "ok")
        return { kind: "not-authorized", authorized: first };
    const outcome = await requestMint(endpoint, first.access, label, deps.mint);
    if (outcome.kind !== "unauthorized" && outcome.kind !== "wrong-client")
        return outcome;
    const second = await rotateUnderLock(deps, first.refresh);
    if (second.kind !== "ok")
        return { kind: "not-authorized", authorized: second };
    return await requestMint(endpoint, second.access, label, deps.mint);
}
//# sourceMappingURL=signin.js.map