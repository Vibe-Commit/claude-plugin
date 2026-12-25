/**
 * The `codex-cli` dialect — `CR-183`, D164.
 *
 * ⚠ **DATA, described here; the readers land in later tasks of this wave.** What
 * this entry does today is put Codex's transcript root into the confinement
 * union and give `connect` a truthful answer about having no locator. The
 * scrubber it names is `CR-185`'s. Its delegated-transcript mechanism is
 * `parent-link` (2026-12-04): sub-agent threads are found by their first line's
 * parent id (`codex_children.ts`; see `DelegatedTranscripts`).
 *
 * ⛔ **Every number and mechanism below is CARRIED FROM THE TASK BRIEF, not
 * measured by this task.** They are recorded as the brief stated them so a later
 * reader can check them against the product rather than against this file.
 */
import { readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join } from "node:path";
import { CODEX_INDEX_FILE, codexHooksPath, codexIndexDir, codexTranscriptRoot, isInside, isTranscriptFile, } from "../paths.js";
import { envValue } from "./evidence.js";
import { readEntries, sessionFile, subdirectories } from "./session_listing.js";
import { topLevelTimestampMs } from "./types.js";
/**
 * `SessionEnd` is the tight one — 3 s registered, 2.2 s client.
 *
 * That cap is why `CR-182`'s gap-stamp reserve exists at all: at 2200 ms a slow
 * send routinely consumed the whole budget and the honest hole went unrecorded,
 * which is the one outcome D56 §D8 says this client may not produce.
 */
const CODEX_SESSION_END_REGISTERED_MS = 3_000;
const CODEX_SESSION_END_CLIENT_MS = 2_200;
/** `Stop` and `PreCompact` are registered far wider — 30 s, client 8 s. */
const CODEX_TURN_REGISTERED_MS = 30_000;
const CODEX_TURN_CLIENT_MS = 8_000;
/**
 * `SessionStart` takes the turn clocks, with no fast path of its own.
 *
 * ⛔ **A logged shortcut** — gstack-shortcut(dec-e650afbf), eng review D7 · B.
 * The ceiling: a hung `SessionStart` can hold a session's start up by as long as
 * the REGISTERED timeout (30 s here). Upgrade when a measurement or a user report
 * shows session-start delay, or before slice 2's grants fetch lands in this handler.
 */
const CODEX_SESSION_START_REGISTERED_MS = CODEX_TURN_REGISTERED_MS; // gstack-shortcut(dec-e650afbf)
const CODEX_SESSION_START_CLIENT_MS = CODEX_TURN_CLIENT_MS; // gstack-shortcut(dec-e650afbf)
/**
 * ⛔ **THE FOUR COLUMNS, AND NO OTHER — `D11 · A`, Alexander's approved read.**
 *
 * The thread index also holds `first_user_message`, `title`, `preview` and more,
 * which are CONTENT. Selecting one would turn a metadata read into a transcript
 * read, so the statement names exactly these four and `test/scan-codex-index.test.ts`
 * asserts the SQL carries nothing else. ⚠ **`archived` is not here either, on
 * purpose** (VQ, 2026-10-24): an archived thread's `rollout_path` is decided by
 * the admission below, and a fifth column would change the approved read surface.
 */
export const CODEX_INDEX_COLUMNS = ["cwd", "git_origin_url", "rollout_path", "created_at"];
/** The one statement the adapter runs against a thread row. */
export const CODEX_INDEX_SQL = `SELECT ${CODEX_INDEX_COLUMNS.join(", ")} FROM threads`;
/** How long a locked index is waited for before the adapter gives up (eng review D2). */
const CODEX_BUSY_TIMEOUT_MS = 1_000;
/**
 * `node:sqlite`, loaded here and nowhere else (the Antigravity adapter calls this), with ITS warning and only its
 * warning dropped — eng review D2 · A.
 *
 * Node 22 prints `ExperimentalWarning: SQLite is an experimental feature…` to
 * stderr the first time the module loads, which would land mid-screen in the
 * picker and breaks DESIGN.md §13's output rules. `process.emitWarning` is
 * wrapped for the duration of the one `require` and restored in a `finally`;
 * any OTHER warning, in that window or after it, still prints. Measured on
 * node 22.17.0.
 *
 * ⚠ **A `require` and not a dynamic `import()`**, so the whole adapter stays
 * synchronous like every other lister (`scan` is a chain of `execFileSync`
 * anyway) and the wrapped window is exactly the load, not a promise turn that
 * something else could emit a warning inside. Lazy: a machine with no Codex
 * never loads the module at all.
 */
