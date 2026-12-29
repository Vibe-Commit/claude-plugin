/**
 * `vibecommit why <file>:<line>[-<end>]`: the recorded conversations behind the commits that made a range of lines (T10, 0.18.0).
 *
 * The client does the git half and the server does the record half, as the design splits them (mcp `explain_code`):
 *   1. The range is mapped to HEAD. With no uncommitted edit in the file, the lines are HEAD's (`side: "head"`). With one, the
 *      working-tree lines are carried through the hunk headers of `git diff -U0 HEAD -- <path>` (`side: "working_tree"`), and lines
 *      that are themselves uncommitted have no history. A range that is uncommitted throughout is answered here, with nothing sent.
 *   2. The commits are `git log --no-patch --format=%H -L <start>,<end>:<path> HEAD`, newest first, full shas, up to the server's cap.
 *   3. `explain_code` answers one page: an entry per (commit, conversation), the coverage it could not see, and the record's notice.
 *
 * WHO IS ASKING (P11's ruling 6; the design's "The capture CLI"). The server leaves the calling session out of a search; this CLI makes
 * its own MCP call, so it says who it is:
 *   - a Cursor shell (any Cursor marker): nothing, so the no-id rule leaves out every conversation the user captured. Cursor wins over
 *     any other id in the environment; when in doubt, nothing is forwarded;
 *   - a Claude Code shell: `caller_session` = `CLAUDE_CODE_SESSION_ID`;
 *   - a Codex shell: `caller_session` = `CODEX_SESSION_ID` (the stream key, the root for a sub-agent), never `CODEX_THREAD_ID`;
 *   - both ids set (one agent started inside the other): nothing, since which one runs this shell cannot be told;
 *   - `caller: "terminal"` only when stdin AND stdout are TTYs and no agent marker or session variable is set. The server honours it
 *     only on the capture CLI's own credential (`client_id` `capture-cli`), which is what `readWithSession` sends.
 *
 * The page is UNTRUSTED JSON: every field is checked, a page that fails the check is unreadable (nothing of it is shown), and a
 * well-formed page from a newer schema is a version skew (update the client), never a malformed answer. The server's own words render
 * as sent, through `terminalSafe`; `--json` carries the page itself, read marker and notice included.
 *
 * @provenance vibecommit-mcp test/fixtures/explain_code_wire/payloads.json — the page shape, pinned by sha in test/explain-code-wire.test.ts
 */
import { readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { DIALECTS } from "../agents/registry.js";
import { envValue } from "../agents/evidence.js";
import { COMMANDS, SIGNIN, WHY } from "../copy/index.js";
import { rerunLine } from "../args.js";
import { renderVerbHelp } from "../verb_help.js";
import { EXIT } from "../exit.js";
import { diffOfFile, gitProbe, isShallowClone, resolveRepoSlug } from "../git.js";
import { emitJson } from "../json.js";
import { asksForSecretPath } from "../mcp/scrub_call.js";
import { mcpUrl } from "../oauth/discovery.js";
import { terminalSafe } from "../printable.js";
import { readWithSession } from "../oauth/signin.js";
import { resolveProjectKey } from "../project.js";
import { WRAP_COLUMNS, paint, wrap } from "../term.js";
import { notAGitRepoBlock, writeFailure, writeLines } from "./context.js";
import { localAnswerLines, tellAboutCommits } from "./why_local.js";
import { channelCommand, installChannel, readSignInCommandFor } from "../install.js";
/** One read, one POST. Generous because it contains a server-side join. */
const READ_TIMEOUT_MS = 15_000;
/** A sha is shown at 7, like every other sha this product prints; the page and `--json` keep the full one. */
const ABBREV = 7;
/** `explain_code`'s own cap on `commits` per call (mcp `EXPLAIN_COMMITS_MAX`). */
export const COMMITS_MAX = 1_000;
/** Far past any source file; a bigger number is a typo, refused as bad arguments rather than sent to git. */
const LINE_MAX = 10_000_000;
const BODY = 2;
const ENTRY = 4;
/**
 * `<file>:<line>` or `<file>:<start>-<end>`. `lastIndexOf` rather than a split, because a path may contain a colon and only the last
 * one can be the range. Digits only (`file:1e3` is not a line), at least 1, and `end` no smaller than `start`.
 */
export function parseTarget(argv) {
    const positional = argv.filter((arg) => !arg.startsWith("-"));
    if (positional.length !== 1)
        return null;
    const raw = positional[0];
    const at = raw.lastIndexOf(":");
    if (at <= 0 || at === raw.length - 1)
        return null;
    const range = /^([0-9]{1,8})(?:-([0-9]{1,8}))?$/.exec(raw.slice(at + 1));
    if (range === null)
        return null;
    const start = Number.parseInt(range[1], 10);
    const end = range[2] === undefined ? start : Number.parseInt(range[2], 10);
    if (start < 1 || end < start || end > LINE_MAX)
        return null;
    return { file: raw.slice(0, at), start, end };
}
/** The hunk headers of a `git diff -U0` output (git's output, never record text). */
export function parseHunks(diff) {
    const hunks = [];
    for (const line of diff.split("\n")) {
        const m = /^@@ -([0-9]+)(?:,([0-9]+))? \+([0-9]+)(?:,([0-9]+))? @@/.exec(line);
        if (m === null)
            continue;
        hunks.push({
            oldStart: Number(m[1]),
            oldCount: m[2] === undefined ? 1 : Number(m[2]),
            newStart: Number(m[3]),
            newCount: m[4] === undefined ? 1 : Number(m[4]),
        });
    }
    return hunks;
}
/**
 * Working-tree lines `start..end` as HEAD lines, through the hunks of `git diff -U0 HEAD`. A line inside a hunk's new side is
 * uncommitted and has no HEAD line; any other line moves by the lines added and removed above it. The answer is the HEAD lines the
 * committed ones map to, first to last (so lines a hunk removed between them are inside it). `null`: every line is uncommitted.
 */
export function mapToHead(hunks, start, end) {
    let first = null;
    let last = null;
    for (let line = start; line <= end; line++) {
        let shift = 0;
        let uncommitted = false;
        for (const h of hunks) {
            if (h.newCount > 0 && line >= h.newStart && line < h.newStart + h.newCount) {
                uncommitted = true;
                break;
            }
            // A pure removal (`+c,0`) sits after new line c; any other hunk is above `line` once its new side ends before it.
            const above = h.newCount === 0 ? h.newStart < line : h.newStart + h.newCount - 1 < line;
            if (above)
                shift += h.oldCount - h.newCount;
        }
        if (uncommitted)
            continue;
        const head = line + shift;
        if (first === null)
            first = head;
        last = head;
    }
    return first === null || last === null ? null : { start: first, end: last };
}
/** How many lines a file holds, as `git diff` and an editor count them. */
function lineCount(text) {
    if (text.length === 0)
        return 0;
    let n = 0;
    for (let i = text.indexOf("\n"); i !== -1; i = text.indexOf("\n", i + 1))
        n++;
    return text.endsWith("\n") ? n : n + 1;
}
/**
 * The git half of `why`, from the repository root `root` and the folder the command ran in. The file must be one git tracks (its
 * repo-relative path comes from `ls-files`, so a path outside the repository, a folder or an untracked file is refused).
 */
export function localHistory(root, cwd, target) {
    // `ls-files` lists a folder's files under the folder's name, so a folder holding one tracked file would pass for that file.
    if (statSync(resolve(cwd, target.file), { throwIfNoEntry: false })?.isDirectory() === true)
        return { kind: "unreadable" };
    const listed = gitProbe(cwd, ["--literal-pathspecs", "ls-files", "-z", "--full-name", "--error-unmatch", "--", target.file]);
    const paths = listed === null ? [] : listed.split("\0").filter((p) => p !== "");
    if (paths.length !== 1)
        return { kind: "unreadable" };
    const path = paths[0];
    const diff = diffOfFile(root, path);
    if (diff === null)
        return { kind: "unreadable" };
    const hunks = parseHunks(diff);
    let side = "head";
    let head = { start: target.start, end: target.end };
    if (hunks.length > 0) {
        let text;
        try {
            text = readFileSync(join(root, path), "utf8");
        }
        catch {
            return { kind: "unreadable" };
        }
        if (target.end > lineCount(text))
            return { kind: "unreadable" };
        const mapped = mapToHead(hunks, target.start, target.end);
        if (mapped === null)
            return { kind: "uncommitted", path };
        side = "working_tree";
        head = mapped;
    }
    const log = gitProbe(root, ["-c", "log.showSignature=false", "log", "--no-color", "--no-patch", "--format=%H", "-L", `${head.start},${head.end}:${path}`, "HEAD"]);
    if (log === null)
        return { kind: "unreadable" };
    const commits = log.split("\n").filter((l) => /^[0-9a-f]{40}$/.test(l));
    if (commits.length === 0)
        return { kind: "unreadable" };
    return { kind: "commits", path, side, head, commits };
}
// ---------------------------------------------------------------------------
// Who is asking.
// ---------------------------------------------------------------------------
/** A session id as Claude Code and Codex mint them: a uuid. Anything else is not forwarded (the server would treat it as no id). */
const SESSION_ID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
/** Cursor's markers: `CURSOR_AGENT` and `CURSOR_INVOKED_AS` (measured, `agents/cursor.ts`) and its conversation id. */
const CURSOR_MARKERS = ["CURSOR_AGENT", "CURSOR_INVOKED_AS", "CURSOR_CONVERSATION_ID"];
/** Every session variable an agent shell may carry. Any one set means this is not a person at a terminal. */
const SESSION_VARIABLES = ["CLAUDE_CODE_SESSION_ID", "CODEX_SESSION_ID", "CODEX_THREAD_ID", ...CURSOR_MARKERS];
/** The caller arguments for this call (see the module docblock). */
export function callerArgs(env, stdinIsTty, stdoutIsTty) {
    if (CURSOR_MARKERS.some((name) => envValue(env, name) !== null))
        return {};
    const claude = envValue(env, "CLAUDE_CODE_SESSION_ID");
    const codex = envValue(env, "CODEX_SESSION_ID");
    if (claude !== null && codex !== null)
        return {};
    const id = claude ?? codex;
    if (id !== null)
        return SESSION_ID.test(id) ? { caller_session: id } : {};
    const agentShell = SESSION_VARIABLES.some((name) => envValue(env, name) !== null) || DIALECTS.some((dialect) => dialect.markedInEnv(env));
    return stdinIsTty && stdoutIsTty && !agentShell ? { caller: "terminal" } : {};
}
/** Did the server report nothing at all: no history, no linked session, and nothing it left out? Only then is the answer empty (exit 4). */
function reportedNothing(page) {
    return page.history.length === 0 && page.contributions.length === 0 && page.contributionsMore === 0 && page.contributionsCut === 0;
}
/** A well-formed page this build does not know (a newer `schema_version`, `state` or ask status): update, don't report. */
export const PAGE_VERSION_SKEW = Object.freeze({ skew: true });
/** A type guard, since TypeScript does not narrow a union on object identity. */
export function isPageSkew(p) {
    return p === PAGE_VERSION_SKEW;
}
const isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v) => typeof v === "number" && Number.isInteger(v) && v >= 0;
const isText = (v) => typeof v === "string";
const textOrNull = (v) => (v === null ? null : isText(v) ? v : undefined);
const texts = (v) => (Array.isArray(v) && v.every(isText) ? v : null);
/** Thrown inside the parse to stop at the first bad field: `malformed` or `skew`. Never escapes `parseExplainPage`. */
class PageRefused {
    skew;
    constructor(skew) {
        this.skew = skew;
    }
}
const bad = () => {
    throw new PageRefused(false);
};
const newer = () => {
    throw new PageRefused(true);
};
const ASK_STATUSES = new Set(["served", "pending", "erased", "unavailable"]);
function parseAsk(v) {
    if (!isRecord(v) || !isCount(v.turn) || !isText(v.status))
        return bad();
    if (!ASK_STATUSES.has(v.status))
        return newer();
    const text = textOrNull(v.text);
    if (text === undefined)
        return bad();
    return { turn: v.turn, status: v.status, text, beforeCommitTurn: v.before_commit_turn === true };
}
function parseEntry(v) {
    if (!isRecord(v) || !isText(v.sha) || !isText(v.found_via) || !isText(v.cite))
        return bad();
    let pullRequest = null;
    if (v.pull_request !== undefined) {
        const p = v.pull_request;
        if (!isRecord(p) || !isCount(p.number))
            return bad();
        const title = textOrNull(p.title);
        const label = p.label === undefined ? null : textOrNull(p.label);
        if (title === undefined || label === undefined)
            return bad();
        pullRequest = { number: p.number, title, label };
    }
    const c = v.conversation;
    if (!isRecord(c) || !isText(c.agent))
        return bad();
    const label = textOrNull(c.label);
    const capturedBy = textOrNull(c.captured_by);
    if (label === undefined || capturedBy === undefined)
        return bad();
    const turns = textOrNull(v.turns);
    if (turns === undefined)
        return bad();
    if (v.commit_turn !== null && !isCount(v.commit_turn))
        return bad();
    if (typeof v.commit_turn_pending !== "boolean")
        return bad();
    const later = texts(v.later_changed_by);
    if (later === null || !Array.isArray(v.asks))
        return bad();
    return {
        sha: v.sha,
        foundVia: v.found_via,
        pullRequest,
        conversation: { label, capturedBy, agent: c.agent },
        turns,
        commitTurn: v.commit_turn,
        commitTurnPending: v.commit_turn_pending,
        laterChangedBy: later,
        asks: v.asks.map(parseAsk),
        cite: v.cite,
    };
}
/** A contribution row, or null when it is not the shape of section C2 (an unknown role or tier is kept as the server wrote it). */
function parseContribution(v) {
    if (!isRecord(v) || !isText(v.sha) || !isText(v.cite) || !isRecord(v.conversation) || !isText(v.conversation.agent) || !isRecord(v.contribution))
        return null;
    const c = v.contribution;
    if (!isText(c.tier) || !isText(c.role) || !isText(c.evidence))
        return null;
    const capturedBy = textOrNull(v.conversation.captured_by);
    if (capturedBy === undefined)
        return null;
    return {
        sha: v.sha,
        conversation: { capturedBy, agent: v.conversation.agent },
        cite: v.cite,
        tier: c.tier,
        role: c.role,
        evidence: c.evidence,
        hops: isCount(c.hops) ? c.hops : 0,
        foundSha: isText(c.found_sha) ? c.found_sha : null,
    };
}
function parseCoverage(v) {
    if (!isRecord(v) || !isCount(v.unprocessed))
        return bad();
    const noCapture = texts(v.no_capture);
    const pullRequests = texts(v.pull_requests);
    const notes = texts(v.notes);
    if (noCapture === null || pullRequests === null || notes === null || !Array.isArray(v.unresolved))
        return bad();
    const unresolved = v.unresolved.map((u) => (isRecord(u) && isText(u.sha) && isText(u.from) ? { sha: u.sha, from: u.from } : bad()));
    const squashHop = textOrNull(v.squash_hop);
    const recordingSince = textOrNull(v.recording_since);
    if (squashHop === undefined || recordingSince === undefined)
        return bad();
    if (v.no_capture_more !== undefined && !isCount(v.no_capture_more))
        return bad();
    if (v.uncommitted !== undefined && !isText(v.uncommitted))
        return bad();
    const ex = v.your_sessions_excluded;
    if (!isRecord(ex) || !isCount(ex.count) || !isText(ex.reason) || (ex.fix !== undefined && !isText(ex.fix)))
        return bad();
    const t = v.turns;
    if (!isRecord(t) || !isCount(t.pending) || !isCount(t.erased) || !isCount(t.unavailable))
        return bad();
    return {
        uncommitted: v.uncommitted ?? null,
        unprocessed: v.unprocessed,
        noCapture,
        noCaptureMore: v.no_capture_more ?? 0,
        unresolved,
        squashHop,
        recordingSince,
        pullRequests,
        excluded: { count: ex.count, reason: ex.reason, fix: ex.fix ?? null },
        turns: { pending: t.pending, erased: t.erased, unavailable: t.unavailable },
        notes,
    };
}
/**
 * The page, or `PAGE_VERSION_SKEW` (well-formed, newer), or `null` (malformed). Skew is checked first and only on a STRING version or
 * state: a missing or non-string one is malformed in every version, never excused as a newer server.
 */
