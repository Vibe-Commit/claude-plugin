/**
 * The `antigravity` dialect: Google Antigravity, whose terminal command is `agy` (D236, 2026-12-23).
 *
 * It appends NDJSON to a file and hands a hook its path, so it is a member of this lane. Everything here was measured with `agy` 1.6.3 on 2026-12-23
 * unless it says otherwise. What is different from the other three:
 *
 *   - **The hook message is camelCase** (`conversationId`, `transcriptPath`, …), so it has a reader of its own (`antigravityHookInput`).
 *   - **There is no session end.** Its events are `SessionStart`, `Stop` and four per-step ones. A `Stop` with nothing running in the background
 *     (`fullyIdle`) is read as the end; a person who carries on simply starts another turn, as a resumed session does.
 *     ⚠ A session's last `Stop` need not say so: with sub-agents the files decide (`antigravityFinished`), and a command left running keeps every
 *     `Stop` busy (the idle drain closes that one, `drain.ts`).
 *   - **A result names no call.** It answers the calls of the step before it, in order (`redact.ts`, `callsByPosition`).
 *   - **A sub-agent is a conversation of its own**, in its own folder, and its file has the same name as every other. Its key is the folder's name.
 *
 * ⚠ The desktop app and the IDE keep the same layout beside the CLI's, and the gate admits all three. Users reported in August 2026 that neither ran
 * hooks; this client has only been seen working in the terminal, and the docs promise only that.
 */
import { closeSync, existsSync, fstatSync, openSync, readSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ANTIGRAVITY_APPS, antigravityConversationOf, antigravityHooksPath, antigravityRoot, antigravityTranscript, isAntigravityTranscript } from "../paths.js";
import { loadSqlite, readFailure } from "./codex_cli.js";
import { envValue } from "./evidence.js";
import { sessionFile } from "./session_listing.js";
/** `agy` waits for its hooks and kills one at the time registered here, in whole seconds. Cursor's pair, for the same reason (`cursor.ts`). */
const BUDGET = { registeredTimeoutMs: 3_000, clientBudgetMs: 2_200 };
/** The index `agy` keeps beside its `brain/` folder. */
const INDEX_FILE = "conversation_summaries.db";
/** ⛔ These three columns and no others: the same table holds each conversation's `title` and `preview`, which are its content. */
export const ANTIGRAVITY_INDEX_SQL = "SELECT conversation_id, workspace_uris, parent_conversation_id FROM conversation_summaries";
/** How long a locked index is waited for: Codex's. */
const BUSY_TIMEOUT_MS = 1_000;
const text = (value) => (typeof value === "string" ? value : "");
/**
 * Antigravity's hook message, in the one shape the rest of the client reads. `null`: it is not one.
 *
 * ⛔ Recognised by its keys, never by the `--agent=` flag. ⛔ `lastUserInput`, the person's prompt, is in every message and is never read here.
 *
 * A sub-agent fires its own `Stop`, naming its parent in `rootConversationId`. It becomes the parent's `Stop` with the child's file announced, the path
 * Cursor's sub-agents already take. The parent's own transcript is the one in the same app's folder.
 */