export function loadSqlite() {
    const original = process.emitWarning;
    process.emitWarning = ((warning, ...rest) => {
        const type = typeof warning === "string" ? rest[0] : warning.name;
        const message = typeof warning === "string" ? warning : warning.message;
        if (type === "ExperimentalWarning" && message.startsWith("SQLite"))
            return;
        return original.call(process, warning, ...rest);
    });
    try {
        return createRequire(import.meta.url)("node:sqlite");
    }
    finally {
        process.emitWarning = original;
    }
}
/** Does the `threads` table carry all four columns? A bare name test, nothing deeper. */
function hasIndexColumns(db) {
    const present = new Set(db.prepare("PRAGMA table_info(threads)").all().map((c) => String(c.name)));
    return CODEX_INDEX_COLUMNS.every((column) => present.has(column));
}
/** A locked database is a different line from an unrecognised one. */
export function readFailure(err) {
    return /locked|busy/i.test(err instanceof Error ? err.message : "")
        ? "index locked"
        : "unreadable";
}
/**
 * Rollout files under `sessions/` that NO index row names — counted, never opened.
 *
 * Open Question 6's text, as VQ ruled (PR 1 ruling 5c): an index which cannot see a
 * session is a thing to REPORT, not to guess about. The walk lists directory entries — names
 * and file types, nothing else — and counts each regular `.jsonl`; a symlink is
 * not a file here (`Dirent.isFile` is false for it).
 *
 * Compared as REALPATHS on both sides, because the index stores the path Codex
 * wrote and the walk builds its own from `home`; a symlinked home would otherwise
 * make every rollout look unindexed. A row whose rollout has gone cannot be
 * resolved and names nothing, which is correct: it is not on disk to be matched.
 */
function countUnindexed(root, rolloutPaths) {
    const named = new Set();
    for (const path of rolloutPaths) {
        try {
            named.add(realpathSync(path));
        }
        catch {
            // Gone from disk: it names no file that the walk could find.
        }
    }
    let base;
    try {
        base = realpathSync(root);
    }
    catch {
        return 0;
    }
    let count = 0;
    const visit = (dir) => {
        let entries;
        try {
            entries = readEntries(dir);
        }
        catch {
            return;
        }
        for (const entry of entries ?? []) {
            const path = join(dir, entry.name);
            if (entry.isDirectory())
                visit(path);
            else if (entry.isFile() && entry.name.endsWith(".jsonl") && !named.has(path))
                count += 1;
        }
    };
    visit(base);
    return count;
}
/**
 * Codex's sessions, from its thread index — `D11 · A`, eng review D2, `scan`.
 *
 * Codex keeps rollouts DATE-keyed (`sessions/YYYY/MM/DD/`), so a folder walk
 * cannot say which repo one belongs to; its `threads` table can, because it
 * records the real `cwd`. That row is the whole reason this adapter exists and
 * the reason a Codex row is never ambiguous.
 *
 * ## ⛔ What is read, and how
 *
 *   - **exactly `state_5.sqlite`**, and any other `state_N` is `unrecognised
 *     index` (Open Question 6; see `codexIndexDir`).
 *   - **`readOnly`, never `immutable`.** Codex keeps everything since its last
 *     checkpoint in the `-wal` file (on the author's machine, every thread since
 *     Sep 30), and an `immutable` open ignores it.
 *   - **the four columns only** (`CODEX_INDEX_SQL`), after a `PRAGMA table_info`
 *     check, and a 1000 ms busy timeout. Any failure is this agent's
 *     `unreadable` answer, so the other two agents' rows are untouched.
 *
 * ## ⛔ The rollout file is `lstat`ed, never opened
 *
 * A row is admitted only if its `rollout_path` lies under the sessions root and
 * is a regular file there. That is also what decides an ARCHIVED thread, whose
 * rollout is not under `sessions/`. The row's `git_origin_url` is carried but is
 * not the slug source: the scan names a repo from the CLONE (`resolveRepoSlug`),
 * so there is one normalisation and not two.
 */
