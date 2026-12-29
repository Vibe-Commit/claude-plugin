/**
 * The copy catalogue — CR-090 precondition (1).
 *
 * EVERY user-facing string in this package lives here. Command bodies contain
 * NO inline string literals. This is not a style preference: the claims gate can
 * only check copy it can find, and a literal inside a command body is invisible
 * to it. The capture client is greenfield exactly once, so this constraint is
 * free now and a refactor later.
 *
 * Commit headers are NOT here — they come from `grades.ts`, which is the single
 * renderer that takes the grade. Adding a header string to this file would
 * create the second path that the structural adjacency rule exists to forbid.
 *
 * @provenance vibecommit-mcp src/scrubber/index.ts — [REDACTED:<kind>] marker shape, borrowed
 * @provenance vibecommit-web app/app/commits/page.tsx — route existence, verified
 * @provenance vibecommit-schema capture_turns column list — MEASURED ABSENCE, cited (CR-086)
 */
import { EXIT } from "../exit.js";
// Same precedent as `EXIT` above: the prefix is a WIRE FACT, and a copy line that
// spelled `vcik_` out by hand would be a second definition of it — free to drift
// from the one `credential.ts` actually enforces. `credential.ts` imports no copy,
// so this direction does not close a cycle.
import { INGEST_TOKEN_PREFIX } from "../credential.js";
/** `--help` copy. The `why` line is verbatim-approved (D61 §PS6) — do not reword. */
export const HELP = {
    usage: "vibecommit <command> [options]",
    tagline: "Record coding-agent sessions (Claude Code, Codex, Cursor, Antigravity, Pi) against the commits they produced.",
    /**
     * PR-A T14 (plan 4.3): the one-line descriptions the TOP-LEVEL help lists. `commands` below stays the full sentence each
     * verb's own `--help` opens with. `off` and `auth` keep today's meanings until PR-B and PR-C (ENG-7).
     */
    short: {
        connect: "Choose which repositories to capture. Signs in if needed.",
        backfill: "Upload earlier sessions still on this machine. Optional.",
        auth: "Sign in again, or replace this machine's credential.",
        status: "Show what is captured and when it last uploaded.",
        scan: "List repositories coding agents ran in. Uploads nothing.",
        why: "Show the conversations behind the commits that changed a line.",
        // DRAFT copy (PR-a, the file lane): the plan names the verb, not its help line.
        read: "Write a recorded conversation to a file you can search.",
        resume: "Go on with a recorded session, in this agent or another.",
        report: "Show this repository's capture coverage.",
        off: "Stop capturing a repository: this one, or one you name.",
        erase: "Erase a recorded session, or cancel an erase that is waiting.",
        machines: "List what is signed in to your account, and end a sign-in.",
        integrations: "Set up GitHub Copilot or CodeRabbit to read the record in a review.",
        finalize: "Close a finished session so its last commits can be recorded.",
    },
    /** The top-level help's two channel lines (CEO-13): the command is passed through `channelCommand`, so a plugin install prints its own. */
    startHereLabel: "Start here:",
    startHereCommand: "vibecommit connect",
    helpOneLabel: "Help for one command:",
    helpOneCommand: "vibecommit help <command>",
    commands: {
        // `CR-216/U2`. FIRST in the list by habit, not by sequence: that "nothing for `connect` to use until
        // this has run" reason has been false since `CR-226` (`connect` signs in itself on a machine with no
        // credential). `connect` is the golden path. This verb saves or replaces the credential and stops (4.12).
        // DRAFT copy (CLI UX PR-C): the plan gives the short line only; this long line is ours.
        auth: "Sign in again, or replace this machine's credential. It saves the credential and then prints the next step. It does not choose what to capture: that is connect's job.",
        // 0.7.0 (D34): from any folder. A repo with a remote is chosen in the picker; a repo with no remote keeps the old flow.
        connect: "Choose the repositories to capture, from any folder, and connect them. On a machine with no credential it signs you in after you say yes, unless you choose g, which signs in first to read your account's grants.",
        // `D33 · 27A`. A public verb so an AI agent can list capturable repos without entering a consent
        // flow. It opens no session file and changes no setting, which is what lets it be run before `connect`.
        // ⚠ NOT "changes nothing" (PR 1 F1): opening Codex's index read-only makes SQLite create its own
        // `-wal`/`-shm` journal files beside it, as any SQLite reader does, so the line claims only what is true.
        scan: "List the repositories coding agents have been used in on this machine. Uploads nothing and changes no setting.",
        // `D14`/`D15`. Offered by `connect` too. Asks first (default N) and says what it will not do.
        backfill: "Upload earlier coding-agent sessions still on this machine, for the repositories you chose. Asks first in a terminal. Some of the commits they made can be linked to them. For those, the commit's ID and the paths of the files it changed go up too.",
        status: "Show whether capture is on for this repo, or for this machine outside a repo, and when it last succeeded.",
        // 4.15 (T15): the approved help line, verbatim. The same sentence as `HELP.short.off`.
        off: "Stop capturing a repository: this one, or one you name.",
        // Was VERBATIM-APPROVED (D61 §PS6): "…the commit that last changed this line". Replaced at 0.18.0 (O1, 2026-12-05) because T10 moved
        // `why` onto explain_code, which answers for every commit `git log -L` lists. Any reword needs a new claims-register row.
        why: "Show the recorded conversations behind the commits that changed a line or a range of lines.",
        // DRAFT copy (PR-a, the file lane; plan section 2.6).
        read: "Write a recorded conversation to a file in this workspace, so an agent can search it and read one turn at a time. The folder is never committed.",
        resume: "Go on with a recorded session in Claude Code, Codex, Cursor, Antigravity or Pi, on any computer you are signed in on. With no conversation it lists the recent ones of this repository to pick from. Run by an agent, or with no terminal, it takes the newest one that isn't running and prints the command that opens it.",
        // FB4 (review finding 7, plan 4.3): the approved text. The coverage is the whole repository, so no window is named (4.16).
        report: "Show this repository's capture coverage.",
        erase: "Erase a recorded session: its text and its title. In a terminal it asks first and deletes at once. Run by an agent, or with no terminal, it hides the session at once and deletes it 24 hours later, and until then it can be cancelled. Your agent's own transcript file is not touched.",
        machines: "List the machines and agents signed in to your account: what each can do, when it signed in and with which key. `revoke` ends a sign-in and blocks its SSH key. `allow` lets that key sign in again.",
        integrations: "Connect GitHub Copilot or CodeRabbit to repositories so it can read the record while it reviews a pull request. With no arguments it lists the connections and when each last read. `connect` makes the token and sets the bot up, `check` says whether Copilot's setup is all there, and `disconnect` ends the token at once and then cleans up.",
        // `TODOS[146]`. Typed by a person or a script AFTER a one-shot run, so it is in the list.
        finalize: "Close a finished session's last turn so commits made in it can be recorded.",
    },
    docsUrl: "https://vibecommit.ai/docs/what-we-upload",
    /**
     * PR 6 item 2 (devex review): what `<verb> --help` prints BEYOND the one sentence above, which stays the first
     * paragraph. Agents read `--help` first, and until now the flags and exit codes existed only in the README.
     *
     * ⚠ Every flag here is one the verb's own argv reader acts on (`src/index.ts`, and each verb's parser), and every exit
     * code is one the verb returns (`src/exit.ts`). A flag the verb ignores, or a code it never returns, would be copy no
     * gate can check, so `test/verb-help.test.ts` ties each list to the source it describes.
     */
    verbs: {
        connect: {
            usage: "vibecommit connect [owner/repo | owner/ | .]... [--agents <list>] [--github <account>] [--device] [--sign-in] [--no-backfill] [--typed] [--local | --cloud] [--read-old-sessions] [--upload-history <repositories>]",
            options: [
                ["--agents", "The agents that get VibeCommit's history tools: claude-code, codex, cursor, antigravity, pi, or several with commas. They can read every session you can read."],
                ["--github", "The GitHub account to sign in as. A machine signed in as another one switches to it."],
                ["--device", "Sign in with a code approved on another device, for a machine with no browser."],
                // T7 (4.9, DX-12 as amended by ENG-16): the amended line. DX-12's own "Send nothing written before this run" overclaimed (a session
                // open before the run can upload from its first byte after a restart), so this one says only what the run does.
                ["--no-backfill", "This run sends no check and offers no earlier sessions."],
                // 0.17.1 D3 (P7's words, on Alexander's veto list): the beat runs AFTER the grants and hooks are written, not before connecting.
                ["--sign-in", "Make this machine's sign-in again, after your choices are saved."],
                ["--typed", "Use the typed prompt even on a terminal, for a screen reader."],
                ["--local", "Record only on this computer from now on, with no account. It needs @vibe-commit/local and deletes the cloud sign-in here."],
                ["--read-old-sessions", "In local mode, also read the sessions that are still on this computer from before, in the background, with no question."],
                ["--cloud", "Record to your VibeCommit account again, on a computer that is in local mode."],
                ["--upload-history", "With --cloud: upload what was recorded in local mode in these repositories, with no question. Several with commas."],
            ],
            exits: [
                // 0.17.5 (P7 FINAL): every connect run starts with the verb-start retry, so the row makes no claim about changes.
                ["0", "Done, or stopped at q, Esc, an empty typed answer, or a No."],
                ["1", "Failed, cancelled with Ctrl+C, a replacement credential was declined, or an agent named with --agents did not get the tools."],
                ["2", "Bad arguments, or --device without a terminal."],
                ["3", "No credential could be saved, this machine's credential is not accepted, or the sign-in still waits for approval on GitHub. In local mode: an older copy of VibeCommit keeps it from recording."],
            ],
        },
        auth: {
            usage: "vibecommit auth [--github <account>] [--stdin | --paste | --device]",
            options: [
                ["--github", "The GitHub account to sign in as. A machine signed in as another one switches to it."],
                ["--stdin", "Read the credential from standard input and stop after saving it."],
                ["--paste", "Skip the browser and paste a credential made in Settings."],
                ["--device", "Sign in with a code approved on another device."],
            ],
            exits: [
                ["0", "Credential saved."],
                // 0.17.2 (P7): on the browser path the sign-in may have written session.json, so the row names the credential.
                ["1", "No credential was saved, or the sign-in still waits for approval on GitHub."],
                ["2", "Bad arguments, such as a credential passed as an argument, or --device without a terminal."],
            ],
        },
        scan: {
            usage: "vibecommit scan [--json]",
            options: [["--json", "Print one JSON document instead of text."]],
            exits: [
                ["0", "Repositories found."],
                ["2", "Bad arguments."],
                ["4", "None found."],
            ],
        },
        backfill: {
            usage: "vibecommit backfill",
            options: [],
            // DRAFT copy (CLI UX PR-C prc1): the options line for a verb with no flags of its own. `--no-color` and `-h` are accepted (W9).
            noOptions: "None of its own. Only the global flags: `--no-color` turns off colour, and `-h` prints this help.",
            exits: [
                ["0", "Done, declined at the question, or interrupted with Ctrl+C."],
                ["1", "The server stopped the run, could not be reached or refused this machine's credential, or it could not run. Nothing already sent is lost; run it again to resume."],
                ["2", "An argument it does not take."],
                ["3", "Not connected."],
                ["4", "Nothing to upload."],
            ],
        },
        status: {
            usage: "vibecommit status [--json]",
            options: [["--json", "Print one JSON document instead of text."]],
            exits: [
                ["0", "Reported."],
                ["1", "Failed."],
                ["2", "Bad arguments."],
                ["3", "Not connected."],
            ],
        },
        // T15 (CLI UX PR-B), D-OFFHELP: the shared screen. Row wording is DRAFT; the usage line and the one-name rule are the plan's.
        off: {
            usage: "vibecommit off [owner/repo | owner/ | --local --delete [--cancel]]",
            options: [
                ["--local", "With --delete: what was recorded on this computer in local mode."],
                ["--delete", "With --local: delete all of it, and take the hooks out. Run by an agent, it waits 24 hours."],
                ["--cancel", "With those two: take it back while it waits."],
            ],
            // DRAFT copy (CLI UX PR-B, T15): 4.15's "takes exactly one name", said where the options would be; the usage line shows the name is optional inside a repo.
            note: "Its one argument is a repository, as owner/repo, or a whole owner, as owner/. Inside a repo it can be left out.",
            exits: [
                ["0", "Stopped, or nothing to do."], // DRAFT copy (CLI UX PR-B, T15): the row wording.
                ["1", "Failed."], // DRAFT copy (CLI UX PR-B, T15): the row wording.
                ["2", "Bad arguments."],
            ],
        },
        erase: {
            usage: "vibecommit erase [--cancel] [--local] <conversation>",
            note: "The conversation is an ID, from your agent's answer.",
            options: [
                ["--cancel", "Cancel an erase that is still waiting. The session can be read again."],
                ["--local", "Erase what was recorded in local mode on this computer, also after a switch to an account."],
            ],
            exits: [
                ["0", "Erased, hidden until it is deleted, cancelled, or declined at the question."],
                ["1", "Failed, or the session is not yours to erase."],
                ["2", "Bad arguments."],
                ["3", "Not signed in, or this machine was revoked."],
            ],
        },
        machines: {
            usage: "vibecommit machines [revoke <machine> | allow <machine>]",
            options: [],
            noOptions: "None. A machine is named by its ID, short or full, or by its name.",
            exits: [
                ["0", "Listed, revoked, allowed, or declined at the question."],
                ["1", "Failed, or no machine has that ID or name."],
                ["2", "Bad arguments, or more than one machine matches."],
                ["3", "Not signed in, or this machine was revoked."],
            ],
        },
        integrations: {
            usage: "vibecommit integrations [connect <bot> | check copilot | disconnect <bot>] [--repo owner/name]",
            note: "A bot is copilot or coderabbit. connect makes a token and sets the bot up, and never prints the token. CodeRabbit needs CODERABBIT_API_KEY. Copilot needs gh 2.93.0 or later. CodeRabbit has read the record in real reviews. Copilot has not been tried yet.",
            options: [
                ["--repo", "The repository, as owner/name. Copilot takes one. CodeRabbit takes up to 10 at a time, one --repo each, all in one GitHub account. Run it again to add more."],
                ["--renew", "With connect: put in a new token, ending the old one at once."],
            ],
            exits: [
                ["0", "Done, listed, or declined at the question."],
                ["1", "Failed, refused, or check found something missing."],
                ["2", "Bad arguments."],
                ["3", "Not signed in, or this machine was revoked."],
            ],
        },
        // DRAFT copy (PR-a, plan section 2.6 and D8).
        read: {
            usage: "vibecommit read <conversation> [--turns a-b] [--view compact|prompts] [--local]",
            options: [
                ["--turns", "Only these turns, as a number or a range, like 12-15. Default: every turn."],
                ["--view", "compact (default): each prompt, its tool calls and the final answer. prompts: the prompts only."],
                ["--local", "Read what was recorded in local mode on this computer, also after a switch to an account."],
            ],
            exits: [
                ["0", "The file was written."],
                ["1", "Failed, or stopped at the read limit. An earlier file is kept."],
                ["2", "Bad arguments."],
                ["3", "Not signed in."],
            ],
        },
        resume: {
            usage: "vibecommit resume [<conversation>] [--in <agent>]",
            options: [["--in", "The agent to go on in: claude-code, codex, cursor, antigravity or pi. Default: it asks, or takes the agent that runs it."]],
            exits: [
                ["0", "The session was opened, or the command that opens it was printed."],
                ["1", "Failed, or stopped at the read limit. The same command goes on."],
                ["2", "Bad arguments."],
                ["3", "Not signed in."],
            ],
        },
        why: {
            usage: "vibecommit why <file>:<line>[-<end>] [--json] [--local]",
            options: [
                ["--json", "Print one JSON document instead of text."],
                ["--local", "Ask what was recorded in local mode on this computer, also after a switch to an account."],
            ],
            exits: [
                ["0", "Answered."],
                ["1", "Failed."],
                ["2", "Bad arguments."],
                ["3", "Not connected."],
                ["4", "No conversation recorded for those lines, or they weren't looked up."],
            ],
        },
        report: {
            usage: "vibecommit report [--since <date>] [--ref <ref>] [--json]",
            options: [
                ["--since", "Start of the window, as YYYY-MM-DD. Default: the last 7 days."],
                ["--ref", "The branch or commit to count. Default: the current branch."],
                ["--json", "Print one JSON document instead of text."],
            ],
            exits: [
                ["0", "Reported."],
                ["1", "Failed."],
                ["2", "Bad arguments."],
                ["3", "Not connected."],
                ["4", "The window is empty: nothing to report."],
            ],
        },
        finalize: {
            usage: "vibecommit finalize [--session <id> | --latest] [--force]",
            note: "With no option, closes the one recent session, or lists them to choose from.",
            options: [
                ["--session", "The session to close."],
                ["--latest", "The most recent session, when only one is recent."],
                ["--force", "Skip the check that the transcript has stopped changing. Only for a session that is over."],
            ],
            // DRAFT copy (CLI UX PR-B): rows 0, 1 and 2 are DX-15's wording, with the detail the old rows carried kept. Rows 3 and 5 are unchanged.
            exits: [
                ["0", "Closed (the server confirmed the last turn is recorded), or nothing closed (Enter at the list)."],
                ["1", "Failed or cancelled (Ctrl+C, ten misses at the list): not a git repository, a transcript that cannot be read, a credential that is no longer accepted, or a delivery that failed."],
                ["2", "Bad arguments, or several sessions with no terminal. Also an unknown or still-running session, several recent sessions for --latest, or a Codex session id that more than one transcript has."],
                ["3", "Not connected: this repo is not captured, or this machine has no credential."],
                ["5", "Delivered, but the server did not confirm it. Treat it as not closed."],
            ],
        },
    },
    /** The two section labels of a verb's help. */
    optionsLabel: "Options:",
    /** A verb with no flags of its own (`backfill`) says so under the label, so "Options:" never sits over nothing. */
    noOptions: "None. It takes no arguments.",
    exitCodesLabel: "Exit codes:",
};
/**
 * The ENTRY POINT's own chrome and its two usage failures — `CR-090d`.
 *
 * These five strings were inline literals in `src/index.ts` (`:74`, `:76`, `:87`,
 * `:146`, `:163`) — user-facing, and invisible to the claims gate for six waves
 * because the gate can only check copy it can find.
 *
 * ## Why a separate object rather than three more fields on `HELP`
 *
 * `HELP` is the help SCREEN's content — the tagline, the usage line, the per-verb
 * descriptions, the docs URL — and the claims corpus tags the whole object with
 * one surface, `help`. Only three of these five render there. `unknownCommand` is
 * the usage-error path, so folding it into `HELP` would tag a §13.6 error
 * message as help copy and check it against the wrong surface.
 *
 * ⚠ `notImplemented` LIVED HERE AND IS GONE, REMOVED BY `CR-108`. It was what
 * `why` and `report` printed while unbuilt, and `report` was its last caller —
 * **every verb in `VERBS` is now implemented**, so the string had no route to a
 * screen. Copy that cannot be reached is copy no gate can check, and leaving it
 * would have invited the next reader to wire a sixth verb to it silently. The surface map is only as
 * honest as the objects it keys on, so the entry point gets its own.
 *
 * ⚠ The three labels are LABELS, not sentences: `renderHelp()` composes each with
 * a single space and the result must stay byte-identical at 80 columns
 * (`DESIGN.md` §13.4, `test/help.golden.txt`). A trailing space moved in here
 * would be invisible in review and would move the golden file.
 */
export const USAGE = {
    usageLabel: "Usage:",
    commandsLabel: "Commands:",
    docsLabel: "Docs:",
    /**
     * The unknown-verb block (PR 7, Q6: `UNKNOWN_COMMAND`, routed through the shared renderer). The help text is no longer
     * dumped after it, so the fix — the way to the list of commands — is the last thing on screen. The verb is whatever
     * the user typed, so it is cut to a length the line can hold.
     */
    unknownCommandWhat: (verb) => `\`${verb.length > 40 ? `${verb.slice(0, 39)}…` : verb}\` is not a vibecommit command.`,
    unknownCommandFix: "See the commands:",
    unknownCommandHelp: "vibecommit --help",
};
/** `vibecommit status` (CR-021). */
/**
 * `323,147`. The locale is PINNED: the host's would make the same state render
 * two ways on two machines, and a byte count is a number a user may paste.
 */
const BYTE_COUNT = new Intl.NumberFormat("en-US");
/**
 * `TODOS[184]` — up to 3 session ids, then "and N more." Shared by `STATUS.liveStuck`/`heldIdle` so the
 * naming rule lives in exactly one place. The id named here is the state-file STEM, not necessarily the
 * raw session id (`paths.ts`'s `sanitise`: `[^A-Za-z0-9._-]` → `_`, truncated to 128 chars) — an exotic id
 * and its stem can differ, but `finalize --session <stem>` still fails SAFELY on a mismatch
 * (`FINALIZE.unknownSession`/`transcriptMissing`) rather than ever finding a different real session by
 * accident, because the lookup is an exact file match. Claude Code's own ids are UUIDs, so stem === id.
 */
