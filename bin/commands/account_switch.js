/** What a machine that just switched accounts owes the person: where its sessions went, and what still waits. Also what it must forget. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { EMPTY_ACCOUNT_STATE, updateGrants, writeAccountState } from "../consent.js";
import { SWITCH } from "../copy/sign_in.js";
import { COMMANDS } from "../copy/index.js";
import { firingSessions, readCursor, readFirings } from "../firing.js";
import { clearAllLineKeys } from "../line_keys.js";
import { withMachineLockOrProceed } from "../machine_lock.js";
import { channelCommand, signInAsCommandFor } from "../install.js";
import { sessionsRoot } from "../paths.js";
import { ingestUrl } from "../post.js";
import { wrap } from "../term.js";
import { otherAccountOf } from "../upload_account.js";
import { writeLines } from "./context.js";
/**
 * The grants the OLD account gave, and the changes queued for it. The new account has never heard from this machine, so its next sync is a
 * first one: it says what this machine captures, and asks for nothing the old account was owed.
 */
export function forgetOldAccount(home) {
    try {
        // Under the machine lock, so a grants reply of the old account cannot be applied half way through this.
        withMachineLockOrProceed(home, 2_000, () => {
            // The keys were the old account's: the new one asks for its own.
            clearAllLineKeys(home);
            writeAccountState(home, EMPTY_ACCOUNT_STATE);
            updateGrants(home, (grants) => ({ ...grants, pending: [], synced_at: null }));
        });
    }
    catch {
        // `grants.json` can't be read: capture is stopped on this machine until it can, and every command says so.
    }
}
/** Sessions with bytes the server took since `sinceMs`: one per id, however many repositories a session touched. */
function uploadedSince(home, sinceMs) {
    const root = sessionsRoot(home);
    const list = (folder) => {
        try {
            return readdirSync(folder);
        }
        catch {
            return [];
        }
    };
    const uploaded = (path) => {
        try {
            const { files } = JSON.parse(readFileSync(path, "utf8"));
            return statSync(path).mtimeMs >= sinceMs && Object.values(files ?? {}).some((file) => (file.sentOffset ?? 0) > 0);
        }
        catch {
            return false;
        }
    };
    const sent = new Set();
    for (const repo of list(root)) {
        for (const name of list(join(root, repo))) {
            if (name.endsWith(".json") && !sent.has(name) && uploaded(join(root, repo, name)))
                sent.add(name);
        }
    }
    return sent.size;
}
/** Sessions still queued for `account`, which is not the one signed in now. */
function heldFor(ctx, account) {
    const url = ingestUrl(ctx.env);
    if (url === null)
        return 0;
    return firingSessions(ctx.home).filter((stem) => {
        const newest = readFirings(ctx.home, stem, readCursor(ctx.home, stem).offset).firings.at(-1)?.firing;
        // The saved credential's queues only: a token in this shell is nobody's here.
        return newest !== undefined && otherAccountOf(ctx.home, { url, env: { ...ctx.env, VIBECOMMIT_TOKEN: "" } }, newest.id) === account;
    }).length;
}
/** Call it after the new credential is saved. `sinceMs`: when the old account became this machine's (`recordedSince`, read before). */
export function printSwitch(ctx, switched) {
    const was = switched.was.toLowerCase();
    const command = (text) => channelCommand(ctx.env, ctx.selfPath, text);
    const uploaded = uploadedSince(ctx.home, switched.sinceMs);
    const held = heldFor(ctx, was);
    writeLines(ctx.stdout, [
        "",
        ...wrap(SWITCH.from(was, switched.now), 2),
        ...(uploaded === 0 ? [] : [...wrap(SWITCH.uploaded(uploaded, was), 2), ...wrap(SWITCH.erase(signInAsCommandFor(ctx.env, ctx.selfPath, was), command(COMMANDS.eraseShape)), 2)]),
        ...(held === 0 ? [] : [...wrap(SWITCH.held(held, was), 2), ...wrap(SWITCH.sendHeld(command(COMMANDS.backfill)), 2)]),
        ...wrap(SWITCH.open, 2),
    ]);
}
//# sourceMappingURL=account_switch.js.map