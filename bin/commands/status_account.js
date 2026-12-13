/**
 * What `status` says about the account: when agents stop being able to read, who signed in during the last week, and what is waiting to be
 * deleted. Some accounts have no email address to send these to, so this is where such a person sees them.
 *
 * It never fails `status`: without an answer it prints what this machine knows by itself.
 */
import { COMMANDS, shortDate, STATUS, URLS } from "../copy/index.js";
import { ACCOUNT, ACCOUNT_STATUS, MACHINES } from "../copy/account.js";
import { loadCredential } from "../credential.js";
import { endDateText } from "../credential_meta.js";
import { channelCommand, signInCommandFor } from "../install.js";
import { erasesIn, machinesIn } from "../oauth/account.js";
import { loadSession } from "../oauth/session.js";
import { credentialFingerprint } from "../post.js";
import { terminalSafe } from "../printable.js";
import { readingEndsAtMs, RENEW_WITHIN_MS } from "../reading_end.js";
import { wrap } from "../term.js";
import { requestAccount } from "./account_request.js";
import { dueText } from "./erase.js";
import { howSignedIn } from "./machines.js";
/** `status` is run to look at something quickly, so it doesn't wait long for this part. */
const TIMEOUT_MS = 3_000;
/**
 * How to revoke this machine: its command, or the website. ⛔ The command only where uploads go out with the credential the saved sign-in
 * made. After `auth --paste`, or with `VIBECOMMIT_TOKEN` set, they go out with another one, and would go on after the machine is revoked. A
 * sign-in from before 0.19.1 doesn't say which one it made.
 */
export function revokeThisMachine(ctx) {
    const signIn = loadSession(ctx.home);
    const uploads = loadCredential({ env: ctx.env, home: ctx.home });
    if (signIn.kind === "ok" && uploads.kind === "ok" && signIn.session.uploadCredential === credentialFingerprint(uploads.credential)) {
        const { machineId } = signIn.session;
        if (machineId !== undefined)
            return [STATUS.revokeMachineLabel, channelCommand(ctx.env, ctx.selfPath, COMMANDS.machinesRevoke(terminalSafe(machineId.slice(0, 8))))];
    }
    return [STATUS.revokeLabel, URLS.settings];
}
export async function accountStatusLines(ctx, deps) {
    // A machine that only uploads, such as a build server, has nothing here.
    if (loadSession(ctx.home).kind !== "ok")
        return [];
    const command = (text) => channelCommand(ctx.env, ctx.selfPath, text);
    const renew = signInCommandFor(ctx.env, ctx.selfPath);
    const nowMs = ctx.now().getTime();
    const paragraph = (text) => ["", ...wrap(text, 2)];
    const answer = await requestAccount(ctx, { timeoutMs: TIMEOUT_MS, ...deps }, "/cli/status");
    // A server from before these routes.
    if (answer.kind === "refused")
        return [];
    if (answer.kind === "not-authorized" && answer.authorized.kind === "expired") {
        const { machineRevoked, error } = answer.authorized;
        return paragraph(machineRevoked === true ? ACCOUNT_STATUS.revoked : (error === "sign_in_again" ? ACCOUNT_STATUS.signInAgain : ACCOUNT_STATUS.readingEnded)(renew));
    }
    const served = answer.kind === "ok" ? Date.parse(String(answer.doc.reading_ends_at)) : Number.NaN;
    const ends = Number.isFinite(served) ? served : readingEndsAtMs(ctx.home);
    const date = ends !== null && ends - nowMs < RENEW_WITHIN_MS ? endDateText(new Date(ends).toISOString()) : null;
    const lines = date === null ? [] : paragraph(ACCOUNT_STATUS.readingEnds(date, renew));
    if (answer.kind !== "ok")
        return [...lines, ...paragraph(ACCOUNT_STATUS.unchecked)];
    const recent = machinesIn(answer.doc.recent_sign_ins);
    const signIn = (machine) => {
        const label = `${terminalSafe(machine.label)}${machine.current ? ` (${MACHINES.thisMachine})` : ""}`;
        const at = machine.atMs === null ? "" : shortDate(machine.atMs, nowMs);
        const line = ACCOUNT_STATUS.recentLine(label, at, machine.revoked ? MACHINES.revokedOnly : (howSignedIn(machine) ?? ""));
        const ended = machine.current || machine.revoked;
        return [...wrap(line, 4), ...(ended ? [] : wrap(ACCOUNT_STATUS.notYours(command(COMMANDS.machinesRevoke(machine.shortId))), 6))];
    };
    const open = erasesIn(answer.doc.waiting_deletions);
    const deletion = (session) => {
        const name = [session.atMs === null ? null : shortDate(session.atMs, nowMs), session.agent === null ? null : ACCOUNT.agent(session.agent), session.repo]
            .filter((part) => part !== null)
            .map((part) => terminalSafe(part))
            .join(" ");
        const shown = name === "" ? session.conversation : name;
        if (session.status !== "waiting")
            return wrap(ACCOUNT_STATUS.deleting(shown), 4);
        return [...wrap(ACCOUNT_STATUS.waitingLine(shown, dueText(session)), 4), ...wrap(ACCOUNT_STATUS.toCancel(command(COMMANDS.eraseCancel(session.conversation))), 6)];
    };
    return [
        ...lines,
        ...(recent.length === 0 ? [] : [...paragraph(ACCOUNT_STATUS.recent), ...recent.flatMap(signIn)]),
        ...(open.length === 0 ? [] : [...paragraph(ACCOUNT_STATUS.waiting), ...open.flatMap(deletion)]),
    ];
}
//# sourceMappingURL=status_account.js.map