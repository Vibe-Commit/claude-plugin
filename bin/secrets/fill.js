/**
 * What is written over a secret: text of the same length that the server's scrubber still takes for a secret of the same kind.
 *
 * The server then stores the `[REDACTED:<kind>]` it would have stored for the real value, so a turn's hash is the same as if the scrub had run
 * only there. Two things make that work, and `test/overwrite-secrets.test.ts` holds both:
 *  - the PUBLIC start of a secret stays (`ghp_`, `AKIA`, `API_KEY=`, `-----BEGIN … PRIVATE KEY-----`), because the rules find a secret by it;
 *  - every other letter and digit becomes a fixed `0Zz0Zz…`, whatever it was, and every character outside ASCII becomes a fixed one of the same
 *    UTF-8 length. In a value (a password, not a token whose form is public) so does its punctuation (a cookie's `=` and `;` stay), and in decoded text its backslashes: a password
 *    can be nothing else. Quotes, blanks, the backslashes before them and the length stay, so JSON stays JSON and a value ends where it did.
 */
import { ANTHROPIC_PATTERN, AWS_ACCESS_KEY_PATTERN, AWS_STS_KEY_PATTERN, AZURE_CONN_PATTERN, BEARER_PATTERN, CREDIT_CARD_PATTERN, ENV_INLINE_PATTERN, ENV_LINE_PATTERN, FLY_PATTERN, GCP_KEY_PATTERN, GITHUB_FINE_GRAINED_PATTERN, GITHUB_PAT_PATTERN, GITLAB_PATTERN, GOOGLE_API_PATTERN, HUGGINGFACE_PATTERN, JWT_PATTERN, NPM_PATTERN, OPENAI_PATTERN, PRIVATE_KEY_PATTERN, PYPI_PATTERN, SENDGRID_PATTERN, SLACK_PATTERN, SSN_PATTERN, STRIPE_PATTERN, STRIPE_WEBHOOK_PATTERN, TERRAFORM_PATTERN, VAULT_PATTERN, VCIK_PATTERN, VCRB_PATTERN, } from "./patterns.js";
/**
 * The public start of what each rule matches. ⛔ BY RULE, NOT BY KIND, AND A RULE THAT IS NOT HERE KEEPS NOTHING. Most rules of the kind `env`
 * match a VALUE alone, and a value such as `abcdef==` or `hunter=2` reads like `NAME=`: keeping its start would send it.
 */
