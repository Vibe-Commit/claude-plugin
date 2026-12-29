/**
 * The `~/.vibecommit/` layout.
 *
 * One module so the fifteen tasks that build on this one do not each invent a
 * path. Every function takes `home` explicitly rather than calling `os.homedir()`
 * internally — the contract test runs the real binary against a temp HOME, and a
 * module that reads the real one cannot be tested without touching the
 * developer's own credentials.
 *
 * `CR-017d` added the repo to the binding key and hangs per-repo send state off
 * `stateDir` — see `sessionStatePath` and `SessionKey` below.
 *
 * @provenance vibecommit-schema 20260809150000_cr017a_repo_binding_key.sql — PK shape, mirrored
 * @provenance vibecommit-schema ingest_sessions.file_key — CHECK bound 1..128, retyped
 */
import { createHash } from "node:crypto";
import { closeSync, lstatSync, openSync, readSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, sep } from "node:path";
import { credentialSourceOf } from "./identity.js";
import { cloudFile, environmentOf, hasModeFile, machineDir, TOKEN_ACCOUNTS, usesLocalRoot } from "./mode.js";
import { physicalPath } from "./physical_path.js";
/**
 * Root of the client's own state. Never Claude Code's — see the plan's keychain note. ⛔ In local mode it is a folder of its own, so nothing recorded there can
 * be taken for the cloud's, and the other way round. What belongs to the computer in either mode is under `machineDir` (`mode.ts`).
 */
export function rootDir(home) {
    return usesLocalRoot(home) ? join(machineDir(home), "local") : machineDir(home);
}
/** `cloudFile`: local mode's own folder is unknown to an older client, so there the names stay. */
const signInFile = (home, name) => join(rootDir(home), !usesLocalRoot(home) && hasModeFile(home) ? cloudFile(name) : name);
/** The ingest credential envelope. Mode 0600, enforced on read (`credential.ts`). */
export function credentialsPath(home) {
    return signInFile(home, "credentials.json");
}
/** The per-project consent allow list. Consulted BEFORE any transcript read (D56 §D19). */
export function projectsPath(home) {
    return join(rootDir(home), "projects.json");
}
/**
 * Folder grants (any-folder capture, R3): a folder whose no-repo sessions may be captured under a `local:folder:` identity.
 * ⛔ A separate file from `projects.json` on purpose: that one is keyed by git common dir and enumerated as clones (`status`,
 * `machine_state`), and a folder in it would be listed as one. Keyed by the folder's REALPATH. Client-side only: never synced,
 * because the server holds no path and never refuses a `local:` slug. Absent file: no folder is granted.
 */
export function foldersPath(home) {
    return join(rootDir(home), "folders.json");
}
/**
 * The slug-keyed grant list — owners, repos, exclusions and refusals. Read next to
 * `projects.json` by `consent.ts`'s `isCaptureAllowed`, BEFORE any transcript read.
 */
export function grantsPath(home) {
    return join(rootDir(home), "grants.json");
}
/** The lock of whoever changes `grants.json`, `projects.json` or `folders.json` (`choices_lock.ts`). */
export function choicesLockPath(home) {
    return join(rootDir(home), "choices.lock");
}
/**
 * The scoped line-hash keys the server issued to ONE upload identity (`line_keys.ts`): the account and the server it signed in to, so another account, another token or another server
 * never reads them. ⛔ **THEY ARE KEY MATERIAL**: a private folder, mode 0600 files, written whole and atomically, and read only when the folder and the file are safe.
 */
export function lineKeysDir(home) {
    return join(rootDir(home), "line-keys");
}
export function lineKeysPath(home, identity) {
    return join(lineKeysDir(home), `${identity}.json`);
}
/** The repositories this identity's hooks found without a key (an owner-covered clone), to be named in its next grants read (`line_keys.ts`). */
export function lineKeysWantedPath(home, identity) {
    return join(lineKeysDir(home), `${identity}.wanted.json`);
}
/** How many times the user has turned a repository off or removed it (`grants_apply.ts`): a grants reply whose request began before the latest is not applied. */
export function localRevocationPath(home) {
    return join(stateDir(home), "local-revocation-at");
}
/** The last grants epoch applied for each upload identity (`grants_apply.ts`): epochs are the server's per account, so they are compared only within one. */
export function grantsEpochsPath(home) {
    return join(stateDir(home), "grants-epochs.json");
}
/** The shas an identity observed in the last 14 days, one bounded file (`commit_outbox.ts`). */
export function commitObservedPath(home, identity) {
    return join(stateDir(home), "commit-observed", `${identity}.json`);
}
/** One empty file per (identity, session, repository) whose main stream sent an `x-checkout-key` (`line_keys.ts`): the later `none` is owed only to these. */
export function checkoutKeySentDir(home) {
    return join(stateDir(home), "checkout-key-sent");
}
/** The name of the outbox that an older client knows. */
export const OUTBOX = "commit-outbox";
/**
 * Observations waiting to be sent (`commit_outbox.ts`). ⛔ Under another name on a computer that has been in local mode, as the sign-in (`cloudFile`): a worker of an
 * older client that is only just starting at the switch finds nothing allowed, and throws away every one that it finds.
 */
export const outboxRoot = (home) => join(stateDir(home), !usesLocalRoot(home) && hasModeFile(home) ? cloudFile(OUTBOX) : OUTBOX);
/** One file each, under this account's identity. */
export function commitOutboxDir(home, identity) {
    return join(outboxRoot(home), identity);
}
/**
 * What the SERVER told this machine about the account, and the refusals a hook saw (slice 2, S4). ⛔ A separate file
 * from `grants.json` on purpose: hooks write this one and never write `grants.json`, which takes a lock that a hook must
 * never wait for (`choices_lock.ts`). Written whole and atomically; read by `consent.ts`'s `isCaptureAllowed` next to `grants.json`.
 */
export const savedAccountPath = (home) => join(rootDir(home), "grants-account.json");
/** ⛔ The list of the sign-in this process uses. A token has a file of its own: what its account has turned off says nothing about the saved sign-in's. */
export function grantsAccountPath(home) {
    const source = credentialSourceOf(environmentOf(home) ?? {});
    return source === "file" ? savedAccountPath(home) : join(rootDir(home), TOKEN_ACCOUNTS, `${source.replace("env:", "")}.json`);
}
/**
 * Credentials `g` made and then removed from this machine whose revoke did not reach the server (slice 2, S4, R3-11): the next CLI
 * verb retries each one. ⛔ **It holds a bearer token**, because a self-revoke is made with the credential itself and the local
 * credential file was deleted. Mode 0600 like `credentials.json`, written atomically, CLI-only, and a row leaves it the moment the
 * server says there is nothing left to revoke.
 */