function namedIds(ids) {
    if (ids.length === 0)
        return "";
    const shown = ids.slice(0, 3).join(", ");
    return ids.length > 3 ? `${shown} and ${ids.length - 3} more` : shown;
}
const STATUS_ROUTE_WHY = {
    not_member: "you're not a member of the organization that owns it",
    no_github_access: "GitHub hasn't given you access",
    github_not_confirmed: "GitHub hasn't confirmed your access yet (usually a minute)",
    installation_suspended: "its GitHub connection is suspended",
    other_personal_owner: "another person's GitHub account owns it",
    unowned: "no organization owns it",
    not_github: "folders and non-GitHub remotes stay visible only to you",
};
export const STATUS = {
    onForRepo: "Capture is on for this repository.",
    offForRepo: "Capture is off for this repository.",
    neverSent: "No session has been recorded yet.",
    /**
     * The §13.5 gutter keys. LOWERCASE because style guide §10.3 draws them that
     * way, and §10.3 is the ruling (D65) — `lastSuccessLabel` and
     * `dashboardLabel` were title-case and referenced by nothing, so `CR-021`
     * changed them to match the screen rather than changing the screen.
     */
    repoLabel: "repo",
    /**
     * U7 (plan §3.8): the background uploader's row, machine-wide, under `last sent`. COMPUTED from the firing logs against the ledgers and from the
     * worker's lock, never from the worker's own say-so, so a dead worker with bytes behind is "not running", never "up to date".
     */
    uploadLabel: "upload",
    uploadValue: (view) => {
        const size = view.bytes < 1024 ? `${view.bytes} ${view.bytes === 1 ? "byte" : "bytes"}` : view.bytes < 1048576 ? `${(view.bytes / 1024).toFixed(1)} KiB` : `${(view.bytes / 1048576).toFixed(1)} MiB`;
        // "Behind" is RECORDED turns not yet sent (firings the hooks wrote that no worker has consumed): not the idle-drain backlog of sessions with no
        // unconsumed firing, which this row does not count, and it includes firings of another server or credential.
        const behind = `${view.sessions} ${view.sessions === 1 ? "session" : "sessions"} with unsent turns, ${size}`;
        // T17 (4.17): `last acknowledged` is `last confirmed` in every branch below. F-P7-1 (CR-PRB1): the never-confirmed case says
        // "nothing confirmed yet" too. DRAFT copy (CLI UX PR-B): the plan names the change for the branches, not this one.
        const ack = view.ackAge === null ? "nothing confirmed yet" : `last confirmed ${view.ackAge}`;
        const why = view.problem === "no_answer"
            ? "the server did not answer"
            : view.problem === "credential"
                ? "the server did not accept this machine's credential"
                : view.problem === "error"
                    ? "it stopped on an error"
                    : null;
        if (view.notInAccount)
            return `waiting · ${view.sessions === 0 ? "" : `${behind} · `}not on in your account: ${view.notInAccount}`;
        const attempt = view.attemptAge === null || why === null ? null : `last attempt ${view.attemptAge}: ${why}`;
        switch (view.state) {
            case "up_to_date":
                return view.ackAge === null ? "up to date" : `up to date · ${ack}`;
            case "sending":
                return `sending · ${behind} · ${ack}`;
            case "waiting_to_retry":
                return `waiting to retry · ${behind} · ${attempt ?? ack}`;
            case "not_running":
                return `not running · ${behind} · ${attempt ?? ack}`;
        }
    },
    /** The line under a "not running" row. */
    uploadNotRunning: "It retries on your next agent turn.",
    /** Commit records waiting to upload (the commit outbox), shown only when there is something to say about them. */
    uploadCommits: (waiting, rejected, tagsDropped, dropped, retrying) => [
        ...(waiting > 0 ? [`${waiting} commit ${waiting === 1 ? "record" : "records"} waiting to upload${retrying ? ", retrying" : ""}`] : []),
        ...(rejected > 0 ? [`${rejected} refused by the server`] : []),
        // A record the server could not take at all (a request-level refusal) leaves the queue for good: it is counted, never reported as uploaded.
        ...(dropped > 0 ? [`${dropped} dropped, not uploaded`] : []),
        ...(tagsDropped > 0 ? [`${tagsDropped} stored without line hashes`] : []),
    ].join(", ") + ".",
    /** 0.7.0, D6 · 2A: why this repo is on. One row under `repo`, only inside a repo that is on. T17 (4.17): the label is `why on`. */
    basisLabel: "why on",
    /**
     * 7C (Alexander-approved): `all of <owner>/ is on`. P7's T20 ruling (2026-11-22, listed to Alexander for veto): only where that is false,
     * when repositories under the owner are turned off, it says how many. DRAFT copy (CLI UX PR-C): the `except` variant.
     */
    basisOwner: (owner, turnedOff = 0) => turnedOff === 0
        ? `all of ${owner}/ is on`
        : `all of ${owner}/ is on except ${turnedOff} ${turnedOff === 1 ? "repo" : "repos"} turned off`,
    basisRepo: "this repo is on",
    basisClone: "this clone only",
    /**
     * Slice 2 (S4), brief §3.3: inside a repo that is NOT on, the account may still grant it. The account never admits a repo on
     * its own (R3-22): naming it here is `connect`'s picker, and the action row already offers `connect`.
     */
    basisAccountOnly: "granted on your account, not on this machine",
    /**
     * T51b (spec A74, §4.6 destination lines, §5.1 item 6): where THIS repository's captures go, from the server's shared routing
     * predicate (`GET /ingest/v1/capture/route`). The 13 reasons map to the web's sentences VERBATIM. The owning team's name appears
     * only in `team` and `team_unsynced` (the destination's own `org_name`, filled for members); the other sentences say `the
     * organization that owns it`, §4.6's wording for a viewer who has no name to show, because the route names the DESTINATION, which
     * for those reasons is the caller's Personal account.
     */
    /** §4.6's sentence for an answered route: `own_personal` has no reason, a team destination names itself, and the three sentences about the OWNING team (`sharing_off`, `org_paused`, `org_deleting`) name the owner the server told a member (A77). With no name: `the organization that owns it`. */
    routeLine: (reason, orgName, ownerName) => {
        const org = orgName ?? "the organization that owns it";
        if (reason === "team")
            return `Captures go to ${org}`;
        if (reason === "team_unsynced") {
            return `Captures go to ${org} · only you can read them until GitHub's access list arrives (usually a minute)`;
        }
        // A77: the sentences that name the OWNING team use the owner the server named to a member, else §4.6's no-name wording.
        const owner = ownerName ?? "the organization that owns it";
        const named = {
            sharing_off: `you stopped sharing with ${owner}`,
            org_paused: `${owner} is paused`,
            org_deleting: `${owner} is being deleted`,
        };
        const why = named[reason] ?? STATUS_ROUTE_WHY[reason];
        return why === undefined ? "Captures go to your Personal account" : `Captures go to your Personal account · ${why}`;
    },
    /** A 404 (an older server), a timeout, a 5xx or an answer off the contract: never a guess at a reason. */
    routeUnavailable: "Couldn't check where this repository's captures go.",
    /** On here, and turned off elsewhere in a way that leaves the account without a yes: the server takes nothing. */
    onHereOnly: (command, since) => since === null
        ? `It's on here but not in your account, so your account takes nothing from it. If you want its sessions uploaded, turn it on there too: ${command}`
        : `It's on here but not in your account, so its sessions have been waiting on this computer since ${since}. If you want them uploaded, turn it on there too: ${command}`,
    /** The same for every repository that waits, from anywhere. */
    waitForAccount: (names, count, command) => {
        const [are, their, them] = count === 1 ? ["is", "its", "it"] : ["are", "their", count === 2 ? "both" : "them"];
        return `${names} ${are} on here but not in your account, so ${their} sessions are waiting on this computer. If you want them uploaded, turn ${them} on there too: ${command}`;
    },
    /**
     * Slice 2 (S4), brief §3.3: the machine screen's account rows, after `off` and before `held`. `on account` lists what the
     * user's account grants that THIS machine has not named (an owner as `owner/`); the second line says what to do about it.
     */
    accountLabel: "on account",
    accountNotHere: (connect) => `not on this machine · to capture them here, run: ${connect}`,
    /** Changes queued for the account that no sync has delivered yet. They go out with the next sync; only `connect`, `status`, `off` and a terminal `auth` sync. */
    /** T17 (4.17): the label is `to send`; the value is unchanged. */
    pendingLabel: "to send",
    /**
     * T17 (CLI UX PR-B): a refused change is not "to send" (4.17 renames only the queued row), so this row kept today's label, `pending`, until
     * Alexander chose a better word. capture 0.17.5: he ruled `refused` (11-23, relayed by P7: "label for change your account - refused").
     */
    pendingRefusedLabel: "refused",
    pendingValue: (n) => `${n} ${n === 1 ? "change" : "changes"} not yet sent to your account · sent at the next sync`,
    /**
     * VQ's ruling (ii): a queued change the server refused with 400 is kept (a consent statement is never dropped) but a retry
     * fails again, so this row does not say "the next command retries". The URL is the one the web app's error state uses.
     */
    pendingRejectedValue: (n) => `${n} ${n === 1 ? "change" : "changes"} your account didn't accept · report this: github.com/Vibe-Commit/claude-plugin/issues`,
    /**
     * The first sync uploads what this machine already named (per-clone consents made under 0.6.x/0.7.0 reach the account, R3-21).
     * Slugs only, never paths; more than three names shows two and "and N more", and the full list follows, one per line. The names arrive as ONE string, a name per line, because the copy corpus renders every template with string arguments.
     */
    accountSaving: (namesOnePerLine) => {
        const names = namesOnePerLine.split("\n");
        return `Saving this machine's repository choices to your VibeCommit account: ${names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : names.join(", ")}.`;
    },
    /** The machine-level screen (any folder that is not a work tree). */
    offMachine: "Capture is not on for any repository on this machine.",
    ownersLabel: "owners",
    reposLabel: "repos",
    offLabel: "off",
    /** Folders outside every repository whose repo-free sessions are captured (R3). */
    foldersLabel: "folders",
    /** A per-clone consent whose clone has no remote, or is gone: it is counted, so it is listed (Q3). */
    noRemoteClone: (path) => `${path}  (no remote)`,
    missingClone: (path) => `${path}  (clone not found)`,
    /** Repos and folders recent sessions named that nobody has chosen or turned off (R8 · D11): a list, never a hook line. */
    /** A granted folder whose repository another member's machine uploaded first (C3): named here because the hook says nothing. */
    refusedFolderLabel: "refused",
    refusedFolder: (path) => `${path}  (not captured)`,
    refusedFolderWhy: "a folder at the same path was uploaded first from another member's machine, so this folder's sessions are not captured here",
    undecidedLabel: "not chosen",
    undecidedHint: (connect) => `recent sessions touched these and nothing was captured · to choose, run: ${connect}`,
    ownerTail: "all its repos, including ones you clone later",
    changeLabel: "Change what is captured",
    turnOffInside: "Turn one repo off, run inside it",
    lastSuccessLabel: "last sent",
    dashboardLabel: "dashboard",
    /** `<slug> (git toplevel <path>)` — §10.3's repo row. */
    repoToplevel: (slug, path) => `${slug} (git toplevel ${path})`,
    /** `4 minutes ago`. T17 (4.17): `seq` is in `--json` only, never on the screen. No turn count — see the module note in status.ts. */
    lastSuccessValue: (age) => age,
    /**
     * `CR-216/U3` — the one status fault that is invisible from the outside.
     *
     * `VIBECOMMIT_TOKEN` wins over the saved credential (D56, for CI), so a token
     * left exported in a shell keeps sending under an identity the user stopped
     * choosing, while every other line on this screen still reads normally. It
     * states the precedence and the undo, and makes no claim about which of the
     * two is correct — the client cannot know that.
     */
    /**
     * `CR-234d`, decision 12A: the same fact as the hook's state 5, in `status`'s own register — a sentence
     * after the rows, with the glyph turned `warn`. The date is absolute and in UTC.
     */
    credentialEnding: (date, authCommand) => `This machine's credential ends ${date}. Run \`${authCommand}\` to renew it.`,
    /** capture 0.17.6 (P7 FINAL): the same line for a VIBECOMMIT_TOKEN credential, which `auth` cannot renew (it saves a file the variable overrides). */
    credentialEndingEnv: (date) => `VIBECOMMIT_TOKEN ends ${date}. Replace its value before then.`,
    /**
     * 0.7.0. A `grants.json` that is present and unreadable denies capture for every clone that has a remote
     * (`consent.ts`'s `isCaptureAllowed`), and a hook cannot say so, so `status` does. The file name is the user's
     * to fix; `connect` is where the next consent lands once it is readable.
     */
    grantsUnreadable: (connect) => `~/.vibecommit/grants.json can't be read, so capture is stopped on this machine for every repository that has a remote. Fix the file or move it aside, then run \`${connect}\`.`,
    /**
     * CR-PRB T9a (plan §4.4a, repair (c)). Replaces the 0.7.0 `SessionStart` line, which named one event. An agent whose hooks
     * hold some of ours (a release that adds an event leaves every agent short of it, and this line says so) or name a removed
     * binary. Repairs print a detail line under an unchanged heading; they never change the heading or `--json` (ENG-3).
     */
    agentHooksNeedUpdate: (agent, connect) => `${agent}'s hooks need an update: run ${connect}.`,
    /** An agent that is on the machine and was never set up, while another one is. */
    agentNotSetUp: (agent, connect) => `${agent} isn't set up yet. To record it, run ${connect}.`,
    /** CR-PRB T9a (plan §4.4a, repair (f)). Every installed agent is missing all of ours, so `connect` never reached the agent hooks. */
    noAgentHooks: (connect) => `No coding agent on this machine has VibeCommit's hooks yet: run ${connect}.`,
    /** CR-PRB T9a (plan §4.4a, repair (b)'s stale arm, ENG-28). Our commit hook names a binary that no longer exists. */
    // DRAFT copy (CLI UX PR-B): the n=1 noun is singular ("1 clone"); the plan's sentence is kept for every other count.
    commitHooksStale: (clones, connect) => clones === 1
        ? `Commit hooks in 1 clone point at a removed vibecommit: run ${connect}.`
        : `Commit hooks in ${clones} clones point at a removed vibecommit: run ${connect}.`,
    /** CR-PRB T9a (plan §4.4a). The predicate could not read this machine's setup. The heading and the exit stay as they are. */
    setupUnknown: (error) => `Couldn't check this machine's setup: ${error}.`,
    /**
     * CR-PRB T9a, branch (a). The heading that replaces "Capture is on" when there is no credential file and no
     * `VIBECOMMIT_TOKEN` in this shell. DRAFT copy (CLI UX PR-B): the plan does not give the words.
     */
    // DRAFT copy (CLI UX PR-B):
    setupUnfinishedHeading: "Setup isn't finished on this machine.",
    /** CR-PRB T9a, branch (a)'s `why` line. Verbatim from plan §4.4a. */
    setupUnfinishedWhy: "No credential file, and VIBECOMMIT_TOKEN is not set in this shell.",
    /** CR-PRB T9a, branch (a)'s fix line. DRAFT copy (CLI UX PR-B): the plan names the command and not the sentence around it. */
    // DRAFT copy (CLI UX PR-B):
    setupUnfinishedFix: (connect) => `Finish it with \`${connect}\`.`,
    /** 0.7.0, D4 · A. A hook the user deleted stays deleted; `connect` is the watched way back. */
    commitHooksOff: (connect) => `Commit hooks are off in this repository: sessions are captured, commits are not linked to them. Run \`${connect}\` here to add them.`,
    commitHooksForeign: (connect) => `This clone has its own commit hook, so VibeCommit's is not installed here. Run \`${connect}\` here to chain it.`,
    credentialShadowed: "VIBECOMMIT_TOKEN is set and takes precedence over the credential saved on this machine. Unset it to use the saved one.",
    /**
     * `CR-228`, `TODOS[142]` — bytes the client ADVANCED PAST without delivering.
     *
     * ⛔ Not an absence state, so not `ABSENCE`'s sixth: this reports something
     * that happened, with a number, rather than something that has not happened
     * yet. Written off means never re-offered — the sentence says so rather than
     * implying a retry. It names no cause because the counter records none.
     */
    writtenOff: (bytes, sessions) => `${BYTE_COUNT.format(bytes)} ${bytes === 1 ? "byte" : "bytes"} of transcript from ` +
        `${sessions === 1 ? "1 session" : `${sessions} sessions`} could not be sent and ` +
        "were skipped. They will not be sent later.",
    /**
     * `CR-228` — bytes a session ENDED still owing, which `SessionEnd` now keeps
     * instead of skipping. ⚠ Claims no recovery: whether this session's hooks
     * will fire again is not something the client can know, so the sentence says
     * what is true now and promises nothing about later.
     */
    heldAtEnd: (bytes, sessions) => `${BYTE_COUNT.format(bytes)} ${bytes === 1 ? "byte" : "bytes"} of transcript from ` +
        `${sessions === 1 ? "1 session that has" : `${sessions} sessions that have`} ended ` +
        "could not be sent and have not been sent since.",
    /** The marker lines `resume` writes around a loaded conversation do not check out, so where it ends is unknown and nothing of the session is sent. */
    resumeDamaged: (sessions) => `${sessions === 1 ? "1 session" : `${sessions} sessions`} opened with \`vibecommit resume\` ${sessions === 1 ? "is" : "are"} not recorded: the lines that mark the conversation ` +
        "loaded into it are damaged, and sending it could record that conversation a second time. A new session is recorded as usual.",
    /**
     * `TODOS[145]`/`[146]` — a session that ENDED while its last turn was still open, and that the background process's seal did not close (it was killed
     * outright, the guard refused, the server did not confirm, or the idle pass has not reached it; a session that ended less than ten minutes ago is not
     * listed). Nothing else will seal it until a prompt arrives, so the commits made in it cannot be recorded. States the consequence and the command;
     * promises nothing about the commits.
     */
    openTail: (sessions, finalize) => `${sessions === 1 ? "1 session has" : `${sessions} sessions have`} ended with the last turn still ` +
        `open, so commits made in that turn are not recorded. Run \`${finalize}\` to close it.`,
    /**
     * `TODOS[145]` — commits the client has seen and is holding because no turn has closed yet. Normal
     * mid-session; shown as a fact, not as a fault.
     */
    commitsWaiting: (commits) => `${commits} ${commits === 1 ? "commit is" : "commits are"} waiting for a turn to close before ` +
        `${commits === 1 ? "it can" : "they can"} be recorded.`,
    /**
     * `TODOS[175]` — waiting commit lines that nobody could claim and that were discarded after 7 days. A COUNT only:
     * never a sha, never a session id. Shown for up to 7 days after the last discard, so a delete is not a non-event.
     */
    discardedStale: (lines) => `${lines} waiting commit ${lines === 1 ? "line" : "lines"} older than 7 days ${lines === 1 ? "was" : "were"} ` +
        `discarded (no session claimed ${lines === 1 ? "it" : "them"}).`,
    /**
     * Multi-session attribution (T5 · D6) — commit lines this machine saw and did not link to a session, counted by reason in `dropped-commits.tally` (`dropped_tally.ts`). A COUNT
     * only: never a sha, a session id or a path. `total` is every reason; `ambiguous` is the part where two or more sessions were live and nothing named which one made the
     * commit. Shown while the newest such commit is at most 7 days old, so a loss is not a non-event. ⚠ **It says what the COMMIT HOOK could not do, never that the commit is unlinked:** the commit
     * itself is in git and in the transcript, and a link from the transcript may still name it (not for Cursor, whose transcripts carry no command output). P1's claims-sweep ruling.
     */
    droppedCommits: (total, ambiguous) => `The commit hook could not link ${total} ${total === 1 ? "commit" : "commits"} in this repository to a session` +
        `${ambiguous > 0 ? ` (${ambiguous} while several sessions were live)` : ""}.`,
    /**
     * `TODOS[177]` — squash pairs made with `git reset --soft` that were detected but never ended up recorded by the
     * server. `oversize`/`sha256` are never-spooled SQUASHES: more than 64 commits folded (the server's per-request
     * ceiling; a partial set of links is worse than none) or a sha256 repository (the server reads 40-hex only).
     * `set_aside`/`pruned` (VL, 2026-10-08, VG's silent-loss finding) are PAIRS that WERE spooled, at least once sent,
     * and never fully recorded: given up on after too many short acks, or discarded by the 7-day prune. All four are
     * COUNTS only, shown for up to 7 days after the last one — a skipped link is not a non-event.
     */
    inferredSkipped: (oversize, sha256, setAside, pruned) => {
        const squashes = (n, why) => `${n} ${n === 1 ? "squash" : "squashes"} made with git reset could not be linked (${why}).`;
        const pairs = (n, why) => `${n} ${n === 1 ? "pair" : "pairs"} from a squash made with git reset ${n === 1 ? "was" : "were"} ${why}.`;
        return [
            oversize > 0 ? squashes(oversize, "more than 64 commits") : "",
            sha256 > 0 ? squashes(sha256, "a sha256 repository") : "",
            setAside > 0 ? pairs(setAside, "given up on and discarded (the server kept acknowledging less than was sent)") : "",
            pruned > 0 ? pairs(pruned, "discarded after 7 days with no acknowledgement") : "",
        ].filter((x) => x !== "").join(" ");
    },
    /**
     * `TODOS[177]` follow-up (VG pre-review, 2026-10-08) — inferred pairs spooled right now, waiting on the
     * server's per-request ack (`x-rewrites-inferred-stored`) that has not yet confirmed them: an absent, short,
     * or mismatched ack keeps a group for the next hook rather than dropping it on a 2xx alone. A live count, not
     * a 7-day tally — it falls as soon as a later hook's ack confirms them.
     */
    inferredUnacknowledged: (n) => n === 0 ? "" : `${n} ${n === 1 ? "pair" : "pairs"} from a squash made with git reset ${n === 1 ? "is" : "are"} spooled, waiting for the server to confirm them.`,
    /**
     * `TODOS[182]` — commits/rewrites/inferred pairs held back because the server refused a full request and
     * this client is now sending a reduced (`lean`) one for the rest of the session. ONE sentence for both
     * triggers (a measured 431, or a request this client itself predicted would be too large to send) — they
     * set the same sticky flag, so the cause reads the same either way. Never "the server refused": that is
     * literally true only for the first, and a user cannot tell the two apart from this screen anyway. A live
     * count, not a 7-day tally — there is no prune for these files (`pending_prune.ts`), so nothing here ever
     * needs to survive past the data it describes.
     *
     * ⛔ **NAMES EACH PART, NEVER ONE BARE NUMBER** (VG's B1, VL's V3 ruling). `commits_waiting` and
     * `inferredUnacknowledged` exclude a lean session's data entirely now, so this is the ONE place it is
     * counted — folding three different nouns into one number (an earlier draft's "11 pairs" for 7 commits
     * plus 4 pairs) would misname most of what it is reporting.
     */
    leanHeld: (commits, rewrites, inferred) => {
        const parts = [];
        if (commits > 0)
            parts.push(`${commits} ${commits === 1 ? "commit" : "commits"}`);
        if (rewrites > 0)
            parts.push(`${rewrites} ${rewrites === 1 ? "rewrite pair" : "rewrite pairs"}`);
        if (inferred > 0)
            parts.push(`${inferred} ${inferred === 1 ? "inferred pair" : "inferred pairs"}`);
        if (parts.length === 0)
            return "";
        const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
        const verb = parts.length === 1 && commits + rewrites + inferred === 1 ? "is" : "are";
        return `${list} ${verb} held because the full request was too large to send; not sent.`;
    },
    // ⛔ NO `inferredSetAside` SENTENCE HERE (VL, 2026-10-08, VG's double-count finding, item (b)): it duplicated the
    // `inferredSkipped` sentence's `set_aside` clause above — same pairs, two sentences. Removed, not kept dead:
    // nothing in `status.ts` calls it any more, and a copy function with no caller is the thing this package's own
    // dead-symbols gate exists to catch.
    /**
     * `TODOS[184]` — a LIVE session (a hook fired inside `SESSION_LIVE_WINDOW_MS`) whose oldest unclaimed
     * backlog span has ITSELF survived that same window: it has been retried at least a full turn's worth
     * and still has not gone out. `stuckSpoolLinesForRepo`'s commit count is named here instead of in
     * `commitsWaiting` for exactly these sessions (VG's S8 fix) — one fact, one line.
     *
     * ⛔ **NAMES ONLY THE OLDEST SPAN'S AGE, NEVER EVERY BYTE'S** (VG's N1). An earlier draft said every
     * byte/commit "has not been sent in over 30 minutes," which is false for anything newer than the
     * oldest held span in a session that keeps producing new backlog while stuck. This sentence sums all
     * of it (the whole fact is worth reporting at once) but only claims the ONE thing that is actually true
     * of the whole: the oldest has waited that long.
     *
     * No promised outcome (VG's D2): `enforceCaps`'s existing 24h age cap runs on the next attempt
     * regardless of what this sentence says, so "keeps retrying" states what happens now, not a guarantee
     * about later.
     */
    liveStuck: (bytes, sessions, commits, ids = []) => {
        const who = `${sessions} live ${sessions === 1 ? "session" : "sessions"} (${namedIds(ids)})`;
        const commitsClause = commits > 0 ? `, including ${commits} ${commits === 1 ? "commit" : "commits"}` : "";
        return (
        // M3 (rv-capstep, accepted residual): "written off after 24 hours" is false only for a PINNED hold, which needs an OLDER server's approval
        // refusal (a 403) that the production server never sends. No copy change.
        `${BYTE_COUNT.format(bytes)} ${bytes === 1 ? "byte is" : "bytes are"} held from ${who}${commitsClause}; ` +
            "the oldest has waited over 30 minutes. Capture keeps retrying; anything held past 24 hours is written off instead.");
    },
    /**
     * `TODOS[184]` — a session no hook has touched in over `SESSION_LIVE_WINDOW_MS`: nothing is coming to
     * retry it on its own. The remainder `heldAtEndForRepo` does not already own (VG's D1) and that is not
     * covered by `liveStuck` because the session itself has gone quiet, not just one span.
     *
     * ⛔ **NEVER PROMISES `finalize` WILL SUCCEED** (VG's N2). An earlier draft said `finalize --session
     * <id>` "sends them and closes it" — but a failed send closes NOTHING (`FINALIZE.notDelivered`:
     * "Could not deliver the session. Nothing was closed."). "Tries to send them and, if that works,
     * closes it" is true on both outcomes. Gated on "if that session is finished": `held_idle` alone
     * cannot tell a crashed session from one idle at lunch, and closing a session still in progress seals
     * a turn that was not actually over.
     */
    heldIdle: (bytes, sessions, commits, finalizeSession, ids = []) => {
        const who = sessions === 1 ? `session ${namedIds(ids)}` : `${sessions} sessions (${namedIds(ids)})`;
        const commitsClause = commits > 0 ? `, including ${commits} ${commits === 1 ? "commit" : "commits"}` : "";
        const action = sessions === 1
            ? `If that session is finished, run \`${finalizeSession}\`, which tries to send them and, if that works, closes it`
            : `If a session above is finished, run \`${finalizeSession}\`, which tries to send its bytes and, if that works, closes it`;
        return (
        // M3 (rv-capstep, accepted residual): see live_stuck above; false only for a pinned hold (an older server's approval 403).
        `${BYTE_COUNT.format(bytes)} ${bytes === 1 ? "byte" : "bytes"} held from ${who}${commitsClause}, with no hook in over 30 ` +
            `minutes. ${action}; anything held past 24 hours is written off instead.`);
    },
    fixCommandLabel: "To reconnect, run",
    /** §10.3's two trailing actions, rendered as an aligned pair. */
    turnOffLabel: "Turn capture off for this repo",
    revokeLabel: "Revoke this machine's credential",
    /** With the command, which ends its read sign-in too. */
    revokeMachineLabel: "Revoke this machine",
};
/**
 * `vibecommit connect` (CR-025 owns the live-capture ending).
 *
 * ⚠ THE DISCLOSURE PARAGRAPHS ARE NOW HERE — `CR-111d` landed them, transcribed
 * from style guide §10.2 rather than paraphrased. They replaced three
 * placeholder one-liners. D64 falsified the trust argument the earlier draft
 * leaned on: this repo is PRIVATE with MIT intact, so "read the source" is false
 * and BLOCKED by the register. What survives is `Vibe-Commit/claude-plugin`,
 * which vendors the exact binary — and "inspect the build" is WEAKER than "read
 * the source" and may not be dressed up as it (D65 §DR7).
 *
 * The MECHANISM copy sits beside them and belongs to other rows: the prompt, the
 * two answers, the refusals, `CR-025`'s ending and `CR-110`'s fifth beat.
 *
 * Also locked and enforced by the mechanism, not by these strings: default `N`,
 * non-TTY refuses with exit 2, and no reassurance adjectives (*secure, safe,
 * protected, private, encrypted*) anywhere on the screen (D65 §DR7).
 */