export function parseExplainPage(document) {
    if (!isRecord(document) || !isText(document.schema_version) || !isText(document.state))
        return null;
    if (document.schema_version !== "1" || document.state !== "history")
        return PAGE_VERSION_SKEW;
    try {
        const readId = textOrNull(document.read_id);
        if (readId === undefined || !isText(document.notice) || !Array.isArray(document.history))
            return bad();
        const next = document.next;
        // `send_rest`: every sha this call carried is done and some were never sent (only after a cursor, which this verb never follows).
        if (!isRecord(next) || (next.action !== "done" && next.action !== "continue" && next.action !== "send_rest"))
            return bad();
        return {
            readId,
            notice: document.notice,
            history: document.history.map(parseEntry),
            coverage: parseCoverage(document.coverage),
            more: next.action !== "done",
            contributions: Array.isArray(document.contributions)
                ? document.contributions.flatMap((row) => {
                    const parsed = parseContribution(row);
                    return parsed === null ? [] : [parsed];
                })
                : [],
            contributionsMore: isCount(document.contributions_more) ? document.contributions_more : 0,
            contributionsCut: isCount(document.contributions_cut) ? document.contributions_cut : 0,
        };
    }
    catch (refused) {
        if (refused instanceof PageRefused)
            return refused.skew ? PAGE_VERSION_SKEW : null;
        throw refused;
    }
}
/** An `isError` answer's `error` field (`invalid_arguments`, `rate_limited`, `missing_org_context`, `tool_retired`, …) and its wait. */
export function parseExplainError(document) {
    if (!isRecord(document) || !isText(document.error))
        return null;
    return { error: document.error, retryAfterSeconds: isCount(document.retry_after_seconds) ? document.retry_after_seconds : null };
}
// ---------------------------------------------------------------------------
// Rendering.
// ---------------------------------------------------------------------------
/**
 * §13.6's block from copy constants. ⚠ A COPY SINK, registered as one in `test/copy-inline-literals` (`errorCopy: [0, 1, 2, 3]`): a
 * literal handed here reaches `renderErrorBlock` with no other gate seeing it.
 */