export function pendingRevokePath(home) {
    return join(rootDir(home), "pending-revoke.json");
}
/**
 * prc1 S5: the cross-process lock every WRITE of the pending-revoke record takes (`pending_revoke.ts`'s `withRecordLock`). Beside the
 * record, in the same 0700 folder. A read never takes it: the record is replaced by an atomic rename, so a reader sees a whole file.
 */
export function pendingRevokeLockPath(home) {
    return join(rootDir(home), "pending-revoke.lock");
}
/**
 * The HUMAN lane's signed-in session — `CR-084d`. Mode 0600, enforced on read by
 * the same `readSecretFile` the ingest credential goes through.
 *
 * A SECOND FILE and not a second field in `credentials.json`, deliberately. The
 * two hold different privilege classes on different lanes: `credentials.json`
 * holds the machine's opaque ingest credential and is read by every hook, and
 * this holds a user-principal refresh token read only by interactive verbs. One
 * file would mean the hook path opens the more powerful secret on every turn for
 * no reason, and `VIBECOMMIT_TOKEN` (which overrides the ingest credential and
 * nothing else) would acquire a meaning it does not have.
 */
export function sessionPath(home) {
    return signInFile(home, "session.json");
}
/**
 * 0.17.3 (D-1, P6 spec): which of this client's own secret files `path` is, or null for any other path (session.json included: no block
 * names it). THE FIXED TABLE the credential blocks choose a fix command from: a `chmod` is never built from a path, and a path not here
 * gets a block with no command, never the credentials.json one. Exact equality with this module's own paths, so a file of the same name
 * anywhere else is not in the table.
 */
export function secretFileOf(path) {
    const home = dirname(dirname(path));
    if (path === credentialsPath(home))
        return "credentials";
    if (path === pendingRevokePath(home))
        return "pending-revoke";
    return null;
}
/**
 * Client state, the `systemMessage` states' once-per-key markers included.
 */
export function stateDir(home) {
    return join(rootDir(home), "state");
}
/**
 * What this machine knows ABOUT its credentials, keyed by fingerprint — `R10`.
 *
 * A SIDECAR and not extra keys in `credentials.json`: hooks learn things about a credential (the
 * server's expiry header) and must never rewrite the secret file, because a hook holding the old
 * token could race a re-auth and write it back. `credentials.json` stays `{ token }`.
 */
export function credentialMetaPath(home) {
    return join(stateDir(home), "credential-meta.json");
}
/** Marks that the one-time "existing grants now cover more" notice was shown, or made unnecessary by a fresh `connect` (D33). */
export function commitScopeNoticePath(home) {
    return join(stateDir(home), "commit-scope-notice.json");
}
/** The number of the last sign-in that STARTED on this machine (`oauth/session.ts`, `beginSignIn`). */
export function signInAttemptPath(home) {
    return join(stateDir(home), "sign-in-attempt.json");
}
/** Which account this machine's queued uploads belong to (`upload_account.ts`). */
export function uploadAccountPath(home) {
    return join(stateDir(home), "upload-account.json");
}
/** One empty file per call a Cursor chat is about to make (`cursor_calls.ts`). */
export function cursorCallsDir(home) {
    return join(stateDir(home), "cursor", "calls");
}
/** One empty file per main Cursor chat (`cursor_calls.ts`). */
export function cursorMainDir(home) {
    return join(stateDir(home), "cursor", "main");
}
/** The update nudge's 24-hour cache of what `GET /client/latest` said — `13A`. */
export function updateCheckPath(home) {
    return join(stateDir(home), "update-check.json");
}
/**
 * Once-per-session marker for a `systemMessage` state.
 *
 * Keyed on `(session, state)` and NOT on the transcript file: `ER23` keys client
 * state per file, which would fire the same message once for `main` and once for
 * every `subagents/agent-*.jsonl` in the same session.
 */
export function sessionNoticePath(home, sessionId, state) {
    return join(stateDir(home), "notices", sanitise(sessionId), `${sanitise(state)}.json`);
}
/**
 * Once-per-`(machine, day)` marker — `CR-234d`, state 5 ("this machine's credential ends …", decision 12A).
 *
 * The fact is about the MACHINE, not a session or a repo: `PreCompact` mints a new
 * `session_id` mid-task, and a repo key would repeat the warning once per checkout. `key` is the state name
 * plus the credential's fingerprint, so replacing the credential re-arms it (the new one has a new end date).
 * `day` is a UTC `YYYY-MM-DD` supplied by the caller, never read from a local clock here.
 */
export function machineDayNoticePath(home, day, key) {
    return join(stateDir(home), "notices", "machine-day", sanitise(day), `${sanitise(key)}.json`);
}
/**
 * Once-per-`(machine, account epoch)` marker — slice 2, notice state 10 ("your account grants N repositories not captured on this
 * machine yet"). The epoch is the server's version of the user's grants, so the message is spoken again only when the grants
 * changed; a repeat per session or per day would nag about the same unchanged gap. `epoch` is a non-negative integer, `key` the state.
 */
export function machineEpochNoticePath(home, epoch, key) {
    return join(stateDir(home), "notices", "machine-epoch", sanitise(String(epoch)), `${sanitise(key)}.json`);
}
/**
 * Once-per-CLONE marker — 0.7.0, notices 6-8 and the `SessionStart` install record (eng review D4 · A).
 *
 * `cloneKey` is `src/hooks/session_start.ts`'s `cloneKey`: the git common dir PLUS the clone's oldest HEAD
 * reflog entry, so a fresh clone at a path that used to hold another one is a different clone and gets its own
 * notice and its own install. It is hashed here for the reason `repoDigest` hashes a repo key — `sanitise`
 * truncates, and two deep checkouts sharing a prefix would otherwise share a marker.
 *
 * `clone/<digest>/<state>.json` is a third depth under `notices/`, apart from `<session>/<state>.json`,
 * `repo-day/…` and `machine-day/…`, so no session id can resolve onto one. `state` of `installed` is the
 * install record, which is not a notice and is kept beside them on purpose.
 */