export const CONNECT = {
    /** T7 (4.9): the recap, one line before the URL on a connect ending that turned something on. `summary` is `machineSummary`. */
    recap: (summary) => `Capture is on for ${summary}.`,
    /** T7 (4.9, CEO-12): the recap's muted line when `--no-backfill` skipped the offer. */
    noBackfillRecap: "Earlier sessions were not offered (--no-backfill).",
    /** T7 (4.9, DX-21, provisional): the Next line on an ending that sent nothing. `statusCommand` goes through `channelCommand`. */
    nextStep: (statusCommand) => `Next: start a coding-agent session in one of them, then run ${statusCommand} to see it arrive.`,
    // P7 ruling 2026-11-22 (DX-21); listed for Alexander's veto
    /** T10 (plan 4.10, DX-21): the Next line on the single-repo `local:` endings, where "one of them" has no antecedent. */
    nextStepHere: (statusCommand) => `Next: start a coding-agent session here, then run ${statusCommand} to see it arrive.`,
    // --- THE DISCLOSURE (CR-111d). Transcribed from style guide §10.2. ---
    /**
     * ⚠ NOT PARAPHRASED. §10.2's rule 4 — *every noun names something actually
     * uploaded, in the USER's vocabulary* — is the one rule no gate can check, so
     * the nouns are transcribed rather than reworded: *"the output of commands it
     * ran"*, never *"Bash tool results"*.
     */
    consentHeading: "VibeCommit uploads your coding-agent transcripts for this repo.",
    /**
     * D23 · 17A: the picker path's heading (every `connect` that shows the picker, in a repo or not). `consentHeading`
     * above remains only on the no-remote (`local:`) in-repo path, where there is nothing to pick (D35 · 29A: "Claude
     * Code transcripts" understated what uploads once `connect` also wired Codex and Cursor hooks, 0.2.0).
     */
    consentHeadingPicker: "VibeCommit uploads your coding-agent transcripts for the repositories you choose.",
    /**
     * ONE sentence, not a paragraph, added on the picker path only (design doc step 2, "The disclosure"): what the grant
     * covers beyond the repos named on screen. The four paragraphs under either heading stay byte-identical.
     */
    consentScope: "The choice covers future clones of these repositories too, adds commit hooks to each clone where it can, and is saved to your VibeCommit account so your other machines running VibeCommit 0.8.0 or later can offer it.",
    /**
     * ⚠ "private-repo paths" IS THE APPROVED WORDING, and it is the reason
     * `private` is deliberately NOT registered in `claims.ts`: a substring gate on
     * it would fire on this very sentence on day one, and the register's own
     * §Lintable-unit section says a gate dies at its third false positive. So
     * `private`-as-reassurance is a HUMAN review item here. This use is
     * descriptive — it names what the paths ARE — and is the opposite of a
     * reassurance.
     */
    consentDetail: "That means the full text of the session: your prompts, the agent's replies, the arguments to every tool call, the file contents inside Edit records, and the output of commands it ran. File paths include private-repo paths.",
    /**
     * ⚠ THE CLAIM AND ITS QUALIFIER ARE ONE UNIT.
     *
     * **No count** (Alexander, 2026-12-09, after audit H-3). The text said 13, the server's pattern count since mcp #174; mcp `ed2445e0`
     * (2026-12-09) added nine provider kinds and the secret-name rules, and every count went stale with the next rule. It names families
     * instead, each one a kind in `vibecommit-mcp/src/scrubber/patterns.ts` `REDACTION_KINDS`: `aws_key`/`aws_secret`, `github_pat`, `openai`,
     * `anthropic`. The web copy (`disclosure.ts`, digest-pinned) changes in lockstep.
     *
     * The qualifier is as load-bearing as the claim. Without *"it is a pattern
     * list, not a general secret detector"* and *"a secret it has no pattern for
     * is uploaded"*, the list of families reads as PROTECTION — which is the
     * reassurance D65 §DR7 bans.
     */
    consentScrubber: "A scrubber removes known secret formats (AWS keys, GitHub tokens, OpenAI and Anthropic keys, and similar). It is a pattern list, not a general secret detector: a secret it has no pattern for is uploaded. Nothing else is left out for where it came from: files the session opened outside the repository, and work it did in another repository, are uploaded with it, and everyone who can read this repository's sessions can read them.",
    /**
     * ⛔ **THE SECOND DATA CLASS, AND THE DISCLOSURE DID NOT MENTION IT AT ALL —
     * `T15`, `D190`.**
     *
     * The three paragraphs above enumerate TRANSCRIPT CONTENT. They were the whole
     * disclosure, and commit SHAs have gone on the wire since `CR-170` without a
     * word here. `D190` adds two more headers, one of which is a genuinely new
     * class, so the copy is extended rather than the send being scoped — scoping
     * the send would gut the feature.
     *
     * ## ⛔ WHAT IS HERE IS MEASURED FROM `buildIngestHeaders`, NOT FROM THE PLAN
     *
     * | said here | header | since |
     * |---|---|---|
     * | the commit ID | `x-commits` | `CR-170` |
     * | the branch name | `x-head-branch` | `CR-170` |
     * | the session it was linked to | `x-session-id` | pre-`CR-170` |
     * | how that link was made | `x-commit-attributions` | `D190`, NEW |
     * | the replaced commit's ID | `x-rewrites` | `D190`, NEW |
     * | the path of every file the commit changed | the body trailer (`commit_files.ts`), NOT a header | 0.10.0, NEW |
     * | when this machine observed each commit (the hook's own clock, integer ms; not the committer date) | `x-commits-at`, every agent but Cursor | commit-edge T6, NEW |
     * | where in the transcript the commit was made, as the line it came after | `x-commits-pos`, for Cursor and for sessions from local mode that are uploaded later | commit-edge T7 |
     *
     * ⛔ **THE CHANGED-FILE LIST NOW LEAVES THE MACHINE (0.10.0, E8), SO IT IS HERE.** Until 0.9.0 this note said the opposite, and
     * rightly: `post_commit.ts` gathered the list and it stayed in the spool. From 0.10.0 `capSpool` also returns `files` and the
     * delta that carries `x-commits` carries the list too, for a GRANTED REPOSITORY only (never a folder). The paths are git's own
     * (`git diff-tree -z --name-only`), unchanged, and the transcript scrubber does not run on them, which the sentence says
     * because "a scrubber removes known secret formats" two paragraphs up would otherwise read as covering them. **Not
     * describing the paths as uploaded would now be the FALSE DISCLOSURE, which is as much a claims defect as describing what
     * does not leave.** The committer DATE (git's `%cI`, settable) still stays local.
     *
     * ⛔ **BUT A TIME NOW LEAVES (commit-edge T6): `x-commits-at`**, the wall clock of the `post-commit` process, within seconds of the committer date. The
     * line above this paragraph's table says so; this sentence used to say no date left at all, which stopped being true. It goes beside each sha so the
     * server can open the turn that made the commit. For Cursor, and for a session from local mode that is uploaded later, the commit's place goes
     * instead (`x-commits-pos`).
     *
     * ⚠ **`SpoolEntry.branch` and `delta.head.branch` are NOT the same noun.** The
     * per-commit one stays local; the repo's CURRENT branch goes out on every
     * delta as `x-head-branch` (`post.ts:228`, `entry.ts:612`). The branch name is
     * named here on the strength of the second, never the first.
     *
     * ## ⛔ THE REWRITE SENTENCE IS THE ONE THIS STRING EXISTS FOR
     *
     * `x-rewrites` carries LOCAL, UNPUSHED REWRITE HISTORY — `ancestor:successor`
     * pairs whose ancestor is unreachable from every branch and gone after
     * `gc --prune=now`. Telling a user "we upload your transcripts" does not cover
     * "we upload a record of the commits you rewrote before pushing". **Someone who
     * squashes to bury a false start is entitled to know that the false start's ID
     * left the machine.**
     *
     * ⚠ *"may never have left this machine"*, not *"was never pushed"*: you can
     * amend a commit that WAS pushed and force-push it, so the stronger sentence is
     * false in a real case.
     *
     * ## ⛔ NO NEGATIVE LIST, AND THAT IS A DECISION
     *
     * An earlier draft closed with *"commit messages, authors, dates and the
     * changed-file list are not uploaded."* True then (`post.ts:166-174`; the changed-file list stopped being true at 0.10.0), and
     * CUT: `D190 §6` says this wire has **no compiler, no schema and no shared
     * type**, so a negative claim in shipping copy goes false the first time anyone
     * adds a header — silently, with no gate able to see it. Positive claims only.
     *
     * ⚠ Opens *"Not only the transcript"* because `consentHeading` still says
     * *"uploads your Claude Code transcripts"*, which is now narrower than the
     * truth. Repairing the scope where a skimmer meets it; the heading itself is a
     * bigger copy change than this task was scoped for.
     */
    consentCommits: "Not only the transcript. Commits you make in this repository are uploaded too, whether or not a session is recording: the commit ID and its parents, when it was made, the ID of any agent session running when you committed, and the path of every file the commit changed, as git lists them. The scrubber does not run on those paths. A commit made while a session is recording also goes in that session's own commit record, with the branch name (left out if the scrubber recognizes a secret in it), the session it was linked to, how that link was made, and sometimes the commit's place in the transcript; a commit made with no session recording carries none of those. Each line a commit adds also goes as a short keyed hash, made on this machine with a key your account issues for this repository, so the server can match it with lines a session wrote; a line is measured after the spaces and tabs at its ends are trimmed, in Unicode characters (code points), and lines shorter than 10 or longer than 2,000 characters, or with fewer than 6 letters or digits, are not hashed; without a key from your account no line is hashed. A keyed hash of the checkout's folder path goes with a commit when you have a key, to tell checkouts apart; it cannot tell two machines with the same path apart, and a session that used more than one checkout of the repository sends none, so matching then falls back to your account, the file path and the line. A merge commit sends no paths, and a commit too large to send whole goes without its paths and line hashes. A commit in a shallow or partial clone sends no paths from this step and no line hashes, though a checkout hash may still go with it or with a merge. A recording session's own commit record still lists the paths its commits changed, except in a partial clone, where it lists none. If you amend, rebase, or squash with git reset, the ID of the commit you replaced goes with them — that commit may never have left this machine, and git will eventually delete it from here. A squash made with git reset also sends a hash of the combined change.",
    /** §10.2's first labelled link. Points at `HELP.docsUrl` — one definition. */
    consentDocsLabel: "Read the full list:",
    /**
     * ⚠ THE REPLACEMENT FOR THE OPEN-SOURCE CLAIM, and the ceiling on what it may
     * say. D64 created this repo PRIVATE with MIT intact, so *"read the source"*
     * is FALSE — the register's own signed-receipts failure mode, copy describing
     * a mechanism that does not exist. What survives is `claude-plugin`, which D20
     * keeps public non-negotiably and which vendors the exact binary that runs.
     *
     * **"Inspect the build" is WEAKER than "read the source" and may not be
     * dressed up as it** (D65 §DR7). This line offers the artefact and claims
     * nothing about readable source. All four phrasings are registered BLOCKED on
     * the `connect` surface, so the gate refuses the smuggled version too.
     */
    consentBundleLabel: "The binary that runs is here:",
    consentPrompt: "Continue?",
    declined: "Not connected. Nothing was uploaded.",
    capturing: "Recording this session…",
    doneHeading: "Connected.",
    doneUrlLabel: "View this session",
    // --- Mechanism copy (CR-016). ---
    /** The `[y/N]` suffix. The capital is the default and the default is NO. */
    consentAnswers: "[y/N]",
    /** CR-PRB T12 (4.11, DX-2): what a name may be. Verbatim from the plan. */
    nameWhy: "Name a repository as owner/repo, every repository of an owner as owner/, or the folder you're in as a dot.",
    hereIsHome: "A dot is the folder you're in, and that is your home folder. Run it in a project's folder.",
    hereGoesAlone: "The folder you're in has no remote, so it is added on its own. Run it again with nothing but the dot.",
    /**
     * CR-PRB T12 (4.11, DX-5): names with `--typed`. DRAFT copy (CLI UX PR-B): the plan gives the rule and the fix, not the words.
     */
    // DRAFT copy (CLI UX PR-B):
    argsConflictWhat: "`connect` takes names or `--typed`, not both.",
    // DRAFT copy (CLI UX PR-B):
    argsConflictWhy: "The names already answer the picker, so the typed prompt has nothing to ask.",
    // DRAFT copy (CLI UX PR-B):
    argsConflictFix: "Run it without `--typed`:",
    /**
     * CR-PRB T11 (plan §4.10, C1 = 3F): the covered repo's line, with its slug. Verbatim from the plan.
     */
    alreadyConnected: (slug) => `Capture is already on for ${slug} (this repo).`,
    /** The local: repo's covered line (no slug to name): today's words, kept on the local: path only. */
    alreadyConnectedLocal: "Capture is already on for this repository.",
    /**
     * 0.7.0. `grants.json` is present and unreadable, which denies this repository whatever consent it has (see
     * `consent.ts`'s `isCaptureAllowed`). Answering the consent prompt could not change that, so `connect` stops
     * BEFORE asking rather than take a yes it cannot honour.
     */
    grantsUnreadableWhat: "Capture can't be turned on: ~/.vibecommit/grants.json can't be read.",
    // 0.17.4 (P7 FINAL): "Nothing was changed." was false after the verb-start revoke retry (cli.ts), which can rewrite or delete
    // pending-revoke.json and send a revoke. "It" is grants.json: `updateGrants` never overwrites an unreadable one.
    grantsUnreadableWhy: "Capture is stopped on this machine for every repository that has a remote until the file is readable. Nothing was written to it.",
    grantsUnreadableFixLabel: "Fix the file or move it aside, then run:",
    /**
     * The browser sign-in beat (PKCE loopback → minted ingest credential) is the
     * oauth lane's, not this task's. Until it lands, the supported path is the one
     * `VIBECOMMIT_TOKEN` exists for. This copy states a mechanism, not a promise.
     */
    credentialNeededWhat: "This machine has no ingest credential.",
    credentialNeededWhy: "Consent is recorded for this repository, but nothing can be uploaded without a credential for this machine.",
    /** T10 (plan 4.12, verbatim): the one warn line before connect signs in again over a 401'd file credential. */
    noLongerAccepted: "This machine's credential is no longer accepted. Signing in again.",
    /** T10 (plan 4.12, verbatim): the line after a faulty file's block, before connect replaces it inline. */
    replacingIt: "Replacing it.",
    /** T10 (plan 4.4a, verbatim): q/Esc on a machine whose credential file is faulty. `connect` goes through channelCommand. */
    faultyFileQuit: (connect) => 
    // 0.17.5 (P7 FINAL): "No changes." was false after the verb-start retry and the picker's first sync.
    `No choice was saved. This machine's credential file can't be used: run ${connect} and press Enter to replace it.`,
    /** DRAFT copy (CLI UX PR-C): the label over `vibecommit connect --device` when sign-in by code needs a terminal. The plan names the command, not the label. */
    // DRAFT copy (CLI UX PR-C): "Run this in a terminal:"
    deviceNeedsTerminalFix: "Run this in a terminal:",
    /** The label over connect's failed-sign-in fixes (`connect`, `connect --device`). Replaces "Save one for this machine, then connect:". */
    // DRAFT copy (CLI UX PR-C): "Sign in again, in a browser or with a code:"
    signInFailedFix: "Sign in again, in a browser or with a code:",
    // --- The ending (CR-025). Style guide §10.2's last three lines. ---
    /** `Capture is on for <repo>. Nothing else to do.` */
    doneForRepo: (repo) => `Capture is on for ${repo}. Nothing else to do.`,
    /**
     * DRAFT copy (CLI UX PR-B, 4.8 / DX-21): the first sentence of the sent-nothing ending. `doneForRepo` ends "Nothing else to do.", which
     * the sent-nothing ending cannot say beside its "Next:" line, so this is the same sentence without that clause.
     */
    capturedForRepoNothingSent: (repo) => `Capture is on for ${repo}.`,
    stopLabel: "To stop",
    /**
     * No transcript to record. ONE state — `CR-112` (W8) owns the five-absence
     * grammar as a set, and a sixth phrasing invented here is what that task
     * exists to prevent.
     */
    noTranscriptWhat: "No recent Claude Code session was found for this repository.",
    noTranscriptWhy: "Consent is recorded, but nothing was sent as a check: connect looks only at Claude Code sessions from the last 30 minutes. Capture starts on its own the next time Claude Code runs here.",
    noTranscriptFix: "Nothing to fix. Start a session, then check:",
    /** Plan 4.8 (ENG-16), verbatim: a transcript that exists but is too old. One muted line, never the no-session block. */
    staleTranscript: (age) => `Your latest session here was last active ${age}, so nothing was sent as a check.`,
    /** DRAFT copy (CLI UX PR-B), Codex rvprb #3: the check was due, but capture was turned off for this repo while sign-in waited. */
    checkWithheld: "Nothing was sent as a check: capture is off for this repository now.",
    /** Consent was withdrawn after the check had begun: a request had already gone out, so part of the latest session was sent. */
    checkWithheldAfterSend: "Capture is off for this repository now. The check had already started, so part of your latest session was sent.",
    /** The check was skipped (it could not be sent with certainty): nothing was sent, and the session is uploaded as you work. */
    checkSkipped: "Nothing was sent as a check this time. Your sessions here are uploaded as you work.",
    /**
     * The generic hold line (A78): the server answered the test capture with an older server's approval 403. It is a
     * HOLD, not a failure: the offset holds and the bytes stay on disk, so exit 0 and no word about why. `warn`, never `bad`.
     */
    holdWhat: "The server is holding this repo's captures for now.",
    // 0.17.5 rv175-2 (P7 FINAL, rv175 round): 0.17.4's line, byte-identical, NOT a 0.17.5 change. It renders only for the pinned legacy 403
    // hold (holdLines via isHeldDelivery), which markHeld folds into one pinned entry and enforceCaps never sheds (policy.ts), so it is true.
    holdBuffered: "Nothing is lost: turns stay on this machine and upload in order once the server takes them.",
};
/**
 * The PATH clash — `CR-025`, and `DESIGN.md` §13.6's worked example is the spec.
 *
 * D55 accepted a residual bin collision as unlikely; the register corrects that
 * to *closer to certain*, because the squatting package (`vibecommit@1.0.6`) is
 * itself a commit CLI, so the overlap population is exactly developers who
 * install commit tooling. **This detects the collision D55 accepted. It does not
 * reopen the naming decision** — the bin name stays.
 *
 * ⚠ The plugin path in the fix line depends on `CR-027e` (renames the plugin
 * directory to `vibecommit`) and `CR-028` (creates `bin/` at all), both W6, both
 * in `claude-plugin`, both another builder's. Written as §13.6 draws it rather
 * than softened to dodge the dependency.
 */
/**
 * The `post-commit` install report — `CR-170`, D154.
 *
 * ⛔ **EVERY OUTCOME SAYS SOMETHING, INCLUDING THE GOOD ONE.** Three of this
 * path's failure modes are silent no-ops (D98's class): `core.hooksPath` makes
 * `.git/hooks` dead, an existing hook must not be clobbered, and neither is
 * visible without a line of output. A user who is told nothing cannot tell a
 * working install from one that observes no commits for the life of the clone.
 *
 * ⚠ **AND IT SAYS "THIS CLONE", EVERY TIME.** Per-clone installation is the real
 * cost of this design and the one thing a user will be surprised by later, so it
 * is stated at the moment they can act on it rather than buried in documentation.
 */
export const COMMIT_HOOK = {
    installed: (repo) => `Commit capture is on for this clone (${repo}). Commits are recorded as they happen, including ones made by \`make\`, \`gh\`, an alias or a script.`,
    chained: (repo) => `Commit capture is on for this clone (${repo}). You already had a \`post-commit\` hook — it was kept and still runs first; ours runs after it.`,
    already: "Commit capture was already on for this clone.",
    // DRAFT copy (CLI UX PR-B): npm channel only, D-PERCLONE's rule (plan ~145) and the `sessionStartMissing` words. SessionStart and the
    // first upload both go through `installOnce`, which refuses a foreign hook and a redirected hooks dir, so the sentence names both.
    // The plugin installs no git hooks (`installOnce` returns early there), so its line names the command to run in the other clone.
    perCloneNpm: "A later granted clone gets its commit hook from SessionStart or its first upload, unless it has a hook of its own or a core.hooksPath.",
    /** In local mode nothing is uploaded. */
    perCloneLocal: "A later granted clone gets its commit hook when an agent works there, unless it has a hook of its own or a core.hooksPath.",
    perClonePlugin: (connect) => `The plugin adds no git hooks by itself: run \`${connect}\` in another clone to record its commits there.`,
    hooksPathWhat: "Commit capture could NOT be installed for this clone.",
    hooksPathWhy: (configured) => `This repository sets \`core.hooksPath\` to ${configured}, so git ignores \`.git/hooks\` entirely and a hook installed there would never run. Transcript capture is unaffected; only commit observation is.`,
    // DRAFT copy (CLI UX PR-B): the cause for a clone whose `.git/hooks` fails access(W_OK | X_OK) (4.4a). It goes into failedWhy below.
    hooksDirUnwritable: "the .git/hooks folder is not writable",
    hooksPathFixLabel: "Fix, either one:",
    hooksPathFixUnset: "git config --unset core.hooksPath",
    hooksPathFixManual: (postCommit) => `or add \`${postCommit}\` to your existing post-commit hook`,
    failedWhat: "Commit capture could NOT be installed for this clone.",
    failedWhy: (why) => `Writing the \`post-commit\` hook failed: ${why}. Transcript capture is unaffected; only commit observation is.`,
};
/**
 * Registering capture with the agents on this machine — `CR-195`/U4b.
 *
 * ⛔ **A GLOBAL-SCOPE WRITE, OUTSIDE THE REPOSITORY**, which `CR-195`'s own note
 * calls out as a new responsibility: unlike `.git/hooks`, this touches a file the
 * user shares with every project. So every line names the FILE and the AGENT.
 * "We configured your editor" would be the shape that hides it.
 *
 * ⚠ **Nothing here narrates the credential.** `connect`'s token step is being
 * rewritten to mint and persist through the browser session it already opens, so
 * a line telling the user to paste a `vcik_` would be stale on arrival. What was
 * written and where is durable; how the credential got there is another unit's
 * copy, in another unit's strings.
 */
/**
 * T8b (4.2): the setup report's beat and its commit-hooks row. The beat is the plan's (`Setting up capture...`, overwritten once with
 * `done`); the row's words are the plan's (`3 clones, 1 of them after your own hook`).
 */
export const SETUP = {
    beat: "Setting up capture...",
    commitRow: (clones, chained) => `${clones} ${clones === 1 ? "clone" : "clones"}${chained > 0 ? `, ${chained} of them after your own hook` : ""}`,
};
export const AGENT_HOOKS = {
    installed: (agent, path) => `Session capture is on for ${agent}. Registered Stop, PreCompact and SessionEnd in ${path}.`,
    already: (agent, path) => `Session capture was already on for ${agent}; refreshed the command in ${path}.`,
    kept: (agent) => `Any hooks you already had are untouched and still run — ${agent}'s config was added to, never replaced.`,
    // ⛔ TRUE TODAY AND AFTER THE CREDENTIAL WORK LANDS. This describes Codex's own
    // startup behaviour, not ours: the binary ships the literal option "Continue
    // without trusting (hooks won't run)", so a file written here does not run
    // until the user says so. Claiming success without it would ship exactly the
    // false install claim this unit exists to delete.
    codexTrust: "Codex asks you to trust new hooks the next time it starts — until you do, it will not run them.",
    /** Under the table when Pi's add-on was written this run: a Pi that is open doesn't have it yet. */
    piReload: "Pi loads VibeCommit's add-on the next time it starts. In a Pi that is open now, type /reload.",
    piElsewhere: (folder) => `Pi is set to keep its sessions in ${folder} (\`sessionDir\` in its settings.json). VibeCommit doesn't read that folder, so they are not recorded. To record them, take \`sessionDir\` out, or set PI_CODING_AGENT_SESSION_DIR to the folder in your shell profile.`,
    refusedWhat: (agent) => `Session capture could NOT be set up for ${agent}.`,
    // DRAFT copy (CLI UX PR-A review 2): true for every refusal kind, the unreadable and the wrong-shape documents as well as a syntax error.
    refusedWhy: (path, why) => `${path} was left exactly as it is (${why}). Rewriting a file we cannot read, or cannot merge our hooks into, would lose what is in it now.`,
    refusedFixLabel: "Fix:",
    // DRAFT copy (CLI UX PR-A review 2): names the problem above rather than asking for valid JSON, which a wrong-shape file already is.
    refusedFix: (path, connect) => `fix the problem with ${path} named above, then run \`${connect}\` again`,
    failedWhat: (agent) => `Session capture could NOT be set up for ${agent}.`,
    failedWhy: (path, why) => `Writing ${path} failed: ${why}. Commit capture and any agent already configured are unaffected.`,
    // T8 (4.2): the setup report. The outcome words and the notes are the plan's; the failed fix is the plan's line.
    rowAdded: "added",
    rowAlready: "already set up",
    rowFailed: "failed, see below",
    rowRefused: "refused, see below",
    keptOnce: "Hooks you already had were kept and still run.",
    failedFix: (connect) => `Fix its permissions, then run ${connect}.`,
    /** The "Capture is on" proof, naming only the agents that were set up (DX-13). `names` is "Claude Code, Codex or Cursor" style. */
    proof: (names) => `The next ${names} session in any of them is captured.`,
    /** `status`'s warn row for an installed agent whose config cannot be written (ENG-17): the directory fails W_OK | X_OK. DRAFT copy. */
    unwritableWhat: (agent) => `Session capture cannot be updated for ${agent}.`,
    unwritableWhy: (path) => `The folder that holds ${path} is not writable, so this machine cannot register capture there.`,
};
export const PATH_CLASH = {
    foreignWhat: "Another program owns the `vibecommit` command.",
    foreignWhy: (resolved) => `\`vibecommit\` on your PATH resolves to ${resolved}, which belongs to the npm package \`vibecommit\` (a different project). Ours is \`@vibe-commit/capture\`. Hook capture is unaffected — it runs by path — but \`why\`, \`report\` and \`status\` will run the other program.`,
    absentWhat: "The `vibecommit` command is not on your PATH.",
    absentWhy: "Hook capture is unaffected — the plugin runs the binary by path — but typing `vibecommit status`, `why` or `report` will not find it.",
    fixLabel: "Fix, either one:",
    /**
     * FOREIGN only. The uninstall half is wrong for the absent case — telling
     * someone to uninstall a package they demonstrably do not have is the kind of
     * fix line that teaches users to stop reading fix lines. Found by running it.
     */
    fixReplace: "npm uninstall -g vibecommit && npm i -g @vibe-commit/capture",
    /** ABSENT: there is nothing to remove, only something to add. */
    fixInstall: "npm i -g @vibe-commit/capture",
    fixDirectLabel: "or invoke ours directly:",
    /**
     * `node …/bin/index.js`, not `…/bin/vibecommit`, and the difference is not
     * cosmetic: `claude-plugin`'s `bin/` contains `index.js` and no file named
     * `vibecommit`, and `index.js` carries a shebang but is NOT executable — so
     * the shorter form fails twice over. `hooks.json` invokes it exactly this
     * way, which is the shape that demonstrably works.
     *
     * This line asked for something impossible until DESIGN.md §13.6 was
     * corrected — the same defect as the absent case above telling users to
     * uninstall a package they do not have. **A fix line must be runnable, and
     * the way you know is that you ran it.**
     */
    fixDirect: "node ~/.claude/plugins/vibecommit/bin/index.js connect",
};
/**
 * Browser sign-in — `CR-084d`, the beat `connect.ts:175-176` deferred to "the
 * oauth lane" and this task is that lane.
 *
 * ⚠ Two rules these strings are written to, both from the claims register:
 *
 *   1. **No reassurance adjective anywhere** (D65 §DR7 registers *secure, safe,
 *      protected, encrypted* on the `connect` surface, which is where every
 *      string below renders). A sign-in screen is exactly where the temptation
 *      is strongest, and "we'll securely sign you in" says nothing a user can
 *      check.
 *   2. **The `what` line never has "you" as its subject** and never carries a
 *      bare HTTP status (DESIGN.md §13.6). "Sign-in did not finish", not "you
 *      failed to sign in"; the CAUSE goes in the `why` line, in a noun the user
 *      recognises.
 *
 * `browserDone` and `browserRefused` are the only strings in this package a
 * BROWSER renders rather than a terminal, which is why they carry no §13.5
 * gutter and no §13.2 glyph: there is no terminal to degrade to. They are still
 * copy, so they still live here and are still scanned by the claims gate.
 */
export const SIGNIN = {
    /** Printed before the browser opens, so the user knows what just happened. */
    opening: "Opening your browser to sign in…",
    /**
     * The headless fallback. NOT an error: a machine with no browser is an
     * ordinary place to run this, and the URL is a complete substitute.
     */
    manualLabel: "Open this URL to finish signing in:",
    waiting: "Waiting for the browser…",
    done: "Signed in.",
    /** What the browser tab shows. One line each — nothing is styled. */
    browserDone: "Signed in. You can close this tab and return to your terminal.",
    browserRefused: "This request did not match the sign-in waiting in your terminal.",
    // --- §13.6 error blocks, one per named outcome of `signIn`. ---
    noServerWhat: "VibeCommit could not find the sign-in service.",
    /** `unreachable` — nothing answered. Says what was tried, not what is wrong. */
    noServerUnreachableWhy: "The server did not answer the request that says where to sign in. It may be down, or this machine may have no route to it.",
    /** Any `malformed` fault. One sentence, because the user's move is the same. */
    noServerMalformedWhy: "The server answered, but the document that says where to sign in is not one this version can use.",
    /**
     * The override was refused before anything was sent. Names the variable and
     * the rule, because this one is entirely in the user's hands to fix.
     */
    noServerRefusedWhy: "VIBECOMMIT_MCP_URL is set to an address this client will not send a sign-in to. Only https, or http on the loopback, is allowed.",
    /**
     * 0.17.5 A3 (P7 FINAL 2026-11-23; Alexander's veto list): `why` and `report` printed a rerun under that why, which fails the same way.
     * The fix is the variable, in `FINALIZE.ingestUrlFix`'s words for its own variable. Only where `mcpUrl` refused the variable.
     */
    noServerRefusedFix: "Correct it, or remove it to use the default address:",
    noServerRefusedCommand: "unset VIBECOMMIT_MCP_URL",
    noServerFix: "Check the service, then run:",
    // 0.17.1 (P7 ruling, 2026-11-22): `deniedWhy`, `timeoutWhy` and `unreachableWhy` are BASE sentences, and `withSignInTail`
    // (finish_mint.ts) adds the tail. 0.17.4 (P7 FINAL): the tail is `AUTH.connectTail` on every path. `auth`'s "Nothing was changed on this
    // machine." was false after the verb-start revoke retry, which can change pending-revoke.json, so `unchangedTail` is gone. connect's
    // `--sign-in` beat keeps `signInNotSavedTail`.
    deniedWhat: "Sign-in was declined.",
    deniedWhy: "The sign-in screen returned without granting access.",
    deniedFix: "To try again, run:",
    timeoutWhat: "Sign-in did not finish in time.",
    timeoutWhy: "The browser did not come back before the deadline.",
    timeoutFix: "To try again, run:",
    rejectedWhat: "The sign-in service refused this client.",
    /**
     * ⚠ `unauthorized_client` is the expected answer TODAY: this CLI's client id
     * is not in the server's registered set (see `src/oauth/token.ts`). The copy
     * names the state without promising when it changes — a date here would be a
     * claim the register would have to carry.
     */
    rejectedWhy: "The service did not accept this client's sign-in request.",
    rejectedFix: "Report this, with the command you ran:",
    unreachableWhat: "VibeCommit could not reach the sign-in service.",
    unreachableWhy: "The request did not complete.",
    unreachableFix: "Check the connection, then run:",
    malformedWhat: "The sign-in service returned an unexpected answer.",
    malformedWhy: "The response was not in the form this version can use. No session was stored.",
    malformedFix: "Report this, with the command you ran:",
    /** A session already exists, so sign-in is a no-op. The standalone `connect --sign-in` says this (it is the whole step there). */
    alreadySignedIn: "Already signed in on this machine.",
    /** Two sign-ins ran at once and the later one was saved first. */
    superseded: "A newer sign-in on this machine finished first, so this one was not saved.",
    /**
     * P7 ruling (2026-11-22): the same reused session as the first half of a MINT (`browserCredential`, on connect's path and on auth's).
     * There "Already signed in" lands right after connect's "…Signing in again." and reads as a contradiction; this says what happens.
     */
    reusedForMint: "Using this machine's existing sign-in; no browser is needed.",
    /**
     * 0.17.1 D1 (P7 ruling, 2026-11-22): the tail on `deniedWhy`, `timeoutWhy` and `unreachableWhy` at connect's `--sign-in` beat, which runs
     * after the grants and hooks are written, so "Nothing was changed on this machine." was false there. The beat stores a sign-in (in capture's
     * copy "session" means a coding-agent session), so the tail names the sign-in.
     */
    signInNotSavedTail: "No sign-in was saved.",
    /**
     * DRAFT copy (0.17.1 D1, P7): the second line of a failed `--sign-in` beat when the machine holds a grant AND a credential that loads. It
     * makes no claim about uploads: a credential that loads can still be refused by the server. With no credential, `AUTH.savedChoicesWhy`.
     */
    choicesSaved: "Your choices are saved.",
    // --- `authorizedAccessToken`'s last two outcomes — `CR-086`, W9. ---
    /**
     * ⚠ THE COPY THIS OBJECT DEFERRED BY TASK NUMBER, now written by the first
     * renderer. `why` is that renderer; `report` (`CR-108`, W10) is the second and
     * inherits these rather than inventing a second phrasing.
     *
     * ⚠ AND THIS EXPORT NOW RENDERS ON TWO SURFACES. `SURFACES` in
     * `test/copy-claims.test.ts` gained `why` beside `connect` for exactly these
     * four strings — a surface map that still said `connect` alone would be
     * checking them against the wrong blocked set.
     *
     * `expired` — the refresh grant was REFUSED. The session is over; only a new
     * sign-in fixes it. Distinct from `busy`, which is a wait.
     */
    expiredWhat: "This machine's sign-in has ended.",
    expiredWhy: "The stored sign-in could not be renewed, so nothing could be read. It may have been revoked, or it may simply have run out.",
    expiredFix: "Sign in again, then run the command again:",
    /**
     * `busy` — another process holds the refresh lock and did not release it in
     * time. NOT a failure of the session: the fix is to run it again, and saying
     * "sign in again" here would send a user to re-authenticate over a lock.
     *
     * ⚠ The `what` line's subject is the state, never "you" (DESIGN.md §13.6).
     */
    busyWhat: "Another VibeCommit command is renewing this machine's sign-in.",
    busyWhy: "Only one process may renew a sign-in at a time, and the one holding it did not finish. Nothing was read and the stored sign-in is unchanged.",
    busyFix: "Run it again in a moment:",
};
/**
 * `vibecommit scan` — design review D17 · 11A, D26, D27, D33 · 27A, and the screen VQ drew for it
 * (style guide §10.13) on 2026-10-24.
 *
 * ⛔ **The nouns are the agent-neutral ones** (D11 · A, D35): "coding agent", never "Claude Code
 * session", because the scan covers three agents and the picker's heading says the same. The agent
 * NAMES appear only on a repo's second line, where they are facts about which store a count came from.
 *
 * ⚠ **Every sentence here is a claims-register row** (the register is `code`'s, VR's PR). None says
 * "every" or "all": the scan counts transcripts still on disk, and what `cleanupPeriodDays` already
 * deleted is not among them.
 */
