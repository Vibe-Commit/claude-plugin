/**
 * End a sign-in on the server: `POST <revocation_endpoint>` with the refresh token. It ends the whole machine, its read sign-in and its
 * upload credential, and does not block its key. ⛔ Only a 200 says it ended: the server answers 503 when it could not.
 *
 * @provenance vibecommit-mcp POST /oauth/revoke — route contract, retyped from the release brief
 */
import { CLIENT_ID } from "./token.js";
/** True when the server said it ended. Never throws: one that could not be ended is nobody's, and `vibecommit machines` lists it. */
export async function endSession(revocationEndpoint, refresh, deps) {
    try {
        const res = await deps.fetch(revocationEndpoint, {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json" },
            body: JSON.stringify({ token: refresh.expose(), client_id: CLIENT_ID }),
            signal: AbortSignal.timeout(deps.timeoutMs),
            // The body is the refresh token: never hand it to a hop nobody configured.
            redirect: "error",
        });
        return res.ok;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=end_session.js.map