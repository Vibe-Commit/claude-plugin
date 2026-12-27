/**
 * The failure policy — CR-018, D58 (plan §ER22/§ER10/§ER11/§ER4).
 *
 * The defect this replaces, verbatim from the register: *"5xx was unclassified
 * and fell through to advance-and-discard; 401/413 never succeed."* Every failed
 * POST used to reach the same code, so the offset moved forward as if the bytes
 * had been delivered. They had not.
 *
 * ## Three classes, and why `never` and `fatal` are not the same class
 *
 *   later   Hold the offset. The NEXT hook invocation retries from the same
 *           point. Transient: 5xx, no-response, 429, and 403 — a 403 here is
 *           org-approval-pending, which means later, not failed (D60 §D12).
 *   never   Advance PAST the failing bytes and stamp a gap, so the record shows
 *           an honest hole instead of pretending nothing happened. Per-PAYLOAD:
 *           resending the identical bytes cannot work (413, a 400 that says so).
 *   fatal   Stop attempting further sends for this session until the user
 *           reconnects. Per-CREDENTIAL, which is the whole difference from
 *           `never`: 401 does not describe these bytes, it describes the token.
 *
 * **`later` never means a synchronous retry inside one hook invocation.** D56
 * plan §D8 is a founder override that is not to be re-argued: the hook must never
 * block or slow a developer's turn. "Later" means the bytes stay in the
 * transcript file — which is where they already are — and the hook that fires on
 * the next turn picks them up from the same offset.
 *
 * ## The table is data on purpose
 *
 * The title's word "table" is load-bearing. The classification is a literal data
 * structure, so it is auditable by reading it and testable without exercising a
 * real network failure. The original bug was an UNCLASSIFIED status silently
 * defaulting to lossy behaviour, so the default here is explicit and it is
 * `later` — the safe direction. A status nobody enumerated holds its bytes; it
 * never discards them.
 *
 * This module is PURE. No fs, no network, no clock — `state.ts` persists, and the
 * caller supplies `nowMs`. That is what lets both backlog caps be tested at their
 * boundaries without waiting a day for one of them.
 */
import { ERRORS } from "./copy/index.js";
/**
 * THE TABLE. Status codes named one by one, because a family rule that swept up
 * a whole `4xx` would be the implicit fallthrough this task exists to remove.
 *
 * Adding a row is how a new structurally-invalid status becomes `never`. Until
 * someone does, an unnamed `4xx` resolves to `DEFAULT_CLASS` and HOLDS its bytes:
 * a status we have not reasoned about is not one we discard data for.
 */
export const STATUS_CLASSES = new Map([
    // A 400 does not say whether the same bytes would be refused again: a body cut off or damaged on the way gets one too, sometimes from Node's
    // HTTP parser or a proxy, with no body at all. So it holds, for a bounded number of tries (`nextRefusal`), and only the code that says the
    // request can never be accepted is `never` at once (`INVALID_UPLOAD_HEADERS`, in `classify`).
    [400, "later"],
    // The credential, not the payload. Terminal until the user reconnects.
    [401, "fatal"],
    // Org approval pending (D60 §D12). Capture has not stopped; it is waiting.
    [403, "later"],
    // Payload too large. Retrying the same bytes cannot work.
    //
    // ⚠ PR 4a: this row is now the verdict on a span that CANNOT BE SPLIT — a single record that alone exceeds a limit.
    // `deliver()` halves a splittable span at a record boundary and sends the two halves, which are different bytes, so the
    // reason above still holds for what reaches this table. Only a `deliver()` given no `RecordCutter` (a caller that
    // cannot align) classifies a 413 here directly, and it is `never` there exactly as before.
    [413, "never"],
    // Rate limited. The definition of transient.
    [429, "later"],
]);
/** `5xx` — the server's problem, not the payload's. */
export const SERVER_ERROR_CLASS = "later";
/** No HTTP response at all: DNS, refused, TLS, timeout, abort. */
export const NETWORK_CLASS = "later";
/**
 * The explicit default. **It is `later` and it must stay `later`.** An implicit
 * fallthrough to advance-and-discard is the original defect at a smaller scale.
 */