const PUBLIC_START = new Map([
    [STRIPE_PATTERN, /^(?:sk|rk|pk)_(?:live|test)_/],
    [STRIPE_WEBHOOK_PATTERN, /^whsec_/],
    [GITHUB_PAT_PATTERN, /^gh[pousr]_/],
    [GITHUB_FINE_GRAINED_PATTERN, /^github_pat_/],
    [VCIK_PATTERN, /^vcik_/],
    [VCRB_PATTERN, /^vcrb_/],
    [ANTHROPIC_PATTERN, /^sk-ant-(?:api|oat|admin)\d{2}-/],
    [OPENAI_PATTERN, /^sk-(?:(?:proj|svcacct|admin|None)-)?/],
    [SLACK_PATTERN, /^(?:xox[abeprs](?:\.xox[bp])?-|xapp-)/],
    [GOOGLE_API_PATTERN, /^(?:AIza|ya29\.|GOCSPX-)/],
    [NPM_PATTERN, /^npm_/],
    [GITLAB_PATTERN, /^gl[a-z]{2,5}-/],
    [HUGGINGFACE_PATTERN, /^(?:hf|api_org)_/],
    [SENDGRID_PATTERN, /^SG\./],
    [FLY_PATTERN, /^(?:FlyV1[ \t]+|(?:fm1[ar]|fm2|fo1)_)/],
    [PYPI_PATTERN, /^pypi-AgE/],
    [VAULT_PATTERN, /^hv[sbr]\./],
    [AWS_ACCESS_KEY_PATTERN, /^AKIA/],
    [AWS_STS_KEY_PATTERN, /^ASIA/],
    [JWT_PATTERN, /^eyJ/],
    [BEARER_PATTERN, /^bearer[ \t]+/i],
    [AZURE_CONN_PATTERN, /^AccountKey=/],
    // Whole-line and whole-assignment matches only; their value-only matches name a `rule` (`fill`).
    [ENV_LINE_PATTERN, /^[A-Z][A-Z0-9_]*=/],
    [ENV_INLINE_PATTERN, /^(?:process\.env\.[A-Z][A-Z0-9_]*|os\.environ\[["'][A-Z][A-Z0-9_]*["']\])\s*=\s*/],
    // A key cut off before its END line is found by what follows BEGIN, which can be a header's name.
    [PRIVATE_KEY_PATTERN, /^-----BEGIN [A-Z0-9 ]*-----(?:(?:\s|\\{1,8}[nrt]){0,32}(?:Proc-Type|DEK-Info|Version|Comment|Hash|Charset|MessageID):)?/],
]);
/** A PEM's closing marker, at the end of what the private-key rule matched. A key cut off before it is matched to the end of its text, and that text is no marker. */
const PEM_END = /-----END [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----$/;
const LETTER_OR_DIGIT = /[A-Za-z0-9]/;
/** ASCII punctuation, but no quote and no backslash: those are written with a backslash in JSON, or close the value. */
const SYMBOL = /[!#-&(-/:-@[\]^_{-~]/;
/** Backslashes and what they escape. A run of them is an escape inside JSON inside a string. */
const ESCAPE = /\\+(?:u[0-9a-fA-F]{4}|[^])?/y;
/** A run of backslashes, and what follows it when that is a quote or a blank: those stand escaped, and without the run the value would end there. */
const BACKSLASHES = /\\+(["'`\s])?/y;
/** What the rule for a Google key file finds it by. Everything else in the file goes, a password someone added to it included. */
const GCP_MARKS = /(?<=")(?:type|service_account|private_key)(?=\\*")|-----(?:BEGIN|END) PRIVATE KEY-----/g;
/**
 * A bare number or literal in a Google key file, behind the blanks before it: it has to stay one, or the file is no longer JSON. ⛔ Read forward, from
 * the character a value follows: a lookbehind over the blanks reads them again for every blank, and 100,000 of them took half a minute.
 */
const BARE_VALUE = /([:,[](?:\s|\\+[nrt])*)(-?[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|true|false|null)(?=(?:\s|\\+[nrt])*[,}\]])/g;
/** A card number of the same digits count and separators that passes the card check and is no published test number: 4, nines, a check digit. */
function cardNumber(span) {
    const count = span.replace(/[^0-9]/g, "").length;
    const digits = Array.from({ length: count }, (_, i) => (i === 0 ? 4 : 9));
    let sum = 0;
    for (let i = count - 2, double = true; i >= 0; i -= 1, double = !double) {
        const d = double ? digits[i] * 2 : digits[i];
        sum += d > 9 ? d - 9 : d;
    }
    digits[count - 1] = (10 - (sum % 10)) % 10;
    let next = 0;
    return span.replace(/[0-9]/g, () => String(digits[next++]));
}
/** The filler for one UTF-16 unit outside ASCII: as many UTF-8 bytes, and never the unit itself. */
function wideFiller(unit) {
    const code = unit.charCodeAt(0);
    if (code >= 0xd800 && code <= 0xdbff)
        return "\ud83d"; // with the next: U+1F512, a lock
    if (code >= 0xdc00 && code <= 0xdfff)
        return "\udd12";
    return code < 0x800 ? "\u00b7" : "\u2022";
}
/** An escape as it is, unless it spells a letter, a digit or a character outside ASCII. */
function fillEscape(escape) {
    const hex = /^(\\+u)([0-9a-fA-F]{4})$/.exec(escape);
    if (hex === null)
        return escape;
    const unit = String.fromCharCode(parseInt(hex[2], 16));
    if (/\s/.test(unit) || (unit < "\u0080" && !LETTER_OR_DIGIT.test(unit)))
        return escape;
    return `${hex[1]}${unit < "\u0080" ? "0078" : "00b7"}`;
}
/** The word a bearer token is found by. It can stand inside what a later rule matches (`AUTH=Bearer …`, whose value ends at the blank). */
const BEARER_WORD = /\bbearer(?=[ \t]|$)/gi;
/** The bare values of a Google key file that are numbers, or that are not, as `[from, to)` pairs in order. */
const bareValues = (span, numbers) => [...span.matchAll(BARE_VALUE)].filter((m) => /[0-9]/.test(m[2]) === numbers).map((m) => [m.index + m[1].length, m.index + m[0].length]);
/** The places in `span` that stay, as `[from, to)` pairs in order. */
function kept(span, pattern, rule) {
    if (pattern === GCP_KEY_PATTERN) {
        const marks = [...span.matchAll(GCP_MARKS)].map((m) => [m.index, m.index + m[0].length]);
        return [...marks, ...bareValues(span, false)].sort((a, b) => a[0] - b[0]);
    }
    // A match that names its `rule` is a value alone.
    const start = rule === undefined ? (PUBLIC_START.get(pattern)?.exec(span)?.[0].length ?? 0) : 0;
    const out = [[0, start]];
    // A JWT is found by the `eyJ` of its second part too.
    if (pattern === JWT_PATTERN)
        out.push([span.indexOf(".eyJ") + 1, span.indexOf(".eyJ") + 4]);
    // A Terraform token has its mark in the middle.
    if (pattern === TERRAFORM_PATTERN)
        out.push([span.indexOf(".atlasv1."), span.indexOf(".atlasv1.") + 9]);
    // A URL's `user:password` is one by its colon.
    if (rule === "url_userinfo")
        out.push([span.indexOf(":"), span.indexOf(":") + 1]);
    // A cookie is one by the `=` and the `;` of its pairs.
    if (rule === "cookie")
        for (const m of span.matchAll(/[=;]/g))
            out.push([m.index, m.index + 1]);
    // A password can begin like a provider's token, which an earlier rule replaced. The character behind that is what ends the token.
    if (rule !== undefined && span.includes("[REDACTED:"))
        for (const m of span.matchAll(/(?<=\[REDACTED:[a-z_]{1,20}\])[^A-Za-z0-9]/g))
            out.push([m.index, m.index + 1]);
    const end = pattern === PRIVATE_KEY_PATTERN ? PEM_END.exec(span) : null;
    if (end !== null && end.index >= start)
        out.push([end.index, span.length]);
    if (/bearer/i.test(span))
        for (const m of span.matchAll(BEARER_WORD))
            out.push([m.index, m.index + m[0].length]);
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
/**
 * `span`, which `pattern` matched, with its secret overwritten: the same number of UTF-16 units and of UTF-8 bytes. ⛔ In JSON text a character behind
 * backslashes stays (the `n` of a newline): it is part of an escape, and the JSON has to parse. In `decoded` text a value's backslashes are its own.
 */
export function fill(span, pattern, rule, decoded) {
    if (pattern === CREDIT_CARD_PATTERN)
        return cardNumber(span);
    if (pattern === SSN_PATTERN)
        return "555-55-5555";
    const keep = kept(span, pattern, rule);
    const numbers = pattern === GCP_KEY_PATTERN ? bareValues(span, true) : [];
    // ⛔ The digit comes first, and no letter is an X: a short `Zz` or `X.x` would read as a word, a reference, a URL's scheme or a version to the rules.
    // On a command line the letter comes first: in `-p0<dump.sql` the 0 would read as part of the redirect.
    const alphabet = pattern === AWS_ACCESS_KEY_PATTERN || pattern === AWS_STS_KEY_PATTERN ? "0Z" : rule === "cli_password" ? "Zz0" : "0Zz";
    // The rest of a longer password keeps the character it is told from the provider's token by.
    const value = (rule !== undefined && rule !== "tail") || pattern === ENV_LINE_PATTERN || pattern === ENV_INLINE_PATTERN;
    const out = [];
    let filled = 0;
    for (let i = 0, k = 0, n = 0; i < span.length; i += 1) {
        while (k < keep.length && keep[k][1] <= i)
            k += 1;
        while (n < numbers.length && numbers[n][1] <= i)
            n += 1;
        const c = span[i];
        if (k < keep.length && i >= keep[k][0])
            out.push(c);
        else if (c === "\\" && value && decoded) {
            BACKSLASHES.lastIndex = i;
            const [run, stays] = BACKSLASHES.exec(span);
            const length = stays === undefined ? run.length : run.length - 1;
            for (let b = 0; b < length; b += 1)
                out.push(stays === undefined ? alphabet[filled++ % alphabet.length] : c);
            i += length - 1;
        }
        else if (c === "\\") {
            ESCAPE.lastIndex = i;
            const escape = ESCAPE.exec(span)[0];
            out.push(fillEscape(escape));
            i += escape.length - 1;
        }
        else if (n < numbers.length && i >= numbers[n][0])
            out.push(/[0-9]/.test(c) ? "1" : c);
        else if (c >= "\u0080" && !/\s/.test(c))
            out.push(wideFiller(c));
        else if (LETTER_OR_DIGIT.test(c) || (value && SYMBOL.test(c))) {
            out.push(alphabet[filled % alphabet.length]);
            filled += 1;
        }
        else
            out.push(c);
    }
    return out.join("");
}
//# sourceMappingURL=fill.js.map