export function cloneMarkerPath(home, cloneKey, state) {
    return join(stateDir(home), "notices", "clone", repoDigest(cloneKey), `${sanitise(state)}.json`);
}
/**
 * Per-`(repo, session)` send state — `CR-018`'s offset ledger, backlog and
 * terminal stop, keyed by `CR-017d`.
 *
 * **Returns null when there is no repo identity, and that is the fix.** D58: *"The
 * server key gains repo; the client offset state did not, so a `prefix_sha256`
 * resync would duplicate repo 1's turns into repo 2."* Keyed on the session alone
 * this file was machine-wide, so one Claude Code session whose `cwd` moved between
 * two repos read and wrote the same offsets for both. A caller with no repo must
 * therefore get NO path at all rather than a shared bucket — a placeholder key is
 * the bleed with an extra step (D72's "required from day one", mirrored).
 *
 * The repo is a SHA-256 digest and not the sanitised path: `sanitise` truncates at
 * 128 characters, and two work trees sharing a long prefix would land in one
 * directory — a silent collision at exactly the boundary being defended.
 *
 * Still one file per session rather than one per `(session, file)`, because `seq`
 * is monotonic per SESSION across the main transcript and every sub-agent's, so
 * splitting the store would split the counter that has to stay single.
 */
export function sessionStatePath(home, key) {
    const dir = repoSessionsDir(home, key.repoKey);
    if (dir === null)
        return null;
    return join(dir, `${sanitise(key.sessionId)}.json`);
}
/**
 * Every session file for ONE repo — the directory `sessionStatePath` writes into.
 *
 * `status` needs this and a hook does not: a hook is handed a `session_id` on
 * stdin, but `vibecommit status` is interactive and has none, so the only way it
 * can answer "when did this repo last send?" is to look at every session under
 * the repo (`CR-021`). Exposed rather than duplicated so there is still exactly
 * one place that knows the layout, and the digest stays private.
 *
 * Null on no repo, for the same reason `sessionStatePath` is: there is no
 * repo-less bucket, and a caller with no repo has nothing to scan.
 */
export function repoSessionsDir(home, repoKey) {
    if (repoKey === "")
        return null;
    return join(stateDir(home), "sessions", repoDigest(repoKey));
}
/**
 * ⛔ The directory that holds per-SESSION state which is not any one repo's: the session's target record
 * (`session_targets.ts`) and the digest → work-tree notes.
 *
 * Under `state/notices/` and NOT beside the repo digests, and not a new `state/` entry, on purpose: two suites pin entry-name
 * sets (`study-contract.test.ts` pins `state/` to `notices` and `sessions`; `agent-registry.test.ts` counts the entries of
 * `state/sessions/` as repo digests, and the study harness binds both). `notices/` is already a mixed namespace
 * (`machine-day`, `machine-epoch`, `clone`, `repo-day`, one directory per session id) that nothing enumerates. None of the
 * files here has a `.json` suffix, so no scan that reads `*.json` can mistake one for a repo's session state.
 */
export function targetsDir(home) {
    return targetsDirIn(stateDir(home));
}
export const targetsDirIn = (state) => join(state, "notices", "_session-targets");
/** Where every repo's `<digest>/` state directory lives. */
export function sessionsRoot(home) {
    return join(stateDir(home), "sessions");
}
/** One session's target record: scan cursors, resolved roots, targets, undecided names. Not a `.json` (see `targetsDir`). */
export function sessionTargetsPath(home, sessionId) {
    return join(targetsDir(home), `${sanitise(sessionId)}.targets`);
}
/**
 * U3 — a session's FIRING LOG: one line per hook that ended a turn, appended by the hook and replayed by the upload worker
 * (`firing.ts`). Beside the session's target record, never under a repo digest: a firing belongs to the SESSION, and the repos it
 * touches are named inside the line. `.firings.jsonl` is not `.json`, for the reason the whole directory is (`targetsDir`).
 */
export function sessionFiringsPath(home, sessionId) {
    return join(targetsDir(home), `${sanitise(sessionId)}.firings.jsonl`);
}
/** U3 — the worker's progress through `sessionFiringsPath`, written only under the session's writer lock. */
export function sessionFiringsCursorPath(home, sessionId) {
    return join(targetsDir(home), `${sanitise(sessionId)}.firings.cursor`);
}
/** One thing that is kept about a Pi session (`agents/pi_held.ts`), beside its target record. */
export function piFactPath(home, sessionId, fact) {
    return join(targetsDir(home), `${sanitise(sessionId)}.pi-${fact}`);
}
/** U5 — the machine-wide upload worker's lock for ONE identity (`identity.ts`). Beside the session records; neither a `.targets` nor a `.json`; the status file is `.status` for the same reason. */
export function uploaderLockPath(home, identity) {
    return join(targetsDir(home), `uploader.${identity.slice(0, 32)}.lock`);
}
/** U5 — what the worker reports about itself, for `status` and the hook's notices: counts and classes, never a body, a path or a credential. */
export function uploaderStatusPath(home, identity) {
    return join(targetsDir(home), `uploader.${identity.slice(0, 32)}.status`);
}
/** The idle drain's bytes per minute over the last hour, for ONE identity (`drain.ts`, the hourly cap). Written only by the worker holding that identity's lock. */
export function uploaderDrainHourPath(home, identity) {
    return join(targetsDir(home), `uploader.${identity.slice(0, 32)}.drain`);
}
/**
 * U3 — `<repo digest>/<session>.live`: the HOOK-only liveness stamp (`firing.ts`). Beside the session's state file, with an extension
 * that is neither `.json` nor `.jsonl`, so no scan of state files (`lastSendForRepo`, `stuckForRepo`) takes it for a session.
 * Null on no repo, for the reason `sessionStatePath` is.
 */
export function sessionLivePath(home, key) {
    const dir = repoSessionsDir(home, key.repoKey);
    if (dir === null)
        return null;
    return join(dir, `${sanitise(key.sessionId)}.live`);
}
/** Which work tree a state digest names — written by `spool.ts` when a commit is spooled. Null for no repo key. */
export function repoKeyNotePath(home, repoKey) {
    if (repoKey === "")
        return null;
    return join(targetsDir(home), `${repoDigest(repoKey)}.repo`);
}
/** The digest a work tree's state directory is named by (`repoSessionsDir`). Exposed for the spool-evidence reader. */
export function repoKeyDigest(repoKey) {
    return repoDigest(repoKey);
}
/** The stem every file of one session is named by (`<stem>.json`, `.spool.jsonl`, …). */
export function sessionFileStem(sessionId) {
    return sanitise(sessionId);
}
/** A fixed-length, collision-free filename component for a work-tree path. */
function repoDigest(repoKey) {
    return createHash("sha256").update(repoKey).digest("hex").slice(0, 32);
}
/**
 * Where Claude Code writes transcripts.
 *
 * `CLAUDE_CONFIG_DIR` is honoured because Claude Code honours it; hard-coding
 * `~/.claude` would silently capture nothing for anyone who relocated it.
 */
