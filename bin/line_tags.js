/**
 * LINE TAGS — normalisation v1, the keyed tag, the checkout key, and the reader of a `-U0` patch.
 *
 * The rules are the contract's section E1-E3 (`contribution-links-build/CONTRACT.md`), and the server hashes the lines a session wrote with exactly
 * these rules (D60 §D1a: two implementations, held together by `test/fixtures/line-hash-vectors.json`, which mcp compares byte for byte).
 * A change to any rule or constant here is a new `NORMALISATION_VERSION`, never an edit of v1.
 *
 * ⛔ **NO UNKEYED HASH OF A LINE EXISTS IN THIS MODULE.** `lineTag` takes the key, and there is no overload without one. A line is trimmed, tested
 * and hashed in memory; nothing here writes, logs or returns the line itself.
 *
 * ⚠ This reads the added lines of a COMMIT's diff (the client's file contents). It never reads a transcript (D60 §D6, the exception recorded
 * for the commit-diff data path).
 */
import { createHmac } from "node:crypto";
export const NORMALISATION_VERSION = 1;
/** MIN_CODEPOINTS was measured in Phase 0a (10); the other two are [estimated]. After a release, a move is `nv = 2`. */
export const MIN_CODEPOINTS = 10;
export const MAX_CODEPOINTS = 2000;
export const MIN_ALNUM = 6;
export const TAG_BYTES = 8;
export const CHECKOUT_BYTES = 16;
/** E1 step 2: exactly these code points, from both ends, and nothing else. */
const TRIM = new Set([0x20, 0x09, 0x0b, 0x0c, 0x0d]);
export function trimLine(line) {
    let start = 0;
    let end = line.length;
    while (start < end && TRIM.has(line.charCodeAt(start)))
        start += 1;
    while (end > start && TRIM.has(line.charCodeAt(end - 1)))
        end -= 1;
    return line.slice(start, end);
}
const ALNUM = /[\p{L}\p{N}]/u;
/** E1 step 3, on an already trimmed line. */
export function isSignificant(trimmed) {
    // `.length` counts UTF-16 units; a line over the bound in units may be under it in code points only if it holds astral characters, so count exactly.
    if (trimmed.length < MIN_CODEPOINTS / 2 || trimmed.length > MAX_CODEPOINTS * 2)
        return false;
    let points = 0;
    let alnum = 0;
    for (const ch of trimmed) {
        points += 1;
        if (points > MAX_CODEPOINTS)
            return false;
        if (alnum < MIN_ALNUM && ALNUM.test(ch))
            alnum += 1;
    }
    return points >= MIN_CODEPOINTS && alnum >= MIN_ALNUM;
}
/** E1 step 4: 16 lowercase hex characters. `trimmed` must already be trimmed and significant. */
export function lineTag(key, trimmed) {
    return createHmac("sha256", key).update(trimmed, "utf8").digest().subarray(0, TAG_BYTES).toString("hex");
}
/** E3: 32 lowercase hex characters. `physicalTop` is the worktree top level, symlinks resolved. */
export function checkoutKeyOf(key, physicalTop) {
    return createHmac("sha256", key).update(`checkout-key-v1\0${physicalTop}`, "utf8").digest().subarray(0, CHECKOUT_BYTES).toString("hex");
}
/** A 64-character hex key to its 32 bytes, or null. */
export function keyBytes(hex) {
    if (!/^[0-9a-f]{64}$/.test(hex))
        return null;
    return Buffer.from(hex, "hex");
}
const NEWLINE = 0x0a;
// `ignoreBOM: true` KEEPS a leading U+FEFF in the decoded text (the default strips it), so a line that begins with a byte-order mark hashes with it, as the server does.
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
/** git's C-quoted path (`"a\tb"`, `"\303\251"`) to the bytes it names, as UTF-8; null when it is not valid. */
export function unquoteGitPath(quoted) {
    if (quoted.length < 2 || quoted[0] !== 0x22 || quoted[quoted.length - 1] !== 0x22)
        return null;
    const out = [];
    for (let i = 1; i < quoted.length - 1; i += 1) {
        const c = quoted[i];
        if (c !== 0x5c) {
            out.push(c);
            continue;
        }
        i += 1;
        const n = quoted[i];
        if (n === undefined)
            return null;
        const esc = { 0x61: 7, 0x62: 8, 0x66: 12, 0x6e: 10, 0x72: 13, 0x74: 9, 0x76: 11, 0x5c: 0x5c, 0x22: 0x22 };
        if (esc[n] !== undefined) {
            out.push(esc[n]);
        }
        else if (n >= 0x30 && n <= 0x37) {
            const digits = quoted.subarray(i, i + 3).toString("latin1");
            if (!/^[0-7]{3}$/.test(digits))
                return null;
            out.push(parseInt(digits, 8) & 0xff);
            i += 2;
        }
        else {
            return null;
        }
    }
    try {
        return decoder.decode(Buffer.from(out));
    }
    catch {
        return null;
    }
}
function startsWith(line, text) {
    return line.length >= text.length && line.toString("latin1", 0, text.length) === text;
}
/** The path of a `+++ ` header's remainder (`b/dir/file`, optionally quoted, optionally with git's trailing tab); null for `/dev/null` or anything unreadable. */
function pathOfNewHeader(rest) {
    let value = rest;
    if (value.length > 0 && value[value.length - 1] === 0x09)
        value = value.subarray(0, value.length - 1);
    if (value.length > 0 && value[0] === 0x22) {
        const unquoted = unquoteGitPath(value);
        return unquoted !== null && unquoted.startsWith("b/") ? unquoted.slice(2) : null;
    }
    if (value.length < 3 || value[0] !== 0x62 || value[1] !== 0x2f)
        return null; // `/dev/null` and any other prefix: nothing to credit
    try {
        return decoder.decode(value.subarray(2));
    }
    catch {
        return null;
    }
}
// ---------------------------------------------------------------------------
// What is never hashed: secrets
// ---------------------------------------------------------------------------
const SECRET_EXTENSIONS = [".pem", ".key", ".p12", ".pfx", ".keystore"];
/**
 * ⛔ **A FILE THAT HOLDS SECRETS GETS NO HASH AT ALL**, by its base name: `.env`, `.env.*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.keystore`, `id_rsa*`, `id_ed25519*`, `id_ecdsa*`, `credentials`,
 * `credentials.*`, `.npmrc`, `.netrc`, `.pgpass`. A keyed hash of a short secret can be guessed by anyone holding the key, so the line is never hashed. String tests only, no pattern to backtrack.
 */