export function antigravityHookInput(o) {
    const conversation = text(o.conversationId);
    // The file beside it, `transcript.jsonl`, is a shortened copy.
    const own = text(o.transcriptPath).replace(/\/transcript\.jsonl$/, "/transcript_full.jsonl");
    if (conversation === "" || own === "" || antigravityConversationOf(own) !== conversation)
        return null;
    const root = text(o.rootConversationId) || conversation;
    const isChild = root !== conversation;
    const workspaceRoots = (Array.isArray(o.workspacePaths) ? o.workspacePaths : []).filter((p) => typeof p === "string" && isAbsolute(p));
    // ⛔ Never `process.cwd()`: a hook runs in the folder of its `hooks.json`, which is not where the person works.
    const cwd = isAbsolute(text(o.cwd)) ? text(o.cwd) : workspaceRoots[0];
    if (cwd === undefined)
        return null;
    const event = text(o.hookEventName);
    return {
        sessionId: root,
        transcriptPath: isChild ? own.replace(`/${conversation}/`, `/${root}/`) : own,
        cwd,
        eventName: event === "Stop" && o.fullyIdle === true && !isChild ? "SessionEnd" : event,
        ...(isChild ? { agentTranscriptPath: own } : {}),
        ...(workspaceRoots.length === 0 ? {} : { workspaceRoots }),
    };
}
/** One app's index, read-only, or why it can't be read. `null`: this app has none. A table without these columns is an error of the statement. */
function readIndex(appDir) {
    const file = join(appDir, INDEX_FILE);
    if (!existsSync(file))
        return null;
    let db = null;
    try {
        db = new (loadSqlite().DatabaseSync)(file, { readOnly: true });
        db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
        const rows = db.prepare(ANTIGRAVITY_INDEX_SQL).all();
        return rows.map((row) => ({ id: text(row.conversation_id), parent: text(row.parent_conversation_id), folders: foldersOf(text(row.workspace_uris)) }));
    }
    catch (err) {
        return /no such (?:table|column)/.test(err instanceof Error ? err.message : "") ? "unrecognised index" : readFailure(err);
    }
    finally {
        db?.close();
    }
}
/** `workspace_uris` is a JSON list of `file://` addresses. One that isn't is no folder. */
function foldersOf(uris) {
    try {
        const list = JSON.parse(uris);
        return (Array.isArray(list) ? list : []).filter((uri) => typeof uri === "string" && uri.startsWith("file://")).map((uri) => fileURLToPath(uri));
    }
    catch {
        return [];
    }
}
/**
 * The sessions `scan` and `backfill` offer: each conversation of its own that has a folder and a transcript. A sub-agent is not one, and travels with its
 * parent. ⛔ No transcript is opened.
 */
function sessionSource(home) {
    const rows = [];
    let unreadable = null;
    for (const app of ANTIGRAVITY_APPS) {
        const appDir = join(antigravityRoot(home), app);
        const index = readIndex(appDir);
        if (typeof index === "string")
            unreadable = index;
        if (index === null || typeof index === "string")
            continue;
        for (const { id, parent, folders } of index) {
            const cwd = folders[0];
            const path = antigravityTranscript(appDir, id);
            if (parent !== "" || cwd === undefined || path === null || !isAntigravityTranscript(antigravityRoot(home), path))
                continue;
            const session = sessionFile(path);
            if (session !== null)
                rows.push({ cwd, origin: null, session });
        }
    }
    // One app's broken index doesn't hide another's sessions.
    return unreadable !== null && rows.length === 0 ? { kind: "unreadable", reason: unreadable } : { kind: "rows", rows, unindexed: 0 };
}
/**
 * The transcripts of every sub-agent under the conversation `transcriptPath` belongs to, however deep. `null`: the index can't be read. A live session's
 * sub-agents are announced by their own hooks; this finds a past session's, and one whose hook never ran.
 */