export const DEFAULT_CLASS = "later";
/** Classify one HTTP status. `2xx` is the only success. */
export function classifyStatus(status) {
    if (status >= 200 && status < 300)
        return "ok";
    const named = STATUS_CLASSES.get(status);
    if (named !== undefined)
        return named;
    if (status >= 500 && status < 600)
        return SERVER_ERROR_CLASS;
    return DEFAULT_CLASS;
}
/**
 * The wire code for "the user turned this repository off, on their account" (slice 2, `CR-259`). A cross-repo contract, like
 * `CAPTURE_NOT_APPROVED`: the server answers `403 { error: "repository_excluded" }` to a credential that has synced its
 * grants. Its sibling `repository_not_granted` is ALSO a 403 and is `later` — nothing here names it, because the 403 row
 * above already says so and a code we did not need to name is one fewer that can drift.
 */
export const REPOSITORY_EXCLUDED = "repository_excluded";
/**
 * C3 (any-folder capture, R7 · D9): a FOLDER repository (`local:folder:<12 hex>`) has ONE uploader, its creator. The server
 * answers `403 { error: "folder_repository_forbidden" }` to any other caller (two members whose launch folder has the same
 * absolute path hash to one slug), stores nothing, and names no org, user or repository in the body. Contract: the server's folder
 * rule (A-T11, commit 9153abc on branch `w3/a-t11-t12-mcp`). Like `REPOSITORY_EXCLUDED` it is a code-keyed 403 and is `never`: the bytes are not held for a
 * "later" that will refuse them again every firing. It is a PER-TARGET outcome: it is never credential-wide and never `fatal`.
 */
export const FOLDER_REPOSITORY_FORBIDDEN = "folder_repository_forbidden";
/**
 * The server's code for an upload whose address headers it will always refuse (`400 { error: "invalid_upload_headers" }`). The same upload
 * gets the same answer every time, so it is `never`. An older server sends `invalid_request` for this AND for a body it can't decode, which
 * can be damage on the way, so that code proves nothing and holds.
 */
export const INVALID_UPLOAD_HEADERS = "invalid_upload_headers";
/**
 * Classify one attempt, response or not.
 *
 * ⛔ **TWO 403s ARE `never` (`repository_excluded`, `folder_repository_forbidden`), AND EACH IS IDENTIFIED BY THE ERROR CODE ALONE** (`ErrorDetail.code` is the only thing a caller may
 * branch on, `post.ts`) — and only on a 403. `never` drops bytes, so every doubt is `later`: a 403 with no body, a body that
 * did not parse or was cut off, a code this client does not know, and the same code on any other status all fall through
 * to the 403 row. Excluded means the user said not to capture this repo, so its bytes are not held for a "later" that the
 * user has already refused.
 */
export function classify(outcome) {
    if (outcome.kind === "unreachable")
        return NETWORK_CLASS;
    if (outcome.status === 403 && (outcome.detail?.code === REPOSITORY_EXCLUDED || outcome.detail?.code === FOLDER_REPOSITORY_FORBIDDEN)) {
        return "never";
    }
    if (outcome.status === 400 && outcome.detail?.code === INVALID_UPLOAD_HEADERS)
        return "never";
    return classifyStatus(outcome.status);
}
// ---------------------------------------------------------------------------
// The bounded retry of a 400 that does not say it is final.
// ---------------------------------------------------------------------------
/** Backoff on `later` (plan §3.12): the upload worker's, and the wait between tries of a refused range. */
export const BACKOFF_FIRST_MS = 5_000;
export const BACKOFF_MAX_MS = 5 * 60_000;
/** `5 s, 10 s, ... 5 min`, with ±25 % jitter. Pure given `random`. */
export function backoffMs(failures, random) {
    const base = Math.min(BACKOFF_MAX_MS, BACKOFF_FIRST_MS * 2 ** Math.max(0, failures - 1));
    return Math.floor(base * (0.75 + random() * 0.5));
}
/**
 * How many times one range of bytes is sent before a 400 that may not be final is taken as final. With `backoffMs` the tries spread over about ten
 * minutes: long enough for a proxy or a deploy to recover, short enough that a range the server really cannot take does not hold its session for good.
 */
