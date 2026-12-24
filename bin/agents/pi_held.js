/**
 * ⛔ What of a Pi session file is not this session's own, beside a conversation `vibecommit resume` loaded (`resume/carried_over.ts` asks here):
 *
 *   - THE COPY A FORK BEGINS WITH. `/fork`, `/clone` and `pi --fork <file>` make a new file with the old conversation in it, line for line, and it belongs to
 *     the old session. It ends where the file ended when Pi opened it, which our add-on says. Without that: after the lines whose ids the old session's file
 *     has too, or after the last line that is older than the fork, whichever is later.
 *   - EVERYTHING AFTER THE SESSION CHANGED ITS FOLDER. Pi can go on with a session in another folder than the one on its first line (another project that
 *     shares its store folder, or a folder that was moved), and writes a system message with the new one. Paths and commits from there on would be read in the
 *     wrong place. An add-on can replace that message, so a change our add-on saw is kept too.
 *   - WHAT WAS SENT FROM A FILE OF AN OLD FORM. Pi rewrites such a file when it opens it again, line for line and longer, so an offset in it means nothing any
 *     more. The number of its lines does.
 *   - A SECOND FILE WITH THE ID of a session that is recorded already. A person can choose an id, and use it in two projects.
 *
 * What is kept about a session is in small files of its own, written once and never changed: a later event must not move a boundary. Only the number of lines
 * follows an old file for as long as it has its old form.
 */
import { randomBytes } from "node:crypto";
import { closeSync, constants, existsSync, fstatSync, linkSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname } from "node:path";
import { writeFileAtomic } from "../atomic_write.js";
import { piFactPath, piSessionOf } from "../paths.js";
import { physicalPath } from "../physical_path.js";
import { linesFrom, linesWith, parsedLine } from "../session_lines.js";
import { readPiSession } from "./pi_file.js";
/** A fork's file has only the copy in it when Pi has just made it. Later there are new lines, and its size says nothing. */
const JUST_MADE_MS = 60_000;
const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
/** What is kept, or null when nothing is. ⛔ THROWS when it is there and can't be read: a caller that can't know must not send. */
function kept(home, id, fact) {
    try {
        return readFileSync(piFactPath(home, id, fact), "utf8");
    }
    catch (error) {
        if (error.code === "ENOENT")
            return null;
        throw error;
    }
}
/** Keep a fact, unless there is one already. Answers with the one that counts. */
function keepOnce(home, id, fact, value) {
    const path = piFactPath(home, id, fact);
    const made = `${path}.${process.pid}.${randomBytes(4).toString("hex")}`;
    try {
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
        writeFileSync(made, value, { mode: 0o600, flag: "wx" });
        linkSync(made, path);
    }
    catch (error) {
        if (error.code !== "EEXIST")
            throw error;
    }
    finally {
        rmSync(made, { force: true });
    }
    return kept(home, id, fact);
}
const numberKept = (home, id, fact) => {
    const text = kept(home, id, fact);
    if (text === null)
        return null;
    const value = Number(text);
    if (!Number.isSafeInteger(value) || value < 0 || String(value) !== text)
        throw new Error("what is kept about this session is damaged");
    return value;
};
/**
 * To be asked before anything of `path` is sent: whether it is the file recorded under its id. The first one that is asked about is, for good.
 * ⛔ THROWS when that can't be kept.
 */
