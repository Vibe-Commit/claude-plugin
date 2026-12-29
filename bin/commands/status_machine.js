/**
 * `vibecommit status` from a folder that is not a git work tree — the MACHINE-level screen (0.7.0, design review D6 · 2A).
 *
 * Inside a repo `status` answers about that repo (§10.3). From anywhere else there is no repo to be about, and the old
 * answer — "Not a git repository" — was the very precondition 0.7.0 removes from `connect`. So it answers for the machine:
 * what is on, what is turned off, when anything last sent, where the dashboard is, and the three things to do next.
 *
 * Reads `grants.json`, `grants-account.json`, `projects.json` and session state; opens no transcript, makes no request and
 * writes nothing — the one bounded account sync (slice 2) is `statusVerb`'s, which runs before this and hands in its outcome.
 * It spawns one `git remote get-url` per per-clone consent (to count them as repos), and nothing else.
 *
 * ⚠ **`last sent` names no repo.** The drawn screen says `4 minutes ago · alexvibecommit/example-repo`, but session state
 * is kept under a one-way digest of the repo's path, so the machine-wide scan can say WHEN and not WHICH. Naming the repo
 * needs the digest inverted or a slug recorded beside it — a state-format change for another PR, reported to the design.
 * ⚠ **`owners` rows carry no clone count** ("3 clones here"): counting them is a filesystem scan (`scan`'s 2-3 s on a
 * heavy machine), which `status` must not pay. The row says what is true without one: later clones are covered.
 */
import { EXIT } from "../exit.js";
import { COMMANDS, PICKER, STATUS, URLS, relativeAge } from "../copy/index.js";
import { LOCAL } from "../copy/local.js";
import { emitJson } from "../json.js";
import { terminalSafe } from "../printable.js";
import { credentialProblemBlock } from "./credential_problem.js";
import { authCommandFor, channelCommand } from "../install.js";
import { loadCredential } from "../credential.js";
import { machineCapture, machineSummary, refusedFoldersNow, undecidedNow } from "../machine_state.js";
import { normalizeSlug } from "../consent.js";
import { lastSendOnMachine, writtenOffOnMachine } from "../state.js";
import { uploaderJson, uploaderRows, uploaderView } from "../uploader_view.js";
import { LABEL_GUTTER, WRAP_COLUMNS, glyph, labelled, paint, tildePath, truncatePath, wrap } from "../term.js";
import { writeFailure, writeLines } from "./context.js";
import { waitingLines, waitingNames } from "./held.js";
import { readAccountView } from "../grants_verb.js";
import { revokeThisMachine } from "./status_account.js";
import { heldSessionLines, heldSessions } from "../held_sessions.js";
import { oldSignInLines } from "../old_sign_in.js";
import { setupState } from "../setup_state.js";
import { agentConfigWarnLines, agentOwnWayLines, hookStateLines, setupUnfinished, setupUnfinishedJson, setupUnfinishedLines } from "./status_hooks.js";
/** §10.3 indents the gutter rows four columns under the state line. */
const ROW_INDENT = 4;
/** `rows` on the label gutter: the first carries the label, the rest hang under it. Values wrap at 80 columns. */
function rows(label, values) {
    if (values.length === 0)
        return [];
    const out = [];
    let line = "";
    const flush = () => {
        out.push(out.length === 0 ? labelled(ROW_INDENT, label, line) : `${" ".repeat(ROW_INDENT + LABEL_GUTTER)}${line}`);
        line = "";
    };
    for (const [i, value] of values.entries()) {
        const piece = i === 0 || line === "" ? value : `, ${value}`;
        if (line !== "" && ROW_INDENT + LABEL_GUTTER + line.length + piece.length > WRAP_COLUMNS) {
            flush();
            line = value;
        }
        else
            line += piece;
    }
    flush();
    return out;
}
/** A labelled row whose VALUE is a sentence: wrapped at 80 columns, the continuation hanging under the value. */
function sentenceRow(label, text) {
    const hang = ROW_INDENT + LABEL_GUTTER;
    const lines = wrap(text, hang);
    return lines.map((line, i) => (i === 0 ? labelled(ROW_INDENT, label, line.slice(hang)) : line));
}
/** How a repository that is on is named in its row: its slug, or its clone's path with the reason there is no slug (Q3). */
function repoRowName(entry, home) {
    if (entry.state === "slug" && entry.slug !== null)
        return entry.slug;
    const path = truncatePath(tildePath(entry.path ?? entry.key, home), 56);
    return entry.state === "missing" ? STATUS.missingClone(path) : STATUS.noRemoteClone(path);
}
/** Recent sessions' repos and folders nobody has chosen or turned off (R8 · D11 · B): the hook said nothing, so this is where they wait. */
function undecidedRows(ctx) {
    const names = undecidedNow(ctx.home, ctx.now().getTime() - UNDECIDED_WINDOW_MS);
    if (names.length === 0)
        return [];
    const shown = names.map((row) => (row.kind === "folder" || row.name.startsWith("/") ? truncatePath(tildePath(row.name, ctx.home), 56) : row.name));
    return [
        ...rows(STATUS.undecidedLabel, shown),
        ...wrap(STATUS.undecidedHint(channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect)), ROW_INDENT + LABEL_GUTTER),
    ];
}
/** Granted folders the server refused for good (C3): the hook stopped that target and said nothing, so this is where it is named. */
function refusedFolderRows(ctx) {
    const refused = refusedFoldersNow(ctx.home, ctx.now().getTime() - UNDECIDED_WINDOW_MS);
    if (refused.length === 0)
        return [];
    return [
        ...rows(STATUS.refusedFolderLabel, refused.map((row) => STATUS.refusedFolder(truncatePath(tildePath(row.folder, ctx.home), 56)))),
        ...wrap(STATUS.refusedFolderWhy, ROW_INDENT + LABEL_GUTTER),
    ];
}
/** "Recent": Claude Code keeps about 30 days of transcripts, so a name older than that has nothing left to capture. */
const UNDECIDED_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
/**
 * Slice 2 (S4), brief §3.3: what the user's account grants that this machine has not named, and the changes queued for it.
 * Between `off` and `held`; and on a machine that names nothing, right under the heading.
 */
