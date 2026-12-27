/**
 * The signed-in session on disk — the human lane's persistence.
 *
 * Lands in `~/.vibecommit/session.json` and therefore inherits the two checks
 * `credential.ts`'s `readSecretFile` makes: the DIRECTORY must not be writable
 * by group or other (`/cso` finding 3 — a writable `~/.vibecommit` lets a second
 * local account unlink the file and drop in its own), and the FILE must not be
 * readable by group or other, checked with `lstat` so a symlink cannot report
 * its target's mode instead.
 *
 * ## What is stored, and what deliberately is not
 *
 * The refresh token, the access token, the access token's expiry as an epoch
 * millisecond, and the two discovered endpoints. **Not** the code verifier or
 * the `state` — both are per-attempt secrets that die with the sign-in that
 * minted them, and a verifier surviving on disk would let a stolen code be
 * exchanged later by whoever could read the file.
 *
 * The endpoints are cached because a read verb that re-ran discovery on every
 * invocation would put two network round trips in front of every command, and
 * because the ISSUER is the value RFC 9207's `iss` check compares against — so
 * it has to be the one this session was established with, not whatever the
 * server says today.
 */
import { chmodSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { writeFileAtomic } from "../atomic_write.js";
import { isGithubLogin } from "../github_login.js";
import { AccessToken, RefreshToken, isAccessTokenShape, isRefreshTokenShape, readSecretFile, } from "../credential.js";
import { modeChanged } from "../mode.js";
import { rootDir, sessionPath, signInAttemptPath, stateDir } from "../paths.js";
import { withRefreshLock } from "./lock.js";
import { EXPIRY_SKEW_MS } from "./token.js";
/** Has the access token expired, allowing for the refresh margin? */
export function isFresh(session, nowMs) {
    return session.tokens.expiresAtMs - EXPIRY_SKEW_MS > nowMs;
}
/**
 * Read the session.
 *
 * Returns a discriminated union rather than throwing, for the same reason
 * `loadCredential` does: the caller wants to distinguish "not signed in" from
 * "signed in but the file is unsafe" so it can print two different fixes.
 */
export function loadSession(home) {
    const path = sessionPath(home);
    const read = readSecretFile(home, path);
    if (read.kind !== "ok")
        return read;
    let doc;
    try {
        doc = JSON.parse(read.raw);
    }
    catch {
        return { kind: "unreadable", path, cause: "form" };
    }
    const { refresh_token: refresh, access_token: access } = doc;
    if (typeof refresh !== "string" || typeof access !== "string") {
        return { kind: "unreadable", path, cause: "form" };
    }
    // Class before shape-of-envelope: a `vcik_` here is the interesting mistake,
    // and reporting it as "unreadable" would send the user to fix the wrong thing.
    if (!isRefreshTokenShape(refresh) || !isAccessTokenShape(access)) {
        return { kind: "wrong-class", path };
    }
    if (typeof doc.expires_at_ms !== "number" ||
        !Number.isFinite(doc.expires_at_ms) ||
        typeof doc.issuer !== "string" ||
        doc.issuer === "" ||
        typeof doc.token_endpoint !== "string" ||
        doc.token_endpoint === "") {
        return { kind: "unreadable", path, cause: "form" };
    }
    return {
        kind: "ok",
        session: {
            tokens: {
                access: new AccessToken(access),
                refresh: new RefreshToken(refresh),
                expiresAtMs: doc.expires_at_ms,
                scope: typeof doc.scope === "string" ? doc.scope : "",
            },
            issuer: doc.issuer,
            tokenEndpoint: doc.token_endpoint,
            ...(isAttempt(doc.attempt) ? { attempt: doc.attempt } : {}),
            ...(typeof doc.account === "string" && isGithubLogin(doc.account) ? { account: doc.account } : {}),
            ...(typeof doc.machine_id === "string" && doc.machine_id !== "" ? { machineId: doc.machine_id } : {}),
            ...(typeof doc.upload_credential === "string" ? { uploadCredential: doc.upload_credential } : {}),
            ...(typeof doc.signed_in_at_ms === "number" && Number.isFinite(doc.signed_in_at_ms) ? { signedInAtMs: doc.signed_in_at_ms } : {}),
        },
    };
}
const isAttempt = (value) => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
/**
 * Write the session whole. 0700 on the directory, 0600 on the file.
 *
 * ⛔ TEMP + RENAME, never in place: every `vibecommit mcp` process reads this file on every call, with no lock, and an in-place write lets
 * one read half a file and tell the person they are not signed in. The `chmod` on the folder stays because `mkdirSync`'s mode is masked
 * by the umask and ignored when the folder exists; `writeFileAtomic` does the same for the file.
 *
 * ⛔ CALL IT UNDER `withRefreshLock`. A rotation and a sign-in that write at the same moment would otherwise lose one of the two.
 *
 * The two `expose()` calls here are the only ones outside the request boundary,
 * and they are unavoidable: persisting a secret means writing its bytes. They
 * are greppable, which is the property the wrapper buys.
 */
export function saveSession(home, session) {
    if (modeChanged(home))
        throw new Error("this computer was switched to another mode, so the sign-in was not saved");
    const path = sessionPath(home);
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    chmodSync(rootDir(home), 0o700);
    const body = {
        refresh_token: session.tokens.refresh.expose(),
        access_token: session.tokens.access.expose(),
        expires_at_ms: session.tokens.expiresAtMs,
        scope: session.tokens.scope,
        issuer: session.issuer,
        token_endpoint: session.tokenEndpoint,
        // `JSON.stringify` leaves out the ones this sign-in does not have.
        attempt: session.attempt,
        account: session.account,
        machine_id: session.machineId,
        upload_credential: session.uploadCredential,
        signed_in_at_ms: session.signedInAtMs,
    };
    writeFileAtomic(path, `${JSON.stringify(body, null, 2)}\n`, 0o600);
}
/** The last attempt number handed out, or 0. A lost or unreadable counter is safe: the saved session's own number is the other floor. */
function lastAttempt(home) {
    try {
        const value = JSON.parse(readFileSync(signInAttemptPath(home), "utf8")).attempt;
        return isAttempt(value) ? value : 0;
    }
    catch {
        return 0;
    }
}
/** The attempt that saved the session now on disk. 0: none, or one an older version saved. */
function savedAttempt(home) {
    const load = loadSession(home);
    return load.kind === "ok" ? (load.session.attempt ?? 0) : 0;
}
/**
 * Number a sign-in as it STARTS. A sign-in can wait five minutes for a person, in a background process, while another one starts and
 * finishes, so "which is newer" is decided here and not by who saves last.
 */
export async function beginSignIn(home) {
    // The lock file lives in this folder, and a first sign-in has no folder yet.
    mkdirSync(rootDir(home), { recursive: true, mode: 0o700 });
    const locked = await withRefreshLock(home, async () => {
        const attempt = Math.max(lastAttempt(home), savedAttempt(home)) + 1;
        mkdirSync(stateDir(home), { recursive: true, mode: 0o700 });
        writeFileAtomic(signInAttemptPath(home), `${JSON.stringify({ attempt })}\n`, 0o600);
        return attempt;
    });
    return locked.kind === "ok" ? { kind: "ok", attempt: locked.value } : { kind: "busy" };
}
/**
 * Save a finished sign-in, unless a newer one is already saved. `alongside` writes what belongs with it (the upload credential) under the
 * same lock and the same check, so the two are always from one sign-in. False from it: it could not, so the sign-in is not saved either.
 */
export async function saveSignIn(home, session, alongside = () => true) {
    const locked = await withRefreshLock(home, async () => {
        // ⛔ Under the lock: the switch writes the mode first and deletes the saved sign-in under this lock, so a sign-in is deleted there or not saved here.
        if (modeChanged(home))
            return { kind: "mode-changed" };
        if (savedAttempt(home) > session.attempt)
            return { kind: "superseded" };
        // Read here and not before the wait: another process may have renewed it since, and only the newest token ends it.
        const before = loadSession(home);
        if (!alongside())
            return { kind: "refused" };
        saveSession(home, session);
        return { kind: "saved", replaced: before.kind === "ok" ? before.session : null };
    });
    return locked.kind === "ok" ? locked.value : { kind: "busy" };
}
//# sourceMappingURL=session.js.map