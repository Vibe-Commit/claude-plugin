/**
 * The one argument check for the verbs that read their own flags (cli-ux PR-A T22a; plan 4.11, DX-24, D-ARGS).
 *
 * Every verb in `CHECKED_VERBS` runs through `checkArgs` in `cli.ts`'s `main()`, after the credential check and before the
 * verb itself, so a refused argument reads nothing, asks nothing and makes no request. The table below is the ONLY list of
 * flags those verbs accept: `connect`'s did-you-mean line is built from it, and `test/args-check.test.ts` ties each row to
 * the help's option rows (`HELP.verbs[verb].options`).
 *
 * ⛔ NOT CHECKED, ON PURPOSE: the hidden verbs `hook`, `post-commit`, `post-rewrite` and `__upload-worker`, which `index.ts`
 * dispatches before `cli.ts` is loaded.
 */
import { INGEST_TOKEN_PREFIX, REVIEW_TOKEN_PREFIX } from "./credential.js";
import { isGithubLogin } from "./github_login.js";
/** The user verbs this check governs: PR-A's six, and PR-B's `status`, `off` and `backfill` (T22). */
export const CHECKED_VERBS = ["connect", "auth", "scan", "why", "read", "resume", "finalize", "report", "status", "off", "backfill", "erase", "machines", "integrations"];
export function isCheckedVerb(value) {
    return value !== undefined && CHECKED_VERBS.includes(value);
}
/** Accepted by every checked verb. `-h` and `--help` are the same screen; `--no-color` is the global flag. */
export const GLOBAL_FLAGS = ["--no-color", "--help", "-h"];
/**
 * What each verb accepts beyond `GLOBAL_FLAGS`. Rows here must match the verb's own option rows in `HELP.verbs`, with the
 * exceptions named in `test/verb-help.test.ts`.
 */
export const FLAG_TABLE = {
    connect: [
        { name: "--github", value: true },
        { name: "--sign-in", value: false },
        { name: "--device", value: false },
        // T7 (4.9, B3): skips the earlier-sessions offer, its question and the test capture. A `connect` flag, never a "yes" (D65 §DR7).
        { name: "--no-backfill", value: false },
        { name: "--typed", value: false },
        { name: "--local", value: false },
        { name: "--cloud", value: false },
        { name: "--read-old-sessions", value: false },
        { name: "--upload-history", value: true },
        { name: "--agents", value: true },
        { name: "--agent", value: true, equalsOnly: true },
    ],
    auth: [
        { name: "--github", value: true },
        { name: "--stdin", value: false },
        { name: "--paste", value: false },
        { name: "--device", value: false },
    ],
    scan: [{ name: "--json", value: false }],
    why: [
        { name: "--json", value: false },
        { name: "--local", value: false },
    ],
    read: [
        { name: "--local", value: false },
        { name: "--turns", value: true },
        { name: "--view", value: true },
    ],
    resume: [{ name: "--in", value: true }],
    finalize: [
        { name: "--session", value: true },
        { name: "--latest", value: false },
        { name: "--force", value: false },
    ],
    report: [
        { name: "--since", value: true },
        { name: "--ref", value: true },
        { name: "--json", value: false },
    ],
    status: [{ name: "--json", value: false }],
    off: [
        { name: "--local", value: false },
        { name: "--delete", value: false },
        { name: "--cancel", value: false },
    ],
    backfill: [],
    erase: [
        { name: "--cancel", value: false },
        { name: "--local", value: false },
    ],
    machines: [],
    // `--repo` is given once for Copilot and may repeat for CodeRabbit; the verb reads the repeats itself.
    integrations: [
        { name: "--repo", value: true },
        { name: "--renew", value: false },
    ],
};
/**
 * What a bare (non-flag) token means to each verb:
 *   - `refuse`: it is an unknown argument (names do not exist in this build for `connect`, so it is refused like any other);
 *   - `auth-check`: `auth`'s own `CREDENTIAL_IN_ARGV` check owns it, and runs first (it is a credential, not a flag);
 *   - `target`: the verb reads it (`why`'s `<file>:<line>`, `off`'s `owner/repo`), and refuses a bad one itself.
 */
