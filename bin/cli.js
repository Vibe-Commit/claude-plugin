/**
 * `vibecommit` — CLI entry point.
 *
 * Verb bodies that are NOT here, each an owned task in
 * `coordination/CAPTURE_REFACTOR_TASKS.md`:
 *
 *   why  CR-086   report  CR-108   connect's live-capture ending  CR-025
 *   status/off output spec  CR-021   failure policy  CR-018
 *   repo binding key + X-Repo-Slug  CR-017 / CR-019
 *
 * What IS established here, and must not be undone by those tasks:
 *   - no user-facing string literal in a command body (CR-090 → `src/copy/`)
 *   - the exit-code contract is split hook vs interactive (CR-022 → `src/exit.ts`)
 *   - one commit-header renderer taking the grade (CR-090 → `src/copy/grades.ts`)
 *   - every escape sequence comes from `src/term.ts` (DESIGN.md §13.2)
 *   - the hook contract is enforced by the entry, not by each verb
 */
/**
 * The INTERACTIVE half of the CLI: every verb a person types.
 *
 * ⛔ THIS FILE IS LOADED BY `index.ts` WITH A DYNAMIC `import()`, ONLY AFTER THE HOOK, THE UPLOAD WORKER AND THE GIT
 * HOOK VERBS HAVE BEEN DISPATCHED. It used to be `index.ts` itself, which statically imported every verb, so a
 * `vibecommit hook` process paid for `auth`, `connect`, `status` and the whole OAuth stack it never runs (import 389 ms
 * against 132 ms for `hooks/entry.js`, at load 50-89). `test/load-path.test.ts` fails the build if a value import of an
 * interactive verb is put back on a hook path.
 */
import { existsSync, writeSync } from "node:fs";
import { homedir } from "node:os";
import { Writable } from "node:stream";
import { DIALECTS, resolveAgentId } from "./agents/registry.js";
import { agentsNamed, bareTokens, checkArgs, flagValue, isCheckedVerb, orList, redactCredential, typedLine } from "./args.js";
import { auth } from "./commands/auth.js";
import { browserCredential } from "./commands/browser_credential.js";
import { updateNudge } from "./update_nudge.js";
import { commitScopeNotice } from "./commit_scope_notice.js";
import { connect } from "./commands/connect.js";
import { erase } from "./commands/erase.js";
import { finalize } from "./commands/finalize.js";
import { integrations } from "./commands/integrations.js";
import { machines } from "./commands/machines.js";
import { offVerb, statusVerb } from "./commands/status.js";
import { report } from "./commands/report.js";
import { backfill, backfillForConnect } from "./commands/backfill.js";
import { scan } from "./commands/scan.js";
import { why } from "./commands/why.js";
import { readVerb } from "./commands/read.js";
import { resumeVerb } from "./commands/resume.js";
import { defaultTempRoots } from "./temp_roots.js";
import { ARGS, AUTH, COMMANDS, HELP, INTERNAL, USAGE } from "./copy/index.js";
import { INGEST_TOKEN_PREFIX } from "./credential.js";
import { EXIT } from "./exit.js";
import { writeFailure, writeLines } from "./commands/context.js";
import { offLocalDelete, waitingLines } from "./commands/off_local.js";
import { HISTORY } from "./copy/history.js";
import { LOCAL } from "./copy/local.js";
import { authCommandFor, channelCommand, installChannel } from "./install.js";
import { historyPath } from "./local_package.js";
import { deleteDue, looksAtLocal, modeAt, modeFileUnusable } from "./mode.js";
import { spawnUploader } from "./uploader_wake.js";
import { uploaderView } from "./uploader_view.js";
import { deleteOldSignIn } from "./old_sign_in.js";
import { whatWasLeft } from "./to_local.js";
import { renderJsonError } from "./json.js";
import { readAncestry } from "./process_ancestry.js";
import { readPiped, readStdin } from "./stdin.js";
import { LABEL_GUTTER, renderErrorBlock, resolveColour, wrap } from "./term.js";
import { askLine, screenFor } from "./terminal.js";
import { verbStartRetryRuns } from "./verb_start.js";
import { CLIENT_VERSION } from "./version.js";
import { VERBS, VERB_GROUPS, isVerb } from "./verbs.js";
// `CR-216/U2` adds `auth`, and adding it MOVES `test/help.golden.txt` — which
// `CR-084d` and the `post-commit` note below were both careful not to do. The
// difference is the point: those two are a FLAG and a HIDDEN verb, neither of
// which a human types, so moving the golden file for them would have been noise.
// `auth` is typed by a human on a new machine before anything else works, so a
// help screen that omitted it would be the defect one layer up. The golden file
// exists to make a change to that screen deliberate, not to make it impossible.
/** The verbs with a `--json` mode (`src/json.ts`'s `JsonVerb`): a failure under the flag is a document, not a block. */
const JSON_VERBS = ["status", "why", "report", "scan"];
export { VERBS, isVerb };
/**
 * `--help`, wrapped hard at 80 columns per DESIGN.md §13.4.
 *
 * Never reflows to `process.stdout.columns`: identical commands must emit
 * identical bytes, or issue-paste, screenshots and every golden-file test of the
 * copy break. `test/help-golden.test.ts` is that golden file.
 *
 * No SGR here at all. Colour would have to be resolved before help could be
 * rendered, and help is the one surface where structure alone is enough —
 * indentation and the label gutter carry it, which is §13.1's point about
 * `NO_COLOR` being a lossless degradation rather than a downgrade.
 */
