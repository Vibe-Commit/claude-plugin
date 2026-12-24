/**
 * Canonical secret-pattern regex set.
 *
 * This module is the source of truth for the entire product's secret scrubber:
 *   - M0-T6 `commit_transcript` uses it to scrub captured transcripts before
 *     R2 upload + database persistence.
 *   - M3 summary worker (per `docs/architecture_spec.md` §523) imports the
 *     same module so prompts shipped to the LLM never carry secrets.
 *
 * Per `coordination/AGENT_BRIEFS/m0/t06.md` §4 (the brief's canonical set):
 *   - env-var pattern (KV-shape on its own line)
 *   - JWT (three base64url segments separated by `.`)
 *   - AWS access key (AKIA…) + AWS secret (40-char base64ish near cue token)
 *   - GCP service-account key (JSON blob)
 *   - PEM and PGP private keys (BEGIN … PRIVATE KEY … END), which the brief did not list
 *   - Azure storage account key (88-char base64 ending in `==`) + connection string AccountKey=
 *   - Stripe (sk|rk|pk_(live|test)_…, whsec_…)
 *   - GitHub tokens (gh[pousr]_…, github_pat_…)
 *   - Provider API tokens by their prefix (H-3, 2026-12-09): Anthropic, OpenAI, Slack, Google, npm, GitLab, Hugging Face, SendGrid,
 *     Fly.io, PyPI, Vault, Terraform Cloud, and AWS `ASIA` keys
 *   - the secrets of credential files: `.netrc`, `.pgpass`, a kubeconfig and `.ini` files such as `.pypirc` (2026-12-24)
 *
 * Replacement token shape: `[REDACTED:<kind>]` where kind is the lowercase
 * snake_case key from `SecretKind`. The audit module counts hits per-kind
 * (no values) so /cso review can see distribution without seeing the data.
 *
 * Hard rule: **NEVER log a matched value.** Counts only. The product cannot
 * leak secrets through its own observability surface.
 */
