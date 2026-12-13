/**
 * `vibecommit read <conversation>`: write a recorded conversation to a file an agent can search and read in ranges (the file lane, RU2).
 *
 * - TRANSPORT: `readWithSession` (one `tools/call` POST, refresh once, retry once), the session path `why` uses, calling `read_conversation`. It never
 *   prompts and never opens a browser: no session, or an ended one, exits 3 (plan section 2.6).
 * - PAGES: the outline (`read_conversation {conversation}`), then the turns in chunks of `MAX_TURNS_PER_CALL`, each followed through `next.call` unchanged
 *   (the page contract: `test/fixtures/read_conversation/README.md`). Every page names the version it read, and a later page may name a newer one (a live
 *   conversation gains turns). A `cursor_stale` answer, or a turn whose time differs from the outline's for the same number (a renumbering), restarts the
 *   read ONCE (D17: the address names no version). The header names the first and the last version read.
 * - RATE LIMIT (D8, wait and resume): a `rate_limited` answer prints one line, waits `retry_after_seconds` (at least `MIN_WAIT_SECONDS`), and repeats the same
 *   call. All waits of one run share `MAX_TOTAL_WAIT_SECONDS`, at most `MAX_CONSECUTIVE_WAITS` come in a row, and the whole run stops by
 *   `MAX_RUN_SECONDS`, so one run fits inside an agent's shell-command timeout (Claude Code's default is 120 s). A wait that would pass a bound, or an
 *   answer with no usable wait, is not waited: the turn pages read so far and the next call are saved beside the file (`.partial-<key>.json`, mode 0600,
 *   sealed with a key in capture's own state folder), it exits 1 (`READ_RATE_LIMITED`, or `READ_TIME_LIMIT` for the run's time) naming when to run it
 *   again, and the same command continues from the saved call. SIGINT and SIGTERM save the same way. A saved read is used once: it is removed as it is
 *   read, and refused when its seal fails, it is from the future, or it is older than `PARTIAL_MAX_AGE_MS`. A resumed read reads the outline again and
 *   starts over when a turn already read is gone or changed (the conversation forked below the saved place).
 * - THE FOLDER: `<workspace>/.vibecommit/conversations/`, the workspace being the git work tree (else the folder it was run in). It is refused when
 *   `.vibecommit` or `conversations` is a link or not a folder, when it is capture's own `~/.vibecommit` (run from the home folder outside a repository), or,
 *   in a git work tree, when git would not ignore EVERY file it writes (the file, or each file of the folder form, and the saved read). `.vibecommit/.gitignore`
 *   is written as `*` when absent, and gains a `*` line when it has none.
 * - THE FILE: header (notice, label, repo, agent, captured by, version, view, turns, lines, written time, open or closed), an index of at most
 *   `MAX_INDEX_LINES` lines giving each turn's line range, then one section per turn whose heading carries the read marker of the page that served it.
 *   Past `MAX_FILE_BYTES` it is a folder: `index.md` plus one file per range of whole turns.
 * - WRITE (AM9): a temporary file in the same folder, then `rename`; a folder is built under a temporary name and renamed into place, the previous one moved
 *   aside first and moved BACK if the rename fails. A failed run leaves the previous file or folder as it was.
 * - OUTPUT: line 1 is the read marker, never wrapped or cut (a split marker fails its MAC and the text is stored unstubbed); then the absolute path, the
 *   line count and a token estimate, the first index lines, and the exact command that reads the index.
 *
 * Every string the server sends is untrusted text. Prompt and answer text is quoted line by line (`> `); every server string on a structural line (the
 * label, a time, a file, a tool call, a fold, an elision, a reason) is written as a JSON string unless it has a time's, a sha's or a marker's exact shape,
 * so a line in a conversation cannot pose as a heading, an index entry or a fact of the file.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { writeFileAtomic } from "../atomic_write.js";
import { READ, SIGNIN, WHY } from "../copy/index.js";
import { EXIT } from "../exit.js";
import { channelCommand, readSignInCommandFor } from "../install.js";
import { mcpUrl } from "../oauth/discovery.js";
import { stateDir } from "../paths.js";
import { readWithSession } from "../oauth/signin.js";
import { terminalSafe } from "../printable.js";
import { spawnTimeoutMs } from "../spawn_budget.js";
import { renderVerbHelp } from "../verb_help.js";
import { writeFailure, writeLines } from "./context.js";
/** The MCP tool this verb reads through. */
export const READ_TOOL = "read_conversation";
/** The most turns one `turns` argument names (the page contract's cap). */
export const MAX_TURNS_PER_CALL = 50;
/** A file past this many bytes is written as a folder of parts (plan section 2.6). */
export const MAX_FILE_BYTES = 256 * 1024;
/** The index's most lines (plan section 2.6): past it, one line covers several turns. */
export const MAX_INDEX_LINES = 200;
/** All rate-limit waits of one run (D8): short enough that a run fits inside a 120 s shell-command timeout. */
export const MAX_TOTAL_WAIT_SECONDS = 90;
/** The shortest wait: a `retry_after_seconds` of 0 is waited as this, so a limited read never loops without pause. */
export const MIN_WAIT_SECONDS = 1;
/** The most rate-limit answers in a row before the run saves its progress and stops. */
export const MAX_CONSECUTIVE_WAITS = 10;
/** The whole run, calls included (D8): it stops by then and saves its place, inside an agent's 120 s shell-command timeout. */
export const MAX_RUN_SECONDS = 100;
/** The most pages one run reads (rate-limit answers are not pages): a server that never says `done` cannot keep it running. */
export const MAX_PAGES = 2000;
/** A saved read older than this is started over. */
export const PARTIAL_MAX_AGE_MS = 60 * 60 * 1000;
/** A saved read stamped later than this past now is refused (a clock step, or a planted file). */
const PARTIAL_SKEW_MS = 60 * 1000;
/** The key saved reads are sealed with, in capture's own state folder (never in the workspace). */
const PARTIAL_KEY_FILE = "read-partial.key";
/** The name `git check-ignore` is asked about before anything is read. */
const PROBE_NAME = ".probe";
/** How many index lines the summary repeats. */
const SUMMARY_INDEX_LINES = 8;
const READ_TIMEOUT_MS = 15_000;
const GIT_TIMEOUT_MS = 5_000;
const TOKEN_RE = /^[A-Za-z0-9_.:-]{1,256}$/;
const TURNS_RE = /^([1-9][0-9]{0,6})(?:-([1-9][0-9]{0,6}))?$/;
const VIEWS = ["compact", "prompts"];
const STATUSES = new Set(["served", "erased", "unavailable", "pending"]);
function parseArgs(argv) {
    let conversation = null;
    let positionals = 0;
    let turns = null;
    let turnsArg = "";
    let view = "compact";
    for (let i = 0; i < argv.length; i += 1) {
        const a = argv[i];
        const eq = a.indexOf("=");
        const name = a.startsWith("--") && eq !== -1 ? a.slice(0, eq) : a;
        const value = () => (a.startsWith("--") && eq !== -1 ? a.slice(eq + 1) : (argv[++i] ?? ""));
        if (name === "--turns") {
            turnsArg = value();
            const m = TURNS_RE.exec(turnsArg);
            const from = m === null ? NaN : Number(m[1]);
            const to = m === null ? NaN : m[2] === undefined ? from : Number(m[2]);
            turns = m === null || to < from ? "bad" : { from, to };
        }
        else if (name === "--view") {
            const v = value();
            view = VIEWS.includes(v) ? v : "bad";
        }
        else if (!a.startsWith("-")) {
            positionals += 1;
            if (conversation === null)
                conversation = a;
        }
    }
    return { conversation, positionals, turns, turnsArg, view };
}
/** The command as typed, for a rerun line (the token is checked by TOKEN_RE, the range by TURNS_RE, the view by VIEWS: all shell-safe). */
function rerunOf(args, conversation) {
    return READ.rerunCommand(conversation) + (args.turns === null ? "" : ` --turns ${args.turnsArg}`) + (args.view === "compact" ? "" : ` --view ${args.view}`);
}
// ---------------------------------------------------------------------------
// Failures
// ---------------------------------------------------------------------------
function errorCopy(code, what, why, fixLabel, fixes) {
    return { code, what, why: [why], fixLabel, fixes };
}
/** A failure block on stderr; every fix line follows the install channel. */
function fail(ctx, copy, exit) {
    writeFailure(ctx, { kind: "bad", ...copy, fixes: copy.fixes.map((f) => channelCommand(ctx.env, ctx.selfPath, f)) });
    return exit;
}
function notAuthorized(ctx, authorized, rerun) {
    switch (authorized.kind) {
        case "no-session":
            return fail(ctx, errorCopy("NOT_SIGNED_IN", WHY.signedOutWhat, WHY.signedOutWhy, WHY.signedOutFix, [readSignInCommandFor(ctx.env, ctx.selfPath)]), EXIT.notConnected);
        case "expired":
            return fail(ctx, errorCopy("SIGNIN_ENDED", SIGNIN.expiredWhat, SIGNIN.expiredWhy, SIGNIN.expiredFix, [readSignInCommandFor(ctx.env, ctx.selfPath)]), EXIT.notConnected);
        case "busy":
            return fail(ctx, errorCopy("SIGNIN_BUSY", SIGNIN.busyWhat, SIGNIN.busyWhy, SIGNIN.busyFix, [rerun]), EXIT.failure);
        case "unreachable":
            return fail(ctx, errorCopy("RECORD_SERVICE_UNREACHABLE", WHY.unreachableWhat, WHY.unreachableWhy, WHY.readFix, [rerun]), EXIT.failure);
        case "malformed":
        case "ok":
            return fail(ctx, errorCopy("RECORD_ANSWER_UNREADABLE", WHY.malformedWhat, WHY.malformedWhy, WHY.readFix, [rerun]), EXIT.failure);
    }
}
const obj = (v) => (v !== null && typeof v === "object" && !Array.isArray(v) ? v : {});
const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === "string" ? v : null);
const int = (v) => (typeof v === "number" && Number.isInteger(v) ? v : null);
/** One line of server text, safe to write: no control or format characters, no newline. */
const line1 = (v) => (typeof v === "string" ? terminalSafe(v) : "");
/** Server text of several lines, safe to write. */
const lines = (v) => (typeof v === "string" ? terminalSafe(v, true).split("\n") : []);
/** A server string on a structural line: a JSON string, so it reads as data and cannot pose as structure. */
const q = (v) => JSON.stringify(line1(v));
/** Only ASCII letters, digits and `allowed`, and not empty: a value that can be written bare (a time, a sha, a marker). */
function only(text, allowed, max) {
    if (text === "" || text.length > max)
        return false;
    for (const c of text) {
        const code = c.charCodeAt(0);
        const alnum = (code >= 0x30 && code <= 0x39) || (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a);
        if (!alnum && !allowed.includes(c))
            return false;
    }
    return true;
}
/** A time as served (`2026-11-30T16:01:00.000Z`) is written bare; anything else is quoted. */
const timeText = (v) => (typeof v === "string" && only(v, "-:.TZ+", 40) ? v : q(v));
/** A read marker is written bare when it has a marker's shape, so the stub can find it; anything else is quoted. */
const markerText = (v) => (typeof v === "string" && v.startsWith("vrr_") && only(v, "._-", 256) ? v : q(v));
/** A capture id is written bare when it has an id's shape (letters, digits, `-`); anything else is quoted. */
const idText = (v) => (typeof v === "string" && only(v, "-", 64) ? v : q(v));
/** A commit sha, first 12 characters, or nothing. */
const shaText = (v) => (typeof v === "string" && only(v, "", 64) ? v.slice(0, 12) : "");
function versionOf(doc) {
    const v = obj(doc.version);
    const captureId = str(v.capture_id);
    const capturedAt = str(v.captured_at);
    if (captureId === null || capturedAt === null)
        return null;
    return { captureId, capturedAt, turnsTotal: int(v.turns_total) };
}
function freshProgress(key, conversation) {
    return { v: 2, key, outlineDocs: [], outlineNext: { conversation }, turnDocs: [], requestedTo: 0, turnNext: null };
}
/** One call, repeated after each rate-limit wait while the run's bounds allow (D8): its total wait, its waits in a row, and its time. */
async function callPage(s, args) {
    let inRow = 0;
    const elapsedMs = () => s.clock() - s.startedAt;
    for (;;) {
        if (s.pages >= MAX_PAGES)
            return { kind: "exit", code: fail(s.ctx, errorCopy("RECORD_ANSWER_UNREADABLE", WHY.malformedWhat, WHY.malformedWhy, WHY.readFix, [s.rerun]), EXIT.failure) };
        if (elapsedMs() >= MAX_RUN_SECONDS * 1000)
            return { kind: "stopped", reason: "time", seconds: 0 };
        const outcome = await s.read(s.endpoint, READ_TOOL, args, {
            home: s.ctx.home,
            fetch,
            nowMs: () => s.ctx.now().getTime(),
            read: { fetch, timeoutMs: READ_TIMEOUT_MS },
        });
        switch (outcome.kind) {
            case "not-authorized":
                return { kind: "exit", code: notAuthorized(s.ctx, outcome.authorized, s.rerun) };
            case "unauthorized":
                return { kind: "exit", code: fail(s.ctx, errorCopy("NOT_SIGNED_IN", WHY.signedOutWhat, WHY.signedOutWhy, WHY.signedOutFix, [readSignInCommandFor(s.ctx.env, s.ctx.selfPath)]), EXIT.notConnected) };
            case "unreachable":
                return { kind: "exit", code: fail(s.ctx, errorCopy("RECORD_SERVICE_UNREACHABLE", WHY.unreachableWhat, WHY.unreachableWhy, WHY.readFix, [s.rerun]), EXIT.failure) };
            case "rpc-error":
                return { kind: "exit", code: fail(s.ctx, errorCopy("RECORD_SERVICE_ERROR", WHY.serverErrorWhat, WHY.serverErrorWhy, WHY.readFix, [s.rerun]), EXIT.failure) };
            case "malformed":
                return { kind: "exit", code: fail(s.ctx, errorCopy("RECORD_ANSWER_UNREADABLE", WHY.malformedWhat, WHY.malformedWhy, WHY.readFix, [s.rerun]), EXIT.failure) };
            case "ok":
                break;
        }
        const doc = obj(outcome.document);
        if (outcome.isError) {
            const error = str(doc.error);
            if (error === "rate_limited") {
                const asked = int(doc.retry_after_seconds);
                const wait = Math.max(MIN_WAIT_SECONDS, asked ?? MIN_WAIT_SECONDS);
                inRow += 1;
                if (asked === null)
                    return { kind: "stopped", reason: "noNumber", seconds: 0 };
                if (inRow > MAX_CONSECUTIVE_WAITS)
                    return { kind: "stopped", reason: "inRow", seconds: wait };
                if (s.waited + wait > MAX_TOTAL_WAIT_SECONDS)
                    return { kind: "stopped", reason: "wait", seconds: wait };
                if (elapsedMs() + wait * 1000 > MAX_RUN_SECONDS * 1000)
                    return { kind: "stopped", reason: "time", seconds: wait };
                writeLines(s.ctx.stderr, [READ.waiting(wait)]);
                await s.sleep(wait * 1000);
                s.waited += wait;
                continue;
            }
            if (error === "cursor_stale")
                return { kind: "restart", saved: false };
            if (error === "not_found")
                return { kind: "exit", code: fail(s.ctx, errorCopy("READ_NOT_FOUND", READ.notFoundWhat, READ.notFoundWhy, READ.notFoundFix, [READ.findCommand]), EXIT.failure) };
            if (error === "invalid_arguments") {
                return { kind: "exit", code: fail(s.ctx, errorCopy("READ_INVALID_ARGUMENT", READ.invalidWhat, line1(doc.detail) || READ.invalidWhy, READ.usageFix, [READ.usageCommand]), EXIT.usage) };
            }
            return { kind: "exit", code: fail(s.ctx, errorCopy("RECORD_SERVICE_ERROR", WHY.serverErrorWhat, WHY.serverErrorWhy, WHY.readFix, [s.rerun]), EXIT.failure) };
        }
        if (versionOf(doc) === null || str(doc.read_id) === null) {
            return { kind: "exit", code: fail(s.ctx, errorCopy("RECORD_ANSWER_UNREADABLE", WHY.malformedWhat, WHY.malformedWhy, WHY.readFix, [s.rerun]), EXIT.failure) };
        }
        s.pages += 1;
        return { kind: "page", doc };
    }
}
/** The next call a page names, or null when it is done. */
function nextOf(doc) {
    const next = obj(doc.next);
    if (next.action !== "continue")
        return null;
    const call = obj(next.call);
    return Object.keys(call).length === 0 ? null : call;
}
function outlineRows(docs) {
    const out = [];
    for (const doc of docs) {
        for (const raw of arr(obj(doc.outline).turns)) {
            const row = obj(raw);
            const turn = int(row.turn);
            if (turn === null)
                continue;
            out.push({ turn, at: str(row.at) ?? "", prompt: line1(row.prompt) });
        }
    }
    return out;
}
/** The next chunk a read asks for: the outline's turns after `after` (within `range`), at most `MAX_TURNS_PER_CALL`, as a `turns` argument; null when none is left. */
function nextChunk(outline, range, after) {
    const wanted = [];
    for (const row of outline)
        if (row.turn > after && (range === null || (row.turn >= range.from && row.turn <= range.to)))
            wanted.push(row.turn);
    if (wanted.length === 0)
        return null;
    wanted.sort((a, b) => a - b);
    const chunk = wanted.slice(0, MAX_TURNS_PER_CALL);
    const from = chunk[0];
    const to = chunk[chunk.length - 1];
    return { text: from === to ? String(from) : `${from}-${to}`, to };
}
/**
 * A resumed read, checked against the outline read again: every turn already read is still there, at the same time. A turn gone or changed means the
 * conversation forked below the saved place, so the saved pages are another version's.
 */
