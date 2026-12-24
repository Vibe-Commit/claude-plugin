/**
 * WHERE A CALL IN A PI SESSION RAN, and whether it opened a conversation VibeCommit already recorded. `redact.ts` labels and blanks by it, and the search for
 * the repositories a session worked in (`session_targets.ts`) takes its places from it.
 *
 *   - `read`, `write` and `edit` ran where their file is; `ls`, `find` and `grep` where they looked. A path is read as Pi reads it.
 *   - A shell command ran in the session's folder, or in the folder of a plain `cd <folder>` at its start. With any other way to change folder in it (a second
 *     `cd`, `git -C`, another shell, a script), or with a prefix in Pi's settings, which Pi doesn't record, NOBODY CAN TELL.
 *   - A script (`codemode`) can call any of these, so nobody can tell either.
 *   - Any other tool names no place we know of.
 *
 * ⛔ A RESULT BELONGS TO THE LAST MESSAGE BEFORE IT THAT MADE CALLS. Pi writes the results right behind their message, and its ids can repeat: some models
 * count their calls anew in every message, so a call looked up by its id alone can be another one, in another repository.
 */
import { closeSync, constants, openSync, readFileSync, statSync } from "node:fs";
import { basename, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { callReachesConversationFolder, callSkipKeys, inputNamesConversationFolder, isToolNamed, namesConversationFolder, programNamesConversationFolder, programReachesConversationFolder, programResumesSession } from "../conversation_files.js";
import { piAgentDir } from "../paths.js";
import { linesWith, linesWithBefore, parsedLine } from "../session_lines.js";
import { readPiSession } from "./pi_file.js";
const FILE_TOOLS = new Set(["read", "write", "edit"]);
const SEARCH_TOOLS = new Set(["ls", "find", "grep"]);
const SHELLS = new Set(["bash", "powershell"]);
const SCRIPT = "codemode";
/** What a call WRITES, which is no place it reads from. */
const WRITTEN = callSkipKeys(new Set(["content", "edits", "oldText", "newText"]));
/** Where Pi keeps the whole of an answer it had to cut: an MCP tool's, and a shell command's. */
const CUT_ANSWER = /pi-(?:mcp-[0-9a-f]{16}\.txt|bash-[0-9a-f]{16}\.log)/g;
const OUR_TOOL = "mcp__vibecommit__";
/** The tools of ours whose answer holds nobody's words. ⛔ Any other one, also one that comes later, hands a recorded conversation over. */
const WORDLESS = new Set(["commit_coverage", "diff_conversation", "commit_conversation", "setup"].map((tool) => OUR_TOOL + tool));
const handsWords = (tool) => tool.startsWith(OUR_TOOL) && !WORDLESS.has(tool);
const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const objects = (v) => (Array.isArray(v) ? v.filter(isObj) : []);
/** The message of a line, when it is of this role. */
export const piMessage = (record, role) => record.type === "message" && isObj(record.message) && record.message.role === role ? record.message : null;
/** `cd <folder>` and then something, the folder as one plain word. The quotes (`\x22`, `\x27`, `\x60`) are escapes for the source checks, which count them. */
const LEADING_CD = /^\s*cd\s+(?:\x27([^\x27\n]+)\x27|\x22([^\x22$\x60\\\n]+)\x22|([^\s\x27\x22$\x60\\;&|<>(){}*?[\]!#-][^\s\x27\x22$\x60\\;&|<>(){}*?[\]!]*))[ \t]*(?:&&|;|\n)/;
/** What else in a command can put it, or git, into another folder. ⛔ Each one reads a text of any length in one pass. */
const MOVES = [
    /(?:^|[^\w./-])(?:cd|chdir|pushd|popd|eval|source|exec|env|xargs|parallel|foreach|sudo|su|ssh|docker|podman|sh|bash|zsh|dash|ksh|fish|pwsh|powershell)(?![\w./=-])/,
    /(?:^|[;&|(\n])[ \t]*\.\s/,
    /\S\.(?:sh|bash|zsh|command)\b/,
    /--git-dir|--work-tree|\bGIT_DIR\b|\bGIT_WORK_TREE\b|\bGIT_COMMON_DIR\b|core\.worktree/i,
];
/**
 * Words in plain quotes behind a command, such as a commit's message: what they say moves nothing. ⛔ Several words: one alone can be a program or a folder. And
 * the closing quote has to end them: a mark that is no pair, in a comment, must not swallow the commands up to the next one.
 */
const QUOTED_WORDS = /(?<=[^\s;&|({][ \t]|=)(?:\x27[^\x27\s]*\s[^\x27]*\x27|\x22[^\x22$\x60\\\s]*\s[^\x22$\x60\\]*\x22)(?=[\s;&|)]|$)/g;
/** `git -C`, wherever the two stand. A `-C` alone is another program's (`grep -C 3`). */
const movesGit = (command) => /\s-C/.test(command) && /\bgit\b/.test(command);
const isFolder = (path) => statSync(path, { throwIfNoEntry: false })?.isDirectory() === true;
/** A path as Pi reads it: `~` is the home folder, `file://` is decoded, and `@name` and a blank in front stay part of the name. Null: it names no place here. */
function piPath(home, cwd, raw) {
    if (typeof raw !== "string" || raw === "")
        return null;
    if (raw === "~" || raw.startsWith("~/"))
        return join(home, raw.slice(2));
    if (!raw.startsWith("file://"))
        return resolve(cwd, raw);
    try {
        return resolve(cwd, fileURLToPath(raw));
    }
    catch {
        return null;
    }
}
/** The folder a command began in, or null when nobody can tell. */
function shellFolder(home, cwd, command) {
    if (typeof command !== "string")
        return null;
    const cd = LEADING_CD.exec(command);
    const rest = (cd === null ? command : command.slice(cd[0].length)).replace(QUOTED_WORDS, "_");
    if (movesGit(rest) || MOVES.some((way) => way.test(rest)))
        return null;
    if (cd === null)
        return cwd;
    // only an unquoted `~` is the home folder, and `~name` is somebody else's
    const [word, plain] = [cd[1] ?? cd[2] ?? cd[3], cd[3] !== undefined];
    if (plain && word.startsWith("~") && word !== "~" && !word.startsWith("~/"))
        return null;
    const folder = plain ? piPath(home, cwd, word.startsWith("file://") ? `./${word}` : word) : resolve(cwd, word);
    // a `cd` that failed leaves the command where it was
    return folder !== null && isFolder(folder) ? folder : null;
}
/** Whether Pi puts something before every shell command: its settings here, or the project's. ⛔ One that can't be read may. */
function hasPrefix(home, env, cwd) {
    return [join(piAgentDir(home, env), "settings.json"), join(cwd, ".pi", "settings.json")].some((path) => {
        try {
            const text = readFileSync(path, "utf8");
            const settings = JSON.parse(text.startsWith("\ufeff") ? text.slice(1) : text);
            return typeof settings?.shellCommandPrefix === "string" && settings.shellCommandPrefix.trim() !== "";
        }
        catch (error) {
            return error.code !== "ENOENT";
        }
    });
}
/** For rules that belong to no session file: a result whose call can't be looked up. */
export const NO_PI_FILE = {
    answered: (record) => (piMessage(record, "toolResult") ?? piMessage(record, "bashExecution")) === null ? null : { places: [], unknown: true },
    places: () => [],
    isConversation: namesConversationFolder,
};
/** The calls of the session file at `path`. */
export function piCalls(home, env, path) {
    const cwd = readPiSession(path)?.cwd ?? null;
    const prefixed = cwd !== null && hasPrefix(home, env, cwd);
    let last = null;
    const named = new Map();
    const asked = new Set();
    /** Whether this file is the whole text of a cut answer that is held back: one of our own tools', or that of a command which printed a recorded conversation. */
    const isOurAnswer = (file) => {
        const known = named.get(file);
        if (known !== undefined)
            return known;
        if (asked.has(file))
            return false; // two commands that name each other's file end here
        asked.add(file);
        const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
        let ours = false;
        try {
            const size = statSync(path).size;
            for (const line of linesWith(fd, file, 0, size, size)) {
                const record = parsedLine(line.bytes);
                if (!isObj(record))
                    continue;
                const result = piMessage(record, "toolResult");
                const saved = result === null ? piMessage(record, "bashExecution")?.fullOutputPath : isObj(result.details) ? result.details.fullOutputPath : null;
                if (typeof saved !== "string" || basename(saved) !== file)
                    continue;
                ours = String(result?.toolName).startsWith(OUR_TOOL) || judgedAnswer(record, () => callsBefore(line.start))?.conversation === true;
                if (ours)
                    break;
            }
        }
        finally {
            closeSync(fd);
            asked.delete(file);
        }
        named.set(file, ours);
        return ours;
    };
    const namesOurAnswer = (text) => [...new Set(text.match(CUT_ANSWER) ?? [])].some(isOurAnswer);
    /** Whether this whole path is in the folder of recorded conversations, also behind a link. */
    const leadsToConversation = (file) => namesConversationFolder(file) || callReachesConversationFolder({ path: file }, cwd, "read");
    const judge = (name, args) => {
        let place = null;
        let unknown = cwd === null;
        if (cwd !== null) {
            if (FILE_TOOLS.has(name))
                place = piPath(home, cwd, args.path);
            else if (SEARCH_TOOLS.has(name))
                place = piPath(home, cwd, args.path ?? ".");
            else if (SHELLS.has(name))
                place = prefixed ? null : shellFolder(home, cwd, args.command);
            unknown = place === null && (FILE_TOOLS.has(name) || SEARCH_TOOLS.has(name) || SHELLS.has(name) || name === SCRIPT);
        }
        const code = name === SCRIPT && typeof args.code === "string" ? args.code : "";
        const conversation = inputNamesConversationFolder(args, WRITTEN, undefined, undefined, name) ||
            callReachesConversationFolder(args, SHELLS.has(name) ? (place ?? cwd) : cwd, name) ||
            (place !== null && leadsToConversation(place)) ||
            (code !== "" && (programResumesSession(code) || programNamesConversationFolder(code) || programReachesConversationFolder(code, cwd))) ||
            namesOurAnswer(JSON.stringify(args));
        return { places: place === null ? [] : [place], ...(unknown ? { unknown: true } : {}), ...(conversation ? { conversation: true } : {}) };
    };
    const callsOf = (record) => objects(piMessage(record, "assistant")?.content).flatMap((block) => block.type === "toolCall" ? [{ id: String(block.id), name: String(block.name), args: isObj(block.arguments) ? block.arguments : {} }] : []);
    const judged = (record) => {
        const calls = new Map();
        for (const { id, name, args } of callsOf(record)) {
            const [call, twin] = [judge(name, args), calls.get(id)];
            // two calls of one message with one id: nobody can tell whose a result is
            calls.set(id, twin === undefined ? call : { places: [], unknown: true, ...(call.conversation === true || twin.conversation === true ? { conversation: true } : {}) });
        }
        return calls.size === 0 ? null : calls;
    };
    /** The calls of the last message before `at` that made some. */
    const callsBefore = (at) => {
        const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
        try {
            for (const line of linesWithBefore(fd, '"toolCall"', at)) {
                const record = parsedLine(line.bytes);
                const calls = isObj(record) ? judged(record) : null;
                if (calls !== null)
                    return calls;
            }
            return new Map();
        }
        finally {
            closeSync(fd);
        }
    };
    /** What a result says of itself: which tool answered, and which calls its script made. */
    const handsOver = (result) => {
        const details = isObj(result.details) ? result.details : {};
        const inner = [details.calls, isObj(result.nestedCalls) ? result.nestedCalls.calls : null].flatMap(objects);
        return ([result.toolName, details.tool].some((name) => typeof name === "string" && isToolNamed(name, "resume_session")) ||
            inner.some((call) => {
                const given = typeof call.args === "string" ? parsedLine(Buffer.from(call.args)) : call.arguments;
                return handsWords(String(call.name)) || judge(String(call.name), isObj(given) ? given : {}).conversation === true;
            }));
    };
    /** What a result, or a typed command, answers. `calls`: those of the message before it. */
    const judgedAnswer = (record, calls) => {
        const typed = piMessage(record, "bashExecution");
        if (typed !== null)
            return judge("bash", { command: typed.command });
        const result = piMessage(record, "toolResult");
        if (result === null)
            return null;
        const call = calls().get(String(result.toolCallId)) ?? { places: [], unknown: true };
        return handsOver(result) ? { ...call, conversation: true } : call;
    };
    return {
        answered(record, at) {
            const made = judged(record);
            if (made !== null)
                last = made;
            return judgedAnswer(record, () => (last ??= callsBefore(at)));
        },
        places(record) {
            const typed = piMessage(record, "bashExecution");
            const calls = typed === null ? callsOf(record) : [{ name: "bash", args: { command: typed.command } }];
            return calls.flatMap((call) => {
                const judgement = FILE_TOOLS.has(call.name) || SHELLS.has(call.name) ? judge(call.name, call.args) : null;
                // what is held back names no repository
                return judgement === null || judgement.conversation === true ? [] : judgement.places;
            });
        },
        isConversation: (file) => (isAbsolute(file) && leadsToConversation(file)) || namesOurAnswer(file),
    };
}
//# sourceMappingURL=pi_calls.js.map