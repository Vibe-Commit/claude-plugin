/**
 * A COMMIT THAT A SESSION MADE IN ANOTHER REPOSITORY, FOUND AFTERWARDS IN ITS TRANSCRIPT.
 *
 * `cd ../other && git commit` counts for the other repository. There its own git hook reports it, and with the Claude Code plugin alone there is no hook, so the
 * commit was linked nowhere. The resolver reads every command and its result anyway, and asks here which commits a command made outside the work tree it was
 * started in. It then writes the line into that repository's list that the hook would have written (`commit_in_output`).
 *
 * ⛔ A MISSING LINK IS BETTER THAN A WRONG ONE. Whatever git doesn't answer, and whatever is in doubt, gives no commit. All of these have to hold:
 *   - the command's folder is told (`commandPlace`), and lies in another work tree than the folder it was started in;
 *   - that work tree's own log has a new commit from while the command ran;
 *   - its ID stands in the output, and fits that one alone;
 *   - its title is the message in the command, no other commit of that time has the same one, and git doesn't say that the command's own came to nothing. Or git's own
 *     line for it, `[main 1a2b3c4] …`, is in the output. The log says that a commit was made there, not by whom: somebody else can commit while the command's tests run,
 *     and two sessions with the same task can give the same message, of which only the first one has anything to commit;
 *   - no hook of ours is there. Where one is, reporting is its job;
 *   - the call wasn't copied from another session, and nothing of it is local mode's.
 *
 * One thing is left to ask where the copies are known (`session_targets.ts`): would the service find the commit by itself.
 */
import { closeSync, fstatSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join } from "node:path";
import { commandOf, outputTextOf } from "./codex_folders.js";
import { invokesGitCommit } from "./commit_command.js";
import { isMessageIn } from "./commit_message.js";
import { isCopyOfDeleted } from "./deleted_copies.js";
import { gitProbe } from "./git.js";
import { isDeletedFromLocal, isOlder } from "./locals_first.js";
import { usesLocalRoot } from "./mode.js";
import { onDisk } from "./packed_sessions.js";
import { recordsIn } from "./pending_bound.js";
import { COPIED_MS } from "./typed_prompts.js";
import { workTreeRootOf } from "./work_tree.js";
const fields = (value) => (value !== null && typeof value === "object" && !Array.isArray(value) ? value : {});
const timeIn = (record) => (typeof record.timestamp === "string" ? Date.parse(record.timestamp) : NaN);
/** The line that starts at `at`, or null. */
function recordAt(path, at) {
    for (const { record } of recordsIn(path, at, at + 1))
        return record;
    return null;
}
const textOf = (content) => (typeof content === "string" ? content : Array.isArray(content) ? content.map((block) => fields(block).text ?? "").join("\n") : "");
/** Claude Code: one message can hold several calls, and several results. */
function ranInClaude(call, result, sessionId, shell) {
    // Written down in another session: `/branch` says so on each record it copied, `--fork-session` leaves each answer the ID of the session that asked.
    if (call.forkedFrom !== undefined || (call.requestSessionId !== undefined && call.requestSessionId !== sessionId) || typeof call.cwd !== "string")
        return [];
    const blocks = (record) => (Array.isArray(fields(record.message).content) ? fields(record.message).content.map(fields) : []);
    const cwd = call.cwd;
    return blocks(call).flatMap((block) => {
        const { command } = fields(block.input);
        const answer = blocks(result).find((one) => one.type === "tool_result" && one.tool_use_id === block.id);
        if (block.type !== "tool_use" || block.name !== "Bash" || typeof command !== "string" || answer === undefined || !invokesGitCommit(command) || typeof shell(command, cwd) !== "object")
            return [];
        return [{ command, cwd, output: textOf(answer.content), from: timeIn(call), to: timeIn(result) }];
    });
}
/** Codex: a call and its output, or the event of a finished command, which has it all. */
function ranInCodex(call, result, turn) {
    const ran = commandOf(call, turn);
    if (ran === null || ran.command === null || ran.cwd === null)
        return [];
    const { command, cwd } = ran;
    if (call !== result)
        return [{ command, cwd, output: outputTextOf(result)?.all ?? "", from: timeIn(call), to: timeIn(result) }];
    const { item, started_at_ms: from, completed_at_ms: to } = fields(call.payload);
    const { aggregated_output: output } = fields(item);
    return typeof output === "string" && typeof from === "number" && typeof to === "number" ? [{ command, cwd, output, from, to }] : [];
}
/**
 * When a file was made. A copy that an older Claude Code made says of no record that it was copied, but all of those are older than the file. Nothing is known where the
 * file system doesn't note it: then it gives 0, or the time of the last change.
 */