export function renderHelp(env = process.env, selfPath = process.argv[1] ?? "") {
    // PR-A T14 (plan 4.3). The two channel lines take the channel's command (CEO-13): on a plugin-only machine there is no
    // `vibecommit` on PATH, so printing it would send a person to a command that does not exist.
    const lines = [
        ...wrap(HELP.tagline, 2),
        "",
        ...wrap(`${USAGE.usageLabel} ${HELP.usage}`, 2),
        ...wrap(`${HELP.startHereLabel} ${channelCommand(env, selfPath, HELP.startHereCommand)}`, 2),
    ];
    // The name column fits the longest verb and one space, so a verb as long as `integrations` never runs into its text.
    const nameColumn = Math.max(LABEL_GUTTER, ...Object.values(VERB_GROUPS).flatMap((verbs) => verbs.map((verb) => verb.length + 1)));
    for (const [label, verbs] of Object.entries(VERB_GROUPS)) {
        lines.push("", ...wrap(label, 2));
        for (const verb of verbs) {
            // The description is wrapped on its own and the verb column is written over
            // the first line's indent. Wrapping `verb + padding + description` as one
            // string would not work: `wrap` normalises whitespace, so the fixed gutter
            // would collapse to a single space.
            const head = `    ${verb.padEnd(nameColumn)}`;
            const body = wrap(HELP.short[verb], head.length);
            lines.push(head + body[0].slice(head.length), ...body.slice(1));
        }
    }
    lines.push("", ...wrap(`${HELP.helpOneLabel} ${channelCommand(env, selfPath, HELP.helpOneCommand)}`, 2), ...wrap(`${USAGE.docsLabel} ${HELP.docsUrl}`, 2));
    return lines.join("\n");
}
export function interactiveContext(argv) {
    const stdinIsTty = process.stdin.isTTY === true;
    const screen = screenFor(stdinIsTty, process.stdout, process.stderr);
    return {
        env: process.env,
        home: homedir(),
        cwd: process.cwd(),
        nodeVersion: process.versions.node,
        // `CR-183`. Resolved from argv HERE, the same pure read the hook branch at
        // the bottom of this file makes — `connect` needs it to know whether the
        // agent it was told about has a way to find the running session at all.
        agentId: resolveAgentId(argv),
        // D-TEMP (T5): the production picker and offer leave temporary folders out unless granted. Set here and nowhere else.
        tempRoots: defaultTempRoots(),
        colour: resolveColour({
            env: process.env,
            isTty: process.stdout.isTTY === true,
            noColorFlag: argv.includes("--no-color"),
            json: argv.includes("--json"),
        }),
        stdinIsTty,
        stdout: screen.stdout,
        stderr: process.stderr,
        ask: (question) => askLine(process.stdin, screen.forQuestion(), question),
        now: () => new Date(),
        selfPath: process.argv[1] ?? "",
    };
}
/** The unknown-command block (PR 7, Q6): a code, and the way to the command list as the LAST line. No help dump. */
function unknownCommand(name, argv) {
    const colour = resolveColour({
        env: process.env,
        isTty: process.stderr.isTTY === true,
        noColorFlag: argv.includes("--no-color"),
        json: false,
    });
    process.stderr.write(`${renderErrorBlock({
        kind: "bad",
        code: "UNKNOWN_COMMAND",
        what: USAGE.unknownCommandWhat(redactCredential(name)),
        why: [],
        fixLabel: USAGE.unknownCommandFix,
        fixes: [channelCommand(process.env, process.argv[1] ?? "", USAGE.unknownCommandHelp)],
    }, colour).join("\n")}\n`);
    return EXIT.usage;
}
/**
 * T22a (ENG-32, ENG-42): a token that IS a credential, or whose value after its first `=` is one. `acme/my_vcik_tool` is not:
 * the match is at the start only, so a name that merely contains the prefix passes.
 */