function isSecretFile(path) {
    const slash = path.lastIndexOf("/");
    const base = (slash === -1 ? path : path.slice(slash + 1)).toLowerCase();
    if (base === ".env" || base.startsWith(".env."))
        return true;
    if (base === "credentials" || base.startsWith("credentials."))
        return true;
    if (base === ".npmrc" || base === ".netrc" || base === ".pgpass")
        return true;
    if (base.startsWith("id_rsa") || base.startsWith("id_ed25519") || base.startsWith("id_ecdsa"))
        return true;
    return SECRET_EXTENSIONS.some((ext) => base.endsWith(ext));
}
// Each is linear: no nested quantifier, no alternation inside a repeat, and every open-ended repeat is capped at 40 (a keyword repeated along a 2,000-character line would otherwise be rescanned from every start). A line is at most 2,000 code points by the time one runs (a longer line is not significant). A boundary
// (`(?<![A-Za-z0-9])`) keeps a word that merely contains a prefix (`task-`, `risk-`) from reading as a token.
const PRIVATE_KEY_BEGIN = /-----BEGIN [A-Z ]{0,40}PRIVATE KEY/;
const PRIVATE_KEY_END = /-----END [A-Z ]{0,40}PRIVATE KEY/;
const TOKEN_PREFIX = /(?<![A-Za-z0-9])(?:(?:AKIA|ASIA)[0-9A-Z]{16}|gh[pousr]_|github_pat_|glpat-|sk-ant-|sk-[A-Za-z0-9_-]{20}|xox[abprs]-|AIza[0-9A-Za-z_-]{35}|npm_[A-Za-z0-9]{20})/;
const SECRET_ASSIGNMENT = /(?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|client[_-]?secret)[\w.-]{0,40}[\x22\x27]?\s*[:=]/i;
/** A line that looks like a secret: a private key's first line, a well-known token prefix, or an assignment to a secret-named key. */
function looksSecret(text) {
    return PRIVATE_KEY_BEGIN.test(text) || TOKEN_PREFIX.test(text) || SECRET_ASSIGNMENT.test(text);
}
/**
 * E2: the keyed tags of the added lines of a `git diff-tree -M -p -U0 --src-prefix=a/ --dst-prefix=b/` patch.
 *
 * Reads bytes, keeps no line: each added line is decoded, trimmed, tested and hashed, and only the 16-character tag is kept. Never throws.
 * Binary files and deletions have no `+` line to read; submodule (160000) and symlink (120000) entries are skipped by their mode lines.
 */