function savedStillHolds(p, outline) {
    const at = new Map(outline.map((row) => [row.turn, row.at]));
    for (const doc of p.turnDocs) {
        for (const raw of arr(doc.turns)) {
            const row = obj(raw);
            const n = int(row.turn);
            if (n !== null && at.get(n) !== (str(row.at) ?? ""))
                return false;
        }
    }
    return true;
}
/** Read until done, a stop, or a rate limit; `p` advances in place, so a stopped read can be saved and continued. */
async function advance(s, p, conversation, view, range) {
    while (p.outlineNext !== null) {
        const page = await callPage(s, p.outlineNext);
        if (page.kind !== "page")
            return page;
        p.outlineDocs.push(page.doc);
        p.outlineNext = nextOf(page.doc);
    }
    const outline = outlineRows(p.outlineDocs);
    if (p.resumed === true) {
        if (!savedStillHolds(p, outline))
            return { kind: "restart", saved: true };
        delete p.resumed;
    }
    for (;;) {
        if (p.turnNext === null) {
            const chunk = nextChunk(outline, range, p.requestedTo);
            if (chunk === null)
                return "done";
            p.requestedTo = chunk.to;
            p.turnNext = { conversation, turns: chunk.text, view };
        }
        const page = await callPage(s, p.turnNext);
        if (page.kind !== "page")
            return page;
        p.turnDocs.push(page.doc);
        p.turnNext = nextOf(page.doc);
    }
}
/**
 * The pages a finished read holds, as the file's data; or "restart" when a turn read is not the outline's (gone from it, or at another time: renumbered
 * between the outline and its turns). The header's versions are the earliest and the latest any page read.
 */