export const SCAN = {
    /** The beat line, drawn in the existing beat shape and overwritten once with `done` (D17). */
    beat: "Looking for repositories on this machine...",
    beatDone: "done",
    found: (count) => `Found ${count} ${count === 1 ? "repository" : "repositories"} you've used a coding agent in on this machine.`,
    sessions: (count) => `${count} ${count === 1 ? "session" : "sessions"}`,
    since: (date) => `since ${date}`,
    /** What an agent is called on a repo's second line. The ids are wire values, not labels. */
    agent: { "claude-code": "Claude Code", "codex-cli": "Codex", cursor: "Cursor", antigravity: "Antigravity", pi: "Pi" },
    notListed: "Not listed here:",
    noRemote: (count, connect) => count === 1 ? `1 repo with no remote: run \`${connect}\` inside it` : `${count} repos with no remote: run \`${connect}\` inside each`,
    /**
     * The picker's own line (PR 1 ruling 2): ONE count and ONE line for a folder with two or more
     * candidate paths, a hashed name (cut, so it cannot be inverted) and a deleted sibling. Claude Code's
     * and Cursor's only — a Codex row records its real `cwd` and is never ambiguous.
     */
    ambiguous: (count) => count === 1
        ? "1 session in a folder that can't be matched to one repo"
        : `${count} sessions in folders that can't be matched to one repo`,
    /** Scan-only (ruling 5a): a folder, or a Codex `cwd`, that exists but is not inside a git work tree. */
    nonRepo: (count) => count === 1
        ? "1 session in a folder that isn't a git repository"
        : `${count} sessions in folders that aren't git repositories`,
    /** Git took too long or failed. Another run asks it again. */
    gitSilent: (count) => count === 1 ? "1 session in a folder where git didn't answer (try again)" : `${count} sessions in folders where git didn't answer (try again)`,
    missingFolder: (count) => count === 1
        ? "1 session in a folder that no longer exists"
        : `${count} sessions in folders that no longer exist`,
    /**
     * ⛔ CLAIMS ONLY WHAT GIT SHOWS (ruling 7). The test is a session's mtime against the OLDEST reflog entry,
     * and `gc.reflogExpire` prunes a long-lived clone's oldest entries, so "older than the reflog" is the fact
     * and "the folder was reused" is a possibility — the same repo deleted and cloned again reads the same.
     */
    pathReused: (count) => count === 1
        ? "1 session older than its clone's reflog (possibly a reused folder)"
        : `${count} sessions older than their clone's reflog (possibly a reused folder)`,
    /** One clone: the path rides the line. More: this heading, then one indented path per clone. */
    noReflogOne: (path) => `1 clone with no reflog: ${path} (backfill skips it)`,
    noReflogMany: (count) => `${count} clones with no reflog (backfill skips them):`,
    /** Rollouts on disk that no index row names (ruling 5c) — counted, never opened. */
    unindexed: (count) => count === 1
        ? "1 Codex session missing from its thread index"
        : `${count} Codex sessions missing from its thread index`,
    /**
     * `Codex sessions couldn't be read (unrecognised index)`, one line per unreadable agent (R3-15). The
     * bracket names a cause the user can act on; a plain read failure (ruling 6) has none to name, so it
     * gets none. The `--json` `reason` is the same three words either way.
     */
    unreadable: (agent, reason) => reason === null
        ? `${agent} sessions couldn't be read`
        : `${agent} sessions couldn't be read (${reason})`,
    next: "Choose what is captured:",
    /** Exit 4. Both screens end on the same command. */
    none: "No coding-agent sessions were found on this machine.",
    /**
     * Exit 4 with `Not listed here:` lines: sessions exist that could not be listed, so `none` would be
     * untrue. `none` prints only when that block is empty, i.e. the scan saw no session at all (VQ, PR 1
     * ruling 3).
     */
    noneListable: "No repository could be listed from the sessions on this machine.",
    noneNext: "Choose owners or repos anyway:",
};
/**
 * `vibecommit backfill` — style guide §10.14, design review D14 · 8A, D15 · 9A; capture 0.7.0, PR 5.
 *
 * Every sentence here is a claims-register row. ⛔ Three promises it must never make: that a backfilled session is
 * LINKED to a commit (it arrives without links, and the copy says so), that "every" or "all" earlier sessions are
 * uploaded (only the ones still on this machine and not yet sent), and that a held session will upload by itself (no
 * hook fires for an old session, so the held line points at a re-run).
 *
 * The two folder reasons are different facts (VQ ruling): `folder differs` is a RECORDED folder that is not this clone,
 * `folder not recorded` is a transcript that records none.
 */
export const BACKFILL = {
    /** After a run where nobody could be asked: how to take one session back. */
    toErase: (command) => `To erase one of them: ${command}`,
    /** T7 (4.9): the offer inside `connect`. The standalone `vibecommit backfill` keeps its own words (`offerHeading`, `question`, `declined`). */
    offerHeadingOptional: "Optional: upload earlier sessions too",
    /** T7 (4.9): the note inside `connect`: it says that answering No changes nothing about capture. */
    uploadNoteOptional: [
        "They upload one at a time. Some of the commits they made can be linked to",
        "them. For those, the commit's ID and the paths of the files it changed go up",
        "too.",
        "Capture is already on; answering No changes nothing about that.",
    ],
    questionOptional: (sessions) => sessions === 1 ? "Upload this earlier session too? [y/N] " : `Upload these ${sessions} earlier sessions too? [y/N] `,
    /** T7 (4.9, D-NOUPLOAD): a true decline inside `connect`. It replaces "Nothing was uploaded", which was false after a test capture. */
    declinedOptional: (backfill) => `Skipped. Earlier sessions stay on this machine; run ${backfill} any time to upload them.`,
    /**
     * Inside `connect` the repos are the ones it just showed, so "these"; run on its own there is no "these", so it names whose
     * they are (VQ, PR 5 review).
     */
    offerHeading: (repos, standalone) => standalone
        ? `Earlier sessions are still on this machine for ${repos} ${repos === 1 ? "repository" : "repositories"} you chose.`
        : `Earlier sessions are still on this machine for ${repos} of these repos.`,
    /** The count on a repo row. "Not yet uploaded", so it is never mistaken for the picker's total on disk. */
    notYetUploaded: (count) => `${count} not yet uploaded`,
    /**
     * Cursor sessions are not offered (Alexander, 2026-10-24 13:54 EST: Cursor's transcripts record no folder, so the
     * folder check cannot run). One muted line, only when a repo you chose has some.
     */
    cursorNotUploaded: (count) => count === 1
        ? "1 Cursor session isn't uploaded: Cursor doesn't record the folder a session started in."
        : `${count} Cursor sessions aren't uploaded: Cursor doesn't record the folder a session started in.`,
    /** Two lines, as §10.14 draws them. */
    /**
     * A session over the 50 MiB cap is left out of the count and named here, so the offer never promises an upload the run would
     * skip on every re-run. (Sub-agent streams are not capped.)
     */
    overSizeNote: (count) => count === 1 ? "1 session over 50 MiB isn't uploaded." : `${count} sessions over 50 MiB aren't uploaded.`,
    /**
     * A clone with no reflog cannot be tested for a reused path (a transcript older than the clone's first reflog entry), and
     * that test is the only guard against one, so its sessions are left out of the count and named here with the clone.
     */
    noReflogNote: (count, path) => count === 1
        ? `1 session in a clone with no reflog isn't uploaded: ${path}`
        : `${count} sessions in a clone with no reflog aren't uploaded: ${path}`,
    /** A session's folder says which repository it belongs to. A work tree that was deleted after its work is the usual case. */
    folderGoneNote: (count) => count === 1
        ? "1 session isn't uploaded: the folder it ran in no longer exists, so its repository can't be told."
        : `${count} sessions aren't uploaded: the folders they ran in no longer exist, so their repositories can't be told.`,
    /** Sessions git gave no answer about: nobody knows if they are in a repository that was chosen, so the line doesn't say they are waiting. */
    gitSilentNote: (count, backfill) => `${count === 1 ? "1 session wasn't checked" : `${count} sessions weren't checked`}, because git didn't answer. Run \`${backfill}\` again to upload what is left.`,
    /** What this program keeps about a Pi session can't be read, so nothing of the session is sent. */
    recordUnreadableNote: (count) => count === 1
        ? "1 Pi session isn't uploaded: what VibeCommit keeps about it can't be read."
        : `${count} Pi sessions aren't uploaded: what VibeCommit keeps about them can't be read.`,
    uploadNote: [
        "They upload one at a time, the same way new sessions do. Some of the commits",
        "they made can be linked to them. For those, the commit's ID and the paths of",
        "the files it changed go up too.",
    ],
    question: (sessions) => sessions === 1 ? "Upload this session now? [y/N] " : `Upload these ${sessions} sessions now? [y/N] `,
    /** A no. A completed consent flow (§13.7), not an error. */
    declined: (backfill) => `Nothing was uploaded. Run \`${backfill}\` any time.`,
    notOnThere: "its repository isn't on in your account",
    notInAccount: (names, count) => `Not offered: the sessions of ${names}. ${count === 1 ? "It isn't" : "They aren't"} on in your account, so they wait on this computer.`,
    nothingToUpload: "Nothing to upload: no earlier session on this machine is waiting for a repository you've chosen.",
    runHeading: (sessions) => sessions === 1 ? "Uploading 1 session..." : `Uploading ${sessions} sessions, one at a time...`,
    /** Outcome fragments on a repo line, joined by " · ". */
    uploaded: (count) => `${count} uploaded`,
    skipped: (count, reason) => `${count} skipped, ${reason}`,
    /** The generic hold (A78): an older server's approval 403. No reason is given because none is shown to the user. */
    held: (count) => `${count} held, kept on this machine`,
    failed: (count, reason) => `${count} failed, ${reason}`,
    stopped: "stopped",
    /**
     * PARENT-FOLDER sessions (R4): sessions run from a folder outside every repository. Their repositories are not known until the
     * transcript is read, which happens only after the yes, so the offer says what will be CHECKED and what the check can find.
     */
    parentHeading: (sessions) => `${sessions} ${sessions === 1 ? "session was" : "sessions were"} run from folders outside a repository.`,
    parentNote: "Each is read after you say yes, to find the repositories you chose that it touched, and the folder if you chose one. A session that touched none of them is skipped.",
    parentRowCounts: (sessions) => `${sessions} to check`,
    /** The run line's label for the group: there is no repository to name. */
    parentLabel: "outside a repository",
    parentTouchedNothing: "touched nothing you chose",
    /** Run in a chosen folder, but it named a repository: then the folder gets no copy. That one isn't chosen, or its permission hasn't arrived here yet. */
    parentOtherRepository: "also worked in a repository, so it isn't kept under the folder",
    parentBusy: "another process was writing it",
    /** U5b: an earlier turn of the session was recorded but could not be sent yet, so the session is not closed over it. */
    replayStopped: "an earlier turn could not be sent yet",
    parentFolderRefused: "the folder's repository belongs to someone else",
    /** Skip reasons. */
    overSize: "over 50 MiB",
    folderDiffers: "folder differs",
    olderThanClone: "older than the clone",
    folderNotRecorded: "folder not recorded",
    /** The transcript could not be opened at all (permissions), which is a different fact from one that records no folder. */
    couldntBeRead: "couldn't be read",
    subagentUnreadable: "its sub-agent's work couldn't be read",
    subagentLeft: "its sub-agent's work isn't all sent yet",
    /** Under the summary, for each such file or folder. Nothing of the session went: a turn that is closed without its sub-agent's work can't be put right later. */
    subagentUnreadableNote: (path, backfill) => `A session was held back, because its sub-agent's work can't be read: ${path}. Once it can be, run \`${backfill}\` again. If it is gone by then, the session goes without it.`,
    subagentUnreadableMore: (count) => `${count} more ${count === 1 ? "session is" : "sessions are"} held back for the same reason.`,
    /** Before the command for each. The server lists a turn once it is closed; every doubt about the last answer leaves it open. */
    lastTurnOpenNote: (count, backfill) => count === 1
        ? `VibeCommit can't tell whether the last answer in 1 session is finished, so its last turn isn't listed yet. If the session goes on, the next \`${backfill}\` adds it. If not, run this in the folder where the session ran:`
        : `VibeCommit can't tell whether the last answer in ${count} sessions is finished, so their last turns aren't listed yet. If a session goes on, the next \`${backfill}\` adds it. If not, run its line in the folder where the session ran:`,
    /** The file vanished between the offer and its upload: a skip, not a refusal by the server. */
    fileGone: "the file is gone",
    /** `vibecommit erase`: nothing of it comes back. */
    erased: "erased by you",
    /** `off --local --delete` while the run was going. */
    deletedHere: "deleted from local mode",
    deletedCopy: "copy of a session deleted from local mode",
    /** `vibecommit off` (or a grant removed) while the run was going: the rest of that repo is not sent. */
    turnedOff: "turned off while this ran",
    outsideAgentFolder: "not in the agent's session folder",
    /** Failure reasons: a `never`. The server's own code is never shown (§13.6: no bare status, no raw error). */
    refusedByServer: "the server refused it",
    repositoryForbidden: "another organization owns this repository",
    noRepoIdentity: "no repository identity",
    gitSilent: "git didn't answer",
    /** How far a session was sent is saved before anything goes. Where that fails (a full disk), nothing goes. */
    stateNotSaved: "its progress couldn't be saved",
    unrecognisedFileName: "the file name isn't a session id",
    /**
     * Codex sub-agents (2026-12-04): each travels under its parent session, so the run reports them on one line of their own, after every
     * parent session has gone.
     */
    codexSubagentsLabel: "Codex sub-agents",
    codexHeaderUnreadable: "its first record couldn't be read",
    codexNoParent: "a sub-agent with no parent session recorded",
    codexParentUnmatched: "its parent session couldn't be matched",
    codexParentSealed: "its parent session was uploaded before it",
    /** P11, 2026-12-04: the idle skip's own tally line. */
    codexSessionIdle: "session idle > 24 h, never finalized",
    /** The stated residual: a child is looked for only in its parent's folder. */
    codexOtherFolder: "it ran in a different folder from its parent session",
    codexParentNotUploaded: "its parent session wasn't uploaded",
    codexAlreadySent: "already sent with its parent session",
    codexPartSent: "only a part of it went",
    /** The summary. The glyph is `ok` only when nothing was held, stopped or failed. */
    summary: (uploaded, total, skipped, held, failed) => {
        const noun = total === 1 ? "session" : "sessions";
        const tail = [
            skipped > 0 ? `${skipped} skipped` : null,
            held > 0 ? `${held} held` : null,
            failed > 0 ? `${failed} failed` : null,
        ].filter((part) => part !== null);
        return `Uploaded ${uploaded} of ${total} ${noun}.${tail.length > 0 ? ` ${tail.join(", ")}.` : ""}`;
    },
    /** The generic hold line under the summary: nothing is lost, a re-run sends what was held. */
    holdNote: "Held sessions stay on this machine and are sent by a later run:",
    /**
     * The stop block: a server `later` (5xx, 429) stops the run, with the resume fix. ⛔ It states only what landed: `uploaded` is
     * sessions the server took, not sessions looked at, and "not yet uploaded" is what a re-run will OFFER again (skipped
     * sessions among them), not a promise of what it will send.
     */
    stopWhat: (uploaded, total) => `Upload stopped: ${uploaded} of ${total} ${total === 1 ? "session" : "sessions"} uploaded.`,
    stopWhy: (notUploaded) => `The server asked the client to try again later. Nothing already sent is lost, and a re-run offers the ${notUploaded} ${notUploaded === 1 ? "session" : "sessions"} not yet uploaded.`,
    /** No response at all (a refused connection, a timeout): not the server asking anything. */
    stopWhyUnreachable: (notUploaded) => `The server could not be reached. Nothing already sent is lost, and a re-run offers the ${notUploaded} ${notUploaded === 1 ? "session" : "sessions"} not yet uploaded.`,
    stopFixLabel: "Resume:",
    /** Ctrl+C at the y/N or during the upload. Exit 0: capture is on. */
    interrupted: (backfill) => `Stopped. A re-run of ${backfill} sends what is left.`,
    /** Exit 3. */
    notConnectedWhat: "This machine isn't connected.",
    /** 0.17.4 (P7 FINAL): scoped to the verb's own work; the verb-start revoke retry may have read and changed pending-revoke.json. */
    notConnectedWhy: "`backfill` uploads with this machine's credential, and there isn't one. No session was read.",
    notConnectedFixLabel: "Connect first:",
    /** `grants.json` is present and unreadable: every repo with a remote is denied, so there is nothing honest to offer. */
    grantsUnreadableWhat: "Backfill can't run: ~/.vibecommit/grants.json can't be read.",
    grantsUnreadableWhy: "Capture is stopped on this machine for every repository that has a remote until the file is readable. Nothing was read and nothing was uploaded.",
    grantsUnreadableFixLabel: "Fix the file or move it aside, then run:",
    /** The credential was rejected mid-run (a 401): the same block `finalize` shows, in this verb's words. */
    credentialStoppedWhat: "Upload stopped: this machine's credential is no longer accepted.",
    credentialStoppedWhy: "Nothing already sent is lost, and a re-run offers the sessions not yet uploaded.",
    credentialStoppedFixLabel: "Renew it, then run backfill again:",
};
/**
 * `vibecommit connect` from any folder — the picker, the grant block, the hooks step and the endings (0.7.0, PR 3).
 * Style guide §10.12, copied from the merged guide and the design doc; the design doc wins where they differ.
 */