function codexSessionSource(home, env) {
    const read = readCodexIndex(home, env);
    if (read.kind === "unreadable")
        return read;
    const root = codexTranscriptRoot(home, env);
    if (read.kind === "absent")
        return { kind: "rows", rows: [], unindexed: read.countUnindexed ? countUnindexed(root, []) : 0 };
    const rows = [];
    for (const { cwd, origin, rollout, createdSec } of read.rows) {
        if (!isInside(root, rollout) || !isTranscriptFile(root, rollout))
            continue;
        const session = sessionFile(rollout);
        if (session === null)
            continue;
        rows.push({
            cwd,
            origin,
            // `created_at` is whole SECONDS (measured), the rest of this client's
            // times are milliseconds.
            session: createdSec === null ? session : { ...session, startedMs: createdSec * 1000 },
        });
    }
    // Every path an index row names counts as INDEXED, admitted or not: an archived thread's rollout
    // is not "missing from the index", it is simply not capturable (`D11 · A`).
    return { kind: "rows", rows, unindexed: countUnindexed(root, read.rows.map((row) => row.rollout)) };
}
/**
 * Codex's thread index, read the one approved way (`D11 · A`): exactly `state_5.sqlite`, `readOnly`, the four columns after a
 * `PRAGMA table_info` check, a 1000 ms busy timeout. Rows without a string `cwd` and `rollout_path` are dropped. Shared by `scan`
 * (`codexSessionSource`) and the sub-agent finder (`codex_children.ts`), so there is one reader of the index and one surface.
 */
export function readCodexIndex(home, env) {
    const dir = codexIndexDir(home, env);
    const file = join(dir, CODEX_INDEX_FILE);
    let present;
    try {
        present = readdirSync(dir);
    }
    catch (err) {
        const code = err.code;
        return code === "ENOENT" || code === "ENOTDIR"
            ? { kind: "absent", countUnindexed: false }
            : { kind: "unreadable", reason: "unreadable" };
    }
    if (!present.includes(CODEX_INDEX_FILE)) {
        // A Codex that keeps its index under another generation's name is a store
        // this client was not checked against. One with no index at all has simply
        // never recorded a thread — and its rollouts, if any, are all unindexed.
        return present.some((name) => /^state_\d+\.sqlite$/.test(name))
            ? { kind: "unreadable", reason: "unrecognised index" }
            : { kind: "absent", countUnindexed: true };
    }
    let sqlite;
    try {
        sqlite = loadSqlite();
    }
    catch {
        return { kind: "unreadable", reason: "unreadable" };
    }
    let db = null;
    try {
        // ⚠ `readOnly` stops THIS CODE writing the index and does not stop SQLite creating its own
        // `-wal`/`-shm` files beside it, which any reader of a WAL database whose writer has closed does
        // (measured by VQ on node 22.17, PR 1 F1). Nothing is written to `state_5.sqlite` itself.
        db = new sqlite.DatabaseSync(file, { readOnly: true });
        db.exec(`PRAGMA busy_timeout = ${CODEX_BUSY_TIMEOUT_MS}`);
        if (!hasIndexColumns(db))
            return { kind: "unreadable", reason: "unrecognised index" };
        const rows = [];
        for (const row of db.prepare(CODEX_INDEX_SQL).all()) {
            const { cwd, git_origin_url: origin, rollout_path: rollout, created_at: created } = row;
            if (typeof cwd !== "string" || typeof rollout !== "string")
                continue;
            rows.push({ cwd, origin: typeof origin === "string" ? origin : null, rollout, createdSec: typeof created === "number" ? created : null });
        }
        return { kind: "rows", rows };
    }
    catch (err) {
        return { kind: "unreadable", reason: readFailure(err) };
    }
    finally {
        try {
            db?.close();
        }
        catch {
            // Closing a read-only handle that failed to open is not a second finding.
        }
    }
}
/**
 * A Codex thread id: what Codex's hook reports as `session_id`, and the trailing UUID of the rollout's file name,
 * `rollout-<timestamp>-<thread id>.jsonl` (measured). Anchored: the WHOLE string must be one.
 */