function assemble(p) {
    const outline = outlineRows(p.outlineDocs);
    const byTurn = new Map();
    for (const doc of p.turnDocs)
        mergeTurns(byTurn, doc);
    const outlineAt = new Map(outline.map((row) => [row.turn, row.at]));
    for (const t of byTurn.values())
        if (outlineAt.get(t.turn) !== t.at)
            return "restart";
    const versions = [...p.outlineDocs, ...p.turnDocs].map(versionOf).filter((v) => v !== null);
    versions.sort((a, b) => (a.capturedAt < b.capturedAt ? -1 : a.capturedAt > b.capturedAt ? 1 : 0));
    return {
        first: p.outlineDocs[0],
        outline,
        turns: [...byTurn.values()].sort((a, b) => a.turn - b.turn),
        firstVersion: versions[0],
        lastVersion: versions[versions.length - 1],
    };
}
/** Fold one turns page into `byTurn`: a turn served in parts is one turn, its parts' text in order. */
function mergeTurns(byTurn, doc) {
    for (const raw of arr(doc.turns)) {
        const row = obj(raw);
        const n = int(row.turn);
        if (n === null)
            continue;
        const prompt = typeof row.prompt === "string" ? row.prompt : "";
        const prose = arr(row.prose).filter((p) => typeof p === "string");
        const calls = arr(row.tool_calls).map(obj);
        const tools = calls.map((call) => ({ name: str(call.name) ?? "", target: str(call.target) ?? "", outcome: str(call.outcome) ?? "", error: str(call.error) }));
        const folds = arr(row.folds).filter((f) => typeof f === "string");
        const elided = arr(row.elided).map((e) => ({ text: str(obj(e).text) ?? "", fix: str(obj(e).fix) ?? "" }));
        const prior = byTurn.get(n);
        if (prior === undefined) {
            const status = str(row.status) ?? "";
            byTurn.set(n, {
                turn: n,
                at: str(row.at) ?? "",
                status: STATUSES.has(status) ? status : "unavailable",
                reason: str(row.reason),
                marker: doc.read_id,
                filesWritten: arr(row.files_written).filter((f) => typeof f === "string"),
                filesTotal: int(row.files_written_total) ?? 0,
                commit: row.commit,
                prompt,
                prose: [...prose],
                tools,
                folds,
                elided,
            });
            continue;
        }
        prior.prompt += prompt;
        if (row.prose_continued === true && prose.length > 0 && prior.prose.length > 0)
            prior.prose[prior.prose.length - 1] += prose.shift();
        prior.prose.push(...prose);
        // A call too large for one part (`continued`) arrives as the next slices of its name, target, outcome and error: joined to the call before it.
        let rest = tools;
        if (calls.length > 0 && calls[0].continued === true && prior.tools.length > 0) {
            const last = prior.tools[prior.tools.length - 1];
            last.name += tools[0].name;
            last.target += tools[0].target;
            last.outcome += tools[0].outcome;
            if (tools[0].error !== null)
                last.error = (last.error ?? "") + tools[0].error;
            rest = tools.slice(1);
        }
        prior.tools.push(...rest);
        prior.folds.push(...folds);
        prior.elided.push(...elided);
    }
}
// ---------------------------------------------------------------------------
// The file
// ---------------------------------------------------------------------------
/** The file name: the label's words, lower-case and hyphenated, then a short id so two conversations never share a name. */
export function fileStem(label, conversationId) {
    // The label is recorded text, so no regular expression reads it: one bounded character walk.
    const alnum = (c) => (c >= "a" && c <= "z") || (c >= "0" && c <= "9");
    let words = "";
    for (const c of label.slice(0, 200).toLowerCase().normalize("NFKD")) {
        if (words.length >= 48)
            break;
        if (alnum(c))
            words += c;
        else if (words !== "" && !words.endsWith("-"))
            words += "-";
    }
    while (words.endsWith("-"))
        words = words.slice(0, -1);
    let id = "";
    for (const c of conversationId.slice(0, 64).toLowerCase())
        if (alnum(c) && id.length < 8)
            id += c;
    return `${words === "" ? "conversation" : words}-${id === "" ? "x" : id}`;
}
const quote = (text) => text.map((l) => (l === "" ? ">" : `> ${l}`));
function section(t) {
    const shown = t.filesWritten.slice(0, 20).map(q);
    const files = t.filesTotal === 0 && shown.length === 0 ? READ.nothingWritten : shown.join(", ") + (t.filesTotal > shown.length ? READ.andMore(t.filesTotal - shown.length) : "");
    const out = [READ.turnHeading(t.turn, timeText(t.at), markerText(t.marker)), READ.turnFacts(files, shaText(t.commit)), ""];
    if (t.status !== "served")
        return [...out, READ.notServed(t.status, t.reason === null ? null : q(t.reason)), ""];
    if (t.prompt !== "")
        out.push(READ.promptLabel, ...quote(lines(t.prompt)), "");
    if (t.tools.length > 0) {
        out.push(READ.toolsLabel);
        for (const c of t.tools)
            out.push(READ.toolLine(q(c.name), c.target === "" ? "" : q(c.target), c.outcome === "" ? "" : q(c.outcome), c.error === null ? null : q(c.error)));
        out.push("");
    }
    if (t.prose.length > 0)
        out.push(READ.answerLabel, ...quote(t.prose.flatMap((p) => [...lines(p), ""]).slice(0, -1)), "");
    for (const f of t.folds)
        out.push(READ.foldLine(q(f)));
    for (const e of t.elided)
        out.push(READ.elidedLine(q(e.text), e.fix === "" ? "" : q(e.fix)));
    if (t.folds.length + t.elided.length > 0)
        out.push("");
    return out;
}
/**
 * Render the conversation. Pure. Line numbers in the index are 1-based and count the lines of the file they point into, so an agent can read a turn with
 * one ranged read. The line count in the header is placed by POSITION, never by searching the text, so no served string can move or fake it.
 */