function madeAtOf(path) {
    const { birthtimeMs, ctimeMs } = statSync(path);
    // The records' times are whole milliseconds.
    return birthtimeMs < ctimeMs ? Math.floor(birthtimeMs) : -Infinity;
}
/** Until when what a Codex file holds was copied from the session it was forked from: Codex writes all of that anew, in the file's first moment. */
function copiedUntil(path) {
    const [first] = recordsIn(path, 0, 1, /"forked_from_id"/);
    const { forked_from_id: original, timestamp } = fields(first?.record.payload);
    if (typeof original !== "string")
        return -Infinity;
    const made = Date.parse(String(timestamp));
    return Number.isFinite(made) ? made + COPIED_MS : Infinity;
}
/** A log notes the second, rounded down. */
const SECOND_MS = 1_000;
/** So much of a log is read, from its end: tens of thousands of entries. */
const MAX_LOG_BYTES = 8 * 1024 * 1024;
/** And so many entries, where git keeps it in another form than a file. */
const MAX_LOG_ENTRIES = 1_000;
/** ⛔ `commit: …`, `commit (amend): …`: what `git commit` itself noted. A rebase, a cherry-pick or a merge has another word. */
const NEW_COMMIT = /^commit(?: \([^)]*\))?: (.*)$/;
const entryOf = (sha, seconds, message) => {
    const title = NEW_COMMIT.exec(message)?.[1];
    return title === undefined ? [] : [{ sha, at: Number(seconds) * SECOND_MS, title: title.trim() }];
};
/** A log as git's file has it: `<old> <new> <name> <email> <seconds> <zone>\t<message>`. `isCut`: the text begins somewhere in it. */
export function logOfFile(text, isCut) {
    const lines = text.split("\n").slice(isCut ? 1 : 0).flatMap((line) => {
        const tab = line.indexOf("\t");
        const words = line.slice(0, tab === -1 ? 0 : tab).split(" ");
        const seconds = words.at(-2) ?? "";
        return /^\d+$/.test(seconds) ? [{ sha: words[1], seconds, message: line.slice(tab + 1) }] : [];
    });
    return { since: isCut ? Number(lines[0]?.seconds ?? Infinity) * SECOND_MS : -Infinity, entries: lines.flatMap(({ sha, seconds, message }) => entryOf(sha, seconds, message)) };
}
/** And as `git reflog` prints it, for a log that is no file. */
export function logOfCommand(out) {
    const lines = out.split("\n").flatMap((line) => {
        const [, sha, seconds, message] = /^([0-9a-f]{40,64})\tHEAD@\{(\d+)\}\t(.*)$/.exec(line) ?? [];
        return sha === undefined ? [] : [{ sha, seconds: seconds, message: message }];
    });
    return { since: lines.length < MAX_LOG_ENTRIES ? -Infinity : Number(lines.at(-1).seconds) * SECOND_MS, entries: lines.flatMap(({ sha, seconds, message }) => entryOf(sha, seconds, message)) };
}
/** Git gave no answer, or its log can't be read: the next time it may work. (A null instead of a log is an answer: nothing of this work tree is to be listed.) */
const SILENT = "silent";
function readLog(root, file) {
    let fd;
    try {
        fd = openSync(file, "r");
    }
    catch (error) {
        if (error.code !== "ENOENT")
            return SILENT;
        const out = gitProbe(root, ["reflog", "show", "--date=unix", "--format=%H%x09%gd%x09%gs", "-n", String(MAX_LOG_ENTRIES), "HEAD"]);
        return out === null ? SILENT : logOfCommand(out);
    }
    try {
        const { size } = fstatSync(fd);
        const block = Buffer.alloc(Math.min(size, MAX_LOG_BYTES));
        const read = readSync(fd, block, 0, block.length, size - block.length);
        return logOfFile(block.subarray(0, read).toString("utf8"), size > block.length);
    }
    catch {
        return SILENT;
    }
    finally {
        closeSync(fd);
    }
}
/**
 * The log of a work tree where no hook of ours reports, else null. ⛔ Not asked by our mark alone: where `core.hooksPath` is set, people are told to call us from a
 * hook of their own (`hooksPathFixManual`).
 */