function isCredentialShaped(token) {
    if (token.startsWith(INGEST_TOKEN_PREFIX))
        return true;
    const eq = token.indexOf("=");
    return eq >= 0 && token.slice(eq + 1).startsWith(INGEST_TOKEN_PREFIX);
}
/**
 * One exit path for the two refusals (review fix, json.ts's contract). Under `--json` on a JSON verb the failure is ONE
 * document on stdout and NOTHING on stderr, as every other `--json` failure is; otherwise the text block goes to stderr.
 * The same exit code either way. A block never carries the credential's value, so neither stream can.
 */
function refuse(argv, block) {
    if (argv.includes("--json") && JSON_VERBS.includes(argv[0] ?? "")) {
        process.stdout.write(renderJsonError(argv[0], block));
        return EXIT.usage;
    }
    const colour = resolveColour({
        env: process.env,
        isTty: process.stderr.isTTY === true,
        noColorFlag: argv.includes("--no-color"),
        json: false,
    });
    process.stderr.write(`${renderErrorBlock(block, colour).join("\n")}\n`);
    return EXIT.usage;
}
/**
 * The `CREDENTIAL_IN_ARGV` block, the same copy `auth` prints (`AUTH.argv*`). It names no token: the value is printed nowhere.
 * Runs before anything else in `main()`, so `vibecommit vcik_…` never reaches `UNKNOWN_COMMAND`, which echoes the token.
 */
function credentialRefusal(argv) {
    const self = process.argv[1] ?? "";
    return refuse(argv, {
        kind: "bad",
        code: "CREDENTIAL_IN_ARGV",
        what: AUTH.argvWhat,
        why: [AUTH.argvWhy],
        fixLabel: AUTH.argvFix,
        fixes: [channelCommand(process.env, self, COMMANDS.authPaste), AUTH.argvFixStdin(authCommandFor(process.env, self))],
    });
}
/**
 * FB5: `vibecommit <verb>` followed by the verb's own arguments, with the one token at `index` replaced by `suggestion`.
 * FD3: null, so the fix stays `--help`, unless (a) the corrected argv passes the check in full, (b) every token of the line is
 * shell-safe, and (c) it is not a `help <verb>` request (a corrected line there would run the verb, not show its help).
 */
function correctedLine(verb, index, suggestion, argv, agentIds) {
    if (argv[0] === "help")
        return null;
    const args = argv.slice(1).map((token, i) => (i === index ? suggestion : token));
    if (checkArgs(verb, args, agentIds) !== null)
        return null;
    return typedLine(verb, args);
}
/**
 * T22a, D-ARGS, DX-2: the refusal block for the shared check. The `what` names the token (cut at 40, `--flag=…` without its value).
 * The last line is a runnable command: the corrected command where there is one (printed, never run), else `--help`.
 * Nothing is read, asked or sent before this runs.
 */