export function renderConversation(f, view, renderedAt) {
    const conv = obj(f.first.conversation);
    const marker = markerText(f.first.read_id);
    const sections = f.turns.map(section);
    const head = [
        READ.markerLine(marker),
        READ.title,
        READ.labelLine(q(conv.label)),
        "",
        ...quote(lines(f.first.notice)),
        "",
        READ.factsLine(q(conv.repo), q(conv.agent), q(conv.captured_by)),
        READ.versionLine(idText(f.firstVersion.captureId), timeText(f.firstVersion.capturedAt)),
        ...(f.lastVersion.captureId === f.firstVersion.captureId ? [] : [READ.laterVersionLine(idText(f.lastVersion.captureId), timeText(f.lastVersion.capturedAt))]),
        READ.viewLine(view, f.turns.length, f.lastVersion.turnsTotal ?? f.outline.length, conv.closed === true),
    ];
    const countAt = head.length;
    head.push("", "", READ.indexLabel); // the written-time line (placed once the count is known), a blank, the index heading
    const finish = (body) => {
        body[countAt] = READ.renderedLine(renderedAt, String(body.length));
        return `${body.join("\n")}\n`;
    };
    const perLine = Math.max(1, Math.ceil(f.turns.length / MAX_INDEX_LINES));
    const prompts = new Map(f.outline.map((row) => [row.turn, row]));
    const entry = (group, where) => {
        const first = group[0];
        const last = group[group.length - 1];
        const row = prompts.get(first.turn);
        return READ.indexLine(first.turn, last.turn, where, timeText(first.at), row === undefined || row.prompt === "" ? "" : q(row.prompt), first.status);
    };
    const total = sections.reduce((n, s) => n + Buffer.byteLength(`${s.join("\n")}\n`), 0);
    if (total <= MAX_FILE_BYTES) {
        const indexCount = Math.ceil(f.turns.length / perLine);
        let at = head.length + indexCount + 2; // the index lines, a blank, then the first section's first line
        const starts = [];
        for (const s of sections) {
            starts.push(at);
            at += s.length;
        }
        const indexLines = [];
        for (let i = 0; i < f.turns.length; i += perLine) {
            const end = Math.min(i + perLine, f.turns.length) - 1;
            indexLines.push(entry(f.turns.slice(i, end + 1), READ.linesRange(starts[i], starts[end] + sections[end].length - 1)));
        }
        return { index: finish([...head, ...indexLines, "", ...sections.flat()]), parts: [], indexLines, indexEnd: head.length + indexLines.length, marker };
    }
    // A folder: parts of whole turns, each under the limit when its turns allow (one turn larger than the limit is a part of its own).
    const parts = [];
    let bytes = 0;
    for (const [i, s] of sections.entries()) {
        const size = Buffer.byteLength(`${s.join("\n")}\n`);
        const current = parts[parts.length - 1];
        if (current === undefined || bytes + size > MAX_FILE_BYTES) {
            parts.push({ turns: [f.turns[i]], sections: [s] });
            bytes = size;
        }
        else {
            current.turns.push(f.turns[i]);
            current.sections.push(s);
            bytes += size;
        }
    }
    const outParts = [];
    const located = [];
    for (const part of parts) {
        const name = READ.partName(part.turns[0].turn, part.turns[part.turns.length - 1].turn);
        let at = 3; // the marker line, the part heading, a blank
        const body = [READ.markerLine(marker), READ.partHeading(part.turns[0].turn, part.turns[part.turns.length - 1].turn), ""];
        for (const [i, s] of part.sections.entries()) {
            located.push({ turn: part.turns[i], where: READ.inPart(name, at + 1, at + s.length) });
            body.push(...s);
            at += s.length;
        }
        outParts.push({ name, text: `${body.join("\n")}\n` });
    }
    const indexLines = [];
    for (let i = 0; i < located.length; i += perLine) {
        const group = located.slice(i, i + perLine);
        indexLines.push(entry(group.map((g) => g.turn), group.map((g) => g.where).join("; ")));
    }
    const body = [...head, ...indexLines];
    return { index: finish(body), parts: outParts, indexLines, indexEnd: body.length, marker };
}
// ---------------------------------------------------------------------------
// The folder: where, and whether it is safe to write
// ---------------------------------------------------------------------------
/** The workspace: the git work tree holding `cwd`, else `cwd` itself. */
function gitWorkspace(cwd) {
    try {
        const top = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: spawnTimeoutMs(GIT_TIMEOUT_MS) ?? GIT_TIMEOUT_MS }).trim();
        return top === "" ? cwd : top;
    }
    catch {
        return cwd;
    }
}
/** Is `workspace` inside a git work tree? */
function isWorkTree(workspace) {
    try {
        const out = execFileSync("git", ["rev-parse", "--is-inside-work-tree"], { cwd: workspace, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: spawnTimeoutMs(GIT_TIMEOUT_MS) ?? GIT_TIMEOUT_MS });
        return out.trim() === "true";
    }
    catch {
        return false;
    }
}
/**
 * Does git ignore EVERY one of `paths` (`git check-ignore --stdin`, one call)? True outside a git work tree (nothing there can be committed). In a work tree
 * a path git does not ignore, or a check that fails, is false: it fails closed. A tracked file is not ignored.
 */