export const CODEX_THREAD_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** The thread id a rollout's file name ends with, or null. One reading, shared by `backfill` (its offset ledger) and `finalize` (its lookup). */
export function codexThreadIdOf(path) {
    const match = /([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(basename(path, ".jsonl"));
    return match === null ? null : match[1];
}
/** More than one rollout under the sessions root carries the thread id `finalize --session` named: it never picks one (P11, 0.17.8). */
export class AmbiguousCodexSession extends Error {
    sessionId;
    count;
    constructor(sessionId, count) {
        super(`${count} Codex rollouts carry the thread id ${sessionId}`);
        this.sessionId = sessionId;
        this.count = count;
        this.name = "AmbiguousCodexSession";
    }
}
/**
 * THE ROLLOUT `finalize --session <thread id>` CLOSES — 0.17.8 (P11's pins, O1 11-29).
 *
 * `finalize` looked for `<root>/<folder>/<id>.jsonl` under every agent's root, and a Codex rollout is never there: it is DATE-keyed,
 * `sessions/YYYY/MM/DD/rollout-<timestamp>-<thread id>.jsonl`, so no Codex session could be closed by id. This finds it, and only it:
 *
 *   - ⛔ **THE ID FIRST, before any path is built.** An agent can be prompted to run `finalize`, so the id is untrusted: anything that is
 *     not one whole Codex thread id (`CODEX_THREAD_ID`) finds nothing — no `..`, no separator, no glob character ever reaches a path.
 *   - **Under `codexTranscriptRoot` only** (`CODEX_HOME ?? ~/.codex`, plus `sessions`), three levels of REAL directories (a symlinked
 *     directory is not one: `subdirectories`), REGULAR files only (a symlinked rollout is not one: `Dirent.isFile`), named
 *     `rollout-…-<id>.jsonl` with `codexThreadIdOf` giving exactly the id, and `isInside` the root on realpaths.
 *   - ⛔ **More than one: `AmbiguousCodexSession`, never a pick.**
 *
 * Directory entries are listed; no rollout is opened here. A store that cannot be listed finds nothing (`finalize` then says the transcript
 * is missing). The caller still applies the registry's `admitsTranscript` and `finalize`'s still-writing check to the file returned.
 */
export function findCodexRollout(home, env, sessionId, 
/** The directory listing: a test seam, so a cell can show that a refused id lists nothing and that the realpath check refuses. */
listing = { subdirectories, readEntries }) {
    if (!CODEX_THREAD_ID.test(sessionId))
        return null;
    const root = codexTranscriptRoot(home, env);
    const suffix = `-${sessionId}.jsonl`;
    const found = [];
    try {
        for (const year of listing.subdirectories(root)) {
            for (const month of listing.subdirectories(year.path)) {
                for (const day of listing.subdirectories(month.path)) {
                    for (const entry of listing.readEntries(day.path) ?? []) {
                        if (!entry.isFile() || !entry.name.startsWith("rollout-") || !entry.name.endsWith(suffix))
                            continue;
                        const path = join(day.path, entry.name);
                        if (codexThreadIdOf(path) === sessionId && isInside(root, path))
                            found.push(path);
                    }
                }
            }
        }
    }
    catch {
        return null;
    }
    if (found.length > 1)
        throw new AmbiguousCodexSession(sessionId, found.length);
    return found[0] ?? null;
}
export const CODEX_CLI = {
    id: "codex-cli",
    transport: "ndjson",
    transcriptRoot: codexTranscriptRoot,
    // ⛔ `CR-193`, D177 §2 — the lane's `.jsonl` gate. `~/.codex/sessions` is
    // date-nested rollout transcripts and nothing else, so there is no interior
    // shape to require here either. ⚠ CARRIED FROM THE BRIEF like the numbers
    // above: this task did not re-walk a Codex tree to confirm it.
    admitsFile: isTranscriptFile,
    // ⛔ **IDENTITY — MEASURED, and it is the one member on this dialect that is
    // no longer carried from the brief** (`CR-195`, D205). Read out of the native
    // binary's embedded JSON schema, where every `hook_event_name` is a `const`:
    // `PermissionRequest PostCompact PostToolUse PreCompact PreToolUse SessionEnd
    // SessionStart Stop SubagentStart SubagentStop UserPromptSubmit`. All three of
    // ours are present and spelled exactly as Claude Code spells them.
    //
    // ⚠ **The binary ALSO carries a snake_case enum** (`session_end`,
    // `pre_compact`, …) beside a TOML-serialisation error string, and taking it
    // for the config vocabulary was the near-miss of this unit. A differential run
    // against three throwaway `CODEX_HOME`s settled it: `SessionEnd` is recognised
    // and says so by clamping, while `session_end` and a bogus key produce NO
    // diagnostic — a file that parses, registers nothing, and reports success.
    // `SessionStart` is in that schema list too, spelled the same way, and MEASURED
    // live (Open Question 1, Codex 0.148.0): it fires before the first prompt — in
    // the TUI lazily, when the first prompt is submitted — and accepts a
    // `systemMessage`. ⚠ Those runs were under cmux's `--dangerously-bypass-hook-trust`;
    // stock Codex >= 0.131.0 runs a user-level hook only after the user trusts it.
    eventNames: {
        Stop: "Stop",
        PreCompact: "PreCompact",
        SessionEnd: "SessionEnd",
        SessionStart: "SessionStart",
    },
    // ⛔ `~/.codex/hooks.json`, honouring `CODEX_HOME` — MEASURED, since every
    // probe in this unit drove a real `codex` through a throwaway `CODEX_HOME`
    // and it read the `hooks.json` there. The NESTED shape, also measured: a
    // document in this form was parsed, its event recognised and its timeout
    // clamped, which Codex can only do having read the inner entry.
    hookConfig: { path: codexHooksPath, shape: "claude" },
    events: {
        Stop: {
            registeredTimeoutMs: CODEX_TURN_REGISTERED_MS,
            clientBudgetMs: CODEX_TURN_CLIENT_MS,
        },
        PreCompact: {
            registeredTimeoutMs: CODEX_TURN_REGISTERED_MS,
            clientBudgetMs: CODEX_TURN_CLIENT_MS,
        },
        SessionEnd: {
            registeredTimeoutMs: CODEX_SESSION_END_REGISTERED_MS,
            clientBudgetMs: CODEX_SESSION_END_CLIENT_MS,
        },
        SessionStart: {
            registeredTimeoutMs: CODEX_SESSION_START_REGISTERED_MS,
            clientBudgetMs: CODEX_SESSION_START_CLIENT_MS,
        },
    },
    // A sub-agent is a thread of its own, with its own date-keyed rollout, and fires none of our hooks (stamp probe: 5 Stop firings
    // for 5 root sessions). Its first line names its parent, so the root's streams find it through the index (`codex_children.ts`) and
    // send it as `agent-<childId>` under the root's session id (Alexander, 2026-12-04: "Fold under parent, now").
    delegatedTranscripts: "parent-link",
    redaction: "codex-cli",
    // A Codex rollout names a folder on few record types (measured on 369 rollouts, 18,798 records): `session_meta` and `turn_context` carry
    // `payload.cwd`, and a finished command item (`event_msg` / `item_completed` / `CommandExecution`) carries `item.cwd` as a `file://` URL. The folder
    // of every other record is its EFFECTIVE folder (`codex_folders.ts`: a call's `workdir` or patched files, an output's call, else the turn folder).
    cwdKeys: [
        { path: ["payload", "cwd"], types: ["session_meta", "turn_context"] },
        { path: ["payload", "item", "cwd"], types: ["event_msg"] },
    ],
    // ⛔ TRUE (part (b)): every Codex record has an effective folder, told from the checkpoint the resolver writes (the turn-folder timeline and the call
    // table) and, past the scan cursor, from the delivery's own bytes. A record that ran in another work tree is labelled in this repo's copy; one whose
    // folder cannot be told is labelled in a multi-repo copy only (a single-repo Codex session stays as 0.8.0 sends it).
    isolatesContentRecords: true,
    // Last-turn seal (R2 · D9-A): UNMEASURED live. Any byte after the hook blocks the seal (a "leave the task running" exit can keep writing); only zero growth seals.
    growthAllowsSeal: (growth) => growth.length === 0,
    replyRunning: (record) => {
        const event = record.type === "event_msg" ? record.payload?.type : undefined;
        return event === "task_started" ? true : event === "task_complete" || event === "turn_aborted" ? false : null;
    },
    recordTimeMs: topLevelTimestampMs,
    // ⛔ **MEASURED (T0, 2026-11-08, `codex exec` 0.167.0, `gpt-6-luna` low, scratch repo, probe `post-commit`).** Codex exports TWO variables into every shell it
    // runs, and git hands them to `post-commit`: `CODEX_THREAD_ID` and `CODEX_SESSION_ID`. On both ROOT runs (X1: every `CLAUDE_*` unset; X2: an outer
    // `CLAUDE_CODE_SESSION_ID` left set) the two were EQUAL, equal to the `thread.started` id and to the rollout file's id, and equal to the `sid` our own hook
    // recorded for that session (firings: `agent: codex-cli`). Source read, `openai/codex` `rust-v0.167.0`: `core/src/exec_env.rs:30-50` injects `CODEX_THREAD_ID`
    // (the thread) and `inject_session_env` sets `CODEX_SESSION_ID`, "the shared root-session identity".
    //
    // ⛔ **`CODEX_SESSION_ID` FIRST, then `CODEX_THREAD_ID`: M4's rule (a sub-agent's commit binds the PARENT session),** as for Claude Code. A Codex SUB-AGENT's thread id
    // is the child's, a thread no hook of ours ever buckets, so its commit would take the cold rung under an id that is never promoted and age out; the root
    // identity binds the parent. ⚠ The sub-agent arm (X1b) is UNRUN: this ordering rests on the source read, and each variable alone has its own cell.
    // Versions before 0.167.0 are unmeasured.
    sessionIdFromEnv: (env) => envValue(env, "CODEX_SESSION_ID") ?? envValue(env, "CODEX_THREAD_ID"),
    // MEASURED (T0 X1/X2): `CODEX_VERSION=0.167.0` and `CODEX_CI=1` (and `CODEX_MANAGED_BY_NPM=1`) in a `codex exec` shell; the nearest agent ancestor of `git`
    // was `…/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex`. ⚠ `CODEX_CI=1` suggests `codex exec` marks itself as CI: an interactive Codex may differ
    // in markers (not in ids, per the source read).
    markedInEnv: (env) => envValue(env, "CODEX_VERSION") !== null || envValue(env, "CODEX_CI") !== null,
    commitNeedsId: false,
    claimsProcess: (name) => name === "codex",
    sessionSource: codexSessionSource,
    // ⛔ NO `locateCurrentTranscript`, and the omission is the decision. Finding
    // the repository would mean reading a `cwd` out of the transcript's own
    // records — ANALYSIS, which D60 §D6 forbids this client. `connect` therefore
    // skips the test-capture beat rather than guessing.
};
//# sourceMappingURL=codex_cli.js.map