function argumentRefusal(verb, refusal, argv) {
    const self = process.argv[1] ?? "";
    const helpFix = channelCommand(process.env, self, ARGS.helpCommand(verb));
    if (refusal.kind === "needs-value") {
        return refuse(argv, {
            kind: "bad",
            code: "ARGUMENT_NEEDS_VALUE",
            what: ARGS.needsValueWhat(refusal.shown),
            why: [ARGS.acceptsWhy(helpFix), ARGS.nothingRead],
            fixLabel: ARGS.fixLabel,
            fixes: [helpFix],
        });
    }
    const why = [
        ARGS.acceptsWhy(helpFix),
        ...(refusal.accepted === null ? [] : [ARGS.agentIdsWhy(orList(refusal.accepted))]),
        ...(refusal.suggestion === null ? [] : [ARGS.didYouMean(refusal.suggestion)]),
        ARGS.nothingRead,
    ];
    // A did-you-mean fix is the corrected command, so it gets its own label; the --help fix keeps `See what it takes:`.
    // FB5 (review finding 12): the corrected command is the REAL argv with only the one bad token replaced. Any other token that
    // carries a credential is redacted, so the line never re-prints one.
    const corrected = refusal.suggestion === null || refusal.kind !== "unrecognized"
        ? null
        : (() => {
            const line = correctedLine(verb, refusal.index, refusal.suggestion, argv, DIALECTS.map((dialect) => dialect.id));
            return line === null ? null : channelCommand(process.env, self, redactCredential(line));
        })();
    return refuse(argv, {
        kind: "bad",
        code: "UNRECOGNIZED_ARGUMENT",
        what: ARGS.unrecognizedWhat(refusal.shown, verb),
        why,
        fixLabel: corrected === null ? ARGS.fixLabel : ARGS.fixLabelCorrected,
        fixes: [corrected ?? helpFix],
    });
}
async function main(argv) {
    const [verb] = argv;
    // T22a, ENG-32: FIRST the credential check over every token, then the shared argument check for the verb, and only then the
    // rest of `main()` (`UNKNOWN_COMMAND`, `--help`, `help <verb>`, and the pending-revoke retry below), so a refused argument
    // reads nothing and makes no request.
    if (argv.some(isCredentialShaped))
        return credentialRefusal(argv);
    const checked = verb === "help" ? argv[1] : verb;
    // FB1 (review finding 2): `auth`'s own rule is that ANY positional token is a pasted credential, whatever its shape, so it runs
    // here, before the shared flag check. `auth --pastee "“vcik_…”"` is then CREDENTIAL_IN_ARGV, not UNRECOGNIZED_ARGUMENT.
    if (checked === "auth" && bareTokens("auth", argv.slice(verb === "help" ? 2 : 1)).length > 0)
        return credentialRefusal(argv);
    // FD6 (review 2, finding 6): `auth` takes no names, so ANY token that contains the prefix is a pasted credential, whatever sits in front
    // of it (`--paste=“vcik_…”` has a smart quote after its `=`, which isCredentialShaped does not look past).
    if (checked === "auth" && argv.slice(verb === "help" ? 2 : 1).some((token) => token.includes(INGEST_TOKEN_PREFIX)))
        return credentialRefusal(argv);
    if (isCheckedVerb(checked)) {
        const refusal = checkArgs(checked, argv.slice(verb === "help" ? 2 : 1), DIALECTS.map((dialect) => dialect.id));
        if (refusal !== null)
            return argumentRefusal(checked, refusal, argv);
    }
    if (verb === undefined || verb === "--help" || verb === "-h") {
        process.stdout.write(`${renderHelp()}\n`);
        return EXIT.ok;
    }
    if (verb === "--version" || verb === "-v") {
        process.stdout.write(`${CLIENT_VERSION}\n`);
        return EXIT.ok;
    }
    // PR-A T14: `help <verb>` is `<verb> --help`, byte for byte (the same screen, through the same verb). `help` alone is the
    // top-level help. `help <unknown>` is the unknown-command block, naming what was asked for.
    if (verb === "help") {
        const target = argv[1];
        if (target === undefined) {
            process.stdout.write(`${renderHelp(process.env, process.argv[1] ?? "")}\n`);
            return EXIT.ok;
        }
        if (isVerb(target))
            return await runVerb(target, [target, "--help"], interactiveContext(argv));
        return unknownCommand(target, argv);
    }
    if (!isVerb(verb))
        return unknownCommand(verb, argv);
    const ctx = interactiveContext(argv);
    const left = whatWasLeft();
    if (left !== null)
        writeLines(ctx.stderr, wrap(left === "halfway" ? LOCAL.switchFinished : LOCAL.cloudWasBack, 2));
    const stopped = argv.includes("--help") || argv.includes("-h") ? null : stoppedByMode(ctx, verb, argv);
    if (stopped !== null)
        return stopped;
    if ((verb === "connect" || verb === "auth") && !argv.includes("--help") && !argv.includes("-h"))
        writeLines(ctx.stderr, deleteOldSignIn(ctx.home));
    // Slice 2 (S4, R3-11): a credential `g` made and did not keep is revoked by the NEXT verb that runs — once, at its start, silent,
    // needing no credential, inside one 3 s bound across every row. Not for `--help`, not for `scan` (network-free by contract,
    // README), not for a `--stdin`, piped or no-terminal `auth` (below), and never from a hook (this is the verb path; hooks branch off at the bottom of this file).
    // F8 (L10): nor for `auth` run with `--stdin`, piped or with no terminal ("it only saves the credential" stays exactly true of it).
    // 0.17.4: the decision is `verbStartRetryRuns` (verb_start.ts), which `auth` also reads to choose its paste whys.
    if (verbStartRetryRuns(verb, argv, ctx)) {
        // Loaded HERE, on the verb path only (the connect.ts rule): `vibecommit hook` never imports the module that holds a token.
        const { retryPendingRevokes } = await import("./pending_revoke.js");
        await retryPendingRevokes(ctx.home, ctx.env, globalThis.fetch, ctx.now());
    }
    const code = await runVerb(verb, argv, ctx);
    // `13A`: the nudge is the LAST line of a verb that SUCCEEDED — never after an error (the §13.6 fix
    // line must stay last) and never with `--json`. It lives here, not in the verbs, so no verb's own
    // output or exit path can reach it by accident; `updateNudge` itself fails silent.
    if (code === EXIT.ok &&
        (verb === "status" || verb === "connect" || verb === "auth") &&
        !argv.includes("--json") &&
        !argv.includes("--help") &&
        !argv.includes("-h")) {
        // D33: the one-time notice that existing grants cover more now. Before the nudge, so an update line stays last.
        const notice = commitScopeNotice(ctx, verb);
        if (notice.length > 0)
            process.stdout.write(`${notice.join("\n")}\n`);
        const lines = await updateNudge(ctx);
        if (lines.length > 0)
            process.stdout.write(`${lines.join("\n")}\n`);
    }
    return code;
}
const NEED_AN_ACCOUNT = ["auth", "machines", "integrations"];
/** The exit of a command that can't run in this computer's mode, once it has said so. Null: it can. */
function stoppedByMode(ctx, verb, argv) {
    // The two commands that put it right say themselves what this computer does from now on.
    const saysWhich = verb === "connect" && (argv.includes("--local") || argv.includes("--cloud"));
    if (modeFileUnusable(ctx.home) && !saysWhich) {
        const json = argv.includes("--json") ? (JSON_VERBS.find((one) => one === verb) ?? null) : null;
        writeFailure(ctx, { kind: "bad", code: "MODE_FILE_UNUSABLE", what: LOCAL.modeFileWhat, why: [LOCAL.modeFileWhy], fixLabel: LOCAL.modeFileFix, fixes: LOCAL.modeFixes.map((command) => channelCommand(ctx.env, ctx.selfPath, command)) }, json);
        return EXIT.failure;
    }
    const due = deleteDue(ctx.home);
    // From the cloud's mode too: local mode would begin with records that somebody asked to delete.
    const toLocal = verb === "connect" && argv.includes("--local") && !argv.includes("--help") && !argv.includes("-h");
    if (due !== null && (modeAt(ctx.home) === "local" || toLocal) && !["off", "status", "scan"].includes(verb) && !argv.includes("--cloud")) {
        writeLines(ctx.stderr, waitingLines(ctx, due));
        return EXIT.failure;
    }
    if (modeAt(ctx.home) !== "local" || !NEED_AN_ACCOUNT.includes(verb))
        return null;
    ctx.stderr.write(`${wrap(LOCAL.noAccount(verb, channelCommand(ctx.env, ctx.selfPath, LOCAL.toCloudCommand)), 2).join("\n")}\n`);
    return EXIT.failure;
}
/** The real browser beat for `auth` and `connect`: the real network and the real clock, plus `--device`. */
const realBrowser = (ctx, retry, options) => browserCredential(ctx, retry, {}, options);
/** `--agents` as the registry's ids. The shared check has refused a name that is none of them. */
function agentsOf(value) {
    const named = value === null ? null : agentsNamed(value, DIALECTS.map(({ id }) => id));
    return named === null || "unknown" in named ? null : DIALECTS.map(({ id }) => id).filter((id) => named.ids.includes(id));
}
async function runVerb(verb, argv, ctx) {
    if (looksAtLocal(ctx.home) && !argv.includes("--help") && !argv.includes("-h")) {
        if (!existsSync(historyPath(ctx.home))) {
            writeLines(ctx.stdout, wrap(HISTORY.nothingHere, 2));
            return EXIT.empty;
        }
        const { behind, commits } = uploaderView(ctx.home, ctx.env, ctx.now().getTime());
        if (behind.sessions + commits.waiting > 0)
            spawnUploader(ctx.selfPath, ctx.home, ctx.env, ["--local"]);
    }
    switch (verb) {
        case "auth":
            // `CR-216/U2`. Both readers are injected here rather than reached for
            // inside the verb, the same way `why` takes its reader: the suite drives
            // every arm, and neither a TTY nor a pipe can be typed into by a test.
            return await auth(ctx, argv.slice(1), {
                readSecret: readSecretFromTty,
                readStdin,
                readPiped,
                // `CR-226`. The browser mint, first on a terminal; the two readers above
                // stay the fallback. Injected HERE and nowhere else — the verb's default
                // is paste-only, so this line is what makes the route reachable.
                browser: realBrowser,
                // 4.12. No `connect` dep: a save ends at the saved line and the next-step line. `connect` is the one front door.
                // R3-7: a credential this verb saves, off the chain, is synced before it returns (only on a machine that has synced before).
                account: { fetch: globalThis.fetch },
            });
        case "connect":
            // `--sign-in` (CR-084d) is a FLAG, not a verb: `VERBS` is what `renderHelp`
            // iterates, so a sixth verb would move `test/help.golden.txt`, and the
            // brief for this task is explicit that the golden file must not move.
            // `CR-226`: the browser beat for a fresh machine. Same rule as `auth` —
            // `connect`'s default never opens a browser, so without this argument the
            // route is unreachable from the install path.
            // `TODOS[184]`: `help` added — `connect` has no `argv` param, so its `--help`/`-h` check reads this
            // option field, computed the same way `signIn` already is.
            if (argv.includes("--local") && argv.includes("--cloud") && !argv.includes("--help") && !argv.includes("-h")) {
                ctx.stderr.write(`${wrap(LOCAL.notBoth, 2).join("\n")}\n`);
                return EXIT.usage;
            }
            if (argv.includes("--read-old-sessions") && (argv.includes("--cloud") || (modeAt(ctx.home) !== "local" && !argv.includes("--local"))) && !argv.includes("--help") && !argv.includes("-h")) {
                ctx.stderr.write(`${wrap(LOCAL.onlyLocal(channelCommand(ctx.env, ctx.selfPath, COMMANDS.backfill)), 2).join("\n")}\n`);
                return EXIT.usage;
            }
            if (flagValue(argv, "--upload-history") !== null && !argv.includes("--cloud") && !argv.includes("--help") && !argv.includes("-h")) {
                ctx.stderr.write(`${wrap(HISTORY.onlyCloud, 2).join("\n")}\n`);
                return EXIT.usage;
            }
            return await connect(ctx, {
                signIn: argv.includes("--sign-in"),
                // `CR-234d`: sign in by code.
                device: argv.includes("--device"),
                // `D28`: the typed prompt even on a terminal — the checklist's way out for a screen reader.
                typed: argv.includes("--typed"),
                ...(argv.includes("--local") ? { mode: "local" } : argv.includes("--cloud") ? { mode: "cloud" } : {}),
                // T7 (4.9, B3): `--no-backfill` skips the offer and the test capture.
                noBackfill: argv.includes("--no-backfill"),
                readOldSessions: argv.includes("--read-old-sessions"),
                uploadHistory: flagValue(argv, "--upload-history")?.split(",").map((name) => name.trim()).filter((name) => name !== "") ?? null,
                help: argv.includes("--help") || argv.includes("-h"),
                // CR-PRB T12 (4.11): the bare arguments are names (`owner/repo`, `owner/`); `connect` checks each one before it reads anything.
                names: bareTokens("connect", argv.slice(1)),
                github: flagValue(argv, "--github"),
                agentFlag: argv.find((token) => token.startsWith("--agent=")) ?? null,
                agents: agentsOf(flagValue(argv, "--agents")),
                // Round prb1 #10: a refusal's retry repeats the command as typed, `--no-color` included.
                noColor: argv.includes("--no-color"),
            }, 
            // `D14`/`D15`: the backfill offer after "Capture is on" (PR 5's `backfillForConnect`).
            // Slice 2: `account` is the network for the sync, the "on your account" group, `g` and the joining-machine question.
            { browser: realBrowser, backfill: backfillForConnect, account: { fetch: globalThis.fetch }, tools: { ancestry: readAncestry } });
        case "scan":
            // `D33 · 27A`. Read-only, no network, and a public verb so an agent can list capturable repos
            // without entering a consent flow. Reads its own `--json` like `status`.
            return scan(ctx, argv.slice(1));
        case "backfill":
            // `D14`/`D15`. Asks first (default N), uploads earlier sessions one at a time, no commit links. Takes no arguments.
            return await backfill(ctx, argv.slice(1));
        case "status":
            // `argv.slice(1)` for the same reason `why` and `report` take it: `status`
            // reads its own `--json` flag rather than this package acquiring an
            // argument parser it has deliberately never had (DESIGN.md §13.3).
            // Slice 2 (S4): one bounded account sync first, then the screen. The sync only refreshes the files `status` reads.
            return await statusVerb(ctx, argv.slice(1), { fetch: globalThis.fetch });
        case "off":
            // `TODOS[184]`: `off` now takes its trailing argv, so a stray argument (including `--help`
            // landing here by accident) can no longer silently revoke consent.
            // Slice 2 (S4): the turn-off is local first; with a credential it is then queued for the account and synced once.
            if (["--local", "--delete", "--cancel"].some((flag) => argv.includes(flag)) && !argv.includes("--help") && !argv.includes("-h"))
                return await offLocalDelete(ctx, argv.slice(1), { ancestry: readAncestry });
            return await offVerb(ctx, argv.slice(1), { fetch: globalThis.fetch });
        case "erase":
            return await erase(ctx, argv.slice(1), { fetch: globalThis.fetch, ancestry: readAncestry });
        case "machines":
            return await machines(ctx, argv.slice(1), { fetch: globalThis.fetch });
        case "integrations":
            // Review bots (the review-bot plan, section 4): the saved sign-in's account routes, `gh`, and CodeRabbit's API. Never prompts beyond the notice.
            return await integrations(ctx, argv.slice(1), { fetch: globalThis.fetch });
        case "why":
            // CR-086. `argv.slice(1)` is everything after the verb — there is no
            // argument parser in this package and `why` does not add one; it reads
            // `<file>:<line>` and refuses `--json`, which is the smallest shape that
            // satisfies the verbatim-approved `--help` sentence.
            return await why(ctx, argv.slice(1));
        case "read":
            // PR-a (the file lane, plan section 2.6): a recorded conversation written to a file, read through `read_conversation` on `why`'s session path.
            return await readVerb(ctx, argv.slice(1));
        case "resume":
            return await resumeVerb(ctx, argv.slice(1), { ancestry: readAncestry });
        case "report":
            // CR-108, W10. Same shape as `why`: `argv.slice(1)` is everything after
            // the verb, and the verb reads its own two flags rather than adding an
            // argument parser this package deliberately does not have.
            return await report(ctx, argv.slice(1));
        case "finalize":
            // `TODOS[146]`. Same shape as `report`: the verb reads its own flags.
            // T22a: `--no-color` is the global flag, accepted everywhere by the shared check. `finalize`'s own parser has no notion
            // of it, so it is taken out here, and only here: the other verbs' parsers already ignore a dash token they do not read.
            return await finalize(ctx, argv.slice(1).filter((arg) => arg !== "--no-color"));
    }
}
/**
 * Read a secret from the terminal WITHOUT ECHOING IT — `CR-216/U2`.
 *
 * `ctx.ask` is not reusable for this. It is the consent prompt: it echoes, which
 * is correct for `y/N` and wrong for a long-lived credential, which would then
 * sit in the terminal's scrollback to be scrolled back to, screenshotted into a
 * bug report, or captured by a terminal logger.
 *
 * The mute is the ordinary readline technique: `output` receives the prompt
 * first and is muted only for the keystrokes that follow, so the question is
 * still visible and the answer never is. The trailing newline is ours to write —
 * the user's own Return was swallowed with the rest, and without it whatever
 * prints next lands on the prompt line.
 *
 * Nothing here holds the secret: `rl.question`'s resolved string goes straight to
 * the caller, which wraps it in an `IngestCredential` before doing anything else
 * with it.
 */