function gitIgnoresAll(workspace, paths) {
    if (paths.length === 0 || !isWorkTree(workspace))
        return true;
    let out;
    try {
        out = execFileSync("git", ["check-ignore", "-z", "--stdin"], {
            cwd: workspace,
            input: `${paths.join("\0")}\0`,
            encoding: "utf8",
            stdio: ["pipe", "pipe", "ignore"],
            timeout: spawnTimeoutMs(GIT_TIMEOUT_MS) ?? GIT_TIMEOUT_MS,
            maxBuffer: 64 * 1024 * 1024,
        });
    }
    catch {
        // Status 1: none of them is ignored. Anything else: the check failed, so it is not known to be ignored.
        return false;
    }
    const ignored = new Set(out.split("\0"));
    return paths.every((path) => ignored.has(path));
}
/**
 * The conversation folder, made safe to write into: neither `.vibecommit` nor `conversations` may be a link or anything but a folder (each component is
 * `lstat`ed, never followed), the workspace may not be the home folder (capture's own `~/.vibecommit` lives there), and the folder's `.gitignore` ignores
 * everything in it, which git confirms in a work tree for each of `names` (in the folder) before anything is read. Creates what is missing.
 */
function prepareFolder(ctx, workspace, write, rerun, names) {
    const top = join(workspace, READ.folder);
    const dir = join(top, READ.subfolder);
    const refuse = (code, what, why, fix) => ({ kind: "refused", copy: errorCopy(code, what, why, fix, [rerun]) });
    const physical = (path) => {
        try {
            return realpathSync(path);
        }
        catch {
            return path;
        }
    };
    if (physical(workspace) === physical(ctx.home))
        return refuse("READ_NO_WORKSPACE", READ.noWorkspaceWhat, READ.noWorkspaceWhy, READ.noWorkspaceFix);
    for (const path of [top, dir]) {
        let stat = null;
        try {
            stat = lstatSync(path);
        }
        catch {
            stat = null;
        }
        if (stat !== null && (stat.isSymbolicLink() || !stat.isDirectory()))
            return refuse("READ_FOLDER_IS_LINK", READ.folderLinkWhat, READ.folderLinkWhy(path), READ.folderLinkFix);
        if (stat === null)
            mkdirSync(path, { mode: 0o700 });
    }
    // The folder ignores itself: `*`, written when the file is absent, appended when no line of it is exactly `*` (a `!*` or other rule is never trusted).
    const ignore = join(top, ".gitignore");
    let current = null;
    try {
        const stat = lstatSync(ignore);
        if (stat.isSymbolicLink() || !stat.isFile())
            return refuse("READ_FOLDER_IS_LINK", READ.folderLinkWhat, READ.folderLinkWhy(ignore), READ.folderLinkFix);
        current = readFileSync(ignore, "utf8");
    }
    catch {
        current = null;
    }
    if (current === null)
        write(ignore, READ.gitignore);
    else if (!current.split("\n").some((l) => l.trim() === "*"))
        write(ignore, `${current}${current === "" || current.endsWith("\n") ? "" : "\n"}${READ.gitignore}`);
    if (!gitIgnoresAll(workspace, names.map((name) => join(dir, name))))
        return refuse("READ_FOLDER_NOT_IGNORED", READ.notIgnoredWhat, READ.notIgnoredWhy(dir), READ.notIgnoredFix);
    return { kind: "ok", dir };
}
// ---------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------
const defaultWrite = (path, data) => writeFileAtomic(path, data, 0o600);
/** Is process `pid` alive? A leftover of a live run is never swept. */
function alive(pid) {
    try {
        process.kill(pid, 0);
        return true;
    }
    catch (error) {
        return error.code === "EPERM";
    }
}
/** Remove `<stem>.<pid>.tmp` and `<stem>.<pid>.old` a run that is gone left behind. */
function sweepLeftovers(dir, stem) {
    for (const name of readdirSync(dir)) {
        if (!name.startsWith(`${stem}.`))
            continue;
        const rest = name.slice(stem.length + 1);
        const dot = rest.indexOf(".");
        const pid = Number(rest.slice(0, dot));
        const kind = rest.slice(dot + 1);
        if (dot <= 0 || !Number.isInteger(pid) || (kind !== "tmp" && kind !== "old") || alive(pid))
            continue;
        rmSync(join(dir, name), { recursive: true, force: true });
    }
}
/**
 * Write the rendered conversation (AM9). One file: a temporary file beside it, then `rename`. A folder: built under a temporary name, the previous folder
 * moved aside, the new one renamed into place, and the previous one moved BACK if that rename fails. The other form, if a previous run left it, is removed
 * only after the new one is in place. Returns the path to read first.
 */