export const REFUSAL_TRIES = 8;
/** After an EMPTY closing request was given up, how long before it may be asked once more. Nothing is lost while it waits: it carries no bytes. */
export const REFUSED_CLOSE_RETRY_MS = 60 * 60_000;
const isEmpty = (span) => span.from === span.to;
/** A 400 that does not say it is final. Its body names nothing this client may act on, a code that belongs to a 403 included. */
export function isUnprovenRefusal(outcome) {
    return outcome.kind === "response" && outcome.status === 400 && classify(outcome) === "later";
}
/** The refusal on record that speaks for a span starting where this one does, or null. An empty request and one with bytes never speak for each other. */
export function refusalOf(state, span) {
    const refused = state.refused;
    return refused !== undefined && refused.from === span.from && isEmpty(refused) === isEmpty(span) ? refused : null;
}
/** How long until the refused range may be asked again; 0 when it may be now. A wait longer than any this module sets is a clock that moved back. */
export function refusalWaitMs(refused, nowMs) {
    const wait = refused.retryAt - nowMs;
    return wait > 0 && wait <= Math.max(BACKOFF_MAX_MS, REFUSED_CLOSE_RETRY_MS) ? wait : 0;
}
/**
 * The record after one more refusal of `span`. The count goes on only for bytes that were in every earlier try: a span that reaches past the
 * recorded range starts its own count, so bytes that arrived since are never given up on the strength of tries they were not part of.
 */
export function nextRefusal(state, span, nowMs, waitMs) {
    const before = refusalOf(state, span);
    const tries = before !== null && span.to <= before.to ? Math.min(before.tries + 1, REFUSAL_TRIES) : 1;
    const wait = tries >= REFUSAL_TRIES ? REFUSED_CLOSE_RETRY_MS : waitMs(tries);
    return { from: span.from, to: span.to, tries, retryAt: nowMs + wait };
}
/**
 * The §13.6 copy for a class.
 *
 * `ERRORS` was scaffolded for this task and carries exactly these three lines, so
 * this is the one place a class becomes a sentence. Nothing in the HOOK path
 * calls it — a hook speaks only through `systemMessage` (§13.7) — but `CR-021`'s
 * `status` needs a class-to-copy mapping and this is where it belongs rather than
 * as a fourth `switch` in a verb body.
 */
export function failureCopy(cls) {
    switch (cls) {
        case "later":
            return ERRORS.networkLater;
        case "never":
            return ERRORS.payloadNever;
        case "fatal":
            return ERRORS.authFatal;
    }
}
export const EMPTY_FILE_STATE = {
    sentOffset: 0,
    backlog: [],
    gapBytes: 0,
    gapCount: 0,
    lastSentAt: 0,
    lean: false,
};
/**
 * The caps.
 *
 * ⚠ **Neither the register nor `DECISIONS.md` specifies an eviction policy once a
 * cap is hit.** What is decided is only that both caps exist. The rule below is
 * this task's choice, stated rather than smuggled: **drop the oldest span,
 * advance past it, stamp a gap, continue.** It is the `never` class's own shape
 * applied to our own storage, and it is the only option that neither grows
 * unbounded nor blocks — the two things D56 §D8 forbids outright.
 *
 * `entries` is not a third policy. It is the same drop-oldest rule guarding the
 * degenerate shape where a file grows one byte at a time: the byte cap alone
 * would permit `MAX_BACKLOG_BYTES` single-byte entries.
 */