function readSecretFromTty(prompt) {
    let muted = false;
    // Output sent to a file is not where the person types, so the prompt goes to the stream they can see (`terminal.ts`).
    const shown = process.stdout.isTTY === true ? process.stdout : process.stderr;
    const muffled = new Writable({
        write(chunk, encoding, cb) {
            if (!muted)
                shown.write(chunk, encoding);
            cb();
        },
    });
    const answer = askLine(process.stdin, muffled, prompt, true);
    muted = true;
    // An input that ends is an empty answer here: `auth` then says that no credential was given.
    return answer.catch(() => "").finally(() => void shown.write("\n"));
}
/**
 * The INTERACTIVE half of the split exit contract — CR-022, D61 round 3 §D8.
 *
 * The hook half is enforced in `hooks/entry.ts`: swallow everything, exit 0, stay
 * silent, because a non-zero hook feeds stderr back into the user's agent and
 * derails the task they were actually doing. **An interactive verb must not
 * inherit that blanket.** As originally written the exit-0/stdout-empty rule read
 * as governing the whole binary, which would make `why` on a read-lane 5xx exit 0
 * and print nothing — a read verb failing silently, which is the defect this
 * split exists to prevent.
 *
 * So: same fault, same binary, two modes, two behaviours. Interactive gets exit 1
 * and §13.6's shape.
 *
 * Two things this deliberately does NOT do:
 *   - **No signal handling.** `Ctrl-C` cancelling a `connect` prompt is normal
 *     CLI behaviour, and suppressing `SIGINT` globally would be a UX regression
 *     dressed up as a fix. The hook's signal override stays scoped to hook mode.
 *   - **No stack trace** unless `VIBECOMMIT_DEBUG` is set (§13.6, first
 *     prohibition). The detail then goes out RAW, after the block, rather than
 *     through `wrap()`, which would reflow a stack into nonsense.
 */
