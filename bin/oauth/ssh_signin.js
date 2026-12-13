/**
 * Prove a GitHub account with an SSH key: ask the server for a one-time message, sign it with a key GitHub lists for that account, and get
 * the same one-time code the browser sign-in ends in.
 *
 * @provenance vibecommit-mcp POST /oauth/ssh/challenge and POST /oauth/ssh/complete — route contract, retyped from the release brief
 */
import { keysFor, signWith } from "./ssh_key.js";
import { CLIENT_ID } from "./token.js";
async function post(url, body, deps) {
    try {
        const res = await deps.fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(deps.timeoutMs),
            // A signature or a code goes only to the address discovery gave.
            redirect: "error",
        });
        const doc = ((await res.json()) ?? {});
        if (res.ok)
            return { kind: "ok", body: doc };
        return { kind: "refused", error: typeof doc.error === "string" ? doc.error : "" };
    }
    catch {
        return { kind: "none" };
    }
}
/** 32 random bytes in base64url. */
const NONCE = /^[A-Za-z0-9_-]{43}$/;
/**
 * Is this exactly the message this sign-in asked for? ⛔ ASKED BEFORE ANYTHING IS SIGNED. The server writes the message, and a signature is
 * good wherever its words are: every line must be ours, and the one line that can't be known (the expiry) may only be a time.
 */
export function isOurMessage(message, ours) {
    const head = [
        "vibecommit-sign-in-v1",
        `server: ${ours.issuer}`,
        `account: ${ours.login.toLowerCase()}`,
        `machine: ${ours.label}`,
        `attempt: ${ours.challenge}`,
        `nonce: ${ours.challengeId}`,
        "expires: ",
    ].join("\n");
    return message.startsWith(head) && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z\n$/.test(message.slice(head.length));
}
export async function signInWithKey(input) {
    const { label, cliVersion, hadTerminal } = input.machine;
    const asked = await post(input.endpoints.ssh_challenge_endpoint, { client_id: CLIENT_ID, login: input.login, code_challenge: input.challenge, machine: { label, cli_version: cliVersion, had_terminal: hadTerminal } }, input);
    if (asked.kind === "refused" && asked.error === "github_account_not_found")
        return { kind: "browser", why: "no-account" };
    if (asked.kind === "refused" && asked.error === "no_usable_keys")
        return { kind: "browser", why: "no-key" };
    if (asked.kind !== "ok")
        return { kind: "browser", why: "server" };
    const { challenge_id: challengeId, message, key_fingerprints: listed } = asked.body;
    // ⛔ The ID is one of the lines signed below. One that is not the server's own form could hold a line break, and so a line of its own.
    if (typeof challengeId !== "string" || !NONCE.test(challengeId) || typeof message !== "string" || !Array.isArray(listed))
        return { kind: "browser", why: "server" };
    if (!isOurMessage(message, { issuer: input.issuer, login: input.login, label, challenge: input.challenge, challengeId }))
        return { kind: "browser", why: "server" };
    const keys = await keysFor(listed.filter((one) => typeof one === "string"), { home: input.home, env: input.env, hosts: input.sshHosts });
    if (keys.length === 0)
        return { kind: "browser", why: "no-key" };
    const signed = await firstSignature(keys, message, input);
    if (signed === null)
        return { kind: "browser", why: "not-signed" };
    const done = await post(input.endpoints.ssh_complete_endpoint, { client_id: CLIENT_ID, challenge_id: challengeId, signature: signed.signature }, input);
    if (done.kind === "ok" && typeof done.body.code === "string" && typeof done.body.redirect_uri === "string" && done.body.iss === input.issuer) {
        return { kind: "code", code: done.body.code, redirectUri: done.body.redirect_uri };
    }
    if (done.kind === "refused" && done.error === "account_disabled")
        return { kind: "account-disabled" };
    // ⛔ NO SECOND KEY. The owner revoked a machine that signed in with this one, and trying the next would undo that without the owner. The
    // browser may sign in again, because a person approves it there.
    if (done.kind === "refused" && done.error === "machine_revoked")
        return { kind: "browser", why: "server", keyFingerprint: signed.key.fingerprint };
    return { kind: "browser", why: "server" };
}
/** The first key that signs, inside one wait for all of them: a locked key nobody unlocks must not use up another's time twice over. */
async function firstSignature(keys, message, input) {
    const endMs = performance.now() + input.keyWaitMs;
    input.onSigning();
    for (const key of keys) {
        const leftMs = endMs - performance.now();
        if (leftMs <= 0)
            return null;
        const signature = await signWith(key, message, { env: input.env, timeoutMs: leftMs, canAsk: input.canAsk });
        if (signature !== null)
            return { key, signature };
    }
    return null;
}
//# sourceMappingURL=ssh_signin.js.map