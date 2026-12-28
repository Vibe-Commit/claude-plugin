/**
 * The stable error codes — one per CONDITION, not per call site (0.7.0, PR 7).
 *
 * An agent that drives `vibecommit` keys on the code, not on the sentence: the sentence is copy and
 * may be reworded, the code is a contract. So the rules are the rules of a contract:
 *
 *   - **A shipped code is never renamed or reused for another condition.** A retired code stays in
 *     this table, marked `retired`, so the docs page still explains it.
 *   - **Adding a code is additive; changing one is a contract change** and goes in the release
 *     paragraph (L12).
 *   - **Names the state, not the verb**, and never "you": `^[A-Z][A-Z0-9_]{2,31}$`. A verb prefix is
 *     used only where the condition exists in one verb (`FINALIZE_SEVERAL_RECENT`).
 *   - **Two conditions with different fixes get two codes**, even when they print the same sentence;
 *     one condition reached from several verbs is one code (`NOT_A_REPO`).
 *   - **No exit code lives here.** A code names the condition; the exit stays the verb's own and the
 *     README's per-verb exit lists stay the contract (VQ, Q8).
 *
 * `test/error-codes.golden.txt` lists every code and its summary; the docs page copies it. This file
 * imports nothing, so `term.ts` (the renderer) and `json.ts` can both use it.
 */
/**
 * Declared as a literal so `ErrorCode` is a union of the keys and the compiler finds every
 * `kind: "bad"` block that has no (or a misspelt) code.
 */
