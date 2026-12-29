/**
 * ONE SESSION OF LOCAL MODE, TO THE CLOUD. The text comes from the copy that was recorded on this computer, because the agent's own file may be gone. It goes
 * through the same upload as any session (`post.ts`), once for each repository somebody chose.
 *
 * ⛔ THE SERVER IS ASKED FIRST HOW FAR IT IS, and the upload goes on from there. It keeps a commit's place for good, and works it out from the request that
 * brings the commit: a session sent again from its start, when the server has a part of it, can put one at the wrong prompt. So nothing goes before the answer,
 * and a commit whose place the server already has is not sent. No usable answer: nothing of that session is sent.
 *
 * ⛔ EVERY COMMIT GOES WITH ITS PLACE, as the line it came after (`x-commits-pos`), in the piece that holds that line. One without a place isn't sent.
 */
import { zstdCompressSync } from "node:zlib";
import { elsewhereLine } from "./elsewhere_line.js";
import { planTrailer } from "./commit_files.js";
import { classify, deltaLimits } from "./policy.js";
import { buildIngestHeaders, send } from "./post.js";
import { overwriteSecretsInSpan } from "./secrets/overwrite.js";
import { MAX_CLOSING_SHAS, MAX_INFERRED_PAIRS, MAX_SPOOLED_PAIRS, MAX_SPOOLED_SHAS, WIRE_RUNGS } from "./spool.js";
const NO_BYTES = zstdCompressSync(Buffer.alloc(0));
/** The words the server knows. */
const RUNGS = new Set(WIRE_RUNGS);
/** How many lines begin at or before `byte`. */
const lineAt = (starts, byte) => {
    let [low, high] = [0, starts.length];
    while (low < high) {
        const middle = (low + high) >> 1;
        if (starts[middle] <= byte)
            low = middle + 1;
        else
            high = middle;
    }
    return low;
};
/** Where each line of a piece begins, in the file. */
function lineStarts(piece, from) {
    const starts = piece.length === 0 ? [] : [from];
    const bytes = Buffer.from(piece.buffer, piece.byteOffset, piece.byteLength);
    for (let at = bytes.indexOf(0x0a); at !== -1 && at + 1 < bytes.length; at = bytes.indexOf(0x0a, at + 1))
        starts.push(from + at + 1);
    return starts;
}
const inside = (starts, ranges) => ranges === undefined ? [] : starts.flatMap((start, line) => (ranges.some(([from, to]) => from <= start && start < to) ? [line] : []));
class Stop extends Error {
    result;
    constructor(result) {
        super(result.kind);
        this.result = result;
    }
}
/** One request, and what its answer means for the session. */
class Copier {
    r;
    /** The session's ID in the account, once an answer said it. */
    conversation;
    /** Where the last piece of the main file began that was answered. */
    reached = 0;
    lost;
    partly;
    skipped;
    constructor(r) {
        this.r = r;
        this.lost = new Set(r.under?.lost);
        this.partly = r.under?.partly === true;
        this.skipped = r.under?.skipped === true;
    }
    note(shas) {
        this.r.note?.({ shas, lost: [...this.lost], partly: this.partly, ...(this.skipped ? { skipped: true } : {}) });
    }
    headers(delta) {
        const { session } = this.r.exported;
        return buildIngestHeaders(this.r.credential, {
            sessionId: session.session_id,
            repoSlug: this.r.slug,
            agent: session.agent,
            ...(typeof session.folder === "string" ? { sessionFolder: session.folder } : {}),
            ...delta,
        });
    }
    async post(headers, body) {
        const outcome = await send(this.r.url, headers, body, this.r.timeoutMs, { readPlace: true });
        if (!this.r.held())
            throw new Stop({ kind: "stopped" });
        if (outcome.kind === "response" && this.conversation === undefined && outcome.place?.conversation !== undefined) {
            this.conversation = outcome.place.conversation;
            this.r.named?.(this.conversation);
        }
        const means = classify(outcome);
        if (outcome.kind === "unreachable")
            throw new Stop({ kind: "later" });
        if (means === "later")
            throw new Stop({ kind: "later", status: outcome.status, ...(outcome.detail === null ? {} : { code: outcome.detail.code }), ...(outcome.retryAfterMs === null ? {} : { retryAfterMs: outcome.retryAfterMs }) });
        if (means === "fatal")
            throw new Stop({ kind: "signed-out" });
        return outcome;
    }
    go() {
        if (!this.r.before())
            throw new Stop({ kind: "stopped" });
    }
    /**
     * How far is the server with this file? An empty request at byte 1: it can't be taken for a session that begins anew, and holds nothing to store. For a
     * session the server doesn't know it makes a conversation with nothing in it, which the next request fills. So it's asked right before that one.
     */
    async place(fileKey) {
        this.go();
        const { status, place } = await this.post(this.headers({ seq: 2, byteOffset: 1, fileKey }), NO_BYTES);
        if (status !== 200)
            throw new Stop({ kind: "refused" });
        if (place === undefined)
            throw new Stop({ kind: "later" });
        // Nothing was there before the question.
        return place.offset <= 1 ? { offset: 0, seq: place.seq } : place;
    }
    /** ⛔ The server's place has to be the end of a line of this copy. Where it isn't, the server has something else under this session. */
    async goesOn(file, { offset }) {
        if (offset === 0)
            return true;
        const before = await this.piece(file, offset - 1);
        return before === null || before.from >= offset || before.bytes[0] === 0x0a;
    }
    /** The next piece of the saved copy at or after `from`. Null: there's no more. ⛔ Not to be taken for the end: part of a damaged copy is answered so too. */
    async piece(file, from) {
        const end = file.spans.at(-1)?.[1] ?? 0;
        if (from >= end)
            return null;
        const answer = await this.r.ask({ schema: 1, session_id: this.r.exported.session.session_id, file: file.file, from });
        const at = Number(answer.headers["x-from"]);
        if (answer.status === 404)
            return null;
        if (answer.status !== 200 || !Number.isSafeInteger(at) || at < from || answer.body.length === 0)
            throw new Stop(answer.status === 503 ? { kind: "later", local: true } : { kind: "unreadable" });
        // ⛔ Not past the end that was named: the copy can have grown since.
        return at >= end ? null : { from: at, bytes: answer.body.subarray(0, end - at) };
    }
    /** Send a file from the server's place to its end. */
    async sendFile(file, start, carry) {
        const limits = deltaLimits(false);
        const labels = file.labels?.[this.r.repo];
        const isSaved = (from, to) => from < to && file.spans.some(([a, b]) => a < to && b > from);
        let { offset, seq } = start;
        let next = await this.piece(file, offset);
        while (next !== null) {
            let { from, bytes } = next;
            if (isSaved(offset, from))
                this.partly = this.skipped = true;
            const following = await this.piece(file, from + bytes.length);
            while (bytes.length > 0) {
                const starts = lineStarts(bytes, from);
                let lines = carry.lines(starts, from + bytes.length);
                let made = this.body(bytes, starts, lines, labels);
                // One request can hold less than a piece. ⛔ Only a single line is ever too long.
                while (lines > 1 && (made.frame.length > limits.frameBytes || made.size > limits.rawBytes))
                    made = this.body(bytes, starts, (lines = lines >> 1), labels);
                const size = made.size;
                const isLast = following === null && size === bytes.length;
                if (made.frame.length > limits.frameBytes || size > limits.rawBytes) {
                    // One line longer than a request may be: it's left out, as in any upload.
                    this.partly = this.skipped = true;
                    if (isLast)
                        await this.request(file.file, (seq += 1), from + size, NO_BYTES, carry.take({ from: from + size, to: from + size, starts: [], isLast }));
                }
                else {
                    await this.request(file.file, (seq += 1), from, made.frame, carry.take({ from, to: from + size, starts: starts.slice(0, lines), isLast }), made.label);
                }
                from += size;
                bytes = bytes.subarray(size);
            }
            offset = from;
            next = following;
        }
        if (isSaved(offset, Infinity))
            this.partly = true;
        return seq;
    }
    body(bytes, starts, lines, labels) {
        const size = lines === starts.length ? bytes.length : starts[lines] - starts[0];
        const taken = starts.slice(0, lines);
        const label = labels === undefined ? null : elsewhereLine(inside(taken, labels.elsewhere), inside(taken, labels.placed));
        // The copy was made with secrets overwritten. Once more, by the rules of this version: it never changes a length.
        const text = overwriteSecretsInSpan(Buffer.from(bytes.subarray(0, size)));
        return { size, frame: zstdCompressSync(label === null ? text : Buffer.concat([text, label])), label: label?.length ?? 0 };
    }
    async request(fileKey, seq, byteOffset, frame, load, label = 0) {
        const { commits, positions, rewrites, inferred, final, omitted, settle } = load;
        this.go();
        for (const { sha } of omitted)
            this.lost.add(sha);
        if (commits.length + omitted.length > 0 || this.partly)
            this.note(commits.map(({ sha }) => sha));
        const observed = {
            shas: commits.map(({ sha }) => sha),
            attributions: commits.map(({ evidence }) => evidence),
            files: commits.map(({ paths }) => paths ?? []),
            count: commits.length,
        };
        const withFiles = planTrailer({ granted: true, isLast: true, lean: false, frameBytes: deltaLimits(false).frameBytes, commits: observed }, frame);
        const headers = this.headers({
            seq,
            byteOffset,
            fileKey,
            final,
            ...(commits.length === 0 ? {} : { commits: observed, commitsPos: positions.join(",") }),
            ...(rewrites.length === 0 ? {} : { rewrites }),
            ...(inferred.length === 0 ? {} : { inferredRewrites: inferred }),
            ...(label === 0 ? {} : { elsewhereLength: label }),
            ...(withFiles === null ? {} : { commitFilesLength: withFiles.length }),
        });
        const { status, commitsRetry, captureId, inferredStored } = await this.post(headers, withFiles?.body ?? frame);
        if (status !== 200)
            throw new Stop({ kind: "refused" });
        if (fileKey === "main")
            this.reached = byteOffset;
        // Asked for again because no turn was closed: the turn is still open, and the next piece begins in it. After a closed turn that place would be wrong, so
        // these stay without a link, and are counted.
        const again = captureId === "" ? (commitsRetry ?? []) : [];
        if (captureId !== "")
            for (const sha of commitsRetry ?? [])
                this.lost.add(sha);
        settle(new Set(again));
        if (commits.length > 0)
            this.note(again);
        return inferredStored;
    }
    /** What is known about rewritten commits needs no place: requests of their own, with no bytes. ⛔ Before the text: a stop after that would end the session without them. */
    async sendRewrites(rewrites, { offset, seq: last }) {
        let seq = last;
        for (const pairs of pairsOf(rewrites)) {
            // It says how many of the inferred ones it stored. None: once or twice more, as any upload does.
            for (let tries = 0; tries < 3; tries += 1)
                if ((await this.request("main", (seq += 1), Math.max(1, offset), NO_BYTES, { ...NOTHING, ...pairs })) !== 0 || pairs.inferred.length === 0)
                    break;
        }
        return seq;
    }
}
const NOTHING = { commits: [], positions: [], rewrites: [], inferred: [], final: false, omitted: [], settle: () => { } };
const EMPTY = { lines: (starts) => starts.length, take: () => NOTHING };
/** Which commits go with which piece of the main file. The last piece closes the session. */
class Commits {
    end;
    closes;
    /** They went, and no turn was closed by then. The next piece begins in their turn, so there they come before its first line. */
    again;
    waiting;
    sent = new Set();
    /** `open`: commits of the turn that is open where this upload begins. `end`: where the copy should end. */
    constructor(commits, open, end, closes) {
        this.end = end;
        this.closes = closes;
        this.again = open;
        this.waiting = [...commits].sort((a, b) => a.byte - b.byte);
    }
    /** Sent, and not linked yet, because their turn is still open. */
    get open() {
        return this.again;
    }
    /** ⛔ A request takes a number of commits, and one that has to wait would come too late for its turn. So the piece ends before the first that has no room. */
    lines(starts, to) {
        const over = this.waiting.filter(({ byte }) => byte < to)[Math.max(0, MAX_SPOOLED_SHAS - this.again.length)];
        return over === undefined ? starts.length : Math.max(1, lineAt(starts, over.byte) - 1);
    }
    take({ from, to, starts, isLast }) {
        const due = this.waiting.filter(({ byte }) => byte < to || isLast);
        this.waiting = this.waiting.filter((commit) => !due.includes(commit));
        const omitted = due.filter(({ byte }) => byte < from || (byte >= to && to < this.end));
        const here = due.filter((commit) => !omitted.includes(commit));
        // Only one line with more commits than that has no room for all of them.
        const now = [...this.again.map((commit) => ({ commit, at: "b" })), ...here.map((commit) => ({ commit, at: String(lineAt(starts, commit.byte) || "b") }))].slice(0, MAX_CLOSING_SHAS);
        return {
            ...NOTHING,
            commits: now.map(({ commit }) => commit),
            positions: now.map(({ at }) => at),
            final: isLast && this.closes,
            omitted,
            settle: (again) => {
                for (const { commit } of now)
                    this.sent.add(commit.sha);
                this.again = now.flatMap(({ commit }) => (again.has(commit.sha) ? [commit] : []));
            },
        };
    }
}
/** One session's copy for one repository. Never throws. */
export async function uploadCopy(r) {
    const copier = new Copier(r);
    const named = () => (copier.conversation === undefined ? {} : { conversation: copier.conversation });
    const { session, commits, rewrites } = r.exported;
    const main = session.files.find(({ file }) => file === "main");
    const end = main?.spans.at(-1)?.[1];
    if (main === undefined || end === undefined)
        return { kind: "unreadable" };
    try {
        const place = await copier.place("main");
        const unsure = new Set(r.under?.shas);
        const reached = { main: Math.max(end, place.offset) };
        let highest = place.seq;
        const isThere = place.offset >= end && unsure.size === 0;
        if (!isThere && !(await copier.goesOn(main, place)))
            return { kind: "refused" };
        // Sub-agents first: a turn is closed with what they did in it.
        for (const file of session.files) {
            if (file === main)
                continue;
            const at = await copier.place(file.file);
            if (!(await copier.goesOn(file, at))) {
                copier.partly = true;
                continue;
            }
            // ⛔ A session that is whole there stays exactly as it is. Its last turn is closed, and what a sub-agent's file brings later belongs to no turn: nobody would see it.
            if (isThere && r.goesOn !== true) {
                if (at.offset < (file.spans.at(-1)?.[1] ?? 0))
                    copier.partly = true;
                reached[file.file] = at.offset;
                continue;
            }
            highest = Math.max(highest, await copier.sendFile(file, at, EMPTY));
            reached[file.file] = Math.max(file.spans.at(-1)?.[1] ?? 0, at.offset);
        }
        if (isThere)
            return { kind: "there", without: copier.lost.size, partly: copier.partly, ...(copier.skipped ? { skipped: true } : {}), ...named(), reached: { seq: highest, files: reached, open: [] } };
        const mine = commits.filter((commit) => commit.repo === r.repo);
        const placed = mine.filter(({ byte, evidence }) => byte !== null && RUNGS.has(evidence));
        // ⛔ Before the account's place, only a commit of the turn that is open there may go: before the first line that goes now is that turn's place, and a wrong
        // one for a turn that is closed. A request whose answer nobody heard was taken with the bytes the account has, so its other commits are there.
        const isOpen = ({ byte, sha, turn_to: to }) => byte < place.offset && (to === null || to > place.offset || (to === place.offset && unsure.has(sha)));
        // Past the place where it was asked for again, a commit that waits went with such a request too. Its turn is open there still only if Local's copy says so.
        const asked = place.offset === 0 ? [] : (r.waits ?? []);
        const waits = asked.filter((one) => place.offset <= one.byte || placed.some((commit) => commit.sha === one.sha && isOpen(commit)));
        const others = placed.filter(({ sha }) => !asked.some((one) => one.sha === sha));
        const carry = new Commits(others.filter(({ byte }) => byte >= place.offset), [...waits, ...others.filter(isOpen)], end, r.goesOn !== true);
        for (const { sha } of asked)
            if (!waits.some((one) => one.sha === sha))
                carry.sent.add(sha);
        const told = await copier.sendRewrites(rewrites.filter(({ repo }) => repo === r.repo), place);
        let seq = await copier.sendFile(main, { ...place, seq: told }, carry);
        // Local's copy has lost all of it that should go now.
        if (seq === told && place.offset < end)
            return { kind: "unreadable" };
        // All of it went before, and nobody heard the answer to the last request.
        if (place.offset >= end)
            await copier.request("main", (seq += 1), end, NO_BYTES, carry.take({ from: end, to: end, starts: [], isLast: true }));
        return { kind: "moved", shas: [...carry.sent], without: mine.length - placed.length + copier.lost.size, partly: copier.partly, ...(copier.skipped ? { skipped: true } : {}), ...named(), reached: { seq: Math.max(highest, seq), files: reached, open: carry.open } };
    }
    catch (error) {
        // Only the package's side can throw something else: `send` answers for the network.
        const result = error instanceof Stop ? error.result : { kind: "later", local: true };
        return result.kind === "later" ? { ...result, reached: copier.reached } : result;
    }
}
/** The session's ID in the account, and the number of the last request: the question alone, for a session that goes without Local's copy. */
export async function askConversation(r) {
    const nothing = { session: { ...r.session, repos: [], last_ms: null, files: [] }, commits: [], rewrites: [] };
    const copier = new Copier({ ...r, repo: r.slug, exported: nothing, ask: () => Promise.reject(new Error("not asked")) });
    try {
        const { seq } = await copier.place("main");
        return { conversation: copier.conversation, seq };
    }
    catch (error) {
        return error instanceof Stop ? error.result : { kind: "later" };
    }
}
/** As many as one request takes: what git said, and one group of what the client worked out. */
function pairsOf(rewrites) {
    const exact = rewrites.filter(({ how }) => how === "git").map(({ ancestor, successor }) => `${ancestor}:${successor}`);
    const groups = new Map();
    for (const { how, ancestor, successor, patch_id } of rewrites) {
        if (how !== "inferred" || patch_id === null)
            continue;
        const name = `${successor}:${patch_id}`;
        groups.set(name, [...(groups.get(name) ?? []), `${ancestor}:${name}`]);
    }
    const inferred = [...groups.values()].map((group) => group.slice(0, MAX_INFERRED_PAIRS));
    const out = [];
    while (exact.length + inferred.length > 0)
        out.push({ rewrites: exact.splice(0, MAX_SPOOLED_PAIRS), inferred: inferred.shift() ?? [] });
    return out;
}
/** Bytes this repository was never sent are about another one: they go with that said. */
export function withLabels(exported, repo) {
    const { session } = exported;
    return {
        ...exported,
        session: {
            ...session,
            files: session.files.map((file) => {
                const has = file.saved?.[repo] ?? [];
                const elsewhere = [...(file.labels?.[repo]?.elsewhere ?? [])];
                for (const [from, to] of file.spans) {
                    let at = from;
                    for (const [a, b] of has) {
                        if (b <= at || a >= to)
                            continue;
                        if (a > at)
                            elsewhere.push([at, a]);
                        at = Math.max(at, b);
                    }
                    if (at < to)
                        elsewhere.push([at, to]);
                }
                return { ...file, labels: { [repo]: { elsewhere, placed: file.labels?.[repo]?.placed ?? [] } } };
            }),
        },
    };
}
//# sourceMappingURL=history_upload.js.map