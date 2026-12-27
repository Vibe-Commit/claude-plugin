/**
 * A SIGN-IN THAT AN OLDER COPY OF THIS CLIENT MADE, on a computer that has been in local mode. The cloud's sign-in has names there that such a copy doesn't know
 * (`credentialsPath`, `sessionPath`), so it finds none, and a folder lies where it would save its own (`to_local.ts`). When somebody moved that aside, it can make
 * one under the names it knows, and then upload what local mode recorded.
 *
 * ⛔ This client never uses that one: it was made for another copy, and maybe for another account. `status` says that it is there, and `connect` and `auth` delete it.
 * No hook does, and `status` only looks: the README names the way back to an older version, and whoever took it would be signed out at every turn.
 */
import { rmSync } from "node:fs";
import { join } from "node:path";
import { channelCommand } from "./install.js";
import { COMMANDS, URLS } from "./copy/index.js";
import { LOCAL } from "./copy/local.js";
import { hasModeFile, isFileAt, machineDir, SIGN_IN_FILES } from "./mode.js";
import { wrap } from "./term.js";
const oldOnes = (home) => (hasModeFile(home) ? SIGN_IN_FILES.map((name) => join(machineDir(home), name)).filter(isFileAt) : []);
export const oldSignInLines = (ctx) => oldOnes(ctx.home).length === 0 ? [] : ["", ...wrap(LOCAL.oldSignIn(channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect)), 2)];
/** What to say about it. Nothing when there was none. */
export function deleteOldSignIn(home) {
    const found = oldOnes(home);
    if (found.length === 0)
        return [];
    for (const path of found) {
        try {
            rmSync(path, { force: true });
        }
        catch {
            // Said below.
        }
    }
    const left = oldOnes(home);
    return wrap(left.length === 0 ? LOCAL.oldSignInDeleted(URLS.settings) : LOCAL.oldSignInStays, 2);
}
//# sourceMappingURL=old_sign_in.js.map