export function tagsOfPatch(patch, opts) {
    const files = [];
    let current = null;
    let skipFile = false;
    let secretFile = false;
    let inKeyBlock = false;
    let secretLines = 0;
    let secretFiles = 0;
    let inHunk = false;
    let significant = 0;
    let invalidUtf8 = 0;
    let lines = 0;
    const empty = (extra) => ({
        files: [],
        significant,
        invalidUtf8,
        timedOut: extra.timedOut === true,
        overLines: extra.overLines === true,
        secretLines,
        secretFiles,
    });
    let pos = 0;
    while (pos < patch.length) {
        let end = patch.indexOf(NEWLINE, pos);
        if (end === -1)
            end = patch.length;
        const line = patch.subarray(pos, end);
        pos = end + 1;
        lines += 1;
        if ((lines & 0x3ff) === 0 && opts.now() > opts.deadlineAt)
            return empty({ timedOut: true });
        if (!inHunk && startsWith(line, "diff --git ")) {
            current = null;
            skipFile = false;
            secretFile = false;
            inKeyBlock = false;
            continue;
        }
        if (line.length > 0 && line[0] === 0x40 && line[1] === 0x40) {
            inHunk = true; // `@@ -a,b +c,d @@`
            continue;
        }
        if (!inHunk) {
            if (startsWith(line, "new file mode 160000") || startsWith(line, "new mode 160000") || startsWith(line, "new file mode 120000") || startsWith(line, "new mode 120000"))
                skipFile = true;
            else if (/^index [0-9a-f]+\.\.[0-9a-f]+ (160000|120000)$/.test(line.toString("latin1")))
                skipFile = true;
            else if (startsWith(line, "+++ ") && !skipFile) {
                const path = pathOfNewHeader(line.subarray(4));
                current = path === null ? null : { path, tags: [], seen: new Set() };
                if (current !== null)
                    files.push(current);
                if (path !== null && isSecretFile(path)) {
                    secretFile = true;
                    secretFiles += 1;
                }
            }
            continue;
        }
        // Inside a hunk the first byte is the line's kind. A `diff --git` header follows only after the hunk ends, which a `-U0` hunk marks by the next header, so
        // a line that starts a header is not an added line; the next-file case is handled by the `diff --git` test above once `inHunk` is cleared here.
        if (startsWith(line, "diff --git ")) {
            inHunk = false;
            current = null;
            skipFile = false;
            secretFile = false;
            inKeyBlock = false;
            continue;
        }
        if (line.length === 0 || line[0] !== 0x2b || current === null || skipFile || secretFile)
            continue; // not `+`, or no file to credit
        let text;
        try {
            text = decoder.decode(line.subarray(1));
        }
        catch {
            invalidUtf8 += 1;
            continue;
        }
        const trimmed = trimLine(text);
        if (!isSignificant(trimmed))
            continue;
        // ⛔ NO HASH FOR A SECRET. A private key's lines (from its BEGIN line to its END line in the file), a well-known token, an assignment to a secret-named key: counted, never hashed.
        if (inKeyBlock || looksSecret(trimmed)) {
            secretLines += 1;
            if (PRIVATE_KEY_BEGIN.test(trimmed))
                inKeyBlock = true;
            else if (inKeyBlock && PRIVATE_KEY_END.test(trimmed))
                inKeyBlock = false;
            continue;
        }
        significant += 1;
        if (significant > opts.maxSignificant)
            return empty({ overLines: true });
        const tag = lineTag(opts.key, trimmed);
        if (!current.seen.has(tag)) {
            current.seen.add(tag);
            current.tags.push(tag);
        }
    }
    return { files: files.filter((f) => f.tags.length > 0).map((f) => ({ path: f.path, tags: f.tags })), significant, invalidUtf8, timedOut: false, overLines: false, secretLines, secretFiles };
}
//# sourceMappingURL=line_tags.js.map