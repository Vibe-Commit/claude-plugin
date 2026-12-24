/**
 * The conversation-file rule (RU2, the file lane of `vibecommit read`).
 *
 * `vibecommit read` writes a recorded conversation (often a teammate's) to `<workspace>/.vibecommit/conversations/`. An agent that then reads,
 * greps or prints that file would carry the conversation's text into its OWN transcript, and capture would upload it with the reader's session.
 * The read marker on every heading is the server's backstop; this module is the client's rule: the result of any tool call whose input names a
 * path under that folder is withheld, in every copy, the way an out-of-tree file's content is.
 *
 * What counts as naming it, read the way the thing that USES the text reads it:
 *  - LITERALLY, in every string (`namesConversationFolder`): `.vibecommit/conversations` as a path segment pair, or the `.vibecommit` folder itself
 *    (bare or with a trailing separator: a search of it reaches the files). Matched after NFKC and lower-casing (so `ſ`, full-width letters and case
 *    fold), with quotes as boundaries, again with quotes removed, and again with backslashes removed (`/` and `\` both separate). `.vibecommit/<any other name>` does NOT count, so a read
 *    of capture's own state (`~/.vibecommit/logs/...`) keeps its result; the bare `~/.vibecommit` folder does count (the safe direction).
 *  - AS A SHELL EXPANDS IT, only where something expands it: an UNQUOTED shell word (`command`, `cmd`), and the path-taking tool keys (`path`,
 *    `file_path`, the Glob tool's `pattern`, Grep's `glob`). Braces expand to their literal alternatives first, as bash does (`.vi{b,x}ecommit`,
 *    `{src,.vibecommit}`; `.{0,90}` is `.0 .90`, no folder), as do sequences `{1..3}` and zsh's alternation `(a|b)`; a trailing zsh glob qualifier
 *    (`(DN)`) is dropped, and its `D` lets a wildcard match a leading dot. Then each word is matched as a glob: a segment that could match `.vibecommit`
 *    (it must start with a dot, unless `D`: a shell's `*` skips dot-files) followed by nothing or by a segment that could match `conversations`. A quoted
 *    string, a decoded `$'…'`, Grep's content `pattern` and every other key are read literally only, so a regex like `.*` never counts there.
 *  - A shell command is split into words the way the shell does: single, double and `$'…'` quotes (ANSI-C escapes decoded, `\xHH` bytes as UTF-8, then
 *    NFKC), backslash escapes, comments, heredoc bodies (data, read literally only), and an option's value after `=` (`--path=…`, `if=…`).
 *    Redirections are operators (`2>&1`, `&>`, `> out`, `< in`): a descriptor is no word, a file is a place but never an argument, and a here-string
 *    `<<<` takes one word of data.
 *  - A LITERAL script handed to a shell is read as a shell command in turn, to `MAX_SCRIPT_DEPTH` levels: `<shell> [flags] -c '…'` (`bash -l -c`,
 *    `-o pipefail -c`), a heredoc or here-string fed to bash, sh or zsh, `$(…)` and backquotes anywhere (unquoted heredoc bodies included), `eval` with literal
 *    arguments, and one literal `echo`/`printf` argument piped straight to a shell. A heredoc fed to any other program is read literally only.
 *  - A Codex `exec` program is JavaScript: its string literals are decoded, the ones passed as `cmd` / `command` are read as shell commands, and every one
 *    is read literally.
 *
 * Links (`callReachesConversationFolder`, `programReachesConversationFolder`): a search root (a Grep or Glob `path`, a Glob pattern's and a Grep glob's
 * literal prefix) and the first `MAX_SHELL_TOKENS` path-like words of a shell command (an option's value after `=`, a glob word's literal prefix) are
 * resolved PHYSICALLY from the call's folder, so a read through a link into the folder is withheld; a `..` after a link is taken from the link's target,
 * as the kernel does. A word of more than `MAX_TOKEN_COMPONENTS` components is not walked: it counts when its text holds `.vibecommit` or
 * `vibecommit/conversations` (fails closed). A PATH key (a Read path) is resolved by the redactor's containment check.
 *
 * Follow-up deliveries (`backgroundRefs`): a background task a withheld call started is named by its id (`backgroundTaskId`) and by its output file
 * (`…/<id>.output`); a later call that names either (TaskOutput, BashOutput, a Read of the file) is withheld too. Codex polls (`write_stdin`, `wait`)
 * inherit the call's mark through the session and cell maps (`codex_folders.ts`, and `redact.ts` within one span).
 *
 * Stated residuals (the RU2 critical gap the plan accepted): anything that needs the shell to EVALUATE it (a `cd` then a relative path, a variable,
 * the OUTPUT of `$(…)`, an alias, a function, a script file that opens the folder), a glob that depends on earlier shell state (`shopt -s dotglob`,
 * then `?vibecommit`) or on the user's shell options (`.zshrc` / `.zprofile`: `extendedglob`, `globdots`), a string the command constructs (a
 * `printf %s` format, a decoder, a variable, a pipe through another program), a Codex `cmd` passed as a JavaScript variable, a heredoc fed to a program
 * other than a shell (read literally only), rarer ways to hand a shell a script (options after `-c`: `bash -c -- '…'`, `-c -e`; `|& sh`, a newline after
 * `|`, `| sh -`, `| sh -s -- a`; `sh <(echo …)`, `bash /dev/stdin <<EOF`, `source /dev/stdin <<EOF`; a here-string or heredoc placed BEFORE the shell's
 * name, `<<< '…' bash`, `<<'EOF' bash`), arithmetic `(( n <<= 1 ))` (read as a heredoc start, so the lines after it get the literal check only), bash 5's
 * stepped sequences (`{b..b..1}`), a quoted
 * piece inside a zsh group (`(".vibe"|x)commit`), zsh's recursive `**\/*(D)` (the recursive-search class), a recursive search from the project root that
 * ignores `.gitignore` and `find -path`/`-name` patterns (the same class), a path past a shell command's first `MAX_SHELL_TOKENS` path-like words, a
 * delivery the transcript does not link to its call, a copy, move or hard link of the file made by one call and read by a later call (only symbolic
 * links are followed: `cp .vibecommit/conversations/x.md notes.md`, then `cat notes.md`), and the model quoting the text in its own words.
 *
 * ⛔ LINEAR, and every bound FAILS CLOSED (the call is withheld). It runs in the hook, on every tool input, over strings that can be megabytes (a Codex
 * argument document). No regular expression: each reading is one pass. Expansion finds its groups in one pass with a stack (at most `MAX_OPEN_GROUPS`
 * open, `MAX_GROUP_NESTING` deep), runs only on words of at most `MAX_BRACE_WORD_LENGTH` characters (a zsh group's region is not scanned past it),
 * yields at most `MAX_BRACE_WORDS` words per word and `MAX_CALL_EXPANSIONS` per tool call; scripts are read to `MAX_SCRIPT_DEPTH` levels and at most
 * `MAX_SUBSTITUTIONS` substitutions per command; an `echo` / `printf` of more than `MAX_ECHO_WORDS` words piped straight to a shell is withheld.
 * A glob segment is matched against two fixed names of 11 and 13 characters.
 */
import { lstatSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { joinRaw, pathTooLong, physicalPath } from "./physical_path.js";
const FOLDER = ".vibecommit";
const SUBFOLDER = "conversations";
/** The most path-like words of one shell command (or program) that are resolved for links. */
export const MAX_SHELL_TOKENS = 16;
/** The most components a relative word's walk takes; a longer word is judged by its text (`overCapNamesFolder`). */
const MAX_TOKEN_COMPONENTS = 64;
/** The most words one word's expansion (braces, sequences, zsh alternation) yields; past it the word FAILS CLOSED. */
const MAX_BRACE_WORDS = 256;
/** The most words all expansions in ONE TOOL CALL yield (every command, `cmd` literal and path of it, one budget); past it the call FAILS CLOSED. */
const MAX_CALL_EXPANSIONS = 4096;
/** The longest word expansion runs on; a longer word with an active brace or group FAILS CLOSED. */
const MAX_BRACE_WORD_LENGTH = 1024;
/** Literal scripts handed to a shell (`sh -c`, a heredoc, `eval`, `echo … | sh`, `$(…)`, backquotes) are read to this depth; deeper FAILS CLOSED. */
const MAX_SCRIPT_DEPTH = 4;
/** The most command substitutions one command is read for; more FAILS CLOSED. */
const MAX_SUBSTITUTIONS = 256;
/** A QUOTED `*`, `?`, `[`, `]`, `{`, `}` or `,` in a shell word: one character, never active, never a name's letter. */
const QUOTED = "\u0001";
const PATCH_BEGIN = "*** Begin Patch";
const PATCH_END = "*** End Patch";
// ---------------------------------------------------------------------------
// Names: segments, literal and glob
// ---------------------------------------------------------------------------
/** Where a path token ends in free text, JSON text or a list: whitespace, quotes, and shell and list punctuation. */
function isBoundary(code) {
    return (code <= 0x20 || // whitespace and control characters
        code === 0x22 || // "
        code === 0x27 || // '
        code === 0x60 || // `
        code === 0x3b || // ;
        code === 0x7c || // |
        code === 0x26 || // &
        code === 0x28 || // (
        code === 0x29 || // )
        code === 0x3c || // <
        code === 0x3e || // >
        code === 0x2c || // ,
        code === 0x3d || // =
        code === 0x3a || // :
        code === 0x7b || // {
        code === 0x7d // }
    );
}
function isGlobChar(code) {
    return code === 0x2a || code === 0x3f || code === 0x5b; // * ? [
}
function hasGlob(text) {
    for (let i = 0; i < text.length; i += 1)
        if (isGlobChar(text.charCodeAt(i)))
            return true;
    return false;
}
/** Does a word hold an active glob, brace or zsh group character (a quoted one is `QUOTED`)? */
function expands(text) {
    for (let i = 0; i < text.length; i += 1) {
        const code = text.charCodeAt(i);
        if (isGlobChar(code) || code === 0x7b || code === 0x28)
            return true;
    }
    return false;
}
/**
 * Does the glob `pattern` match the whole of `name`? `*`, `?` and `[…]` (with `!`/`^` negation and ranges); an unclosed `[` is a literal. The classic
 * two-pointer match with one backtrack point: O(len(pattern) × len(name)), and `name` is at most 13 characters here.
 */
function globMatches(pattern, name) {
    let p = 0;
    let n = 0;
    let star = -1;
    let mark = 0;
    while (n < name.length) {
        const c = pattern[p];
        if (c === "*") {
            star = p;
            mark = n;
            p += 1;
            continue;
        }
        if (c === "?") {
            p += 1;
            n += 1;
            continue;
        }
        if (c === "[") {
            const close = pattern.indexOf("]", p + 2);
            if (close !== -1) {
                let i = p + 1;
                const negate = pattern[i] === "!" || pattern[i] === "^";
                if (negate)
                    i += 1;
                let hit = false;
                for (; i < close; i += 1) {
                    if (pattern[i + 1] === "-" && i + 2 < close) {
                        if (name[n] >= pattern[i] && name[n] <= pattern[i + 2])
                            hit = true;
                        i += 2;
                    }
                    else if (pattern[i] === name[n])
                        hit = true;
                }
                if (hit !== negate) {
                    p = close + 1;
                    n += 1;
                    continue;
                }
            }
            else if (name[n] === "[") {
                p += 1;
                n += 1;
                continue;
            }
        }
        else if (c !== undefined && c === name[n]) {
            p += 1;
            n += 1;
            continue;
        }
        if (star === -1)
            return false;
        p = star + 1;
        mark += 1;
        n = mark;
    }
    while (pattern[p] === "*")
        p += 1;
    return p === pattern.length;
}
/** A segment with a trailing `]` or `)` that closes a list rather than a glob class (`[src,.vibecommit]` in JSON or free text). */
function trimCloser(segment) {
    // A segment that holds `[` keeps its `]` (a glob class). One scan for `[`, then one for the trailing closers: linear.
    if (segment.includes("["))
        return segment;
    let end = segment.length;
    while (end > 0 && (segment[end - 1] === "]" || segment[end - 1] === ")"))
        end -= 1;
    return segment.slice(0, end);
}
/**
 * Can this segment name the folder? Literally: exactly. As a glob: one that matches it and starts with a dot (a shell's `*` skips dot-files), or any
 * matching glob when `dot` (a zsh `(D)` qualifier).
 */
function isFolderSegment(segment, mode, dot = false) {
    if (mode === "literal")
        return trimCloser(segment) === FOLDER;
    return segment === FOLDER || ((dot || segment.startsWith(".")) && hasGlob(segment) && globMatches(segment, FOLDER));
}
/** After the folder: the conversations folder, exactly, or (as a glob) a pattern that matches it. */
function isSubfolderSegment(segment, mode) {
    if (mode === "literal")
        return trimCloser(segment) === SUBFOLDER;
    return segment === SUBFOLDER || (hasGlob(segment) && globMatches(segment, SUBFOLDER));
}
/**
 * Does one path token name the folder (a folder segment followed by nothing, or by the conversations segment)? One pass over the segments; empty and `.`
 * segments between the two are skipped.
 */
function tokenNamesFolder(token, backslash, mode, dot = false) {
    let pending = false; // the last real segment was a folder segment
    let start = 0;
    for (let i = 0; i <= token.length; i += 1) {
        if (i !== token.length) {
            const code = token.charCodeAt(i);
            if (code !== 0x2f && !(backslash && code === 0x5c))
                continue;
        }
        if (i > start && !(i === start + 1 && token.charCodeAt(start) === 0x2e)) {
            const segment = token.slice(start, i);
            if (pending && isSubfolderSegment(segment, mode))
                return true;
            pending = isFolderSegment(segment, mode, dot);
        }
        start = i + 1;
    }
    return pending;
}
/** Split free text into path tokens at boundaries, and ask each token literally. */
function textNamesFolder(text, backslash) {
    let start = 0;
    for (let i = 0; i <= text.length; i += 1) {
        if (i === text.length || isBoundary(text.charCodeAt(i))) {
            if (i > start && tokenNamesFolder(text.slice(start, i), backslash, "literal"))
                return true;
            start = i + 1;
        }
    }
    return false;
}
/** Does this text NAME the conversation folder literally (see the module note)? Two linear readings; no glob or brace is expanded. */
export function namesConversationFolder(text) {
    if (text.length < FOLDER.length && isAscii(text))
        return false;
    // Quotes as boundaries (`open('~/.vibecommit/'+f)`), then quotes removed (`'.vibe''commit'`), then backslashes removed too.
    // Each reading can match only where it holds the folder's name: a native substring scan first.
    const raw = text.normalize("NFKC").toLowerCase();
    if (raw.includes(FOLDER) && textNamesFolder(raw, true))
        return true;
    const base = raw.replaceAll('"', "").replaceAll("'", "");
    if (base !== raw && base.includes(FOLDER) && textNamesFolder(base, true))
        return true;
    if (!base.includes("\\"))
        return false;
    const unescaped = base.replaceAll("\\", "");
    return unescaped.includes(FOLDER) && textNamesFolder(unescaped, false);
}
/**
 * ASCII only: NFKC leaves it as it is, so text shorter than the folder's name cannot spell it in any reading (each removes characters, never adds).
 * Many tiny strings (a program of short escaped literals) are turned away without normalizing them.
 */
function isAscii(text) {
    for (let i = 0; i < text.length; i += 1)
        if (text.charCodeAt(i) > 0x7f)
            return false;
    return true;
}
/** `a..e` (single letters or single digits, either direction): the sequence, or null. */
function sequenceOf(body) {
    if (body.length !== 4 || body[1] !== "." || body[2] !== ".")
        return null;
    const from = body.charCodeAt(0);
    const to = body.charCodeAt(3);
    const letter = (c) => (c >= 0x61 && c <= 0x7a) || (c >= 0x30 && c <= 0x39);
    if (!letter(from) || !letter(to))
        return null;
    const out = [];
    const step = from <= to ? 1 : -1;
    for (let c = from;; c += step) {
        out.push(String.fromCharCode(c));
        if (c === to)
            break;
    }
    return out;
}
/** The text of a group's pieces (a qualifier's letters). */
function flatText(pieces) {
    return pieces.map((piece) => (typeof piece === "string" ? piece : "inline" in piece ? flatText(piece.inline) : "")).join("");
}
/**
 * A word's expansion structure, in ONE pass with a stack of open groups (`{` and `(`): `{a,b}` and `(a|b)` (zsh alternation) are groups, `{x..y}` is a
 * sequence, a trailing `(…)` with no `|` is a zsh glob qualifier (removed; `D` sets `dot`), and anything else (`{}`, `{a}`, an unmatched `{` or `(`) is
 * text whose inner groups still expand, as the shells read it. Each character is read once; closing an unmatched group moves one reference.
 */
function wordStructure(word) {
    const root = [];
    const stack = [];
    let pieces = root;
    let start = 0;
    let dot = false;
    const text = (end) => {
        if (end > start)
            pieces.push(word.slice(start, end));
    };
    for (let i = 0; i < word.length; i += 1) {
        const code = word.charCodeAt(i);
        const top = stack.length === 0 ? undefined : stack[stack.length - 1];
        if (code === 0x7b || code === 0x28) {
            if (stack.length >= MAX_OPEN_GROUPS)
                return null;
            text(i);
            const frame = { parent: pieces, close: code === 0x7b ? 0x7d : 0x29, alternatives: [], current: [] };
            stack.push(frame);
            pieces = frame.current;
            start = i + 1;
        }
        else if (top !== undefined && ((code === 0x2c && top.close === 0x7d) || (code === 0x7c && top.close === 0x29))) {
            text(i);
            top.alternatives.push(top.current);
            top.current = [];
            pieces = top.current;
            start = i + 1;
        }
        else if (top !== undefined && code === top.close) {
            text(i);
            stack.pop();
            top.alternatives.push(top.current);
            pieces = top.parent;
            start = i + 1;
            if (top.alternatives.length >= 2) {
                pieces.push({ alternatives: top.alternatives });
                continue;
            }
            const only = top.alternatives[0];
            if (top.close === 0x29 && i === word.length - 1 && stack.length === 0) {
                if (flatText(only).includes("d"))
                    dot = true;
                continue;
            }
            const sequence = top.close === 0x7d && only.length === 1 && typeof only[0] === "string" ? sequenceOf(only[0]) : null;
            if (sequence !== null)
                pieces.push({ alternatives: sequence.map((c) => [c]) });
            else
                pieces.push({ inline: top.close === 0x7d ? ["{", { inline: only }, "}"] : [{ inline: only }] });
        }
    }
    text(word.length);
    // Groups never closed are text: the open character, their alternatives with their separators, and the rest. One that holds only text joins its parent
    // as one string, so nesting grows only with the groups that do expand.
    while (stack.length > 0) {
        const frame = stack.pop();
        const parts = [frame.close === 0x7d ? "{" : "("];
        for (const alternative of frame.alternatives)
            parts.push(...alternative, frame.close === 0x7d ? "," : "|");
        parts.push(...frame.current);
        // `+`, not `join`: concatenation shares the parts (a rope), so a run of unclosed groups costs one step each, not a copy each.
        if (parts.every((part) => typeof part === "string"))
            frame.parent.push(parts.reduce((joined, part) => joined + part, ""));
        else
            frame.parent.push({ inline: parts });
    }
    return { pieces: root, dot };
}
/** The deepest nesting of groups `enumerate` follows; deeper FAILS CLOSED (it bounds the stack, not only the time). */
const MAX_GROUP_NESTING = 256;
/** The most groups open at once in one word; more FAILS CLOSED. */
const MAX_OPEN_GROUPS = 64;
/** Can this word expand to anything but itself? Only with a list (`,`), an alternation (`|`), a sequence (`..`) or a zsh group (`(`). */
function mayExpand(word) {
    return word.includes(",") || word.includes("|") || word.includes("..") || word.includes("(");
}
/** The words a structure expands to, in order; null when there would be more than `cap`, or groups nest deeper than `MAX_GROUP_NESTING`. Each step is bounded by `cap` strings. */
function enumerate(pieces, cap, depth = 0) {
    if (depth > MAX_GROUP_NESTING)
        return null;
    let out = [""];
    for (const piece of pieces) {
        let options;
        if (typeof piece === "string")
            options = [piece];
        else if ("inline" in piece) {
            const inner = enumerate(piece.inline, cap, depth + 1);
            if (inner === null)
                return null;
            options = inner;
        }
        else {
            options = [];
            for (const alternative of piece.alternatives) {
                const inner = enumerate(alternative, cap, depth + 1);
                if (inner === null)
                    return null;
                for (const option of inner)
                    options.push(option);
                if (options.length > cap)
                    return null;
            }
        }
        if (out.length * options.length > cap)
            return null;
        if (options.length === 1) {
            for (let k = 0; k < out.length; k += 1)
                out[k] += options[0];
            continue;
        }
        const next = [];
        for (const prefix of out)
            for (const option of options)
                next.push(prefix + option);
        out = next;
    }
    return out;
}
function callBudget() {
    return { words: MAX_CALL_EXPANSIONS };
}
/**
 * Does an EXPANDING word (an unquoted shell word, a path-taking key's value) name the folder once the shell or the tool expands it? Its expansion (braces,
 * sequences, zsh alternation), each word matched as a glob. FAILS CLOSED (true) past a bound: a word longer than `MAX_BRACE_WORD_LENGTH`, more than
 * `MAX_BRACE_WORDS` words, or more than the command's budget.
 */
function expandingWordNamesFolder(word, budget) {
    if ((!word.includes("{") && !word.includes("(")) || !mayExpand(word))
        return tokenNamesFolder(word, false, "glob");
    if (word.length > MAX_BRACE_WORD_LENGTH)
        return true;
    const structure = wordStructure(word);
    if (structure === null)
        return true;
    const { pieces, dot } = structure;
    const words = enumerate(pieces, Math.min(MAX_BRACE_WORDS, budget.words));
    if (words === null)
        return true;
    budget.words -= words.length;
    return words.some((w) => tokenNamesFolder(w, false, "glob", dot));
}
/**
 * Does a path-taking key's value (a Read, Grep or Glob `path`, a Glob `pattern`, a Grep `glob`) name the folder? Literally, or as the tool expands it.
 * `budget` is the call's (`inputNamesConversationFolder` shares one across every string of a call).
 */
export function pathNamesConversationFolder(value, budget = callBudget()) {
    if (namesConversationFolder(value))
        return true;
    const text = value.normalize("NFKC").toLowerCase();
    return text.includes(".") && expands(text) && expandingWordNamesFolder(text, budget);
}
/** Ends an unquoted word: whitespace, `;`, `|`, `&`, `(`, `)`, `<`, `>`, a backquote. */
function isWordBreak(code) {
    return code <= 0x20 || code === 0x3b || code === 0x7c || code === 0x26 || code === 0x28 || code === 0x29 || code === 0x3c || code === 0x3e || code === 0x60;
}
/** Starts something an unquoted run stops at: a break, a quote, a backslash, `$`, or `#`. */
function isSpecial(code) {
    return isWordBreak(code) || code === 0x27 || code === 0x22 || code === 0x5c || code === 0x24 || code === 0x23;
}
/** A quoted run: its glob, group and list characters as `QUOTED`. One scan; a run without any is returned as it is. */
function quotedText(text) {
    let out = null;
    let start = 0;
    for (let i = 0; i < text.length; i += 1) {
        const code = text.charCodeAt(i);
        if (!isGlobChar(code) && code !== 0x5d && code !== 0x7b && code !== 0x7d && code !== 0x2c && code !== 0x28 && code !== 0x29 && code !== 0x7c)
            continue;
        out ??= [];
        out.push(text.slice(start, i), QUOTED);
        start = i + 1;
    }
    if (out === null)
        return text;
    out.push(text.slice(start));
    return out.join("");
}
function hexValue(code) {
    if (code >= 0x30 && code <= 0x39)
        return code - 0x30;
    if (code >= 0x61 && code <= 0x66)
        return code - 0x57;
    if (code >= 0x41 && code <= 0x46)
        return code - 0x37;
    return -1;
}
/** Up to `max` hex digits from `at`: the value and where they end, or null when there is none. */
function readHex(s, at, max) {
    let value = 0;
    let end = at;
    while (end < s.length && end - at < max && hexValue(s.charCodeAt(end)) !== -1) {
        value = value * 16 + hexValue(s.charCodeAt(end));
        end += 1;
    }
    return end === at ? null : { value, end };
}
/** Single-character escapes. ESC is built from its code (src/term.ts alone writes escape sequences as text). */
const SIMPLE_ESCAPES = {
    n: "\n",
    t: "\t",
    r: "\r",
    a: String.fromCharCode(0x07),
    b: "\b",
    e: String.fromCharCode(0x1b),
    E: String.fromCharCode(0x1b),
    f: "\f",
    v: "\v",
    "\\": "\\",
    "'": "'",
    '"': '"',
    "?": "?",
    "`": "`",
    "0": "\0",
};
function codePoint(value) {
    return value <= 0x10ffff ? String.fromCodePoint(value) : "";
}
/**
 * Decode one escape at `s[at]` (just past the backslash): ANSI-C (`$'…'`: `\xHH` and `\NNN` octal are BYTES, `\uHHHH`, `\UHHHHHHHH`, `\cX`, single
 * characters) or JavaScript (`\xHH`, `\uHHHH`, `\u{H…}`, single characters). Returns the text (or, for an ANSI-C byte, `byte`) and where it ends.
 */
function decodeEscape(s, at, dialect) {
    const c = s[at];
    if (c === undefined)
        return { text: "\\", end: at };
    if (c === "x") {
        const hex = readHex(s, at + 1, 2);
        if (hex === null)
            return { text: "\\x", end: at + 1 };
        return dialect === "ansi" ? { text: "", end: hex.end, byte: hex.value } : { text: codePoint(hex.value), end: hex.end };
    }
    if (c === "u" && dialect === "js" && s[at + 1] === "{") {
        const close = s.indexOf("}", at + 2);
        const hex = close === -1 || close - at > 10 ? null : readHex(s, at + 2, 8);
        return hex === null || hex.end !== close ? { text: "\\u", end: at + 1 } : { text: codePoint(hex.value), end: close + 1 };
    }
    if (c === "u" || (c === "U" && dialect === "ansi")) {
        const hex = readHex(s, at + 1, c === "u" ? 4 : 8);
        return hex === null ? { text: `\\${c}`, end: at + 1 } : { text: codePoint(hex.value), end: hex.end };
    }
    if (dialect === "ansi" && c >= "0" && c <= "7") {
        let value = 0;
        let end = at;
        while (end < s.length && end - at < 3 && s[end] >= "0" && s[end] <= "7") {
            value = value * 8 + (s.charCodeAt(end) - 0x30);
            end += 1;
        }
        return { text: "", end, byte: value & 0xff };
    }
    if (dialect === "ansi" && c === "c" && at + 1 < s.length)
        return { text: String.fromCharCode(s.charCodeAt(at + 1) & 0x1f), end: at + 2 };
    if (c === "\n")
        return { text: "", end: at + 1 };
    const simple = SIMPLE_ESCAPES[c];
    if (simple !== undefined)
        return { text: simple, end: at + 1 };
    return { text: dialect === "ansi" ? `\\${c}` : c, end: at + 1 };
}
/** Escaped bytes as text: UTF-8 (a lone or broken sequence decodes to U+FFFD, as a terminal shows it); plain ASCII needs no decoder. */
function bytesText(bytes) {
    let ascii = "";
    for (const b of bytes) {
        if (b > 0x7f)
            return Buffer.from(bytes).toString("utf8");
        ascii += String.fromCharCode(b);
    }
    return ascii;
}
/**
 * `$'…'` from `at` (just past the opening quote): decoded (bytes as UTF-8, then NFKC, so `\xc5\xbf` is `ſ`, read as `s`); returns the text and the
 * closing quote's index. The command was normalized before it was split, so a quote with no escape is its own text, and only a decoded character
 * outside ASCII needs NFKC again.
 */
function ansiQuoted(s, at) {
    let j = at;
    while (j < s.length && s.charCodeAt(j) !== 0x27 && s.charCodeAt(j) !== 0x5c)
        j += 1;
    if (j >= s.length || s.charCodeAt(j) === 0x27)
        return { text: s.slice(at, j), end: j };
    let text = s.slice(at, j);
    let bytes = null;
    let wide = false;
    while (j < s.length && s.charCodeAt(j) !== 0x27) {
        if (s.charCodeAt(j) === 0x5c) {
            const decoded = decodeEscape(s, j + 1, "ansi");
            j = decoded.end;
            if (decoded.byte !== undefined) {
                (bytes ??= []).push(decoded.byte);
                if (decoded.byte > 0x7f)
                    wide = true;
                continue;
            }
            if (bytes !== null) {
                text += bytesText(bytes);
                bytes = null;
            }
            text += decoded.text;
            if (decoded.text.length > 0 && decoded.text.charCodeAt(0) > 0x7f)
                wide = true;
        }
        else {
            if (bytes !== null) {
                text += bytesText(bytes);
                bytes = null;
            }
            const from = j;
            while (j < s.length && s.charCodeAt(j) !== 0x27 && s.charCodeAt(j) !== 0x5c)
                j += 1;
            text += s.slice(from, j);
        }
    }
    if (bytes !== null)
        text += bytesText(bytes);
    return { text: wide ? text.normalize("NFKC") : text, end: j };
}
/** The bodies of `heredocs` from `at` (the start of the line after the command line), in order; and where the command text resumes. */
function heredocBodies(s, at, heredocs) {
    const bodies = [];
    let i = at;
    for (const doc of heredocs) {
        const bodyStart = i;
        let bodyEnd = s.length;
        while (i < s.length) {
            const end = s.indexOf("\n", i);
            const lineEnd = end === -1 ? s.length : end;
            let start = i;
            if (doc.dash)
                while (start < lineEnd && s.charCodeAt(start) === 0x09)
                    start += 1;
            const done = lineEnd - start === doc.delimiter.length && s.startsWith(doc.delimiter, start);
            if (done)
                bodyEnd = i;
            i = end === -1 ? s.length : end + 1;
            if (done)
                break;
        }
        bodies.push({ text: s.slice(bodyStart, Math.min(bodyEnd, i)), doc });
    }
    return { end: i, bodies };
}
const SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh", "mksh", "fish", "ash", "busybox"]);
/** `sh`, `/bin/bash`: a shell's name. */
function isShell(word) {
    // Every name ends in `h` but `busybox`: most words are turned away without hashing them (this runs on every word until a command's shell is found).
    const last = word.plain.charCodeAt(word.plain.length - 1);
    if (last !== 0x68 && !(last === 0x78 && word.plain.endsWith("busybox")))
        return false;
    const slash = word.plain.lastIndexOf("/");
    return SHELLS.has(slash === -1 ? word.plain : word.plain.slice(slash + 1));
}
/** Does this text hold anything a shell would read again (space, quote, escape, `$`, a backquote, a glob, a group, a separator, a comment)? A script of one plain word re-reads as itself. */
function needsReread(text) {
    for (let i = 0; i < text.length; i += 1) {
        const code = text.charCodeAt(i);
        if (code <= 0x20 || isSpecial(code) || isGlobChar(code) || code === 0x7b || code === 0x7e)
            return true;
    }
    return false;
}
/** A shell option that takes the next word as its value. */
const SHELL_OPTION_ARGS = new Set(["-o", "+o", "-O", "+O", "--rcfile", "--init-file"]);
/** The most words of an `echo` / `printf` command kept for the piped-literal check (its flags and one argument); a longer one piped straight to a shell FAILS CLOSED. */
const MAX_ECHO_WORDS = 8;
/** A file-descriptor number before a redirection (`2>`, `10>&1`): digits only. */
function isDescriptor(raw) {
    if (raw.length === 0 || raw.length > 4)
        return false;
    for (let i = 0; i < raw.length; i += 1)
        if (raw.charCodeAt(i) < 0x30 || raw.charCodeAt(i) > 0x39)
            return false;
    return true;
}
/** A duplication's operand that is a descriptor, not a file: `1`, `-`, `1-`. */
function isDescriptorOperand(raw) {
    return raw === "-" || isDescriptor(raw.endsWith("-") ? raw.slice(0, -1) : raw);
}
function shellRun(visit) {
    return { visit, stop: false, failed: false, substitutions: 0 };
}
/** The words of a shell command, the way the shell splits them, with every literal script it hands a shell (see `parseShell`). */
function shellWords(command, run) {
    parseShell(command.normalize("NFKC"), 0, 0, run, false);
}
/**
 * Parse shell text from `start`; when `inParen`, a substitution that ends at its unmatched `)` (returns the index past it). Each word goes to `run.visit`.
 * Per simple command it follows the literal scripts handed to a shell and parses each as a script one level deeper:
 *  - `<shell> [flags] -c <script>`; a heredoc fed to a shell; one literal `echo`/`printf` argument piped straight to a shell;
 *  - `eval` with literal arguments (joined by spaces);
 *  - `$(…)` and backquotes, anywhere (bare, in double quotes, in an unquoted heredoc body).
 * Past `MAX_SCRIPT_DEPTH` levels, or `MAX_SUBSTITUTIONS` substitutions, the command FAILS CLOSED (`run.failed`). Heredoc bodies fed to anything else are
 * data. Comments are skipped. In argument position a `(…)` attached to or starting a word is a zsh glob group, part of the word. Redirections are operators:
 * `[n]>`, `>>`, `>|`, `<`, `<>`, `&>`, `&>>`, `[n]>&m`, `[n]<&m` (a descriptor operand is no word; a file operand is visited as a place, never as an
 * argument), and a here-string `<<<` takes one word, which is data on the command's input, a script when the command is a shell. Linear: each character
 * is read by one parse (a nested script is a new string, at most as long as the text it came from, and the depth is bounded).
 */
function parseShell(s, start, depth, run, inParen) {
    const n = s.length;
    let text = [];
    let raw = [];
    let active = false;
    let dynamic = false;
    let inWord = false;
    let heredocs = [];
    let parens = 0;
    // The simple command being read: its word count and first word. Its words are kept only for `eval` and `echo` / `printf` (the checks at its end).
    let count = 0;
    let head = "";
    let kept = [];
    // The operand the next word is: a file (`> out`), a descriptor or a file (`>& 1`), a here-string (`<<< word`).
    let redirect = null;
    // A shell's arguments: none seen, its flags, a flag's value next, its `-c` script next, past them.
    const shell = { state: "none" };
    // The one literal an `echo` / `printf` pipes into the next command, or "over" when it had more words than `MAX_ECHO_WORDS` (a shell reading it fails closed).
    let piped = null;
    const nested = (script) => {
        if (run.stop || !needsReread(script))
            return;
        if (depth + 1 > MAX_SCRIPT_DEPTH) {
            run.failed = true;
            run.stop = true;
            return;
        }
        parseShell(script, 0, depth + 1, run, false);
    };
    const substitution = (from, at) => {
        run.substitutions += 1;
        if (run.substitutions > MAX_SUBSTITUTIONS || depth + 1 > MAX_SCRIPT_DEPTH) {
            run.failed = true;
            run.stop = true;
            return from.length;
        }
        return parseShell(from, at, depth + 1, run, true);
    };
    /** A backquoted command from `at` (just past the opening backquote) in `from`: parsed as a script; returns the index past the closing backquote. */
    const backquoted = (from, at) => {
        const inner = [];
        let j = at;
        while (j < from.length && from.charCodeAt(j) !== 0x60) {
            if (from.charCodeAt(j) === 0x5c && j + 1 < from.length && "`\\$".includes(from[j + 1])) {
                inner.push(from[j + 1]);
                j += 2;
            }
            else {
                inner.push(from[j]);
                j += 1;
            }
        }
        run.substitutions += 1;
        if (run.substitutions > MAX_SUBSTITUTIONS) {
            run.failed = true;
            run.stop = true;
        }
        else
            nested(inner.join(""));
        return j + 1;
    };
    /** The `$(…)` and backquotes of an unquoted heredoc body: the shell runs them, whatever reads the body. */
    const bodySubstitutions = (body) => {
        let j = 0;
        while (j < body.length && !run.stop) {
            const code = body.charCodeAt(j);
            if (code === 0x5c)
                j += 2;
            else if (code === 0x24 && body.charCodeAt(j + 1) === 0x28)
                j = substitution(body, j + 2);
            else if (code === 0x60)
                j = backquoted(body, j + 1);
            else
                j += 1;
        }
    };
    const add = (quoted, chunk) => {
        text.push(quoted ? quotedText(chunk) : chunk);
        raw.push(chunk);
        inWord = true;
    };
    // The `(` → `)` pairs of the word region a `(` is in (up to the next space, quote, backslash, `$`, backquote, `;`, `&`, `<` or `>`), found once per
    // region with a stack: each character is looked at once, however many `(` the region holds. A region longer than `MAX_BRACE_WORD_LENGTH` is not
    // scanned to its end: a group word that long FAILS CLOSED (as the expansion would), so the command stops there.
    const groupMatch = new Map();
    let regionEnd = -1;
    const groupClose = (at) => {
        if (at >= regionEnd) {
            groupMatch.clear();
            const open = [];
            let j = at;
            for (; j < n; j += 1) {
                const c = s.charCodeAt(j);
                if (c <= 0x20 || c === 0x27 || c === 0x22 || c === 0x5c || c === 0x24 || c === 0x60 || c === 0x3b || c === 0x26 || c === 0x3c || c === 0x3e)
                    break;
                if (j - at >= MAX_BRACE_WORD_LENGTH) {
                    run.failed = true;
                    run.stop = true;
                    return -1;
                }
                if (c === 0x28)
                    open.push(j);
                else if (c === 0x29 && open.length > 0)
                    groupMatch.set(open.pop(), j);
            }
            regionEnd = j;
        }
        return groupMatch.get(at) ?? -1;
    };
    /** One word of the current command: visited, then followed for a shell's `-c` script. A redirection's operand is no argument. */
    const onWord = (word) => {
        if (run.stop)
            return;
        if (redirect !== null) {
            const kind = redirect;
            redirect = null;
            // A here-string is data on the command's input (not a place): a script when a shell reads it.
            if (kind === "here") {
                if (shell.state === "flags")
                    nested(word.raw);
                return;
            }
            if (kind === "dup" && isDescriptorOperand(word.raw))
                return;
            if (run.visit(word))
                run.stop = true;
            return;
        }
        if (run.visit(word)) {
            run.stop = true;
            return;
        }
        if (count === 0)
            head = word.plain;
        count += 1;
        if (head === "eval" || ((head === "echo" || head === "printf") && kept.length < MAX_ECHO_WORDS))
            kept.push(word);
        switch (shell.state) {
            case "script":
                shell.state = "done";
                nested(word.raw);
                return;
            case "arg":
                shell.state = "flags";
                return;
            case "flags": {
                const f = word.raw;
                if (f.length > 1 && (f[0] === "-" || f[0] === "+")) {
                    if (SHELL_OPTION_ARGS.has(f))
                        shell.state = "arg";
                    else if (f[1] !== "-" && f.slice(1).includes("c"))
                        shell.state = "script";
                }
                else
                    shell.state = "done";
                return;
            }
            case "none":
                if (isShell(word))
                    shell.state = "flags";
                return;
            case "done":
                return;
        }
    };
    /** The word being read is a descriptor number (`2` in `2>&1`): dropped, not a word. */
    const dropWord = () => {
        text = [];
        raw = [];
        active = false;
        dynamic = false;
        inWord = false;
    };
    const flush = () => {
        if (!inWord)
            return;
        const joinedText = text.length === 1 ? text[0] : text.join("");
        const joinedRaw = raw.length === 1 ? raw[0] : raw.join("");
        const plain = joinedRaw.toLowerCase();
        const word = { text: joinedText === joinedRaw ? plain : joinedText.toLowerCase(), plain, raw: joinedRaw, expands: active, dynamic };
        text = [];
        raw = [];
        active = false;
        dynamic = false;
        inWord = false;
        onWord(word);
    };
    /** The current simple command ends (at `separator`): `eval`'s literal script, a piped literal into a shell, and what this one pipes into the next. */
    const endCommand = (separator) => {
        flush();
        redirect = null;
        if (run.stop)
            return;
        // `eval`'s literal arguments, joined: a new script only when one of them holds something the shell reads again (plain words re-read as themselves).
        if (head === "eval" && kept.length > 1 && kept.slice(1).every((w) => !w.dynamic) && kept.slice(1).some((w) => needsReread(w.raw))) {
            nested(kept.slice(1).map((w) => w.raw).join(" "));
        }
        // A shell with no `-c` reads its script from its input: the literal piped into it.
        if (piped !== null && shell.state === "flags") {
            if (piped === "over") {
                run.failed = true;
                run.stop = true;
                return;
            }
            nested(piped.raw);
        }
        piped = null;
        if (separator === "|" && (head === "echo" || head === "printf") && kept.length < count)
            piped = "over";
        else if (separator === "|" && (head === "echo" || head === "printf")) {
            let args = kept.slice(1);
            if (head === "echo")
                while (args.length > 0 && args[0].raw.length > 1 && args[0].raw[0] === "-" && [...args[0].raw.slice(1)].every((c) => "neE".includes(c)))
                    args = args.slice(1);
            if (args.length === 1 && !args[0].dynamic && !(head === "printf" && args[0].raw.includes("%")))
                piped = args[0];
        }
        count = 0;
        head = "";
        kept = [];
        shell.state = "none";
    };
    let i = start;
    while (i < n && !run.stop) {
        const code = s.charCodeAt(i);
        if (inParen && code === 0x29 && parens === 0) {
            endCommand(")");
            return i + 1;
        }
        if (code === 0x28 && (inWord || count > 0)) {
            // A zsh glob group in argument position, `(a|b)` or a trailing qualifier `(D)`: part of the word, when it closes within the same word.
            const close = groupClose(i);
            if (run.stop)
                break;
            if (close !== -1) {
                add(false, s.slice(i, close + 1));
                active = true;
                i = close + 1;
                continue;
            }
        }
        if (code === 0x3c || code === 0x3e) {
            // A redirection. A descriptor number right before it (`2>`) is part of it, not a word.
            if (inWord && isDescriptor(raw.join("")))
                dropWord();
            else
                flush();
            if (run.stop)
                break;
            if (code === 0x3c && s.charCodeAt(i + 1) === 0x3c && s.charCodeAt(i + 2) === 0x3c) {
                // A here-string: one word, data on the command's input.
                redirect = "here";
                i += 3;
                continue;
            }
            if (code === 0x3c && s.charCodeAt(i + 1) === 0x3c) {
                // A heredoc: `<<` or `<<-`, then its delimiter (quotes removed).
                let j = i + 2;
                const dash = s.charCodeAt(j) === 0x2d;
                if (dash)
                    j += 1;
                while (j < n && (s.charCodeAt(j) === 0x20 || s.charCodeAt(j) === 0x09))
                    j += 1;
                const delimiter = [];
                let quoted = false;
                while (j < n && !isWordBreak(s.charCodeAt(j))) {
                    const c = s[j];
                    if (c === "'" || c === '"' || c === "\\")
                        quoted = true;
                    else
                        delimiter.push(c);
                    j += 1;
                }
                if (delimiter.length > 0)
                    heredocs.push({ delimiter: delimiter.join(""), dash, quoted, shell: shell.state === "flags" });
                i = j;
                continue;
            }
            const next = s.charCodeAt(i + 1);
            if (next === 0x26) {
                redirect = "dup";
                i += 2;
            }
            else {
                redirect = "file";
                i += next === 0x3e || next === 0x7c || (code === 0x3c && next === 0x3e) ? 2 : 1;
            }
            continue;
        }
        if (code === 0x26 && s.charCodeAt(i + 1) === 0x3e) {
            // `&>` and `&>>`: both outputs to a file.
            flush();
            if (run.stop)
                break;
            redirect = "file";
            i += s.charCodeAt(i + 2) === 0x3e ? 3 : 2;
            continue;
        }
        if (isWordBreak(code)) {
            if (code === 0x3b || code === 0x0a)
                endCommand(code === 0x3b ? ";" : "\n");
            else if (code === 0x7c) {
                const or = s.charCodeAt(i + 1) === 0x7c;
                endCommand(or ? "||" : "|");
                if (or)
                    i += 1;
            }
            else if (code === 0x26) {
                const and = s.charCodeAt(i + 1) === 0x26;
                endCommand(and ? "&&" : "&");
                if (and)
                    i += 1;
            }
            else if (code === 0x28) {
                endCommand("(");
                parens += 1;
            }
            else if (code === 0x29) {
                endCommand(")");
                if (parens > 0)
                    parens -= 1;
            }
            else if (code === 0x60) {
                // A backquoted command: a script; in this word it is text.
                const end = backquoted(s, i + 1);
                if (run.stop)
                    break;
                add(true, s.slice(i, end));
                dynamic = true;
                i = end;
                continue;
            }
            else
                flush();
            if (run.stop)
                break;
            if (code === 0x0a && heredocs.length > 0) {
                const { end, bodies } = heredocBodies(s, i + 1, heredocs);
                heredocs = [];
                for (const { text: body, doc } of bodies) {
                    if (doc.shell)
                        nested(body);
                    else if (!doc.quoted)
                        bodySubstitutions(body);
                }
                i = end;
                continue;
            }
            i += 1;
            continue;
        }
        if (code === 0x23 && !inWord) {
            // A comment, to the end of the line.
            const end = s.indexOf("\n", i);
            i = end === -1 ? n : end;
            continue;
        }
        if (code === 0x5c) {
            // An unquoted backslash quotes the next character; before a newline it joins the lines.
            if (i + 1 < n && s.charCodeAt(i + 1) !== 0x0a)
                add(true, s[i + 1]);
            i += 2;
            continue;
        }
        if (code === 0x27) {
            const end = s.indexOf("'", i + 1);
            const close = end === -1 ? n : end;
            add(true, s.slice(i + 1, close));
            i = close + 1;
            continue;
        }
        if (code === 0x24 && s.charCodeAt(i + 1) === 0x28) {
            // `$(…)`: a script; in this word it is text.
            const end = substitution(s, i + 2);
            if (run.stop)
                break;
            add(true, s.slice(i, end));
            dynamic = true;
            i = end;
            continue;
        }
        if (code === 0x24 && s.charCodeAt(i + 1) === 0x27) {
            const decoded = ansiQuoted(s, i + 2);
            add(true, decoded.text);
            i = decoded.end + 1;
            continue;
        }
        if (code === 0x22 || (code === 0x24 && s.charCodeAt(i + 1) === 0x22)) {
            // Double quotes: a backslash escapes only `$`, a backquote, `"`, a backslash or a newline; `$(…)` and backquotes inside are scripts.
            const chunk = [];
            let j = code === 0x22 ? i + 1 : i + 2;
            while (j < n && s.charCodeAt(j) !== 0x22 && !run.stop) {
                const c = s.charCodeAt(j);
                if (c === 0x5c && j + 1 < n && '$`"\\\n'.includes(s[j + 1])) {
                    if (s[j + 1] !== "\n")
                        chunk.push(s[j + 1]);
                    j += 2;
                }
                else if (c === 0x24 && s.charCodeAt(j + 1) === 0x28) {
                    const end = substitution(s, j + 2);
                    if (run.stop)
                        break;
                    chunk.push(s.slice(j, end));
                    dynamic = true;
                    j = end;
                }
                else if (c === 0x60) {
                    const end = backquoted(s, j + 1);
                    if (run.stop)
                        break;
                    chunk.push(s.slice(j, end));
                    dynamic = true;
                    j = end;
                }
                else {
                    if (c === 0x24)
                        dynamic = true;
                    let k = j + 1;
                    while (k < n && s.charCodeAt(k) !== 0x22 && s.charCodeAt(k) !== 0x5c && s.charCodeAt(k) !== 0x24 && s.charCodeAt(k) !== 0x60)
                        k += 1;
                    chunk.push(s.slice(j, k));
                    j = k;
                }
            }
            add(true, chunk.join(""));
            i = j + 1;
            continue;
        }
        // An unquoted run.
        let j = i + 1;
        while (j < n && !isSpecial(s.charCodeAt(j)))
            j += 1;
        const run_ = s.slice(i, j);
        if (!active && expands(run_))
            active = true;
        if (code === 0x24)
            dynamic = true;
        add(false, run_);
        i = j;
    }
    endCommand("");
    return n;
}
/** The value after an option's `=` (`--path=…`, `if=…`), as its own word; null when there is none. */
function valueOf(word) {
    const eq = word.text.indexOf("=");
    if (eq <= 0 || eq === word.text.length - 1)
        return null;
    const text = word.text.slice(eq + 1);
    const rawEq = word.raw.indexOf("=");
    return { text, plain: word.plain.slice(eq + 1), raw: word.raw.slice(rawEq + 1), expands: word.expands && expands(text), dynamic: word.dynamic };
}
function wordNamesFolder(word, budget) {
    // Every reading needs a `.` (the folder's name starts with one; an expansion only rearranges the word's own characters), unless a trailing zsh qualifier
    // holding `D` lets a wildcard match it.
    if (!word.plain.includes(".") && !(word.expands && word.plain.endsWith(")") && word.plain.slice(word.plain.lastIndexOf("(")).includes("d")))
        return false;
    if (word.plain.includes(FOLDER) && tokenNamesFolder(word.plain, false, "literal"))
        return true;
    return word.expands && expandingWordNamesFolder(word.text, budget);
}
/** A patch's text without its BODY lines (between `*** Begin Patch` and `*** End Patch`, lines starting `+`, `-` or a space): what it writes is not read. */
export function patchOutsideBody(text) {
    const kept = [];
    let inPatch = false;
    let start = 0;
    for (let i = 0; i <= text.length; i += 1) {
        if (i !== text.length && text.charCodeAt(i) !== 0x0a)
            continue;
        const line = text.slice(start, i);
        if (line.startsWith(PATCH_BEGIN))
            inPatch = true;
        else if (line.startsWith(PATCH_END))
            inPatch = false;
        const first = line[0];
        if (!(inPatch && (first === "+" || first === "-" || first === " ")))
            kept.push(line);
        start = i + 1;
    }
    return kept.join("\n");
}
/**
 * Does a shell command name the folder: literally anywhere in it, or by a word as the shell expands it (an unquoted glob, brace or zsh group word, an
 * option's value after `=`), in it or in a literal script it hands a shell (`parseShell`)? A patch's body lines are not read. FAILS CLOSED when a layer
 * passes its cap (expansion, script depth, substitutions). `budget` is the call's: every command and `cmd` literal of one tool call spends the same one.
 */
export function shellNamesConversationFolder(command, budget = callBudget()) {
    if (command === "")
        return false;
    const text = command.includes(PATCH_BEGIN) ? patchOutsideBody(command) : command;
    if (namesConversationFolder(text))
        return true;
    // A word can name the folder only with a `.` in it: only an ANSI-C escape can make one, and only a zsh `(D)` qualifier lets a wildcard match it (an
    // expansion otherwise only rearranges a word's own characters).
    const normalized = text.normalize("NFKC");
    if (!normalized.includes(".") && !normalized.includes("$'") && !normalized.includes("("))
        return false;
    let hit = false;
    const run = shellRun((word) => {
        const value = valueOf(word);
        if (wordNamesFolder(word, budget) || (value !== null && wordNamesFolder(value, budget)))
            hit = true;
        return hit;
    });
    parseShell(normalized, 0, 0, run, false);
    return hit || run.failed;
}
// ---------------------------------------------------------------------------
// JavaScript programs (Codex `exec`)
// ---------------------------------------------------------------------------
function isIdentifierChar(code) {
    return (code >= 0x30 && code <= 0x39) || (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a) || code === 0x5f || code === 0x24;
}
/**
 * The string literals of a JavaScript program, decoded, each with the key it is the value of when it directly follows `key:` (`cmd`, `workdir`, …).
 * Comments are skipped; a regular-expression literal is not told apart (the literal reading of the whole program still runs). Linear. `visit` stops the
 * walk by returning true.
 */
export function programStrings(source, visit) {
    const n = source.length;
    let lastName = null; // the identifier or string just before, a key if a `:` follows
    let key = null; // set by `name:`, for the literal right after it
    let i = 0;
    while (i < n) {
        const code = source.charCodeAt(i);
        if (code === 0x2f && source.charCodeAt(i + 1) === 0x2f) {
            const end = source.indexOf("\n", i);
            i = end === -1 ? n : end;
            continue;
        }
        if (code === 0x2f && source.charCodeAt(i + 1) === 0x2a) {
            const end = source.indexOf("*/", i + 2);
            i = end === -1 ? n : end + 2;
            continue;
        }
        if (code === 0x22 || code === 0x27 || code === 0x60) {
            const chunk = [];
            let escaped = false;
            let j = i + 1;
            while (j < n && source.charCodeAt(j) !== code) {
                if (source.charCodeAt(j) === 0x5c) {
                    escaped = true;
                    const decoded = decodeEscape(source, j + 1, "js");
                    chunk.push(decoded.text);
                    j = decoded.end;
                }
                else {
                    let k = j + 1;
                    while (k < n && source.charCodeAt(k) !== code && source.charCodeAt(k) !== 0x5c)
                        k += 1;
                    chunk.push(source.slice(j, k));
                    j = k;
                }
            }
            const value = chunk.length === 1 ? chunk[0] : chunk.join("");
            if (visit(value, key, escaped))
                return true;
            key = null;
            lastName = value.length <= 64 ? value : null;
            i = j + 1;
            continue;
        }
        if (isIdentifierChar(code)) {
            let j = i + 1;
            while (j < n && isIdentifierChar(source.charCodeAt(j)))
                j += 1;
            lastName = j - i <= 64 ? source.slice(i, j) : null;
            key = null;
            i = j;
            continue;
        }
        if (code === 0x3a) {
            key = lastName;
            lastName = null;
        }
        else if (code > 0x20) {
            key = null;
            lastName = null;
        }
        i += 1;
    }
    return false;
}
const COMMAND_KEYS = new Set(["cmd", "command"]);
/**
 * Does a Codex `exec` program name the folder: literally, in a decoded string literal, or by a `cmd` / `command` literal read as a shell command? Every
 * `cmd` literal spends the program's one expansion budget, so a program of many literals FAILS CLOSED past it.
 */
export function programNamesConversationFolder(source) {
    if (namesConversationFolder(source))
        return true;
    const budget = callBudget();
    // A literal without escapes is already in the program's text as written; only a decoded one can spell something new.
    return programStrings(source, (value, key, escaped) => key !== null && COMMAND_KEYS.has(key) ? shellNamesConversationFolder(value, budget) : escaped && namesConversationFolder(value));
}
// ---------------------------------------------------------------------------
// Keyed inputs
// ---------------------------------------------------------------------------
/** Keys whose string (or strings) is a shell command. */
const SHELL_KEYS = new Set(["command", "cmd", "CommandLine"]);
/** Keys whose string is a path a tool may expand as a glob (and, for the redactor, a path). */
const PATH_KEYS = new Set(["path", "file_path", "notebook_path", "glob", "paths"]);
/** How a key's string is read, for `tool`: as a shell command, as a path a tool expands, or literally. */
function readingOf(key, tool) {
    if (key === null)
        return "literal";
    if (SHELL_KEYS.has(key))
        return "shell";
    if (PATH_KEYS.has(key) || (key === "pattern" && tool === "Glob"))
        return "path";
    return "literal";
}
/**
 * The history tool that hands over a whole recorded session. Its result goes by the TOOL'S NAME, in every copy: the read marker in it is the server's to
 * recognise, and a marker whose key has changed since, or a transcript with no place for one (Cursor's), would let the text through.
 */
const RESUME_TOOL = "resume_session";
const isLetter = (code) => (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a);
/** Whether an agent's name for a tool is `tool`, with whatever it puts before it: nothing, or its server's name and a mark. */
export const isToolNamed = (name, tool) => name.endsWith(tool) && (name.length === tool.length || !isLetter(name.charCodeAt(name.length - tool.length - 1)));
/** Where an agent that wraps a history tool's call writes the tool's name. */
const TOOL_NAME_KEYS = new Set(["name", "tool", "toolName", "tool_name", "ToolName"]);
/** The same in a program that calls tools by name (Codex's `exec`): any mention counts. */
export const programResumesSession = (program) => program.includes(RESUME_TOOL);
/**
 * Does any string in this tool input name the conversation folder? Each string is read by its key (`readingOf`): a shell command as the shell splits and
 * expands it, a path-taking key as the tool expands it, anything else literally. Strings under `skipKeys` (the dialect's content keys: text being WRITTEN
 * to a file, an edit's old and new strings) are not read: they are a file's content, not a place the call reads from. A string under a `nestedKeys` key is
 * itself a JSON document (Codex's `arguments`) and is read as one; when it does not parse it is read as text. A string `skipText` accepts is read only
 * outside its patch body (`patchOutsideBody`). Iterative (no recursion depth to exhaust) and linear in the input's size.
 */
export function inputNamesConversationFolder(input, skipKeys, nestedKeys = new Set(), skipText = () => false, tool = null) {
    if (tool !== null && isToolNamed(tool, RESUME_TOOL))
        return true;
    // One expansion budget for the whole call: a call of many commands (a `command` array, nested arguments) FAILS CLOSED past it.
    const budget = callBudget();
    const stack = [{ node: input, key: null }];
    while (stack.length > 0) {
        const { node, key } = stack.pop();
        if (typeof node === "string") {
            const text = skipText(node) ? patchOutsideBody(node) : node;
            const reading = readingOf(key, tool);
            const hit = reading === "shell" ? shellNamesConversationFolder(text, budget) : reading === "path" ? pathNamesConversationFolder(text, budget) : namesConversationFolder(text);
            if (hit)
                return true;
            continue;
        }
        if (node === null || typeof node !== "object")
            continue;
        if (Array.isArray(node)) {
            for (const item of node)
                stack.push({ node: item, key });
            continue;
        }
        for (const [name, value] of Object.entries(node)) {
            if (typeof value === "string" && TOOL_NAME_KEYS.has(name) && isToolNamed(value, RESUME_TOOL))
                return true;
            if (skipKeys.has(name))
                continue;
            if (typeof value === "string" && nestedKeys.has(name)) {
                let parsed;
                try {
                    parsed = JSON.parse(value);
                }
                catch {
                    stack.push({ node: value, key: name });
                    continue;
                }
                stack.push({ node: parsed, key: null });
                continue;
            }
            stack.push({ node: value, key: name });
        }
    }
    return false;
}
/** The keys a call's input is read under even when a dialect (or the strictest union of them) lists them as content: a shell command is a place read. */
const NEVER_SKIPPED = new Set(["command", "cmd"]);
/** A dialect's content keys, less the keys that hold a command. */
export function callSkipKeys(contentKeys) {
    let changed = false;
    for (const key of NEVER_SKIPPED)
        if (contentKeys.has(key))
            changed = true;
    return changed ? new Set([...contentKeys].filter((key) => !NEVER_SKIPPED.has(key))) : contentKeys;
}
// ---------------------------------------------------------------------------
// Links: search roots, shell words and program literals, resolved physically
// ---------------------------------------------------------------------------
/** The part of a glob before its first segment that holds an active glob or brace character (`notes/**\/*.md` → `notes`). `QUOTED` marks a quoted one. */
function literalPrefix(pattern, plain = pattern) {
    let end = 0;
    let start = 0;
    for (let i = 0; i <= pattern.length; i += 1) {
        if (i !== pattern.length && pattern.charCodeAt(i) !== 0x2f)
            continue;
        if (expands(pattern.slice(start, i)))
            break;
        end = i;
        start = i + 1;
    }
    return plain.slice(0, end);
}
/** A word too long to walk: does its text hold the folder's name (`.vibecommit`, or `vibecommit/conversations`)? Fails closed. */
function overCapNamesFolder(token) {
    const text = token.normalize("NFKC").toLowerCase();
    return text.includes(FOLDER) || text.includes(`vibecommit/${SUBFOLDER}`);
}
/**
 * Where a relative `token` lands under the PHYSICAL folder `base`, walking the token's own components as the kernel does: a component that is a link is
 * replaced by its physical target (`physicalPath`, bounded), so a `..` after it is the target's parent; a missing component ends the walk (the rest is
 * appended as written: nothing below it can be opened). Null when the token cannot be read as a place.
 */
function landsAt(base, parts) {
    let cur = base;
    for (let i = 0; i < parts.length; i += 1) {
        const part = parts[i];
        if (part === "..") {
            cur = dirname(cur);
            continue;
        }
        const next = join(cur, part);
        let link = false;
        try {
            link = lstatSync(next).isSymbolicLink();
        }
        catch {
            return joinRaw(next, parts.slice(i + 1).join("/"));
        }
        if (link) {
            const target = physicalPath(next);
            if (target === null)
                return null;
            cur = target;
            continue;
        }
        cur = next;
    }
    return cur;
}
/** Does a word, as a place, land in the folder? Absolute, `~/`, or relative to the call's folder (`base`, already physical). */
function placeNamesFolder(token, base) {
    if (token === "")
        return false;
    if (pathTooLong(token))
        return overCapNamesFolder(token);
    let place;
    if (token === "~" || token.startsWith("~/"))
        place = physicalPath(homedir() + token.slice(1));
    else if (isAbsolute(token))
        place = physicalPath(token);
    else {
        // `.` and empty components are dropped (the kernel skips them); past the cap of real components the word is judged by its text.
        const parts = token.split("/").filter((part) => part !== "" && part !== ".");
        if (parts.length > MAX_TOKEN_COMPONENTS)
            return overCapNamesFolder(token);
        place = base === null ? null : landsAt(base, parts);
    }
    return place !== null && namesConversationFolder(place);
}
/** Could this word be a place? Not a flag, a URL, a variable, or a number. */
function pathLike(token) {
    if (token === "" || token.startsWith("-") || token.includes("://") || token.includes("$"))
        return false;
    for (let i = 0; i < token.length; i += 1) {
        const c = token.charCodeAt(i);
        if (c < 0x30 || c > 0x39)
            return true;
    }
    return false;
}
/** Collects at most `MAX_SHELL_TOKENS` distinct place candidates. */
class Candidates {
    list = [];
    seen = new Set();
    /** Path-like words looked at, repeats included: the cap is on words, so a command of one word repeated is not read to its end. */
    looked = 0;
    get full() {
        return this.looked >= MAX_SHELL_TOKENS;
    }
    add(token) {
        if (this.full || !pathLike(token))
            return;
        this.looked += 1;
        if (this.seen.has(token))
            return;
        this.seen.add(token);
        this.list.push(token);
    }
    /** A shell word: itself (or, when it expands, its literal prefix), and an option's value after `=`. */
    addWord(word) {
        this.add(word.expands ? literalPrefix(word.text, word.plain) : word.plain);
        const value = valueOf(word);
        if (value !== null)
            this.add(value.expands ? literalPrefix(value.text, value.plain) : value.plain);
    }
}
/** The place candidates of a shell command: its words, and those of every literal script it hands a shell, up to `MAX_SHELL_TOKENS`. A patch's body lines are not read. */
function shellCandidates(command, into) {
    const text = command.includes(PATCH_BEGIN) ? patchOutsideBody(command) : command;
    shellWords(text, shellRun((word) => {
        into.addWord(word);
        return into.full;
    }));
}
/** The places a call reads that a link could move: its search root and a glob's literal prefix, and its shell command's words. */
function linkCandidates(input, tool) {
    const into = new Candidates();
    const root = typeof input.path === "string" && input.path !== "" ? input.path.normalize("NFKC") : null;
    if (root !== null)
        into.add(root);
    // A glob's literal prefix, under the root: the Glob tool's `pattern` (Grep's `pattern` is a regular expression), and Grep's `glob` filter.
    for (const key of tool === "Grep" ? ["glob"] : ["pattern", "glob"]) {
        const value = input[key];
        if (typeof value !== "string")
            continue;
        const prefix = literalPrefix(value.normalize("NFKC"));
        if (prefix !== "")
            into.add(root === null ? prefix : `${root}/${prefix}`);
    }
    for (const key of ["command", "cmd"]) {
        const value = input[key];
        if (typeof value === "string")
            shellCandidates(value, into);
        else if (Array.isArray(value))
            for (const part of value)
                if (typeof part === "string")
                    shellCandidates(part, into);
    }
    return into.list;
}
/** `cwd`, physically, when it can be read as a folder; else null (a relative word then resolves nowhere). */
function physicalBase(cwd) {
    return cwd === null || !isAbsolute(cwd) || pathTooLong(cwd) ? null : physicalPath(cwd);
}
/**
 * Does a call reach the conversation folder through a LINK? Its search root and glob prefix, and the words of its shell command, resolved physically from
 * `cwd` (the call's folder). Bounded: at most `MAX_SHELL_TOKENS` candidates, each walk bounded by `physicalPath` (4,096 bytes, 40 links) or by its own
 * components. Text that names the folder is `inputNamesConversationFolder`'s; this one is only for links.
 */
export function callReachesConversationFolder(input, cwd, tool = null) {
    if (input === null || typeof input !== "object" || Array.isArray(input))
        return false;
    const candidates = linkCandidates(input, tool);
    if (candidates.length === 0)
        return false;
    const base = physicalBase(cwd);
    return candidates.some((token) => placeNamesFolder(token, base));
}
/**
 * Does a Codex `exec` program reach the folder through a link? The words of its `cmd` / `command` literals (from its `workdir` literal when it has exactly
 * one, else from `turn`), then its other literals as places, up to `MAX_SHELL_TOKENS`.
 */
export function programReachesConversationFolder(source, turn) {
    const into = new Candidates();
    const others = [];
    const workdirs = [];
    programStrings(source, (value, key) => {
        if (key === "workdir")
            workdirs.push(value);
        else if (key !== null && COMMAND_KEYS.has(key))
            shellCandidates(value, into);
        else if (others.length < MAX_SHELL_TOKENS && value.length <= 1024)
            others.push(value);
        return into.full && workdirs.length > 1;
    });
    for (const value of others)
        into.add(value.normalize("NFKC"));
    if (into.list.length === 0)
        return false;
    const workdir = workdirs.length === 1 ? workdirs[0] : null;
    const folder = workdir === null ? turn : isAbsolute(workdir) ? workdir : turn === null ? null : joinRaw(turn, workdir);
    const base = physicalBase(folder);
    return into.list.some((token) => placeNamesFolder(token, base));
}
// ---------------------------------------------------------------------------
// Follow-up deliveries: a background task's id and output file
// ---------------------------------------------------------------------------
const ID_KEYS = ["task_id", "bash_id", "shell_id"];
const OUTPUT_SUFFIX = ".output";
function isIdChar(code) {
    return (code >= 0x30 && code <= 0x39) || (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a) || code === 0x2d || code === 0x5f;
}
/** The ids a text names as `<id>.output` (a background task's output file). Linear: each id is at most 64 characters back from its suffix. */
function outputIds(text, into) {
    for (let at = text.indexOf(OUTPUT_SUFFIX); at !== -1 && into.size < 32; at = text.indexOf(OUTPUT_SUFFIX, at + OUTPUT_SUFFIX.length)) {
        let start = at;
        while (start > 0 && at - start < 64 && isIdChar(text.charCodeAt(start - 1)))
            start -= 1;
        if (start < at)
            into.add(text.slice(start, at));
    }
}
/**
 * The background tasks a call's input refers to: the value of an id key (`task_id`, `bash_id`, `shell_id`), and every `<id>.output` a string names
 * (a Read or `cat` of the task's output file). Content keys are skipped, as for the folder rule. At most 32.
 */
export function backgroundRefs(input, skipKeys) {
    const out = new Set();
    const stack = [input];
    while (stack.length > 0 && out.size < 32) {
        const node = stack.pop();
        if (typeof node === "string") {
            outputIds(node, out);
            continue;
        }
        if (node === null || typeof node !== "object")
            continue;
        if (Array.isArray(node)) {
            for (const item of node)
                stack.push(item);
            continue;
        }
        const record = node;
        for (const key of ID_KEYS) {
            const value = record[key];
            if (typeof value === "string" && value !== "" && value.length <= 64)
                out.add(value);
        }
        for (const [key, value] of Object.entries(record))
            if (!skipKeys.has(key))
                stack.push(value);
    }
    return [...out];
}
/** The background task a tool RESULT says its call started (`toolUseResult.backgroundTaskId`), or null. */
export function startedBackgroundTask(record) {
    const result = record.toolUseResult;
    if (result === null || typeof result !== "object" || Array.isArray(result))
        return null;
    const id = result.backgroundTaskId;
    return typeof id === "string" && id !== "" && id.length <= 64 ? id : null;
}
//# sourceMappingURL=conversation_files.js.map