function writeConversation(dir, stem, r, write, rename) {
    sweepLeftovers(dir, stem);
    const file = join(dir, `${stem}.md`);
    const folder = join(dir, stem);
    if (r.parts.length === 0) {
        write(file, r.index);
        if (existsSync(folder))
            rmSync(folder, { recursive: true, force: true });
        return file;
    }
    const building = `${folder}.${process.pid}.tmp`;
    rmSync(building, { recursive: true, force: true });
    mkdirSync(building, { mode: 0o700 });
    try {
        write(join(building, READ.indexName), r.index);
        for (const part of r.parts)
            write(join(building, part.name), part.text);
    }
    catch (error) {
        rmSync(building, { recursive: true, force: true });
        throw error;
    }
    const aside = `${folder}.${process.pid}.old`;
    const had = existsSync(folder);
    if (had)
        rename(folder, aside);
    try {
        rename(building, folder);
    }
    catch (error) {
        if (had)
            renameSync(aside, folder);
        rmSync(building, { recursive: true, force: true });
        throw error;
    }
    rmSync(aside, { recursive: true, force: true });
    if (existsSync(file))
        rmSync(file, { force: true });
    return join(folder, READ.indexName);
}
/** A path as one shell word: single-quoted, with any `'` written as `'\''`. */
function shellWord(path) {
    return `'${path.split("'").join("'\\''")}'`;
}
// ---------------------------------------------------------------------------
// The saved read (D8)
// ---------------------------------------------------------------------------
/** The saved read's file name: one per conversation, view and range. */
function partialName(key) {
    return `.partial-${key}.json`;
}
/** The key saved reads are sealed with: 32 random bytes in capture's own state folder, made on first use when `create`. Null when it cannot be read or made. */
function sealKey(home, create) {
    const path = join(stateDir(home), PARTIAL_KEY_FILE);
    try {
        const stat = lstatSync(path);
        if (!stat.isFile())
            return null;
        const hex = readFileSync(path, "utf8").trim();
        return hex.length === 64 && only(hex, "", 64) ? Buffer.from(hex, "hex") : null;
    }
    catch {
        if (!create)
            return null;
        try {
            mkdirSync(stateDir(home), { recursive: true, mode: 0o700 });
            const hex = randomBytes(32).toString("hex");
            writeFileAtomic(path, `${hex}\n`, 0o600);
            return Buffer.from(hex, "hex");
        }
        catch {
            return null;
        }
    }
}
/** A read's place, sealed: the turn pages, the last turn asked for, the next call, and when it was saved, MAC'd with this machine's key. */
function sealPartial(p, savedAt, key) {
    const body = JSON.stringify({ v: p.v, key: p.key, savedAt, turnDocs: p.turnDocs, requestedTo: p.requestedTo, turnNext: p.turnNext });
    return JSON.stringify({ mac: createHmac("sha256", key).update(body).digest("hex"), body });
}
/**
 * The saved place of THIS read (its key: conversation, view and range), if its seal holds with this machine's key and it is neither from the future nor older
 * than `PARTIAL_MAX_AGE_MS`. The file is removed as it is read: a saved place is used once, so a read that then fails starts over next time. The outline is
 * read again (`savedStillHolds` checks the pages against it).
 */