function accountRows(ctx, view) {
    const out = [];
    if (view.notHere.length > 0) {
        // #7 (round prb1, W8): the server's names, printed as the terminal's text.
        out.push(...rows(STATUS.accountLabel, view.notHere.map((name) => terminalSafe(name))));
        out.push(...wrap(STATUS.accountNotHere(channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect)), ROW_INDENT + LABEL_GUTTER));
    }
    const retrying = view.pending - view.pendingRejected;
    if (view.pendingRejected > 0)
        out.push(...sentenceRow(STATUS.pendingRefusedLabel, STATUS.pendingRejectedValue(view.pendingRejected)));
    if (retrying > 0)
        out.push(...sentenceRow(view.pendingRejected > 0 ? "" : STATUS.pendingLabel, STATUS.pendingValue(retrying)));
    return out;
}
/**
 * "0.8.0 truth fixes" F6: the same `on account` and `pending` rows, for the screen of a repo. They are about the machine and the
 * account, not the repo, but they are what notice 10, `connect`'s "They stay granted on your account" and the README say `status`
 * lists, and a person reads `status` from inside a clone. Empty when there is nothing to say (or `grants.json` is unreadable).
 * Text only: the in-repo `--json` document is unchanged.
 */
export function accountRowsFor(ctx, sync) {
    const capture = machineCapture(ctx.home);
    if (capture.kind === "unreadable")
        return [];
    const view = readAccountView(ctx.home, capture.kind === "on" ? capture.perClone.flatMap((c) => (c.slug === null ? [] : [normalizeSlug(c.slug)])) : [], sync);
    return view === null ? [] : accountRows(ctx, view);
}
export function machineStatus(ctx, argv, sync = { kind: "skipped" }, deps, account = [], 
/** `status`: what local mode has to say. */
local = null) {
    const capture = machineCapture(ctx.home);
    // CR-PRB T9a (plan §4.4a). Machine-level status names no clone, so it passes no toplevels and never evaluates (b) (ENG-29).
    const setup = setupState({ home: ctx.home, env: ctx.env, selfPath: ctx.selfPath, grantsOn: capture.kind === "on", toplevels: [], syncUnauthorized: false }, deps);
    // Branch (a) only: the heading says setup is unfinished. Repairs never change it (ENG-3).
    const unfinished = setupUnfinished(setup);
    // Slice 2 (S4). `null` when `grants.json` is unreadable: the pending queue is unknowable, so no account rows.
    const view = capture.kind === "unreadable"
        ? null
        : readAccountView(ctx.home, capture.kind === "on" ? capture.perClone.flatMap((c) => (c.slug === null ? [] : [normalizeSlug(c.slug)])) : [], sync);
    const undecidedJson = argv.includes("--json") ? undecidedNow(ctx.home, ctx.now().getTime() - UNDECIDED_WINDOW_MS) : [];
    const refusedJson = argv.includes("--json") ? refusedFoldersNow(ctx.home, ctx.now().getTime() - UNDECIDED_WINDOW_MS) : [];
    const load = loadCredential({ env: ctx.env, home: ctx.home });
    const last = lastSendOnMachine(ctx.home);
    const nowMs = ctx.now().getTime();
    const upload = uploaderView(ctx.home, ctx.env, nowMs);
    const held = argv.includes("--json") ? heldSessions(ctx.home, ctx.env, ctx.now().getTime()) : 0;
    const writtenOff = writtenOffOnMachine(ctx.home);
    const waiting = waitingNames(ctx.home);
    if (argv.includes("--json")) {
        if (load.kind !== "ok" && load.kind !== "absent") {
            writeFailure(ctx, credentialProblemBlock(load, authCommandFor(ctx.env, ctx.selfPath)), "status");
            return EXIT.failure;
        }
        const on = capture.kind === "on";
        emitJson(ctx.stdout, "status", on ? "on" : "off", {
            scope: "machine",
            owners: on ? capture.grants.owners : [],
            repos: on ? capture.grants.repos : [],
            excluded: on ? capture.grants.excluded : [],
            per_clone: on ? capture.perClone.length : 0,
            // Any-folder capture (R3 · R8): present only when there is something to say, so a machine with no folders and nothing
            // undecided keeps the exact document it always had (the key set is a pinned contract).
            ...(on && capture.folders.length > 0 ? { folders: capture.folders } : {}),
            ...(undecidedJson.length > 0 ? { undecided: undecidedJson } : {}),
            // C3: a granted folder the server refused (another member's machine uploaded that path first). Same rule: only when non-empty.
            ...(refusedJson.length > 0 ? { refused_folders: refusedJson.map((row) => ({ folder: row.folder, at_ms: row.at })) } : {}),
            // Admin approval is retired (spec §5.3, A78): always `[]`. The key stays so a reader of the 0.7.0+ document keeps its shape.
            org_pending: [],
            grants_unreadable: capture.kind === "unreadable",
            // U7 (plan §3.8): the background uploader. ⛔ A contract change, recorded in `json-read-verbs.test.ts`.
            uploader: uploaderJson(upload),
            // Only when there is something to say: the key set is a pinned contract.
            ...(held > 0 ? { held_since_local_mode: held } : {}),
            ...(waiting.length > 0 ? { not_in_account: waiting } : {}),
            // Slice 2 (S4): the last synced account state (`null` before the first sync); what it grants that this machine has not
            // named (an owner as `owner/`); the changes queued for it; and how many of those the server refused in this run.
            account: view === null || view.account === null
                ? null
                : {
                    owners: view.account.owners,
                    repos: view.account.repos,
                    excluded: view.account.excluded,
                    epoch: view.account.epoch,
                    synced_at: view.account.synced_at,
                },
            account_not_here: view === null ? [] : view.notHere,
            pending: view === null ? 0 : view.pending,
            pending_rejected: view === null ? 0 : view.pendingRejected,
            last_send: last === null ? null : { at_ms: last.at, seq: last.seq },
            // The same object as a repository's document, zeros included, summed over the machine. ⛔ A contract change, recorded in `status-machine.test.ts`.
            written_off: { bytes: writtenOff.bytes, gaps: writtenOff.gaps, sessions: writtenOff.sessions },
            ...(local === null ? { dashboard: URLS.dashboard } : { local: local.json }),
            credential: load.kind === "ok" ? load.credential.source : null,
            // CR-PRB T9a (DX-1): present only when branch (a) holds.
            ...setupUnfinishedJson(ctx, setup),
        });
        return on ? EXIT.ok : EXIT.notConnected;
    }
    // `ok` only when something is on and nothing was lost, as in a repository; `warn` for "nothing is" and for an unreadable file (§13.2 glyph).
    const kind = capture.kind === "on" && !unfinished && writtenOff.gaps === 0 && local?.fault == null ? "ok" : "warn";
    const heading = local?.fault === "deleting" ? LOCAL.deleteHeading : unfinished
        ? STATUS.setupUnfinishedHeading
        : capture.kind === "on"
            ? PICKER.onFor(machineSummary(capture))
            : STATUS.offMachine;
    const lines = [`  ${paint(ctx.colour, kind, glyph(ctx.colour, kind))} ${paint(ctx.colour, "strong", heading)}`];
    lines.push(...(unfinished ? setupUnfinishedLines(ctx) : []));
    if (capture.kind === "unreadable") {
        lines.push("", ...wrap(STATUS.grantsUnreadable(channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect)), 2));
    }
    else if (capture.kind === "on") {
        const { grants } = capture;
        for (const [i, owner] of grants.owners.entries()) {
            lines.push(labelled(ROW_INDENT, i === 0 ? STATUS.ownersLabel : "", `${owner}/  ${STATUS.ownerTail}`));
        }
        // ⛔ ONE LIST, whose length is the heading's count (Q3): a clone with no remote, or gone, is a row like any other.
        lines.push(...rows(STATUS.reposLabel, capture.repoEntries.map((entry) => repoRowName(entry, ctx.home))));
        lines.push(...rows(STATUS.foldersLabel, capture.folders.map((path) => truncatePath(tildePath(path, ctx.home), 60))));
        lines.push(...refusedFolderRows(ctx));
        lines.push(...rows(STATUS.offLabel, grants.excluded));
        lines.push(...undecidedRows(ctx));
        if (view !== null)
            lines.push(...accountRows(ctx, view));
        lines.push(...waitingLines(ctx, waiting, ROW_INDENT));
    }
    // A machine that names nothing still shows what its account grants and what is queued, right under the heading.
    if (capture.kind === "none")
        lines.push(...undecidedRows(ctx));
    if (capture.kind === "none" && view !== null)
        lines.push(...accountRows(ctx, view));
    // Repairs (c) and (f), and the predicate's `unknown`. Machine-level, so no (b) line (none was evaluated).
    lines.push(...hookStateLines(ctx, setup, capture.kind === "on"));
    // T8 (4.2, DX-13): an agent config this installer refuses or cannot write (outside the 4.4a predicate).
    lines.push(...agentConfigWarnLines(ctx));
    if (last !== null)
        lines.push(labelled(ROW_INDENT, local === null ? STATUS.lastSuccessLabel : LOCAL.savedLabel, relativeAge(last.at, nowMs)));
    lines.push(...uploaderRows(upload, nowMs, ROW_INDENT, local !== null));
    lines.push(...(local === null ? [labelled(ROW_INDENT, STATUS.dashboardLabel, paint(ctx.colour, "accent", URLS.dashboard))] : [...local.rows, ...local.problem]));
    if (writtenOff.gaps > 0)
        lines.push("", ...wrap(STATUS.writtenOff(writtenOff.bytes, writtenOff.sessions), 2));
    if (capture.kind === "on")
        lines.push(...agentOwnWayLines(ctx));
    lines.push(...account, ...heldSessionLines(ctx), ...oldSignInLines(ctx));
    const pairs = [
        [STATUS.changeLabel, channelCommand(ctx.env, ctx.selfPath, COMMANDS.connect)],
        ...(capture.kind === "on" ? [[STATUS.turnOffInside, channelCommand(ctx.env, ctx.selfPath, COMMANDS.off)]] : []),
        ...(local === null ? [revokeThisMachine(ctx)] : []),
    ];
    const width = Math.max(...pairs.map(([label]) => label.length));
    lines.push("", ...pairs.map(([label, value]) => {
        const painted = value.startsWith("https://") ? paint(ctx.colour, "accent", value) : value;
        return `  ${`${label}:`.padEnd(width + 2)}${painted}`;
    }));
    writeLines(ctx.stdout, lines);
    // Exit 3 when nothing is captured, as `status` in a repo that is off does — a wrapper can branch on it.
    return capture.kind === "on" ? EXIT.ok : EXIT.notConnected;
}
//# sourceMappingURL=status_machine.js.map