export const PICKER = {
    onNow: "on now",
    turnedOff: "turned off",
    /** Why an `on now` row is on (D5 · 1A), so a 0.6.x upgrader sees what is already captured. */
    reasonOwner: "owner",
    reasonRepo: "repo",
    reasonPerClone: "per clone",
    reasonFolder: "folder",
    /** The `Folders` group (R3): folders outside every repository that hold sessions. */
    folders: "folders outside a repository",
    moreFoldersTyped: (count) => `${count} more ${count === 1 ? "folder" : "folders"} · type more to list them`,
    moreFoldersChecklist: (count) => `${count} more ${count === 1 ? "folder" : "folders"}`,
    /** D-TEMP: the one collapsed row for temporary folders, shown as `+  N temporary folders`; `more` expands it. */
    temporaryFolders: (count) => `${count} temporary ${count === 1 ? "folder" : "folders"}`,
    /** D-TEMP, the typed prompt's form of the same row: it says how to expand it, as `moreFoldersTyped` does. */
    temporaryFoldersTyped: (count) => `${count} temporary ${count === 1 ? "folder" : "folders"} · type more to list them`,
    labelFolders: "folders",
    /** The folder grant line (R7 · D9): the one claim about who can read a folder's sessions. */
    folderPrivate: "(visible only to you)",
    questionStopFolders: "Stop capturing these folders?",
    questionStopMixed: "Stop capturing these repositories and folders?",
    /** After a folder grant (R3 · R7), once, under "Capture is on": which folders, and who can read what they capture. */
    onFolders: (names) => `Capture is on for the folders ${names} on this machine.`,
    /** `agents` names who a folder grant captures, built from the registry predicate (`folderCaptureAgents`), never typed here (C34). */
    onFoldersProof: (agents) => `A ${agents} session started there that touches no repository is captured when it ends. ${agents.includes("Pi") ? "With Pi it is captured each time Pi is idle, and what the folder already holds stays there if the session touches a repository later. " : ""}It is visible only to you: no one else in your organization can read it unless you share it. A session that touches a repository goes to that repository when it is on.`,
    stoppedFolders: "Stopped capturing the folders above.",
    stoppedMixed: "Stopped capturing the repositories and folders above.",
    /** The owner row ALWAYS states how many repos `aN` covers (D9), so a hidden repo is never covered unseen. */
    ownerAll: (count) => `all ${count} ${count === 1 ? "repo" : "repos"} here, including repos you clone later`,
    ownerOnReposHere: (count) => `${count} ${count === 1 ? "repo" : "repos"} here`,
    turnOnHint: "choose it to turn it back on",
    /** Where the working folder is a repo, the row is marked so a pre-tick (or a `$HOME` dotfiles repo) is legible. */
    thisRepo: "this repo",
    thisFolder: "this folder",
    moreTyped: (count, owner) => `${count} more in ${owner}/ · type more to list them`,
    moreChecklist: (count, owner) => `${count} more in ${owner}/`,
    /** The typed prompt (D8). */
    choose: (hasOwners) => hasOwners
        ? "Choose a1, numbers (1 2), owner/ or owner/repo."
        : "Choose numbers (1 2), owner/ or owner/repo.",
    removeHint: "Remove one with -N, -owner/ or -owner/repo.",
    enterNothing: "Press Enter to change nothing.",
    /** D34 in the typed prompt: the working folder's repo is pre-selected, so Enter leads to the (default No) y/N. */
    enterThisRepo: (slug) => `Press Enter to choose ${slug}, this repo.`,
    promptMark: "> ",
    /** `tokens` is the already-joined list (`9 (no row 9), acme, corp`): the corpus renders every template with a string. */
    notUnderstood: (tokens) => `Not understood: ${tokens}. Nothing was chosen.`,
    /** DRAFT copy (CLI UX PR-A review): not in the plan's screens. The fix line for a refused name: what to TYPE at the prompt (`text`). */
    typeInstead: (text) => `Type ${text} instead.`,
    noRow: (n) => `${n} (no row ${n})`,
    alreadyOn: (token, remove) => `${token} (already on; ${remove} stops it)`,
    notOn: (token) => `${token} (not on)`,
    /** The empty screen (D12 · 6A): a new laptop, no agent session on disk at all. */
    emptyNone: "No coding-agent sessions were found on this machine.",
    emptyExpected: 
    // P7 ruling (2026-11-22): with the empty screen's separate Codex trust line removed (4bfd207), the limit is in the claim itself.
    "That's expected on a new machine. Type the owners or repos to capture. Every clone of them is captured once Claude Code, Codex, Cursor, Antigravity or Pi runs in it; Codex runs new hooks only after you trust them.",
    emptyType: "Type owner/ or owner/repo, for example your-org/.",
    /** Sessions exist but none could be listed (the `Not listed here:` block is not empty): scan's own wording. */
    emptyListable: "Type owner/ or owner/repo, for example your-org/, to capture a repository that is not listed.",
    /** The checklist (D28). */
    hint: "↑↓ move · space select · enter continue · q quit · t type names instead",
    hintTyped: (connectTyped) => `Screen reader? Run: ${connectTyped}`,
    /** The count line (4.1), recomputed on each keypress from `changeOf()`. */
    countNone: "Nothing chosen yet",
    countAdd: (added) => `${added} to add, nothing to stop`,
    countStop: (stopped) => `nothing to add, ${stopped} to stop`,
    countBoth: (added, stopped) => `${added} to add, ${stopped} to stop`,
    /** Enter with nothing new (4.4): the count line says so, and the picker stays. */
    stayNothing: "Nothing chosen yet. Press space to select, or q to quit.",
    /** Space on a repo under a ticked `all` row (4.4, D-COVERED): the meta of that row, and the footer sentence. */
    coveredBy: "covered by all",
    coveredFooter: 'Covered by "all". Untick "all" to choose repos one by one.',
    /** The window's edge lines (4.6): the selectable rows above and below the drawn ones. */
    moreAbove: (count) => `↑ ${count} more above`,
    moreBelow: (count) => `↓ ${count} more below`,
    /** The switch to the typed prompt explains itself (4.5): two muted lines, only when the checklist declined on its own. */
    narrowWindow: (columns) => `This window is ${columns} columns wide; the arrow-key list needs 80.`,
    noArrowKeys: "This terminal can't draw the arrow-key list.",
    chooseTyped: (connect) => `Choose by typing below, or widen the window and run ${connect}.`,
    /** q or Esc (4.4): no choice was saved, and the machine is not capturing. 0.17.5 (P7 FINAL): "No changes." was false after the retry. */
    noChangesPlain: "No choice was saved.",
    /** CR-PRB T12 (4.11): a name that is already on. Verbatim from the plan. */
    namedAlreadyOn: (name) => `${name} is already on.`,
    /** The account had no yes for it: turned off on another computer, or never told. */
    onInAccountNow: (names, count) => `${names} ${count === 1 ? "wasn't on in your account. It is now." : "weren't on in your account. They are now."}`,
    waitedUploaded: "The sessions that waited here are uploaded now, or with their next turn.",
    /** The enter-with-nothing lines (D5). */
    nothingGranted: (connect) => `Nothing granted. Run \`${connect}\` again any time.`,
    noChanges: (summary) => `No choice was saved. Capture stays on for ${summary}.`,
    /** CR-PRB T9b-2b (plan §4.4a, 4.4 table): the q/Esc line when branch (a) holds. Verbatim from the plan. */
    quitUnfinished: (connect) => `No choice was saved. Setup isn't finished on this machine: run ${connect} and press Enter.`,
    /** CR-PRB T9b-2b (plan §4.4a): the q/Esc line when only a repair holds. Verbatim from the plan; never a bare "Capture stays on". */
    quitRepair: (summary, connect) => `No choice was saved. Capture stays on for ${summary}. Some hooks need an update: run ${connect} and press Enter.`,
    /** The same when the only thing to do is an agent that was never set up. */
    quitAgentNotSetUp: (summary, agent, connect) => `No choice was saved. Capture stays on for ${summary}. ${agent} isn't set up yet. To record it, run ${connect} and press Enter.`,
    /**
     * CR-PRB T9b-2b: the count line when Enter with nothing new finishes setup (2B). Verbatim from the plan.
     */
    enterFinishes: "Nothing new chosen. Enter finishes setting up this machine.",
    /**
     * CR-PRB T9b-2b: the 4.4a line on the endings of a removals-only yes, an `n` (3E) and the `local:` path, when branch (a) holds.
     * DRAFT copy (CLI UX PR-B): the plan gives the sentence only inside the q/Esc line, so this is that sentence without its lead.
     */
    // DRAFT copy (CLI UX PR-B):
    endingUnfinished: (connect) => `Setup isn't finished on this machine: run ${connect} and press Enter.`,
    /** 0.17.4 (P7 FINAL): true after the verb-start revoke retry, and after the picker's own first sync wrote before the Ctrl+C. */
    cancelled: "Cancelled. No choice was saved.",
    /** The grant block (D7 · 3A). */
    chose: "You chose:",
    labelOwners: "owners",
    labelRepos: "repos",
    labelTurnOn: "turn on",
    labelStop: "stop",
    /** DX-11 (plan 4.8): the owner row says a grant covers repos cloned later, on every path. Verbatim. */
    ownerHere: (count) => `${count} ${count === 1 ? "repo" : "repos"} here, and any you clone later`,
    ownerNoClone: "no clone here yet; any you clone later",
    /** Plan 4.8 (3E): each stop row carries this when the change also adds something. Verbatim. */
    stopOnEither: "(stops on either answer)",
    noCloneHere: "(no clone here yet)",
    /**
     * Plan 4.8: the upload question. `target` names what the change adds: one item by its slug, owner or folder label, more by a
     * count (`grantTarget*`). Verbatim for the one-repo and folder-label cases in the plan; the counts are DRAFT.
     */
    questionGrant: (target) => `Start uploading sessions from ${target}?`,
    /** DRAFT copy (CLI UX PR-B): the count forms of the question's target (plan 4.8: "more as these N repositories / folders"). */
    grantTargetRepos: (count) => `these ${count} repositories`,
    grantTargetFolders: (count) => `these ${count} folders`,
    /**
     * DRAFT copy (CLI UX PR-C, T20 sweep): several additions that include an OWNER. An owner is every repository under it, including
     * later clones, so it has no count: "these 2 repositories" for `acme/` plus one repo would be false.
     */
    grantTargetReposUncounted: "these repositories",
    /** DRAFT copy (CLI UX PR-B): the mixed target has no count, so one repository and one folder never read "these 1 repositories". Same words as the mixed scope sentence. */
    grantTargetMixed: "these repositories and folders",
    /** Plan 4.8: the scope sentence, after the `You chose:` rows. The opening sentence is verbatim for repos; folders and mixed are DRAFT. */
    grantScopeStart: (where) => `Sessions that start in ${where} from now on upload as they run.`,
    grantScopeWhereRepos: "these repositories",
    grantScopeWhereFolders: "these folders",
    grantScopeWhereMixed: "these repositories and folders",
    /** Plan 4.8 (CEO-12), verbatim: the check line, when the in-repo test capture will run. */
    grantScopeCheck: (agent, activity) => `Your latest ${agent} session in this repo (${activity}) is also sent now, as a check.`,
    /** The check's age, as the copy says it: "active 4 minutes ago", and "active just now" for a session under a minute old. */
    activeAgo: (age) => (age === "just now" ? "active just now" : `active ${age}`),
    /** Plan 4.8 (CEO-12), verbatim: the last sentence of the scope, with the check ("Other sessions…") or without it. */
    grantScopeEndChecked: "Other sessions that ended earlier are a separate, optional step.",
    grantScopeEnd: "Sessions that ended earlier are a separate, optional step.",
    questionStop: "Stop capturing these repositories?",
    stopped: "Stopped capturing the repositories above.",
    /** Plan 4.8 (3E), verbatim: a No still writes the stops; `names` lists what was stopped. */
    stoppedOnNo: (names) => `Stopped capturing ${names}. Nothing new was turned on.`,
    /** "1 owner and 2 repos" — the on-now summary of Enter-with-grants, `auth`'s one line and the status heading. */
    summary: (owners, repos, folders = 0) => {
        const o = `${owners} ${owners === 1 ? "owner" : "owners"}`;
        const r = `${repos} ${repos === 1 ? "repo" : "repos"}`;
        const base = owners > 0 && repos > 0 ? `${o} and ${r}` : owners > 0 ? o : repos > 0 || folders === 0 ? r : "";
        if (folders === 0)
            return base;
        const f = `${folders} ${folders === 1 ? "folder" : "folders"}`;
        return base === "" ? f : `${base} and ${f}`;
    },
    authStays: (summary) => `Capture stays on for ${summary} on this machine.`,
    /** The hooks step (D13 · 7A). */
    hooksBeat: (clones) => `Adding commit hooks to ${clones} ${clones === 1 ? "clone" : "clones"}...`,
    hooksDone: "done",
    hooksCount: (added, chained, notAdded) => {
        const head = `${added} added${chained > 0 ? `, ${chained} of them after your own hook` : ""}`;
        return notAdded > 0 ? `${head} · ${notAdded} not added` : head;
    },
    hooksNotAdded: (count) => `Commit hooks were not added to ${count} ${count === 1 ? "clone" : "clones"}:`,
    hooksPathReason: "core.hooksPath is set",
    /** A hook write that FAILED is a real exception with its own reason (VQ, item 9): neither dropped nor given `hooksPath`'s fix. */
    hooksFailedReason: "the hook could not be written",
    hooksStillCaptured: "Sessions there are still captured. To record commits too, either:",
    hooksStillCapturedOther: "Sessions there are still captured.",
    hooksFailedFixLabel: "Where the hook could not be written, try again:",
    /** "Capture is on" (D18 · 12A, D19 · 13A). */
    onFor: (summary) => `Capture is on for ${summary} on this machine.`,
    stopOne: "To stop one repo, run inside it:",
    onNewLaptop: (names) => `Capture is on for ${names} on this machine.`,
    /** An `off` that ran at the same time turned off what this run had turned on, and its word is the later one. */
    offAgain: (names, count) => `${names} ${count === 1 ? "is off again: another command turned it" : "are off again: another command turned them"} off while this one was running.`,
    onNewLaptopProof: "No clone of it is here yet. Clone one and open a coding agent in it; that session is captured.",
    // --- Slice 2 (S4 part 3, capture 0.8.0): the account's grants in `connect`. Brief §2-§3, VQ's rulings 2026-10-24. ---
    /** The group of account grants this machine has not named (§2): numbered, unticked until chosen, like any other row. */
    onAccount: "on your account",
    onAccountHint: "choose it to capture it here",
    /** A `turn on` row whose repo was turned off on the ACCOUNT (not only here): the yes re-includes it everywhere. */
    turnedOffOnAccount: "(turned off on your account)",
    /** Screen 1a: the second line of the prompt block, on a machine with no credential, a terminal and a browser to sign in with. */
    gLine: "Or type g for the repositories your account already grants. It signs in first.",
    /** The one token a mixed answer is refused for; `notUnderstood` wraps it in D8's line. */
    gMixedToken: "g can't be combined with other choices",
    /** Screen 1b: the grant block's heading when the list is the account's, not the person's picks. */
    accountGrants: "Your account grants:",
    /** Screen 1b, N: the credential `g` signed in with is revoked. The removed-here variant is a revoke that could not reach the server. */
    gDeclinedRevoked: "Nothing is captured on this machine. The credential made for this was revoked.",
    gDeclinedRemoved: "Nothing is captured on this machine. The credential made for this was removed here; the server will be told on the next vibecommit command that contacts the server.",
    /** Ctrl+C after a mint (VQ's correction): never "Nothing was changed", because a credential was made and then removed. */
    gCancelledRevoked: "Cancelled. Nothing is captured on this machine. The credential made for this was revoked.",
    gCancelledRemoved: "Cancelled. Nothing is captured on this machine. The credential made for this was removed here; the server will be told on the next vibecommit command that contacts the server.",
    /**
     * `g` stopped because this machine could not make the write-ahead record of the credential it had just been given (an unwritable,
     * unreadable or full queue). The credential is revoked at once (`REPLACE.declinedRevoked`), or `REPLACE.declinedOrphan` says where
     * to remove it. An insecure queue file gets the insecure-file block instead of this line.
     */
    gNotRecorded: "g stopped: this machine couldn't keep a record of the credential it was just given.",
    /**
     * The yes found `g`'s own record of the credential UNUSABLE (the queue file became insecure or unreadable while the question was
     * open): nothing was revoked by anyone, this machine just cannot keep the record, so no credential is kept.
     */
    gRecordUnusable: (connect) => `This machine's record of the credential this run had made couldn't be used, so none was kept. The repositories you chose stay named here; run \`${connect}\` again to sign in.`,
    /**
     * The yes found a `credentials.json` already there (another run saved one while the question was open): that one is kept, this run's
     * is not, and the grants the yes wrote are saved — capture IS on, so this never says nothing is captured. The fate of the
     * credential this run made follows on its own line (`REPLACE.declinedRevoked`, `gRemovedWillTell`, or `REPLACE.declinedOrphan`).
     */
    gOccupied: (connect) => `A credential was saved on this machine while this question was open, so that one is kept and the one this run made was not. The repositories you chose are saved; run \`${connect}\` again to finish.`,
    /** The fate line for `gOccupied` when a readable row still holds the credential this run made. */
    gRemovedWillTell: "The credential just created was removed here; the server will be told on the next vibecommit command that contacts the server.",
    /**
     * The yes found `g`'s own record of the credential gone: another vibecommit command (a retry that ran while the question was open)
     * had already revoked it. No credential is kept, and the grants the yes wrote stay. `connect` is THIS install's command.
     */
    gRevokedElsewhere: (connect) => `Another vibecommit command revoked the credential this run had made, so none was kept. The repositories you chose stay named here; run \`${connect}\` again to sign in.`,
    /** Screen 1c: `g` found no grants on the account. The credential is kept and the person chooses here. */
    gEmpty: "Your account doesn't grant any repositories yet. Choose them here instead:",
    /**
     * `g` signed in but the account's grants could not be read (the server did not answer, or answered off-contract). It must not
     * say the account is empty, and it says what to do: run `connect` again. `connect` is THIS install's command (a function of it).
     */
    gUnavailable: (connect) => `The repositories your account grants couldn't be read right now. Run \`${connect}\` again to choose from them.`,
    /** Screen 2: a machine joining an account by picking local repos is asked about the rest of the account's grants. */
    joinAlso: (namesOnePerLine) => {
        const names = namesOnePerLine.split("\n");
        const head = names.length > 3
            ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`
            : names.length > 1
                ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`
                : names[0];
        return `Your account also grants ${head}.`;
    },
    joinQuestion: "Start uploading sessions from those here too?",
    /**
     * Under "Capture is on" when the sync after `connect`'s writes did not reach the server (VQ, on VT's question). Capture IS on —
     * local grants admit the repo — so this is not a warning; it only tells the truth about the account. Only `connect`, `status` and
     * `off` sync, so it names `status` (the install channel's command); a 400 and a 401 have their own lines (below and `ERRORS`).
     */
    accountNotTold: (status) => `Your account hasn't been told yet; running \`${status}\` retries.`,
    /**
     * "0.8.0 truth fixes" F2: the same line on a machine that HAS SYNCED before. There a grant the account has not been told about
     * holds the repository's sessions on this machine (`isCaptureAllowed`, step 3), so "Capture is on" needs the truth about it.
     * A machine that has never synced holds nothing and keeps `accountNotTold`.
     */
    accountNotToldHeld: (status) => `Your account hasn't been told yet. Until it is, sessions in the repositories you just chose that it doesn't grant wait on this machine; running \`${status}\` retries.`,
    joinDeclined: (status) => `They stay granted on your account and aren't captured on this machine. ${status} lists them.`,
};
/** `vibecommit off`. */
export const OFF = {
    done: "Capture is off for this repository.",
    doneFolder: "Capture is off for this folder.",
    /**
     * 0.7.0, a claims-register row. A repo with a remote is turned off BY SLUG, which reaches every clone of it on this
     * machine. Slice 2 extends the sentence to the other machines once they sync; until then it says only what is true.
     */
    doneSlug: (slug) => `Turned off ${slug} for every clone on this machine.`,
    /** D31: bare `off` outside a repository. The picker is where an owner or another repo is unticked. */
    outsideRepoWhat: "`off` turns off the repository you're in.",
    outsideRepoFixLabel: "To stop capturing something else, name it with `off`, or untick it in the picker:",
    /** `grants.json` is unreadable, so the exclusion could not be recorded. The clone's own consent was still withdrawn. */
    grantsUnreadableWhat: "The turn-off could not be recorded: ~/.vibecommit/grants.json can't be read.",
    grantsUnreadableWhy: "Capture is already stopped for this repository while the file can't be read, and this clone's own consent was withdrawn.",
    grantsUnreadableFixLabel: "Fix the file or move it aside, then run:",
    alreadyOff: "Capture was already off for this repository.",
    /** It was off on this machine, and the account has been told once more: it may have had it on. */
    alreadyOffTold: (name) => `${name} was already off on this machine. It's off on your account too.`,
    alreadyOffHere: (name) => `${name} was already off on this machine.`,
    /**
     * Slice 2 (S4), brief §2 and §5. On a machine with a credential the exclusion is also queued for the account and synced
     * (3 s), so the success line says where else it reaches; `unsyncedOthers` says who keeps capturing until they sync; and
     * `notSentYet` is the design's sentence for a write that could not reach the server (it stays queued).
     */
    doneSlugAccount: (slug) => `Turned off ${slug} for every clone on this machine, and on your other machines running VibeCommit 0.8.0 or later once they sync.`,
    /** A whole owner: the account's list of what is off names repositories only, so another machine stops at the first upload the account refuses, from the version with `src/holds.ts` on. */
    doneOwnerAccount: (name) => `Turned off ${name} for every clone on this machine. Your account takes nothing more from it either, except from repositories you chose by name, or from a machine that has never synced. On your other machines running VibeCommit 0.31.2 or later, each of its repositories stops once your account has refused an upload from there. An older version goes on sending until you turn ${name} off there too.`,
    ownerNotSentYet: "Stopped here. Your account doesn't know yet; it will retry.",
    ownerNotSentStopped: "Stopped here. Your account doesn't know yet.",
    // ⛔ A 0.6.x/0.7.0 machine never syncs, so every sentence about "your other machines" names the version that does (VQ, on #87).
    unsyncedOthers: (n) => n === 1
        ? "1 of your machines hasn't synced and keeps capturing it until it syncs on VibeCommit 0.8.0 or later."
        : `${n} of your machines haven't synced and keep capturing it until they sync on VibeCommit 0.8.0 or later.`,
    notSentYet: "Stopped here. Your other machines running VibeCommit 0.8.0 or later don't know yet; it will retry.",
    /** The write was stopped, not just unsent (a 400, a 401, too large, unreadable): "it will retry" would be false, so it does not say so. */
    notSentStopped: "Stopped here. Your other machines running VibeCommit 0.8.0 or later don't know yet.",
    /** For an `off` that repeats one: the first may have reached the account long ago. */
    repeatNotSentYet: "Stopped here. Your other machines running VibeCommit 0.8.0 or later may not know yet; it will retry.",
    repeatNotSentStopped: "Stopped here. Your other machines running VibeCommit 0.8.0 or later may not know yet.",
    /** The account already had it turned off (another machine, or the dashboard); this machine now agrees. */
    alreadyOffAccount: "Already off on your account; now off on this machine too.",
    /** 4.15 (T15): a name the account already turned off. The name is the owner/repo as given (normalised). */
    nameAlreadyOffAccount: (name) => `${name} is already off on your account.`,
    /** 4.15 (T15): a name this machine is not capturing. Nothing is written; exit 0. */
    nameNotOn: (name) => `${name} isn't being captured on this machine.`,
    note: "Sessions already recorded are unaffected.",
    /** A `connect` that ran at the same time turned it on again, and its word is the later one. */
    onAgain: (name) => `${name} is on again: another command turned it on while this one was running.`,
    offOnceMore: (command) => `To turn it off: ${command}`,
    /** D-OFFBACK (3G, 4.15): the way back, after every success. `command` is `vibecommit connect <owner/repo>`, through `channelCommand`. */
    wayBack: (command) => `To turn it back on: ${command}`,
    /** D-OFFBACK: a `local:` clone has no repository name to give, so the way back runs inside it. `command` is `vibecommit connect .`. */
    wayBackLocal: (command) => `To turn it back on, run inside it: ${command}`,
    // `TODOS[184]`. `off` used to ignore `argv` entirely and always run — a stray
    // argument, including `--help`'s own flag landing here by a bug, must never
    // silently revoke consent. Same shape as `AUTH.argvWhat`/`argvWhy`.
    unrecognizedArgWhat: "That is not something `vibecommit off` understands.",
    /** 4.15 / DX-10 (T15): the why line for a refused name, verbatim from the plan. Not on owner/, which has its own why. */
    unrecognizedArgWhy: "`off` takes at most one name: a repository, as owner/repo, or an owner, as owner/.",
    /**
     * Every `off` refusal says it turned nothing off: a refused argument never removes a grant (TODOS[184]). 0.17.4 (P7 FINAL): it was
     * "Nothing was changed.", which the verb-start revoke retry (cli.ts) can falsify: it runs first and can revoke a credential.
     */
    nothingChanged: "Nothing was turned off.",
    /** `off owner/`: what stays on because it was chosen by itself. `command` turns off the first of them. */
    stillOn: (names, command) => `Still on, because they were chosen by name: ${names}. To turn one off: ${command}`,
    ownerGrantsUnreadableWhy: "Nothing that is granted by name is captured while the file can't be read.",
    /** A fix line for `off` on a repository: `vibecommit off <target>`. Printed through `channelCommand` at the call (DX-14). */
    offCommand: (target) => `vibecommit off ${target}`,
    /** The placeholder the outside-a-repo why line names: a pattern, not a fix line. Printed through `channelCommand` (DX-14). */
    nameCommandPattern: "vibecommit off owner/repo",
    /** DRAFT copy (CLI UX PR-B, T15): the second line of the outside-a-repo refusal. `command` goes through `channelCommand` (DX-14). */
    outsideRepoWhy: (command) => `Or name the repository from any folder: \`${command}\`.`,
    /** DRAFT copy (CLI UX PR-B, T15): the unreadable-file block for a name. It is true with zero or more clones revoked. */
    namedGrantsUnreadableWhy: (revoked) => revoked
        ? "Capture is already stopped for this repository while the file can't be read, and the consent of the clones on this machine that name it was withdrawn."
        : "Capture is already stopped for this repository while the file can't be read.",
};
/**
 * `vibecommit why <file>:<line>[-<end>]` (T10, 0.18.0): the recorded conversations behind the commits that made a range of lines,
 * read from mcp's `explain_code`.
 *
 * The page's own words (each entry's `found_via` and pull-request label, the coverage lines `squash_hop`, `recording_since`,
 * `pull_requests`, `uncommitted`, the excluded-sessions reason and fix, the notes, and the record's notice) are written by the server and
 * rendered as sent, made terminal-safe. The design gave those words to the server (explain_code output, "found_via in plain words"), so
 * an agent and a terminal read the same sentence. What this object holds is the client's own frame around them.
 *
 * ⛔ No causal verb about the code: an entry says which conversation MADE a commit that changed these lines, never that it explains,
 * caused or is the reason for them.
 */
export const WHY = {
    /** The record's notice, from the page, prints first; this is the line that names what follows. */
    heading: (target) => `Recorded conversations behind the commits that changed ${target}:`,
    /** An entry's conversation when it has no title. */
    untitled: "Untitled conversation",
    turns: (window) => (window.includes("-") ? `turns ${window}` : `turn ${window}`),
    committedIn: (turn) => `committed in turn ${turn}`,
    committingTurnPending: "the committing turn isn't recorded yet",
    /** The same, right under a session's title: that is its first prompt, and reads like the reason for the commit. */
    onlyTheTitle: "The line above is only the session's title. The turn this commit was made in isn't recorded yet.",
    askedBefore: "The prompts below are from before that turn.",
    pullRequest: (number) => `PR #${number}`,
    turnLabel: (turn) => `turn ${turn}`,
    askPending: "not recorded yet",
    askErased: "erased",
    askUnavailable: "couldn't be read",
    laterChangedBy: (shas) => `Changed again later by ${shas}.`,
    citeLabel: "cite",
    coverageHeading: "Coverage:",
    noCapture: (shas) => `No conversation is recorded for ${shas}.`,
    noCaptureMore: (shas, more) => `No conversation is recorded for ${shas}, and ${more} more.`,
    unresolved: (sha, asked) => `Not resolved: ${sha} (asked as ${asked}).`,
    excluded: (count, reason) => `Left out ${count} of your own ${count === 1 ? "conversation" : "conversations"}: ${reason}.`,
    turnsPending: (n) => (n === 1 ? "1 turn isn't recorded yet." : `${n} turns aren't recorded yet.`),
    turnsErased: (n) => (n === 1 ? "1 turn was erased." : `${n} turns were erased.`),
    turnsUnavailable: (n) => (n === 1 ? "1 turn couldn't be read." : `${n} turns couldn't be read.`),
    unprocessed: (n) => (n === 1 ? "1 older commit was not looked at." : `${n} older commits were not looked at.`),
    commitsCapped: (asked, total) => `Only the newest ${asked} of ${total} commits were asked about.`,
    moreHistory: "There is more history than one answer holds. Narrow the range to see the rest.",
    /** Sessions the record links to these commits by evidence other than the commit itself (`contributions` on the page). Each row states its evidence; none says who wrote a line. */
    contributionsHeading: "Other sessions linked to these commits:",
    /** The stored role as the web words it: what the evidence shows, never who built the commit. A role this build does not know is printed as the server wrote it. */
    contributionTier: (role, tier, hops) => {
        const label = { built: "wrote lines", planned: "wrote a file", orchestrated: "handed off", read: "read", reviewed: "reviewed", review_feedback: "review findings" }[role] ?? role;
        return tier === "traced" ? `${label} · traced${hops > 0 ? `, ${hops} ${hops === 1 ? "hop" : "hops"}` : ""}` : `${label} · direct`;
    },
    /** Shown when the evidence is about another commit than the one listed (a rewrite or a merged pull request was followed). */
    contributionFoundAt: (sha) => `Found through ${sha}:`,
    contributionsCut: "The search for linked sessions was cut short, so this list may be missing some.",
    contributionsMore: (n) => `${n} more linked ${n === 1 ? "session" : "sessions"} not shown.`,
    /** The page's read marker, printed last. */
    readMarker: (id) => `read ${id}`,
    /** Exit 4: the commits were asked about and no conversation is recorded for any of them. */
    noHistory: "No recorded conversation made the commits behind these lines.",
    /** Exit 4: every line named is an uncommitted edit, so there is no commit to ask about. Nothing was looked up. */
    uncommittedWhat: "Those lines are not committed yet, so no conversation is recorded against them.",
    uncommittedFix: "Commit them, then run this again.",
    /** Exit 4: the path itself can't be sent. ⛔ It repeats neither the path nor the secret. */
    secretPath: "This file's path holds something that looks like a secret, such as a token, so nothing was sent and nothing was looked up. To find the sessions behind it, take a commit from `git log` on the file and have your agent call `find_conversations` with it.",
    usageWhat: "This command needs a file and a line number.",
    usageWhy: "`why` answers for one line or a range of lines, as <file>:<line> or <file>:<start>-<end>, so it cannot run without one. Nothing was looked up.",
    usageFix: "Name the file and the line:",
    shallowWhat: "This is a shallow clone, so the history of these lines cannot be trusted here.",
    shallowWhy: "A shallow clone stops at its graft boundary and attributes every older line to the oldest commit it holds. That answer looks ordinary and is wrong, so it is refused rather than shown.",
    shallowFix: "Fetch the full history, then run this again:",
    shallowFixCommand: "git fetch --unshallow",
    historyWhat: "git could not read the history of those lines.",
    historyWhy: "The path may not be tracked in this repository, or the file may have fewer lines than the range names.",
    historyFix: "Check the path and the lines, then run this again:",
    unreachableWhat: "VibeCommit could not reach the record service.",
    unreachableWhy: "The request did not complete, so no answer was read. The service may be down, or this machine may have no route to it.",
    serverErrorWhat: "The record service could not answer that.",
    serverErrorWhy: "The request reached the service and it returned a failure instead of a record. No record was read.",
    malformedWhat: "The record service returned an answer this version cannot read.",
    malformedWhy: "The response was not in the form this version expects, so none of it was rendered rather than part of it being guessed at.",
    readFix: "Try again, and report it if it continues:",
    rateLimitedWhat: "The record service asked to wait before the next lookup.",
    rateLimitedWhy: (seconds) => `Too many lookups in the last minute. It asked for ${seconds} seconds.`,
    rateLimitedWhyUnknown: "Too many lookups in the last minute.",
    rateLimitedFix: "Wait, then run this again:",
    skewWhat: "The record service sent an answer this version is too old to show.",
    skewWhy: "The service described these lines in a way this build does not recognise. The record itself is fine — this copy of the client cannot render it, so it showed nothing rather than guessing at part of it.",
    skewFix: "Reinstall the VibeCommit plugin to pick up the current client, then run this again:",
    skewFixNpm: "Update VibeCommit to pick up the current client, then run this again:",
    signedOutWhat: "This machine is not signed in to VibeCommit.",
    signedOutWhy: "Reading a record needs a signed-in user, and no usable sign-in was found on this machine.",
    signedOutFix: "Sign in, then run the command again:",
};
/**
 * APPROVED by P6 (EST 2026-11-14). When SEVERAL organizations answer one `report` or `why` (spec A62 (b)), each organization's answer is printed under
 * its own name, in the order the server sent them (Personal first, then by name). One organization answering prints no heading. `src/oauth/org_answers.ts`
 * (`orgHeadings`) builds the name that is passed here: it removes control characters and, when two headings of one answer read the same, adds the first 8
 * characters of the organization id in parentheses (APPROVED variant).
 */
/**
 * `vibecommit read` (PR-a, the file lane; plan section 2.6, D8, D17). DRAFT copy throughout: the plan names what the file and the summary hold, not
 * their words. The file's own lines are copy too: an agent reads them.
 */
export const READ = {
    /** Line 1 of the file and of the summary: the read marker, never wrapped or cut (a split marker fails its MAC and the text is stored unstubbed). */
    markerLine: (marker) => `read marker ${marker}`,
    title: "# A recorded conversation",
    /** The label is recorded text: written as a JSON string, never as a heading. */
    labelLine: (label) => `Label: ${label}`,
    factsLine: (repo, agent, capturedBy) => `Repository: ${repo} · agent: ${agent} · captured by: ${capturedBy}`,
    versionLine: (captureId, capturedAt) => `Version: capture ${captureId}, captured ${capturedAt}. Turn numbers are this version's.`,
    laterVersionLine: (captureId, capturedAt) => `Later pages read capture ${captureId}, captured ${capturedAt}: turns were added while this was read.`,
    viewLine: (view, served, total, closed) => `View: ${view} · turns in this file: ${served} of ${total} · ${closed ? "the session is closed" : "the session is still open"}`,
    renderedLine: (at, lineCount) => `Written ${at} · ${lineCount} lines`,
    indexLabel: "## Index",
    indexLine: (from, to, where, at, prompt, status) => `- ${from === to ? `turn ${from}` : `turns ${from}-${to}`} · ${where} · ${at}${status === "served" ? "" : ` · ${status}`}${prompt === "" ? "" : ` · prompt: ${prompt}`}`,
    linesRange: (first, last) => `lines ${first}-${last}`,
    inPart: (name, first, last) => `${name} lines ${first}-${last}`,
    partName: (from, to) => `turns-${String(from).padStart(4, "0")}-${String(to).padStart(4, "0")}.md`,
    partHeading: (from, to) => `# Turns ${from}-${to}`,
    indexName: "index.md",
    turnHeading: (turn, at, marker) => `## Turn ${turn} · ${at} · ${marker}`,
    /** `files`: the written files, already joined (or `nothingWritten`). */
    turnFacts: (files, commit) => `Wrote: ${files} · commit: ${commit === "" ? "none" : commit}`,
    nothingWritten: "nothing",
    andMore: (n) => ` and ${n} more`,
    notServed: (status, reason) => `This turn is ${status}${reason === null ? "" : `, reason: ${reason}`}. It has no text here.`,
    promptLabel: "Prompt:",
    toolsLabel: "Tool calls:",
    answerLabel: "Answer:",
    toolLine: (name, target, outcome, error) => `- ${name}${target === "" ? "" : ` ${target}`}${outcome === "" ? "" : ` → ${outcome}`}${error === null ? "" : ` · error: ${error}`}`,
    foldLine: (text) => `Folded: ${text}`,
    elidedLine: (text, fix) => `Left out: ${text}${fix === "" ? "" : ` · to read it: ${fix}`}`,
    /** The folder's own `.gitignore`: everything in it, itself included, is never committed. */
    gitignore: "*\n",
    folder: ".vibecommit",
    subfolder: "conversations",
    // The summary.
    wroteLine: (path) => `Wrote ${path}`,
    sizeLine: (lines, tokens, parts) => `${lines} lines, about ${tokens} tokens${parts === 0 ? "" : `, in ${parts} files plus the index`}.`,
    moreIndex: (n) => `…and ${n} more index lines in the file.`,
    /** The exact command that prints the header and the index; a turn is then read by the line range the index gives. */
    nextLine: (command) => `Next, read the index, then one turn by its line range: ${command}`,
    /** The command that prints the file's first `lines` lines (the header and the index); `path` is already one shell word. */
    headCommand: (lines, path) => `head -n ${lines} ${path}`,
    waiting: (seconds) => `Waiting ${seconds} s for the read limit, then asking again.`,
    resuming: (pages) => `Continuing a read that stopped early: ${pages} pages of turns already read.`,
    savedStale: "The conversation changed below where the read stopped, so it starts over.",
    savedOnStop: "Stopped. The pages read so far are kept: run the same command to continue.",
    noTurnYet: "This session has no finished turn yet. You can read it after its next prompt, or when it ends.",
    // Failures.
    usageWhat: "`read` needs a conversation.",
    usageWhy: "Give the conversation value a find_conversations result names.",
    usageFix: "For example:",
    usageCommand: "vibecommit read <conversation>",
    invalidWhat: "An argument is not in a shape `read` accepts.",
    invalidWhy: "The read service did not accept the arguments.",
    oneValueWhy: "`read` takes one conversation value, the one a find_conversations result names, and nothing else.",
    badTurnsWhy: "--turns takes a turn number or a range, like 12 or 12-15.",
    badViewWhy: "--view takes compact or prompts.",
    notFoundWhat: "No conversation you can read has that value.",
    notFoundWhy: "It may be mistyped, erased, or in an organization you are not a member of.",
    notFoundFix: "Find it again, then use the conversation value the result names:",
    findCommand: "find_conversations (an MCP tool your agent can call)",
    rateLimitedWhat: "The read service is limiting reads, so this command saved its place and stopped.",
    rateLimitedWhy: (seconds) => `It asked for a ${seconds} s wait, past what one run waits (90 s in all). The pages read so far are kept.`,
    resumeFix: (seconds) => `In about ${seconds} s, run the same command; it continues where it stopped:`,
    inRowWhy: (times) => `It asked for a wait ${times} times in a row. The pages read so far are kept.`,
    noNumberWhy: "It asked for a wait without saying how long. The pages read so far are kept.",
    resumeLaterFix: "In a minute or so, run the same command; it continues where it stopped:",
    timeLimitWhat: "This command reached its time limit, so it saved its place and stopped.",
    timeLimitWhy: "One run stops after 100 s, inside an agent's 120 s command timeout. The pages read so far are kept.",
    resumeNowFix: "Run the same command; it continues where it stopped:",
    rerunFix: "Run this again later:",
    rerunCommand: (conversation) => `vibecommit read ${conversation}`,
    changedWhat: "The conversation changed while it was being read, twice.",
    changedWhy: "Its turns were renumbered while the pages were read, so the file would have mixed two versions. Nothing was written.",
    noWorkspaceWhat: "`read` was run in your home folder, outside a repository.",
    noWorkspaceWhy: "It writes into the folder it is run in, and the home folder's .vibecommit is capture's own.",
    noWorkspaceFix: "Run it from your project's folder:",
    folderLinkWhat: "The conversation folder is a link, or not a folder.",
    folderLinkWhy: (path) => `${path} is a link or a file. read writes only into a real folder in this workspace.`,
    folderLinkFix: "Remove it, then run this again:",
    notIgnoredWhat: "git would not ignore the conversation file.",
    notIgnoredWhy: (path) => `${path} would not be ignored by git, so it could be committed. Nothing was written.`,
    notIgnoredFix: "Make git ignore .vibecommit/ (or stop tracking the file), then run this again:",
    writeFailedWhat: "The conversation file could not be written.",
    writeFailedWhy: (dir) => `Writing in ${dir} failed. Any earlier file there is unchanged.`,
};
export const ORG_ANSWER = {
    heading: (name) => `${name}:`,
};
/**
 * `vibecommit report` (CR-108).
 *
 * NOTE: this surface ships NO durability copy until the E2 metric is defined
 * (D61 §PS6, and the claims-register `Durable / survives / durability` row).
 *
 * ⚠ THE TWO EMPTY-WINDOW STATES MOVED. They were `emptyNoCommits` and
 * `emptyNoCapture` here, and they were the absence clause and NOTHING ELSE — no
 * cause, no remedy. `CR-112` re-homed both into `ABSENCE` below, where they
 * carry the full grammar and sit beside the three `why` states they have to
 * agree with. Do not reintroduce a short form here: two half-states in one
 * module and five whole ones in another is the drift `CR-112` exists to stop.
 */