function takePartial(path, key, conversation, home, nowMs) {
    let raw;
    try {
        if (!lstatSync(path).isFile())
            return null;
        raw = readFileSync(path, "utf8");
    }
    catch {
        return null;
    }
    rmSync(path, { force: true });
    const seal = sealKey(home, false);
    if (seal === null)
        return null;
    try {
        const outer = JSON.parse(raw);
        if (typeof outer.body !== "string" || typeof outer.mac !== "string")
            return null;
        const expected = createHmac("sha256", seal).update(outer.body).digest();
        const given = Buffer.from(outer.mac, "hex");
        if (given.length !== expected.length || !timingSafeEqual(given, expected))
            return null;
        const p = JSON.parse(outer.body);
        if (p.v !== 2 || p.key !== key || typeof p.savedAt !== "number" || p.savedAt > nowMs + PARTIAL_SKEW_MS || nowMs - p.savedAt > PARTIAL_MAX_AGE_MS)
            return null;
        if (!Array.isArray(p.turnDocs) || typeof p.requestedTo !== "number")
            return null;
        const turnNext = p.turnNext === null ? null : obj(p.turnNext);
        return { v: 2, key, outlineDocs: [], outlineNext: { conversation }, turnDocs: p.turnDocs.map(obj), requestedTo: p.requestedTo, turnNext, resumed: true };
    }
    catch {
        return null;
    }
}
/** SIGINT and SIGTERM save the read, then end the process as the signal would (130, 143). */
function stopOnSignal(save) {
    const handler = (signal) => {
        save();
        process.exit(signal === "SIGINT" ? 130 : 143);
    };
    process.once("SIGINT", handler);
    process.once("SIGTERM", handler);
    return () => {
        process.off("SIGINT", handler);
        process.off("SIGTERM", handler);
    };
}
/** The failure a stopped run prints: why it stopped, and when the same command continues it. */
function stoppedCopy(step, rerun) {
    switch (step.reason) {
        case "wait":
            return errorCopy("READ_RATE_LIMITED", READ.rateLimitedWhat, READ.rateLimitedWhy(step.seconds), READ.resumeFix(step.seconds), [rerun]);
        case "inRow":
            return errorCopy("READ_RATE_LIMITED", READ.rateLimitedWhat, READ.inRowWhy(MAX_CONSECUTIVE_WAITS), READ.resumeFix(step.seconds), [rerun]);
        case "noNumber":
            return errorCopy("READ_RATE_LIMITED", READ.rateLimitedWhat, READ.noNumberWhy, READ.resumeLaterFix, [rerun]);
        case "time":
            return errorCopy("READ_TIME_LIMIT", READ.timeLimitWhat, READ.timeLimitWhy, READ.resumeNowFix, [rerun]);
    }
}
// ---------------------------------------------------------------------------
// The verb
// ---------------------------------------------------------------------------
export async function readVerb(ctx, argv, deps = {}) {
    if (argv.includes("--help") || argv.includes("-h")) {
        const helpVerb = "read";
        writeLines(ctx.stdout, renderVerbHelp(helpVerb));
        return EXIT.ok;
    }
    const args = parseArgs(argv);
    if (args.conversation === null || !TOKEN_RE.test(args.conversation)) {
        return fail(ctx, errorCopy("READ_NEEDS_CONVERSATION", READ.usageWhat, READ.usageWhy, READ.usageFix, [READ.usageCommand]), EXIT.usage);
    }
    if (args.positionals > 1) {
        return fail(ctx, errorCopy("READ_INVALID_ARGUMENT", READ.invalidWhat, READ.oneValueWhy, READ.usageFix, [READ.usageCommand]), EXIT.usage);
    }
    if (args.turns === "bad" || args.view === "bad") {
        return fail(ctx, errorCopy("READ_INVALID_ARGUMENT", READ.invalidWhat, args.turns === "bad" ? READ.badTurnsWhy : READ.badViewWhy, READ.usageFix, [READ.usageCommand]), EXIT.usage);
    }
    const conversation = args.conversation;
    const view = args.view;
    const range = args.turns;
    const rerun = rerunOf(args, conversation);
    const endpoint = mcpUrl(ctx.env);
    if (endpoint === null) {
        return fail(ctx, errorCopy("SIGNIN_SERVICE_NOT_FOUND", SIGNIN.noServerWhat, SIGNIN.noServerRefusedWhy, SIGNIN.noServerRefusedFix, [SIGNIN.noServerRefusedCommand]), EXIT.failure);
    }
    const write = deps.writeFile ?? defaultWrite;
    const workspace = (deps.workspace ?? gitWorkspace)(ctx.cwd);
    const key = createHash("sha256").update(`${conversation}\0${view}\0${args.turnsArg}`).digest("hex").slice(0, 16);
    let folder;
    try {
        folder = prepareFolder(ctx, workspace, write, rerun, [PROBE_NAME, partialName(key)]);
    }
    catch {
        return fail(ctx, errorCopy("READ_WRITE_FAILED", READ.writeFailedWhat, READ.writeFailedWhy(join(workspace, READ.folder)), READ.rerunFix, [rerun]), EXIT.failure);
    }
    if (folder.kind === "refused")
        return fail(ctx, folder.copy, EXIT.failure);
    const dir = folder.dir;
    const saved = join(dir, partialName(key));
    const clock = deps.clock ?? (() => performance.now());
    const sleep = deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    const s = { ctx, endpoint, read: deps.read ?? readWithSession, sleep, clock, startedAt: clock(), rerun, pages: 0, waited: 0 };
    const loaded = takePartial(saved, key, conversation, ctx.home, ctx.now().getTime());
    if (loaded !== null)
        writeLines(ctx.stderr, [READ.resuming(loaded.turnDocs.length)]);
    let progress = loaded ?? freshProgress(key, conversation);
    // D8: the turn pages read so far and the next call are kept beside the file (sealed); the same command continues from them. Not saved: the next run
    // starts over, which is still correct.
    const save = () => {
        if (progress.turnDocs.length === 0 && progress.turnNext === null)
            return false;
        const seal = sealKey(ctx.home, true);
        if (seal === null)
            return false;
        try {
            write(saved, sealPartial(progress, ctx.now().getTime(), seal));
            return true;
        }
        catch {
            return false;
        }
    };
    const unhook = (deps.onStop ?? stopOnSignal)(() => {
        if (save())
            writeLines(ctx.stderr, [READ.savedOnStop]);
    });
    let fetched = null;
    try {
        // A restart reads once more from the outline: a newer version (cursor_stale, or a turn renumbered) at most once; a saved place that no longer holds does not count.
        let restarts = 0;
        while (fetched === null) {
            const step = await advance(s, progress, conversation, view, range);
            let counted = true;
            if (step === "done") {
                const assembled = assemble(progress);
                if (assembled !== "restart") {
                    fetched = assembled;
                    continue;
                }
            }
            else if (step.kind === "exit") {
                return step.code;
            }
            else if (step.kind === "stopped") {
                save();
                return fail(ctx, stoppedCopy(step, rerun), EXIT.failure);
            }
            else if (step.saved) {
                counted = false;
                writeLines(ctx.stderr, [READ.savedStale]);
            }
            if (counted)
                restarts += 1;
            if (restarts > 1)
                return fail(ctx, errorCopy("READ_CONVERSATION_CHANGED", READ.changedWhat, READ.changedWhy, READ.rerunFix, [rerun]), EXIT.failure);
            progress = freshProgress(key, conversation);
        }
    }
    finally {
        unhook();
    }
    const conv = obj(fetched.first.conversation);
    const stem = fileStem(line1(conv.label), line1(conv.conversation_id) || conversation);
    const rendered = renderConversation(fetched, view, ctx.now().toISOString());
    // Every file this writes must be one git ignores: the single file, or each file of the folder form (a `.gitignore` may un-ignore `*.md` or folders).
    const targets = rendered.parts.length === 0 ? [join(dir, `${stem}.md`)] : [join(dir, stem, READ.indexName), ...rendered.parts.map((part) => join(dir, stem, part.name))];
    if (!gitIgnoresAll(workspace, targets)) {
        return fail(ctx, errorCopy("READ_FOLDER_NOT_IGNORED", READ.notIgnoredWhat, READ.notIgnoredWhy(targets[0]), READ.notIgnoredFix, [rerun]), EXIT.failure);
    }
    let path;
    try {
        path = writeConversation(dir, stem, rendered, write, deps.rename ?? renameSync);
    }
    catch {
        return fail(ctx, errorCopy("READ_WRITE_FAILED", READ.writeFailedWhat, READ.writeFailedWhy(dir), READ.rerunFix, [rerun]), EXIT.failure);
    }
    rmSync(saved, { force: true });
    const count = (text) => text.split("\n").length - 1;
    const lineCount = count(rendered.index) + rendered.parts.reduce((n, p) => n + count(p.text), 0);
    const bytes = Buffer.byteLength(rendered.index) + rendered.parts.reduce((n, p) => n + Buffer.byteLength(p.text), 0);
    writeLines(ctx.stdout, [
        READ.markerLine(rendered.marker),
        READ.wroteLine(path),
        READ.sizeLine(lineCount, Math.ceil(bytes / 4), rendered.parts.length),
        "",
        ...rendered.indexLines.slice(0, SUMMARY_INDEX_LINES),
        ...(rendered.indexLines.length > SUMMARY_INDEX_LINES ? [READ.moreIndex(rendered.indexLines.length - SUMMARY_INDEX_LINES)] : []),
        "",
        READ.nextLine(READ.headCommand(String(rendered.indexEnd), shellWord(path))),
    ]);
    return EXIT.ok;
}
//# sourceMappingURL=read.js.map