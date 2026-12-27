/**
 * Put a composed session where an agent finds it, and say how to open it.
 *
 * ⛔ NOTHING IS PUT IN PLACE UNTIL THE RULE THAT KEEPS IT FROM BEING UPLOADED HAS READ IT. The file is made in a work folder, `carriedOver` is asked about
 * it, exactly as delivery will ask, and only a file whose loaded part it holds back, whole, goes to the agent's own folder. Any other opens with a first
 * message instead, and so does a session no agent of that kind can load.
 *
 * The work folder is under `~/.vibecommit/conversations`: a tool call that reads there is withheld like one that reads the files `read` writes.
 */
import { randomUUID } from "node:crypto";
import { chmodSync, constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { CLAUDE_NAME_LIMIT, encodeProjectPath } from "../agents/claude_code.js";
import { codexThreadIdOf } from "../agents/codex_cli.js";
import { encodePiFolder } from "../agents/pi.js";
import { readEntries } from "../agents/session_listing.js";
import { AGENT_NAMES } from "../copy/history_tools.js";
import { RESUME } from "../copy/resume.js";
import { isRunning } from "../hooks/fire_lock.js";
import { machineDir } from "../mode.js";
import { codexTranscriptRoot, piFlatSessions, piTranscriptRoot, transcriptRoot } from "../paths.js";
import { carriedOver } from "./carried_over.js";
import { importIntoCodex } from "./codex_import.js";
import { cursorStorePath, writeCursorStore } from "./cursor_store.js";
import { endLine, newCode, openingLine, startLine } from "./marker.js";
import { claudeSessionFile, piSessionFile } from "./session_file.js";
/** The command line program of each agent. */
export const PROGRAMS = { "claude-code": "claude", "codex-cli": "codex", cursor: "cursor-agent", antigravity: "agy", pi: "pi" };
/**
 * ⛔ OFF until a real run shows what Cursor writes into its own transcript, the file capture uploads, for a session it was given: one that repeats the old
 * messages without both marker lines would send them again. Tried once, 2026-12-23: Cursor opened the store, and its usage limit refused the turn before
 * it wrote any message. `heldWhole` can't stand in for that run, because the transcript does not exist yet when the store is written.
 */
const CURSOR_LOADS = false;
/** A folder this old was left by a run that was killed. */
const LEFT_BEHIND_MS = 60 * 60 * 1000;
export async function load(given) {
    const program = PROGRAMS[given.agent];
    const native = NATIVE[given.agent];
    if (native !== null && given.messages.length > 0) {
        try {
            const args = await inWorkFolder(given, native);
            if (args !== null)
                return { loaded: true, program, args };
        }
        catch {
            // A disk that is full, a folder that can't be written: the agent can still read the conversation through its tools.
        }
    }
    const first = `${openingLine(given.conversation)} ${RESUME.openingRest}`;
    return { loaded: false, program, args: given.agent === "antigravity" ? ["-i", first] : [first] };
}
/**
 * `~/.vibecommit/conversations`: what a resume keeps on this computer while it runs. ⛔ In both modes: capture knows the folder by this path, and withholds what
 * an agent read from it (`conversation_files.ts`).
 */
export const resumeFolder = (home) => join(machineDir(home), "conversations");
/** A folder of ours, with the number of the run that made it. */
const LOAD = /^load-(\d+)-/;
/** What runs keep there or left there. ⛔ Folders of our own form only, and none behind a link: whatever else is there is somebody else's. */
export function loadFolders(home) {
    const parent = resumeFolder(home);
    if (lstatSync(parent, { throwIfNoEntry: false })?.isDirectory() !== true)
        return [];
    return (readEntries(parent) ?? []).flatMap((entry) => {
        const pid = Number(LOAD.exec(entry.name)?.[1] ?? 0);
        return entry.isDirectory() && pid > 0 ? [{ path: join(parent, entry.name), pid }] : [];
    });
}
/** The same where the folder is a link: what is behind it is never deleted here, only named. */
export function loadFoldersBehindLink(home) {
    try {
        const parent = resumeFolder(home);
        if (!lstatSync(parent).isSymbolicLink())
            return [];
        const real = realpathSync(parent);
        return (readEntries(real) ?? []).flatMap((entry) => (entry.isDirectory() && LOAD.test(entry.name) && !isRunning(Number(LOAD.exec(entry.name)[1])) ? [join(real, entry.name)] : []));
    }
    catch {
        return [];
    }
}
/** Delete what killed runs left there. The folder of one that is still running has its number, and that run deletes it itself. */
export function clearResumeFolder(home) {
    for (const { path, pid } of loadFolders(home))
        if (!isRunning(pid))
            rmSync(path, { recursive: true, force: true });
}
async function inWorkFolder(given, native) {
    const code = newCode(given.home);
    if (code === null)
        return null;
    const parent = resumeFolder(given.home);
    mkdirSync(parent, { recursive: true, mode: 0o700 });
    for (const { path } of loadFolders(given.home))
        if (given.nowMs - statSync(path).mtimeMs > LEFT_BEHIND_MS)
            rmSync(path, { recursive: true, force: true });
    const work = mkdtempSync(join(parent, `load-${process.pid}-`));
    try {
        const text = { start: startLine(given.conversation, code), messages: given.messages, end: endLine(code) };
        return await native(given, { work, text, sessionId: randomUUID(), cwd: realpathSync(given.cwd) });
    }
    finally {
        rmSync(work, { recursive: true, force: true });
    }
}
/** Claude Code's file, in the work folder as in a home: Codex's importer looks for it there. Null when Claude Code has no place for it. */
function claudeFile(given, made) {
    const folder = encodeProjectPath(made.cwd);
    // Claude Code cuts a longer name and adds a hash of its own, which can't be made here
    if (folder.length > CLAUDE_NAME_LIMIT)
        return null;
    const file = join(made.work, ".claude", "projects", folder, `${made.sessionId}.jsonl`);
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    writeFileSync(file, claudeSessionFile(made.text, { sessionId: made.sessionId, cwd: made.cwd, atMs: given.nowMs }), { mode: 0o600 });
    return { folder, file };
}
const intoClaude = async (given, made) => {
    const at = claudeFile(given, made);
    if (at === null || !heldWhole(given, at.file))
        return null;
    // A name of its own, never the old session's: it goes with what the person does next, so it is recorded.
    writeFileSync(at.file, `${JSON.stringify({ type: "custom-title", customTitle: titleOf(given), sessionId: made.sessionId })}\n`, { flag: "a" });
    put(at.file, join(transcriptRoot(given.home, given.env), at.folder, `${made.sessionId}.jsonl`));
    return ["--resume", made.sessionId];
};
const intoCodex = async (given, made) => {
    if (given.startNothing === true)
        return null;
    const at = claudeFile(given, made);
    const imported = at === null ? null : await importIntoCodex({ program: given.program, path: given.env.PATH, home: made.work, file: at.file, cwd: made.cwd, title: titleOf(given) });
    if (imported === null || !heldWhole(given, imported.rollout))
        return null;
    const id = codexThreadIdOf(imported.rollout);
    if (id === null)
        return null;
    put(imported.rollout, join(dirname(codexTranscriptRoot(given.home, given.env)), relative(imported.codexHome, imported.rollout)));
    return ["resume", id];
};
const intoCursor = async (given, made) => {
    writeCursorStore(cursorStorePath(given.home, made.cwd, made.sessionId), made.text, { id: made.sessionId, title: titleOf(given), atMs: given.nowMs });
    return ["--resume", made.sessionId];
};
/** Opened by its whole path: Pi looks for an id where its own settings point, which can be another folder. */
const intoPi = async (given, made) => {
    const name = `${new Date(given.nowMs).toISOString().replaceAll(":", "-").replaceAll(".", "-")}_${made.sessionId}.jsonl`;
    const file = join(made.work, name);
    writeFileSync(file, piSessionFile(made.text, { sessionId: made.sessionId, cwd: made.cwd, atMs: given.nowMs, title: titleOf(given) }), { mode: 0o600 });
    if (!heldWhole(given, file))
        return null;
    const store = piTranscriptRoot(given.home, given.env);
    const place = join(store, ...(piFlatSessions(given.home, given.env) === null ? [`--${encodePiFolder(made.cwd)}--`] : []), name);
    put(file, place);
    return ["--session", place];
};
/** How a session is loaded into each agent; null for one that starts with a first message. */
const NATIVE = { "claude-code": intoClaude, "codex-cli": intoCodex, cursor: CURSOR_LOADS ? intoCursor : null, antigravity: null, pi: intoPi };
const titleOf = (given) => RESUME.title(AGENT_NAMES[given.from] ?? "another agent");
/** Where a record says it ran. Such a field can equal something said in the conversation (the output of `pwd`), and it is no piece of it. */
const FOLDER_KEYS = new Set(["cwd", "workdir", "workspace_roots", "writable_roots"]);
/** Whether the upload rule holds back all of what was loaded: it finds both lines, and no message of the conversation stands before the first or after the second. */
function heldWhole(given, path) {
    const { held } = carriedOver(given.home, path, 0);
    if (held === null || held.damaged === true)
        return false;
    const all = readFileSync(path);
    const sent = `${all.subarray(0, held.from).toString("utf8")}${all.subarray(held.to).toString("utf8")}`
        .split("\n")
        .map((line) => (line === "" ? "" : JSON.stringify(JSON.parse(line), (key, value) => (FOLDER_KEYS.has(key) ? undefined : value))))
        .join("\n");
    const pieces = given.messages.flatMap((m) => (m.role === "shell" ? [m.command, m.output] : [m.text])).map((text) => JSON.stringify(text.trim().slice(0, 80)).slice(1, -1));
    return !pieces.some((piece) => piece.length >= 24 && sent.includes(piece));
}
/** Copied beside its place and then renamed, so the agent never sees half a file. */
function put(from, to) {
    mkdirSync(dirname(to), { recursive: true, mode: 0o700 });
    const beside = `${to}.${process.pid}.tmp`;
    try {
        copyFileSync(from, beside, constants.COPYFILE_EXCL);
        chmodSync(beside, 0o600);
        renameSync(beside, to);
    }
    catch (error) {
        rmSync(beside, { force: true });
        throw error;
    }
}
//# sourceMappingURL=load.js.map