export const REPORT = {
    coverageLabel: "Commits with a recorded session",
    gradeMixLabel: "Evidence",
    // --- D67's THREE-PART UNIT. They render TOGETHER OR NOT AT ALL. ---------
    /**
     * ⚠ **THE DEFINITION IS PART OF THE NUMBER, NOT A PREFACE.** D67 cleared
     * §PS6's durability block on stated terms, and the first is that the
     * definition, the percentage and the grade mix render together — *"without
     * them, `observed` correlation-in-time is laundered into a KPI."* A build
     * that ships the number alone does not lift the block.
     *
     * ⚠ **THE REF IS IN THE SENTENCE, ALWAYS** — *"a bare percentage is
     * meaningless because the number is ref-relative."* `commit_coverage` makes
     * `ref` a REQUIRED payload field for exactly this reason.
     */
    definition: (ref) => 
    // The metric is reachable / held, over the commits we hold a recorded session for (`rate` below). CEO-15's whole-repository
    // statement is added to the ORIGINAL wording, not substituted for it: "of the commits in the whole repository" is a different metric.
    `Coverage is the share of the commits we hold a recorded session for, across the whole repository, that are still reachable from ${ref}.`,
    rate: (reachable, held, ref, percent) => `${reachable} of ${held} commits with a recorded session are still reachable from ${ref} (${percent}%).`,
    /** §10.3 draws `Of those:` and then the per-grade split. */
    gradeMixIntro: "Of those:",
    /**
     * ⚠ **THE GRADE WORDS THEMSELVES MAY NOT REACH THE SCREEN**, so the mix is
     * rendered through these labels — DESIGN.md §13.3 (grade words in `--json`
     * only), D65 §DR4 (no grade word on screen), and `test/why.test.ts` already
     * enforces it for the other read verb.
     *
     * ⚠ §10.3's DRAWING VIOLATES THAT RULE and this deliberately departs from it:
     * it draws *"41 observed during a session"*, which prints the bare grade
     * word. D113 §1 makes it worse than a style slip — `observed` is BLOCKED
     * because it names **a mechanism that exists in no repo**, and its listed
     * phrasings include *seen during the session* and *watched*, which are the
     * two shortenings anyone would reach for next. The `observed` label below
     * mirrors `grades.ts`'s own approved sentence, *"This commit appeared while
     * the session was running"*, which says the same fact and claims no witness.
     * The §10.3 fix is owed in `code/` and is not this package's to write.
     */
    // ⚠ FLAT KEYS, NOT A NESTED OBJECT, AND THAT IS A GATE CONSTRAINT RATHER
    // THAN TASTE. `src/copy/claims.ts`'s walker calls `toLowerCase()` on every
    // value it reaches, so a nested object under an exported copy block throws
    // `text.toLowerCase is not a function` and takes the whole claims suite with
    // it. Found by running it, not by reading the walker. Flat keys stay inside
    // the gate; `claims.ts` is fenced this wave (`CR-132d`, W11) and the copy is
    // what moves, not the checker.
    gradeDerivedLabel: "recorded in the transcript",
    gradeObservedLabel: "appeared while the session ran",
    gradeDeclaredLabel: "reported by the agent",
    /** `<n> <label>`, joined by the renderer. Singular and plural read alike. */
    gradeCount: (count, label) => `${count} ${label}`,
    /**
     * ⚠ **THE SEPARATE LABELLED LINE, IN OUR WORDS** — D67: *"only exact
     * `commit_sha_successors` rows count toward the numerator; patch-id matches
     * render as a SEPARATE LABELLED 'probable' LINE and are never folded into the
     * rate."*
     *
     * ⚠ **AND IT IS NOT THE SERVER'S SENTENCE.** `vibecommit-mcp`
     * `src/read/coverage.ts` emits `probable_line.label` — a user-facing string
     * minted in another repository, on this payload. D112 §3 ruled on exactly
     * that shape: **the wire carries the fact, the client owns the words.** That
     * ruling was measured in `src/read/blame.ts` and the class is NOT closed one
     * file over, so this renders here and the wire's label is never printed.
     */
    probable: (count) => `${count} more matched by patch id, reported separately and not counted above.`,
    probableOne: "1 more matched by patch id, reported separately and not counted above.",
    /**
     * APPROVED by P6 (EST 2026-11-14), verbatim. `exact_successors` arrived as `null`: the answer is the caller's OWN-ONLY view of a repository they cannot read at
     * repository level, so the server refuses the rewritten-commit facts rather than measuring a zero (vibecommit-mcp `src/read/coverage.ts`, `counts`).
     * The rate then counts those commits in the denominator and not in the numerator, and says so.
     */
    exactUnknown: "Rebased or amended commits can't be matched to their new versions from your account, so this rate counts them as not reachable.",
    // --- The refusals. A refusal is not an absence and not a sixth state. ---
    /**
     * ⚠ **A SEPARATE PHRASING FROM `WHY.shallowWhat`, AND THE REASON IS THAT IT
     * IS A DIFFERENT FACT.** `why`'s says *"`git blame` cannot be trusted here"*,
     * which is true of blame and says nothing about reachability. On a shallow
     * clone the commits that would answer *"is this sha still reachable"* may
     * simply not be present, so the rate would be wrong rather than missing. The
     * REMEDY is genuinely the same fact, so `shallowFix` and `shallowFixCommand`
     * are SHARED rather than re-worded — that is the duplication to avoid.
     */
    shallowWhat: "This is a shallow clone, so coverage cannot be computed here.",
    shallowWhy: "Coverage asks which recorded commits are still reachable, and a shallow clone does not hold the history that answers it. The number would be wrong rather than missing.",
    /**
     * ⚠ FAILS CLOSED. If git cannot answer reachability for a commit we hold, the
     * rate would be computed over a set we do not actually know — so it refuses.
     * Counting an unanswerable probe as unreachable would DEFLATE the number
     * silently, which is D98's class: no obviously-broken shape.
     */
    unknownReachabilityWhat: "Coverage could not be computed for every recorded commit.",
    unknownReachabilityWhy: "Git could not say whether some recorded commits are still reachable from this ref. A share computed over the rest would be a smaller number presented as a complete one.",
    /**
     * 0.17.5 item 1 (P7 FINAL 2026-11-23; Alexander's veto list): this block is now the git-failure arm only (git answered neither yes nor
     * no for a sha that is in the clone, against a ref that names one commit). It printed "Fetch the full history" over `git fetch
     * --unshallow`, which fails on a complete clone, and every clone that reaches this is one. The fix is the command as typed.
     */
    unknownReachabilityFix: "Run it again:",
    /** 0.17.5 item 1 (P7 FINAL): a recorded commit is not in this clone (`isReachable` "absent"). The list is repository-wide, from the service. */
    notInCloneWhy: "Some recorded commits are not in this clone, so git cannot say whether they are still reachable from this ref. A share computed over the rest would be a smaller number presented as a complete one.",
    /** rv175-8 (P7 FINAL): names the printed command; fetch-by-sha is unverified on GitHub, so it does not claim nothing can bring it in. */
    notInCloneUnfetchableWhy: "`git fetch` cannot bring in a commit that was never pushed, was rewritten and has since been removed, or was left only on a branch deleted before this clone fetched it.",
    notInCloneFix: "Fetch from the remote, then run this again:",
    fetchCommand: "git fetch",
    refWhat: "This command needs a ref it can name.",
    refWhy: 
    // 0.17.4 (P7 FINAL): scoped to the lookup; the verb-start revoke retry may have sent a revoke.
    "Coverage is relative to a ref, so the answer is meaningless without one, and HEAD is detached here. No coverage was looked up.",
    /**
     * 0.17.4 [6b] (P7 FINAL, P6 ruled in): `git log` failed on the ref (an unknown `--ref`, an unborn branch). `refWhy`'s "HEAD is detached
     * here" was false there whenever HEAD was not detached. The what and the fix stay `refWhat` / `refFix`.
     */
    refUnreadableWhy: "Git could not read the ref's history, so no coverage was looked up.",
    /**
     * 0.17.5 item 1 (P7 FINAL): `git log` read the ref, but it names no single commit (a range such as `HEAD~1..HEAD`). Every probe then
     * answered unknown, and the block said to fetch. Refused before any read, under `refWhat` and `refFix`.
     */
    refNotOneCommitWhy: "Coverage is relative to one commit, and git could not resolve this ref to one, so no coverage was looked up.",
    refFix: "Name the ref:",
    /**
     * The window, as the two empty states name it.
     *
     * ⚠ **THE WINDOW BOUNDS THE LOCAL HALF ONLY.** `commit_coverage` accepts no
     * `since`, so the server's totals are repository-wide and the RATE claims no
     * window — see `report.ts`. This string appears only on the two empty states,
     * which are answered from the clone.
     */
    window: (since) => `the window since ${since}`,
    /** T16 (plan 4.16): the first line of the coverage screen. The default names its length; an explicit `--since` does not. */
    windowLineDefault: (since) => `Commits since ${since} (the last 7 days):`,
    windowLineExplicit: (since) => `Commits since ${since}:`,
    sinceWhat: "That start date could not be read.",
    sinceWhy: "The window must be a calendar date, written as YYYY-MM-DD. A date git cannot read would silently widen the window.",
    sinceFix: "Write the date as YYYY-MM-DD:",
};
export const ABSENCE = {
    /**
     * 1 — COLD START. Owner: `CR-086` (W9), and `CR-086` CORRECTED ITS SCOPE.
     *
     * ## ⚠ It said MACHINE; the state it names is a REPOSITORY
     *
     * The shipped text was *"No sessions have been recorded on this MACHINE
     * yet"*, and neither half of that survived measurement. `why`'s answer is
     * repository-scoped — the payload that selects this state answers for one
     * repo — and a developer with capture running in three repos and none here
     * would have been told capture had never run at all. Nothing in the client
     * holds a machine-wide "never captured" fact either: `state.ts` keys sends by
     * project.
     *
     * ## Why it does not render §10.6-A's two extra facts, and that is deliberate
     *
     * §10.6-A and §R3 draw *"That commit predates capture on this repo (first
     * capture 2026-08-08). … 14 commits captured since."* **Both numbers are
     * facts this client does not hold.** `state.ts` records `lastSendForRepo` —
     * the LAST send, never a FIRST-capture date — and the commit count is
     * `commit_coverage`'s, a server figure behind `CR-085`. D81's order applies:
     * make the claim honest before building the mechanism.
     *
     * So the state says the thing that IMPLIES §10.6-A's headline without
     * asserting either number: **if no session was ever recorded for this
     * repository, then every commit in it predates capture** — including this
     * one. That is §10.6-A's meaning, carried by a fact the payload can state.
     * The date and the count are registered as owed (see the PR) rather than
     * approximated, because a first-capture date guessed from a last-send record
     * is D98's plausible-wrong-answer class exactly.
     *
     * ⚠ NO SIXTH STATE WAS ADDED, and none may be: `test/copy-absence.test.ts`
     * asserts the EXACT set of five.
     */
    coldStart: {
        what: "No session has been recorded for this repository yet.",
        why: "Capture has not sent anything for this repository, so no commit in it has a conversation record — including this one.",
        fix: "Connect this repository, then work as usual:",
        exit: EXIT.empty,
    },
    /**
     * 2 — NO-EDGE EMPTY. Capture is working; the commit `git blame` returned has
     * no edge. Owner: `CR-086` (W9).
     *
     * ⚠ The `why` states a DEFINITION, not a diagnosis. "This commit was made
     * without an agent" is the permanently BLOCKED claim (see `exit.ts`), and a
     * sentence guessing at the cause of one absent record is one edit away from
     * it. What is safe is what makes a record exist at all.
     */
    noEdge: {
        what: "No recorded session is linked to this commit.",
        why: "A commit is linked to a session only when capture was running for the session that produced it. This is a missing record, not a finding about the commit.",
        fix: "Nothing to fix. A record cannot be added to a commit after the fact.",
        exit: EXIT.empty,
    },
    /**
     * 3 — `report` EMPTY WINDOW A: NO COMMITS. Owner: `CR-108` (W10).
     *
     * Names the WINDOW and the REF, because the answer is relative to both: there
     * may be commits on another branch, or outside these dates, and a sentence
     * that named neither would read as a claim about the repository.
     *
     * Written unqualified — see the clone contract above.
     */
    reportNoCommits: {
        what: (ref, window) => `No commits on ${ref} in ${window}.`,
        why: (ref) => `The window and the ref bound this answer. Commits on a branch other than ${ref}, or outside these dates, were not counted.`,
        fix: "Widen the window, or name a different ref, and run this again.",
        exit: EXIT.empty,
    },
    /**
     * 4 — `report` EMPTY WINDOW B: COMMITS, NO SESSIONS. Owner: `CR-108` (W10).
     *
     * ⚠ 3 and 4 are DIFFERENT FACTS and collapsing them reads as a coverage claim
     * we cannot make. The counted commits are the whole difference: this window
     * has them and has no session for them, which is not the same as having
     * nothing in it.
     */
    reportNoSessions: {
        what: (count, window) => `No recorded sessions for the ${count} commits in ${window}.`,
        why: "A commit has a recorded session only when capture was running for the session that produced it. The window bounds this answer.",
        fix: "Work with capture on, then run this again over a window that includes those commits.",
        exit: EXIT.empty,
    },
    /**
     * 5 — SQUASH-RESOLVED. `git blame` returns the squashed SHA on `main` while
     * every edge we hold binds a pre-squash original. Owner: `CR-109`.
     *
     * ⚠ D65 §DR5: if the blamed SHA is not a SHA we hold an edge for, the header
     * MAY NOT claim the transcript recorded it. **Both SHAs render** — a
     * single-SHA sentence here is exactly the overclaim this state exists to
     * prevent. This is GitHub's DEFAULT merge button, so it is the common path.
     */
    squashResolved: {
        what: (blamed, recorded) => `This line is attributed to ${blamed}; the session we hold was recorded against ${recorded}.`,
        why: (blamed) => `The original commit was squashed when it merged, so ${blamed} is not a commit that capture recorded. The session below is the record of the original, and it is not a record of ${blamed}.`,
        fix: "Nothing to fix. Read the session as the record of the original commit.",
        exit: EXIT.empty,
    },
    /**
     * 6 — EDGE UNREADABLE. ⛔ THE SET IS NOW SIX, AND THIS IS THE FIRST ADDITION.
     * Owner: `U1`. ⛔ **FOUNDER-RATIFIED, 2026-08-31 — `D203`.** Not an
     * implementer's judgement call: three independent tripwires forbade a sixth
     * state, they all fired, and the decision to clear them was put to the
     * founder and ruled rather than argued past. `D203` carries the reasoning and
     * the cost that was spent (reversibility — a field promotes to a state later,
     * a shipped state does not un-ship).
     *
     * ⚠ The tripwires are CLOSURE TRIPWIRES, not a cap, and they did exactly what
     * they exist for: this state could not enter the set without a reviewer being
     * made to read the argument for it.
     *
     * ## ⚠ THIS IS THE ONE ABSENCE STATE THAT IS NOT AN ABSENCE OF RECORD
     *
     * The other five say some version of "we hold nothing here". This one says
     * the OPPOSITE: **we hold a link for this commit and could not render the
     * conversation behind it.** Reading it as "no session" inverts it.
     *
     * It exists because mcp used to return `no_edge` for this case, which
     * reported "this repository is captured and this commit has no linked
     * session" about a commit we demonstrably hold a link for — a false negative
     * on the only question `why` asks. `blame.ts` now emits `edge_unreadable`
     * and this is its rendering.
     *
     * ⚠ IT IS THE DIRECT-EDGE TWIN OF `squashResolved`, which already carries
     * exactly this shape one hop later (a mapping we resolved whose evidence will
     * not render). Same fact, different route to it. That symmetry is the reason
     * this is a sixth state rather than a caveat note: `attributionNote`'s shape
     * is a caveat on a screen WITH content, and this screen has none.
     *
     * ## ⚠ THE `fix` MAY NOT PROMISE A REPAIR
     *
     * CR-112 requires the remedy to say what would CHANGE the state, and here the
     * honest answer is often "nothing the reader can do": if the turn content was
     * erased, or was never uploaded, the evidence is gone and the link stays.
     * Saying "re-run capture" would be a plausible-wrong-answer (D98) — it
     * repairs neither case. So the line states the two conditions and stops.
     *
     * ⚠ NOT "corrupt", "lost", or "missing data" — all three are diagnoses of a
     * cause this client did not measure. What we know is that the server held a
     * link and returned no readable turns; the reason is the server's and is not
     * on the wire.
     */
    edgeUnreadable: {
        what: "A recorded session is linked to this commit, but its conversation could not be read.",
        why: "The link between this commit and a session is on record. The turns behind that link came back without readable content, so there is a record here and no conversation to show for it. This is a gap in what can be displayed, not a missing link.",
        fix: "Nothing to fix from here. Turn content can be unreadable because it was erased on request or was never uploaded, and neither is repaired by re-running capture.",
        exit: EXIT.empty,
    },
};
// ⚠ NO `ALL_ABSENCE_STATES` EXPORT HERE, DELIBERATELY. The expected set lives in
// `test/copy-absence.test.ts`, because a list exported from this file and then
// compared against this file's own keys asserts nothing — it is the tautology
// the brief for this task names. `test/copy-grades.test.ts` keeps its expected
// table in the test for the same reason.
/** Failure-class copy (CR-018). Three classes: later / never / fatal. */
/**
 * `vibecommit finalize` (`TODOS[146]`, VD decision 5).
 *
 * ⛔ The turn extractor seals a turn when a following prompt opens the next one or the session is declared over. The upload worker declares it
 * for a session whose end hook fired; a session killed outright, or one it could not seal, is closed by this verb: the CALLER saying the session is
 * over. The copy states what happened and what did not, and claims nothing about commits it cannot
 * know were bound: `closed` says the last turn is recorded, not that any commit matched it.
 */
export const FINALIZE = {
    // 0.17.4 (P6 ruling; P7 FINAL 2026-11-23, Alexander's veto list): this repo's consent cannot be read because grants.json can't be. The
    // label is BACKFILL.grantsUnreadableFixLabel (shared text). "Nothing was closed." and not "Nothing was sent.": the verb-start retry may
    // already have sent a revoke (cli.ts), and closing is finalize's own outcome.
    grantsUnreadableWhat: "Finalize can't run: ~/.vibecommit/grants.json can't be read.",
    grantsUnreadableWhy: "Capture is stopped on this machine for every repository that has a remote until the file is readable. Nothing was closed.",
    // 0.17.4 r1 rv174-2 (P7 FINAL cli-ux-0174-rv174-words.md; P6's code CREDENTIAL_FOLDER_UNREADABLE; Alexander's veto list): the folder
    // step when VIBECOMMIT_TOKEN is the credential in use. The 0.17.3 folder blocks say the credential was not read, which is false there:
    // the env credential was read. The real fault is the consent, which lives in ~/.vibecommit. The fixes reuse the 0.17.3 texts.
    stateFolderWhat: "Finalize can't run: ~/.vibecommit can't be read.",
    stateFolderClosedWhy: "Permission to open the folder was refused, so this repository's consent could not be read. Nothing was closed. If another user on this computer owns the folder, that user or an administrator must change it.",
    stateFolderUncheckedWhy: "The folder could not be checked, so this repository's consent could not be read. Nothing was closed.",
    stateFolderNotAFolderWhy: "Something other than a folder is at that path, so this repository's consent could not be read. Nothing was closed.",
    // PR 7 (Q7): where the remedy is a command it sits in the §13.6 fix block, not inside the `what` line. The `what` lines
    // below lost exactly the clause that moved; the fix commands are the ones the old sentence named.
    needTarget: "Say which session to close.",
    needTargetFix: "Name one, or take the latest:",
    badSessionId: "That is not a session id (letters, digits, dot, dash and underscore only).",
    noRecentSession: "No session in this repository has delivered anything in the last 24 hours.",
    noRecentSessionFix: "Name a session:",
    staysLocal: (id) => `Session ${id} wasn't uploaded or closed, because it has a part from local mode and nobody has typed a new prompt in it since the switch to the cloud.`,
    /** The same when what local mode recorded was deleted. Then a new prompt changes nothing. */
    staysDeleted: (id, waits) => `Session ${id} wasn't uploaded or closed, because it was deleted from local mode${waits ? " or is about to be" : ""}.`,
    staysDeletedCopy: (id, waits) => `Session ${id} wasn't uploaded or closed, because it's a copy of a session that was deleted from local mode${waits ? " or is about to be" : ""}.`,
    /** The list of the deleted ones can't be read, so nobody knows whether it is one of them. */
    staysUnknown: (id) => `Session ${id} wasn't uploaded or closed, because ~/.vibecommit/deleted-local-sessions can't be read. That file says which sessions were deleted from local mode.`,
    severalRecent: "More than one session in this repository is recent.",
    severalRecentFix: "Name one:",
    /** ⛔ No command and no ID: an agent would run it, and a session that is named is uploaded whole. */
    severalStayLocal: (count) => count === 1
        ? "1 session isn't named here, because part of it may be from local mode and nobody has typed a new prompt in it since."
        : `${count} sessions aren't named here, because parts of them may be from local mode and nobody has typed a new prompt in them since.`,
    severalDeleted: (count, waits) => `${count === 1 ? "1 session isn't" : `${count} sessions aren't`} named here, because ${count === 1 ? "it was" : "they were"} deleted from local mode${waits ? (count === 1 ? " or is about to be" : " or are about to be") : ""}.`,
    severalDeletedCopies: (count, waits) => `${count === 1 ? "1 session isn't" : `${count} sessions aren't`} named here, because ${count === 1 ? "it's a copy of one that was" : "they're copies of ones that were"} deleted from local mode${waits ? (count === 1 ? " or is about to be" : " or are about to be") : ""}.`,
    severalUnknown: (count) => `${count === 1 ? "1 session isn't" : `${count} sessions aren't`} named here, because ~/.vibecommit/deleted-local-sessions can't be read. That file says which sessions were deleted from local mode.`,
    // DRAFT copy (CLI UX PR-B): the several-sessions block when stdout is not a terminal (round prb1 #1, ENG-31). Not in the plan's screens.
    outputNotTerminalWhat: "This output isn't a terminal, so the sessions can't be listed to choose from.",
    outputNotTerminalWhy: "The list would be written where nobody can read it.",
    /** `finalize --session <id>` for a session that is known, e.g. the one whose delivery just failed. */
    commandSession: (id) => `vibecommit finalize --session ${id}`,
    /** The same with the placeholder, for a fix line written before a session is known. */
    commandSessionAny: "vibecommit finalize --session <id>",
    /** The plain command (no option), which `status`'s held-idle line names: the candidates are listed when there are several. */
    commandSessionBase: "vibecommit finalize",
    commandSessionForce: (id) => `vibecommit finalize --session ${id} --force`,
    recentRow: (id, minutesAgo) => `${id}  (${minutesAgo} min ago)`,
    /** Plain `finalize` with several sessions on a terminal (screen 4.18). The row is the first 8 characters of the id and a relative age. */
    pickHeading: "These sessions in this repository can be closed:",
    // DRAFT copy (CLI UX PR-B, round prb1 #13): an activity age, not an end. The candidates include live and recent sessions, so the row
    // says when the session was last active. `ago` is relativeAge's phrase, which already ends in "ago".
    pickRow: (n, shortId, ago) => `${n}  ${shortId}   last active ${ago}`,
    /** Behind the row: what picking it would upload. */
    pickLocal: "may have a part from local mode",
    pickDeleted: (waits) => `deleted from local mode${waits ? " or about to be" : ""}`,
    pickUnknown: "may have been deleted from local mode",
    pickDeletedCopy: (waits) => `copy of a session deleted from local mode${waits ? " or about to be" : ""}`,
    pickWarning: "Closing one sends what is left and records the commits made in its last turn. Only close a session that is over.",
    /** Only when a row has a note. */
    pickNote: "If you pick a session with a note behind it, the part from local mode can be uploaded too.",
    pickPrompt: "Close which? Type a number, or press Enter to close nothing.",
    promptMark: "> ",
    /** A number that is not on screen. `token` is what was typed. */
    noRow: (n) => `${n} (no row ${n})`,
    notUnderstood: (token) => `Not understood: ${token}. Nothing was closed.`,
    nothingClosed: "Nothing was closed.",
    cancelled: "Cancelled. Nothing was closed.",
    unknownSession: (id) => `This repository has no captured session ${id}.`,
    transcriptMissing: (id) => `Could not find the transcript for session ${id}.`,
    lastTurnUnplaced: (id) => `Session ${id} was not closed. Its agent doesn't record where a turn ran, and this may not be the only repository it worked in.`,
    /** The session waits for another account this machine was signed in to. `account` is `""` when nobody can name it. */
    otherAccount: (id, account) => account === "" ? `Session ${id} was recorded under another account.` : `Session ${id} was recorded under @${account}.`,
    otherAccountWhy: (now) => `This machine is signed in as ${now === null ? "somebody else" : `@${now}`} now, so it was not sent. Nothing was closed.`,
    otherAccountFix: "To upload waiting sessions to the account signed in now, run:",
    ambiguousSession: (id, count) => `${count} Codex transcripts have the session id ${id}.`,
    // 0.17.8 (P11): never "nothing was sent": the session's recorded firings may already have been replayed before the lookup.
    ambiguousSessionWhy: "finalize closes one transcript and does not choose between them. Nothing was closed.",
    stillWriting: "That session's transcript changed a moment ago.",
    stillWritingFix: "Wait for the session to finish, or if it is over, run:",
    erased: (id) => `${id} was erased on this computer, so nothing of it is recorded.`,
    closed: (id) => `Closed session ${id}: its last turn is recorded, so commits made in it can now be recorded.`,
    // 0.17.5 (P7 FINAL): "Nothing changed." was false after the verb-start retry. Keeps "Session <id> had nothing left open" (study harness).
    alreadyClosed: (id) => `Session ${id} had nothing left open, so there was nothing to close.`,
    notAcknowledged: "The server accepted the data but did not confirm that it closed the session; it may predate this command. The last turn may still be open.",
    /** Its ID stays on the list until then. */
    notAcknowledgedDeleted: (waits) => `This session was deleted from local mode${waits ? " or is about to be" : ""}. Until the server confirms that it's closed, new prompts in it aren't uploaded.`,
    notAcknowledgedDeletedFix: "Run the same command again later:",
    refused: "The server declined to close the session on this attempt.",
    retryFix: "Run it again:",
    notDelivered: "Could not deliver the session. Nothing was closed.",
    notInAccount: (names, count) => `${names} ${count === 1 ? "isn't" : "aren't"} on in your account, so this session waits on this computer.`,
    notInAccountFix: (count) => `If you want it uploaded, turn ${count === 1 ? "it" : "them"} on there too, then run this again:`,
    /** A sub-agent's file that can't be read or didn't go holds the session: a turn that is closed without it can't get it any more. The file is named under it. */
    subagentUnreadable: (id) => `Session ${id} was not closed: its sub-agent's work can't be read.`,
    subagentUnreadableFix: "Once it can be read, run this again. If it is gone by then, the session is closed without it:",
    subagentLeft: (id) => `Session ${id} was not closed: its sub-agent's work isn't all sent yet.`,
    subagentLeftFix: "The sub-agent may still be writing. When it is done, run this again:",
    /** How far a file was sent couldn't be written down. Waiting doesn't help there. */
    subagentNotSaved: (id) => `Session ${id} was not closed: how far its sub-agent's work was sent couldn't be saved.`,
    subagentNotSavedFix: (folder) => `Check that the disk isn't full and that ${folder} can be written. Then run this again:`,
    subagentNotSent: (id) => `Session ${id} was not closed: its sub-agent's work could not be sent.`,
    subagentNotSentFix: "That work stays on this machine. Run this again in a few minutes:",
    subagentWhy: "Closed now, the turn would stay without that work for good.",
    credentialStopped: "VibeCommit stopped sending for this credential.",
    credentialStoppedFix: "Replace it:",
    /**
     * PR 7 (Q2, VQ's wording): the ingest address in the environment (`VIBECOMMIT_INGEST_URL`) is one this client refuses to
     * send to, so retrying cannot help. Shared by `finalize` and `backfill` (and connect's backfill step), so the `why` says only that no
     * session was sent: it must not claim a session was or was not closed. The VALUE is never echoed (a URL can carry a secret). 0.17.4 (P7
     * FINAL): it said "Nothing was sent.", but the verb-start revoke retry posts to each row's own origin, which this refusal does not stop.
     */
    ingestUrlWhat: "The address VibeCommit sends sessions to can't be used.",
    ingestUrlWhy: "VIBECOMMIT_INGEST_URL must be an https address, or an http address on this machine, and it isn't. No session was sent.",
    ingestUrlFix: "Correct it, or remove it to use the default address:",
    ingestUrlCommand: "unset VIBECOMMIT_INGEST_URL",
    /**
     * `TODOS[177]` follow-up (VL, 2026-10-08, VG's silent-loss finding) — ONE stderr line for the whole run when
     * `finalize` sets any inferred-squash pairs aside (the main delivery, the drain loop, or both, summed). Printed
     * alongside the normal `closed(id)`/`alreadyClosed(id)` stdout line, never instead of it: finalize still closed
     * the session successfully, and this is a separate, narrower fact about the inferred-squash spool specifically.
     */
    inferredSetAside: (n) => `${n} inferred-squash ${n === 1 ? "pair" : "pairs"} ${n === 1 ? "was" : "were"} given up on: the server kept acknowledging less than was sent.`,
};
/**
 * The credential-rejected block — `11A`, style guide §13.6 what / why / fix, fix LAST.
 *
 * Shown by `connect` (exit 3) and `status`. The `why` is true on both of its branches, and says
 * so: a 401 holds the offset, so reconnecting uploads what was held. The server cannot say whether
 * the credential was revoked or expired (opaque 401), so the generic `why` names both; a local
 * `expires_at` in the past lets the client say "expired" outright (`whyExpired`).
 */