export const BACKLOG_CAPS = {
    bytes: 8 * 1024 * 1024,
    ageMs: 24 * 60 * 60 * 1000,
    entries: 512,
};
/**
 * Read the caps from the environment.
 *
 * Same shape as `hookBudgetMs`: an unset or unparseable value takes the default
 * rather than disabling the cap, because a cap that an empty string can switch
 * off is not a cap. Present for operators with unusual transcript volumes and
 * for the tests, which have to reach a boundary they cannot otherwise reach.
 */
export function resolveCaps(env) {
    return {
        bytes: positiveOr(env.VIBECOMMIT_BACKLOG_MAX_BYTES, BACKLOG_CAPS.bytes),
        ageMs: positiveOr(env.VIBECOMMIT_BACKLOG_MAX_AGE_MS, BACKLOG_CAPS.ageMs),
        entries: positiveOr(env.VIBECOMMIT_BACKLOG_MAX_ENTRIES, BACKLOG_CAPS.entries),
    };
}
function positiveOr(raw, fallback) {
    if (raw === undefined)
        return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
// ---------------------------------------------------------------------------
// Delta sizing — PR 4a. One request carries one DELTA, never the whole span to EOF.
// ---------------------------------------------------------------------------
/**
 * The most RAW transcript bytes one delta carries. The server's own ceiling is 16 MiB decompressed
 * (`MAX_DELTA_BYTES`, `ingest_session.ts:146`); half of it leaves room for redaction markers and for a record that
 * straddles the cut.
 */
export const MAX_DELTA_RAW_BYTES = 8 * 1024 * 1024;
/**
 * The most COMPRESSED bytes one delta's frame may be. The server refuses a request body over 1 MiB (`MAX_BODY_BYTES`,
 * `src/transport/server.ts:115`, a 413); 960 KiB leaves the rest for the framing the body does not include.
 */
export const MAX_DELTA_FRAME_BYTES = 960 * 1024;
const CLOUD_LIMITS = { rawBytes: MAX_DELTA_RAW_BYTES, frameBytes: MAX_DELTA_FRAME_BYTES };
/** The local package takes a request of up to 72 MiB, and one record of up to 64 MiB. */
const LOCAL_LIMITS = { rawBytes: MAX_DELTA_RAW_BYTES, frameBytes: 72 * 1024 * 1024, recordBytes: 64 * 1024 * 1024 };
export const deltaLimits = (local) => (local ? LOCAL_LIMITS : CLOUD_LIMITS);
/**
 * Cut the next delta from `from`: everything to `eof` when it fits, else up to the last record boundary inside `maxRaw`.
 *
 * Pure; the cutter is the only thing that touches a file.
 */
export function planChunk(cutter, from, eof, maxRaw = MAX_DELTA_RAW_BYTES) {
    if (eof - from <= maxRaw)
        return { kind: "span", to: eof };
    const boundary = cutter.lastBoundary(from, from + maxRaw);
    if (boundary !== null)
        return { kind: "span", to: boundary };
    const end = cutter.firstBoundary(from);
    return end === null ? { kind: "wait" } : { kind: "oversize", to: end };
}
/**
 * Where to cut `[from, to)` in two, at a record boundary, or `null` when the span is a single record and cannot be.
 *
 * Halves by bytes, snapping back to the last boundary at or before the middle. When the first record is longer than
 * half, the cut is that record's end, so the oversize record goes out alone and a second 413 on it is final.
 */
export function splitPoint(cutter, from, to) {
    const middle = from + Math.floor((to - from) / 2);
    const boundary = cutter.lastBoundary(from, middle);
    if (boundary !== null)
        return boundary;
    const end = cutter.firstBoundary(from);
    return end !== null && end < to ? end : null;
}
/** Undelivered bytes currently held. */
export function pendingBytes(state) {
    if (state.backlog.length === 0)
        return 0;
    return state.backlog[state.backlog.length - 1].to - state.backlog[0].from;
}
export function replayDecision(sentOffset, firingEof, realSize) {
    if (realSize < sentOffset)
        return { kind: "deliver", eof: realSize };
    if (firingEof <= sentOffset)
        return { kind: "noop" };
    return { kind: "deliver", eof: Math.min(firingEof, realSize) };
}
/**
 * The span the next attempt should carry: everything from the offset to `eof`.
 *
 * A file SHORTER than the offset means the transcript was replaced or truncated —
 * a new file at a path we have state for. Resync from 0 rather than reading a
 * negative-length slice; the server is idempotent on `(session, offset)`.
 */
export function nextSpan(state, eof) {
    const from = state.sentOffset > eof ? 0 : state.sentOffset;
    return eof > from ? { from, to: eof } : null;
}
/**
 * Everything up to `to` arrived. The backlog clears, and the success is STAMPED.
 *
 * `nowMs` is a parameter rather than a `Date.now()` call because this module is
 * pure — that is what lets both backlog caps be tested at their boundaries
 * without waiting a day, and the same property now covers the `last sent` row.
 */
export function markDelivered(state, to, nowMs) {
    // A78: only the ACKNOWLEDGED bytes leave the backlog. A prefix that was acked (a 413 split's first half, a chunk of a long span) must
    // not clear a held suffix, least of all a pinned one: trim each entry to what lies beyond `to` and keep its `at` and its pin.
    // M2 (rv-capstep): the age cap measures how long the server has been UNREACHABLE for a held span. A partial ack proves it is reachable now, so every surviving
    // NON-pinned entry's clock restarts at this success (a later failure then counts its 24 h from the NEXT failure, not from one that was long since answered).
    // A pinned entry (a legacy 403, never shed) keeps its `at` and its pin.
    const backlog = state.backlog
        .filter((e) => e.to > to)
        .map((e) => {
        const trimmed = e.from < to ? { ...e, from: to } : e;
        return trimmed.pinned === true ? trimmed : { ...trimmed, at: nowMs };
    });
    const { refused: _settled, ...rest } = state;
    return { ...rest, sentOffset: to, backlog, lastSentAt: nowMs };
}
/**
 * `never` — advance PAST the attempted span exactly once, stamping a gap.
 *
 * Exactly once is the point: the offset lands at `to`, so the next invocation
 * starts on the next, unrelated chunk. It neither loops on the poisoned bytes nor
 * swallows what comes after them.
 */
export function markSkipped(state, from, to) {
    const skipped = Math.max(0, to - from);
    return {
        // `lastSentAt` is carried, not cleared: skipping past bytes that could never
        // be delivered does not un-deliver what already was.
        lastSentAt: state.lastSentAt,
        sentOffset: to,
        backlog: [],
        gapBytes: state.gapBytes + skipped,
        gapCount: state.gapCount + (skipped > 0 ? 1 : 0),
        // `TODOS[182]`. Carried, never cleared here: `lean` is STICKY, and a `never`
        // disposition (including the "already lean, still 431" terminal case) says
        // nothing about whether the NEXT span on this file should go back to
        // building full headers.
        lean: state.lean,
        ...(state.resumeRetold === true ? { resumeRetold: true } : {}),
    };
}
/** What stays held once a refused RANGE is given up up to `to`: the bytes behind it, which nobody refused. A pinned hold among them stays pinned (A78). */
export function heldPast(state, to) {
    return state.backlog.filter((e) => e.to > to).map((e) => (e.from < to ? { ...e, from: to } : e));
}
/**
 * The file ends at `size`, short of bytes still owed (it was truncated or replaced): what lay past its end can never be sent. Counted as one gap and
 * dropped from the backlog, a pinned entry included (A78 keeps bytes for a later delivery, and these no longer exist).
 *
 * ⛔ `sentOffset` DOES NOT MOVE, which is why this is not `markSkipped`: an offset past the end of the file is what `nextSpan` reads as a replaced file,
 * and the whole session would be sent again from byte 0. `owedTo` is where the caller's claim ends; what was delivered before the file shrank is not counted.
 */
export function markUnreachable(state, owedTo, size) {
    const end = Math.max(owedTo, state.backlog.at(-1)?.to ?? 0);
    const lost = end - Math.max(size, state.sentOffset);
    if (lost <= 0)
        return state;
    const backlog = state.backlog.filter((e) => e.from < size).map((e) => (e.to > size ? { ...e, to: size } : e));
    return { ...state, backlog, gapBytes: state.gapBytes + lost, gapCount: state.gapCount + 1 };
}
/**
 * `later` — hold the offset and remember when this span first failed.
 *
 * The span is appended only when the file has actually grown past what is already
 * held. A hook that fires twice on an unchanged file retries the same span rather
 * than minting a second entry with a newer timestamp, which would keep resetting
 * the age cap and make it unreachable.
 */
export function markHeld(state, span, nowMs, caps, 
/** A78: the refusal was the legacy approval 403. Every held span is pinned: no cap sheds it. */
pinned = false) {
    const base = state.sentOffset === span.from
        ? state
        : // The offset moved under us (a resync). Start the backlog over from here.
            { ...state, sentOffset: span.from, backlog: [] };
    const last = base.backlog[base.backlog.length - 1];
    const heldTo = last?.to ?? base.sentOffset;
    const backlog = span.to > heldTo
        ? [...base.backlog, { from: heldTo, to: span.to, at: nowMs }]
        : base.backlog;
    // A78: a pinned hold is ONE entry (first held offset .. last held byte, the first failure's `at`), however many times the span grew:
    // the metadata stays bounded, nothing is shed, the offset is untouched.
    const marked = pinned && backlog.length > 0
        ? [{ from: backlog[0].from, to: backlog[backlog.length - 1].to, at: backlog[0].at, pinned: true }]
        : backlog;
    return enforceCaps({ ...base, backlog: marked }, nowMs, caps);
}
/**
 * Shed the oldest spans until every cap holds.
 *
 * Never blocks, never grows. Each shed span advances the offset past itself and
 * stamps a gap, so what the server sees is a discontinuity in `byteOffset` — an
 * honest hole — and not a silent renumbering.
 */
export function enforceCaps(state, nowMs, caps) {
    let sentOffset = state.sentOffset;
    let backlog = state.backlog;
    let gapBytes = state.gapBytes;
    let gapCount = state.gapCount;
    while (backlog.length > 0) {
        const oldest = backlog[0];
        if (oldest.pinned === true) {
            // A78: a legacy-403 hold is never shed, whatever the age or byte cap. Its METADATA is still bounded: over the entry cap the two
            // oldest entries merge (same bytes, same first offset, still pinned) instead of one being dropped.
            if (backlog.length > caps.entries && backlog.length > 1) {
                backlog = [{ from: oldest.from, to: backlog[1].to, at: oldest.at, pinned: true }, ...backlog.slice(2)];
                continue;
            }
            break;
        }
        const overBytes = backlog[backlog.length - 1].to - backlog[0].from > caps.bytes;
        const overAge = nowMs - oldest.at > caps.ageMs;
        const overEntries = backlog.length > caps.entries;
        if (!overBytes && !overAge && !overEntries)
            break;
        sentOffset = oldest.to;
        gapBytes += oldest.to - oldest.from;
        gapCount += 1;
        backlog = backlog.slice(1);
    }
    return {
        sentOffset,
        backlog,
        gapBytes,
        gapCount,
        lastSentAt: state.lastSentAt,
        lean: state.lean,
        ...(state.resumeRetold === true ? { resumeRetold: true } : {}),
        // A hold for another reason (a 503, a 431) keeps the count of an earlier 400; a span shed here takes its count with it.
        ...(state.refused !== undefined && state.refused.from === sentOffset ? { refused: state.refused } : {}),
    };
}
/**
 * A session with no firing of its own for this long is IDLE: another session's firing may finish its owed bytes (R19 · D22), the drain may seal an ended one
 * (R8), and `status` does not raise an alarm about a session that ended more recently than this (C2). It lives here, a leaf, because `state.ts` reads it too.
 */
export const DRAIN_IDLE_MS = 10 * 60_000;
//# sourceMappingURL=policy.js.map