export const ERROR_CODES = {
    // — the process —
    INTERNAL_ERROR: { summary: "VibeCommit stopped on an unexpected error." },
    NODE_TOO_OLD: { summary: "The Node runtime is older than this version supports." },
    UNKNOWN_COMMAND: { summary: "The first argument is not a vibecommit command." },
    UNRECOGNIZED_ARGUMENT: { summary: "An argument the command does not take." },
    ARGUMENT_NEEDS_VALUE: { summary: "An argument that needs a value was given without one." },
    // — the repository and the machine —
    NOT_A_REPO: { summary: "The command was run outside a git work tree." },
    NOT_CONNECTED: { summary: "This repository is not allowed to be captured." },
    NO_CREDENTIAL: { summary: "This machine has no ingest credential." },
    MODE_FILE_UNUSABLE: { summary: "The file that says whether this computer is in local mode is missing or damaged, or other users can change it." },
    LOCAL_PACKAGE_UNUSABLE: { summary: "The package that keeps sessions on this computer is missing, does not work, or did not confirm a change." },
    STATE_FOLDER_UNWRITABLE: { summary: "VibeCommit cannot write to its own folder." },
    GRANTS_UNREADABLE: { summary: "The grants file exists but cannot be read, so capture is stopped." },
    // Both retired: where nobody can be asked, running the command is the yes (`terminal.ts`). Released versions still print them.
    CONSENT_NEEDS_TTY: { summary: "Consent needs a person at a terminal.", retired: true },
    BACKFILL_NEEDS_TTY: { summary: "Backfill asks a question that needs a person at a terminal.", retired: true },
    OFF_NEEDS_REPO: { summary: "`off` was run outside a repository." },
    // DRAFT copy (CLI UX PR-B, T15): the summary line is not verbatim in the plan.
    OFF_OWNER_NEEDS_PICKER: { summary: "`off` was given a whole owner, which is removed in the picker.", retired: true },
    // — credentials —
    CREDENTIAL_IN_ARGV: { summary: "A credential was passed as a command-line argument." },
    CREDENTIAL_EMPTY: { summary: "No credential was given to `auth`." },
    CREDENTIAL_NOT_INGEST: { summary: "The credential given to `auth` is not an ingest credential." },
    STORED_CREDENTIAL_NOT_INGEST: { summary: "The credential stored for this machine is not an ingest credential." },
    CREDENTIAL_FILE_INSECURE: { summary: "The credential file is readable by other accounts." },
    CREDENTIAL_FILE_UNREADABLE: { summary: "The credential file could not be read." },
    // DRAFT copy (CLI UX PR-C, T10 B4): the folder cannot be written, so nothing is minted.
    CREDENTIAL_FOLDER_UNWRITABLE: { summary: "The folder that holds the credential cannot be written to." },
    // DRAFT copy (0.17.4 r1 rv174-2; P6 named the code): ~/.vibecommit cannot be read, so finalize cannot read this repository's consent.
    CREDENTIAL_FOLDER_UNREADABLE: { summary: "The folder that holds this machine's consent files cannot be read." },
    // DRAFT copy (CLI UX PR-C prc1, S3): the pending-revoke record is refused or at its cap, so no credential is made.
    PENDING_REVOKE_UNREADABLE: { summary: "The record of credentials waiting to be revoked could not be read." },
    PENDING_REVOKE_FULL: { summary: "This machine already has the maximum number of credentials waiting to be revoked." },
    PENDING_REVOKE_BUSY: { summary: "The record of credentials waiting to be revoked is in use by another command." },
    CREDENTIAL_REJECTED: { summary: "The server no longer accepts this machine's credential." },
    // capture 0.17.6 (P6 ruled IN, P7 FINAL): the condition is an unanswered first check of the new credential; "workspace" is the retired word.
    WORKSPACE_UNCONFIRMED: { summary: "A new credential could not be confirmed with the server." },
    // — signing in —
    NOT_SIGNED_IN: { summary: "This machine has never signed in." },
    SIGNIN_ENDED: { summary: "This machine's sign-in has ended, or is too old for the command." },
    SIGNIN_BUSY: { summary: "Another command is renewing this machine's sign-in." },
    SIGNIN_SERVICE_NOT_FOUND: { summary: "The sign-in service could not be found." },
    SIGNIN_DENIED: { summary: "Sign-in was declined." },
    SIGNIN_TIMED_OUT: { summary: "Sign-in did not finish in time." },
    SIGNIN_CLIENT_REFUSED: { summary: "The sign-in service refused this client." },
    SIGNIN_UNREACHABLE: { summary: "The sign-in service could not be reached." },
    SIGNIN_ANSWER_UNUSABLE: { summary: "The sign-in service answered in a way this version cannot use." },
    SIGNIN_CODE_NEEDS_TTY: { summary: "Sign-in by code needs a terminal." },
    SIGNIN_CODE_UNSUPPORTED: { summary: "The server does not offer sign-in by code." },
    SIGNIN_CODE_REFUSED: { summary: "The service refused to start a sign-in by code." },
    SIGNIN_CODE_INVALID: { summary: "The service no longer recognises the sign-in code." },
    SIGNIN_CODE_DISABLED: { summary: "Sign-in by code is turned off for the account." },
    SIGNIN_RATE_LIMITED: { summary: "Too many sign-in attempts from this network." },
    SIGNIN_NO_WAY_IN: { summary: "No SSH key matched, and this machine has no browser to sign in with." },
    SIGNIN_WRONG_ACCOUNT: { summary: "GitHub signed in a different account than the one asked for." },
    SIGNIN_ACCOUNT_UNSUPPORTED: { summary: "The server can't sign in an account that is named with `--github`." },
    SIGNIN_ACCOUNT_DISABLED: { summary: "The account can't sign in to VibeCommit." },
    AUTH_FLAGS_CONFLICT: { summary: "Two `auth` flags that cannot be combined were given." },
    CONNECT_ARGS_CONFLICT: { summary: "`connect` was given arguments that cannot be combined." },
    // capture 0.17.6 (P6 ruled IN, P7 FINAL): sign-in by code raises it too, and the fresh-probe arm's credential was created and then refused.
    MINT_FAILED: { summary: "No usable credential was created." },
    // P7 ruling (2026-11-22): "organization", not the retired "workspace" (0.17.6: WORKSPACE_UNCONFIRMED's summary follows it too).
    MINT_NOT_A_MEMBER: { summary: "The signed-in account is not a member of the organization." },
    MACHINE_REVOKED: { summary: "This machine was revoked: its uploads stopped at once, and its reading stops within 15 minutes." },
    MACHINE_NOT_FOUND: { summary: "Nothing signed in to the account has that ID or name." },
    MACHINE_AMBIGUOUS: { summary: "More than one machine has that name or short ID." },
    MACHINE_OWN_KEY: { summary: "A machine asked to lift the block on its own SSH key." },
    MINT_RATE_LIMITED: { summary: "Too many credential requests; the service asked to wait." },
    // — review bots (`integrations`) —
    INTEGRATIONS_UNAVAILABLE: { summary: "Review integrations aren't available for this organization yet.", retired: true },
    INTEGRATION_NOT_ADMIN: { summary: "The signed-in person is not an admin of the repository on GitHub." },
    INTEGRATION_REPO_PUBLIC: { summary: "A public repository can't be connected to a review bot.", retired: true },
    INTEGRATION_REPO_NOT_READY: { summary: "The repository isn't covered by the GitHub App, or is under another GitHub account now." },
    INTEGRATION_ACCOUNTS_DIFFER: { summary: "The repositories of one CodeRabbit connection belong to more than one GitHub account." },
    INTEGRATION_GITHUB_DOWN: { summary: "GitHub could not confirm that the person is an admin of the repository." },
    INTEGRATION_STEP_FAILED: { summary: "A step of connecting a review bot failed after the connection was made." },
    INTEGRATION_NOT_CONNECTED: { summary: "No review bot connection matches, or the person may not change it." },
    GH_UNAVAILABLE: { summary: "The GitHub command line is missing, or too old to write an Agents secret." },
    GH_NO_ADMIN_ACCOUNT: { summary: "No GitHub account that gh is signed in to is an admin of the repository." },
    CODERABBIT_KEY_ACCOUNT: { summary: "The CodeRabbit API key isn't confirmed to be for the repositories' GitHub account." },
    CODERABBIT_KEY_NEEDED: { summary: "CodeRabbit's API key was needed and CODERABBIT_API_KEY was not set." },
    CODERABBIT_FAILED: { summary: "CodeRabbit did not take the connection." },
    // — the command on PATH —
    PATH_COMMAND_FOREIGN: { summary: "Another program owns the `vibecommit` command." },
    PATH_COMMAND_ABSENT: { summary: "The `vibecommit` command is not on PATH." },
    // — finalize and delivery —
    FINALIZE_NEEDS_TARGET: { summary: "`finalize` was given no session to close." },
    FINALIZE_BAD_SESSION_ID: { summary: "The value given is not a session id." },
    FINALIZE_NO_RECENT_SESSION: { summary: "No session in this repository delivered anything recently." },
    FINALIZE_SEVERAL_RECENT: { summary: "More than one recent session; one must be named." },
    FINALIZE_UNKNOWN_SESSION: { summary: "This repository has no captured session with that id." },
    FINALIZE_TRANSCRIPT_MISSING: { summary: "The transcript for the session could not be found." },
    FINALIZE_AMBIGUOUS_SESSION: { summary: "More than one Codex transcript has that session id." },
    FINALIZE_OTHER_ACCOUNT: { summary: "The session was recorded under another account than the one signed in." },
    FINALIZE_STILL_WRITING: { summary: "The session's transcript changed a moment ago." },
    FINALIZE_SUBAGENT_HELD: { summary: "A sub-agent's work could not be read or sent, so the session was not closed." },
    FINALIZE_LOCAL_SESSION: { summary: "The session, or the one it was copied from, may be from local mode, so it stays on this computer." },
    FINALIZE_REFUSED: { summary: "The server declined to close the session on this attempt." },
    DELIVERY_FAILED: { summary: "The session could not be delivered; nothing was closed." },
    INGEST_URL_UNAVAILABLE: { summary: "The ingest address from the environment is unusable." },
    // — why and report —
    RECORD_SERVICE_UNREACHABLE: { summary: "The record service could not be reached." },
    RECORD_SERVICE_ERROR: { summary: "The record service could not answer." },
    RECORD_ANSWER_UNREADABLE: { summary: "The record service answered in a way this version cannot read." },
    WHY_NEEDS_FILE_AND_LINE: { summary: "`why` needs a file and a line number." },
    // — read (PR-a, the file lane). DRAFT copy. —
    READ_NEEDS_CONVERSATION: { summary: "`read` was given no conversation." },
    READ_INVALID_ARGUMENT: { summary: "An argument is not in a shape `read` accepts." },
    READ_NOT_FOUND: { summary: "No conversation that can be read has that value." },
    READ_RATE_LIMITED: { summary: "Reads are rate limited past what one run waits; the pages read so far are kept for the next run." },
    READ_TIME_LIMIT: { summary: "The read reached its run-time limit; the pages read so far are kept for the next run." },
    READ_CONVERSATION_CHANGED: { summary: "The conversation was renumbered while it was read." },
    READ_WRITE_FAILED: { summary: "The conversation file could not be written." },
    READ_NO_WORKSPACE: { summary: "`read` was run in the home folder outside a repository." },
    READ_FOLDER_IS_LINK: { summary: "The conversation folder is a link, or not a folder." },
    READ_FOLDER_NOT_IGNORED: { summary: "git would not ignore the conversation file." },
    RESUME_INVALID_ARGUMENT: { summary: "An argument is not in a shape `resume` accepts." },
    RESUME_NOTHING_RECORDED: { summary: "There is no recorded session to continue here, or every recent one is still running." },
    RESUME_REPOSITORY_UNKNOWN: { summary: "The repository's name could not be looked up, so no session was chosen." },
    RESUME_NO_AGENT: { summary: "The agent to continue in is not on this machine, did not start, or ended with an error." },
    // — erase —
    ERASE_NEEDS_CONVERSATION: { summary: "`erase` was given no conversation." },
    ERASE_NOT_FOUND: { summary: "No session that this account can erase has that ID." },
    ERASE_NOT_ALLOWED: { summary: "The session belongs to a team, and only its owners and admins can erase it." },
    // 0.18.0: retired. `why` reads `git log -L` now, so no path raises this; the code is never reused (the contract header).
    BLAME_FAILED: { summary: "`git blame` could not attribute the line.", retired: true },
    LINE_HISTORY_FAILED: { summary: "git could not read the history of the lines named." },
    RECORD_RATE_LIMITED: { summary: "The record service asked to wait before the next lookup." },
    // T16: retired. The window has a default now, so no path raises this; the code is never reused (the contract header).
    REPORT_NEEDS_SINCE: { summary: "`report` needs a start date.", retired: true },
    REPORT_SINCE_UNREADABLE: { summary: "The start date could not be read." },
    REPORT_REF_UNNAMEABLE: { summary: "`report` needs a ref it can name." },
    REPORT_REACHABILITY_UNKNOWN: { summary: "Whether a captured commit is reachable could not be determined." },
    SHALLOW_CLONE: { summary: "The clone is shallow, so the answer cannot be trusted." },
    CLIENT_TOO_OLD: { summary: "The server sent an answer this version is too old to show." },
};
/** What is printed after the code, without the scheme (Alexander, "Code line before the fix"). */
export const ERROR_DOCS_PATH = "vibecommit.ai/docs/errors";
/** The anchor on the docs page: `#` plus the code, lowercased, underscores as hyphens. */
export function errorAnchor(code) {
    return `#${code.toLowerCase().replaceAll("_", "-")}`;
}
/** The one muted line under a block's why paragraphs: `NOT_A_REPO · vibecommit.ai/docs/errors#not-a-repo`. */
export function errorCodeLine(code) {
    return `${code} · ${ERROR_DOCS_PATH}${errorAnchor(code)}`;
}
//# sourceMappingURL=error_codes.js.map