export const REJECTED = {
    what: "This machine's credential is no longer accepted.",
    // 0.17.5 A9 (P7 FINAL, rv175 round; supersedes the 11-23 words). Per transcript FILE (a session's main transcript and each sub-agent
    // stream are separate files), an UNPINNED held span is written off at a FAILED upload when it is more than 24 h old (from its first
    // failure or that file's last success, whichever is later) or the file holds more than 512 spans (the oldest go; policy.ts enforceCaps).
    // rv175-11: nothing is written off while a recorded 401 stop holds (post.ts deliverChunk returns "stopped" first); the 401 that BEGINS
    // the stop is itself a failed upload and can shed spans already past either arm.
    why: "It was revoked in Settings, or it expired. Held turns stay on this machine while it is rejected, and upload once it is reconnected. A failed upload after that drops turns held more than a day with no upload of their transcript file succeeding, and the oldest once that file holds several hundred failed uploads. `status` lists dropped turns as skipped.",
    whyExpired: (day) => `It expired on ${day}. Held turns stay on this machine while it is rejected, and upload once it is reconnected. A failed upload after that drops turns held more than a day with no upload of their transcript file succeeding, and the oldest once that file holds several hundred failed uploads. \`status\` lists dropped turns as skipped.`,
    fixLabel: "Reconnect this machine:",
    /**
     * capture 0.17.5 A2 (P7 FINAL; P6: L26 allows it): a 401 for VIBECOMMIT_TOKEN. `auth` and `connect` cannot replace a credential the variable
     * sets (connect never mints, asks, saves or revokes over it), so the fix is the variable. Over `COMMANDS.unsetToken`.
     */
    fixLabelEnv: "Replace it, or remove it:",
    /**
     * `R12`. The server did not answer the probe: not a verdict on the credential, so not an error.
     * TWO lines (`unconfirmedWhat`, `unconfirmedFix`) so the 80-column wrap can never split the backticked
     * command across lines; `unconfirmed` is their join, the sentence the plan wrote.
     */
    unconfirmedWhat: "Couldn't confirm this machine's credential with the server.",
    unconfirmedFix: (status) => `Run \`${status}\` later.`,
    unconfirmed: (status) => `Couldn't confirm this machine's credential with the server. Run \`${status}\` later.`,
};
/** `TODOS[184]`-style one-sentence facts the retire step prints; every one is true whatever the server did. */
export const RETIRE = {
    retired: "The credential this one replaces is retired.",
    /** `retired: false` is the server's one uniform answer — it will not say why, so neither do we. */
    notRetired: "The credential this one replaces was left as it was.",
    /** A 404: a server that predates the route. */
    unknown: "Whether the credential this one replaces was retired is unknown: this server cannot retire it.",
    failed: "The credential this one replaces could not be retired. It stays valid until it expires, and it is listed in Settings.",
    /** `VIBECOMMIT_TOKEN` shadows the file `auth` just wrote — D206 §4 — and nothing is retired. */
    envShadows: "VIBECOMMIT_TOKEN is set and takes precedence over the credential just saved. Nothing was retired.",
};
/**
 * The replace confirmation — the `5B` block, in the one case slice 1 shows it: a re-auth that
 * lands in a DIFFERENT workspace than the credential it replaces. One question, default NO.
 */
export const REPLACE = {
    accountLabel: "account",
    replacesLabel: "replaces",
    /** `R8`: the handle was null — shown as an explicit gap, never a blank. */
    accountUnavailable: "(GitHub handle unavailable)",
    /**
     * T41c (spec §4.7): the consent questions name NO organization. Credentials are minted into the person's Personal account (T41a) and
     * routing is by repository, so there is no destination to name here. The lead line says where sessions go: it is the web confirm
     * panel's sentence VERBATIM (web #161, e2ffcf2 `app/device/_lib/copy.ts:31`) plus the docs link (§4.7). Each question is ≤80 columns
     * with the `[y/N]`; the machine variant is first, the picker path (D7 · 3A, "the repos above") second. Both are true under today's
     * routing and M-a's.
     */
    routing: "Each repository's sessions go to your Personal account, or to an organization you've joined and share with, when it owns the repository on GitHub and GitHub gives you access. vibecommit.ai/docs/teams",
    question: "Upload this machine's transcripts to VibeCommit?",
    questionRepos: "Upload transcripts from the repos above to VibeCommit?",
    /** The `replaces` row on a cross-organization re-auth. It names NO organization (T41c, §4.7): credentials always land in Personal. */
    replacesValue: "the credential saved on this machine",
    // A No, and Ctrl+C (the prompt was aborted: the same outcome as N, said as what it was), with NO grant held. With a grant held,
    // `declinedSavedChoices` stays for both. 0.17.1 r1 R1 (P7) took them onto connect's path, where hooks may have been written in this run,
    // and 0.17.2 onto `auth`'s browser path (session.json). 0.17.4 (P7 FINAL): every path, `auth --device` included: the verb-start revoke
    // retry can rewrite or delete pending-revoke.json, so 0.17.0's "Nothing was saved." (`declined`, `cancelled`) is gone. The keys keep
    // their names, so the register's rows stay bound to their words.
    declinedConnect: "No credential was saved. The approval is discarded.",
    cancelledConnect: "Cancelled. No credential was saved.",
    /**
     * The new credential was created and then declined, so it was never saved. The client revokes it with
     * the retire route's self form (brief A3); this is what it says when that worked.
     */
    /**
     * A4 §3, fail closed: the device flow's confirmation has nothing to show (no probe, no ticket
     * workspace), and it never saves without asking. §13.6 what / why / fix, fix last.
     */
    // L12 (rv-capstep): names no workspace (credentials land in Personal, T41c). The gate that picks this screen stays keyed on `shown.orgName == null`
    // (finish_mint.ts), which still means "nothing to show the person"; only the words changed. WORKSPACE_UNCONFIRMED is a machine code and is unchanged.
    unconfirmableWhat: "The new credential could not be confirmed with the server.",
    // 0.17.1 D2 (P7 ruling, 2026-11-22): connect's path, where the grants and hooks were written before the sign-in. 0.17.4 (P7 FINAL): every
    // path, `auth --device` and the device fallback included: 0.17.0's "Nothing was saved, …" (`unconfirmableWhyRevoked`, `…Orphan`) was
    // false after the verb-start revoke retry, which can rewrite or delete pending-revoke.json.
    unconfirmableWhyRevokedConnect: "No credential was saved, and the credential just created was revoked.",
    unconfirmableWhyOrphanConnect: "No credential was saved. The credential just created is unused; revoke it in Settings if you want it gone.",
    unconfirmableFix: "Run the command again:",
    declinedRevoked: "The credential just created was revoked.",
    /**
     * …and when it did not (a server without the self form, or any failure): the credential is live but
     * unused, so say where to remove it.
     */
    declinedOrphan: "The credential just created is unused. Revoke it in Settings if you want it gone.",
    declinedFix: "Settings:",
    // DRAFT copy (CLI UX PR-C): ENG-15's warn line on connect's replace. P6 settled the placement; these words are DRAFT for P7.
    replacedOther: (was, now) => `This machine was signed in as ${was}. You just signed in as ${now}.`,
    replacedUnknown: (was) => 
    // P7 ruling (2026-11-22): the missing handle comes from VibeCommit's own sign-in and mint answers, so the line does not name GitHub.
    `This machine was signed in as ${was}. The sign-in didn't say which account you just signed in as.`,
    // DRAFT copy (CLI UX PR-C): connect's replace stopped because this machine could not keep a record of the credential (T10 B3).
    replaceNotRecorded: "Sign-in stopped: this machine couldn't keep a record of the credential it was just given.",
    /** Verbatim from the plan (4.12, DX-7): the No at the always-asked question after the grants were written. `run` is connect's command. */
    declinedSavedChoices: (run) => `The new credential was not saved. Your choices are saved; run ${run} to finish setting up.`,
};
/**
 * The device sign-in (`CR-234d`, D219, style guide §10.2): the waiting block, its terminal states and the
 * copy the 5B confirmation reuses from `REPLACE`.
 *
 * ⚠ The waiting block is STATIC: no spinner and no ticking countdown (DESIGN.md §13.8). The expiry is an
 * absolute local time, so the screen is still true when someone reads it ten minutes later over a
 * scrollback. With `NO_COLOR` or a non-TTY it is identical minus the escapes.
 */
export const DEVICE = {
    /** RFC 8628 §3.3.1: the bare URL and the code are ALWAYS printed, whether or not a browser was opened. */
    heading: "Approve this machine in a browser on any device:",
    codeLabel: "Code",
    expires: (time) => `The code works once and expires at ${time}.`,
    /** The remote-phishing mitigation: whoever enters the code picks the account this machine uploads to. */
    shareWarning: "Don't share it: whoever enters it chooses the account this machine uploads to.",
    waiting: "Waiting for approval…  (Ctrl+C to cancel)",
    // 0.17.1 (P7 ruling, 2026-11-22): the device whys below that ended "Nothing was changed on this machine." are BASE sentences, and
    // `withSignInTail` adds the tail, `AUTH.connectTail` on every path since 0.17.4 (P7 FINAL). The denied and refused whys were the tail
    // alone, so they have no base: the why is the tail.
    /** Ctrl+C. §13.7: exit 1. Not a failure block — nothing went wrong. A base: the line is this plus the path's tail. */
    cancelled: "Cancelled.",
    deniedWhat: "The request was denied in the browser.",
    deniedFix: "If this was you, run it again:",
    /** 16C, brief A7: one block for the poll's `access_denied` (gate) and the mint's 403 `code_signin_off`. */
    gateOffWhat: "Code sign-in is off for this account.",
    /**
     * 0.17.1 (P7 ruling): connect's path, where the grants and hooks were written before the sign-in. 0.17.4 (P7 FINAL): every path; 0.17.0's
     * `gateOffWhy` ("…and nothing was changed on this machine.") was false on `auth --device` after the verb-start revoke retry.
     */
    gateOffWhyConnect: "Nothing was approved, and no credential was saved.",
    gateOffFix: "Turn on \"Allow approving machines with a code\" in Settings → Machines, then run it again:",
    expiredWhat: "The code expired before it was approved.",
    expiredWhy: "Codes last 5 minutes.",
    expiredFix: "Run it again for a new code:",
    rateLimitedWhat: "Too many sign-in attempts from this network.",
    rateLimitedWhy: "Shared networks can hit this limit.",
    rateLimitedFix: (time) => `Try again after ${time} by running:`,
    /** The server gave no `retry_after`. */
    rateLimitedFixUnknown: "Try again in a few minutes by running:",
    /** No `device_authorization_endpoint` in the discovery document: a server older than this client. */
    unsupportedWhat: "This server does not offer sign-in by code.",
    unsupportedWhy: "The sign-in service does not list a device endpoint, so it may be older than this version.",
    refusedWhat: "The service refused to start a sign-in by code.",
    unreachableWhat: "Sign-in by code could not reach the service.",
    unreachableWhy: "The service stopped answering.",
    malformedWhat: "Sign-in by code got an answer this version cannot use.",
    malformedWhy: "The service answered in a form this version does not understand.",
    /** `invalid_grant`: the code is unknown or already spent. */
    invalidWhat: "The service no longer recognises this code.",
    invalidWhy: "It may have been used already.",
    retryFix: "To try again, run:",
    /** `--device` is TTY only: the approval is a person's, and nothing attached can answer for them. */
    needsTerminalWhat: "Sign-in by code needs a terminal.",
    needsTerminalWhy: "It waits for a person to approve, and the question at the end needs an answer.",
    needsTerminalFix: "To save a credential without a terminal, run:",
    /** The CHANNEL's auth command (`authCommandFor`), so a plugin-only machine is not told to run a bare name. */
    needsTerminalCommand: (authCommand) => `${authCommand} --stdin`,
    conflictWhat: "--device and --paste cannot be used together.",
    conflictWhy: "One waits for an approval elsewhere; the other asks for a credential here.",
    conflictFix: "Pick one:",
    githubConflictWhat: "--device and --github cannot be used together.",
    githubConflictWhy: "A code signs in the account that approves it on the website, whichever was named here.",
    /**
     * The ticket could not be redeemed (expired, spent, or the service refused the mint). A base sentence: the path adds its tail
     * (`withMintTail`), as for `AUTH`'s mint whys (0.17.1).
     */
    redeemFailedWhy: "The approval could not be exchanged for a credential. It may have expired or been used already.",
};
/**
 * `13A` — the update nudge: `muted` sentence, the command on its own line in `accent`.
 *
 * Two lines, not the one the plan sketches: "capture 0.4.6 is available (you have 0.4.5): npm i -g
 * @vibe-commit/capture@latest" is 82 columns before the indent, and §13.4 caps every line at 80. The
 * command stays the LAST line either way, which is the point of 13A.
 */
/**
 * The one-time notice that existing grants now cover more (D33). No prompt and no rerun: the CLI never halts. It says what is sent, and how to turn it off.
 * Claims that this copy makes are checked in the claims sweep, not here.
 */
export const COMMIT_SCOPE_NOTICE = {
    heading: "This version sends more for the repositories you have already granted.",
    body: "It uploads commits you make there, not only commits made while a session was recording: the commit ID and its parents, the IDs of agent sessions running when you committed and the paths it changed, with a keyed hash of each line it adds and of the checkout's folder path once your account has issued a key. Merges, shallow and partial clones and very large commits send fewer of these.",
    off: "To stop it for a repository:",
    offCommand: "vibecommit off owner/repo",
};
export const UPDATE = {
    npm: (latest, current) => `capture ${latest} is available (you have ${current}):`,
    npmCommand: "npm i -g @vibe-commit/capture@latest",
    plugin: (latest) => `capture ${latest} is available: update the VibeCommit plugin in Claude Code.`,
};
export const ERRORS = {
    notConnected: "This repository is not connected.",
    /** PR 7 (Q7): the remedy was a sentence inside the `what` line; it is a command now, so it moves to the fix block. */
    notConnectedFix: "Connect it:",
    networkLater: "Could not reach VibeCommit. This session will be recorded on the next turn.",
    // `11A`. The `what` of the §13.6 rejected-credential block (`REJECTED`), not a second sentence: the
    // old line sent users to `connect`, which printed "Connected" over the same dead credential (G1).
    authFatal: "This machine's credential is no longer accepted.",
    payloadNever: "This session was too large to record and has been skipped.",
    notAGitRepo: "Not a git repository.",
    /** PR 7 (VQ): names the folder, tilde-shortened and cut from the LEFT by the caller (`truncatePath`, §13.4). */
    notAGitRepoWhy: (folder) => `${folder} is not inside a git work tree.`,
    /** A fix with no command to give: the remedy is where to run it, so the block has a label and no commands. */
    notAGitRepoFix: "Run it again inside a git repository.",
};
/**
 * The interactive top-level catch (CR-022).
 *
 * **The hook half of the contract does not apply here** (D61 round 3 §D8). A hook
 * swallows everything and exits 0 because a non-zero hook derails the developer's
 * live turn; an interactive verb that did the same would report success for work
 * it did not do. So an unexpected exception gets §13.6's shape — what, why, fix —
 * and exit 1.
 *
 * ⚠ The `why` line says only what we actually know. "Nothing was uploaded" would
 * be a claim, not a fact: an exception can land after a send, and copy that
 * guesses in the reassuring direction is the failure the claims register exists
 * to stop.
 */
export const INTERNAL = {
    unexpectedWhat: "VibeCommit stopped on an unexpected error.",
    unexpectedWhy: "The command did not finish.",
    unexpectedFix: "Run it again with the error detail shown:",
    // The command is this install's own (PR 7): `node <path> <command>` on a plugin-only machine, which has no `vibecommit`.
    unexpectedDebugCommand: (command) => `VIBECOMMIT_DEBUG=1 ${command} <command>`,
};
/**
 * Credential-loading failures (CR-016).
 *
 * §13.6's shape — what, why, fix, fix last. **The `what` line never has "you" as
 * its subject** and never carries a bare HTTP status. None of these strings
 * contains any part of a credential, and none can: the plaintext only leaves
 * `IngestCredential` through `expose()`, which no copy path calls.
 */
export const CREDENTIAL = {
    wrongClassWhat: "The credential set for this machine is not an ingest credential.",
    wrongClassEnvWhy: "VIBECOMMIT_TOKEN is set, but its value is not a VibeCommit ingest credential. It was not sent anywhere.",
    wrongClassFileWhy: "The credential on disk is not a VibeCommit ingest credential. It was not sent anywhere.",
    /**
     * `CR-216/U4`. The fix COMMAND is named here rather than left to the caller,
     * because the caller passed `COMMANDS.connect` and `connect` has never written
     * the credential file — "reconnecting" re-read the same bad bytes and printed
     * the same fault. Every credential fix now names a verb that can change the
     * thing being complained about, and `credential-fix-copy.test.ts` enforces it.
     */
    wrongClassFix: "Save a fresh one for this machine:",
    /**
     * capture 0.17.5 item 3 (P7 FINAL): the variable's own fix. `auth` writes a file, and while VIBECOMMIT_TOKEN is set it wins over any file
     * (credential.ts loadCredential), so `auth` could not fix it. "It" is the variable the why names. Over `COMMANDS.unsetToken`.
     */
    wrongClassEnvFix: "Correct it, or remove it:",
    wrongClassCommand: "vibecommit auth",
    insecureFileWhat: "The credential file is readable by other accounts on this machine.",
    insecureFileWhyLabel: "file",
    insecureFileModeLabel: "mode",
    insecureFileWhy: "It was not read. A credential file must be readable only by its owner.",
    insecureFileFix: "Restore the mode, then reconnect:",
    /** The FOLDER (`~/.vibecommit`) is open to other accounts, not the file: same code, its own what, why and `chmod`. */
    insecureDirWhat: "The folder that holds the credential file is open to other accounts on this machine.",
    insecureDirWhyLabel: "folder",
    insecureDirWhy: "The credential was not read. This folder must be accessible only to its owner.",
    // DRAFT copy (CLI UX PR-C, T10 B4): the folder cannot be written. The fix is the folder's own chmod, as the insecure block's is.
    unwritableWhat: "The folder that holds the credential cannot be written to.",
    // P7 ruling (2026-11-22): "user on this computer", not "account", which reads as the VibeCommit or GitHub account.
    unwritableWhy: 
    // 0.17.4 (P7 FINAL): "nothing was minted or sent" was false: an unwritable folder stops the verb-start revoke retry's writes, not its POST.
    "A credential is saved there after sign-in, so the sign-in did not start. If another user on this computer owns the folder, that user or an administrator must change it.",
    unwritableFix: "Make the folder writable by you, then run the command again:",
    // 0.17.5 item 5c (P7 FINAL 2026-11-23; Alexander's veto list). A missing ~/.vibecommit whose parent cannot be written: the block's
    // `folder` line names that parent and comes first; the fix is a label with no command.
    unwritableMissingWhat: "The folder that would hold the credential cannot be created.",
    unwritableMissingWhy: "~/.vibecommit does not exist yet, and it cannot be created in the folder named above. A credential is saved there after sign-in, so the sign-in did not start. If another user on this computer owns that folder, that user or an administrator must change it.",
    unwritableMissingFix: "Make that folder writable by you, then run the command again.",
    /** 5c (iii): something other than a folder at ~/.vibecommit. Its fix is `notAFileFix` ("Move it aside, then run the command again."). */
    unwritableNotAFolderWhat: "~/.vibecommit is not a folder.",
    unwritableNotAFolderWhy: "Something other than a folder is at ~/.vibecommit. A credential is saved in that folder after sign-in, so the sign-in did not start.",
    unreadableWhat: "The credential file could not be read.",
    unreadableWhy: "It exists but does not contain a credential in the expected form.",
    /** `CR-216/U4`. Was "Replace it by reconnecting:" — see `wrongClassFix` above. */
    unreadableFix: "Replace it:",
    unreadableCommand: "vibecommit auth",
    // prc1 S1/S8 (P7 ruling, 2026-11-22): something other than a file is where the credential is saved. Replacing it does not help (the
    // save would fail on the same path), so the fix moves it aside and names no verb.
    notAFileWhat: "The credential's path is not a file.",
    notAFileWhy: "Something other than a file, such as a folder, is where the credential is saved, so no new credential can be saved there.",
    notAFileFix: "Move it aside, then run the command again.",
    // ---- 0.17.3 (P6 spec cli-ux-0173-fix-spec.md; P7 FINAL words 2026-11-23, binding character for character; Alexander's veto list) ----
    // D-1: an insecure secret file other than credentials.json. The fix command comes from a fixed table keyed on the refused file
    // (`paths.ts` `secretFileOf`, read by `credential_problem.ts`), never from the path itself.
    insecureQueueWhat: "The record of credentials waiting to be revoked is readable by other accounts on this machine.",
    insecureQueueWhy: "It was not read. It holds credentials, so it must be readable only by its owner.",
    insecureQueueFix: "Restore the mode, then run the command again:",
    /** Fail closed: an insecure file that is not in the table. No command: never the credentials.json `chmod`. */
    insecureOtherWhat: "A file VibeCommit keeps secrets in is readable by other accounts on this machine.",
    insecureOtherWhy: "It was not read. It must be readable only by its owner.",
    insecureOtherFix: "Make it readable only by you, then run the command again.",
    // D-2: CREDENTIAL_FILE_UNREADABLE by cause. `form` keeps `unreadableWhy` / `unreadableFix` above, byte-identical.
    /** read-refused: EACCES/EPERM from the file's read. */
    readRefusedWhy: "Permission to read it was refused. If another user on this computer owns the file, that user or an administrator must change it.",
    readRefusedFix: "Restore the mode, then run the command again:",
    /** read-refused at a path not in the table (fail closed; no command). */
    readRefusedOtherFix: "Make it readable by you, then run the command again.",
    /** folder-closed: EACCES/EPERM from the FILE's lstat; the folder passed its mode check but cannot be searched. */
    folderClosedWhat: "The folder that holds the credential file cannot be opened.",
    folderClosedWhy: "Permission to open it was refused, so the credential was not read. If another user on this computer owns the folder, that user or an administrator must change it.",
    folderClosedFix: "Restore the folder's mode, then run the command again:",
    /** folder-unchecked: the folder's stat failed with anything but ENOENT. No command: the causes vary. */
    folderUncheckedWhat: "The folder that holds the credential file could not be checked.",
    folderUncheckedWhy: "The credential is read only after this folder is checked, so it was not read.",
    folderUncheckedFix: "Check that folder, then run the command again.",
    /** not-a-file on a READ (`notAFileWhat` and `notAFileFix` reused). The sign-in preflight keeps `notAFileWhy`, which is true for a save. */
    notAFileReadWhy: "Something other than a file, such as a folder, is where the credential is saved, so it was not read.",
    /** read-failed (EIO, EMFILE, ENOTDIR, …). The code prints only when it is a plain errno name (`^[A-Z0-9_]+$`). */
    readFailedWhy: (code) => `Reading it failed with ${code}.`,
    readFailedWhyNoCode: "Reading it failed.",
    readFailedFix: "Check that file, then run the command again.",
    // prc1 S3 (P7 ruling, 2026-11-22): the record of credentials waiting to be revoked cannot be read, so no new credential is made. The
    // claim is this command's own: hooks still upload with whatever credential exists, so it does not say "nothing is sent" or "uploaded".
    queueUnreadableWhat: "The record of credentials waiting to be revoked could not be read.",
    queueUnreadableWhy: "A new credential is made only when this record can be kept, so none was made.",
    queueUnreadableFix: "Check that file, then run the command again.",
    // prc1 S3 (P7 ruling, 2026-11-22): the record is at its cap, and a new credential would have nowhere to be recorded. "Each … command you
    // run" is cli.ts's verb-start retry: every verb except `scan`, `--help`/`-h` and a save-only `auth`, and never a hook.
    queueFullWhat: (max) => `This machine already has ${max} credentials waiting to be revoked.`,
    queueFullWhy: "No new credential is made until some of them are revoked. Each vibecommit command you run that contacts the server tries them again first.",
    /** P7 ruling (2026-11-22, the agent-ready contract §5: every new refusal has a fix). Over `vibecommit status`, which retries at its start. */
    queueFullFix: "Try them again now:",
    // prc1 S5 (P7 ruling, 2026-11-22): another process holds the record's lock past the bound. Nothing is minted; a retry is the fix.
    queueBusyWhat: "The record of credentials waiting to be revoked is in use by another vibecommit command.",
    queueBusyWhy: "A new credential is made only when this record is free, so none was made.",
    queueBusyFix: "Run the command again in a moment.",
};
/**
 * `vibecommit auth` — `CR-216/U2`, D206.
 *
 * The verb that gives `credentials.json` a producer. Until it existed the file
 * had a reader, a permission check and a `chmod` instruction in this very object
 * (`TROUBLESHOOTING.chmodCredentials`) and nothing that ever wrote it.
 *
 * ⚠ `argvWhy` IS THE ONE LINE HERE THAT HAS TO BE EXACT. It is not a usage
 * scolding — it tells a user who already typed the secret that it is now in
 * their shell history, which is a thing they must go and act on. Softening it to
 * "invalid usage" would leave a live credential in `.zsh_history` with the user
 * believing the command simply failed. It names the two channels and no more:
 * this package does not know which shell they run or whether history is on.
 *
 * No reassurance adjectives anywhere below (D65 §DR7) — nothing here is called
 * secure, safe, protected or encrypted. The mode is stated as a fact instead.
 */