export function claimPiFile(home, path) {
    const session = readPiSession(path);
    if (session === null || keepOnce(home, session.id, "file", basename(path)) !== basename(path))
        return false;
    if (session.oldForm) {
        let lines = 0;
        withFile(path, (fd, size) => {
            // Pi drops a line it can't read when it writes the file again
            for (const line of linesFrom(fd, 0, size))
                if (parsedLine(line.bytes) !== null)
                    lines += 1;
        });
        writeFileAtomic(piFactPath(home, session.id, "lines"), String(lines), 0o600);
    }
    return true;
}
function withFile(path, read) {
    const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
    try {
        const stat = fstatSync(fd);
        if (!stat.isFile())
            throw new Error("not a file");
        return read(fd, stat.size);
    }
    finally {
        closeSync(fd);
    }
}
/** The name of the file recorded under an id, or null. */
export const recordedPiFile = (home, id) => kept(home, id, "file");
/** Whether another file is recorded under this file's id. ⛔ THROWS when that can't be read. */
export function isAnotherPiFile(home, path) {
    const id = piSessionOf(path);
    const recorded = id === null ? null : recordedPiFile(home, id);
    return recorded !== null && recorded !== basename(path);
}
const sameFolder = (a, b) => {
    if (a === b)
        return true;
    const place = physicalPath(a);
    return place !== null && place === physicalPath(b);
};
/** The ids of the lines in the old session's file; none when it is gone. */
function idsIn(path) {
    const ids = new Set();
    try {
        withFile(path, (fd, size) => {
            for (const line of linesFrom(fd, 0, size)) {
                const entry = parsedLine(line.bytes);
                if (isObj(entry) && typeof entry.id === "string")
                    ids.add(entry.id);
            }
        });
    }
    catch {
        // gone, or not readable: the time decides
    }
    return ids;
}
/** The first `lines` lines, which were sent when the file had its old form. */
function sentBefore(fd, size, lines) {
    let to = 0;
    for (const line of linesFrom(fd, 0, size)) {
        if (lines === 0)
            break;
        lines -= 1;
        to = line.end;
    }
    return { from: 0, to };
}
/** The copy a fork begins with, or null for a session that is no fork. The first line is the fork's own. */
function copiedPart(fd, size, session, stored) {
    if (session.parent === null)
        return null;
    const from = linesFrom(fd, 0, size).next().value.end;
    let to = from;
    if (stored !== null) {
        // Pi writes a fork's file at once only when there is something in it to copy
        for (const line of linesFrom(fd, from, size)) {
            if (line.end === stored)
                return { from, to: stored };
            if (line.end > stored)
                break;
        }
        throw new Error("what is kept about this session is damaged");
    }
    const theirs = idsIn(session.parent);
    for (const line of theirs.size === 0 ? [] : linesFrom(fd, from, size)) {
        const entry = parsedLine(line.bytes);
        // Pi writes the labels of what it copied again, with ids of their own
        if (!isObj(entry) || !theirs.has(entry.type === "label" && !theirs.has(entry.id) ? entry.targetId : entry.id))
            break;
        to = line.end;
    }
    // The old file can be cut short, and a clock can be wrong: the later of the two ends counts.
    for (const line of linesFrom(fd, to, size)) {
        const entry = parsedLine(line.bytes);
        if (isObj(entry) && Date.parse(String(entry.timestamp)) < session.startedMs)
            to = line.end;
    }
    return { from, to };
}
const OPEN = "<cwd>\n";
const CLOSE = "\n</cwd>";
/** The folder a system message says Pi runs in, or null for any other line. */
function folderSaid(line) {
    const entry = parsedLine(line);
    const message = isObj(entry) && entry.type === "message" && isObj(entry.message) ? entry.message : null;
    const section = message?.role === "system" && isObj(message.sections) ? message.sections.cwd : null;
    const text = typeof section === "string" ? section.trim() : "";
    return text.startsWith(OPEN) && text.endsWith(CLOSE) && text.length > OPEN.length + CLOSE.length ? text.slice(OPEN.length, -CLOSE.length) : null;
}
/** Where the first system message from `at` on starts that names another folder than the session's own. */
function folderChange(fd, at, size, session) {
    // Pi writes this one with `/` for every `\`
    const own = session.cwd.replaceAll("\\", "/");
    for (const line of linesWith(fd, "<cwd>", at, size, size)) {
        const folder = folderSaid(line.bytes);
        if (folder !== null && !sameFolder(folder, own))
            return line.start;
    }
    return null;
}
/** What is kept about the session of `path`, as one word: what was worked out with another one is out of date. */
export function piFactsOf(home, path) {
    const id = piSessionOf(path) ?? "";
    return JSON.stringify(["copied", "stop", "file", "lines"].map((fact) => kept(home, id, fact)));
}
/** ⛔ THROWS for a file that can't be judged, and for one that isn't the file recorded under its id. */
export function piHeld(home, path, fd, size) {
    const session = readPiSession(path);
    if (session === null)
        throw new Error("not a session file Pi wrote");
    if (isAnotherPiFile(home, path))
        throw new Error("another file is recorded under this session's id");
    const lines = session.oldForm ? null : numberKept(home, session.id, "lines");
    const recorded = lines === null ? copiedPart(fd, size, session, numberKept(home, session.id, "copied")) : sentBefore(fd, size, lines);
    const stops = [folderChange(fd, recorded?.to ?? 0, size, session), numberKept(home, session.id, "stop")].filter((at) => at !== null);
    return { recorded: recorded === null || recorded.to === recorded.from ? null : recorded, until: stops.length === 0 ? null : Math.min(...stops) };
}
/**
 * Whether what is done in the session of `id` now is not to be recorded: it went on in another folder, by what our add-on saw or by its file (null: not found),
 * or that file is not the one recorded under the id. What can't be judged isn't recorded either.
 */
export function goesUnrecorded(home, id, path) {
    try {
        if (kept(home, id, "stop") !== null || (path !== null && isAnotherPiFile(home, path)))
            return true;
        // Pi writes a new session's file with the first answer
        return path !== null && existsSync(path) && withFile(path, (fd, size) => piHeld(home, path, fd, size)).until !== null;
    }
    catch {
        return true;
    }
}
/**
 * Keep what only our add-on can know, from one of its messages: how long a fork's file was when Pi opened it (`opened`, with the start message), and that Pi
 * runs in another folder than the session's (`cwd`). A change that no start message told of has no known beginning: then nothing more is sent.
 */
export function keepFromPi(home, path, said) {
    const session = readPiSession(path);
    if (session === null)
        return;
    const age = said.nowMs - session.startedMs;
    if (said.opened !== null && session.parent !== null && age >= 0 && age < JUST_MADE_MS)
        keepOnce(home, session.id, "copied", String(said.opened));
    if (sameFolder(said.cwd, session.cwd))
        return;
    if (said.opened === null && withFile(path, (fd, size) => piHeld(home, path, fd, size)).until !== null)
        return;
    keepOnce(home, session.id, "stop", String(said.opened ?? 0));
}
//# sourceMappingURL=pi_held.js.map