// ---------------------------------------------------------------------------
// Long runs. A regex's `{n,}` over a run of megabytes overflows irregexp's backtrack stack (RangeError, measured from about 5.6 M characters
// after `bearer `, 8 M after `AccountKey=`), and a scrubber that throws fails its delivery on every retry. So a rule whose secret is an
// unbounded run finds its PREFIX by regex and measures the run with a loop. Each one finds exactly what its `regex` (kept as the
// specification) finds.
// ---------------------------------------------------------------------------
/** `word` as a case-insensitive regex source (Node 22 has no inline `(?i:…)`): `key` → `[Kk][Ee][Yy]`. */
const caseless = (word) => [...word].map((c) => (/[a-z]/i.test(c) ? `[${c.toUpperCase()}${c.toLowerCase()}]` : c)).join("");
/** A secret-ish word in any case: every name these rules can redact under holds one (`SECRETISH_NAME`, `SECRET_NAME_ENDING`, `isSecretName`). */
const SECRETISH_WORD = `(?:${["token", "secret", "auth", "cred", "pass", "pwd", "cookie", "key"].map(caseless).join("|")})`;
const isAlnumCode = (c) => (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
const isWordCode = (c) => isAlnumCode(c) || c === 95;
/** How many characters from `i` the predicate accepts in a row. */
function runLength(source, i, ok) {
    let j = i;
    while (j < source.length && ok(source.charCodeAt(j)))
        j += 1;
    return j - i;
}
/**
 * Every `prefix` (a global regex) followed by a run of at least `min` characters `ok` accepts, the whole match a span (or the run alone, with
 * `span: "run"`); `end` may refuse a run by what follows it. A refused candidate is retried from its next character, as a regex would.
 */
function findPrefixedRuns(source, prefix, ok, min, end, span = "whole") {
    const re = new RegExp(prefix.source, prefix.flags);
    const spans = [];
    for (let m = re.exec(source); m !== null; m = re.exec(source)) {
        const runStart = m.index + m[0].length;
        const stop = runStart + runLength(source, runStart, ok);
        if (stop - runStart >= min && (end === undefined || end(stop))) {
            // `run`: only the run is the secret (a webhook URL's path); the prefix is kept
            spans.push({ start: span === "run" ? runStart : m.index, end: stop });
            re.lastIndex = stop;
        }
        else {
            re.lastIndex = m.index + 1;
        }
    }
    return spans;
}
// ---------------------------------------------------------------------------
// Individual patterns. Exported separately so tests can target one at a time.
// ---------------------------------------------------------------------------
/**
 * Environment-variable-shape line. Anchored to line start/end with `m` flag.
 *
 * Matches:
 *   API_KEY=sk_live_…
 *   MY_TOKEN=value-with-equals=signs
 *   DATABASE_URL=postgres://user:pass@host:5432/db
 *
 * Does NOT match:
 *   api_key = "x"          (lowercase + spaces around `=` — code form, not env line)
 *   AB=                    (right side empty — not a value)
 *   AB-CD=x                (hyphen — not env var syntax)
 *
 * The KV-shape on its own line is the high-signal pattern (`.env` paste,
 * shell `export`, dotenv-loaded value); inline assignment forms are
 * handled by ENV_INLINE_PATTERN below.
 */
export const ENV_LINE_PATTERN = {
    kind: "env",
    // ^ and $ are line-anchored thanks to `m`. `.+` after `=` requires at
    // least one character. We require the key to start with [A-Z] and use
    // only uppercase + digits + underscore — the canonical env-var shape.
    // The lookbehind also takes a line behind Claude Code's Read line number (`     2→KEY=value`, the copy of a file the model saw): the
    // KEY=value is redacted and the line number kept. Line-anchored rules only work on DECODED text (`scrubJsonText`'s walk); in JSON text
    // a newline is the two characters `\n` and `^` never lands inside a string.
    regex: /(?<=^(?:[ \t]*\d+\u2192)?)[A-Z][A-Z0-9_]*=.+$/gm,
    // Plain text and JSON text: the whole line, as always. A decoded string value: the block and assignment rules (`findEnvValues`).
    // JSON text: line starts are real ones only (`ENV_LINE_JSON_REGEX`), and `jsonInsideString` keeps each span inside its string.
    findMatches: (source, options) => options?.decoded === true ? findEnvValues(source, options.command === true) : envLineMatches(source, options?.json === true ? ENV_LINE_JSON_REGEX : ENV_LINE_PATTERN.regex),
    // Every match of either mode holds a `NAME=` that starts a word (a line start, `→`, an escape's letter or a non-word character before it).
    // ⛔ The lookbehind keeps it linear: without it a long run of uppercase letters or digits with no `=` is rescanned from every position
    // (200k characters: 31.7 s), on every decoded string at ingest and on every read.
    // H-3 part 2: a name in any other case is taken only when it holds a secret-ish word and at most 64 characters after it (`findEnvValues`).
    cue: new RegExp(`(?<![A-Za-z0-9_])[A-Z][A-Z0-9_]*=|${SECRETISH_WORD}[A-Za-z0-9_]{0,64}=`),
    jsonInsideString: true,
};
function envLineMatches(source, spec) {
    const regex = new RegExp(spec.source, spec.flags);
    const spans = [];
    for (let m = regex.exec(source); m !== null; m = regex.exec(source)) {
        if (m[0].length === 0) {
            regex.lastIndex += 1;
            continue;
        }
        spans.push({ start: m.index, end: m.index + m[0].length });
    }
    return spans;
}
/**
 * The env line rule on JSON TEXT: `^` is a real line start (the text's start, or after `\n` or `\r`), never after U+2028 or U+2029, which
 * JSON.stringify leaves raw INSIDE a string and the `m` flag reads as a line break. The value runs to the next line terminator, as with `m`.
 */
const ENV_LINE_JSON_REGEX = /(?<=(?:^|[\n\r])(?:[ \t]*\d+\u2192)?)[A-Z][A-Z0-9_]*=.+/g;
/** A line of a `.env` file or of `env` output: `KEY=`, behind Claude Code's Read line number when there is one. */
const ENV_BLOCK_LINE = /^(?:[ \t]*\d+\u2192)?[A-Z][A-Z0-9_]*=/;
/** An assignment anywhere: `KEY=` not inside a longer word. Any case since H-3 part 2: a name with a lower-case letter is judged by `armOf`. */
const ENV_ASSIGNMENT = /(?<![A-Za-z0-9_])[A-Za-z_][A-Za-z0-9_]*=/g;
/** Key names whose value is redacted at any length. */
const ENV_SECRET_NAME = /KEY|SECRET|TOKEN|PASSWORD|PASS|PWD|AUTH|CREDENTIAL/;
/**
 * Names that hold a secret-name substring but are git's PUBLIC commit metadata (P11, 2026-12-01): exempt from the name arm only, by exact
 * name, because redacting `GIT_AUTHOR_DATE=…` on every commit command broke matching an edge's command to its turn. The token arm and the
 * URL rule still apply to them, and every other name holding a substring (KEYBOARD_LAYOUT, BYPASS_CACHE) stays secret-named.
 */
const ENV_NAME_ARM_EXEMPT = new Set(["GIT_AUTHOR_NAME", "GIT_AUTHOR_EMAIL", "GIT_AUTHOR_DATE", "AUTHOR", "AUTHORS"]);
/** Is `name` (an env name, without its `=`) secret-named, for the name arm? */
const isSecretName = (name) => ENV_SECRET_NAME.test(name) && !ENV_NAME_ARM_EXEMPT.has(name);
/** A value redacted whatever its name: 16 or more characters of a token charset (base64, base64url, hex), then up to two `=` of padding. */
function isTokenValue(value) {
    let end = value.length;
    for (let pad = 0; pad < 2 && end > 0 && value.charCodeAt(end - 1) === 61; pad += 1)
        end -= 1;
    if (end < 16)
        return false;
    for (let i = 0; i < end; i += 1) {
        const c = value.charCodeAt(i);
        if (!(isAlnumCode(c) || c === 43 || c === 47 || c === 95 || c === 45))
            return false;
    }
    return true;
}
/**
 * Is an assigned value a PATH rather than a secret (P11, 2026-12-01)? The two arms of the env rules ask it differently:
 *  - a leading `~/`, `./` or `../` is a path on both (base64 never starts with `~` or `.`);
 *  - a leading `/`: a path unless the value has a `+` or a TOKEN SEGMENT: a `/`-separated segment of letters and digits only (trailing `=`
 *    padding allowed) that mixes an uppercase letter, a lowercase letter AND a digit, as nearly every random base64 segment does. On the
 *    TOKEN arm (a non-secret name, where only the shape says secret) it must also be 16 or more characters long. A segment with a `-`, `.`
 *    or `_` is a name, not a token: a worktree directory (`/…/wt-ab3/Feat-9Xy2…`) or a mktemp file (`/var/folders/…/T/tmp.AbC9dEf…`);
 *  - a `/` further in: on the token arm a path unless the value has a `+` or a token segment of any length (`owner/repo-name` and
 *    `feature/ABC-1234-add-Login2` are paths, `ab/Cd3x…` is not); on the NAME arm never: a `/` inside a secret-named value is no reason to
 *    keep it.
 * A value with no `/` is not a path. One forward pass.
 */
export function isPathShaped(value, arm) {
    if (value.startsWith("~/") || value.startsWith("./") || value.startsWith("../"))
        return true;
    const leading = value.startsWith("/");
    if (!leading && (arm === "name" || !value.includes("/")))
        return false;
    const tokenLength = leading && arm === "token" ? 16 : 1;
    let upper = false;
    let lower = false;
    let digit = false;
    let other = false;
    let padding = 0;
    let length = 0;
    for (let i = 0; i <= value.length; i += 1) {
        const c = i < value.length ? value.charCodeAt(i) : 47;
        if (c === 43)
            return false;
        if (c === 47) {
            if (upper && lower && digit && !other && padding <= 2 && length >= tokenLength)
                return false;
            upper = lower = digit = other = false;
            padding = length = 0;
            continue;
        }
        length += 1;
        if (c === 61)
            padding += 1;
        else if (padding > 0)
            other = true; // letters or digits after `=`: not padding
        if (c >= 65 && c <= 90)
            upper = true;
        else if (c >= 97 && c <= 122)
            lower = true;
        else if (c >= 48 && c <= 57)
            digit = true;
        else if (c !== 61)
            other = true;
    }
    return true;
}
/**
 * Is an assigned value (not a `$` reference, a URL or a redaction) redacted, by the env rules' two arms (P11, 2026-12-01)? Under a secret
 * NAME, unless it is a path by the name arm (`isPathShaped`). Under any other name, when it is 16 or more token characters (`isTokenValue`)
 * and not a path by the token arm.
 */
function redactsAssignedValue(secretName, value) {
    return secretName ? !isPathShaped(value, "name") : isTokenValue(value) && !isPathShaped(value, "token");
}
/** A value that is already a redaction token (`[REDACTED:kind]`). */
const isRedactionToken = (value) => value.length <= 64 && /^\[REDACTED:[a-z_]+\]$/.test(value);
// ---------------------------------------------------------------------------
// Secret NAMES in any case (H-3 part 2, 2026-12-09). The env rules read upper-case `NAME=` only, so `openai_api_key=…`, `"OPENAI_API_KEY":
// "…"`, `apiKey: "…"` and YAML `password: …` were stored as written. These name tests serve the key/value, code, YAML, header, URL and
// lower-case assignment rules. A name is normalised (lower case, letters and digits only) and given an arm:
//  - "name": the name ends in a secret word (`…password`, `…secret`, `…api_key`, `…_token` with a qualifier, …): its value is redacted
//    unless it is a reference, a path, a literal, a placeholder or, when bare, code (`isCodeValue`);
//  - "token": the name holds a secret-ish word (`token`, `auth`, `cred`, `key` inside a longer name, …): its value is redacted only when it
//    is a random-looking token (`isRandomToken`: 16 or more token characters mixing upper, lower and digits), which a hash, an id or a word
//    is not;
//  - null: any other name, which these rules never touch.
// Measured on 505 MB of local transcripts before choosing the lists (counts and shapes only): `signature` (4,467 thinking-block
// signatures in record structure), `key`, `author`, `cacheKey`, `tokenHash` and `rowKey` are the frequent look-alikes, and none is a "name".
// ---------------------------------------------------------------------------
/** A name in letters and digits only, lower case: `OPENAI_API_KEY`, `openaiApiKey` and `openai-api-key` are all `openaiapikey`. */
export const normalizedName = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Names that end in a secret word: their value is a secret whatever it looks like. */
const SECRET_NAME_ENDING = /(?:password|passwd|passphrase|pwd|secret|secretkey|apikey|apitoken|accesskey|accesstoken|privatekey|clientsecret|credentials?|authtoken|authkey|refreshtoken|sessiontoken|bearertoken|masterkey|signingkey|encryptionkey|cookie|[a-z0-9]token)$/;
/** `…token` names that are not secrets: pagination, sync and tokenizer markers. */
const NOT_SECRET_TOKEN_NAME = /^(?:next|nextpage|page|continuation|sync|cancellation|idempotency|resumption|start|end|last|prev|previous|first|eos|bos|pad|unk|sep|cls|mask|special|max|min|num|total|input|output|cached|prompt|completion|reasoning|count)tokens?$/;
/** Names that hold a secret-ish word (`serviceRoleKey`, `tokenHash`): their value is a secret only when it looks like a random token. A bare `key` is not one. */
const SECRETISH_NAME = /token|secret|auth|cred|pass|pwd|cookie|key.|.key$/;
/** Words that hold a secret-ish part and never name a secret. */
const NOT_SECRETISH_NAME = /^(?:author|authors|authority|authorize[ds]?|authorization|authenticated|unauthorized|keyboard|keydown|keyup|keypress|keywords?|keyframes?|passive|passthrough|bypass|compass|passenger|secretary|signature|sig)$/;
/** The arm a name is redacted by, or null when its value is never a secret by these rules. */
export function secretNameArm(name) {
    const n = normalizedName(name);
    if (n.length === 0 || NOT_SECRETISH_NAME.test(n))
        return null;
    if (SECRET_NAME_ENDING.test(n) && !NOT_SECRET_TOKEN_NAME.test(n))
        return "name";
    return SECRETISH_NAME.test(n) ? "token" : null;
}
/** 16 or more token characters (`isTokenValue`) mixing an upper-case letter, a lower-case letter and a digit, as random base64 nearly always does. */
export function isRandomToken(value) {
    return isTokenValue(value) && /[A-Z]/.test(value) && /[a-z]/.test(value) && /[0-9]/.test(value);
}
/** A value that stands for no secret: a literal (`true`, `null`, `None`, …), a placeholder (`<token>`, `***`, `xxxx`, `...`, `changeme`). */
const NOT_A_SECRET_VALUE = /^(?:true|false|null|nil|none|undefined|yes|no|on|off|\*+|x+|X+|\.{3}|…|<[^<>]*>|\{\{[^{}]*\}\}|changeme|redacted|hidden|secret|password|string|str|number|int|bool|boolean)$/i;
/**
 * Is a BARE (unquoted) value code rather than a secret: an identifier or dotted name without a digit (`os.environ`, `config.token`, `str`),
 * a call or index (`getpass()`, `env["X"]`), or a statement's tail (`value;`, `value,`)? A quoted value is a literal and never code.
 */
export function isCodeValue(value) {
    if (/[()[\]{}<>]/.test(value) || /[;,]$/.test(value))
        return true;
    return /^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*$/.test(value) && !/[0-9]/.test(value);
}
/** A reference written as a call: `env(X)` in a Supabase or Wrangler config, `secret("x")`, `vault(…)`. */
const REFERENCE_CALL = /^[A-Za-z_][A-Za-z0-9_.]*\(.*\)$/;
/** A package version or range (`^9.0.2`, `~1.2`, `>=2.0.0-rc.1`, `1.x`): what a dependency named `jsonwebtoken` or `js-cookie` holds. */
const VERSION_VALUE = /^(?:[~^]|[<>]=?|=)?v?\d+(?:\.(?:\d+|[xX*]))+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
/** The closing punctuation `trailingCloser` drops. */
const CLOSERS = new Set(["`", "'", '"', ")", "]", "}", ",", ".", ";", ":"]);
/**
 * Closing punctuation a bare value can carry from the prose or markup around it (`` `tsa_token=None` ``), dropped before it is judged.
 * ⛔ A LOOP, NOT `/[…]+$/` (audit 12-09 H-4 class): that regex restarts at every closer of a run that is not at the end, quadratic on a
 * value of any length (`api_key=a` + 80,000 of `),` + `x` took 3.3 s in the decoded pass). Same output: the maximal trailing run is dropped.
 */
const trailingCloser = (value) => {
    let end = value.length;
    while (end > 0 && CLOSERS.has(value[end - 1]))
        end -= 1;
    return end === value.length ? value : value.slice(0, end);
};
/** A word or identifier with no digit (`ingest_credential`, `YOUR_API_KEY`, `my-secret-name`): a name for something, quoted or not. */
const isIdentifierWord = (value) => /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(value) && !/[0-9]/.test(value);
/**
 * Is `value` (as written, without its quotes) redacted under a name with `arm`? Never a reference (`$X`, `${X}`), a value already redacted,
 * an empty value or a value that stands for none. "name": anything else that is not a path (`isPathShaped`'s name arm), not a word with no
 * digit (`isIdentifierWord`: an enum value, a placeholder, a secret's NAME in a secret manager) and, when `bare`, not code. A password that is
 * one plain word with no digit is kept: the stated cost of not redacting every identifier a key-named field holds (the upper-case `NAME=`
 * rules are unchanged and still take it). "token": a random-looking token that is not a path.
 */
export function redactsNamedValue(arm, value, bare) {
    if (value.length === 0 || value.startsWith("$") || isRedactionToken(value) || NOT_A_SECRET_VALUE.test(value))
        return false;
    // a reference written as a call (`env(SUPABASE_AUTH_SECRET)`, `secret("x")`), and a package version (`"jsonwebtoken": "^9.0.2"`)
    if (REFERENCE_CALL.test(value) || VERSION_VALUE.test(value) || value.includes("${"))
        return false; // `${…}`: a template, computed
    if (arm === "token")
        return isRandomToken(value) && !isPathShaped(value, "token");
    // a value with a blank is prose (`const AUTH_HINT = 'Sign in with …'`); a passphrase of several words under such a key is the stated cost
    return !/\s/.test(value) && !isPathShaped(value, "name") && !isIdentifierWord(value) && !(bare && isCodeValue(value));
}
/** The arm for a name as an assignment or a key: an all upper-case name keeps the env rules' arms (`isSecretName`, else the token arm). */
function armOf(name) {
    if (!/[a-z]/.test(name))
        return isSecretName(name.replace(/^[^A-Z]+/, "")) ? "name" : "env_token";
    return secretNameArm(name);
}
const envDelimiterAt = (source, i) => {
    const c = source[i];
    return i >= source.length || c === " " || c === "\t" || c === "\n" || c === "\r" || c === ";" || c === "|" || (c === "&" && source[i + 1] === "&");
};
/** What may follow a quoted value's CLOSING quote (P11): a delimiter, or the end of a call, a list, an object or a code span (`)` `,` `]` `}` `` ` ``). */
const afterQuoteDelimiterAt = (source, i) => {
    const c = source[i];
    return envDelimiterAt(source, i) || c === ")" || c === "," || c === "]" || c === "}" || c === "`";
};
/**
 * Where an assignment's value starting at `i` ends: the first unquoted whitespace, `;`, `&&` or `|`, or the end of the line; null when it is
 * not a value at all. A value that STARTS with a quote is exactly that quoted string, and only when a delimiter (`afterQuoteDelimiterAt`:
 * also `)` `,` `]` `}` `` ` ``) follows its closing quote: otherwise the `NAME=` is inside someone else's quotes (`grep '^API_KEY=' .env |
 * sed 's/^API_KEY=//'`). A quote right after the `NAME=` that is ITSELF followed by whitespace, the end of the line or such a delimiter is
 * someone else's CLOSING quote (`grep '^API_KEY=' .env`, `log("API_KEY=", key)`), never an opening one: not a value. A quote that opens
 * and has NO closing quote on its line (`PGPASSWORD="s3cr3t…` cut off) is `unterminated`: the value runs to the end of the line (the new
 * delimiters do not end it), and the caller redacts it on the same criteria.
 */
function envValueEnd(source, i) {
    const q = source[i];
    if (q === "'" || q === '"') {
        if (afterQuoteDelimiterAt(source, i + 1))
            return null;
        let j = i + 1;
        while (j < source.length && source[j] !== q && source[j] !== "\n")
            j += q === '"' && source[j] === "\\" ? 2 : 1;
        // A closing quote followed by text (`"…"---`): the caller takes it only when the value is a secret by its name or its shape (H-3: the
        // real `OPENAI_API_KEY="sk-proj-…"---` was kept whole by the old refusal).
        if (j < source.length && source[j] === q)
            return afterQuoteDelimiterAt(source, j + 1) ? { end: j + 1, unterminated: false } : { end: j + 1, unterminated: false, textAfterQuote: true };
        const end = Math.min(j, source.length);
        return { end: source[end - 1] === "\r" ? end - 1 : end, unterminated: true };
    }
    while (i < source.length && !envDelimiterAt(source, i))
        i += source[i] === "\\" ? 2 : 1;
    return { end: Math.min(i, source.length), unterminated: false };
}
/** An assigned value as written, without its quotes. */
function unquoted(value) {
    const q = value[0];
    return (q === '"' || q === "'") && value.length >= 2 && value.endsWith(q) ? value.slice(1, -1) : value;
}
/**
 * The env rule on a DECODED string, value-only (P11, 2026-12-01). The key, and the rest of a command, are kept.
 *  (a) THE BLOCK RULE: a string that looks like a `.env` file or `env` output (two or more lines `KEY=…`, the majority of its non-empty
 *      lines) has every such line's value redacted, whatever it is. Not on an agent's shell COMMAND (`command`): there a `KEY=` line is
 *      an assignment and a value runs only to its delimiter (`;`, `|`, ...), so the block rule would erase the command after it.
 *  (b) THE ASSIGNMENT RULE, anywhere else (a command included): `KEY=value`, the value ending at the first unquoted whitespace, `;`, `&&` or
 *      `|` (a quoted value is its quoted string, and one never closed on its line runs to the line's end, `envValueEnd`), is redacted whole
 *      when the name holds KEY, SECRET, TOKEN, PASSWORD, PASS, PWD, AUTH or CREDENTIAL. Otherwise a URL value (`scheme://…`) loses only its
 *      secret parts (`urlSecretSpans`, env_inline's: the userinfo, a secret-named query parameter's value), and any other value is redacted
 *      when it is 16 or more token characters. A path is kept (`redactsAssignedValue`), and never a `$VAR` / `${…}` reference or a value
 *      already redacted.
 */
export function findEnvValues(source, command = false) {
    const spans = [];
    let nonEmpty = 0;
    const blockValues = [];
    for (let start = 0; start <= source.length;) {
        const nl = source.indexOf("\n", start);
        const end = nl === -1 ? source.length : nl;
        const line = source.slice(start, end);
        if (line.trim().length > 0)
            nonEmpty += 1;
        const head = ENV_BLOCK_LINE.exec(line);
        if (head !== null)
            blockValues.push({ start: start + head[0].length, end: line.endsWith("\r") ? end - 1 : end, rule: "block" });
        if (nl === -1)
            break;
        start = nl + 1;
    }
    const isBlock = !command && blockValues.length >= 2 && blockValues.length * 2 > nonEmpty;
    if (isBlock) {
        for (const v of blockValues)
            if (v.end > v.start && !isRedactionToken(source.slice(v.start, v.end)))
                spans.push(v);
    }
    // Is `at` inside a block line's value (or on its `=`)? The assignments are found left to right, so `at` only rises, and the block's values are
    // in order: a forward index skips the ones wholly before it, which keeps this linear (rescanning the list per assignment was quadratic).
    let blockAt = 0;
    const inBlockValue = (at) => {
        if (!isBlock)
            return false;
        while (blockAt < blockValues.length && at >= Math.max(blockValues[blockAt].end, blockValues[blockAt].start))
            blockAt += 1;
        const v = blockValues[blockAt];
        return v !== undefined && at >= v.start - 1;
    };
    const assignment = new RegExp(ENV_ASSIGNMENT.source, ENV_ASSIGNMENT.flags);
    let scannedTo = 0;
    for (let m = assignment.exec(source); m !== null; m = assignment.exec(source)) {
        const valueStart = m.index + m[0].length;
        if (m.index < scannedTo || inBlockValue(valueStart))
            continue;
        const name = m[0].slice(0, -1);
        const upper = !/[a-z]/.test(name);
        // Upper case: the env rules as they were (a name starting `_` was never one). Any other case: only a secret-ish name (`armOf`), never a
        // URL's query parameter (`?token=`, `&key=`: the URL rules) and never a comparison (`x==y`).
        // the whole dashed word the name ends (`X-Amz-Credential`, `--token`): after `?` or `&` it is a URL's query parameter
        let wordStart = m.index;
        while (wordStart > 0 && wordStart > m.index - 64 && /[A-Za-z0-9_-]/.test(source[wordStart - 1]))
            wordStart -= 1;
        const before = source[wordStart - 1];
        if (upper ? !/^[A-Z]/.test(name) : name.length > 64 || armOf(name) === null || before === "?" || before === "&" || source[valueStart] === "=")
            continue;
        const found = envValueEnd(source, valueStart);
        if (found === null)
            continue;
        const valueEnd = found.end;
        // an unterminated quoted value is judged without its opening quote
        const raw = source.slice(valueStart, valueEnd);
        const value = found.unterminated ? raw.slice(1) : unquoted(raw);
        const bare = value.length === raw.length;
        if (upper) {
            const secretName = isSecretName(name);
            // text right after the closing quote: taken only for a secret name or a token-shaped value, as if the quote were followed by a blank
            if (found.textAfterQuote === true && !(secretName || redactsAssignedValue(false, value)))
                continue;
            scannedTo = valueEnd;
            if (valueEnd === valueStart || value.length === 0 || value.startsWith("$") || isRedactionToken(value))
                continue;
            if (!secretName && isUrlValue(value))
                pushAll(spans, urlSecretSpans(value, valueStart + (bare ? 0 : 1), "assignment"));
            else if (redactsAssignedValue(secretName, value))
                spans.push({ start: valueStart, end: valueEnd, rule: "assignment" });
            continue;
        }
        const arm = armOf(name);
        if (!redactsNamedValue(arm, bare ? trailingCloser(value) : value, bare))
            continue;
        scannedTo = valueEnd;
        spans.push({ start: valueStart, end: valueEnd, rule: "assignment" });
    }
    return spans.sort((a, b) => a.start - b.start);
}
/**
 * Inline env-var assignment in code. Two specific forms per brief §4:
 *   process.env.X = "..."
 *   os.environ["X"] = "..."
 *
 * Both Node and Python conventions. Match the assignment + RHS string.
 * The RHS-string capture also matches single-quote literals.
 */
export const ENV_INLINE_PATTERN = {
    kind: "env",
    // Group 1: the `process.env.IDENT = "..."` form
    // Group 2: the `os.environ["IDENT"] = "..."` form
    // Both end at the closing quote.
    regex: /(?:process\.env\.[A-Z][A-Z0-9_]*\s*=\s*(["'])[^"'\n]*\1)|(?:os\.environ\[(["'])[A-Z][A-Z0-9_]*\2\]\s*=\s*(["'])[^"'\n]*\3)/g,
    // Plain text and JSON text: the whole assignment, as always. A DECODED string: the value only, by the assignment rule's criteria (P11,
    // 2026-12-01: on decoded text most inline hits were URLs and few were secrets), `findEnvInlineValues`.
    // A DECODED string also gets the bare-URL userinfo rule (`findUrlUserinfo`, P11 2026-12-01), which runs here, after the env line rule.
    findMatches: (source, options) => options?.decoded === true ? withoutOverlaps(findEnvInlineValues(source), findUrlUserinfo(source)) : regexSpans(source, ENV_INLINE_PATTERN.regex),
    cue: /process\.env\.|os\.environ\[|:\/\//,
    // In JSON text a `"` that is not escaped is structure: `process.env.X = ` ending one string and `"` opening the next is not an assignment.
    jsonInsideString: true,
};
/** Every match of a global `regex` as a span (no filter), as `scrub` finds a plain regex pattern's matches. */
function regexSpans(source, spec) {
    const regex = new RegExp(spec.source, spec.flags);
    const spans = [];
    for (let m = regex.exec(source); m !== null; m = regex.exec(source))
        spans.push({ start: m.index, end: m.index + m[0].length });
    return spans;
}
/** A query parameter whose value is a secret by its name. */
const SECRET_PARAM = /token|key|secret|password|sig|auth/i;
/**
 * The env_inline rule on a DECODED string, value-only (P11, 2026-12-01): in `process.env.X = "v"` / `os.environ["X"] = "v"` the value `v`
 * (between its quotes) is redacted by the assignment rule's criteria: the name holds KEY, SECRET, TOKEN, PASSWORD, PASS, PWD, AUTH or
 * CREDENTIAL, or the value is 16 or more token characters; a path is kept (`redactsAssignedValue`), and never a `$` reference or a value
 * already redacted. A
 * URL (`scheme://…`) is redacted only where it carries a secret: its userinfo (`user:pass` before `@`), or the value of a query parameter
 * named like a secret (token, key, secret, password, sig, auth); the rest of the URL is kept.
 */
export function findEnvInlineValues(source) {
    const spans = [];
    const regex = new RegExp(ENV_INLINE_PATTERN.regex.source, "g");
    for (let m = regex.exec(source); m !== null; m = regex.exec(source)) {
        const name = /^(?:process\.env\.|os\.environ\[["'])([A-Z][A-Z0-9_]*)/.exec(m[0])?.[1] ?? "";
        // the value has no quote in it, so its opening quote is the last quote before the closing one
        const last = m[0].length - 1;
        const open = Math.max(m[0].lastIndexOf('"', last - 1), m[0].lastIndexOf("'", last - 1));
        const base = m.index + open + 1;
        const value = m[0].slice(open + 1, last);
        if (value.length === 0 || value.startsWith("$") || isRedactionToken(value))
            continue;
        if (isUrlValue(value))
            pushAll(spans, urlSecretSpans(value, base, "inline"));
        else if (redactsAssignedValue(isSecretName(name), value))
            spans.push({ start: base, end: base + value.length, rule: "inline" });
    }
    return spans;
}
/**
 * `from` appended to `into`, one at a time. Never `into.push(...from)`: a spread passes every element as an argument, and a URL with ~100k
 * secret-named parameters (one 632 KB line) overflows the stack (RangeError), which makes the record the scrub_error placeholder.
 */
function pushAll(into, from) {
    for (const x of from)
        into.push(x);
}
/** Is an assigned value a URL (`scheme://…`)? */
function isUrlValue(value) {
    return /^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(value);
}
/**
 * The secret parts of a URL VALUE (`value` starts at `base` in the source; it is a `scheme://` URL): its userinfo (everything before the
 * last `@` of the authority) and the value of each query parameter named like a secret (token, key, secret, password, sig, auth). The rest
 * of the URL is kept. One function for env_inline's values and the assignment rule's (P11: called, not copied). Linear in the value.
 */
function urlSecretSpans(value, base, rule) {
    const spans = [];
    const from = value.indexOf("://") + 3;
    let authorityEnd = from;
    while (authorityEnd < value.length && value[authorityEnd] !== "/" && value[authorityEnd] !== "?" && value[authorityEnd] !== "#")
        authorityEnd += 1;
    const userinfoEnd = value.lastIndexOf("@", authorityEnd - 1);
    if (userinfoEnd > from && !isRedactionToken(value.slice(from, userinfoEnd)))
        spans.push({ start: base + from, end: base + userinfoEnd, rule });
    const query = value.indexOf("?", authorityEnd);
    if (query === -1)
        return spans;
    const fragment = value.indexOf("#", query);
    const queryEnd = fragment === -1 ? value.length : fragment;
    for (let p = query + 1; p < queryEnd;) {
        let end = p;
        let eq = -1;
        for (; end < queryEnd && value[end] !== "&"; end += 1)
            if (eq === -1 && value[end] === "=")
                eq = end;
        if (eq !== -1 && end > eq + 1 && SECRET_PARAM.test(value.slice(p, eq)) && !isRedactionToken(value.slice(eq + 1, end))) {
            spans.push({ start: base + eq + 1, end: base + end, rule });
        }
        p = end + 1;
    }
    return spans;
}
const isSchemeCode = (c) => isAlnumCode(c) || c === 43 || c === 45 || c === 46;
const isAlphaCode = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
/** Where a bare URL's authority ends: whitespace, a path, query or fragment, a quote, a bracket or a backslash. */
const isAuthorityStop = (c) => c === 32 || c === 9 || c === 10 || c === 13 || c === 47 || c === 63 || c === 35 || c === 34 || c === 39 || c === 96 || c === 60 || c === 62 || c === 92 || c === 41 || c === 93 || c === 125;
/**
 * THE BARE-URL USERINFO RULE on a DECODED string (P11, 2026-12-01): any `scheme://user:pass@host` (`psql postgres://u:pw@h/db`, `git clone
 * https://user:TOKEN@host/x`) has its userinfo redacted when it holds a `:`. Its query parameters are kept (a secret-named substring would
 * hit `?sort_key=`). One forward scan for `://`: each scheme is read back no further than the previous URL's authority, and each authority
 * once, so it is linear.
 */
export function findUrlUserinfo(source) {
    const spans = [];
    let floor = 0;
    // the query scan: a URL's end is found once for a run of nested URLs, and a query inside one already read is not read again (its
    // parameters were the outer query's), so the whole is linear while a nested URL's userinfo is still found
    let urlEndCache = -1;
    let queryReadTo = 0;
    for (let at = source.indexOf("://"); at !== -1; at = source.indexOf("://", Math.max(at + 3, floor))) {
        let start = at;
        while (start > floor && isSchemeCode(source.charCodeAt(start - 1)))
            start -= 1;
        while (start < at && !isAlphaCode(source.charCodeAt(start)))
            start += 1;
        const from = at + 3;
        let end = from;
        let lastAt = -1;
        for (; end < source.length && !isAuthorityStop(source.charCodeAt(end)); end += 1)
            if (source.charCodeAt(end) === 64)
                lastAt = end;
        floor = end;
        if (start === at)
            continue;
        if (lastAt > from) {
            const userinfo = source.slice(from, lastAt);
            if (userinfo.includes(":") && !isRedactionToken(userinfo))
                spans.push({ start: from, end: lastAt, rule: "url_userinfo" });
        }
        // H-3 part 2 (TODOS [314]): a query parameter named like a secret
        let urlEnd = end < urlEndCache ? urlEndCache : end;
        while (urlEnd < source.length && !isUrlStop(source.charCodeAt(urlEnd)))
            urlEnd += 1;
        urlEndCache = urlEnd;
        if (end >= queryReadTo) {
            queryReadTo = urlEnd;
            let query = end;
            while (query < urlEnd && source.charCodeAt(query) !== 63)
                query += 1;
            if (query < urlEnd)
                pushAll(spans, urlQuerySpans(source, query + 1, urlEnd));
        }
    }
    // a nested URL's userinfo comes after its outer URL's query spans: put them in order, and where a secret query value holds a whole URL,
    // that value's span wins
    return mergeSpans(spans);
}
/** Where a bare URL ends: whitespace, a quote, a backtick, `<` `>`, a backslash (an escape), or a closing bracket. */
const isUrlStop = (c) => c === 32 || c === 9 || c === 10 || c === 13 || c === 34 || c === 39 || c === 96 || c === 60 || c === 62 || c === 92 || c === 41 || c === 93 || c === 125;
/** Query parameter names that carry a secret at any length in a URL (a signed URL's signature, a bare `token`), beside `secretNameArm`'s. */
const URL_SECRET_PARAM = /^(?:token|key|apikey|auth|secret|password|passwd|pwd|sig|signature|xamzsignature|xgoogsignature|xamzsecuritytoken|xgoogcredential|xamzcredential|accesstoken)$/;
/**
 * A bare URL's query, `source[from, to)`: the value of each parameter named like a secret, by `URL_SECRET_PARAM` or the name arm (any value),
 * or by the token arm (a random-looking token). The fragment is not read. `?sort_key=` and `?cache_key=` are not names of a secret.
 */
function urlQuerySpans(source, from, to) {
    const spans = [];
    const hash = source.indexOf("#", from);
    const queryEnd = hash !== -1 && hash < to ? hash : to;
    for (let p = from; p < queryEnd;) {
        let end = p;
        let eq = -1;
        for (; end < queryEnd && source[end] !== "&"; end += 1)
            if (eq === -1 && source[end] === "=")
                eq = end;
        if (eq !== -1 && end > eq + 1) {
            const name = source.slice(p, eq);
            const value = source.slice(eq + 1, end);
            const arm = URL_SECRET_PARAM.test(normalizedName(name)) ? "name" : secretNameArm(name);
            // a value already redacted, or the head of one (a URL stops at its `]`), is never redacted again
            const redacts = value.startsWith("[REDACTED:") ? false : arm === "name" ? !value.startsWith("$") : arm === "token" && isRandomToken(value);
            if (redacts)
                spans.push({ start: eq + 1, end, rule: "url_query" });
        }
        p = end + 1;
    }
    return spans;
}
/** `first`, plus the spans of `second` that overlap none of it, in order (both are in order and without overlaps of their own). */
function withoutOverlaps(first, second) {
    const out = [...first];
    let i = 0;
    for (const span of second) {
        while (i < first.length && first[i].end <= span.start)
            i += 1;
        if (i < first.length && first[i].start < span.end)
            continue;
        out.push(span);
    }
    return out.sort((a, b) => a.start - b.start);
}
// ---------------------------------------------------------------------------
// Key-context rules (H-3 part 2, 2026-12-09): a value named by a secret-ish KEY, wherever the key is written. Value-only (`[REDACTED:env]`),
// so the key and the text around it stay. On a DECODED string (the walk, an edge command): a quoted key (`"apiKey": "…"`, `'password': '…'`),
// code (`api_key = "…"`, `apiKey: "…"`, `self.password = '…'`), a YAML line (`password: hunter2`) and an HTTP header (`x-api-key: …`,
// `Authorization: Basic …`, `Cookie: …`). On JSON TEXT (the record's text pass) and plain text: a quoted key ESCAPED inside a string only
// (`\"OPENAI_API_KEY\": \"…\"`, at any depth), never a record's own keys (`signature`, `credential` are record structure).
// ---------------------------------------------------------------------------
/**
 * The arm of a KEY (not a `NAME=` assignment), in any case: `secretNameArm`. The env rules' substring test (`isSecretName`) is for `.env`
 * lines; on code and prose it took `AUTHOR_BYLINE = '…'` and a table's `PASS: "…"` (measured, H-3 part 2).
 */
const keyArmOf = (name) => secretNameArm(name);
/** The next index at or after `from` holding `q` behind exactly `r` backslashes (for `r` 0: any even run), or -1. */
function nextQuoteAtDepth(source, from, q, r) {
    for (let j = source.indexOf(q, from); j !== -1; j = source.indexOf(q, j + 1)) {
        let run = 0;
        while (j - run - 1 >= 0 && source.charCodeAt(j - run - 1) === 92)
            run += 1;
        if (run === r || (r === 0 && run % 2 === 0))
            return j;
    }
    return -1;
}
/**
 * Where the JSON string that a value stands in ends at the latest: for a value between `"` behind `r` backslashes, the next `"` behind fewer; for one
 * between `'` or backticks, the next `"` at any depth that is followed by what JSON allows after a string. -1 when there is none.
 */
function outerStringEnd(source, from, q, r) {
    if (q === '"' && r === 0)
        return -1;
    for (let j = source.indexOf('"', from); j !== -1; j = source.indexOf('"', j + 1)) {
        if (q === '"') {
            let run = 0;
            while (run < r && source.charCodeAt(j - run - 1) === 92)
                run += 1;
            if (run < r)
                return j;
        }
        else {
            let next = j + 1;
            while (next < source.length && " \t\r\n".includes(source[next]))
                next += 1;
            if (next === source.length || ",:]}".includes(source[next]))
                return j;
        }
    }
    return -1;
}
/**
 * The finds of the key-context rules as one list. ⛔ Two things hold together, and each one alone is easy to lose:
 *  - Nothing a scan finds that reads one key after the other gets lost (R16 a), also where its value runs past its string: `\"password\": \""+"…"+"\"` in a
 *    shell line is found that way. So the outer keys' finds stand as they always did: where two overlap, the one that starts first.
 *  - Whatever is found beyond that ends in its own string. In JSON inside a string it would swallow a string's end otherwise, and what follows is gone for
 *    good: `{"password":"a1\"cookie\":\"b2","tags":["\"ok\""]}`.
 */
function joinKeyed(...lists) {
    const outer = inOrder(lists.map((l) => l.filter((s) => s.inner !== true))).reduce((out, s) => {
        if (out.length === 0 || s.start >= out[out.length - 1].end)
            out.push(s);
        return out;
    }, []);
    return mergeSpans(outer, ...lists.map((l) => l.filter((s) => s.leaves !== true)));
}
/** How far a quoted key's value may run before the rule gives up on it: a secret is far shorter. */
const MAX_KEYED_VALUE = 4_096;
/** A quoted key, its `:` and its value's opening quote, at one escaping depth (`\1`: the backslash run before each quote, `\2`: the quote). */
const QUOTED_KEY = /(?<!\\)(\\{0,15})(["'])([A-Za-z_$][A-Za-z0-9_.$-]{0,63})\1\2[ \t]{0,8}:[ \t]{0,8}\1\2/g;
/**
 * `"key": "value"` at any escaping depth from `minDepth` backslashes (JSON text: 1, so a record's own keys are never read; a decoded string:
 * 0). The value runs to the same quote at the same depth, on its line, at most `MAX_KEYED_VALUE` characters. Linear: one searcher per
 * (quote, depth) that only moves forward, and a forward line-break search; two values of one quote and depth never overlap.
 *
 * ⛔ A VALUE NEVER HIDES A KEY (2026-12-24: each of these let a password through):
 *  - Every key is read, whatever became of the one before it: the scan goes on at the value's opening quote (what an inner key may do: `joinKeyed`). A key can stand in the value
 *    (`'apiKey': 'x "password": "…" done'`), begin with its closing quote, or with its opening one (`"name":"password":"…"`).
 *  - `json`: in JSON text a value ends with its own string. The closing quote of one that was cut off (`{\"apiKey\": \"abc`) was looked for in
 *    the strings behind it.
 */
export function findQuotedKeyValues(source, minDepth, json = false) {
    const spans = [];
    const re = new RegExp(QUOTED_KEY.source, QUOTED_KEY.flags);
    const searchers = new Map();
    const nextBreak = forwardSearch((from) => source.indexOf("\n", from));
    const nextStringEnd = forwardSearch((from) => nextQuoteAtDepth(source, from, '"', 0));
    const outerEnds = new Map();
    /** Where a scan that reads one key after the other goes on: a key before it is an inner one. */
    let readTo = 0;
    for (let m = re.exec(source); m !== null; m = re.exec(source)) {
        const r = m[1].length;
        const q = m[2];
        const valueStart = m.index + m[0].length;
        re.lastIndex = valueStart - 1 - r;
        const inner = m.index < readTo;
        if (!inner)
            readTo = valueStart;
        if (r < minDepth || (q === "'" && r > 0))
            continue;
        const arm = keyArmOf(m[3]);
        if (arm === null)
            continue;
        const key = `${q}${r}`;
        if (!searchers.has(key))
            searchers.set(key, forwardSearch((from) => nextQuoteAtDepth(source, from, q, r)));
        const close = searchers.get(key)(valueStart);
        if (close === -1 || close - r - valueStart > MAX_KEYED_VALUE)
            continue;
        const breakAt = nextBreak(valueStart);
        if (breakAt !== -1 && breakAt < close)
            continue;
        if (!inner)
            readTo = close + 1;
        if (json) {
            const stringEnd = nextStringEnd(valueStart);
            if (stringEnd !== -1 && stringEnd < close)
                continue;
        }
        const body = source.slice(valueStart, close - r);
        // judged as decoded: escaped quotes and slashes as themselves, an escaped line break or tab as a blank (so prose stays prose)
        const value = body.includes("\\") ? body.replace(/\\+([nrt])/g, " ").replace(/\\+(.)/g, "$1") : body;
        if (isUrlValue(value) || !redactsNamedValue(arm, value, false))
            continue;
        if (!outerEnds.has(key))
            outerEnds.set(key, forwardSearch((from) => outerStringEnd(source, from, q, r)));
        const outerEnd = outerEnds.get(key)(valueStart);
        const leaves = outerEnd !== -1 && outerEnd < close - r;
        if (!inner || !leaves)
            spans.push({ start: valueStart, end: close - r, rule: "key_value", inner, leaves });
    }
    return spans;
}
/**
 * Code: a bare name, `:` or a `=` with a blank beside it, and a quoted value (`api_key = "…"`, `apiKey: '…'`, `self.password = "…"`). Not
 * `==`. A `NAME=` with no blank is the env rules' (`findEnvValues`, which also judge whose quote it is), never this rule's.
 */
const CODE_ASSIGNMENT = /(?<![A-Za-z0-9_$])([A-Za-z_$][A-Za-z0-9_$]{0,63})([ \t]{0,8})(=(?!=)|:)([ \t]{0,8})(["'`])/g;
/**
 * The code rule on a decoded string. The value runs to its closing quote on the same line (a backslash escapes), at most `MAX_KEYED_VALUE`.
 * ⛔ No value is skipped: it can hold a name with a secret of its own (`token: 'use password: "…" here'`). Still linear: a value ends at the
 * next quote of its kind, and the next name with that quote stands behind it.
 */
function findCodeAssignments(source) {
    const spans = [];
    const re = new RegExp(CODE_ASSIGNMENT.source, CODE_ASSIGNMENT.flags);
    const outerEnd = forwardSearch((from) => outerStringEnd(source, from, "'", 0));
    let readTo = 0; // as in `findQuotedKeyValues`
    for (let m = re.exec(source); m !== null; m = re.exec(source)) {
        const inner = m.index < readTo;
        if (m[3] === "=" && m[2].length === 0 && m[4].length === 0)
            continue;
        const arm = keyArmOf(m[1]);
        if (arm === null)
            continue;
        const q = m[5];
        const valueStart = m.index + m[0].length;
        // a quote that is followed by a blank or a delimiter closes someone else's quotes (`grep 'api_key: ' f`): not a value
        if (afterQuoteDelimiterAt(source, valueStart))
            continue;
        let j = valueStart;
        const limit = Math.min(source.length, valueStart + MAX_KEYED_VALUE);
        while (j < limit && source[j] !== q && source[j] !== "\n")
            j += source[j] === "\\" ? 2 : 1;
        if (!inner)
            readTo = Math.min(j + 1, source.length);
        if (j >= limit || source[j] !== q || !afterQuoteDelimiterAt(source, j + 1))
            continue;
        const value = source.slice(valueStart, j);
        if (isUrlValue(value) || !redactsNamedValue(arm, value, false))
            continue;
        const end = q === '"' ? -1 : outerEnd(valueStart);
        const leaves = end !== -1 && end < j;
        if (!inner || !leaves)
            spans.push({ start: valueStart, end: j, rule: "code", inner, leaves });
    }
    return spans;
}
/** A YAML (or `.ini`, or prose) line `name: value`, bare value, behind a Read result's line number when there is one (`     3→`, `3\t`). */
const YAML_LINE = /^(?:[ \t]*\d+(?:\u2192|\t))?[ \t]*(?:-[ \t]+)?([A-Za-z_][A-Za-z0-9_.-]{0,63})[ \t]{0,8}:[ \t]+(\S.*)$/;
/**
 * The YAML rule on a decoded string: a line whose key has the name arm (`password: hunter2`, `API_KEY: …`) and whose value is one bare word
 * (a value with a blank is prose), not quoted (the code rule), not a YAML marker (`|`, `>`, `&`, `*`, `!`, `{`, `[`) and not code
 * (`apiKey: string;`). A ` #` comment after it is kept. One pass over the lines.
 */
function findYamlValues(source) {
    const spans = [];
    for (let start = 0; start < source.length;) {
        const nl = source.indexOf("\n", start);
        const end = nl === -1 ? source.length : nl;
        // a Windows file's line ends in `\r\n`, and `.` stops at a `\r`
        const line = source[end - 1] === "\r" ? source.slice(start, Math.max(start, end - 1)) : source.slice(start, end);
        const m = YAML_LINE.exec(line);
        if (m !== null && keyArmOf(m[1]) === "name") {
            let value = m[2];
            const comment = value.search(/[ \t]#/);
            if (comment !== -1)
                value = value.slice(0, comment);
            value = value.trimEnd();
            if (!/^["'`|>&*!{[]/.test(value) && !/\s/.test(value) && !isUrlValue(value) && redactsNamedValue("name", trailingCloser(value), true)) {
                const at = start + m[0].length - m[2].length;
                spans.push({ start: at, end: at + value.length, rule: "yaml" });
            }
        }
        if (nl === -1)
            break;
        start = nl + 1;
    }
    return spans;
}
/** An HTTP header that carries a credential, and its `:` (case-insensitive). Group 1: Authorization; group 2: a header whose value is the secret. */
const CREDENTIAL_HEADER = /(?<![A-Za-z0-9-])(?:(?:proxy-)?(authorization)|(x-api-key|api-key|x-auth-token|x-access-token|x-api-token|private-token|x-goog-api-key|set-cookie|cookie))[ \t]{0,8}:[ \t]{0,8}/gi;
/** Authorization schemes whose credential is a reusable secret. Bearer is the bearer rule's; Digest carries none. */
const CREDENTIAL_SCHEMES = /^(?:basic|token|apikey|api-key|bot|key|ssws|splunk|genie(?:key)?|dsn)$/i;
/** Where a header value stops: a quote, a backslash (an escape), a line break or a backtick. */
const isHeaderStop = (c) => c === 34 || c === 39 || c === 92 || c === 10 || c === 13 || c === 96;
/**
 * The header rule on a decoded string. `Authorization: <scheme> <credential>`: the credential, for any scheme but Bearer (the bearer rule's)
 * and Digest (no reusable secret); `Authorization: <credential>` alone when it is token-shaped. The other headers: the whole value to the end
 * of the line or its closing quote. Never a `$` reference.
 */
function findHeaderValues(source) {
    const spans = [];
    const re = new RegExp(CREDENTIAL_HEADER.source, CREDENTIAL_HEADER.flags);
    for (let m = re.exec(source); m !== null; m = re.exec(source)) {
        let i = m.index + m[0].length;
        let end = i;
        const cookie = /cookie$/i.test(m[2] ?? "");
        while (end < source.length && !isHeaderStop(source.charCodeAt(end)))
            end += 1;
        re.lastIndex = Math.max(re.lastIndex, end);
        while (end > i && (source[end - 1] === " " || source[end - 1] === "\t"))
            end -= 1;
        if (m[1] !== undefined) {
            const blank = source.slice(i, end).search(/[ \t]/);
            if (blank === -1) {
                if (!isRandomToken(source.slice(i, end)))
                    continue; // no scheme: one random-looking credential
            }
            else {
                // a credential scheme (Bearer is the bearer rule's): `Authorization: SECURITY DEFINER` in an SQL comment is prose
                if (!CREDENTIAL_SCHEMES.test(source.slice(i, i + blank)))
                    continue;
                i += blank;
                while (i < end && (source[i] === " " || source[i] === "\t"))
                    i += 1;
                end = i + runLength(source, i, (c) => c !== 32 && c !== 9 && !isHeaderStop(c));
            }
            const value = source.slice(i, end);
            if (value.length < 4 || value.startsWith("$") || isRedactionToken(value))
                continue;
        }
        else {
            const value = source.slice(i, end);
            // a cookie is `name=value` pairs; any other credential header holds one value, judged as a secret-named value
            if (cookie ? !/^[^\s;=]+=[^\s;]+(?:;[ \t]*[^\s;=]+(?:=[^\s;]*)?)*;?$/.test(value) || value.startsWith("$") : !redactsNamedValue("name", trailingCloser(value), true))
                continue;
        }
        spans.push({ start: i, end, rule: cookie ? "cookie" : "header" });
    }
    return spans;
}
/** A provider's token that an earlier rule replaced. */
const PROVIDER_MARKER = "\\[REDACTED:(?:stripe|github_pat|vcik|vcrb|anthropic|openai|slack|google_api|npm|gitlab|huggingface|sendgrid|fly|aws_key|jwt)\\]";
/** One with a character behind it that is neither the end of a value nor of the text around it. */
const TOKEN_AND_MORE = new RegExp(`${PROVIDER_MARKER}(?=[^\\s"'\`\\\\,;)}\\]&<>|#])`, "g");
const TOKEN_HERE = new RegExp(PROVIDER_MARKER, "y");
const TOKEN_TAIL = /[^\s"'`\\,;)}\]&<>|#]+/y;
/** The name before a value, and what stands between them. */
const NAME_BEFORE = /([A-Za-z_][A-Za-z0-9_.-]{0,63})["'`]?[ \t]{0,8}[:=][ \t]{0,8}["'`]?$/;
/** ⛔ A URL up to its user's `:` (`https://ci+build-token:`), its slashes escaped at any depth: behind a token there stands the host. */
const URL_USER = /:\\{0,15}\/\\{0,15}\/[^\s"'`/?#]*$/;
/**
 * The rest of a password that begins like a provider's token (`password: ghp_…!tail`): the token is gone by now, and no rule reads what is left as a value.
 * The marker stays as it is, so the rest is replaced by nothing.
 */
function findTokenTails(source) {
    const spans = [];
    if (!source.includes("[REDACTED:"))
        return spans;
    for (const m of source.matchAll(TOKEN_AND_MORE)) {
        const before = source.slice(Math.max(0, m.index - 300), m.index);
        const name = NAME_BEFORE.exec(before.slice(-90))?.[1];
        if (name === undefined || armOf(name) !== "name" || URL_USER.test(before))
            continue;
        const start = m.index + m[0].length;
        TOKEN_TAIL.lastIndex = start;
        const tail = TOKEN_TAIL.exec(source)[0];
        if (/[A-Za-z0-9]/.test(tail))
            spans.push({ start, end: start + tail.length, rule: "tail", replacement: "" });
    }
    return spans;
}
/**
 * Where a password `source[start, end)` ends when it begins with a provider's token, which is gone by now: behind the rest of the password, or null when there is
 * no rest. What the older rules leave there stays (`password ghp_…>>~/.netrc`). Any other password ends at `end`.
 */
function endBehindToken(source, start, end) {
    TOKEN_HERE.lastIndex = start;
    const token = TOKEN_HERE.exec(source);
    if (token === null)
        return end;
    TOKEN_TAIL.lastIndex = start + token[0].length;
    const tail = TOKEN_TAIL.exec(source)?.[0] ?? "";
    return /[A-Za-z0-9]/.test(tail) ? Math.min(end, start + token[0].length + tail.length) : null;
}
/** Every match of the key-context rules holds a secret-ish word in its name, then at most 64 name characters, a quote, blanks and `:` or `=`. */
const KEY_CONTEXT_CUE = new RegExp(`${SECRETISH_WORD}[A-Za-z0-9_.$-]{0,64}(?:\\\\{0,15}["'\`])?[ \\t]{0,8}[:=]`);
/**
 * THE KEY-CONTEXT RULES (H-3 part 2): see the section's head. On a decoded string, all four forms; on JSON text and plain text, the quoted
 * key escaped inside a string. Marker `[REDACTED:env]`, as every value-only rule.
 */
export const KEY_CONTEXT_PATTERN = {
    kind: "env",
    regex: QUOTED_KEY,
    findMatches: (source, options) => options?.decoded === true
        ? joinKeyed(findQuotedKeyValues(source, 0), findCodeAssignments(source), findYamlValues(source), findHeaderValues(source), findTokenTails(source))
        : joinKeyed(findQuotedKeyValues(source, 1, options?.json === true)),
    cue: KEY_CONTEXT_CUE,
    jsonInsideString: true,
};
const READ_LINE_NUMBER = /[ \t]*\d+(?:\u2192|\t)/y;
/** What a patch or a diff holds: in one, a line begins with `+`, `-` or a blank that is no part of the file. */
const PATCH = /^(?:[ \t]*\d+(?:\u2192|\t))?(?:\*\*\* (?:Add|Update) File: |@@|diff --git )/m;
/** Where the line that starts at `at` begins, behind its line number and, in a patch, its mark. */
function lineStart(source, at, patch) {
    READ_LINE_NUMBER.lastIndex = at;
    const from = at + (READ_LINE_NUMBER.exec(source)?.[0].length ?? 0);
    return patch && /[+\- ]/.test(source[from] ?? "") ? from + 1 : from;
}
/** The line that starts at `start`, and where the next one does (-1: there is none). */
function lineAt(source, start, patch) {
    const nl = source.indexOf("\n", start);
    const end = nl === -1 ? source.length : nl;
    const from = Math.min(end, lineStart(source, start, patch));
    return { line: { from, to: source[end - 1] === "\r" ? Math.max(from, end - 1) : end }, next: nl === -1 ? -1 : nl + 1 };
}
function fileLines(source, patch) {
    const lines = [];
    for (let start = 0; start !== -1;) {
        const { line, next } = lineAt(source, start, patch);
        lines.push(line);
        start = next;
    }
    return lines;
}
/** Where a word on a command line ends and its output goes to a file: `>>`, or `>` before a path. */
const REDIRECT = />(?:>|(?=["']?(?:~|\$\{?\w+\}?|\.{0,2})\/))/;
/** A value written in place of a secret: nothing, a redaction, a placeholder (`YOUR_TOKEN`, `your-password`) or a reference (`$X`, `a${X}b`, `%(x)s`). */
const isPlaceholder = (value) => value.length === 0 ||
    isRedactionToken(value) ||
    NOT_A_SECRET_VALUE.test(value) ||
    isShellReference(value, "bare") ||
    value.includes("${") ||
    /^%\([^()]*\)s$|^your[-_]/i.test(value) ||
    (/^[A-Z][A-Z_]*$/.test(value) && /TOKEN|PASS|SECRET|KEY/.test(value));
// --- `.ini` -----------------------------------------------------------------
/** `[section]`, at the start of its line and alone on it. An indented one is code (`[name]` in a list). */
const INI_SECTION = /^\[([^[\]]{1,200})\][ \t]*(?:[#;]|$)/;
/** The sections of a `.pypirc` and a `.my.cnf` that hold a login. */
const LOGIN_SECTION = /^(?:pypi|testpypi|client)$/;
/** The line of a patch that names one of those files: the lines below it can stand under a section the patch doesn't show. */
const LOGIN_FILE = /^(?:\*\*\* (?:Add|Update) File: |\+\+ ).{0,400}\.(?:pypirc|my\.cnf)$/;
/** THE CUE: what ends a line that can be one of the two. A section is looked for from its `]`, which few texts hold at a line's end. */
const INI_START = /\](?=[ \t]*(?:[#;\r\n]|$))(?<=(?:^|\n)(?:[ \t]*\d+(?:\u2192|\t))?[+\- ]?\[[^[\]\n]{1,200}\])|\.(?:pypirc|my\.cnf)(?=[\r\n]|$)/g;
/** `name = value`, up to the value. A name with a dot is code (`self.password`). */
const INI_OPTION = /^[ \t]*([A-Za-z_][A-Za-z0-9_-]{0,63})[ \t]*=[ \t]*(?=[^\s=])/;
/** A line a section can hold: nothing, a comment, or a name alone or before `=` or `:`. Any other line ends it: under `[tool_result]` stands code. */
const INI_BODY = /^[ \t]*(?:[#;]|$|@@|[A-Za-z0-9_.-]{1,100}[ \t]*(?:[=:]|$))/;
/** `a.b2`, `a?.b2`, `a::b2`, `a->b2`, `a.b2()`, `a["b"]`: code. */
const DOTTED_NAME = /^[A-Za-z_$][A-Za-z0-9_$]*(?:(?:\?\.|\.|::|->)[A-Za-z_$][A-Za-z0-9_$]*)+$/;
const CALL_OR_ELEMENT = /^[A-Za-z_$][A-Za-z0-9_$.]*(?:\(.*\)|\[.*\]);?$/;
/**
 * In a section nobody knows, a value is a password only when it can't be a word of any language, code, a time or a name (`p1`, `token1`): a translation file
 * has a `login` and a `password` under `[es]` too.
 */
const isPlainIniValue = (value) => !/[\p{N}\p{P}\p{S}]/u.test(value) || /^[!#&*|>@]|[;,]$/.test(value) || /^\d{1,2}(?::\d{2}){1,2}$/.test(value) || /^[A-Za-z_]\w{0,4}$/.test(value) || !redactsNamedValue("name", trailingCloser(value), true);
/**
 * The passwords of `name = value` lines: a bare value without a blank, under a section that is a login's. That is one with a known name, or one that names a
 * user too. ⛔ Without a section nothing is taken: `password = Sha256Digest` is a line of code, and reads like any password.
 */
function findIniValues(source, patch) {
    const spans = [];
    const starts = new RegExp(INI_START.source, INI_START.flags);
    for (let m = starts.exec(source); m !== null; m = starts.exec(source)) {
        const { line: first, next } = lineAt(source, source.lastIndexOf("\n", m.index) + 1, patch());
        starts.lastIndex = next === -1 ? source.length : next;
        const text = source.slice(first.from, first.to);
        const head = INI_SECTION.exec(text);
        if (head === null && !LOGIN_FILE.test(text))
            continue;
        const known = head === null || LOGIN_SECTION.test(head[1]);
        let user = false;
        const held = [];
        for (let at = next; at !== -1;) {
            const { line, next: after } = lineAt(source, at, patch());
            const body = source.slice(line.from, line.to);
            if (!INI_BODY.test(body) || LOGIN_FILE.test(body))
                break; // another section starts with `[`, which no line of this one does
            starts.lastIndex = after === -1 ? source.length : after;
            at = after;
            const option = INI_OPTION.exec(body);
            if (option === null)
                continue;
            const from = option[0].length;
            const comment = body.slice(from).search(/[ \t][#;]/);
            const value = body.slice(from, comment === -1 ? undefined : from + comment).trimEnd();
            if (/\s|^["'`]/.test(value))
                continue;
            if (/^(?:user|username|login)$/i.test(option[1]))
                user = true;
            if (DOTTED_NAME.test(value) || CALL_OR_ELEMENT.test(value))
                continue;
            // a value of one character is a switch, a number is no token (`BYTES_PER_TOKEN = 4`), and the code rule reads what is quoted
            if (keyArmOf(option[1]) !== "name" || value.length < 2 || (/token$/i.test(option[1]) && /^[\d_.]+$/.test(value)))
                continue;
            if (isPlaceholder(value) || isUrlValue(value) || isPathShaped(value, "name") || /^(?:\[.*\]|\{.*\})$/.test(value))
                continue;
            if (!known && isPlainIniValue(value))
                continue;
            held.push({ start: line.from + from, end: line.from + from + value.length, rule: "ini" });
        }
        if (known || user)
            pushAll(spans, held);
    }
    return spans;
}
// --- kubeconfig ---------------------------------------------------------------
/** `name:` of a YAML line, up to its value. Group 1: what the name stands behind, whose length is its depth. */
const YAML_KEY = /^([ \t]*(?:-[ \t]+)*)([A-Za-z_][A-Za-z0-9_.-]{0,63})[ \t]*:(?=[ \t]|$)[ \t]*/;
/** `client-key-data` and its `:`, in YAML or in JSON at any depth of escaping, up to the value. */
const CLIENT_KEY_DATA = /client-key-data(?:\\{0,15}["'])?[ \t]{0,8}:[ \t]{0,8}(?:\\{0,15}["'])?/g;
/** THE CUES of the two: the list, and a key written as a block. */
const KUBECONFIG_USERS = /users[ \t]*:[ \t]*(?:[#\r\n]|$)/;
const KEY_DATA_BLOCK = /client-key-data[ \t]*:[ \t]*[|>]/;
/** A key in base64: 16 characters or more, in both cases (`DATA+OMITTED` is what `kubectl config view` prints). */
const isKeyData = (value) => value.length >= 16 && /[a-z]/.test(value) && /[A-Z]/.test(value);
/** Every `client-key-data` with its key right behind it. In JSON text too: there it is one string's, and the quoted-key rule gives up on a long key. */
function findKeyData(source) {
    const spans = [];
    for (const m of source.matchAll(CLIENT_KEY_DATA)) {
        const start = m.index + m[0].length;
        const end = start + runLength(source, start, isBase64RunCode);
        if (isKeyData(source.slice(start, end)))
            spans.push({ start, end, rule: "kubeconfig" });
    }
    return spans;
}
/**
 * A kubeconfig's other secrets. `client-key-data` written as a block, the lines below it. And any `token` right under the `user:` of an item with a name, in the
 * list `users:` opens, over comments and empty lines.
 */
function findKubeconfigSecrets(source, lines) {
    const spans = [];
    let users = -1; // the depth of the open `users:`, of the dashes of its items, and of the `name:` of the item it stands at
    let dashes = -1;
    let item = -1;
    let user = -1; // the depth of the open `user:`, and of the names right under it
    let child = -1;
    lines.forEach(({ from, to }, i) => {
        const line = source.slice(from, to);
        const key = YAML_KEY.exec(line);
        if (key?.[2] === "client-key-data" && /^[|>]/.test(line.slice(key[0].length))) {
            const rows = [];
            for (let j = i + 1; j < lines.length; j += 1) {
                const text = source.slice(lines[j].from, lines[j].to);
                const row = text.trim();
                if (row === "")
                    continue;
                const start = text.length - text.trimStart().length;
                if (start <= key[1].length || runLength(row, 0, isBase64RunCode) < row.length)
                    break;
                rows.push({ start: lines[j].from + start, end: lines[j].from + start + row.length, rule: "kubeconfig" });
            }
            if (isKeyData(rows.map((row) => source.slice(row.start, row.end)).join("")))
                pushAll(spans, rows);
        }
        if (/^[ \t]*(?:#|$)/.test(line))
            return;
        const depth = key === null ? line.length - line.trimStart().length : key[1].length;
        if (depth <= user)
            user = -1;
        if (depth <= users)
            users = -1;
        if (key === null)
            return;
        const rest = line.slice(key[0].length);
        const opens = /^(?:#|$)/.test(rest);
        if (users === -1) {
            if (key[2] === "users" && opens)
                [users, dashes, item, user] = [depth, -1, -1, -1];
            return;
        }
        if (user === -1) {
            const dash = key[1].indexOf("-");
            if (dash !== -1 && dashes === -1)
                dashes = dash;
            if (dash !== -1 && dash === dashes)
                item = key[2] === "name" ? depth : -1;
            else if (key[2] === "user" && opens && depth === item)
                [user, child] = [depth, -1];
            return;
        }
        if (child === -1)
            child = depth;
        if (key[2] !== "token" || depth !== child)
            return;
        // the value, without its quotes and the comment after it: what stands between the quotes can hold one too
        const quote = /^["']/.exec(rest)?.[0] ?? "";
        const comment = rest.search(quote === "" ? /[ \t]#/ : /["'][ \t]+#/);
        const whole = (comment === -1 ? rest : rest.slice(0, comment + quote.length)).trimEnd();
        const value = quote === "" ? whole : whole.slice(1, whole.lastIndexOf(quote));
        if (/\s/.test(value) || isPlaceholder(value) || (quote === "" && /^[#|>&*!{[]/.test(value)))
            return;
        const start = from + key[0].length + quote.length;
        spans.push({ start, end: start + value.length, rule: "kubeconfig" });
    });
    return spans;
}
// --- `.pgpass` ------------------------------------------------------------------
/** What can stand before a row: a patch's mark, a `#`, and what grep prints before a line (`/home/x/.pgpass:12:`, `12:`). */
const PGPASS_PREFIX = /[+-]?[ \t]*(?:#[ \t]*)?(?:[^\s:]{0,300}pgpass(?!word)[^\s:]{0,30}:(?:\d+:)?|\d{1,6}:(?=[A-Za-z*/]))?/iy;
/** The file's name. `PGPASSWORD` is a variable. */
const PGPASS_FILE = /pgpass(?!word)/i;
/** THE CUE: a row from its port on: `:5432:database:user:p`. */
const PGPASS_ROW = /:(?:\*|[1-9]\d{0,4}):(?=[A-Za-z_*\\])(?:\\.|[^\s"'`,:\\\u2192])+:(?=[A-Za-z_*\\])(?:\\.|[^\s"'`,:\\\u2192])+:(?=\S)/g;
const PGPASS_HOST = /^(?:\*|[A-Za-z0-9][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)*|\/[A-Za-z0-9_./-]*|(?:[0-9A-Fa-f.]|\\:)+)$/;
/** A database or a user: a name, or `*`. The number of a column or the minutes of a time is neither. */
const PGPASS_NAME = /^(?:\*|[A-Za-z_\\])/;
const HEX_GROUP = /^[0-9A-Fa-f]{1,4}$/;
/** What a log line or a compiler's message says in a database's place. */
const LOG_LEVEL = /^(?:trace|debug|info|note|notice|warn|warning|error|fatal|critical)$/i;
/** A file's name, which search output, a linter and a log print before a line's number. */
const FILE_NAME = /\.(?:[cm]?[jt]sx?|py|rb|go|rs|java|kt|swift|php|c|cc|cpp|cs|h|hpp|sh|sql|css|scss|html?|vue|svelte|xml|ya?ml|json|jsonl|toml|ini|cfg|conf|env|lock|tf|md|mdx|txt|log|out|csv|tsv)$/i;
/**
 * The password of the `.pgpass` row `[from, to)`, `host:port:database:user:password`, or null when it is none. `named`: the row's line or
 * its text names the file. Lint output, logs and cache keys have five fields too. So the host is no file's name, and the port is a Postgres one or `*`, unless
 * the line names the file, or the text does and the host reads like one.
 */
function pgpassPassword(source, from, to, named) {
    const fields = [];
    let start = from;
    for (let at = from; fields.length < 4; at += 1) {
        const c = source[at];
        if (at >= to || /[\s"'`,\u2192]/.test(c))
            return null;
        if (c === ":") {
            fields.push(source.slice(start, at));
            start = at + 1;
        }
        else if (c === "\\")
            at += 1; // a `:` or a `\` in a field stands behind one
    }
    const [host, port, database, user] = fields;
    if (!PGPASS_HOST.test(host) || !/^(?:\*|[1-9]\d{0,4})$/.test(port) || !PGPASS_NAME.test(database) || !PGPASS_NAME.test(user))
        return null;
    const value = source.slice(start, to).trimEnd();
    if (/^\s/.test(value) || isPlaceholder(value) || LOG_LEVEL.test(database) || FILE_NAME.test(host) || /^(?:\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2})/.test(value))
        return null;
    // a name of one word can be anything: a scope (`repo:*:read:user:alice`), a service in a log
    const isHost = host === "*" || host === "localhost" || /[.\\/]/.test(host);
    const isPort = /^(?:543\d|6432)$/.test(port) || (port === "*" && (isHost || !isIdentifierWord(value)));
    if (named !== null)
        return isPort || isHost || named === "line" ? { start, end: start + value.length, rule: "pgpass" } : null;
    // an IPv6 address: its first group holds a digit, and a host named `db` does not
    if (/\d/.test(host) && [host, database, user, value.split(":", 1)[0]].every((f) => HEX_GROUP.test(f)))
        return null;
    if (!isPort || value.length < 4 || /\s/.test(value) || /^[A-Z]{3,}$/.test(database) || /^[A-Z]{3,}$/.test(user))
        return null;
    return { start, end: start + value.length, rule: "pgpass" };
}
/** The passwords of `.pgpass` rows: a whole line, and on a line that names the file also a quoted or bare word (`echo "db:5432:…" >> ~/.pgpass`). */
function findPgpassPasswords(source, patch) {
    const spans = [];
    let named;
    const rows = new RegExp(PGPASS_ROW.source, PGPASS_ROW.flags);
    for (let m = rows.exec(source); m !== null; m = rows.exec(source)) {
        const { line: { from, to }, next } = lineAt(source, source.lastIndexOf("\n", m.index) + 1, patch());
        rows.lastIndex = next === -1 ? source.length : next;
        if (named === undefined)
            named = PGPASS_FILE.test(source) ? "text" : null; // ⛔ once: `??=` would search the whole text again for every row
        PGPASS_PREFIX.lastIndex = from;
        const prefix = PGPASS_PREFIX.exec(source)?.[0] ?? "";
        const row = pgpassPassword(source, Math.min(to, from + prefix.length), to, PGPASS_FILE.test(prefix) ? "line" : named);
        if (row !== null)
            spans.push(row);
        else if (named !== null && PGPASS_FILE.test(source.slice(from, to))) {
            for (const piece of source.slice(from, to).matchAll(/(["'])(.*?)\1|[^\s"']+/g)) {
                let at = from + piece.index + (piece[1] === undefined ? 0 : 1);
                const text = piece[2] ?? piece[0];
                const redirect = piece[2] === undefined ? text.search(REDIRECT) : -1;
                // `printf 'a:5432:…\nb:5432:…\n'` writes several rows
                for (const part of (redirect === -1 ? text : text.slice(0, redirect)).split("\\n")) {
                    const found = pgpassPassword(source, at, at + part.length, "line");
                    if (found !== null)
                        spans.push(found);
                    at += part.length + 2;
                }
            }
        }
    }
    return spans;
}
// --- `.netrc` -------------------------------------------------------------------
/** Where a `.netrc` entry can start: `machine`, or `default`. The `n` before one can be a line break in a command's quotes (`printf 'machine a\nlogin b\n'`). */
const NETRC_ENTRY = /(?:(?<![A-Za-z0-9_.$-])|(?<=\\n)|(?<=(?:^|\n)-))(?:machine|default)(?=\s|\\n)/g;
/** THE CUES of an entry with a password. */
const NETRC_PASSWORD = /password[\s\\]/;
const NETRC_OPENS = /(?:machine|default)(?:\s|\\n)/;
const NETRC_KEYWORD = /(?:machine|default|macdef|login|user|account|port|password)(?=\s|\\n|["'`]|$)/y;
/** What stands before an entry that starts its line: nothing, or a line number, a patch's mark, blanks and a `#`. */
const NETRC_LINE_START = /(?:^|\n)(?:[ \t]*\d+(?:\u2192|\t))?[+-]?[ \t]*(?:#[ \t]*)?$/;
/** How much comment one gap between two words is read over: every entry of a long text can stand before the same comments. */
const NETRC_COMMENT_LINES = 16;
const NETRC_COMMENT_LENGTH = 1_000;
/**
 * The passwords of `.netrc` entries, `machine <host> login <name> password <password>`, on one line or on several, in any order, over comments. An entry is one
 * when it names a login or its host has a dot or is `localhost`, and when its words end where an entry's do (`default login and password reset flow` is
 * prose). A password that is a plain word counts only behind such a host or in an entry with a line for each name (`machine learning login page password
 * policy`). Linear: the next entry is looked for past the last word read.
 */
function findNetrcPasswords(source, patch) {
    const spans = [];
    const entry = new RegExp(NETRC_ENTRY.source, NETRC_ENTRY.flags);
    let quotes = ""; // what closes the quotes the entry stands in: there a `\n` is a line break
    const breakAt = (i) => quotes !== "" && source[i] === "\\" && source[i + 1] === "n";
    const redirectAt = (i) => source[i] === ">" && source.slice(i, i + 80).search(REDIRECT) === 0;
    /** Past blanks and line breaks, and before a keyword past comments too. */
    const gap = (from, comments) => {
        let line = false;
        let left = comments ? NETRC_COMMENT_LINES : 0;
        for (let i = from;;) {
            const c = source[i];
            if (c === "\n") {
                line = true;
                i = lineStart(source, i + 1, patch);
            }
            else if (c === " " || c === "\t" || c === "\r")
                i += 1;
            else if (breakAt(i)) {
                line = true;
                i += 2;
            }
            else if (c === "#" && i > from && left > 0) {
                left -= 1;
                const comment = source.slice(i, i + NETRC_COMMENT_LENGTH);
                const length = comment.indexOf("\n");
                if (length === -1 && i + comment.length < source.length)
                    return { at: i, line };
                i += length === -1 ? comment.length : length;
            }
            else
                return { at: i, line };
        }
    };
    /** The word at `i`: in quotes, or to the next blank that no backslash stands before. */
    const word = (i) => {
        if (source[i] === '"' && !quotes.includes('"')) {
            let j = i + 1;
            while (j < source.length && source[j] !== '"' && source[j] !== "\n")
                j += source[j] === "\\" ? 2 : 1;
            if (source[j] === '"')
                return { start: i + 1, end: j, next: j + 1 };
        }
        let j = i;
        while (j < source.length && !/\s/.test(source[j]) && !quotes.includes(source[j]) && !breakAt(j) && !(quotes === "" && redirectAt(j)))
            j += source[j] === "\\" && !/[\r\n]/.test(source[j + 1] ?? "\n") ? 2 : 1;
        return { start: i, end: j, next: j };
    };
    const keywordAt = (i) => {
        NETRC_KEYWORD.lastIndex = i;
        return NETRC_KEYWORD.exec(source)?.[0];
    };
    let chained = -1; // where an entry follows one directly
    for (let m = entry.exec(source); m !== null; m = entry.exec(source)) {
        const before = source[m.index - 1] ?? "\n";
        quotes = /["'`]/.test(before) ? before : source.slice(m.index - 2, m.index) === "\\n" ? "\"'`" : "";
        const opens = quotes !== "" || m.index === chained || NETRC_LINE_START.test(source.slice(Math.max(0, m.index - 100), m.index));
        let at = m.index + m[0].length;
        const followed = chained;
        let isEntry = false;
        let isHost = false;
        let rows = true; // each name begins a line
        if (m[0] === "machine") {
            const host = word(gap(at, false).at);
            if (host.end === host.start)
                continue;
            at = host.next;
            isHost = /[^.]\.[^.]|^localhost$/.test(source.slice(host.start, host.end));
            isEntry = isHost;
        }
        else if (!opens)
            continue;
        const passwords = [];
        let ended = false;
        for (;;) {
            const next = gap(at, true);
            const key = next.at > at ? keywordAt(next.at) : undefined;
            if (key === undefined || /^(?:machine|default|macdef)$/.test(key)) {
                ended = key !== undefined || next.line || next.at >= source.length || quotes.includes(source[next.at]) || /[>|&;)]/.test(source[next.at]);
                if (key !== undefined)
                    chained = opens ? next.at : -1;
                break;
            }
            rows &&= next.line;
            const behind = gap(next.at + key.length, false);
            const value = word(behind.at);
            if (value.end === value.start || (behind.line && /^(?:machine|default)$/.test(keywordAt(behind.at) ?? ""))) {
                ended = true;
                break;
            }
            at = value.next;
            const text = source.slice(value.start, value.end);
            if (key === "login")
                isEntry = true;
            // in the middle of a line, or behind a `default` that no `machine` came before, a plain word after `password` reads as prose (`password reset?`)
            const plainWord = isIdentifierWord(trailingCloser(text).replace(/[?!]{1,3}$/, ""));
            if (key === "password" && !isPlaceholder(text) && (!plainWord || (opens && (isHost || (m[0] === "machine" && rows) || m.index === followed))))
                passwords.push({ start: value.start, end: value.end, rule: "netrc" });
        }
        if (isEntry && ended)
            pushAll(spans, passwords);
        entry.lastIndex = Math.max(entry.lastIndex, at);
    }
    return spans;
}
const CREDENTIAL_FILE_CUE = new RegExp([INI_START, PGPASS_ROW, NETRC_PASSWORD, /client-key-data/, KUBECONFIG_USERS].map((cue) => cue.source).join("|"));
/** The four readers, see the section's head. ⛔ Each runs only where its own cue stands: most texts hold none of these forms, and every string of a session comes by here. */
export const CREDENTIAL_FILE_PATTERN = {
    kind: "env",
    regex: NETRC_ENTRY,
    findMatches: (source, options) => {
        if (options?.decoded !== true)
            return source.includes("client-key-data") ? findKeyData(source) : [];
        if (!CREDENTIAL_FILE_CUE.test(source))
            return [];
        const keyData = source.includes("client-key-data");
        let known;
        const patch = () => (known ??= PATCH.test(source));
        const found = [findIniValues(source, patch), findPgpassPasswords(source, patch)];
        if (keyData)
            found.push(findKeyData(source));
        if ((keyData && KEY_DATA_BLOCK.test(source)) || (source.includes("token") && KUBECONFIG_USERS.test(source)))
            found.push(findKubeconfigSecrets(source, fileLines(source, patch())));
        if (NETRC_PASSWORD.test(source) && NETRC_OPENS.test(source))
            found.push(findNetrcPasswords(source, patch()));
        return mergeSpans(...found).flatMap((span) => {
            const end = endBehindToken(source, span.start, span.end);
            return end === null ? [] : [{ ...span, end }];
        });
    },
    cue: CREDENTIAL_FILE_CUE,
    jsonInsideString: true,
};
// ---------------------------------------------------------------------------
// A password given to a command on its command line (P11, 2026-12-04).
// ---------------------------------------------------------------------------
const REDIS_CLIS = new Set(["redis-cli", "valkey-cli", "keydb-cli"]);
const MYSQL_CLIS = new Set(["mysql", "mysqldump", "mysqladmin", "mariadb", "mariadb-dump"]);
/**
 * Where a scan starts: a command word of the rule (optionally `.exe`), or `--password` / `--passwd`, as a word of its own. Before it: no word
 * character, `.` or `-`, or an escaped line break or tab (`\n`, the start of a command's next line in JSON text). After it: none of those, so
 * `--password-stdin`, `--password-file`, `mysql_config` and `redis-cli.conf` never start one.
 */
const CLI_PASSWORD_ANCHOR = /(?:(?<![A-Za-z0-9_.-])|(?<=\\[nrt]))(?:(?:(?:redis|valkey|keydb)-cli|mysqldump|mysqladmin|mysql|mariadb-dump|mariadb|sshpass|curl|docker|podman)(?:\.[Ee][Xx][Ee])?|--passw(?:or)?d)(?![A-Za-z0-9_.-])/g;
const backslashRun = (s, i) => runLength(s, i, (c) => c === 92);
/** A character that ends a command: a line break, `;`, `|` (so `||`), `&` (so `&&`), `)` or a backtick. */
const isCommandEndCode = (c) => c === 10 || c === 13 || c === 59 || c === 124 || c === 38 || c === 41 || c === 96;
function cliQuoteAt(s, i, json) {
    const c = s.charCodeAt(i);
    if (c === 39)
        return { open: 1, kind: "'", r: -1 };
    if (c === 34)
        return json ? null : { open: 1, kind: '"', r: 0 };
    if (c !== 92)
        return null;
    const r = backslashRun(s, i);
    return s.charCodeAt(i + r) === 34 && (!json || r % 2 === 1) ? { open: r + 1, kind: '"', r } : null;
}
/**
 * A quoted segment opened by `q` at `i`: where its value starts and ends (without the quotes), and where the segment ends. It closes at the same
 * quote (the same run of backslashes and `"`; a shell `"` also after an even run). A quote never closed runs to the end of its line, or in JSON
 * text to the end of the string or an escaped line break at any depth: the value is redacted to there.
 */
function readCliQuoted(s, i, json, q) {
    const inner = i + q.open;
    let j = inner;
    while (j < s.length) {
        const c = s.charCodeAt(j);
        if (c === 10 || c === 13)
            break;
        if (c === 92) {
            const r = backslashRun(s, j);
            const n = s.charCodeAt(j + r);
            if (n === 34) {
                if (json && r % 2 === 0) {
                    j += r; // an unescaped quote: the JSON string ends there
                    break;
                }
                if (q.kind === '"' && (r === q.r || (q.r === 0 && r % 2 === 0)))
                    return { inner, innerEnd: q.r === 0 ? j + r : j, end: j + r + 1 };
                j += r + 1; // a quote at another depth, inside the value
                continue;
            }
            if (json && (n === 110 || n === 114))
                break; // an escaped line break, at any depth (JSON inside a string writes one as `\\n`)
            // shell single quotes take backslashes literally; anywhere else an odd run escapes the character after it
            j += q.kind === "'" && !json ? r : r + (r % 2);
            continue;
        }
        if (c === 34) {
            if (json)
                break;
            if (q.r === 0)
                return { inner, innerEnd: j, end: j + 1 };
        }
        else if (c === 39 && q.kind === "'")
            return { inner, innerEnd: j, end: j + 1 };
        j += 1;
    }
    const stop = Math.min(j, s.length);
    return { inner, innerEnd: stop, end: stop };
}
/**
 * The end of a bare run from `i`: it stops at a blank, a command's end, a redirect (`<` `>`) or a quote (at any depth), and at a line continuation
 * or, in JSON text, an escaped tab or line break at any depth. Escaped backslashes are part of it, and so is a shell-escaped blank (`pa\ ss`).
 */
function cliBareEnd(s, i, json) {
    let j = i;
    while (j < s.length) {
        const c = s.charCodeAt(j);
        if (c === 32 || c === 9 || c === 39 || c === 34 || c === 60 || c === 62 || isCommandEndCode(c))
            break;
        if (c === 92) {
            const r = backslashRun(s, j);
            const n = s.charCodeAt(j + r);
            if (n === 34)
                break;
            if (json) {
                if (n === 116 || n === 110 || n === 114)
                    break;
                if (r % 2 === 0 && (n === 32 || n === 9)) {
                    j += r + 1; // `\ ` in the shell is `\\ ` in JSON text: one word
                    continue;
                }
            }
            else if (r % 2 === 1 && (n === 10 || n === 13))
                break;
            j += r + (r % 2);
            continue;
        }
        j += 1;
    }
    return Math.min(j, s.length);
}
/** The end of the word at `i`: bare runs and quoted segments, up to a blank or a command's end. */
function cliWordEnd(s, i, json) {
    let j = i;
    while (j < s.length) {
        const q = cliQuoteAt(s, j, json);
        if (q !== null) {
            j = readCliQuoted(s, j, json, q).end;
            continue;
        }
        const k = cliBareEnd(s, j, json);
        if (k === j)
            break;
        j = k;
    }
    return j;
}
/**
 * Blanks between words: spaces and tabs, a line continuation (`\` then a line break, and the next line's Read line number when it is a Read
 * result's numbered copy, `     2→`), and in JSON text an escaped tab at any depth.
 */
function cliSkipBlanks(s, i, json) {
    for (;;) {
        const c = s.charCodeAt(i);
        if (c === 32 || c === 9) {
            i += 1;
            continue;
        }
        if (c === 92) {
            const r = backslashRun(s, i);
            const n = s.charCodeAt(i + r);
            if (json && n === 116) {
                i += r + 1;
                continue;
            }
            if (!json && r === 1 && (n === 10 || (n === 13 && s.charCodeAt(i + 2) === 10))) {
                i += n === 10 ? 2 : 3;
                const digits = i + runLength(s, i, (d) => d === 32 || d === 9);
                const arrow = digits + runLength(s, digits, (d) => d >= 48 && d <= 57);
                if (arrow > digits && s.charCodeAt(arrow) === 0x2192)
                    i = arrow + 1;
                continue;
            }
        }
        return i;
    }
}
/** Does the command end at `i` (between words): the text's end, a command-ending character, or in JSON text the string's end or an escaped line break at any depth. */
function cliCommandEndsAt(s, i, json) {
    if (i >= s.length)
        return true;
    const c = s.charCodeAt(i);
    if (isCommandEndCode(c))
        return true;
    if (!json)
        return false;
    if (c === 34)
        return true;
    if (c !== 92)
        return false;
    const n = s.charCodeAt(i + backslashRun(s, i));
    return n === 110 || n === 114;
}
/** A redirect, never a value: a word that starts with `<` or `>`, or with digits and then one (`2>/dev/null`). */
function isCliRedirectAt(s, i) {
    let j = i;
    while (j < s.length && s.charCodeAt(j) >= 48 && s.charCodeAt(j) <= 57)
        j += 1;
    const c = s.charCodeAt(j);
    return c === 60 || c === 62;
}
/** A shell reference, kept as a value: never single-quoted; otherwise WHOLE `$NAME`, `${NAME}` or `$(…)` (bare, a `$(` is cut at its first blank). */
const SHELL_NAME_REFERENCE = /^\$(?:[A-Za-z_][A-Za-z0-9_]*|\{[A-Za-z_][A-Za-z0-9_]*\})$/;
function isShellReference(value, kind) {
    if (kind === "'")
        return false;
    return SHELL_NAME_REFERENCE.test(value) || (value.startsWith("$(") && (kind === "bare" || value.endsWith(")")));
}
/** A quoted "value" that is only JSON punctuation is the next string's separator (`"tool --password ","b"`), not a value. */
const JSON_PUNCTUATION_ONLY = /^[\s,:[\]{}]+$/;
/** A port mapping (`3306:3306`, `127.0.0.1:3306:3306/tcp`): what `docker run -p…` takes, never a MySQL password (P11). */
const PORT_MAPPING = /^(?:\d{1,3}(?:\.\d{1,3}){3}:)?\d{1,5}:\d{1,5}(?:\/(?:tcp|udp))?$/;
/**
 * The value at `i`, pushed unless it is empty, a redirect, a shell reference, quoted JSON punctuation or already a redaction: the inside of its
 * quotes when it opens with one, else its bare run. True when pushed; a word refused here is read as a word.
 */
function pushCliValue(s, i, json, spans) {
    if (isCliRedirectAt(s, i))
        return false;
    const q = cliQuoteAt(s, i, json);
    let start = i;
    let end;
    if (q !== null) {
        const seg = readCliQuoted(s, i, json, q);
        start = seg.inner;
        end = seg.innerEnd;
    }
    else {
        end = cliBareEnd(s, i, json);
    }
    if (end <= start)
        return false;
    const value = s.slice(start, end);
    if (isRedactionToken(value) || isShellReference(value, q === null ? "bare" : q.kind))
        return false;
    if (q !== null && JSON_PUNCTUATION_ONLY.test(value))
        return false;
    spans.push({ start, end, rule: "cli_password" });
    return true;
}
/**
 * `user:password` at `i` (curl's `-u` / `--user`): like `pushCliValue`, but only the part after the first `:` is pushed, and nothing when
 * there is none (curl then asks for the password) or it is a shell reference. True when pushed.
 */
function pushCliUserinfo(s, i, json, spans) {
    if (!pushCliValue(s, i, json, spans))
        return false;
    const whole = spans.pop();
    const value = s.slice(whole.start, whole.end);
    const colon = whole.start + value.indexOf(":");
    if (colon < whole.start || colon >= whole.end - 1)
        return false;
    const rest = s.slice(colon + 1, whole.end);
    if (isRedactionToken(rest) || isShellReference(rest, "bare"))
        return false;
    spans.push({ start: colon + 1, end: whole.end, rule: "cli_password" });
    return true;
}
/** A command word's name: after its last `/` or `\`, without a `.exe`. */
function cliCommandName(word) {
    const base = word.slice(Math.max(word.lastIndexOf("/"), word.lastIndexOf("\\")) + 1);
    return base.length > 4 && base.slice(-4).toLowerCase() === ".exe" ? base.slice(0, -4) : base;
}
/**
 * One command's words, from a scan's start to the command's end (the end of the text or line, `;`, `|`, `||`, `&`, `&&`, `)`, a backtick, or in
 * JSON text the string's end): each password value is pushed. Returns where it stopped. A Redis or MySQL command word counts from where it appears
 * onward; `sshpass` counts only over its own options, which end at the program it runs or after its `-p` value.
 */
function scanCliCommand(s, from, json, spans) {
    let redis = false;
    let mysql = false;
    let curl = false;
    let docker = "off";
    let sshpass = "off";
    let pending = null;
    let i = from;
    for (;;) {
        i = cliSkipBlanks(s, i, json);
        if (cliCommandEndsAt(s, i, json))
            return i;
        const end = cliWordEnd(s, i, json);
        if (end === i)
            return i;
        const want = pending;
        pending = null;
        // the word after a flag is its value (a blank-separated `--password` value never starts with `-`); a word refused as one is read as a word
        if (want === "userinfo") {
            pushCliUserinfo(s, i, json, spans);
            i = end;
            continue;
        }
        if (want !== null && (want !== "no_dash" || s.charCodeAt(i) !== 45) && pushCliValue(s, i, json, spans)) {
            if (want === "sshpass")
                sshpass = "off";
            i = end;
            continue;
        }
        const word = s.slice(i, end);
        if (sshpass === "option_argument") {
            sshpass = "options"; // the argument of sshpass's -f, -d or -P
            i = end;
            continue;
        }
        if (sshpass === "options" && word.charCodeAt(0) !== 45)
            sshpass = "off"; // the program sshpass runs: its options end there
        const name = cliCommandName(word);
        if (REDIS_CLIS.has(name))
            redis = true;
        else if (MYSQL_CLIS.has(name))
            mysql = true;
        else if (name === "curl")
            curl = true;
        else if (name === "docker" || name === "podman")
            docker = "word";
        else if (docker === "word" && word === "login")
            docker = "login";
        // H-3 part 2: curl's `-u user:password` / `--user user:password` loses the password; `docker login -p` / `podman login -p` its value
        else if (curl && (word === "-u" || word === "--user"))
            pending = "userinfo";
        else if (curl && word.startsWith("--user="))
            pushCliUserinfo(s, i + 7, json, spans);
        else if (curl && word.length > 2 && word.startsWith("-u"))
            pushCliUserinfo(s, i + 2, json, spans);
        else if (docker === "login" && word === "-p")
            pending = "any";
        else if (name === "sshpass")
            sshpass = "options";
        else if (word === "--password" || word === "--passwd")
            pending = "no_dash";
        else if (word.startsWith("--password=") || word.startsWith("--passwd="))
            pushCliValue(s, i + word.indexOf("=") + 1, json, spans);
        else if (redis && (word === "-a" || word === "--pass"))
            pending = "any";
        else if (redis && (word.startsWith("-a=") || word.startsWith("--pass=")))
            pushCliValue(s, i + word.indexOf("=") + 1, json, spans);
        else if (sshpass === "options" && word === "-p")
            pending = "sshpass";
        else if (sshpass === "options" && word.length > 2 && word.startsWith("-p")) {
            pushCliValue(s, i + 2, json, spans);
            sshpass = "off";
        }
        else if (sshpass === "options" && (word === "-f" || word === "-d" || word === "-P"))
            sshpass = "option_argument";
        else if (mysql && word.length > 2 && word.startsWith("-p") && !PORT_MAPPING.test(word.slice(2)))
            pushCliValue(s, i + 2, json, spans);
        i = end;
    }
}
/**
 * THE CLI PASSWORD RULE (P11, 2026-12-04): a password given on a command line loses its VALUE; the flag and the rest of the command are kept.
 *  1. `redis-cli`, `valkey-cli` or `keydb-cli`, then later in the same command `-a` or `--pass`, then a blank or `=`, then the value;
 *  2. `--password` or `--passwd` after any command, then `=` and a value, or a blank and a value that does not start with `-` (never
 *     `--password-stdin`, `--password-file` or a longer flag);
 *  3. `mysql`, `mysqldump`, `mysqladmin`, `mariadb` or `mariadb-dump`, then `-p<value>` attached and non-empty (`-p` alone, or `-p` and a space,
 *     is the password prompt; a port mapping such as `-p3306:3306` is docker's);
 *  4. `sshpass`, then `-p` and the value, blank-separated or attached, before the program it runs.
 * A value is bare (up to a blank, a command's end, a redirect or a quote), or quoted with `"`, `'` or an escaped `\"` at any depth (only its inside
 * goes); a quote never closed takes the rest of its line or JSON string. Kept: a redirect, a whole `$NAME` / `${NAME}` / `$(…)` that is not single-
 * quoted, and a value already redacted. A line continuation is a blank. The same rule runs on JSON text (`options.json`: a raw `"` ends a string,
 * and an escaped line break at any depth ends a command), on decoded strings and on plain text.
 *
 * LINEAR: the anchor regex is literals with one-character lookarounds; each scan reads its command once and the next anchor is looked for past
 * where it stopped, so a word is never read twice, however many anchors a command holds. Backslash runs are measured a bounded number of times.
 */
export function findCliPasswords(source, options) {
    const json = options?.json === true;
    const spans = [];
    const anchor = new RegExp(CLI_PASSWORD_ANCHOR.source, CLI_PASSWORD_ANCHOR.flags);
    for (let m = anchor.exec(source); m !== null; m = anchor.exec(source)) {
        anchor.lastIndex = Math.max(scanCliCommand(source, m.index, json, spans), m.index + m[0].length);
    }
    return spans;
}
export const CLI_PASSWORD_PATTERN = {
    kind: "env",
    // The words a scan starts at; `findCliPasswords` is the rule.
    regex: CLI_PASSWORD_ANCHOR,
    findMatches: findCliPasswords,
    cue: /(?:redis|valkey|keydb)-cli|mysql|mariadb|sshpass|curl|docker|podman|--passw(?:or)?d/,
    jsonInsideString: true,
};
const JWT_MIN_SEGMENT = 10;
const JWT_PREFIX = "eyJ";
const isBase64url = (code) => (code >= 0x30 && code <= 0x39) || (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a) || code === 0x2d || code === 0x5f;
/** The index just past the run of base64url characters starting at `from`. */
function base64urlRunEnd(source, from) {
    let at = from;
    while (at < source.length && isBase64url(source.charCodeAt(at)))
        at += 1;
    return at;
}
/**
 * `JWT_PATTERN.regex` in one pass. `.` is not a base64url character, so a segment always runs to the end of its run and a match is
 * decided by three runs. Every match holds `.eyJ`, which is rare, so this starts there and reads the runs on each side of it.
 *
 *   - the first segment starts at the run's leftmost `eyJ`, the one with the most room after it. If that has too little room, so
 *     does every later one. The run stops at the last match's end, because a match never starts inside another.
 *   - the second segment is the run after the `.`, which must end in another `.`.
 *   - the third segment is the run after that, whole.
 *
 * Each run is read at most three times, as a first, second or third segment, however many markers there are.
 */
function findJwts(source) {
    const spans = [];
    let floor = 0;
    for (let dot = source.indexOf(`.${JWT_PREFIX}`); dot !== -1; dot = source.indexOf(`.${JWT_PREFIX}`, dot + 1)) {
        let runStart = dot;
        while (runStart > floor && isBase64url(source.charCodeAt(runStart - 1)))
            runStart -= 1;
        const start = source.indexOf(JWT_PREFIX, runStart);
        if (dot - (start + JWT_PREFIX.length) < JWT_MIN_SEGMENT)
            continue;
        const secondEnd = base64urlRunEnd(source, dot + 1);
        if (secondEnd - (dot + 1 + JWT_PREFIX.length) < JWT_MIN_SEGMENT || source[secondEnd] !== ".")
            continue;
        const thirdEnd = base64urlRunEnd(source, secondEnd + 1);
        if (thirdEnd - (secondEnd + 1) < JWT_MIN_SEGMENT)
            continue;
        spans.push({ start, end: thirdEnd });
        floor = thirdEnd;
    }
    return spans;
}
/**
 * JWT — three base64url segments separated by `.`. Per brief §4 the header
 * must start `eyJ` (`{"` base64url-encoded — every JWT does because of the
 * required `typ`/`alg` JSON header).
 *
 * False-positive risks: long dotted base64url strings that aren't JWTs.
 * We require all three segments AND the header to start `eyJ` AND the
 * payload to start `eyJ` (also a JSON object). That's enough to filter
 * ~all non-JWT lookalikes.
 *
 * Each segment is at least 10 base64url chars (per brief — short enough
 * to catch test/short JWTs, long enough to filter accidental `eyJxx.eyJyy.zz`).
 */
export const JWT_PATTERN = {
    kind: "jwt",
    // The specification. `findJwts` finds exactly what this matches, and a test compares the two. ⛔ NEVER RUN THIS ON A TRANSCRIPT: at
    // every `eyJ` it reads to the end of the run before it can fail, so a long run of them is quadratic (27.7 s on 200 KB).
    regex: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
    findMatches: findJwts,
    cue: /\.eyJ/,
};
/**
 * AWS access key ID. The `AKIA` prefix is the long-lived access-key form. Exactly 16 chars after AKIA. The `ASIA` (STS, short-term) form is
 * `AWS_STS_KEY_PATTERN`, below.
 */
export const AWS_ACCESS_KEY_PATTERN = {
    kind: "aws_key",
    regex: /AKIA[0-9A-Z]{16}/g,
};
/**
 * AWS STS access key ID, `ASIA` + 16 (H-3, 2026-12-09). M0 left it out because such keys expire, but an `aws sts` output carries it beside
 * its secret and session token, which work until then. Bounded on both sides, unlike AKIA: `ASIA` begins ordinary upper-case words
 * (`ASIAPACIFIC…`), so a longer upper-case run is not a key.
 */
export const AWS_STS_KEY_PATTERN = {
    kind: "aws_key",
    regex: /(?<![A-Za-z0-9])ASIA[0-9A-Z]{16}(?![A-Za-z0-9])/g,
};
/**
 * AWS secret access key. 40-char base64-ish (alphanumeric + `/` + `+`;
 * no `=` because real AWS secrets are exactly 40 chars and don't include
 * the base64 padding).
 *
 * This pattern has a high false-positive rate without a context cue —
 * any 40-char [A-Za-z0-9/+] string would match (hashes, IDs, etc.).
 * Per brief §4 we require a nearby cue token (`aws_secret_access_key`
 * or `AWS_SECRET_ACCESS_KEY`) within ±200 chars of the match.
 *
 * Boundary classes deliberately EXCLUDE `=` — the most common real-world
 * placement of an AWS secret is right after a `=` (e.g. `.env` line
 * `AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/…`). A `=` in the lookbehind
 * class would reject that match by treating the `=` as base64-body
 * adjacency — that was the original /cso self-audit finding C1.
 *
 * Negative lookbehind/lookahead on the secret-body charset still
 * prevents matching the *middle* of a longer base64 string — only whole
 * 40-char tokens bounded by non-body chars (whitespace, quote, `=`,
 * `;`, `,`, …) are matched.
 */
export const AWS_SECRET_KEY_PATTERN = {
    kind: "aws_secret",
    regex: /(?<![A-Za-z0-9/+])[A-Za-z0-9/+]{40}(?![A-Za-z0-9/+])/g,
    filter: (source, match) => {
        // Look ±200 chars for the cue token. Case-insensitive — covers both
        // the env-var form (`AWS_SECRET_ACCESS_KEY`) and prose mentions, and the
        // `SecretAccessKey` field of an `aws sts` / `aws configure export-credentials` JSON output.
        const start = Math.max(0, match.index - 200);
        const end = Math.min(source.length, match.index + match[0].length + 200);
        const window = source.slice(start, end);
        return /aws_secret_access_key|secretaccesskey/i.test(window);
    },
    // In JSON text `\n` followed by 39 body characters is not a 40-character token: its first character is the escape's letter.
    jsonInsideString: true,
};
/** Is the character at `i` escaped: behind an odd run of backslashes? */
function escapedAt(source, i) {
    let n = 0;
    for (let k = i - 1; k >= 0 && source.charCodeAt(k) === 92; k -= 1)
        n += 1;
    return n % 2 === 1;
}
/**
 * Does `span` of JSON text lie inside one JSON string: it holds no unescaped `"` (structure), and does not start on an escape's letter (the
 * `n` of `\n`), so replacing it keeps the text JSON. Reads the span and the backslashes just before each quote in it: linear.
 */
export function insideOneJsonString(source, span) {
    if (span.start > 0 && escapedAt(source, span.start))
        return false;
    for (let i = span.start; i < span.end; i += 1)
        if (source.charCodeAt(i) === 34 && !escapedAt(source, i))
            return false;
    return true;
}
/**
 * Answers `search(from)` for a `from` that only rises, keeping the last answer. A marker that is far away or absent then costs one
 * scan of the text instead of one per question, which is what keeps the finders below linear. ⛔ `from` must never fall.
 */
function forwardSearch(search) {
    let found = -2;
    return (from) => {
        if (found === -1 || found >= from)
            return found;
        found = search(from);
        return found;
    };
}
/**
 * Where the JSON string holding `from` ends: the next `"` behind an even run of backslashes, followed by something JSON allows after
 * a string. In valid JSON the first such quote is the closing one, at any nesting: every quote inside the string is escaped. Text
 * that is not JSON (a session title, a shell command) can hold a bare quote anywhere, and the second test lets a span pass most of
 * those. -1 when no quote qualifies.
 */
function endOfJsonString(source, from) {
    for (let quote = source.indexOf('"', from); quote !== -1; quote = source.indexOf('"', quote + 1)) {
        let run = quote;
        while (run > 0 && source[run - 1] === "\\")
            run -= 1;
        if ((quote - run) % 2 !== 0)
            continue;
        let next = quote + 1;
        while (next < source.length && " \t\r\n".includes(source[next]))
            next += 1;
        if (next === source.length || ",:]}".includes(source[next]))
            return quote;
    }
    return -1;
}
/** Whitespace, or an escaped newline or tab at any depth up to three JSON encodings (`\n`, `\\n`, `\\\\n`). */
const ESCAPED_GAP = String.raw `(?:\s|\\{1,8}[nrt])`;
const PRIVATE_KEY_BEGIN = /-----BEGIN [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----/g;
const PRIVATE_KEY_END = /-----END [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----/g;
const KEY_MATERIAL = new RegExp(`${ESCAPED_GAP}{0,32}(?:(?:Proc-Type|DEK-Info|Version|Comment|Hash|Charset|MessageID):|[A-Za-z0-9+/=]{32})`, "y");
/**
 * For each BEGIN marker:
 *
 *   - an END before the JSON string ends: redact BEGIN through END, whatever lies between. The text can be JSON-escaped to any depth
 *     (`\n`, `\"`), or hold code around the marker, so nothing between them is read. A span never leaves its string, so the record
 *     stays valid JSON.
 *   - no END, and key material right after the marker: a truncated key. Redact to the end of the JSON string, because what follows
 *     a cut-off body can be more of the body in a form no pattern could recognise, and text lost from a transcript is cheaper than
 *     half a key kept.
 *   - no END and no key material: a marker mentioned in code or prose. Keep it.
 */
function findPrivateKeys(source) {
    const begin = new RegExp(PRIVATE_KEY_BEGIN.source, PRIVATE_KEY_BEGIN.flags);
    const end = new RegExp(PRIVATE_KEY_END.source, PRIVATE_KEY_END.flags);
    const material = new RegExp(KEY_MATERIAL.source, KEY_MATERIAL.flags);
    const nextEnd = forwardSearch((from) => {
        end.lastIndex = from;
        return end.exec(source)?.index ?? -1;
    });
    const nextStringEnd = forwardSearch((from) => endOfJsonString(source, from));
    const spans = [];
    for (let m = begin.exec(source); m !== null; m = begin.exec(source)) {
        const after = m.index + m[0].length;
        const stringEnd = nextStringEnd(after);
        const stop = stringEnd === -1 ? source.length : stringEnd;
        const endAt = nextEnd(after);
        if (endAt !== -1 && endAt < stop) {
            // The label holds no dash, so the first `-----` past the opening five is the marker's own closing run.
            begin.lastIndex = source.indexOf("-----", endAt + 5) + 5;
            spans.push({ start: m.index, end: begin.lastIndex });
            continue;
        }
        material.lastIndex = after;
        if (material.test(source)) {
            begin.lastIndex = stop;
            spans.push({ start: m.index, end: stop });
        }
    }
    return spans;
}
/**
 * PEM and PGP private keys, in whatever form reaches `scrub`: raw newlines, a JSON string (`\n`), or a JSON document inside a JSON
 * string (`\\n`, `\"`). Covers PKCS#8, RSA, EC, DSA, OPENSSH, ENCRYPTED and PGP PRIVATE KEY BLOCK. A public key, a certificate and
 * a bare marker in code do not match. Neither does PuTTY's `.ppk` or the SSH2 `---- BEGIN` form, which carry different markers.
 */
export const PRIVATE_KEY_PATTERN = {
    kind: "private_key",
    regex: PRIVATE_KEY_BEGIN,
    findMatches: findPrivateKeys,
    cue: /-----BEGIN [A-Z0-9 ]{0,40}PRIVATE KEY/,
};
const GCP_KEY_FIELD = new RegExp(String.raw `(?<=")private_key\\{0,8}"${ESCAPED_GAP}{0,16}:${ESCAPED_GAP}{0,16}\\{0,8}"-----BEGIN PRIVATE KEY-----`, "g");
const GCP_TYPE_FIELD = new RegExp(String.raw `(?<=")type\\{0,8}"${ESCAPED_GAP}{0,16}:${ESCAPED_GAP}{0,16}\\{0,8}"service_account\\{0,8}"`, "g");
const GCP_KEY_END = "-----END PRIVATE KEY-----";
/** How far past the key's value the object may close. The fields after it in a real key file take well under 1 KiB. */
const GCP_TAIL_CHARS = 4_096;
/**
 * For each `private_key` field holding a PEM: the object runs from the nearest `{` before the field to the first `}` after the PEM's
 * closing quote, and must hold a `service_account` type field. Key files are flat, so that is the whole object.
 *
 * Anything else is left for PRIVATE_KEY_PATTERN, which runs next and takes the PEM alone, so a miss here never leaves a key behind.
 * That covers a `{` or `}` the walk gets wrong, an object cut off before it closes, and a type field further away than this looks.
 *
 * Inside a JSON string the span has to stay inside it, or the record stops being JSON and `scrubRecords` has to store it as
 * `_scrubbed_raw`. An object written as real JSON fields would stop being JSON if the bare token replaced its braces, so in JSON mode
 * (`options.json`, `scrubJsonText`) such a span is replaced by the token as a JSON STRING, `"[REDACTED:gcp_key]"`, and the record parses
 * back. Outside JSON mode (a prompt, a title, a command) the bare token is kept, as before.
 */
function findGcpKeys(source, options) {
    // A match needs both fields and each field's regex holds its word literally, so a text missing either word has no match. Nearly
    // every text is missing both, and this spares it the two regex scans below, which test every position because of their lookbehind.
    if (!source.includes("service_account") || !source.includes("private_key"))
        return [];
    const types = [...source.matchAll(GCP_TYPE_FIELD)].map((m) => m.index);
    const field = new RegExp(GCP_KEY_FIELD.source, GCP_KEY_FIELD.flags);
    const nextEnd = forwardSearch((from) => source.indexOf(GCP_KEY_END, from));
    const nextClose = forwardSearch((from) => source.indexOf("}", from));
    const nextStringEnd = forwardSearch((from) => endOfJsonString(source, from));
    const spans = [];
    let open = -1;
    let upcomingOpen = source.indexOf("{");
    let typeAt = 0;
    for (let m = field.exec(source); m !== null; m = field.exec(source)) {
        while (upcomingOpen !== -1 && upcomingOpen < m.index) {
            open = upcomingOpen;
            upcomingOpen = source.indexOf("{", open + 1);
        }
        if (open < (spans.at(-1)?.end ?? 0))
            continue; // no `{` before it, or only one a span already took
        // A PEM holds no quote, so the value ends at the next one, escaped or not, and the END must come first.
        const valueStart = m.index + m[0].length;
        const quote = source.indexOf('"', valueStart);
        const endAt = nextEnd(valueStart);
        if (endAt === -1 || endAt > quote)
            continue;
        const close = nextClose(quote);
        if (close === -1 || close - quote > GCP_TAIL_CHARS)
            continue;
        while (typeAt < types.length && types[typeAt] < open)
            typeAt += 1;
        if (typeAt === types.length || types[typeAt] > close)
            continue;
        if (m[0].includes("\\")) {
            const stringEnd = nextStringEnd(open);
            if (stringEnd !== -1 && stringEnd < close)
                continue;
        }
        // JSON mode, and the object sits at a VALUE position of the text being scrubbed (its field is unescaped, and what precedes its `{` is the
        // text's start, `:`, `[` or `,`): the token goes in as a JSON string, so the text still parses. Inside a string literal (an escaped key
        // file) the bare token stays inside the string, which keeps it valid; outside JSON mode the bare token is what it always was.
        const atValue = options?.json === true && !m[0].includes("\\") && /^$|[:,[]$/.test(source.slice(0, open).trimEnd().slice(-1));
        spans.push({ start: open, end: close + 1, ...(atValue ? { replacement: '"[REDACTED:gcp_key]"' } : {}) });
    }
    return spans;
}
/**
 * GCP service-account key: a JSON object with a `"type": "service_account"` field and a `"private_key"` field holding a PEM, in either
 * order, pretty-printed or minified, and JSON-escaped when the object was pasted into a message (which is how it reaches `scrub`: as
 * part of a record that has been through `JSON.stringify`).
 *
 * ⛔ THIS WAS A REGEX, quadratic on any text with many `{` (90 % of `applyDelta`'s CPU on a real transcript, measured 2026-11-05), and
 * it could not match the escaped form at all, so a pasted key file was stored whole.
 */
export const GCP_KEY_PATTERN = {
    kind: "gcp_key",
    regex: GCP_KEY_FIELD,
    findMatches: findGcpKeys,
    cue: /-----BEGIN PRIVATE KEY-----/,
};
/**
 * Azure storage account key — 88-char base64 ending in `==`.
 *
 * This pattern is also high-FP without cue gating; we require either the
 * literal `AccountKey=` cue (which itself is the connection-string form,
 * see AZURE_CONN_PATTERN below) OR proximity to `azure` / `storage` cues
 * within ±200 chars.
 *
 * Same boundary fix as AWS_SECRET_KEY_PATTERN (/cso C1): the lookbehind
 * excludes `=` so that `AccountKey=BASE64==` matches even when the
 * connection-string form misses (AZURE_CONN_PATTERN covers the typical
 * connection-string case but a standalone `azure_key=BASE64==` line
 * needs this fix to scrub).
 */
export const AZURE_KEY_PATTERN = {
    kind: "azure_key",
    regex: /(?<![A-Za-z0-9+/])[A-Za-z0-9+/]{86}==(?![A-Za-z0-9+/=])/g,
    filter: (source, match) => {
        const start = Math.max(0, match.index - 200);
        const end = Math.min(source.length, match.index + match[0].length + 200);
        const window = source.slice(start, end);
        return /azure|storage|account[\s_-]?key/i.test(window);
    },
};
/**
 * Azure storage connection string. Contains `AccountKey=` segment.
 * Match the whole connection string up to the next semicolon or EOL.
 *
 * Connection strings look like:
 *   DefaultEndpointsProtocol=https;AccountName=…;AccountKey=…;EndpointSuffix=…
 *
 * We match the `AccountKey=<value>` segment specifically so the redaction
 * focuses on the secret payload (leaving the public account name alone
 * would be ideal but redacting the whole connection string is safer and
 * matches the brief's pattern set spelling).
 */
export const AZURE_CONN_PATTERN = {
    kind: "azure_conn",
    regex: /AccountKey=[A-Za-z0-9+/=]{20,}/g,
    findMatches: (source) => findPrefixedRuns(source, /AccountKey=/g, (c) => isAlnumCode(c) || c === 43 || c === 47 || c === 61, 20),
    cue: /AccountKey=[A-Za-z0-9+/=]{20}/,
};
/**
 * Stripe keys. Per brief §4: `(sk|rk|pk)_(live|test)_[A-Za-z0-9]{24,}`.
 *
 * Includes:
 *   sk_live_…  / sk_test_…  — server-side secret keys
 *   rk_live_…  / rk_test_…  — restricted keys
 *   pk_live_…  / pk_test_…  — publishable keys (lower sensitivity but still PII-adjacent)
 */
export const STRIPE_PATTERN = {
    kind: "stripe",
    regex: /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{24,}\b/g,
    // the run is maximal, so the trailing \b holds exactly when no word character follows it
    findMatches: (source) => findPrefixedRuns(source, /\b(?:sk|rk|pk)_(?:live|test)_/g, isAlnumCode, 24, (at) => at >= source.length || !isWordCode(source.charCodeAt(at))),
    cue: /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{24}/,
};
/**
 * GitHub personal access token. Per brief §4: `gh[pousr]_[A-Za-z0-9_]{36,}`.
 *
 * Covers:
 *   ghp_…  — personal access token (classic)
 *   gho_…  — OAuth access token
 *   ghu_…  — user-to-server token
 *   ghs_…  — server-to-server token
 *   ghr_…  — refresh token
 */
export const GITHUB_PAT_PATTERN = {
    kind: "github_pat",
    regex: /\bgh[pousr]_[A-Za-z0-9_]{36,}\b/g,
    // a maximal run of word characters always ends on a \b
    findMatches: (source) => findPrefixedRuns(source, /\bgh[pousr]_/g, isWordCode, 36),
    cue: /\bgh[pousr]_[A-Za-z0-9_]{36}/,
};
/**
 * VibeCommit's own ingest credential (`src/oauth/ingest_credential.ts`, `mintIngestCredentialToken`): `vcik_` + 32 CSPRNG bytes as unpadded
 * base64url, exactly 43 characters. The real format only: prose that names the prefix (`vcik_`, `vcik_REDACTED`, a shorter test token) does
 * not match. The prefix exists to make a leaked credential greppable; this is the scrubber's half of that.
 */
export const VCIK_PATTERN = {
    kind: "vcik",
    regex: /(?<![A-Za-z0-9_-])vcik_[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/g,
};
/**
 * A review bot connection's token (`src/review/token.ts`, `mintReviewToken`): `vcrb_` + 32 CSPRNG bytes as unpadded base64url, exactly 43
 * characters. GitHub Copilot and CodeRabbit send it as a bearer, so a pull request's tool log or a transcript can hold one. The real format
 * only: prose that names the prefix does not match. No boundary on either side: Markdown wraps a token in `_`, and `_` is also a base64url
 * character, so a boundary on it would let `_vcrb_<43 characters>_` through. The whole run after the prefix goes, so two tokens glued together can't
 * leave one of them behind. Matching more redacts more, never less.
 */
export const VCRB_PATTERN = {
    kind: "vcrb",
    regex: /vcrb_[A-Za-z0-9_-]{43,}/g,
};
// ---------------------------------------------------------------------------
// Provider API tokens, by their documented prefix (H-3, 2026-12-09). The audit found every one of these stored as it arrived. Each is a
// prefix found by regex and a run measured by a loop (Long runs, above), so a megabyte run neither backtracks nor throws. A token is
// redacted whole, prefix included, except a Slack webhook URL, whose host is kept. The minimum run lengths sit below the real formats
// (gitleaks' rules, read 2026-12-09) so a token cut short in an output is still taken; prose that only names a prefix is kept.
// ---------------------------------------------------------------------------
const isTokenRunCode = (c) => isAlnumCode(c) || c === 45 || c === 95; // A-Z a-z 0-9 - _
const isBase64RunCode = (c) => isAlnumCode(c) || c === 43 || c === 47 || c === 61; // A-Z a-z 0-9 + / =
const noWordAfter = (source) => (at) => at >= source.length || !isWordCode(source.charCodeAt(at));
const noTokenAfter = (source) => (at) => at >= source.length || !isTokenRunCode(source.charCodeAt(at));
/** Several finders' spans by where they start, then by their finder's place. */
function inOrder(lists) {
    const all = lists.flatMap((l, i) => l.map((s) => ({ s, i })));
    return all.sort((a, b) => a.s.start - b.s.start || a.i - b.i).map(({ s }) => s);
}
/**
 * Several finders' spans as one ordered list without overlaps. Where two overlap, the one that starts first (then the earlier list's) stays, and
 * reaches as far as the further of the two: ⛔ all that any finder found is redacted, so no end of a value is left standing behind another's.
 */
function mergeSpans(...lists) {
    const out = [];
    for (const s of inOrder(lists)) {
        const last = out[out.length - 1];
        if (last === undefined || s.start >= last.end)
            out.push(s);
        else if (s.end > last.end)
            out[out.length - 1] = { ...last, end: s.end };
    }
    return out;
}
/** Anthropic API, OAuth and admin keys: `sk-ant-api03-…`, `sk-ant-oat01-…`, `sk-ant-admin01-…` (TODOS [292]). */
export const ANTHROPIC_PATTERN = {
    kind: "anthropic",
    regex: /sk-ant-(?:api|oat|admin)\d{2}-[A-Za-z0-9_-]{20,}/g,
    findMatches: (source) => findPrefixedRuns(source, /sk-ant-(?:api|oat|admin)\d{2}-/g, isTokenRunCode, 20),
    cue: /sk-ant-(?:api|oat|admin)\d{2}-[A-Za-z0-9_-]{20}/,
};
/**
 * OpenAI keys: project, service-account, admin and user keys (`sk-proj-…`, `sk-svcacct-…`, `sk-admin-…`, `sk-None-…`), and the legacy
 * `sk-` + 48 alphanumerics (taken from 32). The legacy form must end its run, so `sk-` and a short word (`sk-learn`) is never one.
 */
export const OPENAI_PATTERN = {
    kind: "openai",
    regex: /(?<![A-Za-z0-9_-])sk-(?:(?:proj|svcacct|admin|None)-[A-Za-z0-9_-]{20,}|[A-Za-z0-9]{32,}(?![A-Za-z0-9_-]))/g,
    findMatches: (source) => mergeSpans(findPrefixedRuns(source, /(?<![A-Za-z0-9_-])sk-(?:proj|svcacct|admin|None)-/g, isTokenRunCode, 20), findPrefixedRuns(source, /(?<![A-Za-z0-9_-])sk-/g, isAlnumCode, 32, noTokenAfter(source))),
    cue: /sk-(?:proj|svcacct|admin|None)-[A-Za-z0-9_-]{20}|sk-[A-Za-z0-9]{32}/,
};
/** A GitHub fine-grained personal access token, `github_pat_` + 82. Same kind as the classic `gh[pousr]_` tokens. */
export const GITHUB_FINE_GRAINED_PATTERN = {
    kind: "github_pat",
    regex: /\bgithub_pat_[A-Za-z0-9_]{22,}/g,
    // a maximal run of word characters always ends on a \b
    findMatches: (source) => findPrefixedRuns(source, /\bgithub_pat_/g, isWordCode, 22),
    cue: /\bgithub_pat_[A-Za-z0-9_]{22}/,
};
/** A Stripe webhook signing secret, `whsec_` + base64. Same kind as the API keys. */
export const STRIPE_WEBHOOK_PATTERN = {
    kind: "stripe",
    regex: /(?<![A-Za-z0-9_])whsec_[A-Za-z0-9+/=]{24,}/g,
    findMatches: (source) => findPrefixedRuns(source, /(?<![A-Za-z0-9_])whsec_/g, isBase64RunCode, 24),
    cue: /whsec_[A-Za-z0-9+/=]{24}/,
};
/**
 * Slack: bot, user, legacy, refresh, rotating and app tokens (`xoxb-`, `xoxp-`, `xoxa-`, `xoxr-`, `xoxs-`, `xoxe-`, `xoxe.xoxp-`,
 * `xapp-`), and the secret path of an incoming webhook or workflow URL (`hooks.slack.com/services/…`; the host is kept). `xoxo-` is left out:
 * it is also a word.
 */
export const SLACK_PATTERN = {
    kind: "slack",
    regex: /(?<![A-Za-z0-9_-])(?:xox[abeprs](?:\.xox[bp])?|xapp)-[A-Za-z0-9-]{10,}|(?<=hooks\.slack\.com\/(?:services|workflows|triggers)\/)[A-Za-z0-9+/_-]{20,}/g,
    findMatches: (source) => mergeSpans(findPrefixedRuns(source, /(?<![A-Za-z0-9_-])(?:xox[abeprs](?:\.xox[bp])?|xapp)-/g, (c) => isAlnumCode(c) || c === 45, 10), findPrefixedRuns(source, /hooks\.slack\.com\/(?:services|workflows|triggers)\//g, (c) => isTokenRunCode(c) || c === 43 || c === 47, 20, undefined, "run")),
    cue: /(?:xox[abeprs](?:\.xox[bp])?|xapp)-[A-Za-z0-9-]{10}|hooks\.slack\.com\/(?:services|workflows|triggers)\/[A-Za-z0-9+/_-]{20}/,
};
/** Google: an API key (`AIza` + 35, Gemini's included), an OAuth access token (`ya29.…`) and an OAuth client secret (`GOCSPX-…`). */
export const GOOGLE_API_PATTERN = {
    kind: "google_api",
    regex: /(?<![A-Za-z0-9_-])(?:AIza[A-Za-z0-9_-]{35,}|ya29\.[A-Za-z0-9_.-]{20,}|GOCSPX-[A-Za-z0-9_-]{20,})/g,
    findMatches: (source) => mergeSpans(findPrefixedRuns(source, /(?<![A-Za-z0-9_-])AIza/g, isTokenRunCode, 35), findPrefixedRuns(source, /(?<![A-Za-z0-9_-])ya29\./g, (c) => isTokenRunCode(c) || c === 46, 20), findPrefixedRuns(source, /(?<![A-Za-z0-9_-])GOCSPX-/g, isTokenRunCode, 20)),
    cue: /AIza[A-Za-z0-9_-]{35}|ya29\.[A-Za-z0-9_.-]{20}|GOCSPX-[A-Za-z0-9_-]{20}/,
};
/** An npm access token, `npm_` + 36 alphanumerics, ending its word. */
export const NPM_PATTERN = {
    kind: "npm",
    regex: /(?<![A-Za-z0-9_])npm_[A-Za-z0-9]{36,}(?![A-Za-z0-9_])/g,
    findMatches: (source) => findPrefixedRuns(source, /(?<![A-Za-z0-9_])npm_/g, isAlnumCode, 36, noWordAfter(source)),
    cue: /npm_[A-Za-z0-9]{36}/,
};
/** GitLab tokens: personal, deploy, feed, runner, SCIM, feature-flag, CI job, agent, OAuth app, trigger and mail (`glpat-…` and kin, routable forms included). */
const GITLAB_PREFIX = /(?<![A-Za-z0-9_-])gl(?:pat|dt|ft|rt|soat|ffct|cbt|agent|oas|ptt|imt)-/g;
export const GITLAB_PATTERN = {
    kind: "gitlab",
    regex: /(?<![A-Za-z0-9_-])gl(?:pat|dt|ft|rt|soat|ffct|cbt|agent|oas|ptt|imt)-[A-Za-z0-9_.-]{20,}/g,
    findMatches: (source) => findPrefixedRuns(source, GITLAB_PREFIX, (c) => isTokenRunCode(c) || c === 46, 20),
    cue: /gl(?:pat|dt|ft|rt|soat|ffct|cbt|agent|oas|ptt|imt)-[A-Za-z0-9_.-]{20}/,
};
/** Hugging Face user and organization tokens: `hf_` or `api_org_` + 34 letters (taken from 30 alphanumerics), ending their word. */
export const HUGGINGFACE_PATTERN = {
    kind: "huggingface",
    regex: /(?<![A-Za-z0-9_])(?:hf|api_org)_[A-Za-z0-9]{30,}(?![A-Za-z0-9_])/g,
    findMatches: (source) => findPrefixedRuns(source, /(?<![A-Za-z0-9_])(?:hf|api_org)_/g, isAlnumCode, 30, noWordAfter(source)),
    cue: /(?:hf|api_org)_[A-Za-z0-9]{30}/,
};
/** A SendGrid API key, `SG.` + 22 + `.` + 43: a run of 50 or more that holds the inner `.`. */
export const SENDGRID_PATTERN = {
    kind: "sendgrid",
    regex: /(?<![A-Za-z0-9_.-])SG\.[A-Za-z0-9_-]+\.[A-Za-z0-9_.-]+/g, // and 50 or more characters after `SG.` (the finder)
    findMatches: (source) => findPrefixedRuns(source, /(?<![A-Za-z0-9_.-])SG\./g, (c) => isTokenRunCode(c) || c === 46, 50).filter((s) => {
        const dot = source.indexOf(".", s.start + 3);
        return dot !== -1 && dot < s.end;
    }),
    cue: /SG\.[A-Za-z0-9_.-]{50}/,
};
/**
 * Fly.io tokens. `FlyV1 ` followed by its comma-separated macaroons (`fm2_…,fm2_…`), taken whole with the scheme word, so every part goes
 * whatever its prefix; and a bare macaroon or org token pasted without it (`fm1a_`, `fm1r_`, `fm2_`, `fo1_`). A trailing comma is kept.
 */
export const FLY_PATTERN = {
    kind: "fly",
    regex: /\bFlyV1[ \t]+[A-Za-z0-9+/=_,]*[A-Za-z0-9+/=_]|(?<![A-Za-z0-9_])(?:fm1[ar]|fm2|fo1)_[A-Za-z0-9+/=_-]{32,}/g, // FlyV1: 32 or more (the finder)
    findMatches: (source) => mergeSpans(findPrefixedRuns(source, /\bFlyV1[ \t]+/g, (c) => isBase64RunCode(c) || c === 95 || c === 44, 32).map((s) => {
        let end = s.end;
        while (end > s.start && source.charCodeAt(end - 1) === 44)
            end -= 1;
        return { start: s.start, end };
    }), findPrefixedRuns(source, /(?<![A-Za-z0-9_])(?:fm1[ar]|fm2|fo1)_/g, (c) => isBase64RunCode(c) || c === 95 || c === 45, 32)),
    cue: /FlyV1[ \t]+[A-Za-z0-9+/=_,]{32}|(?:fm1[ar]|fm2|fo1)_[A-Za-z0-9+/=_-]{32}/,
};
/**
 * ⛔ The kinds of 2026-12-24 leave a record's JSON text alone and are found in its strings, after the older rules. In the JSON text they would come first, and
 * of a longer password or bearer that begins like one of them the rest would stay (`Bearer hvs.….Rest`).
 */
const inStrings = (find) => (source, options) => options?.json === true ? [] : find(source);
/** A PyPI (or TestPyPI) upload token: `pypi-` and a macaroon, whose first bytes are always `AgE` in base64url. */
export const PYPI_PATTERN = {
    kind: "pypi",
    regex: /(?<![A-Za-z0-9_-])pypi-AgE[A-Za-z0-9_-]{20,}/g,
    findMatches: inStrings((source) => findPrefixedRuns(source, /(?<![A-Za-z0-9_-])pypi-AgE/g, isTokenRunCode, 20)),
    cue: /pypi-AgE[A-Za-z0-9_-]{20}/,
};
/** HashiCorp Vault tokens since 1.10: service, batch and recovery (`hvs.…`, `hvb.…`, `hvr.…`). The older `s.` + 24 characters reads like code and is not one here. */
export const VAULT_PATTERN = {
    kind: "vault",
    regex: /(?<![A-Za-z0-9_.-])hv[sbr]\.[A-Za-z0-9_-]{20,}/g,
    findMatches: inStrings((source) => findPrefixedRuns(source, /(?<![A-Za-z0-9_.-])hv[sbr]\./g, isTokenRunCode, 20)),
    cue: /hv[sbr]\.[A-Za-z0-9_-]{20}/,
};
/** What stands in the middle of every Terraform token. */
const TERRAFORM_MARK = ".atlasv1.";
/**
 * Terraform tokens, read from their mark: the run after it, and the letters and digits before it. ⛔ In JSON text an escape's letter stands right before a
 * token on a new line (`\nAbCd…`), and it is no part of it: without the `n` the text is no longer JSON.
 */
function findTerraformTokens(source) {
    const spans = [];
    for (let mark = source.indexOf(TERRAFORM_MARK); mark !== -1; mark = source.indexOf(TERRAFORM_MARK, mark + 1)) {
        const run = mark + TERRAFORM_MARK.length;
        const end = run + runLength(source, run, isTokenRunCode);
        if (end - run < 40)
            continue;
        let start = mark;
        while (mark - start <= 25 && isAlnumCode(source.charCodeAt(start - 1)))
            start -= 1;
        if (source[start - 1] === "\\")
            start += /^(?:u[0-9a-fA-F]{4}|[bfnrt]|)/.exec(source.slice(start, start + 5))[0].length;
        if (mark - start >= 10 && mark - start <= 20)
            spans.push({ start, end });
    }
    return spans;
}
/** A Terraform Cloud or Enterprise token: 14 characters (taken from 10 to 20), `.atlasv1.`, and 60 or more (taken from 40). */
export const TERRAFORM_PATTERN = {
    kind: "terraform",
    regex: /(?<![A-Za-z0-9])[A-Za-z0-9]{10,20}\.atlasv1\.[A-Za-z0-9_-]{40,}/g,
    findMatches: inStrings(findTerraformTokens),
    cue: /\.atlasv1\.[A-Za-z0-9_-]{40}/,
};
/**
 * A bearer token: 16 or more characters of RFC 6750's token charset after `Bearer `, in any case, with or without the `Authorization:`
 * header name (`curl -H "Authorization: Bearer …"`, `bearer …`). Only the token is redacted, so the command still reads as written. A shell
 * reference (`$TOKEN`, `${TOKEN}`) is not in the charset and is never touched. A JWT bearer is already `[REDACTED:jwt]` by the time this runs.
 */
export const BEARER_PATTERN = {
    kind: "bearer",
    regex: /\bbearer[ \t]+([A-Za-z0-9\-._~+/]{16,}=*)/gi,
    findMatches: findBearerTokens,
    cue: /bearer/i,
};
/**
 * The token (group 1) of each `BEARER_PATTERN.regex` match. Matched forward from `bearer`, so a run of blanks is read once: the rule was a
 * lookbehind (`(?<=\bbearer[ \t]+)`), which re-read a run of blanks backward from every position after it (quadratic: 2.4 s on 3 MB of
 * 1,000-space runs, against 65 ms without it, measured 2026-12-01). The blanks and the token are measured by loops (Long runs, above).
 */
function findBearerTokens(source) {
    const spans = [];
    const head = /\bbearer/gi;
    const isBlank = (c) => c === 32 || c === 9;
    // RFC 6750's token charset: A-Z a-z 0-9 - . _ ~ + /
    const isToken = (c) => isAlnumCode(c) || c === 45 || c === 46 || c === 95 || c === 126 || c === 43 || c === 47;
    for (let m = head.exec(source); m !== null; m = head.exec(source)) {
        const blanks = runLength(source, m.index + m[0].length, isBlank);
        const start = m.index + m[0].length + blanks;
        TOKEN_HERE.lastIndex = start;
        const marker = blanks > 0 && source[start] === "[" ? TOKEN_HERE.exec(source) : null;
        if (marker !== null) {
            // a token that begins like a provider's: that part is gone by now, and the rest goes too (`findTokenTails`)
            const rest = start + marker[0].length;
            const end = rest + runLength(source, rest, (c) => isToken(c) || c === 61);
            if (/[A-Za-z0-9]/.test(source.slice(rest, end)))
                spans.push({ start: rest, end, rule: "tail", replacement: "" });
            continue;
        }
        const run = runLength(source, start, isToken);
        if (blanks === 0 || run < 16)
            continue;
        const end = start + run + runLength(source, start + run, (c) => c === 61);
        spans.push({ start, end });
        head.lastIndex = end;
    }
    return spans;
}
// ---------------------------------------------------------------------------
// Structured PII — credit cards (Luhn + reserved-test allowlist) and SSNs.
// ---------------------------------------------------------------------------
/**
 * Luhn (mod-10) checksum over a digits-only string. The standard PAN check
 * digit algorithm: double every second digit from the right, subtract 9 from
 * any product > 9, sum, and require the total ≡ 0 (mod 10).
 *
 * Operates on a pre-stripped digit string (separators already removed by the
 * filter). Empty/odd input is the caller's concern; a non-Luhn run returns
 * false so it is NOT redacted (the false-positive control the brief mandates —
 * random 13–19-digit runs that fail Luhn stay cleartext).
 */
export function luhnValid(digits) {
    let sum = 0;
    let double = false;
    for (let i = digits.length - 1; i >= 0; i--) {
        let d = digits.charCodeAt(i) - 48; // '0' === 48
        if (d < 0 || d > 9)
            return false; // defensive: non-digit ⇒ not a card
        if (double) {
            d *= 2;
            if (d > 9)
                d -= 9;
        }
        sum += d;
        double = !double;
    }
    return sum % 10 === 0;
}
/**
 * Reserved / published test-card numbers (digits only). EXACT-MATCH ONLY.
 *
 * SAFETY INVARIANT (load-bearing): this is an allowlist of specific, publicly
 * documented test PANs (Stripe / Visa / Mastercard / Amex / Discover / JCB /
 * Diners). It is matched by EXACT STRING EQUALITY of the stripped digits —
 * there is NO BIN-range, prefix, or issuer-range logic anywhere. A real card
 * number is structurally incapable of equalling one of these constants, so the
 * allowlist can NEVER un-redact a real card; the worst case is that a brand-new
 * published test number we didn't list gets redacted (fail-safe, not fail-open).
 *
 * Every entry below is itself Luhn-valid (they are real test numbers), so they
 * pass `luhnValid` and are then kept as cleartext by the filter.
 */
export const RESERVED_TEST_CARDS = new Set([
    // Visa
    "4242424242424242",
    "4000056655665556",
    "4111111111111111",
    "4012888888881881",
    // Mastercard
    "5555555555554444",
    "5200828282828210",
    "5105105105105100",
    "2223003122003222",
    // American Express (15-digit)
    "378282246310005",
    "371449635398431",
    "378734493671000",
    // Discover
    "6011111111111117",
    "6011000990139424",
    "6011981111111113",
    // JCB
    "3566002020360505",
    // Diners Club
    "30569309025904",
    "38520000023237",
]);
/**
 * Credit-card PAN. Matches a 13–19-digit sequence with OPTIONAL single space or
 * dash separators between digits (covers the common `4-4-4-4`, Amex `4-6-5`,
 * and unseparated forms). The lookbehind/lookahead exclude digits AND `-` so we
 * never partially match the inside of a longer digit/dash run.
 *
 * The gate (`isCardRun`) is the real filter (the brief's "load-bearing 20%"):
 *   (a) strip separators → digits only,
 *   (b) require 13–19 digits and `luhnValid` — a non-Luhn run is NOT redacted
 *       (false-positive control),
 *   (c) if the digits are a RESERVED_TEST_CARD → return false (keep cleartext);
 *       otherwise return true (redact).
 * Net: redact every Luhn-valid card EXCEPT exact published test numbers.
 */
const CREDIT_CARD_REGEX = /(?<![0-9-])[0-9](?:[ -]?[0-9]){12,18}(?![0-9-])/g;
/** The card gate on one candidate run: 13–19 digits, Luhn-valid, not a published test number. */
function isCardRun(run) {
    const digits = run.replace(/[ -]/g, "");
    if (digits.length < 13 || digits.length > 19)
        return false;
    if (!luhnValid(digits))
        return false; // not a card ⇒ keep cleartext
    if (RESERVED_TEST_CARDS.has(digits))
        return false; // published test card ⇒ cleartext
    return true; // real-shaped Luhn-valid PAN ⇒ redact
}
/**
 * The card rule's spans. In JSON mode (`options.json`: the text pass of `scrubJsonText`, and the walk's pass over a decoded string that starts
 * like JSON) a run that is a bare JSON NUMBER token is not a match: digits only, outside a string, after `:` `,` `[`, whitespace or a number's
 * own `.eE+` (Claude Code's `"sentAtMs":1764…`, 13 digits, Luhn-valid in about 1 of 10). Redacting it leaves `"sentAtMs":[REDACTED:credit_card]`,
 * which is not JSON, so the record was stored as `_scrubbed_raw` and its prompt went unreadable (TODOS [329]). A card typed into a prompt or
 * printed in tool output sits in a string, and is redacted; a run outside a string that is NOT shaped like a number (text that only looks
 * like JSON) is redacted too. Outside JSON mode the rule is as before. One forward pass tracks whether the scan is inside a string (a `"` not
 * behind an odd run of backslashes toggles it), so the rule stays linear.
 *
 * Embedded JSON: a record's text pass sees embedded JSON as inside one outer string, so a numeric card there is still redacted at record level.
 * The narrowing reaches only decoded text that is itself valid JSON with no outer pass (a session title, an edge command, a served view).
 */
function creditCardMatches(source, options) {
    const regex = new RegExp(CREDIT_CARD_REGEX.source, CREDIT_CARD_REGEX.flags);
    const json = options?.json === true;
    const spans = [];
    let scanned = 0; // source[0, scanned) has been walked for string state
    let inString = false;
    let m;
    while ((m = regex.exec(source)) !== null) {
        if (!isCardRun(m[0]))
            continue;
        if (json) {
            for (; scanned < m.index; scanned += 1) {
                const c = source.charCodeAt(scanned);
                if (c === 92 && inString)
                    scanned += 1; // an escape: the next character is not a delimiter
                else if (c === 34)
                    inString = !inString;
            }
            // a bare number token: digits only, after what JSON allows before a number (`:` `,` `[`, whitespace, or a sign/point/exponent of
            // the same number). In valid JSON every run outside a string has that shape. Any other run outside a string is not JSON (text that
            // only looks like JSON, as at the walk's maximum depth, where the pass is returned unparsed): there it is redacted, as in plain text
            if (!inString && m[0].length === m[0].replace(/[ -]/g, "").length && (m.index === 0 || ":,[ \t\n\r.eE+".includes(source[m.index - 1])))
                continue;
        }
        spans.push({ start: m.index, end: m.index + m[0].length });
    }
    return spans;
}
export const CREDIT_CARD_PATTERN = {
    kind: "credit_card",
    // A digit, then 12–18 more digits each optionally preceded by ONE space/dash
    // ⇒ 13–19 total digits. Bounded by non-digit/non-dash so longer runs don't
    // yield a partial match.
    regex: CREDIT_CARD_REGEX,
    findMatches: creditCardMatches,
    cue: new RegExp(CREDIT_CARD_REGEX.source),
};
/**
 * US Social Security Number — FORMATTED `XXX-XX-XXXX` only (v1 boundary).
 *
 * Validity gating (per SSA allocation rules, to limit false positives):
 *   - area (first 3)    must NOT be 000, 666, or 900–999
 *   - group (middle 2)  must NOT be 00
 *   - serial (last 4)   must NOT be 0000
 * A formatted number failing any rule is NOT redacted (kept cleartext).
 *
 * v1 boundary (DOCUMENTED): bare 9-digit SSNs (no separators) are deliberately
 * NOT matched — they collide too readily with order numbers, IDs, and other
 * 9-digit runs. Formatted-only for v1; widening is a future, separately-gated
 * change.
 */
export const SSN_PATTERN = {
    kind: "ssn",
    regex: /(?<!\d)(\d{3})-(\d{2})-(\d{4})(?!\d)/g,
    filter: (_source, match) => {
        const area = match[1];
        const group = match[2];
        const serial = match[3];
        if (area === "000" || area === "666")
            return false;
        if (Number(area) >= 900)
            return false; // 900–999 are not assigned
        if (group === "00")
            return false;
        if (serial === "0000")
            return false;
        return true;
    },
};
// ---------------------------------------------------------------------------
// Canonical ordered list. Patterns are applied in this order; later patterns
// see text already redacted by earlier ones. We put high-confidence patterns
// (specific prefixes — Stripe, GitHub, AWS-AKIA, JWT) before lower-confidence
// ones (proximity-gated AWS secret, Azure key) so the cue tokens for
// proximity-gated patterns aren't accidentally redacted by an earlier rule.
// ---------------------------------------------------------------------------
export const CANONICAL_PATTERNS = Object.freeze([
    // High-confidence prefix-anchored:
    STRIPE_PATTERN,
    STRIPE_WEBHOOK_PATTERN,
    GITHUB_PAT_PATTERN,
    GITHUB_FINE_GRAINED_PATTERN,
    VCIK_PATTERN,
    VCRB_PATTERN,
    // Provider tokens (H-3). Anthropic before OpenAI: both start `sk-`. All before bearer and the env rules, so `Bearer sk-ant-…` counts as
    // anthropic and `OPENAI_API_KEY=sk-proj-…` as openai, and the env rules then skip the redaction token.
    ANTHROPIC_PATTERN,
    OPENAI_PATTERN,
    SLACK_PATTERN,
    GOOGLE_API_PATTERN,
    NPM_PATTERN,
    GITLAB_PATTERN,
    HUGGINGFACE_PATTERN,
    SENDGRID_PATTERN,
    FLY_PATTERN,
    AWS_ACCESS_KEY_PATTERN,
    AWS_STS_KEY_PATTERN,
    JWT_PATTERN,
    // After JWT, so a JWT bearer is counted as a jwt.
    BEARER_PATTERN,
    GCP_KEY_PATTERN,
    // After GCP, so a key file counts as gcp_key and this takes what GCP left.
    PRIVATE_KEY_PATTERN,
    // KV-shape (line + inline):
    ENV_LINE_PATTERN,
    ENV_INLINE_PATTERN,
    // A password on a command line, value-only (marker `[REDACTED:env]`):
    CLI_PASSWORD_PATTERN,
    // A value named by a secret-ish key, in any case and any form (marker `[REDACTED:env]`, H-3 part 2):
    KEY_CONTEXT_PATTERN,
    // Proximity-gated (cue token nearby required):
    AWS_SECRET_KEY_PATTERN,
    AZURE_KEY_PATTERN,
    AZURE_CONN_PATTERN,
    // The kinds of 2026-12-24, after every older rule: what one of those takes (`Bearer hvs.…`, a password that begins with a token) is taken whole, as before.
    PYPI_PATTERN,
    VAULT_PATTERN,
    TERRAFORM_PATTERN,
    CREDENTIAL_FILE_PATTERN,
    // Structured PII (deterministic, self-gating filters). Appended AFTER the
    // secret patterns: the `[REDACTED:<kind>]` tokens emitted above contain no
    // 13–19-digit run and no `XXX-XX-XXXX`, so they never re-match here, and
    // these run before any (currently none) broad numeric handling.
    CREDIT_CARD_PATTERN,
    SSN_PATTERN,
]);
/** Secret kinds (for audit-counter zeroing). */
export const SECRET_KINDS = Object.freeze([
    "env",
    "jwt",
    "aws_key",
    "aws_secret",
    "gcp_key",
    "private_key",
    "azure_key",
    "azure_conn",
    "stripe",
    "github_pat",
    "vcik",
    "vcrb",
    "bearer",
    "anthropic",
    "openai",
    "slack",
    "google_api",
    "npm",
    "gitlab",
    "huggingface",
    "sendgrid",
    "fly",
    "pypi",
    "vault",
    "terraform",
]);
/** Structured-PII kinds (for audit-counter zeroing). */
export const PII_KINDS = Object.freeze(["credit_card", "ssn"]);
/**
 * Every redaction kind (secrets ∪ PII), in canonical order. This is the
 * zero-fill key set for `ScrubCounts` — both families surface in the per-kind
 * audit counts.
 */
export const REDACTION_KINDS = Object.freeze([
    ...SECRET_KINDS,
    ...PII_KINDS,
]);
//# sourceMappingURL=patterns.js.map