export const AUTH = {
    /** Trailing space: a prompt, not a sentence. Reaches a TTY only. */
    prompt: "Ingest credential for this machine: ",
    savedWhat: "Credential saved for this machine.",
    /** `mode 0600` stated, never adjectives. §13.6's `why` shape. */
    savedWhy: (path) => `Written to ${path}, mode 0600.`,
    nextLabel: "Next, connect a repository:",
    nextCommand: "vibecommit connect",
    /** Plan 4.12 (ENG-25), (f): no agent holds any of our hooks. Verbatim. */
    setupNoAgentHooks: (connect) => `Next, choose what to capture: ${connect}`,
    /** Plan 4.12 (ENG-25), (c): some hooks need an update. Verbatim. */
    setupRepairs: (summary, connect) => `Capture stays on for ${summary} on this machine. Some hooks need an update: run ${connect} and press Enter.`,
    /** The same when the only thing to do is an agent that was never set up. */
    setupAgentNotSetUp: (summary, agent, connect) => `Capture stays on for ${summary} on this machine. ${agent} isn't set up yet. To record it, run ${connect} and press Enter.`,
    /** Plan 4.12 (ENG-25, ENG-2): a `connect` whose sign-in failed left its earlier sessions in `pending_offer`. Verbatim. */
    earlierNotOffered: (summary, backfill) => `Earlier sessions from ${summary} weren't offered. To upload them, run ${backfill}. When an agent runs it, nobody is asked.`,
    emptyWhat: "No credential was given.",
    emptyWhy: "Nothing was read, so nothing was written.",
    /**
     * 0.17.2 #135 r1 R1 (P7): the after-sign-in words. 0.17.4 (P7 FINAL, P6's gate): every paste the verb-start revoke retry ran before (at a
     * terminal: `--paste`, and the paste after ANY browser or device failure), chosen by the CLI's own skip decision (`verbStartRetryRuns`,
     * verb_start.ts). Piped and `--stdin` `auth` runs no retry and keeps `emptyWhy`, byte-identical. On Alexander's veto list.
     */
    emptyWhyAfterSignIn: "Nothing was read, so no credential was saved.",
    /**
     * PR 6 item 1. Was "Mint one, then run:" over the URL alone, so the label promised a command and printed a link, and the
     * non-interactive path was named nowhere. The URL comes FIRST (inside the label, where it cannot be wrapped away from
     * its sentence) and the commands LAST, so the fix stays last (§13.6). A function because `URLS` is declared below.
     */
    mintFix: (url) => `Mint one at ${url}, then run either:`,
    /**
     * The two ways to hand it over: piped (a script or an agent), or typed at a terminal. `--stdin` never opens a browser
     * (D32 guard 1). `auth` is `authCommandFor(env, selfPath)`: a plugin-only machine has no `vibecommit` on PATH, so the line names
     * `node <path> auth` there (README, "Keeping a machine connected"), and handing it `vibecommit auth` would be a new wrong output.
     */
    // capture 0.17.5 item 2 (P7 FINAL): the typed form is `auth --paste`. Bare `auth` at a terminal opens a browser or code sign-in first,
    // which mints a SECOND credential and leaves the one just made in Settings unsaved and live.
    mintCommands: (auth) => [`printf %s "$TOKEN" | ${auth} --stdin`, `${auth} --paste`],
    wrongClassWhat: "That is not a VibeCommit ingest credential.",
    wrongClassWhy: `An ingest credential begins ${INGEST_TOKEN_PREFIX}. Nothing was written and nothing was sent.`,
    /** 0.17.2 #135 r1 R1 (P7): `wrongClassWhy` under `emptyWhyAfterSignIn`'s gate (0.17.4: the retry ran). On Alexander's veto list. */
    wrongClassWhyAfterSignIn: `An ingest credential begins ${INGEST_TOKEN_PREFIX}. No credential was saved, and the pasted text was not sent.`,
    argvWhat: "A credential must not be passed as an argument.",
    argvWhy: "Arguments are written to your shell history and are readable by other processes on this machine while the command runs. Treat the one you just typed as exposed and revoke it.",
    argvFix: "Read it from the terminal, or from a pipe:",
    /** A pipe, so `channelCommand` cannot rewrite it: it takes the channel's `auth` (`authCommandFor`) instead. */
    argvFixStdin: (auth) => `printf %s "$TOKEN" | ${auth} --stdin`,
    // --- `CR-226`: the browser mint, and the paste it falls back to. ---
    /**
     * Printed before the request, naming the label the credential will carry in
     * `/app/settings` — the list a user revokes from, so the name they will look
     * for there is the name they see here.
     */
    minting: (label) => `Creating this machine's credential, labelled "${label}"…`,
    /** Every mint failure shares the `what`; the `why` names which step refused. */
    mintFailedWhat: "No credential was created through the browser.",
    /** 0.17.5 item 5a (P7 FINAL 2026-11-23; Alexander's veto list): the same `what` on the DEVICE path, where no browser signed in. */
    mintFailedWhatDevice: "No credential was created.",
    // 0.17.1 (P7 ruling, 2026-11-22): the mint whys below are each outcome's BASE sentence, and `withMintTail` (finish_mint.ts) adds the
    // tail, `connectTail`. 0.17.2 took it onto `auth`'s browser path; 0.17.4 (P7 FINAL) onto `auth --device` too, whose "Nothing was
    // written." (`mintTailAuth`, gone) was false after the verb-start revoke retry, which can rewrite or delete pending-revoke.json.
    /** `not-authorized`, or a 401 that survived one refresh. */
    mintSessionWhy: "The sign-in on this machine could not be used to create one. It may have ended or been revoked.",
    // P7 ruling (2026-11-22): "organization", not the retired "workspace" (0.15.0, T41a/T41c).
    mintNotMemberWhy: "The account that signed in is not a member of the organization its sign-in names.",
    mintRateLimitedWhy: "Too many credentials were created for this account in the last hour.",
    mintRefusedWhy: "The service refused the request.",
    mintUnreachableWhy: "The service did not answer.",
    mintMalformedWhy: "The service answered in a form this version cannot use.",
    /**
     * 0.17.1 (P7 ruling, 2026-11-22): the tail every failed sign-in, device sign-in or mint on connect's path ends with. The grants and
     * hooks were written before the sign-in, so "Nothing was written." and "Nothing was changed on this machine." were false there.
     * 0.17.2 (P7 ruling, 2026-11-23): `auth`'s BROWSER path uses it too, for its mint whys and the retry after an `expired` mint: its first
     * sign-in step may have written `session.json` (a new sign-in, or a refresh). 0.17.4 (P7 FINAL): EVERY failed sign-in, device sign-in
     * and mint ends with it, on every path. The key keeps its name; renaming it would churn the register.
     */
    connectTail: "No credential was saved.",
    /**
     * The documented fallback (FOUNDER_OAUTH_PROPOSAL decision 2): the paste path
     * that worked before this, unchanged. `auth` prints this and then prompts.
     */
    pasteInsteadLabel: "Paste one instead. Create it here, then paste it below:",
    /** `R5`/`8A`: the mint came back unusable (the probe of the NEW credential was refused). */
    mintUnconfirmedWhy: "The service created a credential and then refused it.",
    /**
     * 0.17.5 (P7 FINAL 2026-11-23, P6 took it in; Alexander's veto list): that block's `what`, on both paths. "No credential was created"
     * contradicted its own why: the service created one, and the probe of it was refused.
     */
    mintUnconfirmedWhat: "The new credential could not be used.",
    // --- T10 B5 (plan 4.12, DX-7): connect's recovery line per failure. Only on connect's path. ---
    /** DRAFT copy (CLI UX PR-C, DX-7). `requestMint` does not carry the server's retry time, so the plan's fallback is the line. */
    rateLimitedWait: "Wait up to an hour. A retry before then fails the same way.",
    /** DRAFT copy (CLI UX PR-C prc1, S9(c)): the server's own retry time, as a clock reading (local time). Before it a retry fails the same way. */
    rateLimitedAt: (time) => `Wait until ${time}. A retry before then fails the same way.`,
    /** DRAFT copy (CLI UX PR-C, DX-7): the command comes AFTER the wait, never before it. */
    rateLimitedAgain: "Run the command again after that:",
    /** DRAFT copy (CLI UX PR-C, DX-7). The refusal does not carry the account, so the line names the account that signed in. */
    notMemberFix: "Ask an owner of the organization to add the account that signed in.",
    /** DRAFT copy (CLI UX PR-C, DX-7): names the host it tried and the override variable by NAME, never by value. */
    unreachableTried: (host) => `It tried ${host}. VIBECOMMIT_MCP_URL, if it is set, must point at the service.`,
    /** DRAFT copy (CLI UX PR-C, DX-7): retry once, then the network. */
    unreachableFix: "Run the command again once. If it fails the same way, check the network:",
    /** Verbatim from the plan (4.12, DX-7): a failed browser sign-in on connect's path, once the grants were written. */
    savedChoicesWhy: "Your choices are saved; nothing uploads until sign-in finishes.",
};
/**
 * The Node floor (D57 plan §DX11). `NODE_FLOOR_TEXT` and the running version are
 * interpolated by the caller so there is still exactly one copy of the sentence.
 */
export const RUNTIME = {
    floorWhat: "VibeCommit needs a newer Node.",
    floorWhyPrefix: "This package requires Node",
    floorWhyMiddle: "or newer. It is running on Node",
    floorFix: "Upgrade Node, then run:",
};
/**
 * The `systemMessage` channel — style guide §10.1.
 *
 * ⚠ Four rules that are easy to break and expensive to notice:
 *   1. ONE LINE each. Two lines in an agent transcript reads as tool noise and
 *      gets tuned out, which returns us to the failure DX3 exists to fix.
 *   2. NO SGR ESCAPES, ever. This is a JSON string field rendered by Claude
 *      Code's own UI; embedded escapes are undefined behaviour (DESIGN.md §13.9).
 *   3. Only a problem, a warning or a one-time setup fact. A successful capture says nothing.
 *   4. No URL longer than the line.
 */
export const SYSTEM_MESSAGE = {
    /**
     * State 1. The command is the channel's (`installChannel`): `vibecommit connect` on npm, `node <path> connect` for the plugin
     * bundle, which has no `vibecommit` on PATH (slice 2, design Next Steps 6, the mechanism state 2 already uses). On npm the line is
     * the same bytes it always was.
     */
    notConnected: (connectCommand) => `VibeCommit is installed but not connected. Run \`${connectCommand}\` to start capturing.`,
    /** State 1 when the channel's command would blow `credentialRejectedBudget` (a long plugin realpath). */
    notConnectedFallback: "VibeCommit is installed but not connected. Connect it: vibecommit.ai/install",
    /** capture 0.17.6 B1 (P7 FINAL): state 1 when VIBECOMMIT_TOKEN holds a value that is not an ingest credential. No path, so no fallback. */
    notConnectedEnvWrongClass: "VibeCommit can't upload: VIBECOMMIT_TOKEN is not a VibeCommit ingest credential. Correct its value, or unset it.",
    /**
     * State 2 — `11A`. House prefix kept, ONE line, and the cause is no longer named: the server's 401
     * body is opaque on purpose (it cannot say "revoked" vs "expired"), so "revoked" was a guess that
     * read as an accusation after a normal expiry. The command is the channel's (`installChannel`):
     * `vibecommit auth` on npm, `node <path> auth` for the plugin bundle — `connect` is not on offer
     * because it never replaced a credential that loads.
     */
    credentialRejected: (authCommand) => `VibeCommit capture stopped: this machine's credential is no longer accepted. Run \`${authCommand}\`.`,
    /** State 2 when the channel's command would blow `CREDENTIAL_REJECTED_BUDGET` (a long plugin realpath). */
    credentialRejectedFallback: "VibeCommit capture stopped: this machine's credential is no longer accepted. Reconnect: vibecommit.ai/install",
    /** capture 0.17.6 A1 (P7 FINAL): state 2 for a VIBECOMMIT_TOKEN credential. No path, so no fallback: the install page does not change a variable. */
    credentialRejectedEnv: "VibeCommit capture stopped: VIBECOMMIT_TOKEN is no longer accepted. Replace its value, or unset it.",
    /** The ≤120-character budget style guide §10.1 gives a one-line state. */
    credentialRejectedBudget: 120,
    /**
     * State 5 — `CR-234d`, decision 12A. A WARNING, not a failure: capture is still working. House prefix,
     * ONE line, an ABSOLUTE date (a relative one would be wrong by the time it is read), and the channel's
     * own `auth` command — a re-auth retires and replaces with no gap. Same ≤120 budget and fallback as state 2.
     */
    credentialEnding: (date, authCommand) => `VibeCommit: this machine's credential ends ${date}. Run \`${authCommand}\` to renew it.`,
    credentialEndingFallback: (date) => `VibeCommit: this machine's credential ends ${date}. Renew it: vibecommit.ai/install`,
    /** capture 0.17.6 A2 (P7 FINAL): state 5 for a VIBECOMMIT_TOKEN credential. No path, so no fallback. */
    credentialEndingEnv: (date) => `VibeCommit: VIBECOMMIT_TOKEN ends ${date}. Replace its value before then.`,
    /** From a week before the sign-in stops reading. Uploads have their own credential and go on, so this says only what ends. */
    readingEnding: (date, connectCommand) => `VibeCommit: agents can read your history until ${date}. Run \`${connectCommand}\` to renew it.`,
    readingEndingFallback: (date) => `VibeCommit: agents can read your history until ${date}. To renew it, sign in to VibeCommit again.`,
    /** Templated on both versions — style guide §10.1 state 3. */
    unsupportedRuntime: (floor, running) => `VibeCommit needs Node ${floor} or newer; hooks are running on Node ${running}. Nothing is being captured.`,
    /**
     * States 6-9 — style guide §10.1 (0.7.0, design review D16 · 10A), all emitted by the `SessionStart` hook. One
     * plain-text line each, ≤120 characters, no SGR. The wording is the design doc's and the merged style guide's,
     * byte for byte; `test/session-start.test.ts` pins the length of every one.
     *
     * 6 — hooks added, once per clone. 7 — `core.hooksPath` is set, once per clone. 8 — the clone has its own
     * commit hook, once per clone. 9 — `grants.json` is unreadable, once per (machine, day).
     */
    hooksAdded: "VibeCommit added its post-commit and post-rewrite hooks to this clone, so commits can link to sessions.",
    hooksPathSet: "VibeCommit captures sessions here, not commits: core.hooksPath is set. Run `vibecommit status` here for the fix.",
    ownCommitHook: "VibeCommit didn't add its commit hook here: this clone has its own. Run `vibecommit connect` here to chain it.",
    grantsUnreadable: "VibeCommit capture stopped on this machine: ~/.vibecommit/grants.json can't be read. Run `vibecommit status`.",
    /**
     * State 10 — slice 2 (`CR-259`, brief §3 item 4). Emitted by the `SessionStart` hook, once per (machine, account epoch), when its one
     * bounded `GET` found account grants this machine has not named. SessionStart-only like states 6-9 (the plugin registers no
     * SessionStart), so it names the CLI by its own name, in backticks as 7-9 do; ≤120 characters.
     *
     * The counts are of what `status` lists under "on account", split: `owners` are the account's owner grants this machine has not named
     * (`octocat/`), `repos` its repository grants not named here, not under a named owner, and not turned off. The forms: "2 repositories",
     * "1 owner and 3 repositories", "2 owners"; the singulars are "1 repository" and "1 owner".
     */
    accountGrantsNotHere: (owners, repos) => {
        const o = `${owners} ${owners === 1 ? "owner" : "owners"}`;
        const r = `${repos} ${repos === 1 ? "repository" : "repositories"}`;
        const what = owners > 0 && repos > 0 ? `${o} and ${r}` : owners > 0 ? o : r;
        return `Your account grants ${what} not captured on this machine yet. Run \`vibecommit status\`.`;
    },
    /** State 10 when the counts would blow the ≤120 budget (an absurd number of grants): no counts, the same command. */
    accountGrantsNotHereFallback: "Your account grants repositories not captured on this machine yet. Run `vibecommit status`.",
};
/**
 * The out-of-tree redaction marker — `CR-024d`, D57 §OV8d.
 *
 * User-visible: it lands in the record a customer reads back, so it clears
 * `docs/claims-register.md`. It says WHAT HAPPENED and nothing about how safe
 * anything is — no *secure / safe / protected / private / encrypted* — and it
 * claims no completeness, because OV8d's redaction is explicitly PARTIAL
 * (`capture-refactor-three-buyers.md`:387) and "complete / all / every" is a
 * blocked claim unless the count and the selection rule render inline.
 *
 * The byte count IS the count rendering inline, and "outside this repository"
 * is the selection rule. Both are literally true of the span replaced.
 *
 * Shape borrowed from the server scrubber's `[REDACTED:<kind>]` — read for its
 * shape only, never imported: this package is MIT and `vibecommit-mcp` is
 * closed, so lifting code across would be a licensing violation (D60 §D1a).
 */
export const REDACTION = {
    /** Padded to the exact byte length of what it replaces — see `redact.ts`. */
    head: (bytes) => `[OUT-OF-TREE: ${bytes} bytes withheld`,
    /** Fill between head and tail. ASCII, one byte per column. */
    fill: ".",
    tail: "]",
    /** For spans too short for the counted form. */
    short: "[OUT-OF-TREE]",
};
/** What a person who watches is told when a command waits for longer than a second. */
export const WAITS = {
    whoRunsThis: "Checking whether an agent runs this command. On a busy computer this can take up to 10 seconds.",
    stillSaving: "A session is still being saved. Waiting for it, 5 seconds at most.",
};
/** Commands the copy points at. One definition, so a rename cannot half-land. */
export const COMMANDS = {
    connect: "vibecommit connect",
    /**
     * Plan 4.12 (verbatim): connect's sign-in by code. Named after a failed browser sign-in on connect's path (row 5), by the
     * no-terminal sign-in block, and by `--device` without a terminal. Always through channelCommand.
     */
    connectDevice: "vibecommit connect --device",
    /** The folder it runs in: the way to name one that has no `owner/repo`. */
    connectHere: "vibecommit connect .",
    /** `D33 · 27A`. */
    scan: "vibecommit scan",
    /** `D14`/`D15`. */
    backfill: "vibecommit backfill",
    /**
     * `CR-216/U2`. The only verb a credential FAULT's fix line may name — it can
     * replace the credential from any state. `CR-226` lets `connect` mint one
     * too, but only on a machine with NO credential and a human at the terminal,
     * so `connect` is never the fix for a fault (`credential-fix-copy.test.ts`).
     */
    auth: "vibecommit auth",
    /** capture 0.17.5 item 2 (P7 FINAL): the paste route. Bare `auth` at a terminal signs in through a browser or a code first. Always through channelCommand. */
    authPaste: "vibecommit auth --paste",
    /** capture 0.17.5 item 3 and A2 (P7 FINAL): a credential set through VIBECOMMIT_TOKEN is fixed by changing or removing the variable. Not a verb. */
    unsetToken: "unset VIBECOMMIT_TOKEN",
    /** `CR-084d`. A FLAG, not a verb — `--help`'s verb list and its golden file do not move. */
    signIn: "vibecommit connect --sign-in",
    connectGithub: (login) => `vibecommit connect --github ${login}`,
    /** What stands for the account where none is known yet (`signInAsCommandFor`). */
    accountShape: "<account>",
    machines: "vibecommit machines",
    machinesRevoke: (id) => `vibecommit machines revoke ${id}`,
    machinesAllow: (id) => `vibecommit machines allow ${id}`,
    eraseShape: "vibecommit erase <conversation>",
    erase: (id) => `vibecommit erase ${id}`,
    eraseCancel: (id) => `vibecommit erase --cancel ${id}`,
    status: "vibecommit status",
    /** `TODOS[146]`. */
    finalize: "vibecommit finalize",
    /** `TODOS[146]`. The `--latest` form, for the fix lines that name it (`FINALIZE_NEEDS_TARGET`). */
    finalizeLatest: "vibecommit finalize --latest",
    /**
     * `CR-108`. The ARGUMENT SHAPE, shown once so the usage error and the retry
     * fix line cannot drift apart — the same convention `why` uses.
     */
    report: "vibecommit report",
    /** The ref form, for the detached-HEAD refusal. */
    reportRef: "vibecommit report --ref main",
    /**
     * 0.17.5 item 4 (P7 FINAL 2026-11-23; Alexander's veto list): report's rerun when a typed token is not shell-safe (`typedLine`), so the
     * command as typed cannot be printed. `<YYYY-MM-DD>` matches 5d's placeholder and `REPORT.sinceFix`.
     */
    reportShape: "vibecommit report --since <YYYY-MM-DD> --ref <ref>",
    /** 0.17.5 item 5d (P7 FINAL): REPORT_SINCE_UNREADABLE's fix, under "Write the date as YYYY-MM-DD:". A placeholder, never a date the CLI picks. */
    reportSince: "vibecommit report --since <YYYY-MM-DD>",
    /** 5d: the same, keeping a typed `--ref` (a shell-safe one; otherwise `reportShape`). */
    reportSinceRef: (ref) => `vibecommit report --since <YYYY-MM-DD> --ref ${ref}`,
    off: "vibecommit off",
    /** The picker's screen-reader flag: a FLAG on `connect`, like `signIn`. */
    connectTyped: "vibecommit connect --typed",
    /** The git hook's own verb. `hooksPathFixManual` tells a user to add it to a hook they keep. */
    postCommit: "vibecommit post-commit",
    /**
     * `CR-086`. The ARGUMENT SHAPE, shown once so the usage error and the retry
     * fix line cannot drift apart. There is no argument parser in this package —
     * `connect` reads `argv.includes("--sign-in")` and that is the whole
     * convention — so `file:line` is the smallest shape that satisfies the
     * verbatim-approved `--help` sentence, and it is the form editors and `grep`
     * already print.
     */
    why: "vibecommit why src/auth/session.ts:47",
    /**
     * 0.17.5 item 4 (P7 FINAL 2026-11-23; Alexander's veto list): why's rerun when a typed token is not shell-safe (`typedLine`). `why` above
     * stays the usage shape (WHY_NEEDS_FILE_AND_LINE); it is no longer printed as a rerun.
     */
    whyShape: "vibecommit why <file>:<line>",
    chmodCredentials: "chmod 600 ~/.vibecommit/credentials.json",
    /** The same file on a computer that has been in local mode (`paths.ts`, `cloudFile`). */
    chmodCloudCredentials: "chmod 600 ~/.vibecommit/cloud-credentials.json",
    /** 0.17.3 (D-1, P7 FINAL): the insecure pending-revoke record's own fix. */
    chmodPendingRevoke: "chmod 600 ~/.vibecommit/pending-revoke.json",
    /** The folder's remedy, for `CREDENTIAL_FILE_INSECURE` when the folder is the one with the wrong mode. */
    chmodDirectory: "chmod 700 ~/.vibecommit",
    /**
     * ⛔ THE INSTALL COMMAND, TRANSCRIBED FROM `claude-plugin/README.md:12` — and
     * it is deliberately NOT an invented update verb (`U1`, 2026-08-30).
     *
     * The skew remedy wants "get a newer client". There is **no documented update
     * command anywhere in this product**: grepped `claude-plugin/README.md`, its
     * manifests, and this package — the README documents `marketplace add` and
     * `install`, and nothing else. Printing `/plugin update vibecommit` because it
     * reads plausibly is D98's class exactly: a command-shaped string that may not
     * exist, handed to a user who is already stuck.
     *
     * So the fix line names the install command that IS documented, and
     * `WHY.skewFix` is worded as REINSTALL rather than update, which is true of
     * this string. ⚠ If a real update verb is ever documented, change both
     * together — the wording and the command are one unit.
     */
    pluginInstall: "/plugin install vibecommit@vibecommit-capture",
    /** The npm channel's way to a newer client: the package's own documented install, at `latest`. */
    npmUpdate: "npm install -g @vibe-commit/capture@latest",
};
/**
 * Every URL the CLI prints. Here rather than inline for the same reason as the
 * rest: a link is user-visible copy, the claims gate can only check what it can
 * find, and `CR-114` is moving `/app`'s information architecture underneath us.
 */
export const URLS = {
    dashboard: "https://vibecommit.ai/app",
    // `7A`/A4 §3b: every use of this constant is about MACHINE credentials (`auth`'s paste fallback,
    // `status`'s revoke line), and every such link goes to the section, not the page.
    settings: "https://vibecommit.ai/app/settings#machines",
    /**
     * The captures INDEX — `CR-025`. Style guide §10.2 draws
     * `/app/commits/<a-sha>`, and that route DOES NOT EXIST: `CR-114` (W3) created
     * `app/app/commits/page.tsx`, a flat index, with no `[sha]` segment and no
     * rewrite, so a per-commit URL 404s. Verified against `vibecommit-web`
     * `origin/main` rather than assumed.
     *
     * Printing a URL that 404s at the moment of highest trust is the specific
     * failure this ending exists to avoid. `CR-101` (W10) adds the detail page;
     * deepening this constant is that task's, not a later guess.
     */
    commits: "https://vibecommit.ai/app/commits",
    /** `/app/conversations`: where an uploaded backfill lands (D19). `/app` (`dashboard`) is the ending after a no. */
    conversations: "https://vibecommit.ai/app/conversations",
    /**
     * One recorded session — the ending's link when the ingest 2xx carried a `conversation_id` (`DX D8`).
     * Verified by file: `vibecommit-web` `app/app/conversations/[id]/page.tsx` exists on `main`, and an
     * unknown or cross-tenant id is a 404 there (RLS), not a leak. Callers pass a UUID-shaped id only
     * (`post.ts` `readConversationId` guarantees it), and fall back to `commits` when there is none.
     */
    conversation: (id) => `https://vibecommit.ai/app/conversations/${id}`,
    /** CodeRabbit's page under Settings, Integrations: its By hand tab connects without a CodeRabbit API key. */
    codeRabbitIntegration: "https://vibecommit.ai/app/settings/integrations/coderabbit",
    /**
     * The public bundle that vendors the exact binary — `CR-111d`, D20, D64.
     *
     * ⚠ THE ONLY HONEST TRUST OFFER LEFT. D64 made `vibecommit-capture` PRIVATE
     * (MIT intact — the licence is the invariant, the visibility is not), so
     * linking this repo would be linking a 404 and claiming readable source would
     * be false. D20 keeps `claude-plugin` public non-negotiably.
     *
     * ⚠ AND THE SENTENCE BESIDE IT IS ONLY TRUE ONCE `CR-029e` LANDS. Measured at
     * `claude-plugin` `1349896`, `bin/` was vendored from `vibecommit-capture`
     * `8e772f1` — nine commits and eight tasks behind, with no `redact.js` at all.
     * `CR-029e` re-vendors it. Written as §10.2 draws it, with the dependency
     * disclosed in the PR rather than silently shipped.
     */
    pluginBundle: "https://github.com/Vibe-Commit/claude-plugin",
    /** The reconnect page `SYSTEM_MESSAGE.credentialRejectedFallback` points at. */
    install: "https://vibecommit.ai/install",
    terms: "https://www.vibecommit.ai/terms",
    privacy: "https://www.vibecommit.ai/privacy",
    /** Where a person adds a public SSH key to their GitHub account. */
    githubKeys: "https://github.com/settings/keys",
};
/**
 * PR-A T22a: the refusal block for the shared argument check (`src/args.ts`, plan 4.11 DX-2, D-ARGS).
 * ⚠ `acceptsWhy`, `fixLabel` and `unrecognizedWhat` are DRAFT wording (the plan's own draft for `connect --zzz`, and no exact
 * copy exists for the rest); they are listed as open copy questions. `nothingRead` is the plan's verbatim sentence.
 */
export const ARGS = {
    unrecognizedWhat: (shown, verb) => `${shown} is not something \`vibecommit ${verb}\` takes.`,
    /** FB2 (review finding 4): takes the routed help command (`channelCommand`), so a plugin-only machine is never sent to `vibecommit`. */
    acceptsWhy: (helpCommand) => `Its options are listed under \`${helpCommand}\`.`,
    didYouMean: (flag) => `Did you mean ${flag}?`,
    nothingRead: "Nothing was read and nothing was uploaded.",
    needsValueWhat: (flag) => `${flag} needs a value.`,
    /** DRAFT copy (open question): the fix line is `vibecommit <verb> --help`. */
    fixLabel: "See what it takes:",
    /** DRAFT copy (open question): the fix line is the corrected command (a did-you-mean), printed and never run. */
    fixLabelCorrected: "Or run:",
    helpCommand: (verb) => `vibecommit ${verb} --help`,
    /** DRAFT copy (open question). `names` is the registry's ids, joined by `orList` in `args.ts` (no list is hard-coded here). */
    agentIdsWhy: (names) => `The agent is one of ${names}.`,
};
//# sourceMappingURL=strings.js.map