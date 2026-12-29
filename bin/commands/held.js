/** What waits here because the account refused it (`holds.ts`): asked about once more, and said with the same words by every command. */
import { COMMANDS, STATUS } from "../copy/index.js";
import { loadCredential } from "../credential.js";
import { GRANTS_TIMEOUT_MS } from "../grants_sync.js";
import { heldNames } from "../holds.js";
import { refreshAccountGrants } from "../hooks/session_grants.js";
import { channelCommand } from "../install.js";
import { terminalSafe } from "../printable.js";
import { allowedSlugs } from "../slug_consent.js";
import { wrap } from "../term.js";
/** The names that wait. Not what was turned off here since: nobody waits for that. */
export const waitingNames = (home) => allowedSlugs(home, heldNames(home));
/** Before a command says that something waits it asks the account, which may have it again. */
export async function askAboutHeld(ctx) {
    const load = loadCredential({ env: ctx.env, home: ctx.home });
    if (load.kind !== "ok" || heldNames(ctx.home).length === 0)
        return;
    await refreshAccountGrants({ env: ctx.env, home: ctx.home, credential: load.credential, patient: { timeoutMs: GRANTS_TIMEOUT_MS, held: true }, now: ctx.now });
}
/** `connect` with their names is what turns them on in the account. */
export const turnOnThere = (ctx, names) => channelCommand(ctx.env, ctx.selfPath, [COMMANDS.connect, ...names].join(" "));
/** `a`, `a and b`, `a, b and c`. */
const listed = (names) => (names.length < 2 ? names.join() : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
export const waitingLines = (ctx, names, indent) => names.length === 0 ? [] : wrap(STATUS.waitForAccount(listed(names.map((name) => terminalSafe(name))), names.length, turnOnThere(ctx, names)), indent);
//# sourceMappingURL=held.js.map