export function transcriptRoot(home, env) {
    const configured = env.CLAUDE_CONFIG_DIR;
    const root = configured !== undefined && configured.trim() !== ""
        ? configured.trim()
        : join(home, ".claude");
    return join(root, "projects");
}
/**
 * Where Codex CLI writes transcripts — `CR-183`, D164.
 *
 * BESIDE `transcriptRoot` rather than inside it, because the two roots are two
 * facts about two products: `CODEX_HOME ?? ~/.codex` plus `sessions`, against
 * `CLAUDE_CONFIG_DIR ?? ~/.claude` plus `projects`. Folding them into one
 * function taking a discriminant would make the union below read as a branch on
 * a flag rather than as an enumeration of the registry, which is the property
 * the confinement check depends on.
 *
 * ⚠ **The env var is honoured on the same evidence the Claude one is: because
 * the product honours it.** Hard-coding `~/.codex` would silently capture
 * nothing for anyone who relocated it.
 */
export function codexTranscriptRoot(home, env) {
    const configured = env.CODEX_HOME;
    const root = configured !== undefined && configured.trim() !== ""
        ? configured.trim()
        : join(home, ".codex");
    return join(root, "sessions");
}
/**
 * Where Cursor writes transcripts — `CR-193`, D177 §2.
 *
 * ⛔ **`projects`, and NOT the `agent-transcripts` directory D177 §2 names —
 * because that root IS NOT EXPRESSIBLE HERE, and the reason is measured rather
 * than argued.**
 *
 * One conversation's transcript lives at
 * `~/.cursor/projects/<munged>/agent-transcripts/<cid>/<cid>.jsonl`, where
 * `<munged>` is the WORKSPACE fsPath with every non-alphanumeric run collapsed
 * to `-`. A `transcriptRoot` member is handed `home` and `env` and nothing else,
 * and `<munged>` is derivable from neither: this machine already carries two of
 * them, `Users-acohan-Documents-VibeCommit` and `empty-window`.
 *
 * ⚠ **And the obvious rescue — derive it from the consented project key — is
 * measured WRONG, not merely awkward.** `resolveProjectKey` is
 * `git rev-parse --show-toplevel`, and the workspace that produced the D177 §10
 * corpus, `/Users/acohan/Documents/VibeCommit`, is **not a git repository at
 * all**. The repository that IS one sits a directory below it, so its project
 * key munges to that workspace's name with the child directory appended — a
 * name with no directory under `projects/` — and a project-key-derived root
 * would refuse the one real transcript there is. (That is the same shape as the
 * parent-folder sessions any-folder capture now reads: a session launched in a
 * folder above its repos has no single repo whose key could name its transcript's
 * directory. The boundary therefore stays registry-computed and can only refuse;
 * WHICH repos or folder a session's bytes go to is `session_targets`' decision,
 * made after this confinement, never an input to it.)
 *
 * ⇒ ⛔ **The interior shape is enforced by `isCursorTranscript` instead**, which
 * runs AFTER the registry-computed boundary and can only refuse. Read that
 * function's docblock for what this changes about D177 §2's stated reason: it
 * inverts it.
 *
 * ⚠ **No environment override, and that is an absence rather than an
 * oversight.** `CLAUDE_CONFIG_DIR` and `CODEX_HOME` are honoured because those
 * products honour them. No Cursor equivalent has been measured, and inventing
 * one would be a configuration surface this client reads and nothing writes.
 */
export function cursorTranscriptRoot(home) {
    return join(home, ".cursor", "projects");
}
/**
 * The one child of a Cursor workspace directory that holds transcripts.
 *
 * Its three measured siblings are `agent-tools/` (scraped web content),
 * `canvases/` (a React/TypeScript scratch project, `node_modules` and all) and
 * `mcps/` (per-server tool schemas). D177 §2.
 */
const CURSOR_TRANSCRIPTS_DIR = "agent-transcripts";
/**
 * ⛔ **THE `.jsonl` GATE — `CR-193`, D177 §2**, which supersedes `CR-183`'s
 * exclusion of `transcriptExtension`.
 *
 * The lane's file gate: `transport: "ndjson"` says every member appends NDJSON
 * to a file, and `.jsonl` is what that file is called. Confinement answers
 * *"may this path be read at all"*; this answers *"is this a transcript"*, and
 * the two are different questions — a root can be exactly right and still
 * contain files that are not transcripts.
 *
 * ⚠ **`root` is unused HERE and is a parameter of the member, because Cursor's
 * answer needs it.** Under Claude's and Codex's roots every file is a
 * transcript, so the suffix is the whole test; under Cursor's it is not.
 *
 * ⚠ **No `realpath`, deliberately, and only here.** A symlink whose name ends
 * `.jsonl` and whose target does not is a real shape, and `isCursorTranscript`
 * resolves for exactly that reason — but under these two roots there is nothing
 * to point at: every file under them is a transcript already. Paying two
 * syscalls per hook to defend a set with no members is the cost this note exists
 * to decline.
 */