export function antigravityChildren(transcriptPath) {
    const root = antigravityConversationOf(transcriptPath);
    if (root === null)
        return [];
    // <app>/brain/<id>/.system_generated/logs/transcript_full.jsonl
    const appDir = dirname(dirname(dirname(dirname(dirname(transcriptPath)))));
    const index = readIndex(appDir);
    if (index === null)
        return [];
    if (typeof index === "string")
        return null;
    const found = new Set([root]);
    for (let before = 0; before !== found.size;) {
        before = found.size;
        for (const { id, parent } of index)
            if (found.has(parent))
                found.add(id);
    }
    found.delete(root);
    return [...found].flatMap((id) => {
        const path = antigravityTranscript(appDir, id);
        return path === null ? [] : [{ id, path }];
    });
}
/** How much of a transcript's end is read for its last turn. A last record longer than this is not read, and the turn counts as unfinished. */
const TAIL_BYTES = 1024 * 1024;
/** The end of a transcript, or "" when it can't be read. */
function tailOf(path) {
    let fd = null;
    try {
        fd = openSync(path, "r");
        const { size } = fstatSync(fd);
        const buf = Buffer.alloc(Math.min(size, TAIL_BYTES));
        return buf.toString("utf8", 0, readSync(fd, buf, 0, buf.length, size - buf.length));
    }
    catch {
        return "";
    }
    finally {
        if (fd !== null)
            closeSync(fd);
    }
}
/** The whole records at a transcript's end, oldest first: those of its last turn. Empty when its last record can't be read. */
function lastTurn(path) {
    const steps = [];
    for (const line of tailOf(path).trimEnd().split("\n").reverse()) {
        try {
            const step = JSON.parse(line);
            steps.unshift(step);
            if (step.type === "USER_INPUT")
                break;
        }
        catch {
            break;
        }
    }
    return steps;
}
/** Does it end with an answer of the model's that calls nothing? A call, a result or a message means that more is coming. */
function endsWithAnswer(steps) {
    const last = steps.at(-1);
    return last !== undefined && last.type === "PLANNER_RESPONSE" && last.status === "DONE" && (!Array.isArray(last.tool_calls) || last.tool_calls.length === 0);
}
/**
 * Is a turn that used sub-agents over, though `agy` never said so? Its `Stop`s can't tell: a parent's last one may say "busy" when the sub-agent has
 * just stopped, or come before the sub-agent's (three orders measured, 2026-12-23). The files can: every agent ends with an answer, and every sub-agent
 * this turn started has its report in the parent's transcript. Without the report the parent is still to be woken, and would write the rest of a turn
 * already filed. ⛔ `false` for a turn without a report: a command left running looks the same from here.
 */
export function antigravityFinished(transcriptPath) {
    const children = antigravityChildren(transcriptPath);
    if (children === null || children.length === 0)
        return false;
    const turn = lastTurn(transcriptPath);
    const said = turn.map((step) => text(step.content)).join("\n");
    const reported = children.filter(({ id }) => said.includes(` sender=${id} `));
    const started = children.filter(({ id }) => said.includes(`"conversationId": "${id}"`));
    return reported.length > 0 && started.every((child) => reported.includes(child)) && endsWithAnswer(turn) && children.every(({ path }) => endsWithAnswer(lastTurn(path)));
}
/** `created_at`, which is on every record, to the second. */
function recordTimeMs(record) {
    const ms = Date.parse(text(record?.created_at));
    return Number.isFinite(ms) ? ms : null;
}
export const ANTIGRAVITY = {
    id: "antigravity",
    transport: "ndjson",
    // ⛔ One level above the three apps' own folders. It also holds sign-in files, so `admitsFile` accepts one exact shape and nothing else.
    transcriptRoot: antigravityRoot,
    admitsFile: isAntigravityTranscript,
    // No session end and no compaction event. `antigravityHookInput` names the end itself, from an idle `Stop`.
    eventNames: { Stop: "Stop", SessionStart: "SessionStart", PreCompact: null, SessionEnd: null },
    hookConfig: { path: antigravityHooksPath, shape: "antigravity" },
    events: { Stop: BUDGET, PreCompact: BUDGET, SessionEnd: BUDGET, SessionStart: BUDGET },
    delegatedTranscripts: "announce",
    redaction: "antigravity",
    // No record names a folder, so a session goes to the repository its turns end in, as Cursor's does.
    cwdKeys: [],
    isolatesContentRecords: false,
    // Nothing was written after `Stop` in any run. Only zero growth seals.
    growthAllowsSeal: (growth) => growth.length === 0,
    replyRunning: (record) => !endsWithAnswer([record]),
    recordTimeMs,
    // The root's id: a sub-agent's work is recorded under its parent.
    sessionIdFromEnv: (env) => envValue(env, "ANTIGRAVITY_ROOT_CONVERSATION_ID") ?? envValue(env, "ANTIGRAVITY_CONVERSATION_ID"),
    markedInEnv: (env) => env.ANTIGRAVITY_AGENT === "1",
    commitNeedsId: false,
    claimsProcess: (name) => name === "agy",
    sessionSource,
};
//# sourceMappingURL=antigravity.js.map