function logWithoutHook(root) {
    const out = gitProbe(root, ["rev-parse", "--git-path", "hooks", "--git-path", "logs/HEAD"]);
    if (out === null)
        return SILENT;
    const [hooks, log, rest] = out.split("\n");
    if (hooks === undefined || log === undefined || hooks === "" || log === "" || rest !== "")
        return null;
    const from = (path) => (isAbsolute(path) ? path : join(root, path));
    // Husky points git at `.husky/_`, and what stands there starts the person's own hook in `.husky`.
    const folder = from(hooks);
    for (const hook of [join(folder, "post-commit"), ...(basename(folder) === "_" ? [join(dirname(folder), "post-commit")] : [])]) {
        try {
            if (readFileSync(hook, "utf8").includes("vibecommit"))
                return null;
        }
        catch (error) {
            if (!["ENOENT", "ENOTDIR"].includes(String(error.code)))
                return null;
        }
    }
    return readLog(root, from(log));
}
/** ⛔ The service's own pattern for git's line (`edge_rules.ts`, `COMMIT_CREATED_RE`): what fits it there is a link there. */
const GITS_LINE = /^\[.*?\s([0-9a-f]{7,40})\]/gm;
const AN_ID = /\b[0-9a-f]{7,64}\b/g;
/** Git's words for a commit that came to nothing. The first three it says with `-q` too. */
const CAME_TO_NOTHING = /nothing to commit|nothing added to commit|no changes added to commit|^(?:fatal|error): /m;
/** What an output says of commits: every ID in it, those that git itself gave a new commit, and whether one came to nothing. */
export const saidIn = (output) => ({
    ids: new Set(output.match(AN_ID)),
    gits: [...output.matchAll(GITS_LINE)].map((match) => match[1]),
    cameToNothing: CAME_TO_NOTHING.test(output),
});
/** What a command was, from its records. Nothing when they can't be read, or were copied from another session. */
function ranBy(ctx, { fileKey, path, callAt, resultAt }) {
    try {
        const call = recordAt(path, callAt);
        const result = resultAt === callAt ? call : recordAt(path, resultAt);
        if (call === null || result === null)
            return [];
        if (!ctx.codex) {
            const made = madeAtOf(onDisk(path));
            return ranInClaude(call, result, ctx.sessionId, ctx.shell).filter(({ from }) => from >= made);
        }
        const copied = copiedUntil(path);
        return ranInCodex(call, result, ctx.turnFolderAt(fileKey, callAt)).filter(({ from }) => from > copied);
    }
    catch {
        return [];
    }
}
/** The commits that these commands made in another work tree than the one they were started in. `unanswered`: git was silent about one of them, so a later look can find more. */
export function outsideCommits(ctx, ended) {
    // Local mode finds these commits itself. And of a session that was deleted there, or a copy of one, nothing goes anywhere by itself.
    if (ended.length === 0 || usesLocalRoot(ctx.home) || isDeletedFromLocal(ctx.home, ctx.sessionId) || isCopyOfDeleted(ctx.home, ctx.env, ctx.sessionId, ctx.transcriptPath))
        return { found: [], unanswered: false };
    const roots = new Map();
    const logs = new Map();
    const found = [];
    for (const one of ended) {
        for (const { command, cwd, output, from, to } of ranBy(ctx, one)) {
            const place = ctx.shell(command, cwd);
            const root = typeof place === "object" ? workTreeRootOf(place.folder, roots) : null;
            if (root === null || root === workTreeRootOf(cwd, roots) || !(from <= to))
                continue;
            const { ids, gits, cameToNothing } = saidIn(output);
            // Without an ID nothing is proven, so git isn't asked.
            if (ids.size === 0)
                continue;
            if (!logs.has(root)) {
                const isChosen = ctx.isChosen(root);
                logs.set(root, isChosen === null ? SILENT : isChosen ? logWithoutHook(root) : null);
            }
            const log = logs.get(root) ?? null;
            // An entry was made somewhere in its second.
            if (log === null || log === SILENT || log.since > from - SECOND_MS)
                continue;
            const then = [...new Map(log.entries.filter(({ at }) => at + SECOND_MS > from && at <= to).map((entry) => [entry.sha, entry])).values()];
            const made = new Set();
            for (const id of ids) {
                const fits = then.filter(({ sha }) => sha.startsWith(id));
                if (fits.length === 1)
                    made.add(fits[0]);
            }
            for (const { sha, at, title } of made) {
                const named = gits.some((id) => sha.startsWith(id));
                if (!named && (cameToNothing || then.filter((other) => other.title === title).length > 1 || !isMessageIn(command, title)))
                    continue;
                const madeAt = Math.max(at, from);
                // ⛔ Only from after the last switch to the cloud: the times of the earlier ones aren't kept for long.
                if (isOlder(ctx.home, madeAt))
                    continue;
                const known = found.findIndex((other) => other.sha === sha && other.root === root);
                if (known === -1)
                    found.push({ ...one, shownBy: [one], root, startedIn: cwd, sha, madeAt, named });
                else
                    found[known] = { ...found[known], shownBy: [...found[known].shownBy, one], named: named || found[known].named };
            }
        }
    }
    return { found, unanswered: [...logs.values()].includes(SILENT) };
}
//# sourceMappingURL=outside_commits.js.map