export function isTranscriptFile(_root, path) {
    return path.endsWith(TRANSCRIPT_SUFFIX);
}
/**
 * The lane's gate PLUS the interior shape Cursor's root cannot declare —
 * `CR-193`, D177 §2.
 *
 * ⛔ **AND THIS IS WHERE D177 §2's STATED REASON INVERTS. Say it in these
 * words, because the polarity is the whole point.** §2 records that the ROOT is
 * what excludes the 32 KB scraped-web-content `.txt`, and that the gate
 * therefore ships as fail-closed defence with **no corpus witness** —
 * `agent-tools/` being a SIBLING of `agent-transcripts/`. That is true of the
 * root §2 names. It is **false of the root that is expressible** (see
 * `cursorTranscriptRoot`): rooted at `projects`, `find -type f` returns **113
 * files, exactly 1 of them the transcript** — 66 `.json`, 34 `.ts`, 8 `.md`,
 * 3 extensionless, 1 `.txt`. ⇒ ⛔ **the gate has 112 corpus witnesses and IS
 * what excludes the `.txt`.** It is not defence in depth here; it is the
 * mechanism.
 *
 * ⚠ **THOSE FIGURES ARE A CORRECTION.** This docblock first said 112/111. The
 * total was summed from a per-extension HISTOGRAM rather than read from
 * `find … | wc -l`, and the histogram's own `.jsonl` row was dropped in the
 * addition — `feedback_bounded_output_is_not_a_count`, on the very measurement
 * that motivates this function. Re-measured three ways that must agree:
 * `-type f` = 113, `-name '*.jsonl'` = 1, `-not -name '*.jsonl'` = 112.
 *
 * ⛔ **The segment test is what puts D177 §2's boundary back.** A `.jsonl`
 * anywhere under `projects` would otherwise be admitted for upload, and
 * `agent-tools/` is precisely where Cursor spills whatever the agent
 * downloaded. Requiring `<root>/<workspace>/agent-transcripts/…` reconstructs
 * the root §2 asked for, as a narrowing applied AFTER the registry-computed
 * boundary — so it can only refuse, never widen (D177 §7's direction test).
 *
 * ⚠ **`M0.3` measured ZERO non-`.jsonl` files INSIDE `agent-transcripts/`** (the
 * whole directory holds one file). So the suffix half of this test still has no
 * witness under the segment half, and absence from a corpus is not absence from
 * the product — `D172 §2`'s `notebook_path` reasoning, unchanged.
 *
 * ⛔ **Resolved, because the segment names are the thing being trusted.**
 * `isInside` already resolves both sides, so a path claiming to be under this
 * root cannot be outside it; what a string test would still miss is a symlink
 * INSIDE the root — `…/agent-transcripts/x.jsonl` pointing at
 * `…/agent-tools/scrape.txt`, which passes confinement on the real path and
 * passes a naive segment test on the claimed one. `isInside` is reused rather
 * than re-implemented (`CR-183`); the resolution below exists only to locate the
 * segments within it.
 */
export function isCursorTranscript(root, path) {
    if (!isInside(root, path))
        return false;
    // C71 (3): the one resolver.
    const realRoot = physicalPath(root, "fail");
    const realPath = physicalPath(path, "fail");
    if (realRoot === null || realPath === null)
        return false;
    if (!realPath.endsWith(TRANSCRIPT_SUFFIX))
        return false;
    const segments = realPath.slice(realRoot.length + 1).split(sep);
    // `<workspace>` / `agent-transcripts` / at least one thing under it.
    return segments.length >= 3 && segments[1] === CURSOR_TRANSCRIPTS_DIR;
}
/** Where Antigravity and its three apps keep everything (D236). ⛔ Sign-in files too: `isAntigravityTranscript` is what makes this a safe root. */
export function antigravityRoot(home) {
    return join(home, ".gemini");
}
/** The terminal's folder, the desktop app's and the IDE's, each with a `brain/` of its own. */
export const ANTIGRAVITY_APPS = ["antigravity-cli", "antigravity", "antigravity-ide"];
const ANTIGRAVITY_LOG = [".system_generated", "logs", "transcript_full.jsonl"];
const CONVERSATION_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
/** `<app>/brain/<id>/.system_generated/logs/transcript_full.jsonl`, or null for an id that is not one: it can come from a file, and it goes into a path. */
export function antigravityTranscript(appDir, id) {
    return CONVERSATION_ID.test(id) ? join(appDir, "brain", id, ...ANTIGRAVITY_LOG) : null;
}
/** The conversation a path of that shape belongs to: its folder's name. Every such file has the same name of its own. */
export function antigravityConversationOf(path) {
    const segments = path.split(sep).slice(-5);
    const id = segments[1] ?? "";
    return segments[0] === "brain" && CONVERSATION_ID.test(id) && ANTIGRAVITY_LOG.every((name, i) => segments[i + 2] === name) ? id : null;
}
/**
 * Is `path` a transcript under `~/.gemini`? ⛔ One exact shape, on the RESOLVED path: that folder also holds sign-in files, settings and whatever a
 * conversation saved, and none of them may be opened.
 */
export function isAntigravityTranscript(root, path) {
    if (!isInside(root, path))
        return false;
    const realRoot = physicalPath(root, "fail");
    const realPath = physicalPath(path, "fail");
    if (realRoot === null || realPath === null || antigravityConversationOf(realPath) === null)
        return false;
    const segments = realPath.slice(realRoot.length + 1).split(sep);
    return segments.length === 6 && ANTIGRAVITY_APPS.includes(segments[0] ?? "");
}
/**
 * A folder one of Pi's environment variables names, or null. Pi expands a leading `~` itself, and resolves a relative path in whatever folder it
 * runs in, which nothing here can know: such a value counts as not set.
 */
