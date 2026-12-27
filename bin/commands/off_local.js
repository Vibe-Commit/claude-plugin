/**
 * `off --local --delete`: everything recorded on this computer, and the hooks. Who runs it decides when, as for `erase`: at once after a yes from a person alone
 * at a terminal; a day later, and to be cancelled until then, for anybody else.
 */
import { existsSync } from "node:fs";
import { runningAgent } from "../agents/registry.js";
import { inPlugin } from "../client_copies.js";
import { LOCAL } from "../copy/local.js";
import { behindLinks, deleteLocalRecord, hasLocalRecord, hasSessions, markForDelete } from "../delete_local.js";
import { deletedPath, erasedPath } from "../erased_list.js";
import { EXIT } from "../exit.js";
import { noteHookClones } from "../hook_clones.js";
import { channelCommand } from "../install.js";
import { endPackage } from "../local_package.js";
import { deleteDue, modeAt } from "../mode.js";
import { terminalSafe } from "../printable.js";
import { loadFoldersBehindLink } from "../resume/load.js";
import { wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { saysYes } from "./account_request.js";
import { writeLines } from "./context.js";
import { atText } from "./erase.js";
import { scanMachine } from "./scan.js";
const DAY_MS = 86_400_000;
const say = (ctx, ...sentences) => {
    writeLines(ctx.stdout, sentences.flatMap((sentence, i) => [...(i === 0 ? [] : [""]), ...wrap(sentence, 2)]));
    return EXIT.ok;
};
function linkLines(ctx) {
    const resumed = loadFoldersBehindLink(ctx.home).map((path) => terminalSafe(path));
    return [...behindLinks(ctx.home).map((path) => LOCAL.deleteLink(terminalSafe(path))), ...(resumed.length === 0 ? [] : [LOCAL.deleteLinkedResume(resumed.join(", "))])].flatMap((text) => ["", ...wrap(text, 2)]);
}
/** What `status` and every stopped command say while it waits, or when it was due and something is still there. */
export const waitingLines = (ctx, dueMs) => [
    ...wrap(dueMs > ctx.now().getTime() ? (modeAt(ctx.home) === "local" ? LOCAL.deleteWaits : LOCAL.deleteWaitsInCloud)(atText(dueMs)) : LOCAL.deleteStuck, 2),
    ...linkLines(ctx),
    "",
    ...wrap(LOCAL.deleteCancel(channelCommand(ctx.env, ctx.selfPath, LOCAL.cancelDeleteCommand)), 2),
];
/** The lists of IDs that are there after the delete. */
function keptLists(home) {
    const [erased, deleted] = [existsSync(erasedPath(home)), existsSync(deletedPath(home)) || hasSessions(home)];
    return erased || deleted ? [erased && deleted ? LOCAL.deleteKeepsBoth : erased ? LOCAL.deleteKeepsErased : LOCAL.deleteKeepsDeleted] : [];
}
export async function offLocalDelete(ctx, argv, deps) {
    if (!argv.includes("--local") || !argv.includes("--delete") || argv.some((arg) => !arg.startsWith("-"))) {
        writeLines(ctx.stderr, wrap(LOCAL.deleteUsage(channelCommand(ctx.env, ctx.selfPath, LOCAL.deleteCommand)), 2));
        return EXIT.usage;
    }
    const due = deleteDue(ctx.home);
    if (argv.includes("--cancel")) {
        if (due === null)
            return say(ctx, LOCAL.deleteNone);
        markForDelete(ctx.home, null);
        return say(ctx, LOCAL.deleteCancelled);
    }
    if (!hasLocalRecord(ctx.home))
        return say(ctx, LOCAL.deleteNothing);
    const atOnce = canAsk(ctx) && runningAgent(ctx.env, deps.ancestry) === null;
    if (due !== null && !atOnce) {
        writeLines(ctx.stdout, waitingLines(ctx, due));
        return EXIT.ok;
    }
    const here = modeAt(ctx.home) === "local";
    if (canAsk(ctx)) {
        say(ctx, LOCAL.deleteWhat(here), atOnce ? LOCAL.deleteAtOnce : LOCAL.deleteLater);
        writeLines(ctx.stdout, [""]);
        if (!(await saysYes(ctx, LOCAL.deleteQuestion)))
            return say(ctx, LOCAL.deleteDeclined);
        writeLines(ctx.stdout, [""]);
    }
    endPackage(ctx.home);
    // Hooks from the time in the cloud are in clones that local mode never saw. Looked for now: a hook that does the deleting has no time for it.
    if (here)
        noteHookClones(ctx.home, scanMachine(ctx.home, ctx.env).repos.flatMap(({ clones }) => clones.map(({ path }) => path)));
    const now = ctx.now().getTime();
    markForDelete(ctx.home, atOnce ? now : now + DAY_MS);
    const stays = [
        ...keptLists(ctx.home),
        ...(here ? inPlugin(ctx).map(({ id }) => LOCAL.deleteKeepsPlugin(`claude plugin uninstall ${id}`)) : []),
    ];
    if (!atOnce) {
        say(ctx, ...(canAsk(ctx) ? [] : [LOCAL.deleteWhat(here)]), ...stays, "");
        writeLines(ctx.stdout, waitingLines(ctx, now + DAY_MS));
        return EXIT.ok;
    }
    const hooksLeft = [];
    const isDone = await deleteLocalRecord(ctx.home, ctx.env, hooksLeft);
    if (hooksLeft.length > 0)
        stays.push(LOCAL.deleteKeepsHooks([...new Set(hooksLeft)].map((path) => terminalSafe(path)).join(", ")));
    if (!isDone) {
        writeLines(ctx.stderr, [...wrap(LOCAL.deleteStuck, 2), ...linkLines(ctx)]);
        return EXIT.failure;
    }
    return say(ctx, LOCAL.deleteDone, ...stays, ...(here ? [LOCAL.deleteNext(channelCommand(ctx.env, ctx.selfPath, LOCAL.connectCommand), channelCommand(ctx.env, ctx.selfPath, LOCAL.toCloudCommand))] : []));
}
//# sourceMappingURL=off_local.js.map