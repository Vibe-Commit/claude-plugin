/**
 * The `pi` dialect: the coding agent for the terminal from https://github.com/earendil-works/pi. Everything here is from a real run of 1.11.0 (2026-12-24).
 *
 *   - A session is `<store>/--<project folder>--/<time>_<id>.jsonl`. Pi creates it with the first prompt and only adds to it. A file of an old version is
 *     rewritten once, when Pi opens it again.
 *   - Pi has no hooks. A small add-on of ours (`pi_addon.ts`) runs in it and sends the message Claude Code's hooks send.
 *   - Pi works on nothing by itself once it is idle, so an idle Pi ends the turn, and so does leaving it: both arrive as `SessionEnd`.
 */
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { isPiTranscript, piAddonPath, piAgentDir, piFlatSessions, piFolder, piSessionOf, piTranscriptRoot } from "../paths.js";
import { envValue } from "./evidence.js";
import { PI_ADDON_WAIT_MS } from "./pi_addon.js";
import { readPiSession } from "./pi_file.js";
import { goesUnrecorded, recordedPiFile } from "./pi_held.js";
import { readEntries, sessionFile, subdirectories } from "./session_listing.js";
import { SEAL_GROWTH_MAX_BYTES, topLevelTimestampMs } from "./types.js";
const BUDGET = { registeredTimeoutMs: PI_ADDON_WAIT_MS, clientBudgetMs: 2_200 };
/** What Pi writes after a turn that is nobody's words and nobody's work. */
const AFTERTHOUGHTS = new Set(["session_info", "label", "usage", "model_change", "thinking_level_change", "custom"]);
function growthAllowsSeal(growth) {
    if (growth.length === 0)
        return true;
    if (growth.length > SEAL_GROWTH_MAX_BYTES || growth.at(-1) !== 0x0a)
        return false;
    try {
        return growth
            .toString("utf8", 0, growth.length - 1)
            .split("\n")
            .every((line) => AFTERTHOUGHTS.has(JSON.parse(line)?.type));
    }
    catch {
        return false;
    }
}
/** How Pi names a project's folder, without the `--` it puts on both sides. */
export function encodePiFolder(path) {
    return path.replace(/^\//, "").replace(/[/\\:]/g, "-");
}
function sessionsIn(dir) {
    return (readEntries(dir) ?? []).flatMap((entry) => {
        const session = piSessionOf(entry.name) === null ? null : sessionFile(`${dir}/${entry.name}`);
        return session === null ? [] : [session];
    });
}
/** A project's folder in Pi's store. */
const PROJECT = /^--.*--$/;
function sessionSource(home, env) {
    try {
        const flat = piFlatSessions(home, env);
        if (flat !== null) {
            // The files of every project lie side by side there, so only their first lines tell which folder is whose.
            const rows = sessionsIn(flat).flatMap((session) => {
                const said = readPiSession(session.path);
                return said === null ? [] : [{ cwd: said.cwd, origin: null, session: { ...session, startedMs: said.startedMs } }];
            });
            return { kind: "rows", rows, unindexed: 0 };
        }
        const folders = subdirectories(piTranscriptRoot(home, env)).flatMap(({ name, path }) => {
            const sessions = PROJECT.test(name) ? sessionsIn(path) : [];
            return sessions.length === 0 ? [] : [{ name: name.slice(2, -2), sessions }];
        });
        return { kind: "folders", folders, encode: encodePiFolder, isHashed: () => false, recorded: [] };
    }
    catch {
        return { kind: "unreadable", reason: "unreadable" };
    }
}
/** What `list` finds, and nothing where a folder or a note can't be read: that must not end the search for a session, which may be another agent's. */
const readable = (list) => {
    try {
        return list();
    }
    catch {
        return [];
    }
};
/** The file of session `id`. Where two have the id, the recorded one; null when none of them is. */
export function findPiSession(home, env, id) {
    const root = piTranscriptRoot(home, env);
    const folders = piFlatSessions(home, env) === null ? readable(() => subdirectories(root)).flatMap(({ name, path }) => (PROJECT.test(name) ? [path] : [])) : [root];
    const files = folders.flatMap((folder) => readable(() => sessionsIn(folder))).filter((session) => piSessionOf(session.path) === id);
    const only = files.length > 1 ? readable(() => files.filter((session) => basename(session.path) === recordedPiFile(home, id)))[0] : files[0];
    return only?.path ?? null;
}
/**
 * The folder that Pi's own settings move its sessions to, when that is one we don't read, else null. Pi's environment variable counts before the setting, and
 * that one we follow. Only for `status` to say: the setting is a thing of Pi's that can differ from project to project.
 */
export function piSessionsElsewhere(home, env) {
    if (piFlatSessions(home, env) !== null)
        return null;
    try {
        const { sessionDir } = JSON.parse(readFileSync(join(piAgentDir(home, env), "settings.json"), "utf8"));
        return typeof sessionDir === "string" && sessionDir !== "" && piFolder(home, sessionDir) !== piTranscriptRoot(home, env) ? sessionDir : null;
    }
    catch {
        return null;
    }
}
export const PI = {
    id: "pi",
    transport: "ndjson",
    transcriptRoot: piTranscriptRoot,
    admitsFile: isPiTranscript,
    eventNames: { Stop: null, PreCompact: null, SessionEnd: "SessionEnd", SessionStart: "SessionStart" },
    hookConfig: { path: piAddonPath, shape: "pi" },
    events: { Stop: BUDGET, PreCompact: BUDGET, SessionEnd: BUDGET, SessionStart: BUDGET },
    delegatedTranscripts: "announce",
    redaction: "pi",
    cwdKeys: [{ path: ["cwd"], types: ["session"] }],
    isolatesContentRecords: true,
    growthAllowsSeal,
    replyRunning: ({ type, message }) => {
        const { role, stopReason } = (type === "message" && typeof message === "object" && message !== null ? message : {});
        return role === "assistant" ? stopReason === "toolUse" : role === "user" || role === "toolResult" ? true : null;
    },
    recordTimeMs: topLevelTimestampMs,
    // Pi gives the id to its model's shell. A command typed with `!` has it from our add-on, and without that only the marker.
    sessionIdFromEnv: (env) => envValue(env, "PI_SESSION_ID"),
    markedInEnv: (env) => env.PI_CODING_AGENT === "true",
    commitNeedsId: true,
    // Pi names the file too. Two sessions can have one id, and this is the one the commit was made in.
    refusesCommits: (home, env, id) => goesUnrecorded(home, id, envValue(env, "PI_SESSION_FILE") ?? findPiSession(home, env, id)),
    // `pi-rpc`: started by another program
    claimsProcess: (name) => name === "pi" || name === "pi-rpc",
    sessionSource,
};
//# sourceMappingURL=pi.js.map