export function piFolder(home, value) {
    const path = value === "~" ? home : value?.startsWith("~/") === true ? join(home, value.slice(2)) : (value ?? "");
    return isAbsolute(path) ? path : null;
}
/** Pi's own folder: `~/.pi/agent`, or where `PI_CODING_AGENT_DIR` moved it. Its sign-in files are directly in it, one level above the sessions. */
export function piAgentDir(home, env) {
    return piFolder(home, env.PI_CODING_AGENT_DIR) ?? join(home, ".pi", "agent");
}
/** The folder `PI_CODING_AGENT_SESSION_DIR` names, or null. Every project's sessions lie directly in it, without a folder per project. */
export function piFlatSessions(home, env) {
    return piFolder(home, env.PI_CODING_AGENT_SESSION_DIR);
}
export function piTranscriptRoot(home, env) {
    return piFlatSessions(home, env) ?? join(piAgentDir(home, env), "sessions");
}
/** `<when it began>_<session id>.jsonl`. An id somebody chose (`pi --session-id`) can be the same in two projects, so only Pi's own form counts. */
const PI_FILE = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z_([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.jsonl$/;
/** The session id in a Pi session file's name, or null when the name is not one Pi gives. */
export function piSessionOf(path) {
    return PI_FILE.exec(basename(path))?.[1] ?? null;
}
/**
 * Is `path` one of Pi's sessions? By its name, and by where it lies once links are resolved: in a folder `--<project>--` of the store, or directly in the
 * store when the environment moved it.
 */
export function isPiTranscript(root, path) {
    if (!isInside(root, path))
        return false;
    const realRoot = physicalPath(root, "fail");
    const realPath = physicalPath(path, "fail");
    if (realRoot === null || realPath === null || piSessionOf(realPath) === null)
        return false;
    const segments = realPath.slice(realRoot.length + 1).split(sep);
    return segments.length === 1 || (segments.length === 2 && /^--.*--$/.test(segments[0] ?? ""));
}
/**
 * Where Claude Code writes DELEGATED work — `CR-124`, D76.
 *
 * `<dir>/<session-id>/subagents/`, beside `<dir>/<session-id>.jsonl`. Derived
 * from `transcript_path` because there is no environment variable for it and
 * the hook is never handed one: the session id is the transcript's own basename.
 *
 * Measured on this machine rather than read from documentation — and the
 * measurement carries a trap. The directory holds an `agent-<id>.meta.json`
 * sidecar beside every `agent-<id>.jsonl`, **636 of each**, exactly 1:1. A
 * `agent-*` glob would therefore double every upload and send metadata as if it
 * were transcript content. The caller globs `agent-*.jsonl`.
 *
 * Returns null for a path that is not a `.jsonl`, rather than inventing a
 * directory next to something that was never a transcript.
 */
export function subagentsDir(transcriptPath) {
    if (!transcriptPath.endsWith(TRANSCRIPT_SUFFIX))
        return null;
    return join(transcriptPath.slice(0, -TRANSCRIPT_SUFFIX.length), "subagents");
}
const TRANSCRIPT_SUFFIX = ".jsonl";
/**
 * The `file_key` a sub-agent transcript travels under: its basename, minus
 * `.jsonl`.
 *
 * From the FILENAME, deliberately. Every record inside also carries `agentId`,
 * but reading a value out of a file to name that file is analysis this client is
 * not licensed to do (D60 §D6 / §D1a) and does not need.
 *
 * Null when the key would breach the server's 1..128 bound
 * (`ingest_sessions.file_key`'s CHECK, `CR-008`): a delta the server 400s is
 * classed `never` and would advance the offset past bytes it never stored.
 * Longest key measured on this machine is 49 characters, so this is a bound
 * being respected rather than one being hit.
 */
export function subagentFileKey(fileName) {
    if (!fileName.startsWith("agent-") || !fileName.endsWith(TRANSCRIPT_SUFFIX))
        return null;
    const key = fileName.slice(0, -TRANSCRIPT_SUFFIX.length);
    return key.length >= 1 && key.length <= 128 ? key : null;
}
/**
 * The `file_key` an ANNOUNCED sub-agent transcript travels under — `CR-196`,
 * D177 §9. ⛔ **`agent-<childId>`, SYNTHESIZED HERE, CLIENT-SIDE.**
 *
 * ## ⛔ Why this sits BESIDE `subagentFileKey` and not inside it
 *
 * They are opposite jobs on opposite layouts, and one function doing both would
 * be strictly worse at each:
 *
 *   `subagentFileKey`  a FILTER. Claude's `subagents/` directory is globbed, so
 *                      the caller sees `agent-<id>.jsonl`, `agent-<id>.meta.json`
 *                      and anything else that is in there — and the prefix test
 *                      is what REFUSES the sidecar and `main.jsonl`. Relaxing it
 *                      to "mint a prefix if one is missing" would make the
 *                      discover path accept every one of those.
 *   this               a CONSTRUCTOR. Cursor's children are `<childId>.jsonl`
 *                      with **no prefix at all**, and the path was HANDED over
 *                      rather than found, so there is nothing to filter — the
 *                      only question is what to call the stream.
 *
 * ## ⛔ The key stays FILENAME-derived, which is what keeps D60 §D6 intact
 *
 * `<childId>` is the announced path's BASENAME. It is not read out of any
 * record inside the file, so *"do not read a value out of a file to name that
 * file"* still holds — the same rule `subagentFileKey`'s own docblock states
 * about `agentId`. What arrives on stdin is a PATH; this reads its name.
 *
 * ## ⛔ WIDENING `ingest_sessions.file_key` WAS CONSIDERED AND DECLINED (D177 §9)
 *
 * Five independent layers refuse a bare `<childId>`, and a DB-only widening
 * would not have worked at all: `subagentFileKey`'s own prefix test, `post.ts`'s
 * `FileKey` type, `cr008`'s CHECK (whose C5/C6/C7 cells pin more than the CHECK
 * line shows), the server's family check — where a 400 classes `never`, advances
 * the offset and stamps a PERMANENT gap — and the health classifier, which
 * would silently reclassify every sub-agent stream as a MAIN stream. Synthesis
 * touches none of them: no migration, no production deploy.
 *
 * ## The prefix is added UNCONDITIONALLY, and that is what makes it injective
 *
 * A child literally named `agent-x.jsonl` becomes `agent-agent-x`, which is
 * ugly and is the only answer that cannot collide: `x` → `agent-x` and
 * `agent-x` → `agent-agent-x` stay distinct, where "prefix only if missing"
 * maps both onto `agent-x` — two streams sharing one offset ledger.
 *
 * An Antigravity child's file has the same name as every other conversation's, so its
 * `<childId>` is the conversation FOLDER's name, still taken from the path alone.
 *
 * Null when the key would breach the server's 1..128 bound, exactly as
 * `subagentFileKey` is, and null for an empty `<childId>`: a bare `agent-` is
 * REJECTED by `cr008`'s CHECK (`like 'agent-_%'`), and its C5 cell pins that.
 */
export function announcedSubagentFileKey(path) {
    if (!path.endsWith(TRANSCRIPT_SUFFIX))
        return null;
    const childId = antigravityConversationOf(path) ?? basename(path, TRANSCRIPT_SUFFIX);
    if (childId === "")
        return null;
    const key = `agent-${childId}`;
    return key.length <= 128 ? key : null;
}
/**
 * Is this a Codex thread id as a CHILD stream's key and its parent's session id carry it: a whole LOWERCASE UUID? The server's join
 * (mcp #254) matches `agent-<childId>` only in this form, so an uppercase or partial id would travel and never fold.
 *
 * Checked character by character, not with a regex: it also runs on `parent_thread_id`, a value read out of a record, and no regex
 * runs over record text outside the files the C68 battery probes.
 */
export function isCodexFoldId(value) {
    if (value.length !== 36)
        return false;
    for (let i = 0; i < value.length; i += 1) {
        const c = value.charCodeAt(i);
        const ok = i === 8 || i === 13 || i === 18 || i === 23 ? c === 0x2d : (c >= 0x30 && c <= 0x39) || (c >= 0x61 && c <= 0x66);
        if (!ok)
            return false;
    }
    return true;
}
/** How much of a Codex rollout's first line is read: P11's bound. Every local rollout's first line measured under 23 KB (1,046). */
export const CODEX_LINE_ONE_MAX_BYTES = 64 * 1024;
/**
 * ⛔ **D60 §D6 EXCEPTION 2 (P11, 2026-12-04): the session a Codex SUB-AGENT's rollout travels under.**
 *
 * Exception 1 is backfill's folder check (`firstRecordedCwd`: one top-level `cwd`). This is the second value this client reads out
 * of a transcript to decide where its bytes go, and it is bounded the same way:
 *
 *   - **What is read:** the FIRST LINE only, at most `CODEX_LINE_ONE_MAX_BYTES`. No newline inside the bound, malformed JSON, or a
 *     `type` other than `session_meta` is `unreadable`, and its callers skip the rollout: it is never uploaded under its own id.
 *   - **What is kept:** `payload.thread_source` and `payload.parent_thread_id`, and nothing else from the record.
 *   - **What it decides:** only the SESSION the child travels under. The child's own stream key stays filename-derived
 *     (`agent-<childId>`, `codexThreadIdOf`), as the rule for every other stream key in this file says.
 *   - **Who checks the rest:** the caller (`agents/codex_children.ts`) requires the parent to be a root thread Codex's own index lists
 *     in the same `CODEX_HOME`, and never the child itself. The server folds the child only into a turn whose own records name it.
 *   - **When:** after the consent check and the admission rules of the path that reads it (backfill: after the yes).
 */
export function parseCodexLineOne(line) {
    let record;
    try {
        record = JSON.parse(line);
    }
    catch {
        return { kind: "unreadable", why: "malformed" };
    }
    if (record === null || typeof record !== "object" || Array.isArray(record))
        return { kind: "unreadable", why: "malformed" };
    const { type, payload } = record;
    if (type !== "session_meta" || payload === null || typeof payload !== "object" || Array.isArray(payload)) {
        return { kind: "unreadable", why: "not-session-meta" };
    }
    const { thread_source: source, parent_thread_id: parent } = payload;
    if (source !== "subagent")
        return { kind: "root" };
    return typeof parent === "string" && isCodexFoldId(parent) ? { kind: "child", parentId: parent } : { kind: "orphan" };
}
/** The packed copy (`<path>.zst`) of the Codex session at `path`, when that is all there is of it. Its name, size and date: nothing is opened. */
export function packedCopyOf(path) {
    if (!basename(path).startsWith("rollout-") || !path.endsWith(TRANSCRIPT_SUFFIX))
        return null;
    try {
        if (lstatSync(path, { throwIfNoEntry: false }) !== undefined)
            return null;
        const packed = lstatSync(`${path}.zst`, { throwIfNoEntry: false });
        return packed?.isFile() === true ? { path: `${path}.zst`, size: packed.size, mtimeMs: packed.mtimeMs } : null;
    }
    catch {
        return null;
    }
}
/** `parseCodexLineOne` over the first line of `bytes`, the beginning of a rollout, under the bound. */
export function codexLineOneIn(bytes) {
    const end = bytes.subarray(0, CODEX_LINE_ONE_MAX_BYTES).indexOf(0x0a);
    return end < 0 ? { kind: "unreadable", why: "no-line" } : parseCodexLineOne(bytes.subarray(0, end).toString("utf8"));
}
/** `parseCodexLineOne` over the file's first line, read under the bound. The caller has already confined `path`. */
export function readCodexLineOne(path) {
    let fd;
    try {
        fd = openSync(path, "r");
        const buf = Buffer.alloc(CODEX_LINE_ONE_MAX_BYTES);
        let filled = 0;
        while (filled < buf.length) {
            const n = readSync(fd, buf, filled, buf.length - filled, filled);
            if (n === 0)
                break;
            const newline = buf.subarray(filled, filled + n).indexOf(0x0a);
            filled += n;
            if (newline >= 0)
                break;
        }
        return codexLineOneIn(buf.subarray(0, filled));
    }
    catch {
        return { kind: "unreadable", why: "io" };
    }
    finally {
        if (fd !== undefined) {
            try {
                closeSync(fd);
            }
            catch {
                // A read-only descriptor that will not close is not a second finding.
            }
        }
    }
}
/**
 * Is `candidate` really inside `root`?
 *
 * `/cso` finding 1 (2026-08-09), HIGH. `transcript_path` arrives on hook stdin
 * and was read and uploaded verbatim under the user's ingest credential, with no
 * check that it was a transcript at all. Anything that could put a hook
 * definition in front of Claude Code could therefore point the client at
 * `~/.ssh/id_rsa` and have it shipped off the machine — and the hook contract's
 * exit-0 silence meant nothing would show on any stream. The silence that makes
 * the hook safe for the developer's turn is what made that quiet.
 *
 * `realpathSync` on BOTH sides, so a symlink cannot walk out of the root: a
 * string prefix test on the unresolved path is exactly the check that misses
 * `~/.claude/projects/x -> /etc`. A missing path resolves to "outside", because
 * a transcript we cannot resolve is not one we should read.
 */
export function isInside(root, candidate) {
    let realRoot;
    let realCandidate;
    try {
        // C70: physical resolution (`..` after a link is the link target's parent), missing = outside, as `realpathSync` threw.
        const rootPath = physicalPath(root, "fail");
        // A session that Codex packed is where its packed copy is.
        const candidatePath = physicalPath(candidate, "fail") ?? physicalPath(packedCopyOf(candidate)?.path ?? candidate, "fail");
        if (rootPath === null || candidatePath === null)
            return false;
        realRoot = rootPath;
        realCandidate = candidatePath;
    }
    catch {
        return false;
    }
    return realCandidate === realRoot || realCandidate.startsWith(realRoot + sep);
}
/**
 * Is `candidate` inside ANY of `roots`? — `CR-183`, D164 §5.
 *
 * ⛔ **A WRAPPER, and `isInside` above is byte-unchanged.** The union is a
 * second agent's root being added to the SET the check runs over; it is not a
 * loosening of what "inside" means, and rewriting the resolved-path comparison
 * to take a list would have put the `/cso` finding-1 remediation back on the
 * table for a change that is about membership.
 *
 * ⛔ **`roots` comes from the REGISTRY. It must never be derived from input.**
 * A caller that built this list out of anything on hook stdin would have handed
 * the confinement boundary to the value the boundary exists to constrain.
 *
 * Empty `roots` refuses everything, which is the right direction: no known root
 * means nothing is known to be inside one.
 */
export function isInsideAny(roots, candidate) {
    return roots.some((root) => isInside(root, candidate));
}
/**
 * Where agents save plans when the plan is not in the repository: Claude Code's `<config>/plans` (its `plansDirectory` setting only takes a folder inside
 * the project, which is in tree already) and Cursor's `~/.cursor/plans`. We know of none for Codex or Antigravity: what they plan is in the transcript.
 * A transcript is given both, whichever agent wrote it, because one agent often builds from another's plan (`redactSpan` leaves Codex out, and says why).
 *
 * Each config folder is listed as written and as its links resolve (a `~/.claude` linked to a dotfiles folder). The `plans` folder itself is never
 * resolved: `isPlanFile` refuses one that is a link. A `CLAUDE_CONFIG_DIR` that is relative or holds `..` gives no plan folder.
 */
export function planFolders(home, env) {
    const configured = env.CLAUDE_CONFIG_DIR?.trim() ?? "";
    const roots = [configured !== "" ? configured : join(home, ".claude"), join(home, ".cursor")].filter(isPlainAbsolute);
    return [...new Set(roots.flatMap((root) => [root, realFolder(root) ?? root]).map((root) => join(root, "plans")))];
}
/** Where the kernel says `folder` is, or null when it isn't there. */
function realFolder(folder) {
    try {
        return realpathSync.native(folder);
    }
    catch {
        return null;
    }
}
const isPlainAbsolute = (path) => isAbsolute(path) && !path.split(sep).includes("..");
/**
 * Is `candidate` a plan: an existing, regular `.md` file sitting directly in a plan folder, NAMED by its path there? Decided by the path as written, never by
 * where links lead: a file reached another way, a link in the folder, a plan folder that is a link, a path with `..` and a file that is gone are not plans.
 */
export function isPlanFile(folders, candidate) {
    if (!candidate.endsWith(".md") || !isPlainAbsolute(candidate) || !folders.includes(dirname(candidate)))
        return false;
    try {
        return lstatSync(dirname(candidate)).isDirectory() && lstatSync(candidate).isFile();
    }
    catch {
        return false;
    }
}
/**
 * Reduce an untrusted id to a filename component.
 *
 * `session_id` arrives on hook stdin and is attacker-influenced in the sense that
 * matters here: it reaches `path.join`. Whitelisting is the only safe direction —
 * a blacklist of `..` and `/` misses NUL, backslash on Windows, and the empty
 * string, each of which resolves somewhere other than intended.
 */
function sanitise(value) {
    const cleaned = value.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 128);
    return cleaned === "" || /^\.+$/.test(cleaned) ? "_" : cleaned;
}
/**
 * ⛔ **WHERE EACH AGENT'S HOOK CONFIG LIVES — `CR-195`/U4b, D205.**
 *
 * A sibling set to the `*TranscriptRoot` functions above, and separate from them
 * on purpose: those name where an agent WRITES transcripts, and these name the
 * one file `connect` WRITES INTO. Same home, same env, different question — and
 * conflating them would put an install-time write behind the confinement
 * boundary's reasoning, where it does not belong.
 *
 * ⚠ **The env vars are honoured on exactly the evidence the transcript roots
 * cite: because the product honours them.** `CLAUDE_CONFIG_DIR` relocates the
 * whole `~/.claude` tree, settings included, and `CODEX_HOME` relocates
 * `~/.codex` — MEASURED for Codex rather than assumed, since every probe in this
 * unit drove a real `codex` through a throwaway `CODEX_HOME` and it read the
 * `hooks.json` there. Hard-coding either would write a file the agent never
 * reads, which is the silent no-op this whole unit exists to delete.
 *
 * ⛔ **No Cursor equivalent, for the reason `cursorTranscriptRoot` gives:** none
 * has been measured, and inventing one is a configuration surface this client
 * would read and nothing would write.
 */
export function claudeSettingsPath(home, env) {
    const configured = env.CLAUDE_CONFIG_DIR;
    const root = configured !== undefined && configured.trim() !== ""
        ? configured.trim()
        : join(home, ".claude");
    return join(root, "settings.json");
}
/**
 * Codex's thread index — `D11 · A`, eng review D2, Open Question 6.
 *
 * ⛔ **EXACTLY `state_5.sqlite`, and no glob.** Measured by VS on 2026-10-24: every
 * column `scan` selects is in upstream's first `threads` migration (rust-v0.93.0)
 * and none was ever dropped, but the FILE NAME carries a schema generation —
 * `state_5` first ships in rust-v0.131.0, and from there bumps are
 * non-destructive. A different `state_N` is therefore a store this client has not
 * been checked against, and the adapter reports it rather than reading it.
 *
 * Beside `codexTranscriptRoot` and not under it, for the same reason the root
 * sits beside Claude's: `CODEX_HOME ?? ~/.codex` is one product's fact, and the
 * sessions directory is a child of it, not a parent.
 */
export function codexIndexDir(home, env) {
    const configured = env.CODEX_HOME;
    return configured !== undefined && configured.trim() !== ""
        ? configured.trim()
        : join(home, ".codex");
}
/** The one index file name the Codex adapter accepts. See `codexIndexDir`. */
export const CODEX_INDEX_FILE = "state_5.sqlite";
/**
 * Claude Code's own config file, whose `projects` map keys every folder it has
 * been run in — `scan`'s second skip signal.
 *
 * `CLAUDE_CONFIG_DIR` is honoured as the other Claude paths honour it. ⚠ **That
 * location is CARRIED, not measured**: the default `~/.claude.json` is the one
 * this machine has. If a relocated config lives elsewhere the signal simply does
 * not fire, which is the direction that skips less rather than more.
 *
 * ⚠ **The file holds far more than the map**
 * (account and onboarding state), which is why its one reader takes the map's
 * KEYS and nothing else, and never prints a parse error: Node 22's `JSON.parse`
 * message quotes the text it choked on.
 */
export function claudeConfigPath(home, env) {
    const configured = env.CLAUDE_CONFIG_DIR;
    return configured !== undefined && configured.trim() !== ""
        ? join(configured.trim(), ".claude.json")
        : join(home, ".claude.json");
}
export function codexHooksPath(home, env) {
    const configured = env.CODEX_HOME;
    const root = configured !== undefined && configured.trim() !== ""
        ? configured.trim()
        : join(home, ".codex");
    return join(root, "hooks.json");
}
export function cursorHooksPath(home) {
    return join(home, ".cursor", "hooks.json");
}
/** The file Antigravity's documentation names for hooks that run in every project. */
export function antigravityHooksPath(home) {
    return join(antigravityRoot(home), "config", "hooks.json");
}
/** The add-on `connect` puts into Pi. The folder `extensions` may not exist yet. */
export function piAddonPath(home, env) {
    return join(piAgentDir(home, env), "extensions", "vibecommit.js");
}
//# sourceMappingURL=paths.js.map