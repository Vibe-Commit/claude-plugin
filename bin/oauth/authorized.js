/**
 * A usable access token from the saved sign-in: read it, and refresh it under the cross-process lock when it is stale.
 *
 * ## `authorizedAccessToken` is the part to read carefully
 *
 * It is the only caller of `refreshGrant`, and it takes `withRefreshLock` around
 * a **re-read of the session from disk**. That order is the whole control: by
 * the time a waiter gets the lock, the winner has rotated and saved, so the tail
 * the waiter loaded before waiting is already a parent row — and presenting it
 * is the replay that revokes the family and signs the user out everywhere. See
 * `lock.ts`'s module note for why that is a Tuesday and not an edge case.
 */
import { REFRESH_REQUEST_TIMEOUT_MS, withRefreshLock } from "./lock.js";
import { isFresh, loadSession, saveSession } from "./session.js";
import { refreshGrant } from "./token.js";
const OTHER_SERVER = { kind: "no-session", load: { kind: "absent" }, otherServer: true };
/** One host serves the tools and issues the sign-in, so the two are compared by origin. An issuer that is no address matches nothing. */
function isFor(session, endpoint) {
    if (endpoint === undefined)
        return true;
    return URL.canParse(session.issuer) && new URL(session.issuer).origin === new URL(endpoint).origin;
}
/**
 * A usable access token, refreshing under the cross-process lock if needed.
 *
 * The fast path takes no lock at all: a fresh access token is the common case
 * and serialising every read behind a lock file would be a needless cost on
 * every command.
 */
export async function authorizedAccessToken(deps) {
    const load = loadSession(deps.home);
    if (load.kind !== "ok")
        return { kind: "no-session", load };
    if (!isFor(load.session, deps.endpoint))
        return OTHER_SERVER;
    const { access, expiresAtMs, refresh } = load.session.tokens;
    if (isFresh(load.session, deps.nowMs()))
        return { kind: "ok", access, expiresAtMs, refresh };
    return await rotateUnderLock(deps, refresh);
}
/**
 * Take the cross-process lock and rotate — unless somebody else already did.
 *
 * `superseded` is the refresh token the caller found unusable. Under the lock
 * the session is re-read, and if the stored token is no longer that one, another
 * process rotated while we waited: its token is the live one, and rotating again
 * would present a token that is already a parent row. That is the family revoke,
 * so the check is the point of the function rather than an optimisation.
 *
 * ⚠ `/cso` finding, HIGH: this compares the TOKEN, not the expiry it used to
 * compare. `expiresAtMs` is `nowMs + expires_in * 1000`, so two rotations
 * sampling the same millisecond with the same lifetime produce the SAME number —
 * and the guard would then read "nobody rotated" immediately after somebody did,
 * present the dead token, and revoke the family. Over a real network the
 * round trip makes that collision vanishingly unlikely; over loopback it is
 * merely unlikely. The refresh token is 32 random bytes and cannot collide, so
 * the narrow window closes rather than shrinking.
 */
export async function rotateUnderLock(deps, superseded) {
    const locked = await withRefreshLock(deps.home, async () => {
        // ⚠ RE-READ INSIDE THE LOCK, ALWAYS. See the module note: the session was
        // loaded before waiting, and if we waited at all, the winner has already
        // rotated and saved.
        const current = loadSession(deps.home);
        if (current.kind !== "ok")
            return { kind: "no-session", load: current };
        // Asked again: another sign-in may have been saved while this one waited.
        if (!isFor(current.session, deps.endpoint))
            return OTHER_SERVER;
        if (current.session.tokens.refresh.expose() !== superseded.expose()) {
            const { access, expiresAtMs, refresh } = current.session.tokens;
            return { kind: "ok", access, expiresAtMs, refresh };
        }
        const rotated = await refreshGrant(current.session.tokenEndpoint, current.session.tokens.refresh, {
            fetch: deps.fetch,
            timeoutMs: deps.timeoutMs ?? REFRESH_REQUEST_TIMEOUT_MS,
            nowMs: deps.nowMs(),
        });
        if (rotated.kind === "denied") {
            return { kind: "expired", error: rotated.error, ...(rotated.machineRevoked === true ? { machineRevoked: true } : {}) };
        }
        if (rotated.kind === "unreachable")
            return rotated;
        if (rotated.kind === "malformed")
            return { kind: "malformed" };
        // Saved BEFORE returning, and before any read uses it: the old token is dead
        // the instant the server answered, so a crash between here and the save
        // would lose the only live token in the family.
        const next = { ...current.session, tokens: rotated.tokens };
        saveSession(deps.home, next);
        return {
            kind: "ok",
            access: next.tokens.access,
            expiresAtMs: next.tokens.expiresAtMs,
            refresh: next.tokens.refresh,
        };
    });
    return locked.kind === "ok" ? locked.value : { kind: "busy" };
}
//# sourceMappingURL=authorized.js.map