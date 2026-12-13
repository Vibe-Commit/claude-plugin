/**
 * `vibecommit machines`: what is signed in to this person's account, and `revoke` and `allow` for one of them.
 *
 * Revoking ends a machine's uploads and its reading, and blocks the SSH key it signed in with, so it can't sign itself back in. Allowing
 * lifts that block; it signs nobody in.
 */
import { COMMANDS, shortDate } from "../copy/index.js";
import { MACHINES } from "../copy/account.js";
import { EXIT } from "../exit.js";
import { channelCommand } from "../install.js";
import { machinesIn } from "../oauth/account.js";
import { loadSession } from "../oauth/session.js";
import { terminalSafe } from "../printable.js";
import { paint, wrap } from "../term.js";
import { canAsk } from "../terminal.js";
import { renderVerbHelp } from "../verb_help.js";
import { shownToken } from "../args.js";
import { failAccount, noAnswer, requestAccount, saysYes } from "./account_request.js";
import { writeLines } from "./context.js";
export async function machines(ctx, argv, deps) {
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "machines"; // an identifier, not a literal, at the writer: `copy-inline-literals` follows argument positions
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    const [what, name, ...more] = argv.filter((token) => token !== "--no-color");
    if (what !== undefined && what !== "revoke" && what !== "allow") {
        return failAccount(ctx, EXIT.usage, "UNRECOGNIZED_ARGUMENT", MACHINES.usageWhat(terminalSafe(shownToken(what))), MACHINES.usageWhy, MACHINES.listFix, [COMMANDS.machines]);
    }
    if (what !== undefined && name === undefined)
        return failAccount(ctx, EXIT.usage, "ARGUMENT_NEEDS_VALUE", MACHINES.needsIdWhat(what), null, MACHINES.listFix, [COMMANDS.machines]);
    // A label can hold spaces, and a person may not have quoted it.
    const asked = name === undefined ? null : [name, ...more].join(" ");
    const answer = await requestAccount(ctx, deps, "/cli/machines");
    if (answer.kind !== "ok")
        return noAnswer(ctx, answer, COMMANDS.machines, false);
    if (!Array.isArray(answer.doc.machines))
        return noAnswer(ctx, { kind: "failed" }, COMMANDS.machines, false);
    const all = machinesIn(answer.doc.machines);
    if (what === undefined || asked === null)
        return list(ctx, all);
    const found = namedIn(all, asked);
    if (found.length === 0) {
        return failAccount(ctx, EXIT.failure, "MACHINE_NOT_FOUND", MACHINES.notFoundWhat(terminalSafe(shownToken(asked))), MACHINES.notFoundWhy, MACHINES.listFix, [COMMANDS.machines]);
    }
    if (found.length > 1) {
        // Nothing is guessed: revoking the wrong one stops somebody's work.
        failAccount(ctx, EXIT.usage, "MACHINE_AMBIGUOUS", MACHINES.ambiguousWhat(terminalSafe(shownToken(asked))), MACHINES.ambiguousWhy);
        writeLines(ctx.stderr, found.flatMap((machine) => [...linesFor(ctx, machine), `      ${machine.id}`]));
        return EXIT.usage;
    }
    return await (what === "revoke" ? revoke : allow)(ctx, deps, found[0]);
}
/** By the full ID, which is one machine; else by the short one; else by the name it has. */
function namedIn(all, asked) {
    const plain = asked.toLowerCase();
    for (const of of [(m) => m.id, (m) => m.shortId, (m) => m.label]) {
        const found = all.filter((machine) => of(machine).toLowerCase() === plain);
        if (found.length > 0)
            return found;
    }
    return [];
}
const nameOf = (machine) => `${terminalSafe(machine.label)} (${machine.shortId})`;
/** How a machine signed in, as `machines` and `status` say it. */
export function howSignedIn(machine) {
    if (machine.key !== null)
        return MACHINES.withKey(terminalSafe(machine.key));
    if (machine.via === "browser")
        return MACHINES.inBrowser;
    return machine.via === null ? null : MACHINES.onWebsite;
}
function linesFor(ctx, machine) {
    const { canRead, canUpload } = machine;
    const can = canRead && canUpload ? MACHINES.both : canRead ? MACHINES.reads : canUpload ? MACHINES.uploads : machine.keyBlocked ? MACHINES.revoked : MACHINES.revokedOnly;
    const when = machine.atMs === null ? null : MACHINES.signedIn(shortDate(machine.atMs, ctx.now().getTime()));
    const how = howSignedIn(machine);
    return [
        "",
        `    ${paint(ctx.colour, "strong", machine.shortId)}  ${terminalSafe(machine.label)}${machine.current ? paint(ctx.colour, "muted", `  (${MACHINES.thisMachine})`) : ""}`,
        ...wrap([when, can].filter((part) => part !== null).join(" · "), 14),
        ...(how === null ? [] : wrap(how, 14)),
    ];
}
function list(ctx, all) {
    if (all.length === 0) {
        writeLines(ctx.stdout, wrap(MACHINES.none, 2));
        return EXIT.ok;
    }
    const command = (text) => channelCommand(ctx.env, ctx.selfPath, text);
    // The list came with this sign-in, whatever account the uploads go to.
    const session = loadSession(ctx.home);
    writeLines(ctx.stdout, [
        ...wrap(MACHINES.heading(session.kind === "ok" ? (session.session.account ?? null) : null), 2),
        ...all.flatMap((machine) => linesFor(ctx, machine)),
        "",
        ...wrap(MACHINES.toRevoke(command(COMMANDS.machinesRevoke(MACHINES.shape))), 2),
        ...(all.some((machine) => machine.keyBlocked) ? wrap(MACHINES.toAllow(command(COMMANDS.machinesAllow(MACHINES.shape))), 2) : []),
    ]);
    return EXIT.ok;
}
async function revoke(ctx, deps, machine) {
    const name = nameOf(machine);
    const { canRead: read, canUpload: upload } = machine;
    const blocks = machine.key !== null;
    if (canAsk(ctx)) {
        const will = read === upload ? MACHINES.willRevoke : read ? MACHINES.willRevokeReader : MACHINES.willRevokeUploader;
        writeLines(ctx.stdout, [...wrap([will(name), ...(machine.current ? [MACHINES.isThis] : []), ...(blocks ? [MACHINES.willBlock] : [])].join(" "), 2), ""]);
        if (!(await saysYes(ctx, MACHINES.revokeQuestion)))
            return unchanged(ctx);
    }
    const done = await change(ctx, deps, "revoke", machine);
    if (done !== null)
        return done;
    writeLines(ctx.stdout, [
        ...wrap([MACHINES.didRevoke(name), ...(read || upload ? [MACHINES.stopped(read, upload)] : [])].join(" "), 2),
        ...(blocks ? wrap(MACHINES.blocked(channelCommand(ctx.env, ctx.selfPath, COMMANDS.machinesAllow(machine.shortId))), 2) : []),
    ]);
    return EXIT.ok;
}
async function allow(ctx, deps, machine) {
    const name = nameOf(machine);
    if (!machine.keyBlocked) {
        writeLines(ctx.stdout, wrap(MACHINES.noBlockedKey(name), 2));
        return EXIT.ok;
    }
    if (canAsk(ctx)) {
        writeLines(ctx.stdout, [...wrap(MACHINES.willAllow(name), 2), ""]);
        if (!(await saysYes(ctx, MACHINES.allowQuestion)))
            return unchanged(ctx);
    }
    const done = await change(ctx, deps, "allow", machine);
    if (done !== null)
        return done;
    writeLines(ctx.stdout, [...wrap(MACHINES.didAllow(name), 2), ...wrap(MACHINES.allowNext, 2)]);
    return EXIT.ok;
}
function unchanged(ctx) {
    writeLines(ctx.stdout, ["", ...wrap(MACHINES.unchanged, 2)]);
    return EXIT.ok;
}
/** Null when the server did it, else the exit of the failure it has printed. */
async function change(ctx, deps, what, machine) {
    const rerun = (what === "revoke" ? COMMANDS.machinesRevoke : COMMANDS.machinesAllow)(machine.id);
    const answer = await requestAccount(ctx, deps, `/cli/machines/${what}`, { id: machine.id });
    if (answer.kind === "ok")
        return answer.doc[what === "revoke" ? "revoked" : "allowed"] === true ? null : noAnswer(ctx, { kind: "failed" }, rerun, true);
    if (answer.kind !== "refused")
        return noAnswer(ctx, answer, rerun, true);
    if (answer.error === "machine_revoked")
        return failAccount(ctx, EXIT.failure, "MACHINE_OWN_KEY", MACHINES.ownKeyWhat, MACHINES.ownKeyWhy);
    if (answer.error === "not_found")
        return failAccount(ctx, EXIT.failure, "MACHINE_NOT_FOUND", MACHINES.notFoundWhat(nameOf(machine)), MACHINES.notFoundWhy, MACHINES.listFix, [COMMANDS.machines]);
    return noAnswer(ctx, answer, rerun, true);
}
//# sourceMappingURL=machines.js.map