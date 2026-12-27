/**
 * What stands in for the account in local mode. The hooks, the commit recorder and every read stop on a computer with no saved sign-in, so one is saved in the
 * local folder. ⛔ IT IS A MARKER AND NOT A SECRET: the same words on every computer, no server takes them, and `guard.ts` leaves them out of every request.
 */
import { IngestCredential, AccessToken, RefreshToken, INGEST_TOKEN_PREFIX, saveCredential } from "./credential.js";
import { LOCAL_ORIGIN } from "./mode.js";
import { saveSession } from "./oauth/session.js";
/** The year 9999: nothing ever tries to renew it. */
const NEVER_MS = Date.UTC(9999, 0);
export function saveLocalSignIn(home) {
    saveCredential(home, new IngestCredential(`${INGEST_TOKEN_PREFIX}local-mode-no-account`, "file"));
    saveSession(home, {
        tokens: { access: new AccessToken("local.mode.no-account"), refresh: new RefreshToken("local-mode-no-account"), expiresAtMs: NEVER_MS, scope: "" },
        issuer: LOCAL_ORIGIN,
        tokenEndpoint: `${LOCAL_ORIGIN}/oauth/token`,
    });
}
//# sourceMappingURL=local_sign_in.js.map