export const POSITIONALS = {
    connect: "target",
    auth: "auth-check",
    scan: "refuse",
    why: "target",
    read: "target",
    resume: "target",
    finalize: "refuse",
    report: "refuse",
    status: "refuse",
    off: "target",
    backfill: "refuse",
    erase: "target",
    machines: "target",
    integrations: "target",
};
/** The longest token the refusal names; longer ones are cut with an ellipsis (`unknownCommandWhat`'s rule). */
export const SHOWN_LENGTH = 40;
/** The value of `--flag value` or `--flag=value`, or null. */
export function flagValue(args, name) {
    for (const [i, token] of args.entries()) {
        if (token === name)
            return args[i + 1] ?? null;
        if (token.startsWith(`${name}=`))
            return token.slice(name.length + 1);
    }
    return null;
}
/** What is typed beside a verb's flags: every token that is neither a flag nor a flag's value (`--github alice` names an account, not a repo). */
export function bareTokens(verb, args) {
    const takesNext = (token) => FLAG_TABLE[verb].some((spec) => spec.value && spec.equalsOnly !== true && spec.name === token);
    return args.filter((token, i) => !token.startsWith("-") && !takesNext(args[i - 1]));
}
/** The agents a `--agents` value names (`codex,cursor`): an id, or the start of only one. A name that is neither is returned as it is. */
export function agentsNamed(value, agentIds) {
    const ids = new Set();
    for (const name of value.split(",").map((part) => part.trim().toLowerCase())) {
        const matches = agentIds.filter((id) => id === name || (name !== "" && id.startsWith(name)));
        if (matches.length !== 1)
            return { unknown: name };
        ids.add(matches[0]);
    }
    return { ids: [...ids] };
}
/** `a, b or c`: the registry's ids, named in their order, for a sentence. */
export function orList(items) {
    if (items.length <= 1)
        return items.join("");
    return `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}
/** A short Levenshtein distance; the inputs are flag names, so this stays tiny. */
function editDistance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i += 1) {
        const next = [i];
        for (let j = 1; j <= b.length; j += 1) {
            next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        row = next;
    }
    return row[b.length];
}
/**
 * The nearest of `candidates` within edit distance 2; ties go to the alphabetically first. `connect` only (CEO-6).
 * The candidates are the check's own flag names, so a flag that does not exist is never offered (T7: `--no-backfill` is a flag of `connect`,
 * so it is a candidate, and `--no-backfil` gets it).
 */
export function nearestFlag(name, candidates) {
    let best = null;
    for (const flag of [...candidates].sort()) {
        const distance = editDistance(name, flag);
        if (distance <= 2 && (best === null || distance < best.distance))
            best = { flag, distance };
    }
    return best?.flag ?? null;
}
/**
 * FB1 (review finding 2, ENG-32): the prefix and everything after it, up to a separator (whitespace, a quote, or `>`), is never
 * printed. `vcik_<secret>` becomes `vcik_…`, and `acme/my_vcik_tool` becomes `acme/my_vcik_…`. The prefix comes from
 * `INGEST_TOKEN_PREFIX` and `REVIEW_TOKEN_PREFIX`, never a literal. Every echo of an argv token goes through here.
 */
const CREDENTIAL_PREFIXES = [INGEST_TOKEN_PREFIX, REVIEW_TOKEN_PREFIX];
const CREDENTIAL_RUN = new RegExp(`(${CREDENTIAL_PREFIXES.map((prefix) => prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})[^\\s"'\`“”‘’«»>]*`, "g");
export function redactCredential(text) {
    return text.replace(CREDENTIAL_RUN, "$1…");
}
/**
 * FD3(b): a token a suggested command may print unquoted. Anything else (whitespace, a quote, `$`, `;`, `|`, `&`, `>`, a backtick,
 * a redaction `…`) would be split or run by a shell when the person pastes the line.
 */
const SHELL_SAFE_TOKEN = /^[A-Za-z0-9._/:=@+,-]+$/;
export function isShellSafeToken(token) {
    // 0.17.5 rv175-6: a leading `=` is not safe: zsh's EQUALS option (on by default) expands `=cmd` to that command's path.
    // 0.17.5 rv175-1: a token holding the credential prefix is never printed in a command. Raw it would echo a credential, and redacted
    // (`vcik_…`) it is not a command anyone can run, so the caller's fallback prints instead.
    return SHELL_SAFE_TOKEN.test(token) && !token.startsWith("=") && !token.includes(INGEST_TOKEN_PREFIX);
}
/**
 * 0.17.5 item 4 (P6 scope): `vibecommit <verb> <args…>` when every token is shell-safe, else null. The ONE predicate a printed command
 * uses: `cli.ts` `correctedLine` (did-you-mean, lifted from it) and the rerun lines of `why`, `report` and `finalize`, so they cannot drift.
 */
export function typedLine(verb, args) {
    const tokens = ["vibecommit", verb, ...args];
    return tokens.every(isShellSafeToken) ? tokens.join(" ") : null;
}
/**
 * A rerun line: the command as typed (`typedLine`), with any credential-shaped token redacted as `cli.ts` does for its corrected line
 * (`main()` refuses those before any verb runs, so this costs nothing), or `fallback` when a token is not shell-safe.
 */
export function rerunLine(verb, args, fallback) {
    // `typedLine` refuses a token holding the prefix (rv175-1), so the redaction can never fire here; it stays as `cli.ts` keeps its own.
    const line = typedLine(verb, args);
    return line === null ? fallback : redactCredential(line);
}
/** The text a refusal names: the token with any credential redacted, cut at `SHOWN_LENGTH`, and for `--flag=value` only `--flag=…`. */
export function shownToken(token) {
    const redacted = redactCredential(token);
    const eq = redacted.indexOf("=");
    const text = eq >= 0 ? `${redacted.slice(0, eq)}=…` : redacted;
    return text.length > SHOWN_LENGTH ? `${text.slice(0, SHOWN_LENGTH - 1)}…` : text;
}
/**
 * Check one verb's arguments (everything after the verb). Returns the first refusal, or null when every argument is one the verb
 * takes. `agentIds` is the registry's ids, passed in so this module stays free of the agent code.
 */
export function checkArgs(verb, args, agentIds) {
    const table = FLAG_TABLE[verb];
    // FB5 (review finding 12): `--agent` is never a candidate. It is read from its `=` form only, and a bare `--agent` is ARGUMENT_NEEDS_VALUE.
    const connectFlags = [...FLAG_TABLE.connect.map((spec) => spec.name).filter((name) => name !== "--agent"), "--help"];
    for (let i = 0; i < args.length; i += 1) {
        const token = args[i];
        if (GLOBAL_FLAGS.includes(token))
            continue;
        if (!token.startsWith("-")) {
            if (POSITIONALS[verb] !== "refuse")
                continue;
            return { kind: "unrecognized", shown: shownToken(token), index: i, suggestion: null, accepted: null };
        }
        const eq = token.indexOf("=");
        const name = eq >= 0 ? token.slice(0, eq) : token;
        const spec = table.find((candidate) => candidate.name === name);
        if (spec === undefined) {
            const suggestion = verb === "connect" ? nearestFlag(name, connectFlags) : null;
            return { kind: "unrecognized", shown: shownToken(token), index: i, suggestion, accepted: null };
        }
        if (!spec.value) {
            if (eq >= 0)
                return { kind: "unrecognized", shown: shownToken(token), index: i, suggestion: null, accepted: null };
            continue;
        }
        if (name === "--agents") {
            const value = eq >= 0 ? token.slice(eq + 1) : (args[i + 1] ?? "");
            if (value === "" || value.startsWith("-"))
                return { kind: "needs-value", shown: name };
            const named = agentsNamed(value, agentIds);
            const at = eq >= 0 ? i : i + 1;
            if ("unknown" in named)
                return { kind: "unrecognized", shown: shownToken(named.unknown), index: at, suggestion: null, accepted: agentIds };
            i = at;
            continue;
        }
        if (eq >= 0) {
            const value = token.slice(eq + 1);
            if (value === "" || (name === "--github" && !isGithubLogin(value)))
                return { kind: "needs-value", shown: name };
            if (name === "--agent") {
                if (agentIds.includes(value))
                    continue;
                // A known id that the value is a prefix of, and only one, is the did-you-mean (`codex` gives `codex-cli`).
                const matches = agentIds.filter((id) => id.startsWith(value));
                const suggestion = matches.length === 1 ? `--agent=${matches[0]}` : null;
                return { kind: "unrecognized", shown: shownToken(token), index: i, suggestion, accepted: agentIds };
            }
            continue;
        }
        if (spec.equalsOnly === true)
            return { kind: "needs-value", shown: name };
        const next = args[i + 1];
        if (next === undefined || next.startsWith("-") || (name === "--github" && !isGithubLogin(next)))
            return { kind: "needs-value", shown: name };
        i += 1;
    }
    return null;
}
//# sourceMappingURL=args.js.map