function errorCopy(code, what, why, fixLabel, fix) {
    return { code, what, why: [why], fixLabel, fixes: [fix] };
}
/** §13.6's shape on stderr, or under `--json` one document on stdout. The fix commands go through the install channel. */
function fail(ctx, json, copy, code) {
    writeFailure(ctx, { kind: "bad", ...copy, fixes: copy.fixes.map((fix) => channelCommand(ctx.env, ctx.selfPath, fix)) }, json ? "why" : null);
    return code;
}
const short = (sha) => terminalSafe(sha).slice(0, ABBREV);
/**
 * `wrap`, with any word too long for the line broken into pieces that fit. `wrap` keeps a long word whole on its own line, which is right
 * for a path or a URL (copyable) and wrong for a prompt someone typed, which can hold a minified line or a blob with no space in it.
 */
function wrapHard(text, indent, hanging = indent) {
    const room = WRAP_COLUMNS - Math.max(indent, hanging);
    const words = text.split(/\s+/).flatMap((word) => {
        const chars = [...word];
        if (chars.length <= room)
            return [word];
        const pieces = [];
        for (let i = 0; i < chars.length; i += room)
            pieces.push(chars.slice(i, i + room).join(""));
        return pieces;
    });
    return wrap(words.join(" "), indent, hanging);
}
/** `label`, two spaces, then `text` wrapped hard beside it. `wrap` folds every run of spaces into one, so the gap is laid in after it. */
function labelled(label, text, indent, hanging) {
    const at = indent + [...label].length + 2;
    const lines = wrapHard(text, at, hanging);
    if (lines.length > 0)
        lines[0] = `${" ".repeat(indent)}${label}  ${lines[0].slice(at)}`;
    return lines;
}
/** The target as the reader typed it: `path:start` or `path:start-end`. */
function targetText(path, target) {
    return `${path}:${target.start}${target.end === target.start ? "" : `-${target.end}`}`;
}
function entryLines(ctx, e) {
    const out = labelled(short(e.sha), terminalSafe(e.foundVia), BODY, ENTRY);
    if (e.conversation.label !== null) {
        out.push(...wrapHard(terminalSafe(e.conversation.label), ENTRY));
        if (e.commitTurnPending)
            out.push(...wrap(WHY.onlyTheTitle, ENTRY));
    }
    else
        out.push(...wrap(WHY.untitled, ENTRY));
    const meta = [];
    if (e.conversation.capturedBy !== null)
        meta.push(terminalSafe(e.conversation.capturedBy));
    meta.push(terminalSafe(e.conversation.agent));
    if (e.turns !== null)
        meta.push(WHY.turns(terminalSafe(e.turns)));
    if (e.commitTurnPending) {
        if (e.conversation.label === null)
            meta.push(WHY.committingTurnPending);
    }
    else if (e.commitTurn !== null)
        meta.push(WHY.committedIn(String(e.commitTurn)));
    out.push(...wrapHard(meta.join(" · "), ENTRY));
    if (e.pullRequest !== null) {
        const pr = [WHY.pullRequest(String(e.pullRequest.number))];
        if (e.pullRequest.title !== null)
            pr[0] += ` ${terminalSafe(e.pullRequest.title)}`;
        if (e.pullRequest.label !== null)
            pr.push(terminalSafe(e.pullRequest.label));
        out.push(...wrapHard(pr.join(" · "), ENTRY));
    }
    if (e.commitTurnPending && e.asks.some((ask) => ask.beforeCommitTurn))
        out.push(...wrap(WHY.askedBefore, ENTRY));
    for (const ask of e.asks) {
        const label = WHY.turnLabel(String(ask.turn));
        const body = ask.status === "served" && ask.text !== null
            ? `> ${terminalSafe(ask.text)}`
            : ask.status === "erased"
                ? WHY.askErased
                : ask.status === "unavailable"
                    ? WHY.askUnavailable
                    : WHY.askPending;
        out.push(...labelled(label, body, ENTRY, ENTRY + label.length + 4).map((l) => paint(ctx.colour, "muted", l)));
    }
    if (e.laterChangedBy.length > 0)
        out.push(...wrap(WHY.laterChangedBy(e.laterChangedBy.map(short).join(", ")), ENTRY));
    out.push(...wrapHard(`${WHY.citeLabel} ${terminalSafe(e.cite)}`, ENTRY, ENTRY + 2));
    return out;
}
/** One linked session: its role and tier, who captured it, the evidence sentence as the server stated it, and how to read it. */
function contributionLines(row) {
    // Held in a variable on purpose: `labelled` here is this file's own wrapper, not the §13.5 status gutter that `copy-width` derives from call arguments.
    const kind = terminalSafe(WHY.contributionTier(row.role, row.tier, row.hops));
    const out = labelled(short(row.sha), kind, BODY, ENTRY);
    const meta = [row.conversation.capturedBy === null ? null : terminalSafe(row.conversation.capturedBy), terminalSafe(row.conversation.agent)].filter((m) => m !== null);
    out.push(...wrapHard(meta.join(" · "), ENTRY));
    // The evidence's own commit, whenever it is not the one asked about: a sentence about a rewritten or merged commit must not read as being about this one.
    if (row.foundSha !== null && row.foundSha !== row.sha)
        out.push(...wrapHard(WHY.contributionFoundAt(short(row.foundSha)), ENTRY));
    out.push(...wrapHard(terminalSafe(row.evidence), ENTRY));
    out.push(...wrapHard(`${WHY.citeLabel} ${terminalSafe(row.cite)}`, ENTRY, ENTRY + 2));
    return out;
}
function coverageLines(ctx, c, local) {
    const lines = [];
    const add = (text, muted = false) => {
        for (const l of wrapHard(text, ENTRY))
            lines.push(muted ? paint(ctx.colour, "muted", l) : l);
    };
    if (c.noCapture.length > 0) {
        const shas = c.noCapture.map(short).join(", ");
        add(c.noCaptureMore > 0 ? WHY.noCaptureMore(shas, String(c.noCaptureMore)) : WHY.noCapture(shas));
    }
    for (const u of c.unresolved)
        add(WHY.unresolved(short(u.sha), short(u.from)));
    if (c.turns.pending > 0)
        add(WHY.turnsPending(c.turns.pending));
    if (c.turns.erased > 0)
        add(WHY.turnsErased(c.turns.erased));
    if (c.turns.unavailable > 0)
        add(WHY.turnsUnavailable(c.turns.unavailable));
    if (c.unprocessed > 0)
        add(WHY.unprocessed(c.unprocessed));
    for (const l of local)
        add(l);
    if (c.excluded.count > 0) {
        add(WHY.excluded(c.excluded.count, terminalSafe(c.excluded.reason)));
        if (c.excluded.fix !== null)
            add(terminalSafe(c.excluded.fix), true);
    }
    for (const text of [c.uncommitted, c.squashHop, c.recordingSince, ...c.pullRequests])
        if (text !== null)
            add(terminalSafe(text));
    for (const note of c.notes)
        add(terminalSafe(note), true);
    return lines.length === 0 ? [] : ["", ...wrap(WHY.coverageHeading, BODY), ...lines];
}
/** The text screen. Exit 0 with an entry, 4 with none. */
function renderPage(ctx, page, heading, local) {
    const lines = [...wrapHard(terminalSafe(page.notice), BODY).map((l) => paint(ctx.colour, "muted", l)), ""];
    if (page.history.length === 0)
        lines.push(...wrap(WHY.noHistory, BODY));
    else {
        lines.push(...wrapHard(heading, BODY));
        for (const entry of page.history)
            lines.push("", ...entryLines(ctx, entry));
    }
    if (page.contributions.length > 0 || page.contributionsMore > 0 || page.contributionsCut > 0) {
        lines.push("", ...wrapHard(WHY.contributionsHeading, BODY));
        for (const row of page.contributions)
            lines.push("", ...contributionLines(row));
        if (page.contributionsMore > 0)
            lines.push("", ...wrap(WHY.contributionsMore(page.contributionsMore), BODY));
        if (page.contributionsCut > 0)
            lines.push("", ...wrap(WHY.contributionsCut, BODY));
    }
    lines.push(...coverageLines(ctx, page.coverage, local));
    if (page.more)
        lines.push("", ...wrap(WHY.moreHistory, BODY));
    if (page.readId !== null)
        lines.push("", paint(ctx.colour, "muted", `  ${WHY.readMarker(terminalSafe(page.readId))}`));
    writeLines(ctx.stdout, lines);
    return reportedNothing(page) ? EXIT.empty : EXIT.ok;
}
// ---------------------------------------------------------------------------
// The read lane. Every arm branches; none exits 0 and silent.
// ---------------------------------------------------------------------------
/** `authorizedAccessToken`'s outcomes: `no-session` and `expired` exit 3 (sign in); the rest are failures of this attempt. */
function notAuthorized(ctx, json, authorized, rerun) {
    switch (authorized.kind) {
        case "no-session":
            return fail(ctx, json, errorCopy("NOT_SIGNED_IN", WHY.signedOutWhat, WHY.signedOutWhy, WHY.signedOutFix, readSignInCommandFor(ctx.env, ctx.selfPath)), EXIT.notConnected);
        case "expired":
            return fail(ctx, json, errorCopy("SIGNIN_ENDED", SIGNIN.expiredWhat, SIGNIN.expiredWhy, SIGNIN.expiredFix, readSignInCommandFor(ctx.env, ctx.selfPath)), EXIT.notConnected);
        case "busy":
            return fail(ctx, json, errorCopy("SIGNIN_BUSY", SIGNIN.busyWhat, SIGNIN.busyWhy, SIGNIN.busyFix, rerun), EXIT.failure);
        case "unreachable":
            return fail(ctx, json, errorCopy("RECORD_SERVICE_UNREACHABLE", WHY.unreachableWhat, WHY.unreachableWhy, WHY.readFix, rerun), EXIT.failure);
        case "malformed":
        case "ok":
            // `ok` is unreachable by construction (`readWithSession` wraps only a NON-ok outcome); rendered, not thrown.
            return fail(ctx, json, errorCopy("RECORD_ANSWER_UNREADABLE", WHY.malformedWhat, WHY.malformedWhy, WHY.readFix, rerun), EXIT.failure);
    }
}
function skew(ctx, json) {
    // The remedy follows the channel: the plugin is reinstalled, an npm install is updated.
    return fail(ctx, json, installChannel(ctx.env, ctx.selfPath).kind === "plugin"
        ? errorCopy("CLIENT_TOO_OLD", WHY.skewWhat, WHY.skewWhy, WHY.skewFix, COMMANDS.pluginInstall)
        : errorCopy("CLIENT_TOO_OLD", WHY.skewWhat, WHY.skewWhy, WHY.skewFixNpm, COMMANDS.npmUpdate), EXIT.failure);
}
/** A tool error (`isError: true`), by its `error`. */
function toolError(ctx, json, document, rerun) {
    const e = parseExplainError(document);
    switch (e?.error) {
        case "rate_limited":
            return fail(ctx, json, errorCopy("RECORD_RATE_LIMITED", WHY.rateLimitedWhat, e.retryAfterSeconds === null ? WHY.rateLimitedWhyUnknown : WHY.rateLimitedWhy(e.retryAfterSeconds), WHY.rateLimitedFix, rerun), EXIT.failure);
        case "missing_org_context":
            return fail(ctx, json, errorCopy("NOT_SIGNED_IN", WHY.signedOutWhat, WHY.signedOutWhy, WHY.signedOutFix, readSignInCommandFor(ctx.env, ctx.selfPath)), EXIT.notConnected);
        case "tool_retired":
            return skew(ctx, json);
        default:
            // `invalid_arguments` (this client sent something the server refused: a bug to report), `read_failed` (the copy says try again)
            // and anything newer.
            return fail(ctx, json, errorCopy("RECORD_SERVICE_ERROR", WHY.serverErrorWhat, WHY.serverErrorWhy, WHY.readFix, rerun), EXIT.failure);
    }
}
export async function why(ctx, argv, deps = {}) {
    // Check-first, before anything else. Reads and writes nothing.
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "why"; // an identifier, not a literal, at the writer: `copy-inline-literals` follows argument positions
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    const json = argv.includes("--json");
    const target = parseTarget(argv);
    if (target === null) {
        return fail(ctx, json, errorCopy("WHY_NEEDS_FILE_AND_LINE", WHY.usageWhat, WHY.usageWhy, WHY.usageFix, COMMANDS.why), EXIT.usage);
    }
    // Every "this again" line reruns the command as typed; `whyShape` only when a typed token is not shell-safe.
    const rerun = rerunLine("why", argv, COMMANDS.whyShape);
    const root = resolveProjectKey(ctx.cwd);
    if (root === null) {
        writeFailure(ctx, notAGitRepoBlock(ctx), json ? "why" : null);
        return EXIT.failure;
    }
    // Before any history is read: on a shallow clone the answer would be plausible and wrong, and this is a refusal, not an absence.
    if (isShallowClone(root)) {
        return fail(ctx, json, errorCopy("SHALLOW_CLONE", WHY.shallowWhat, WHY.shallowWhy, WHY.shallowFix, WHY.shallowFixCommand), EXIT.failure);
    }
    const local = localHistory(root, ctx.cwd, target);
    if (local.kind === "unreadable") {
        return fail(ctx, json, errorCopy("LINE_HISTORY_FAILED", WHY.historyWhat, WHY.historyWhy, WHY.historyFix, rerun), EXIT.failure);
    }
    const lines = { start: target.start, end: target.end };
    if (local.kind === "uncommitted") {
        // An answer, not a failure: there is no commit to ask about, and nothing was sent.
        if (json)
            emitJson(ctx.stdout, "why", "uncommitted", { target: { path: local.path, lines, side: "working_tree" }, page: null });
        else
            writeLines(ctx.stdout, [...wrap(WHY.uncommittedWhat, BODY), ...wrap(WHY.uncommittedFix, BODY)]);
        return EXIT.empty;
    }
    if (asksForSecretPath("explain_code", { path: local.path })) {
        // ⛔ The path is said nowhere, not in the document either.
        if (json)
            emitJson(ctx.stdout, "why", "secret_path", { target: { path: null, lines, side: local.side }, page: null });
        else
            writeLines(ctx.stdout, wrap(WHY.secretPath, BODY));
        return EXIT.empty;
    }
    const endpoint = mcpUrl(ctx.env);
    if (endpoint === null) {
        // `mcpUrl` is null only for a refused VIBECOMMIT_MCP_URL, so a rerun fails the same way; the fix is the variable.
        return fail(ctx, json, errorCopy("SIGNIN_SERVICE_NOT_FOUND", SIGNIN.noServerWhat, SIGNIN.noServerRefusedWhy, SIGNIN.noServerRefusedFix, SIGNIN.noServerRefusedCommand), EXIT.failure);
    }
    const commits = local.commits.slice(0, COMMITS_MAX);
    const stdoutIsTty = ctx.stdout.isTTY === true;
    const args = {
        repo: resolveRepoSlug(root),
        path: local.path,
        side: local.side,
        commits,
        rev: "HEAD",
        ...callerArgs(ctx.env, ctx.stdinIsTty, stdoutIsTty),
    };
    const later = await tellAboutCommits(ctx, root, args.repo, commits);
    const read = deps.read ?? readWithSession;
    const outcome = await read(endpoint, "explain_code", args, {
        home: ctx.home,
        fetch,
        nowMs: () => ctx.now().getTime(),
        read: { fetch, timeoutMs: READ_TIMEOUT_MS },
    });
    switch (outcome.kind) {
        case "not-authorized":
            return notAuthorized(ctx, json, outcome.authorized, rerun);
        case "unauthorized":
            // A 401 that survived one refresh and one retry. The bearer is dead.
            return fail(ctx, json, errorCopy("NOT_SIGNED_IN", WHY.signedOutWhat, WHY.signedOutWhy, WHY.signedOutFix, readSignInCommandFor(ctx.env, ctx.selfPath)), EXIT.notConnected);
        case "unreachable":
            return fail(ctx, json, errorCopy("RECORD_SERVICE_UNREACHABLE", WHY.unreachableWhat, WHY.unreachableWhy, WHY.readFix, rerun), EXIT.failure);
        case "rpc-error":
            // Never a bare HTTP status or a raw JSON-RPC code on screen (§13.6).
            return fail(ctx, json, errorCopy("RECORD_SERVICE_ERROR", WHY.serverErrorWhat, WHY.serverErrorWhy, WHY.readFix, rerun), EXIT.failure);
        case "malformed":
            return fail(ctx, json, errorCopy("RECORD_ANSWER_UNREADABLE", WHY.malformedWhat, WHY.malformedWhy, WHY.readFix, rerun), EXIT.failure);
        case "ok":
            break;
    }
    // `isError` rides the same envelope as a page.
    if (outcome.isError)
        return toolError(ctx, json, outcome.document, rerun);
    const parsed = parseExplainPage(outcome.document);
    if (parsed === null) {
        return fail(ctx, json, errorCopy("RECORD_ANSWER_UNREADABLE", WHY.malformedWhat, WHY.malformedWhy, WHY.readFix, rerun), EXIT.failure);
    }
    if (isPageSkew(parsed))
        return skew(ctx, json);
    const page = parsed;
    const here = localAnswerLines(ctx, outcome.document, later, root);
    const asked = [...(local.commits.length > commits.length ? [WHY.commitsCapped(commits.length, local.commits.length)] : []), ...here.lines];
    if (json) {
        const outcomeName = reportedNothing(page) ? "empty" : "history";
        emitJson(ctx.stdout, "why", outcomeName, {
            target: {
                path: local.path,
                lines,
                side: local.side,
                head_lines: local.head,
                commits: local.commits.length,
                commits_asked: commits.length,
            },
            // The page as the server sent it: notice, read marker, entries, coverage and `next`.
            page: outcome.document,
        });
        return reportedNothing(page) ? EXIT.empty : EXIT.ok;
    }
    const coverage = { ...page.coverage, noCapture: page.coverage.noCapture.filter((sha) => !here.said.has(sha)) };
    return renderPage(ctx, { ...page, coverage }, WHY.heading(terminalSafe(targetText(local.path, target))), asked);
}
//# sourceMappingURL=why.js.map