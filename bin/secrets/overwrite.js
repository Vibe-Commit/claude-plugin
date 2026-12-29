/**
 * Secrets are overwritten HERE, on this machine, before a transcript's bytes become a request.
 *
 * The rules are the server's own (`patterns.ts`, a byte copy), run as the server runs them: over a record's JSON text, then over each decoded string,
 * JSON inside a string included, with a shell command read as a command. Where the server puts `[REDACTED:<kind>]`, this writes `fill.ts`'s text of
 * the same length, and the server, which still scrubs everything, puts its token there. The length matters twice: the server counts a stream's
 * bytes (`redact.ts`, "LENGTH PRESERVATION"), and a token does not fit in a short password.
 *
 * ⛔ EVERY RULE READS THE SERVER'S TEXT, TOKENS INCLUDED, NEVER THE FILLER. A later rule decides by what stands around a match: how far a cue is, how
 * many lines read `NAME=`. So each text is kept in two forms, the one the rules read and the characters it came from (`Text`).
 *
 * ⛔ A record that cannot be overwritten (a rule throws, or the result would not be the same length or not JSON) is replaced WHOLE by the server's own
 * scrub-error record, padded to its length. It is never sent as it was.
 *
 * ⛔ THE RULES AND THIS WALK ARE COPIED FROM THE CLOSED SERVER, by Alexander's decision of 2026-12-23, which amends D60 §D1a for these files only.
 *
 * @provenance vibecommit-mcp src/scrubber — `patterns.ts` copied byte for byte; the walk below follows `record.ts` and `index.ts`
 */
import { Buffer } from "node:buffer";
import { fill } from "./fill.js";
import { AWS_SECRET_KEY_PATTERN, AZURE_KEY_PATTERN, CANONICAL_PATTERNS, CLI_PASSWORD_PATTERN, CREDIT_CARD_PATTERN, insideOneJsonString, JWT_PATTERN, KEY_CONTEXT_PATTERN, SSN_PATTERN } from "./patterns.js";
/** How deep JSON inside a string is read, as on the server. */
const MAX_NESTED_JSON_DEPTH = 4;
// ---------------------------------------------------------------------------
// The rules
// ---------------------------------------------------------------------------
/**
 * What a text, JSON text included, must hold for a rule to match anywhere in it, for the rules that are slow on a long text without it (a record
 * whose content was hidden is one long run of dots): the first's filter looks for these words beside the match, the second's match ends in `==`,
 * a JWT begins `eyJ`, a password on a command line stands behind one of its cue's words, and the quoted-key rule's cue is written for JSON text.
 * Together they were most of the time. ⛔ The other rules' cues hold for decoded text only: in JSON text the `n` of `\n` stands before a token.
 */