function reportUnexpected(error, argv) {
    const colour = resolveColour({
        env: process.env,
        isTty: process.stderr.isTTY === true,
        noColorFlag: argv.includes("--no-color"),
        json: argv.includes("--json"),
    });
    const block = {
        kind: "bad",
        code: "INTERNAL_ERROR",
        what: INTERNAL.unexpectedWhat,
        why: [INTERNAL.unexpectedWhy],
        fixLabel: INTERNAL.unexpectedFix,
        fixes: [INTERNAL.unexpectedDebugCommand(installChannel(process.env, process.argv[1] ?? "").command)],
    };
    // PR 7: under `--json` on a read verb the failure is ONE document on stdout and nothing on stderr — the same shape every
    // other `--json` failure has. (`VIBECOMMIT_DEBUG` is an explicit opt-in to the raw detail on stderr, and still prints.)
    const jsonVerb = argv.includes("--json") ? JSON_VERBS.find((v) => v === argv[0]) : undefined;
    const lines = jsonVerb === undefined ? renderErrorBlock(block, colour) : [];
    if (jsonVerb !== undefined) {
        try {
            writeSync(1, renderJsonError(jsonVerb, block));
        }
        catch {
            // An unwritable stdout is not worth a second exception on this path.
        }
    }
    if (process.env.VIBECOMMIT_DEBUG !== undefined)
        lines.push(...(lines.length > 0 ? [""] : []), detailOf(error));
    if (lines.length === 0)
        return;
    // `writeSync(2, …)` rather than `process.stderr.write`: stderr to a pipe is
    // asynchronous and `process.exit` does not flush it, so the caller below would
    // race its own diagnostic away. Same reason `finish()` uses it on fd 1.
    try {
        writeSync(2, `${lines.join("\n")}\n`);
    }
    catch {
        // An unwritable stderr is not worth a second exception on this path.
    }
}
/**
 * The raw detail, for `VIBECOMMIT_DEBUG` only.
 *
 * Interpolating an error is safe by construction here: an `IngestCredential`
 * renders `vcik_…redacted` through `toString`, `toJSON` and the inspect hook, so
 * a stack that embedded one cannot print the plaintext.
 */
function detailOf(error) {
    if (error instanceof Error && typeof error.stack === "string")
        return error.stack;
    return String(error);
}
/**
 * Catch what escapes `main()` entirely — a stray timer's throw, a rejection from
 * a promise nobody awaited. Without these, Node prints its own stack trace to
 * stderr, which §13.6 forbids outright.
 *
 * These force an exit rather than setting `process.exitCode`, because by
 * definition something unexpected is still in flight and may be holding the event
 * loop open. The `main()` rejection path below does not: nothing is in flight
 * there, and letting the loop drain preserves whatever the verb already wrote.
 */
function installInteractiveGuards(argv) {
    const fail = (error) => {
        reportUnexpected(error, argv);
        process.exit(EXIT.failure);
    };
    process.on("uncaughtException", fail);
    process.on("unhandledRejection", fail);
}
/** Run the interactive CLI for `argv` (everything after the binary): guards first, then the verb, then the exit code. */
export function runCli(argv) {
    installInteractiveGuards(argv);
    void main(argv).then((code) => {
        process.exitCode = code;
    }, (error) => {
        reportUnexpected(error, argv);
        process.exitCode = EXIT.failure;
    });
}
//# sourceMappingURL=cli.js.map