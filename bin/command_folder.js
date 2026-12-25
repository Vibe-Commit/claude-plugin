/**
 * IN WHICH FOLDER DID A SHELL COMMAND RUN? The transcript says where a command began, not where its `cd` took it. The service credits a commit to the
 * repository whose copy shows the command, so `cd ../other && git commit` would count for the wrong one.
 *
 * Three answers:
 *   - a FOLDER: where it began, or the folder of a plain `cd` in it. Several `cd`s are told too, when every place they can have led to lies in one repository;
 *   - `elsewhere`: the command points to another place and nobody can tell which: a `cd` into a variable, `pushd`, git's own `-C`, `GIT_DIR`, `ssh`, `docker`;
 *   - `unread`: it stayed in the repository it began in, but goes through something that can't be read here: a script, `env`, `sudo`, `xargs`, another shell.
 *     That nearly always stays there too, so the caller decides by what it knows of the session.
 *
 * ⛔ When in doubt it is `elsewhere`: a commit that isn't credited is missing, one credited to the wrong repository can't be taken back.
 */
import { statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { invokesGitCommit } from "./commit_command.js";
/** What takes a command, or git, to another place. `git -C` and `env -C` are `movesFolder`'s. ⛔ Each pattern here reads a text of any length in one pass. */
const POINTS = [/(?:^|[^\w./-])(?:chdir|pushd|popd|ssh|docker|podman|su)(?![\w./=-])/, /--git-dir|--work-tree|--chdir|\bGIT_DIR\b|\bGIT_WORK_TREE\b|\bGIT_COMMON_DIR\b|\bCDPATH\b|core\.worktree/i];
const UNREAD = [
    /(?:^|[^\w./-])(?:[\w./-]*\/bin\/)?(?:eval|source|exec|env|xargs|parallel|foreach|sudo|sh|bash|zsh|dash|ksh|fish|pwsh|powershell)(?![\w./=-])/,
    /(?:^|[;&|(\n])[ \t]*\.\s/,
    /\S\.(?:sh|bash|zsh|command)\b/,
];
/** These read a text as commands, by their name or by their path (`/bin/bash`): then what stands in quotes, or in a heredoc, is read here too. */
const RUNS_TEXT = /(?:^|[^\w./-])(?:[\w./-]*\/bin\/)?(?:eval|sh|bash|zsh|dash|ksh|fish|pwsh|powershell|ssh|su)(?![\w./=-])/;
/**
 * Words in plain quotes behind a command, such as a commit's message: what they say moves nothing. ⛔ Several words: one alone can be a program or a folder. And
 * the closing quote has to end them: a mark that is no pair, in a comment, must not swallow the commands up to the next one.
 */
const QUOTED_WORDS = /(?<=[^\s;&|({][ \t]|=)(?:\x27[^\x27\s]*\s[^\x27]*\x27|\x22[^\x22$\x60\\\s]*\s[^\x22$\x60\\]*\x22)(?=[\s;&|)]|$)/g;
const ANY_CD = /(?:^|[^\w./-])cd(?![\w./=-])/g;
/** `cd <folder>` as a whole command, wherever it stands, the folder as one plain word. The quotes (`\x22`, `\x27`, `\x60`) are escapes for the source checks, which count them. */
const PLAIN_CD = /(?:^|[\s;&|({])cd[ \t]+(?:\x27([^\x27\n]+)\x27|\x22([^\x22$\x60\\\n]+)\x22|([^\s\x27\x22$\x60\\;&|<>(){}*?[\]!#-][^\s\x27\x22$\x60\\;&|<>(){}*?[\]!]*))(?=[ \t]*(?:$|[;&|)}\n]))/g;
const LEADING_CD = /^\s*cd\s+(?:\x27([^\x27\n]+)\x27|\x22([^\x22$\x60\\\n]+)\x22|([^\s\x27\x22$\x60\\;&|<>(){}*?[\]!#-][^\s\x27\x22$\x60\\;&|<>(){}*?[\]!]*))[ \t]*(?:&&|;|\n)/;
/** `-C <folder>` of a program that is not git: `make -C web`. `grep -C 3` names no folder. */
const OTHER_C = /[ \t]-C[ \t]*(?:(?:\x27([^\x27\n]+)\x27|\x22([^\x22$\x60\\\n]+)\x22|([^\s\x27\x22$\x60\\;&|<>(){}*?[\]!#-][^\s\x27\x22$\x60\\;&|<>(){}*?[\]!]*))|\S)/g;
const HEREDOC = /(?<!<)<<-?[ \t]*(?:\x27([A-Za-z_]\w*)\x27|\x22([A-Za-z_]\w*)\x22|([A-Za-z_]\w*))/g;
/** With more places it can have been in than this, a command isn't read any further. */
const MAX_PLACES = 64;
/** One that can't be asked (a name too long, a folder nobody may enter) is none. */
function isFolder(path) {
    try {
        return statSync(path, { throwIfNoEntry: false })?.isDirectory() === true;
    }
    catch {
        return false;
    }
}
/** More heredocs than this on one line are read as none. */
const MAX_HEREDOCS = 8;
/** Whether a `<<` opens a heredoc, by what stands before it on its line: no comment, and no open quote. ⛔ When in doubt it opens none: then the text is read. */
function opensHeredoc(before) {
    const own = before.slice(before.lastIndexOf("$(") + 1);
    return !before.includes("#") && ["\x22", "\x27"].every((quote) => own.split(quote).length % 2 === 1);
}
/** Git's commands that take a message. */
const TAKES_MESSAGE = new Set(["commit", "tag", "notes", "merge"]);
/**
 * Whether that heredoc is a message for git: `git commit -F - <<'EOF'`, `git commit -m "$(cat <<'EOF'`. Nothing runs that, whatever it says. ⛔ Its end word has to
 * stand in quotes (without them the shell runs a `$(…)` in the text), and nothing may take it on through a `|`.
 */
function isMessage(line, opened) {
    if (opened[3] !== undefined || line.slice(opened.index).includes("|"))
        return false;
    const parts = partsOf(line.slice(0, opened.index));
    const last = parts.pop();
    const words = wordsOf(last.trim() === "cat" && parts.at(-1)?.endsWith("$") === true ? parts.pop() : last);
    return isGit(words[0] ?? "") && words.some((word) => TAKES_MESSAGE.has(word));
}
/** `bare`: the command without the text of its heredocs. `script`: that text, but for git's own. A command with a heredoc that never ends is left as it is. */
function splitHeredocs(command) {
    if (!command.includes("<<"))
        return { bare: command, script: "" };
    const out = [];
    const script = [];
    let waiting = [];
    let next = 0;
    let message = false;
    for (const line of command.split("\n")) {
        if (next === waiting.length) {
            out.push(line);
            const found = line.includes("<<") ? [...line.matchAll(HEREDOC)] : [];
            const opened = found.length > MAX_HEREDOCS ? [] : found.filter((m) => opensHeredoc(line.slice(0, m.index)));
            waiting = opened.map((m) => m[1] ?? m[2] ?? m[3]);
            next = 0;
            message = opened.length === 1 && isMessage(line, opened[0]);
            continue;
        }
        const end = /^[ \t]*([A-Za-z_]\w*)(?=\s|\)|$)/.exec(line);
        if (end !== null && end[1] === waiting[next]) {
            next += 1;
            out.push(line.slice(end[0].length));
        }
        else if (!message)
            script.push(line);
    }
    return next === waiting.length ? { bare: out.join("\n"), script: script.join("\n") } : { bare: command, script: "" };
}
/** Whether a heredoc's text has a commit: one the service would count, since it reads those lines as commands, or one in quotes that another shell runs. */
const holdsCommit = (script) => script.includes("git") && script.includes("commit") && (RUNS_TEXT.test(script) || invokesGitCommit(script) || script.split("\n").some((line) => line.includes("commit") && invokesGitCommit(line)));
/** Without what is said in quotes, but for a folder's name behind a `cd`. */
const withoutQuotedWords = (text) => text.replace(QUOTED_WORDS, (quoted, at) => (/(?:^|[\s;&|({])cd[ \t]$/.test(text.slice(Math.max(0, at - 5), at)) ? quoted : "_"));
const runsText = (text) => RUNS_TEXT.test(withoutQuotedWords(text));
/** The text without its quoted words, unless something can run them: a shell, or what a `<<<` is given to. */
const readable = (text, run = runsText(text)) => (run || text.includes("<<<") ? text : withoutQuotedWords(text));
/** A folder's name as the shell reads it: only an unquoted `~` is the home folder, and `~name` is somebody else's (null). */
function named(home, m) {
    const quoted = m[1] ?? m[2];
    if (quoted !== undefined)
        return (base) => resolve(base, quoted);
    const word = m[3];
    if (word === "~" || word.startsWith("~/"))
        return () => join(home, word.slice(2));
    return word.startsWith("~") ? null : (base) => resolve(base, word);
}
/** The commands of a text, cut where one can end. A `$(…)` or a bracket begins one of its own. */
const partsOf = (text) => text.replace(/[;&|(]/g, "\n").split("\n");
const wordsOf = (part) => part.replaceAll("\t", " ").split(" ").filter((word) => word !== "");
const isGit = (word) => word === "git" || word.endsWith("/git");
/** Whether git is told another folder (`git -C <folder> …`, before git's own command: `git commit -C HEAD` takes a message), or `env` or `sudo` is (`env -C`, `sudo -D`). */
function movesFolder(part) {
    if (!part.includes("-C") && !part.includes("-D"))
        return false;
    let program = null;
    let skip = false;
    for (const raw of wordsOf(part)) {
        // the command can stand in quotes that another shell reads
        const word = raw.replace(/^[\x22\x27\x60{]+/, "");
        if (skip)
            skip = false;
        else if (program === "git" && word === "-c")
            skip = true;
        else if (program !== null && word.startsWith("-")) {
            if (word.startsWith("-C") || (program === "env" && word.startsWith("-D")))
                return true;
        }
        else if (isGit(word))
            program = "git";
        else if (/(?:^|\/)(?:env|sudo)$/.test(word))
            program = "env";
        else if (program === "git")
            program = null;
    }
    return false;
}
/** `cwd`: where the command began. `rootOf`: the nearest git work tree of a folder, or null. `prefixed`: the agent puts something before it that isn't recorded. */
export function commandPlace(command, cwd, home, rootOf, prefixed = false) {
    const { bare: spoken, script } = splitHeredocs(command.replace(/\\\r?\n/g, " "));
    const run = runsText(spoken);
    const bare = readable(spoken, run);
    const isUnread = (text) => prefixed || UNREAD.some((way) => way.test(text));
    // What stands in a heredoc is read when something here can run it, or when the service would count a commit in it. ⛔ Each text's quotes are its own.
    const text = script !== "" && (isUnread(bare) || holdsCommit(script)) ? `${bare}\n${run ? script : readable(script)}` : bare;
    const parts = partsOf(text);
    if (POINTS.some((way) => way.test(text)) || parts.some(movesFolder))
        return "elsewhere";
    // every folder it can have been in, one `cd` after the other: a failed one, or one in brackets, leaves it where it was
    let places = [cwd];
    const plain = [...text.matchAll(PLAIN_CD)];
    if (plain.length !== [...text.matchAll(ANY_CD)].length)
        return "elsewhere";
    const leads = LEADING_CD.test(text);
    for (const [n, cd] of plain.entries()) {
        const to = named(home, cd);
        const next = to === null ? [] : [...new Set(places.map(to))].filter(isFolder);
        // a folder that isn't there: perhaps a clone that the command deleted again
        if (next.length === 0)
            return "elsewhere";
        places = n === 0 && leads ? next : [...new Set([...places, ...next])];
        if (places.length > MAX_PLACES)
            return "elsewhere";
    }
    for (const part of parts) {
        if (!part.includes("-C"))
            continue;
        if (part.trimStart().replaceAll("\t", " ").split(" ", 4).some(isGit))
            continue; // `git commit -C HEAD`: git's own `-C <folder>` is asked for above
        for (const m of part.matchAll(OTHER_C)) {
            const to = m[1] ?? m[2] ?? m[3];
            if (to === undefined)
                return "elsewhere";
            places = [...new Set([...places, ...places.map((place) => resolve(place, to)).filter(isFolder)])];
            if (places.length > MAX_PLACES)
                return "elsewhere";
        }
    }
    const began = rootOf(cwd);
    const roots = new Set(places.map(rootOf));
    // where it began in no repository, a commit can only have been made in the others
    if (began === null)
        roots.delete(null);
    if (roots.size > 1)
        return "elsewhere";
    const folder = places.find((place) => rootOf(place) !== null) ?? places[0];
    if (!isUnread(text))
        return { folder };
    return rootOf(folder) === began ? "unread" : "elsewhere";
}
/** A path as Pi reads it: `~` is the home folder, `file://` is decoded, and `@name` and a blank in front stay part of the name. Null: it names no place here. */
export function piPath(home, cwd, raw) {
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
//# sourceMappingURL=command_folder.js.map