const NEEDS = new Map([
    [AWS_SECRET_KEY_PATTERN, /aws_secret_access_key|secretaccesskey/i],
    [AZURE_KEY_PATTERN, /==/],
    [JWT_PATTERN, /eyJ/],
    [CLI_PASSWORD_PATTERN, CLI_PASSWORD_PATTERN.cue],
    [KEY_CONTEXT_PATTERN, KEY_CONTEXT_PATTERN.cue],
]);
const canMatch = (p, s) => NEEDS.get(p)?.test(s) !== false;
/** One cue per rule: a string that no cue matches holds nothing the rule could find. */
const CUES = new Map(CANONICAL_PATTERNS.map((p) => {
    const cue = p.findMatches === undefined ? p.regex : p.cue;
    return [p, new RegExp(cue.source, cue.flags.replace(/[gy]/g, ""))];
}));
const mayHoldSecret = (s) => CANONICAL_PATTERNS.some((p) => canMatch(p, s) && CUES.get(p).test(s));
function spansOf(source, pattern, options) {
    if (!canMatch(pattern, source))
        return [];
    const found = pattern.findMatches !== undefined
        ? pattern.findMatches(source, options)
        : [...source.matchAll(pattern.regex)]
            .filter((m) => m[0].length > 0 && pattern.filter?.(source, m) !== false)
            .map((m) => ({ start: m.index, end: m.index + m[0].length }));
    return options.json === true && pattern.jsonInsideString === true ? found.filter((m) => insideOneJsonString(source, m)) : found;
}
/** Is there a secret in this short text? For a name that can only be left out, because a changed one would be another name. The rules for numbers don't count: a name like `release/123-12-2026` fits them. Read as decoded text, as a name inside a record is: only then do the rules for a value behind a secret's name (`fix/api_key=…`) all look. */
export const holdsSecret = (text) => CANONICAL_PATTERNS.some((pattern) => pattern !== CREDIT_CARD_PATTERN && pattern !== SSN_PATTERN && spansOf(text, pattern, { decoded: true }).length > 0);
/** A text as the rules read it: the server's, with a token in the place of every secret found so far. */
class Text {
    text;
    write;
    /** For each character of `text`, its index in the text this began as, or -1 in a token. Null while nothing was replaced. */
    from = null;
    constructor(text, write) {
        this.text = text;
        this.write = write;
    }
    /** Send what is written from now on to `write`. */
    writeTo(write) {
        this.write = write;
    }
    /** Write `c` over the character at `index` of `text`. One in a token is already written. */
    put(index, c) {
        const origin = this.from === null ? index : this.from[index];
        if (origin >= 0)
            this.write(origin, c);
    }
    /** Every rule in the server's order, each over what the one before it left. */
    scrub(options) {
        for (const pattern of CANONICAL_PATTERNS) {
            const spans = spansOf(this.text, pattern, options);
            if (spans.length > 0)
                this.replace(spans, pattern, options.decoded === true);
        }
    }
    replace(spans, pattern, decoded) {
        const tokens = spans.map((m) => m.replacement ?? pattern.replacement ?? `[REDACTED:${pattern.kind}]`);
        const grown = spans.reduce((n, m, i) => n + tokens[i].length - (m.end - m.start), 0);
        const from = new Int32Array(this.text.length + grown).fill(-1);
        const texts = [];
        let at = 0;
        let next = 0;
        const copy = (end) => {
            texts.push(this.text.slice(at, end));
            if (this.from !== null)
                from.set(this.from.subarray(at, end), next);
            else
                for (let i = at; i < end; i += 1)
                    from[next + i - at] = i;
            next += end - at;
        };
        spans.forEach(({ start, end, rule }, i) => {
            copy(start);
            const secret = this.text.slice(start, end);
            const filler = fill(secret, pattern, rule, decoded);
            // A match can begin on an escape's letter (the `n` of a newline before a key), which stays, as every character behind backslashes does.
            for (let k = this.text[start - 1] === "\\" ? 1 : 0; k < secret.length; k += 1)
                if (filler[k] !== secret[k])
                    this.put(start + k, filler[k]);
            texts.push(tokens[i]);
            next += tokens[i].length;
            at = end;
        });
        copy(this.text.length);
        this.text = texts.join("");
        this.from = from;
    }
    /** The value of the JSON string literal whose inside is `[start, end)`. What is written to it goes to the characters that spell it here. */
    literal(start, end) {
        const body = this.text.slice(start, end);
        if (!body.includes("\\"))
            return new Text(body, (i, c) => this.put(start + i, c));
        let offsets = null;
        const decoded = JSON.parse(`"${body}"`);
        return new Text(decoded, (i, c) => {
            if (offsets === null) {
                offsets = new Int32Array(decoded.length);
                for (let unit = 0, raw = 0; unit < decoded.length; unit += 1) {
                    offsets[unit] = raw;
                    raw += body[raw] !== "\\" ? 1 : body[raw + 1] === "u" ? 6 : 2;
                }
            }
            const at = offsets[i];
            if (body[at] !== "\\")
                this.put(start + at, c);
            else if (body[at + 1] === "u") {
                const hex = c.charCodeAt(0).toString(16).padStart(4, "0");
                for (let h = 0; h < 4; h += 1)
                    this.put(start + at + 2 + h, hex[h]);
            }
            else
                for (let r = 0; r < 2; r += 1)
                    this.put(start + at + r, c); // a backslash, written as two characters
        });
    }
}
/** Read `text`, which `JSON.parse` accepts. */
function nodesOf(text) {
    let at = 0;
    const skip = () => {
        while (at < text.length && " \t\n\r".includes(text[at]))
            at += 1;
    };
    const string = () => {
        const start = at + 1;
        let end = text.indexOf('"', start);
        for (;;) {
            let slashes = 0;
            while (text[end - 1 - slashes] === "\\")
                slashes += 1;
            if (slashes % 2 === 0)
                break;
            end = text.indexOf('"', end + 1);
        }
        at = end + 1;
        return { kind: "string", start, end };
    };
    const value = () => {
        skip();
        const c = text[at];
        if (c === '"')
            return string();
        if (c === "[") {
            const items = [];
            at += 1;
            for (skip(); text[at] !== "]"; skip()) {
                items.push(value());
                skip();
                if (text[at] === ",")
                    at += 1;
            }
            at += 1;
            return { kind: "array", items };
        }
        if (c === "{") {
            const entries = [];
            at += 1;
            for (skip(); text[at] !== "}"; skip()) {
                const key = string();
                const name = text.slice(key.start, key.end);
                skip();
                at += 1; // the colon
                entries.push([name.includes("\\") ? JSON.parse(`"${name}"`) : name, value()]);
                skip();
                if (text[at] === ",")
                    at += 1;
            }
            at += 1;
            return { kind: "object", entries, last: new Map(entries) };
        }
        while (at < text.length && !",]} \t\n\r".includes(text[at]))
            at += 1;
        return { kind: "other" };
    };
    return value();
}
const SHELL_TOOLS = new Set(["Bash", "Shell", "Monitor", "bash"]);
class Walk {
    text;
    constructor(text) {
        this.text = text;
    }
    valueOf(node) {
        const body = this.text.text.slice(node.start, node.end);
        return body.includes("\\") ? JSON.parse(`"${body}"`) : body;
    }
    /** The string under `key` of `o`, or undefined. */
    stringAt(o, key) {
        const found = o.last.get(key);
        return found?.kind === "string" ? this.valueOf(found) : undefined;
    }
    isShellCall(o) {
        return this.stringAt(o, "type") === "tool_use" && SHELL_TOOLS.has(this.stringAt(o, "name"));
    }
    /** The ids of a record's shell calls, outside its `wireToolInputs`. */
    shellCallIds(node, ids = new Set()) {
        if (node.kind === "array")
            for (const item of node.items)
                this.shellCallIds(item, ids);
        else if (node.kind === "object") {
            const id = this.isShellCall(node) ? this.stringAt(node, "id") : undefined;
            if (id !== undefined)
                ids.add(id);
            for (const [key, value] of node.entries)
                if (key !== "wireToolInputs")
                    this.shellCallIds(value, ids);
        }
        return ids;
    }
    fieldOf(o, key, value, field) {
        if (typeof field === "object")
            return field.wireInputs.has(key) ? "tool_input" : "data";
        if (field === "tool_input")
            return key === "command" ? "command" : "data";
        if (field === "record" && key === "wireToolInputs" && value.kind === "object")
            return { wireInputs: this.shellCallIds(o) };
        if (key === "input")
            return this.isShellCall(o) ? "tool_input" : "data";
        if (key === "arguments" && this.stringAt(o, "type") === "function_call" && ["exec_command", "shell"].includes(this.stringAt(o, "name") ?? ""))
            return "exec_arguments";
        return key === "command" && this.stringAt(o, "type") === "CommandExecution" ? "command" : "data";
    }
    /** Every string of a record. */
    record(node, field = "record") {
        if (node.kind === "string")
            overwriteString(this.text.literal(node.start, node.end), 0, field);
        else if (node.kind === "array")
            for (const item of node.items)
                this.record(item, field === "command" && item.kind === "string" ? "command" : "data");
        else if (node.kind === "object")
            for (const [key, value] of node.entries)
                this.record(value, this.fieldOf(node, key, value, field));
    }
    /** Every string of JSON that stood inside a string. `commands`: it is a Codex exec call's arguments, whose own `cmd` or `command` is a command. */
    nested(node, depth, commands) {
        const visit = (n, command) => {
            if (n.kind === "string")
                overwriteString(this.text.literal(n.start, n.end), depth, command ? "command" : "data");
            else if (n.kind === "array")
                for (const item of n.items)
                    visit(item, command && item.kind === "string");
            else if (n.kind === "object")
                for (const [, value] of n.entries)
                    visit(value, false);
        };
        if (node.kind !== "object")
            visit(node, false);
        else
            for (const [key, value] of node.entries)
                visit(value, commands && (key === "cmd" || key === "command"));
    }
}
/** The secrets of one decoded string. One that holds JSON is read as JSON text and then string by string, anything else as plain decoded text. */
function overwriteString(string, depth, field) {
    const original = string.text;
    if (/^\s*[[{]/.test(original)) {
        // Held back until it is known to be JSON: a string that is not is read again below, as it came.
        const held = [];
        const asJson = new Text(original, (i, c) => void held.push([i, c]));
        if (mayHoldSecret(original))
            asJson.scrub({ json: true });
        let inner;
        if (depth < MAX_NESTED_JSON_DEPTH) {
            try {
                inner = JSON.parse(asJson.text);
            }
            catch {
                inner = undefined;
            }
        }
        if (depth >= MAX_NESTED_JSON_DEPTH || (inner !== null && typeof inner === "object")) {
            for (const [i, c] of held)
                string.put(i, c);
            if (depth >= MAX_NESTED_JSON_DEPTH)
                return;
            asJson.writeTo((i, c) => string.put(i, c));
            new Walk(asJson).nested(nodesOf(asJson.text), depth + 1, field === "exec_arguments");
            return;
        }
    }
    if (mayHoldSecret(original))
        string.scrub({ decoded: true, command: field === "command" });
}
// ---------------------------------------------------------------------------
// Lines
// ---------------------------------------------------------------------------
const ERROR_RECORD = '{"_scrubbed_raw":"[REDACTED:scrub_error]"}';
/** What goes in the place of a record that could not be overwritten: the record the server stores when its own scrub throws, `length` bytes long. */
const errorRecord = (length) => (length < ERROR_RECORD.length ? " ".repeat(length) : ERROR_RECORD.padEnd(length));
const parses = (text) => {
    try {
        JSON.parse(text);
        return true;
    }
    catch {
        return false;
    }
};
/** `source` with what `run` writes. */
function written(source, run) {
    let units = null;
    run((index, c) => {
        units ??= Buffer.from(source, "utf16le");
        units.writeUInt16LE(c.charCodeAt(0), index * 2);
    });
    return units === null ? source : units.toString("utf16le");
}
/** A record with its secrets overwritten, the same number of bytes. Throws when it cannot be. */
function overwriteRecord(record) {
    const out = written(record, (write) => {
        const text = new Text(record, write);
        text.scrub({ json: true });
        // A token can stand where JSON allows none. The server then walks the record as it came, and so does this.
        const walked = parses(text.text) ? text : new Text(record, write);
        const root = nodesOf(walked.text);
        for (const item of root.kind === "array" ? root.items : [root])
            new Walk(walked).record(item);
    });
    if (out !== record && (Buffer.byteLength(out) !== Buffer.byteLength(record) || !parses(out)))
        throw new Error("the record did not survive");
    return out;
}
/** One line of a transcript with its secrets overwritten, the same number of bytes. Never throws. */
export function overwriteSecrets(line) {
    if (line.trim() === "")
        return line;
    const length = Buffer.byteLength(line);
    let record;
    try {
        record = JSON.parse(line);
    }
    catch {
        // A piece of a record, which the server drops whatever it says. It cannot be read for secrets: the piece before it is not here.
        return "*".repeat(length);
    }
    try {
        // ⛔ The server's rules read a record as `JSON.stringify` writes it. In a line that spells a character `\u2192`, they would find something else
        // here (the 2 stands right before a word), so that form is what is overwritten, and sent, filled up with blanks.
        const asRead = JSON.stringify(record);
        if (asRead === line)
            return overwriteRecord(line);
        const sent = overwriteRecord(asRead);
        if (sent !== asRead && Buffer.byteLength(sent) <= length)
            return sent + " ".repeat(length - Buffer.byteLength(sent));
        // Nothing found, or a form that is longer (`1e5` is read as `100000`): the line as it is written is overwritten, if the server then reads the same.
        try {
            const own = overwriteRecord(line);
            if (JSON.stringify(JSON.parse(own)) === sent)
                return own;
        }
        catch {
            // It cannot be overwritten in this spelling.
        }
        // When the server finds nothing, only the spelling looked like a secret (`\u003e` for a `>`), and the line goes out as it is.
        return sent === asRead ? line : errorRecord(length);
    }
    catch {
        return errorRecord(length);
    }
}
/** A span of transcript lines with its secrets overwritten, the same number of bytes in every line. */
export function overwriteSecretsInSpan(span) {
    const out = [];
    for (let start = 0; start <= span.length;) {
        const newline = span.indexOf(0x0a, start);
        const end = newline === -1 ? span.length : newline;
        const segment = span.subarray(start, end);
        const line = segment.toString("utf8");
        // Bytes that are not UTF-8 cannot be read for secrets: in a whole record, or in a piece of one, cut inside a character.
        const next = Buffer.byteLength(line) === segment.length ? overwriteSecrets(line) : parses(line) ? errorRecord(segment.length) : "*".repeat(segment.length);
        out.push(next === line ? segment : Buffer.from(next, "utf8"));
        if (newline !== -1)
            out.push(span.subarray(newline, newline + 1));
        start = end + 1;
    }
    return Buffer.concat(out);
}
//# sourceMappingURL=overwrite.js.map