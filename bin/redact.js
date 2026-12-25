/**
 * What a copy of a session holds, decided record by record before anything leaves this machine.
 *
 * A session goes whole to every repository it worked in. Nothing in it is hidden but secrets (`secrets/overwrite.ts`, the step after this one) and two
 * kinds of text (Alexander, 2026-12-24):
 *
 *   A. A CONVERSATION VIBECOMMIT ALREADY RECORDED, which an agent loaded (`vibecommit resume`) or opened (`vibecommit read`). It is stored where it
 *      happened, and a second copy could put one team's conversation in another team's repository.
 *   B. INTERNAL RECORDS NOBODY CAN SEE: an agent's copies of its own requests, summaries, file history and instructions.
 *
 * Both run on EVERY record, whatever the judgement below says of it.
 *
 * THE JUDGEMENT: was this record's work done ELSEWHERE, in another repository, in a file outside this one, in a folder nobody can name? Such a record is
 * sent like any other and LABELLED (`elsewhere_line.ts`). The server shows it and credits nothing from it. Without the label another repository's commits
 * would be saved under this one for good, and only this machine can tell: the server never learns which folder is which repository. Until 2026-12-24 these
 * records were blanked instead, which kept the credit right and hid the text.
 *
 * WHEN THE REASON ISN'T KNOWN (a call the log no longer holds, a path that can't be resolved) THE RECORD IS SHOWN AND LABELLED. Blanking it would hide
 * ordinary output, and crediting it could be wrong.
 *
 * ## LENGTH PRESERVATION IS LOAD-BEARING
 *
 * The client sends a byte span with `X-Byte-Offset`, and the server moves its watermark by the length of the delta it receives. A blank shorter or longer
 * than the text would mark the stream as having a gap or an overlap from then on. So every blank is padded to the exact JSON-encoded length of what it
 * replaces, and a line that can't be blanked string by string (it isn't written as `JSON.stringify` writes it, or the lengths come out wrong) is blanked whole.
 *
 * D60 §D6 lets the client render and not analyse. This module parses a line, compares paths, and replaces strings. It imports nothing from
 * `vibecommit-mcp` (a licensing rule, D64).
 *
 * @provenance vibecommit-mcp src/conversation/ingest_session.ts — offset accounting, read
 */
import { Buffer } from "node:buffer";
import { NO_PI_FILE, piCalls, piMessage } from "./agents/pi_calls.js";
import { DIALECTS } from "./agents/registry.js";
import { REDACTION } from "./copy/index.js";
import { isInside, isInsideAny, isPlanFile, piSessionOf } from "./paths.js";
import { codexCallNamesConversationFolder, codexCallReadsConversation, codexEventNamesConversationFolder, codexPollsOf, codexStartedBy, CONVERSATION_FILE, folderFromValue, outputIdOf } from "./codex_folders.js";
import { backgroundRefs, callReachesConversationFolder, callSkipKeys, inputNamesConversationFolder, isToolNamed, namesConversationFolder, startedBackgroundTask } from "./conversation_files.js";
import { nearestExistingPhysical, physicalPath } from "./physical_path.js";
/**
 * Keys whose STRING value is a filesystem path naming the record's subject.
 *
 * `notebook_path` is here because `NotebookEdit` names its file that way and
 * carries the cell source alongside — a shape that does NOT appear in the
 * 59,464-line corpus this module was measured against, and was therefore found
 * by attacking the rule rather than by observing traffic. Absence from a corpus
 * is not absence from the product.
 */
const PATH_KEYS = new Set(["file_path", "filePath", "notebook_path", "notebookPath"]);
/**
 * Keys whose value is file CONTENT, redacted when a sibling path is out of tree.
 *
 * Measured against 59,464 real transcript lines rather than assumed, and the
 * measurement is why this list is longer than "the file's content":
 *
 *   content       Read results (`toolUseResult.file.content`), Write inputs
 *   originalFile  the WHOLE pre-edit file, on every Edit result — 2,017 of them
 *                 in the sample, the largest single carrier by volume
 *   oldString/newString, old_string/new_string
 *                 Edit inputs and results, both sides of the change
 *
 * `structuredPatch` is handled separately below: it is an array of hunks whose
 * `lines` are file content too.
 */
const CONTENT_KEYS = new Set([
    "content",
    "originalFile",
    "oldString",
    "newString",
    "old_string",
    "new_string",
    // NotebookEdit's cell bodies. Same provenance as `notebook_path` above.
    "new_source",
    "old_source",
    "newSource",
    "oldSource",
    // C39 addendum: an `ExitPlanMode` result is `{plan, isAgent, filePath}`: the plan file's own text beside its out-of-tree path (3 records in the
    // C39 re-measure carried it through, the only same-record sibling that remained).
    "plan",
]);
/** Hunk arrays whose `lines` carry file content. */
const PATCH_KEY = "structuredPatch";
/** C39 (ii): Claude's record-level second copy of every tool input, keyed by tool_use id. */
const WIRE_KEY = "wireToolInputs";
/**
 * C38: record types whose content duplicates the conversation records and is withheld in EVERY copy, always, with no flag (P1, 2026-11-01).
 * `last-prompt`, `queue-operation` and `api-request-blob` repeated an out-of-tree file's text in 870 of 907 in-repo files in the first measurement;
 * the extension adds the three other request/snapshot types. None is read by the server (its reader skips them by type or never names them).
 * Their path-shaped KEYS stay (`trackedFileBackups`' paths): only string values are withheld, and the README says so.
 */
const ALWAYS_WITHHELD_TYPES = new Set([
    "last-prompt",
    "queue-operation",
    "api-request-blob",
    "api-request",
    "api-request-shape",
    "file-history-snapshot",
    "file-history-delta",
]);
function claudeAlwaysWithheld(record) {
    // C39 (iv): a model-written digest of the whole conversation, file text included. Strict: a data-shaped key makes the whole line go.
    if (record.isCompactSummary === true)
        return "strict";
    return typeof record.type === "string" && ALWAYS_WITHHELD_TYPES.has(record.type) ? "values" : null;
}
/**
 * C27: the cwd-less record types that carry NO conversation content, each bound to the key paths measured on a corpus of 346,120 cwd-less records.
 * A string under a key a KEEP type does not have today is withheld in a multi-repo copy; every other cwd-less type (and any type Claude Code adds
 * later) is AGGREGATE: default deny. `modelUsage`'s keys are model ids, normalised to `<datakey>`.
 */
const KEEP_KEYS = {
    mode: new Set(["type", "mode", "sessionId"]),
    "permission-mode": new Set(["type", "permissionMode", "sessionId"]),
    "atis-latch": new Set(["type", "atis", "sessionId"]),
    "bridge-session": new Set(["type", "bridgeSessionId", "lastSequenceNum", "ownerAccountUuid", "ownerOrganizationUuid", "sessionId"]),
    launched: new Set(["type"]),
    "tools-used": new Set(["type", "tools", "sessionId"]),
    "fork-context-ref": new Set(["type", "agentId", "contextLength", "parentLastUuid", "parentSessionId"]),
    "cost-state": new Set([
        "type",
        "sessionId",
        "startTime",
        "hasUnknownModelCost",
        "totalCostUSD",
        "totalAPIDuration",
        "totalAPIDurationWithoutRetries",
        "totalToolDuration",
        "totalDuration",
        "totalLinesAdded",
        "totalLinesRemoved",
        "modelUsage",
        "modelUsage.<datakey>",
        "modelUsage.<datakey>.inputTokens",
        "modelUsage.<datakey>.outputTokens",
        "modelUsage.<datakey>.cacheReadInputTokens",
        "modelUsage.<datakey>.cacheCreationInputTokens",
        "modelUsage.<datakey>.cacheCreationEphemeral5mInputTokens",
        "modelUsage.<datakey>.cacheCreationEphemeral1hInputTokens",
        "modelUsage.<datakey>.webSearchRequests",
        "modelUsage.<datakey>.costUSD",
        "modelUsage.<datakey>.thinkingTokens",
    ]),
};
/** The `attachment` and `system` subtypes measured on the corpus (cwd-bearing). One not listed is a FUTURE subtype: withheld in a multi-repo copy. */
const KNOWN_ATTACHMENT_TYPES = new Set(("hook_success total_tokens_reminder deferred_tools_record environment queued_command prompt_snapshot silent_turn_reminder date remote_session_change " +
    "model session_context credential_org deferred_tools_delta mcp_instructions_delta instructions skill_listing auto_mode nested_memory edited_text_file " +
    "structured_output agent_listing_delta file hook_additional_context compact_file_reference command_permissions read_truncation_notice " +
    "hook_non_blocking_error plan_mode plan_mode_exit peer_mention thinking_drop task_status invoked_skills hook_system_message plan_file_reference " +
    "hook_cancelled batching_reminder_sent auto_mode_exit task_reminder bash_output_audience_note ultra_effort_enter plan_mode_reentry skill_mention " +
    "workflow_keyword_request ultra_effort_exit already_read_file dynamic_skill").split(" "));
const KNOWN_SYSTEM_SUBTYPES = new Set("stop_hook_summary turn_duration away_summary informational local_command compact_boundary bridge_status scheduled_task_fire agents_killed".split(" "));
/** Subtypes whose text digests other turns (P1 C38 (b)): withheld in a multi-repo copy even though they carry a cwd. */
const AGGREGATE_ATTACHMENT_TYPES = new Set(["prompt_snapshot"]);
const AGGREGATE_SYSTEM_SUBTYPES = new Set(["away_summary"]);
function claudeAggregate(record) {
    const type = typeof record.type === "string" ? record.type : "";
    const hasCwd = typeof record.cwd === "string" && record.cwd !== "";
    if (!hasCwd) {
        // No folder of its own: nothing says whose it is. A KEEP type keeps only its measured keys; every other type is withheld.
        const keep = Object.hasOwn(KEEP_KEYS, type) ? KEEP_KEYS[type] : undefined; // not what every object has, such as `constructor`
        return keep === undefined ? { kind: "withhold" } : { kind: "keepKeys", paths: keep };
    }
    if (type === "attachment") {
        const attachment = record.attachment;
        const subtype = attachment !== null && typeof attachment === "object" ? attachment.type : undefined;
        if (typeof subtype !== "string" || !KNOWN_ATTACHMENT_TYPES.has(subtype) || AGGREGATE_ATTACHMENT_TYPES.has(subtype))
            return { kind: "withhold" };
    }
    else if (type === "system") {
        const subtype = record.subtype;
        if (typeof subtype !== "string" || !KNOWN_SYSTEM_SUBTYPES.has(subtype) || AGGREGATE_SYSTEM_SUBTYPES.has(subtype))
            return { kind: "withhold" };
    }
    return null;
}
/**
 * `claude-code` — the rules this module shipped with, unchanged.
 *
 * ⛔ **Byte-for-byte the pre-`CR-185` behaviour.** Nothing about the Claude path
 * moves in this task; the sets are the same three constants above, named.
 */
const CLAUDE_CODE_RULES = {
    pathKeys: PATH_KEYS,
    contentKeys: CONTENT_KEYS,
    nestedJsonKeys: new Set(),
    patchKeys: new Set([PATCH_KEY]),
    // C37 (a HIGH that shipped in 0.8.0): the path rule never fired on these attachment shapes, so a global ~/.claude/CLAUDE.md, a memory
    // file or an edited file outside the repository went out unredacted in EVERY copy, single-repo sessions included.
    attachment: {
        // `planFilePath` and `data.targetFile`/`data.path` (a plan file, a structured output about a file) name their subject the same way.
        pathKeys: new Set(["path", "filename", "planFilePath", "targetFile"]),
        // `planContent` is a plan file's text. `reason`, `summary`, `notes` and `gaps` are a structured output's prose ABOUT its `path`
        // (measured: attachment.structured_output.data). Each is withheld only when the path beside it is out of tree.
        contentKeys: new Set(["content", "rawContent", "snippet", "planContent", "reason", "summary", "notes", "gaps"]),
    },
    // C39 (iv): after a compaction Claude writes a `user` record flagged `isCompactSummary` whose text digests the conversation so far, including
    // what it read from files outside the repository. Nothing in it names a file, so the path rule cannot judge it.
    alwaysWithheld: claudeAlwaysWithheld,
    aggregate: claudeAggregate,
};
/**
 * `codex-cli` — ⛔ **the key set is D164 §8's MEASUREMENT, not a guess.**
 *
 * Measured over the 202-file / 14,109-line rollout corpus (M0.5). Two facts
 * shape every entry here, and both are ABSENCES:
 *
 *   - **`apply_patch` never appears.** The only `function_call` names are
 *     `exec_command` (436) and `write_stdin` (76). ⛔ **Codex writes files
 *     THROUGH THE SHELL**, so there is no Codex analogue of `PATH_KEYS` at the
 *     top level at all — the carrier is `cmd`, inside a JSON string, inside
 *     `arguments`.
 *   - **`cmd` is a `str` in 436/436, never an array** in that corpus. Nothing
 *     here depends on the array form, so no unexercised normaliser ships: a
 *     non-string `cmd` is simply not a content match and is left alone.
 *
 * ## Why `workdir` is the selector and `cmd` is the content
 *
 * `{workdir, cmd}` is the Codex shape of `{file_path, content}`. `workdir`
 * names where the command ran (436/436, always a path); `cmd` is what carries a
 * third party's bytes, because a shell write is a heredoc and the file's
 * content is inside the command string. So the existing rule applies unchanged:
 * an out-of-tree `workdir` makes its sibling `cmd` third-party content.
 *
 * ⚠ **`cwd` and `absolute_file_path` are selectors that fire nothing TODAY**,
 * and that is stated rather than disguised. `cwd` appears on `session_meta` and
 * `turn_context`, and `…review_output.findings[].code_location
 * .absolute_file_path` on `exited_review_mode` — none of those records carries a
 * content key or a nested document anywhere in its subtree, so each marks a
 * verdict that reaches nothing. They are here because they are literal,
 * measured path keys and absence from a corpus is not absence from the product
 * — the same reason `notebook_path` is in `PATH_KEYS`.
 *
 * ⛔ **`output` and `chars` are NOT content keys, deliberately.** They are the
 * shell's stdout and stdin — the Codex spelling of a Claude `tool_result`, which
 * this module does not redact either (a `tool_result` has no `PATH_KEYS`
 * sibling, so `inherited` stays false). ⚠ **That is a live hole on CLAUDE,
 * today, symmetric across agents.** Widening the control is a separate decision
 * about the control; reaching parity with it is this task. See the report.
 */
/** The Codex records that are injected instructions, never the user's or the agent's own words (C40 (2), P1 ruling 2026-11-01). */
function isCodexInstructionRecord(record) {
    if (record.type === "world_state")
        return true;
    const payload = record.payload;
    if (payload === null || typeof payload !== "object")
        return false;
    const p = payload;
    if (record.type === "response_item") {
        // The WHOLE role:user and role:developer streams, not a prefix match: it is the injected superset (`# AGENTS.md instructions for ...`,
        // `<user_action>` synthetics), and a prefix breaks when the wording changes. The human prompt is NOT here: it is `event_msg/user_message` on a legacy
        // thread and `event_msg/item_completed` with `item.type` `UserMessage` on a paginated one (Codex 0.144 and later); this function never matches either.
        if (p.type === "message")
            return p.role === "user" || p.role === "developer";
        return p.type === "additional_tools";
    }
    return record.type === "event_msg" && p.type === "entered_review_mode";
}
const CODEX_CLI_RULES = {
    pathKeys: new Set(["workdir", "cwd", "absolute_file_path"]),
    addresses: true,
    contentKeys: new Set(["cmd"]),
    nestedJsonKeys: new Set(["arguments"]),
    patchKeys: new Set(),
    // Rule B: Codex injects the user's instruction files and its own prompts into the record stream, and none of those records names a path
    // for the path rule to judge. Measured on one machine (367 rollouts): the GLOBAL ~/.codex/AGENTS.md text is in all 161 `world_state`
    // records (`state.agents_md.text`) and in the `response_item/message` role:user injections. Nothing reads them: the human prompt comes
    // from `event_msg/user_message` (legacy threads) or `event_msg/item_completed` `UserMessage` (paginated ones), and the server's reader skips the
    // model-input mirror. So they are withheld in EVERY copy, by TYPE, and
    // the next instruction field Codex adds is not a leak. Assistant prose (`event_msg/agent_message`, role:assistant) is NOT here.
    alwaysWithheld: (record) => (isCodexInstructionRecord(record) ? "strict" : null),
    withheldKeys: (key) => key === "base_instructions" || key.endsWith("developer_instructions"),
};
/**
 * ⛔ **Every profile, keyed by its label — and the `Record` is the lock.**
 *
 * `RedactionProfile` is a closed union (`agents/types.ts`), so a dialect that
 * declares a profile with no rules here is a COMPILE ERROR in a diff a human
 * reads, which is the same device `transport: "ndjson"` uses to lock the lane.
 */
/**
 * `cursor` — ⛔ **the key sets are `D177 §10`'s MEASUREMENT, re-measured here.**
 *
 * `CR-194`. Measured over **all 18 `tool_use` calls** of the live corpus, and
 * the counts below were re-derived from those bytes by this task rather than
 * copied from the decision — they reproduce it exactly:
 *
 * ```
 * Shell        5   {command, description} ×4 · {command, description, working_directory} ×1
 * Read         4   {limit, path} ×3 · {path} ×1
 * Glob         4   {glob_pattern, target_directory} ×4
 * Write        1   {contents, path}
 * Grep         1   {glob, path, pattern}
 * WebSearch    1   {explanation, search_term}
 * GetMcpTools  1   {pattern}
 * ConnectScm   1   {github_repo}
 * ```
 *
 * ## ⛔ THREE SPELLINGS OF "PATH", NOT ONE
 *
 * `path`, `target_directory` and `working_directory` are three different tools'
 * names for the same role, and a rule set carrying only `path` would leave
 * `Glob` and the one `Shell` call that declares its directory unselected.
 * `{path, contents}` is the Cursor shape of `{file_path, content}`, so the
 * module's existing rule applies unchanged: an out-of-tree path key makes its
 * content-bearing siblings third-party content.
 *
 * ## ⛔ `nestedJsonKeys` IS EMPTY, AND FOR THE OPPOSITE REASON TO CLAUDE'S
 *
 * Claude's is empty because its tool input is already a real object. Cursor's is
 * empty for the *same* structural reason — `input` is a real object in **18/18**
 * — which is what makes Cursor unlike Codex, whose whole argument list arrives
 * as one escaped string in `arguments`. `walk` reaches it already.
 *
 * ## ⚠ `patchKeys` IS EMPTY BECAUSE THERE IS NO PATCH CARRIER
 *
 * No `structuredPatch` analogue appears anywhere in the 18 calls. ⛔ Not a
 * decision to skip one — an absence, and if Cursor grows an edit tool with hunk
 * arrays this is the line that will need re-measuring.
 *
 * ## ⛔ `description` AND `explanation` ARE NOT CONTENT KEYS
 *
 * Both are the model's own prose about what it is doing, not a third party's
 * bytes. Redacting them would withhold the record's most readable half for no
 * confidentiality gain, and `markerFor` would spend the span's budget on it.
 *
 * ## ⚠ `TODOS[123]` — THE HOLE THIS SHIPS WITH, MEASURED AND PINNED
 *
 * **4 of the 5 `Shell` calls carry no path key at all**, so their `command` has
 * no sibling to condemn it and ships whatever it holds. Precisely, in the
 * corpus: **2** begin `cd <abs> && …`, **1** embeds absolute paths inline
 * (`for d in … ; git -C "$d" …`), and **1** names no path at all. ⛔ **The fix
 * is NOT to treat `command` as a path key** — that hands a whole shell
 * transcript to `realpath`, which is the mistake `D172 §2` already caught once
 * (`payload.output` averaged 10 213 characters there). A `cd` inside a command
 * string is a fact about the shell, not a key this module can read. Pinned by a
 * PASSING cell in `test/redact-profiles.test.ts` so the hole is a recorded fact
 * rather than something a reader might believe was closed here.
 *
 * ⚠ And Cursor is clean on `TODOS[117]` (unredacted shell OUTPUT) for a reason
 * that is a **completeness loss, not a redaction win**: `tool_result` appears
 * **0** times in the corpus, so there is nothing to leak because there is
 * nothing captured (`D177 §5`).
 */
const CURSOR_RULES = {
    pathKeys: new Set(["path", "target_directory", "working_directory"]),
    contentKeys: new Set(["contents", "command"]),
    nestedJsonKeys: new Set(),
    patchKeys: new Set(),
};
/**
 * `antigravity`: measured with `agy` 1.6.3 (2026-12-23), 17 calls. `read_file`, `write_file` and `edit_file` each name their file in `Path`, absolute every
 * time; `Edits` is a list of `{Target, Replacement}`, reached by the verdict its parent hands down. `args` is a real object, so nothing is nested.
 * ⚠ `run_command` names no folder, so its `CommandLine` and its output are sent as they are, as Cursor's are.
 */
const ANTIGRAVITY_RULES = {
    pathKeys: new Set(["Path"]),
    contentKeys: new Set(["Content", "Target", "Replacement"]),
    nestedJsonKeys: new Set(),
    patchKeys: new Set(),
    callsByPosition: true,
};
const PI_RULES = { pathKeys: new Set(), contentKeys: new Set(), nestedJsonKeys: new Set(), patchKeys: new Set(), pi: NO_PI_FILE };
const RULES = {
    "claude-code": CLAUDE_CODE_RULES,
    "codex-cli": CODEX_CLI_RULES,
    cursor: CURSOR_RULES,
    antigravity: ANTIGRAVITY_RULES,
    pi: PI_RULES,
};
/**
 * The rules a profile LABEL names.
 *
 * For a caller that already knows the dialect — `test/` does, and nothing in
 * `src/` should, because ⛔ **the profile is selected by the containing root and
 * not by anything the caller believes about the agent** (see
 * `rulesForTranscript`).
 */
export function rulesFor(profile) {
    return RULES[profile];
}
/**
 * ⛔ **THE FAIL-CLOSED PROFILE — the union of every rule any profile has.**
 *
 * Not a hand-written third profile: DERIVED, so a dialect added later
 * strengthens this automatically instead of quietly leaving a gap. A path
 * inside no known root gets every selector and every content key at once, which
 * over-redacts rather than under-redacts.
 *
 * ⚠ **Over-redaction is the cost, and it is real.** A Claude record's
 * top-level `cwd` becomes a selector here, so a line whose session `cwd` sits
 * outside the consented repo has its content withheld wholesale. That is the
 * right direction for a transcript we cannot attribute, and the wrong direction
 * for one we can — which is why it is the FALLBACK and not the default.
 */
const STRICTEST_RULES = {
    pathKeys: unionOf((rules) => rules.pathKeys),
    contentKeys: unionOf((rules) => rules.contentKeys),
    nestedJsonKeys: unionOf((rules) => rules.nestedJsonKeys),
    patchKeys: unionOf((rules) => rules.patchKeys),
    attachment: {
        pathKeys: unionOf((rules) => rules.attachment?.pathKeys ?? new Set()),
        contentKeys: unionOf((rules) => rules.attachment?.contentKeys ?? new Set()),
    },
    alwaysWithheld: (record) => {
        for (const rules of Object.values(RULES)) {
            const verdict = rules.alwaysWithheld?.(record) ?? null;
            if (verdict !== null)
                return verdict;
        }
        return null;
    },
    aggregate: (record) => {
        for (const rules of Object.values(RULES)) {
            const verdict = rules.aggregate?.(record) ?? null;
            if (verdict !== null)
                return verdict;
        }
        return null;
    },
    withheldKeys: (key) => Object.values(RULES).some((rules) => rules.withheldKeys?.(key) === true),
    callsByPosition: true,
};
function unionOf(pick) {
    return new Set(Object.values(RULES).flatMap((rules) => [...pick(rules)]));
}
/**
 * ⛔ **THE PROFILE IS SELECTED BY WHICH REGISTRY ROOT CONTAINS THE RESOLVED
 * TRANSCRIPT PATH — NEVER BY THE `--agent=` FLAG (D164 §5).**
 *
 * The flag stays the BEHAVIOUR selector (roots to search, events, budgets,
 * delegated discovery). The scrubber stops depending on anyone remembering to
 * set it — which is the whole defect: both no-flag install paths (the
 * `.claude-plugin` bundle whose command carries no `--agent=`, and a
 * hand-written `.codex/` config) resolved to `claude-code`, and a Codex record
 * went through Claude's key set and was redacted NOT AT ALL.
 *
 * ## ⛔ This does NOT reopen `CR-183`'s `transcript_path`-as-selector rejection
 *
 * That rejection is about the **confinement boundary**, which is computed from
 * the registry and is never derived from input — and it still is. The
 * difference is the direction of the failure:
 *
 *   - choosing a **stricter scrubber** because a path sits outside every known
 *     root is **fail-closed**;
 *   - choosing a **wider root** because a path *claims* to be there is not.
 *
 * A wrong answer here costs a suboptimal profile and can never make a file
 * readable that was not readable before. `isInside` resolves both sides with
 * `realpathSync`, so a symlink cannot claim a root it is not under.
 *
 * ⛔ **AMBIGUITY FAILS CLOSED TOO.** Two dialects can be pointed at one
 * directory by environment (`CLAUDE_CONFIG_DIR` and `CODEX_HOME` are both
 * operator-set, and both sides resolve through `realpath`), and a path inside
 * two roots is a path whose producer is not known. Exactly one match selects a
 * profile; zero or two select the strictest. ⛔ A file with the name only Pi gives is
 * read as Pi's in both cases: no key list, the strictest included, can place its results.
 *
 * ⚠ **Today no path reaching this function is unattributed**, because
 * `isInsideAny(transcriptRoots(...))` refuses everything outside the union
 * BEFORE `readSpan` opens it. So the fallback is a second, independent line
 * rather than a live branch — stated plainly rather than left for a reader to
 * assume it has a caller (`feedback_unexercisable_branch_not_verified`).
 */
export function rulesForTranscript(home, env, transcriptPath) {
    const matches = DIALECTS.filter((dialect) => isInside(dialect.transcriptRoot(home, env), transcriptPath));
    if (matches.length === 1 ? matches[0].redaction === "pi" : piSessionOf(transcriptPath) !== null)
        return { ...PI_RULES, pi: piCalls(home, env, transcriptPath) };
    return matches.length === 1 ? RULES[matches[0].redaction] : STRICTEST_RULES;
}
/**
 * Keys that stay readable in a record that is blanked. Everything else that is a string is content. The list is of STRUCTURE (what a
 * record is, who spoke, when, which tool by NAME) and not of anything a person typed or a tool printed; an unknown key is
 * withheld, so the failure direction is a thinner record and never a leak. `cwd` stays: it is how the record's origin is told
 * apart from the launch folder's, and it is a path, not a conversation (its residual is documented).
 */
const STRUCTURAL_KEYS = new Set([
    "type",
    "subtype",
    "role",
    "uuid",
    "parentUuid",
    "logicalParentUuid",
    "sessionId",
    "session_id",
    "timestamp",
    "version",
    "userType",
    "entrypoint",
    "requestId",
    "id",
    "call_id",
    "tool_use_id",
    "toolUseID",
    "name",
    "model",
    "status",
    "stop_reason",
    "stop_sequence",
    "level",
    "originator",
    "media_type",
    "cwd",
]);
/** One line of a transcript: judged, then blanked where rule A or B says so. The same number of bytes, always. */
export function redactLine(line, projectRoots, rules, resolver = containment(), scope, 
/** RU2: the span's conversation calls (`redactSpan` passes one per span). */
span) {
    const asWritten = { line, redacted: 0, elsewhere: false };
    if (line === "")
        return asWritten;
    let parsed;
    try {
        parsed = JSON.parse(line);
    }
    catch {
        // A piece of a record: the server drops it, and the step after this one overwrites it.
        if (span !== undefined)
            span.waiting = null;
        return asWritten;
    }
    const record = isPlainObject(parsed) ? parsed : null;
    const outside = (named) => {
        const file = rules.addresses === true && named.startsWith("file://") ? (folderFromValue(named) ?? named) : named;
        return !resolver(projectRoots, file) || scope?.hole?.(file) === true;
    };
    if (record !== null) {
        scope?.observe?.(record);
        if (rules.pi !== undefined)
            return piLine(line, record, rules.pi, { rules, scope, span, outside });
        if (span !== undefined) {
            noteConversationCalls(record, rules, span);
            noteStep(record, rules, span, outside, scope?.commitElsewhere);
        }
    }
    const files = record === null ? [] : (scope?.namedFiles?.(record) ?? []);
    // A record that can't be judged is sent and labelled, as every record whose place isn't known. ⛔ Only the judgement: a failure of what stays out holds the span.
    let elsewhere = true;
    let placed = {};
    try {
        elsewhere = ranElsewhere(parsed, files, { rules, scope, span, outside });
        if (record !== null && scope?.placed?.(record) === true)
            placed = { placed: true };
    }
    catch {
        // labelled
    }
    const ctx = {
        rules,
        span,
        judging: false,
        outside: conversationFile,
        resultOutside: (id) => {
            const verdict = scope?.calls?.(id);
            return span?.ids.has(id) === true || verdict === "conversation" || (Array.isArray(verdict) && verdict.some(conversationFile));
        },
        redacted: 0,
        slots: null,
    };
    const whole = blank(parsed, files, ctx);
    if (ctx.redacted === 0 && !whole)
        return { line, redacted: 0, elsewhere, ...placed };
    // Padding is exact only when the rest of the line re-serialises to its own bytes; otherwise the line goes whole.
    const out = whole || JSON.stringify(JSON.parse(line)) !== line ? null : JSON.stringify(parsed);
    if (out === null || Buffer.byteLength(out) !== Buffer.byteLength(line))
        return { line: withheldLine(line), redacted: 1, elsewhere };
    return { line: out, redacted: ctx.redacted, elsewhere, ...placed };
}
/** RULES A AND B on one record, whatever the judgement said. True: the line has to be blanked whole (a KEY in it is data). */
function blank(parsed, files, ctx) {
    if (isPlainObject(parsed)) {
        const byKind = ctx.rules.alwaysWithheld?.(parsed) ?? null;
        if (byKind !== null || files.some((file) => file === CONVERSATION_FILE || conversationFile(file)) || codexConversationRecord(parsed, ctx.span)) {
            // ⛔ C26: a KEY inside a tool subtree can itself be content (a result keyed by file name), and `isolate` blanks string VALUES, never keys.
            if (byKind !== "values" && hasDataKeyInToolSubtree(parsed, byKind === "strict"))
                return true;
            isolate(parsed, ctx, false);
            return false;
        }
    }
    scrubRecord(parsed, ctx);
    return false;
}
/** THE JUDGEMENT on one record. It changes nothing. */
function ranElsewhere(parsed, files, { rules, scope, span, outside }) {
    if (isPlainObject(parsed)) {
        if (scope?.ownEdit?.(parsed) === true)
            return false;
        // R17: it ran in another work tree. C48 (11): its call names a file outside this one.
        if (scope?.foreignRecord?.(parsed) === true || files.some(outside))
            return true;
        // A patch's event whose files are all here ran here, whatever else is known of the session.
        if (scope?.placed?.(parsed) === true)
            return false;
        // C27: it doesn't say where it ran, in a session that worked in several repositories.
        const unplaced = scope?.multi === true ? (rules.aggregate?.(parsed) ?? null) : null;
        if (unplaced !== null)
            return unplaced.kind === "withhold" || holdsOtherStrings(parsed, unplaced.paths);
        if (codexConversationRecord(parsed, span))
            return true;
        // ⛔ Several calls in one line (Antigravity): the line stays this repository's, and the RESULT line of each outside call is labelled. The server waits for a
        // result before it credits such a call. Every other agent's call it credits by the call alone, so there a line with one outside call is labelled whole.
        if (rules.callsByPosition === true && Array.isArray(parsed.tool_calls))
            return false;
        // L1: what the call says holds for its result, also for an empty one. A result whose call isn't found is from nobody knows where.
        if (rules.callsByPosition === true && isStepResult(parsed))
            return answered(parsed, span)?.elsewhere ?? true;
        if (blocksOf(parsed).some((block) => block.type === "tool_use" && typeof block.name === "string" && WRITES.has(block.name) && namesOutside(block.input, { rules, outside })))
            return true;
    }
    const ctx = {
        rules,
        span,
        judging: true,
        outside,
        resultOutside: (id) => {
            if (span?.ids.has(id) === true)
                return true;
            const verdict = scope?.calls?.(id) ?? "none";
            return typeof verdict === "string" ? verdict !== "none" : verdict.some(outside);
        },
        redacted: 0,
        slots: null,
    };
    scrubRecord(parsed, ctx);
    return ctx.redacted > 0;
}
/** The calls the server credits by their path alone (`EDIT_TOOLS` in its `file_attribution.ts`): one outside counts from elsewhere also when it writes nothing. An outside read has no credit to lose. */
export const WRITES = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
/** Rule B in a Pi file: the lines nobody is shown. Pi's own prompt is a `message` line like the person's, and a compaction holds a second copy of it. */
const PI_EMPTIED = new Set(["compaction", "branch_summary", "custom", "context_edit"]);
/** What stays of them, for the server to keep the session's lines in order. */
const PI_LINE_KEYS = ["type", "id", "parentId", "timestamp"];
/** What stays of a result, and of a typed command, that is rule A's. ⛔ Everything else goes, whole: Pi keeps a long output in `details` a second time. */
const PI_RESULT_KEYS = new Set(["role", "toolCallId", "toolName", "isError", "durationMs", "timestamp"]);
const PI_TYPED_KEYS = new Set(["role", "command", "exitCode", "cancelled", "truncated", "excludeFromContext", "timestamp"]);
/**
 * One line of a Pi file. Only a result and a typed command can be from elsewhere, never the message that makes the calls: one message can edit a file here and
 * commit in another repository, and each result has its own line.
 */
function piLine(line, record, pi, { rules, scope, span, outside }) {
    const call = pi.answered(record, span?.at ?? 0);
    // a command nobody can read counts where it began, unless the session worked in several repositories
    const untold = call !== null && (call.unknown === true || (call.unread === true && scope?.multi === true));
    const elsewhere = call !== null && (untold || call.conversation === true || call.places.some((place) => outsidePi(place, scope, outside)));
    const whole = piWhole(line, record, call);
    if (whole !== null)
        return { line: whole, redacted: 1, elsewhere };
    const ctx = { rules, span, judging: false, outside: conversationFile, resultOutside: () => false, redacted: 0, slots: null };
    withholdHandedOver(record, ctx);
    withholdAttached(record, pi, ctx);
    if (ctx.redacted === 0)
        return { line, redacted: 0, elsewhere };
    const out = JSON.stringify(record);
    return { line: Buffer.byteLength(out) === Buffer.byteLength(line) ? out : withheldLine(line), redacted: ctx.redacted, elsewhere };
}
/** Is this place outside this copy's repository? A file that isn't there is judged by the nearest folder that is, and one that can't be resolved is outside. */
function outsidePi(place, scope, outside) {
    const real = nearestExistingPhysical(place);
    // a repository inside this one is another: the scope knows it by the folder, which Pi's first line names
    return real === null || outside(real) || scope?.foreignRecord?.({ type: "session", cwd: real }) === true;
}
/** The line of a record that is blanked as a whole, or null: rule B's kinds, and the result of a call that is rule A's. As many bytes as before. */
function piWhole(line, record, call) {
    let blanked = null;
    const base = Object.fromEntries(PI_LINE_KEYS.flatMap((key) => (key in record ? [[key, record[key]]] : [])));
    if (PI_EMPTIED.has(record.type) || piMessage(record, "system") !== null)
        blanked = (text) => ({ ...base, _: text });
    else if (call?.conversation === true) {
        const typed = piMessage(record, "bashExecution");
        const keys = typed === null ? PI_RESULT_KEYS : PI_TYPED_KEYS;
        const kept = Object.fromEntries(Object.entries(record.message).filter(([key]) => keys.has(key)));
        blanked = (text) => ({ ...base, message: { ...kept, ...(typed === null ? { content: [{ type: "text", text }] } : { output: text }) } });
    }
    if (blanked === null)
        return null;
    const room = Buffer.byteLength(line) - Buffer.byteLength(JSON.stringify(blanked("")));
    const out = room < 0 ? null : JSON.stringify(blanked(withholdString("x".repeat(room)) ?? ""));
    return out !== null && Buffer.byteLength(out) === Buffer.byteLength(line) ? out : withheldLine(line);
}
const ATTACHED = /<file name="([^\x22\n]+)">/g;
const ATTACHED_END = "</file>";
/**
 * `pi @file` puts a whole file into the person's message. Where that file holds a recorded conversation it is blanked, up to the message's last closing tag:
 * the conversation can hold one too.
 */
function withholdAttached(record, pi, ctx) {
    const message = piMessage(record, "user");
    if (message === null)
        return;
    const cut = (text) => {
        const open = [...text.matchAll(ATTACHED)].find((match) => pi.isConversation(match[1]));
        if (open === undefined)
            return text;
        const from = open.index + open[0].length;
        const close = text.lastIndexOf(ATTACHED_END);
        const to = close < from ? text.length : close;
        ctx.redacted += 1;
        return `${text.slice(0, from)}${withholdString(text.slice(from, to)) ?? ""}${text.slice(to)}`;
    };
    if (typeof message.content === "string")
        message.content = cut(message.content);
    else if (Array.isArray(message.content))
        for (const block of message.content)
            if (isPlainObject(block) && typeof block.text === "string")
                block.text = cut(block.text);
}
/** The content blocks of a record's message. */
function blocksOf(record) {
    const content = isPlainObject(record.message) ? record.message.content : undefined;
    return Array.isArray(content) ? content.filter(isPlainObject) : [];
}
/**
 * A line the same BYTE length as `line` that withholds all of it and is still one valid JSON object: `{"_":"****"}` for 8+ bytes,
 * `{}` plus spaces below that (JSON allows trailing whitespace). Pure ASCII, so its length is exactly its character count.
 */
function withheldLine(line) {
    const length = Buffer.byteLength(line);
    if (length >= 8)
        return `{"_":"${"*".repeat(length - 8)}"}`;
    if (length >= 2)
        return `{}${" ".repeat(length - 2)}`;
    return "*".repeat(length);
}
/** Claude Code's automatic title, summary and recap, and Codex's compaction record, which repeats the messages before it. A title the person typed (`custom-title`) is not here. */
function retellsSession(record) {
    return record.type === "ai-title" || record.type === "summary" || record.type === "compacted" || (record.type === "system" && record.subtype === "away_summary");
}
/** The argument in which an agent hands its own transcript to `commit_conversation`. The transcript is this very session's, with whatever was loaded into it, and the server has it from the call itself. */
const TRANSCRIPT_KEY = "transcript_records";
/** Whether a call, in any agent's form, is one of `commit_conversation`: by its own name, or by the tool an agent's wrapper names. */
function savesConversation(call) {
    const inner = [call.input, call.args].filter(isPlainObject).flatMap((input) => [input.toolName, input.ToolName, input.tool_name]);
    return [call.name, call.tool, ...inner].some((name) => typeof name === "string" && isToolNamed(name, "commit_conversation"));
}
/** Codex: a record that holds such a call, or repeats one. It is withheld whole: a program is one text, and beside the call the record holds nothing else. */
function codexHandsOver(record) {
    const payload = isPlainObject(record.payload) ? record.payload : null;
    const item = isPlainObject(payload?.item) ? payload.item : null;
    return [payload, payload?.invocation, item, item?.invocation].some((call) => {
        if (!isPlainObject(call))
            return false;
        if (savesConversation(call))
            return JSON.stringify([call.input, call.arguments]).includes(TRANSCRIPT_KEY);
        return typeof call.input === "string" && call.input.includes("commit_conversation") && call.input.includes(TRANSCRIPT_KEY);
    });
}
/** Every other agent: the transcript is withheld from the call and from each copy of its arguments, and what stands beside it stays. */
function withholdHandedOver(record, ctx) {
    const blocks = isPlainObject(record.message) ? record.message.content : null;
    const saving = new Set();
    for (const call of [blocks, record.tool_calls].flatMap((list) => (Array.isArray(list) ? list : []))) {
        if (!isPlainObject(call) || !savesConversation(call))
            continue;
        saving.add(call.id);
        for (const key of ["input", "args", "arguments"])
            withholdTranscriptIn(call, key, ctx);
    }
    const wire = record[WIRE_KEY];
    // the second copy of a call's arguments. Of a call that isn't known to be one of these, the argument itself is withheld and no text that only has its name
    if (isPlainObject(wire))
        for (const [id, input] of Object.entries(wire))
            withholdTranscriptIn(wire, id, ctx, typeof input === "string" || saving.has(id) || savesConversation({ input }));
}
/** What `holder[key]` has of a transcript: the argument's value, whatever its shape and however deep; and with `texts` a string that has the argument inside, whole. */
function withholdTranscriptIn(holder, key, ctx, texts = true) {
    const value = holder[key];
    if (key === TRANSCRIPT_KEY || (texts && typeof value === "string" && value.includes(TRANSCRIPT_KEY))) {
        const size = Buffer.byteLength(JSON.stringify(value)) - 2;
        if (size < 1)
            return;
        holder[key] = withholdString("x".repeat(size));
        ctx.redacted += 1;
    }
    else if (value !== null && typeof value === "object")
        for (const inner of Object.keys(value))
            withholdTranscriptIn(value, inner, ctx, texts);
}
/**
 * Every line of a raw transcript span, judged and blanked. The bytes returned are as many as came in.
 *
 * It works on BYTES because a span is a byte range. A line that does not decode to exactly its own bytes is passed through: the step after this one
 * replaces it, because it can't be read for secrets either.
 */
export function redactSpan(span, projectRoots, rules, scope, 
/** The absolute offset of `span[0]` in its file (`scope.at` is told each segment's). */
spanStart = 0, 
/**
 * The folders agents save plans to (`planFolders`). A Markdown file in one is judged IN TREE wherever the repository is: a plan is part of the
 * conversation, and the session that builds from it is linked by its text (Alexander, 2026-12-23: "we should upload plans even if they are outside
 * the repo"). It changes the PATH verdict and nothing else: a record from another work tree or inside a hole is still from elsewhere. A
 * transcript no single dialect owns (the strictest profile) gets no plan folders. Neither does Codex: it reads a plan with a shell command, and what
 * that prints is sent already, and its patches are placed by the files they name, so a patch to a plan could not be told apart by repository.
 */
plans = [], 
/** The agent's own words about this session can be about one that was loaded into it (`resume/carried_over.ts`): its title, recap and compaction record are withheld. */
retold = false) {
    const resolver = containment(rules === STRICTEST_RULES || rules === CODEX_CLI_RULES ? [] : plans);
    const byKind = { ...rules, alwaysWithheld: (record) => rules.alwaysWithheld?.(record) ?? (codexHandsOver(record) || (retold && retellsSession(record)) ? "strict" : null) };
    const calls = { at: spanStart, ids: new Set(), held: new Set(), turn: null, sessions: new Set(), cells: new Set(), kept: new Set(), waiting: null };
    const NEWLINE = 0x0a;
    const out = [];
    const elsewhere = [];
    const placed = [];
    let redacted = 0;
    for (let start = 0, line = 0; start <= span.length; line += 1) {
        const newline = span.indexOf(NEWLINE, start);
        const end = newline === -1 ? span.length : newline;
        const segment = span.subarray(start, end);
        scope?.at?.(spanStart + start);
        calls.at = spanStart + start;
        const text = segment.toString("utf8");
        if (Buffer.byteLength(text) === segment.length) {
            const result = redactLine(text, projectRoots, byKind, resolver, scope, calls);
            redacted += result.redacted;
            // A cut character decodes to U+FFFD, which can be as long as it was. ⛔ Such a line is read like any other, since it can hold the call that opens a recorded
            // conversation; only its place can't be told.
            const cut = text.includes("\ufffd") && !Buffer.from(text).equals(segment);
            if (result.elsewhere || cut)
                elsewhere.push(line);
            if (result.placed === true && !cut)
                placed.push(line);
            out.push(result.line === text ? segment : Buffer.from(result.line, "utf8"));
        }
        else {
            // Not UTF-8: nobody can say where it ran.
            elsewhere.push(line);
            out.push(segment);
        }
        if (newline !== -1)
            out.push(span.subarray(newline, newline + 1));
        start = end + 1;
    }
    const bytes = Buffer.concat(out);
    // The server's offsets rest on this, so it is checked here too. A failure is a failed read (`readSpan`): held, never sent as it was.
    if (bytes.length !== span.length)
        throw new Error("a redacted span changed its length");
    return { bytes, redacted, elsewhere, placed };
}
/**
 * C27: does `node` hold a string whose KEY PATH is not in `allowed`? A path is the object keys from the root joined by `.`, with a key that is not an
 * identifier (a model id under `modelUsage`) written `<datakey>`; arrays add nothing to the path.
 */
function holdsOtherStrings(node, allowed, path = "") {
    if (typeof node === "string")
        return node !== "" && !allowed.has(path);
    if (Array.isArray(node))
        return node.some((item) => holdsOtherStrings(item, allowed, path));
    if (node === null || typeof node !== "object")
        return false;
    return Object.entries(node).some(([key, value]) => {
        const name = SCHEMA_KEY.test(key) ? key : "<datakey>";
        return holdsOtherStrings(value, allowed, path === "" ? name : `${path}.${name}`);
    });
}
/**
 * The path rule over one whole record: `walk` (the object-local rule), then C39 (i), the record-level sibling rule. It runs twice, with two ideas of which
 * files it is looking for (`Scrub.outside`): to JUDGE, with every file outside this copy's tree, and then for rule A, with the recorded conversations.
 *
 * ⛔ C39 (i): Claude records a Read twice in ONE record: the structured copy (`toolUseResult.file {filePath, content}`) and the text the model was shown
 * (`message.content[{type: "tool_result", content}]`), which has no path beside it. When the record's `toolUseResult`, or a `tool_use` input in its
 * `message.content`, names such a file, EVERY `tool_result` block of that record goes with it, whatever its encoding. A result that names no file at all
 * (a shell's stdout, a hook's output, a Grep over a folder, a fetch) has nothing to judge by.
 */
function scrubRecord(node, ctx) {
    walk(node, ctx);
    if (!isPlainObject(node))
        return;
    if (!ctx.judging)
        withholdHandedOver(node, ctx);
    const step = ctx.rules.callsByPosition === true ? answered(node, ctx.span) : undefined;
    if (step?.conversation === true && !ctx.judging)
        for (const key of ["content", "error"])
            withholdLeaf(node, key, ctx);
    const blocks = blocksOf(node);
    const results = blocks.filter((block) => block.type === "tool_result");
    if (results.length === 0)
        return;
    if (namesOutside(node.toolUseResult, ctx) || blocks.some((block) => block.type === "tool_use" && namesOutside(block.input, ctx))) {
        for (const block of results)
            withholdResultBlock(block, ctx);
        withholdStructuredCopy(node, ctx);
        return;
    }
    // C40 (1): a result whose file is named only in the CALL (an image Read has no path in its result). The call's paths were recorded when the transcript
    // was scanned; they are judged HERE, per copy, with this copy's roots and holes.
    let condemned = false;
    for (const block of results) {
        if (typeof block.tool_use_id !== "string" || !ctx.resultOutside(block.tool_use_id))
            continue;
        condemned = true;
        withholdResultBlock(block, ctx);
    }
    if (condemned)
        withholdStructuredCopy(node, ctx);
}
/** The record's structured copy of a result (an image Read's `toolUseResult.file.base64`, a `stdout`) goes with the result, whatever keys it has; the selector paths and `type` stay. */
function withholdStructuredCopy(node, ctx) {
    if (typeof node.toolUseResult === "string")
        withholdLeaf(node, "toolUseResult", ctx);
    else
        withholdResultLeavesExcept(node.toolUseResult, ctx, ctx.rules.pathKeys);
}
/** `callsByPosition`: note what the calls of a step name. A step number that comes again (a rewind) replaces what was waiting. */
function noteStep(record, rules, span, outside, commitElsewhere) {
    if (rules.callsByPosition !== true || typeof record.step_index !== "number" || !Array.isArray(record.tool_calls))
        return;
    const skip = callSkipKeys(rules.contentKeys);
    span.waiting = {
        step: record.step_index,
        calls: record.tool_calls.map((call) => {
            // RU2 too: a call that names the folder `vibecommit read` writes to brings back somebody's recorded conversation.
            const conversation = namesOutside(call, { rules, outside: conversationFile }) || inputNamesConversationFolder(call, skip, rules.nestedJsonKeys);
            const args = isPlainObject(call) && call.name === "run_command" && isPlainObject(call.args) ? call.args : {};
            const commits = typeof args.CommandLine === "string" && commitElsewhere?.(args.CommandLine, typeof args.Cwd === "string" ? args.Cwd : null) === true;
            return { conversation, elsewhere: conversation || commits || namesOutside(call, { rules, outside }) };
        }),
    };
}
/** `callsByPosition`: a record that answers a call. */
const isStepResult = (record) => record.type === "GENERIC" && typeof record.step_index === "number";
/** `callsByPosition`: the call this record answers. */
function answered(record, span) {
    if (!isStepResult(record) || !span?.waiting)
        return undefined;
    return span.waiting.calls[record.step_index - span.waiting.step - 1];
}
/** `withholdResultLeaves`, keeping the strings under `kept` keys too (the selector paths of a result). */
function withholdResultLeavesExcept(node, ctx, kept) {
    if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i += 1) {
            const item = node[i];
            if (typeof item === "string")
                withholdLeaf(node, i, ctx);
            else
                withholdResultLeavesExcept(item, ctx, kept);
        }
        return;
    }
    if (node === null || typeof node !== "object")
        return;
    const record = node;
    for (const key of Object.keys(record)) {
        const value = record[key];
        if (typeof value === "string") {
            if (!RESULT_KEPT_KEYS.has(key) && !kept.has(key))
                withholdLeaf(record, key, ctx);
        }
        else {
            withholdResultLeavesExcept(value, ctx, kept);
        }
    }
}
/**
 * Replace `container[key]` (a string leaf) with its withheld form (the judge only counts it) and REGISTER A SLOT for it (C41), so a nested document's `pad` can lengthen
 * it when the encoded form needs a few more bytes. A replacement that registers no slot is one `pad` cannot balance.
 */
function withholdLeaf(container, key, ctx) {
    const original = container[key];
    if (typeof original !== "string")
        return;
    const withheld = withholdString(original);
    if (withheld === null)
        return;
    if (ctx.judging) {
        ctx.redacted += 1;
        return;
    }
    container[key] = withheld;
    ctx.redacted += 1;
    ctx.slots?.push({ record: container, key: String(key) });
}
/** Keys inside a `tool_result` block that stay: what KIND of block this is, never what it holds. */
const RESULT_KEPT_KEYS = new Set(["type", "media_type"]);
function withholdResultBlock(block, ctx) {
    const content = block.content;
    if (typeof content === "string") {
        withholdLeaf(block, "content", ctx);
        return;
    }
    withholdResultLeaves(content, ctx);
}
function withholdResultLeaves(node, ctx) {
    if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i += 1) {
            const item = node[i];
            if (typeof item === "string")
                withholdLeaf(node, i, ctx);
            else
                withholdResultLeaves(item, ctx);
        }
        return;
    }
    if (node === null || typeof node !== "object")
        return;
    const record = node;
    for (const key of Object.keys(record)) {
        const value = record[key];
        if (typeof value === "string") {
            if (RESULT_KEPT_KEYS.has(key))
                continue;
            withholdLeaf(record, key, ctx);
        }
        else {
            withholdResultLeaves(value, ctx);
        }
    }
}
/** Withhold every string under `record[key]` (the value itself when it is a string), length-preserving. */
function withholdUnder(record, key, ctx) {
    const value = record[key];
    if (typeof value === "string") {
        withholdLeaf(record, key, ctx);
        return;
    }
    withholdResultLeaves(value, ctx);
}
/**
 * Walk the record: the content that sits beside the path of a file the walk is looking for.
 *
 * The rule is local and structural: within ONE object, a path key naming such a file makes that object's content-bearing siblings that file's content.
 * That holds for every shape the transcript actually uses — the tool_use input (`{file_path, content}`), the flat Edit result (`{filePath, originalFile,
 * oldString, newString, structuredPatch}`) and the nested Read result (`file: {filePath, content}`) — without this module needing to know which tool
 * produced which.
 */
function walk(node, ctx, 
/** True once an ancestor named such a file. */
inherited = false, 
/** C37: True inside a record's `attachment` subtree, where `path`/`filename` and `rawContent`/`snippet` join the key sets. */
inAttachment = false, 
/** True inside a tool call's arguments or its result, where no key is the dialect's own. */
inTool = false) {
    if (Array.isArray(node)) {
        for (const item of node)
            walk(item, ctx, inherited, inAttachment, inTool);
        return;
    }
    if (node === null || typeof node !== "object")
        return;
    const record = node;
    const extra = inAttachment ? ctx.rules.attachment : undefined;
    // A nested object that names its OWN file decides for its own subtree: an
    // in-tree read quoted inside an out-of-tree record is still the user's own
    // content, and the reverse is still somebody else's.
    const named = namesAFile(record, ctx.rules.pathKeys) ?? (extra === undefined ? null : namesAFile(record, extra.pathKeys));
    const outOfTree = named === null ? inherited : ctx.outside(named);
    for (const key of Object.keys(record)) {
        const value = record[key];
        // C38 (b): a `skills[]` item with NO path of its own has nothing to judge its content by: the reason isn't known, so the record counts as from elsewhere.
        if (ctx.judging && inAttachment && key === "skills" && Array.isArray(value))
            withholdPathlessSkills(value, ctx);
        if (!inTool && ctx.rules.withheldKeys?.(key) === true) {
            // Rule B: injected instruction text, whether or not a path is in scope. It says nothing about where the record ran.
            if (!ctx.judging)
                withholdUnder(record, key, ctx);
        }
        else if (outOfTree && (ctx.rules.contentKeys.has(key) || extra?.contentKeys.has(key) === true) && typeof value === "string") {
            replaceString(record, key, value, ctx);
        }
        else if (extra?.contentKeys.has(key) === true && value !== null && typeof value === "object") {
            // C41 (3) / C45 (1): an attachment's content key can hold ANY shape (a list of strings, a list of `{type, text}` blocks, nested lists), and an object
            // inside it can name a file of its own. Judged RECURSIVELY by the nearest file-naming object, whatever the leaf keys are called: under an out-of-tree
            // verdict every string leaf is withheld; under an in-tree one they are kept; an object naming a file replaces the verdict for its subtree.
            withholdUnlessOwnFile(value, ctx, outOfTree);
        }
        else if (outOfTree && ctx.rules.patchKeys.has(key)) {
            redactPatch(value, ctx);
        }
        else if (key === WIRE_KEY && value !== null && typeof value === "object" && !Array.isArray(value)) {
            // C39 (ii): `wireToolInputs` is `{<tool_use id>: {file_path, content}}`, a second copy of every tool input. An entry that is an
            // object is reached by the object-local rule below; an entry that is a JSON STRING is opened here, like Codex's `arguments`.
            const entries = value;
            for (const id of Object.keys(entries)) {
                const entry = entries[id];
                if (typeof entry === "string")
                    redactNested(entries, id, entry, ctx, outOfTree);
            }
        }
        else if (ctx.rules.nestedJsonKeys.has(key) && typeof value === "string") {
            // ⛔ NOT gated on `outOfTree`. The path key that decides a Codex exec
            // (`workdir`) lives INSIDE the nested document, so the outer object has
            // nothing to judge by — descending only when the outer record is already
            // condemned would never open the one carrier that matters.
            redactNested(record, key, value, ctx, outOfTree);
        }
    }
    // ⚠ The verdict is INHERITED down the subtree, and that is the fix for a hole
    // this module shipped with in review: `MultiEdit`'s `edits: [{old_string,
    // new_string}]` sit one level BELOW the object carrying `file_path`, so a rule
    // that only redacted an object's own keys walked straight past a third party's
    // file content. Verified leaking before the change and redacted after.
    // C37: every attachment record carries `rendered: [{content}]`, the text the model was shown for it, which REPEATS the attachment's file
    // content (an `instructions` record's `rendered` holds the whole CLAUDE.md). `rendered` is a sibling of `attachment`, not inside it, so
    // the verdict of the file(s) the attachment names must reach it explicitly.
    const renderedOut = !inAttachment && ctx.rules.attachment !== undefined && typeof record.attachment === "object" && record.attachment !== null
        ? namesOutside(record.attachment, ctx, ctx.rules.attachment.pathKeys)
        : false;
    for (const [key, value] of Object.entries(record)) {
        if (key === "rendered" && !inAttachment && ctx.rules.attachment !== undefined && typeof record.attachment === "object" && record.attachment !== null) {
            // C41 / P2's (3b) / C45 (1): `rendered` repeats the attachment's content, whatever its shape (`[{content}]` in every real record, `[{type, text}]`
            // possible). Under an out-of-tree attachment verdict every string leaf is withheld except `type`/`media_type`; under an in-tree one they are kept; in
            // both, a nested object that names its own file decides for its subtree.
            withholdValueUnlessOwnFile(record, key, ctx, renderedOut);
            // C46: IN ADDITION to the normal walk, never instead of it. The verdict above withholds string leaves; it does not open an encoded carrier
            // (`wireToolInputs`, `arguments`) nested inside `rendered`, which the walk decodes and redacts. Walking over markers already written is idempotent.
            // inAttachment=true (C47): `rendered` repeats the attachment, so its objects name their files by the attachment's selectors too (path, filename, planFilePath, targetFile).
            walk(record[key], ctx, outOfTree || renderedOut, true, inTool);
            continue;
        }
        walk(value, ctx, outOfTree, inAttachment || (ctx.rules.attachment !== undefined && key === "attachment"), inTool || CALL_KEYS.has(key));
    }
}
/** Where a tool call's arguments and its result stand, in any dialect. */
const CALL_KEYS = new Set(["input", "arguments", "invocation", "action", "output", "result", "toolUseResult", "tool_use_result"]);
/** C38 (b): the content of a `skills[]` item that names no file of its own. */
function withholdPathlessSkills(items, ctx) {
    const contentKeys = new Set([...ctx.rules.contentKeys, ...(ctx.rules.attachment?.contentKeys ?? [])]);
    for (const item of items) {
        if (item === null || typeof item !== "object" || Array.isArray(item))
            continue;
        const skill = item;
        if ((namesAFile(skill, ctx.rules.pathKeys) ?? namesAFile(skill, ctx.rules.attachment?.pathKeys ?? new Set())) !== null)
            continue;
        for (const key of Object.keys(skill)) {
            if (!contentKeys.has(key))
                continue;
            const value = skill[key];
            if (typeof value === "string")
                withholdLeaf(skill, key, ctx);
            else
                withholdResultLeaves(value, ctx);
        }
    }
}
/** `withholdUnlessOwnFile` for `container[key]`, which may itself be a bare string (`rendered: "S"`): that is withheld too (C44 (1)). */
function withholdValueUnlessOwnFile(container, key, ctx, outOfTree = true) {
    if (typeof container[key] === "string") {
        if (outOfTree)
            withholdLeaf(container, key, ctx);
    }
    else {
        withholdUnlessOwnFile(container[key], ctx, outOfTree);
    }
}
/** Is the file an object names inside the tree, and not in a hole? Only then does the object decide for itself (C44 (1)). */
function ownFileInTree(own, ctx) {
    return !ctx.outside(own);
}
/**
 * Withhold the string leaves under `node` that belong to somebody else's file, except under `type`/`media_type`. The verdict is INHERITED down the subtree
 * (`outOfTree`, true at the call sites, which run under an out-of-tree verdict) and an object that names a file REPLACES it with its own: an object naming
 * an IN-TREE file is the user's own (its strings stay) and an object naming an OUT-OF-TREE file has every leaf withheld, its path selectors excepted.
 * Neither is an exemption for what is nested inside it (C45 (1)): a child object that names its own file decides for itself, so an out-of-tree file nested
 * in an in-tree object is withheld and an in-tree one nested in an out-of-tree object is kept.
 */
function withholdUnlessOwnFile(node, ctx, outOfTree = true) {
    if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i += 1) {
            const item = node[i];
            if (typeof item === "string") {
                if (outOfTree)
                    withholdLeaf(node, i, ctx);
            }
            else {
                withholdUnlessOwnFile(item, ctx, outOfTree);
            }
        }
        return;
    }
    if (node === null || typeof node !== "object")
        return;
    const record = node;
    const own = namesAFile(record, ctx.rules.pathKeys) ?? namesAFile(record, ctx.rules.attachment?.pathKeys ?? new Set());
    const here = own === null ? outOfTree : !ownFileInTree(own, ctx);
    const attachmentKeys = ctx.rules.attachment?.pathKeys;
    for (const key of Object.keys(record)) {
        const value = record[key];
        if (typeof value === "string") {
            const selector = own !== null && (ctx.rules.pathKeys.has(key) || attachmentKeys?.has(key) === true);
            if (here && !RESULT_KEPT_KEYS.has(key) && !selector)
                withholdLeaf(record, key, ctx);
        }
        else {
            withholdUnlessOwnFile(value, ctx, here);
        }
    }
}
/**
 * Does any object in this subtree name a file `outside` answers for, by a path key of the profile (and `extraKeys`)?
 * C27: NO depth cap. `walk` has none and parsed JSON is acyclic.
 */
function namesOutside(node, by, extraKeys) {
    if (Array.isArray(node))
        return node.some((item) => namesOutside(item, by, extraKeys));
    if (node === null || typeof node !== "object")
        return false;
    const record = node;
    const named = namesAFile(record, by.rules.pathKeys) ?? (extraKeys === undefined ? null : namesAFile(record, extraKeys));
    if (named !== null && by.outside(named))
        return true;
    return Object.values(record).some((value) => namesOutside(value, by, extraKeys));
}
/**
 * Descend into a key whose STRING value is itself a JSON document — `CR-185`.
 *
 * Codex hands the whole argument list to the model as one escaped string, so
 * `{"cmd": …, "workdir": …}` is not reachable by `walk` at all: it is a leaf
 * from the outer document's point of view. D164 §8 measured that the string is
 * always JSON (512/512) and always parseable (0 failures), which is what makes
 * this a descent rather than a heuristic.
 *
 * ## ⛔ THE ACCEPTANCE PREDICATE IS THE OUTER ENCODING
 *
 * ```
 * byteLength(JSON.stringify(sOut)) === byteLength(JSON.stringify(s))
 * ```
 *
 * and it is NOT the same test as the inner one, because the outer
 * `JSON.stringify` escapes `"` and `\` a SECOND time. A `cmd` containing two
 * newlines carries two backslashes inside `s`; each costs two bytes in the outer
 * encoding and the marker's plain ASCII costs one, so an inner-exact
 * replacement lands the whole line SHORT. Length preservation is load-bearing —
 * a short body permanently gap-flags the stream (see the module header) — so the
 * shortfall is measured against the outer encoding and padded out with the fill
 * character, which costs exactly one byte at both levels.
 *
 * ⚠ **The deficit can only ever be non-negative**: replacing an escaped value
 * with unescaped ASCII of the same INNER byte length removes escapes and can
 * never add them. It is still measured rather than assumed, and a negative one
 * abandons the replacement.
 *
 * Anything that does not parse, does not round-trip, or cannot be made to land
 * on the exact byte count is LEFT ALONE and counted as skipped — the same trade
 * `markerFor` makes, for the same reason.
 */
function redactNested(record, key, value, ctx, inherited) {
    let inner;
    try {
        inner = JSON.parse(value);
    }
    catch {
        // Not a JSON document after all. A string is not content on its own.
        return;
    }
    if (inner === null || typeof inner !== "object")
        return;
    // The INNER round-trip gate, for the reason the outer one exists: the arithmetic below is only exact if everything this function does not
    // touch re-serialises to the same bytes. ⛔ C41 (1): a document that fails it is NOT left alone: it is judged first (below), and when it
    // needs redaction the WHOLE encoded string is withheld.
    let roundTrips = true;
    try {
        roundTrips = JSON.stringify(inner) === value;
    }
    catch {
        roundTrips = false;
    }
    const target = Buffer.byteLength(JSON.stringify(value));
    const slots = [];
    const nested = { ...ctx, redacted: 0, slots };
    walk(inner, nested, inherited, false, true);
    // Nothing in it is looked for: it ships as written (the common case).
    if (nested.redacted === 0)
        return;
    if (ctx.judging) {
        ctx.redacted += nested.redacted;
        return;
    }
    // ⛔ C41 (1)(2), fail closed: the document NEEDS redaction, and either it does not round-trip (whitespace, key spacing) or `pad` cannot
    // balance it. The original is NEVER put back: the whole encoded string becomes one withheld value, which keeps the outer length and the
    // outer JSON valid. (A record with an out-of-tree `workdir` in non-canonical arguments used to ship as written.)
    const out = roundTrips ? pad(inner, slots, target) : null;
    if (out === null) {
        withholdLeaf(record, key, ctx);
        return;
    }
    record[key] = out;
    ctx.redacted += nested.redacted;
}
/**
 * Re-encode the nested document at exactly `target` outer-encoded bytes.
 *
 * Returns null when it cannot be done, which leaves the caller holding the
 * original string.
 */
function pad(inner, slots, target) {
    let out;
    try {
        out = JSON.stringify(inner);
    }
    catch {
        return null;
    }
    const deficit = target - Buffer.byteLength(JSON.stringify(out));
    if (deficit < 0)
        return null;
    if (deficit > 0) {
        // Any one marker will do: the fill character is ASCII and unescaped, so it
        // costs one byte at both encoding levels wherever it lands.
        if (slots.length === 0)
            return null;
        const slot = slots[slots.length - 1];
        slot.record[slot.key] = widen(String(slot.record[slot.key]), deficit);
        try {
            out = JSON.stringify(inner);
        }
        catch {
            return null;
        }
    }
    // Belt and braces, exactly as `markerFor` does: the arithmetic above is
    // exact, and this is what proves it for THIS document rather than in general.
    return Buffer.byteLength(JSON.stringify(out)) === target ? out : null;
}
/**
 * Lengthen a marker by `extra` fill characters, INSIDE its brackets.
 *
 * The marker is user-visible — it lands in the record a customer reads back
 * (`copy/strings.ts`) — so the fill goes where `markerFor`'s own fill goes and
 * the shape stays `[OUT-OF-TREE: N bytes withheld…]`. Appending after the
 * closing bracket would be equally length-preserving and would read as a bug.
 */
function widen(marker, extra) {
    const fill = REDACTION.fill.repeat(extra);
    return marker.endsWith(REDACTION.tail)
        ? `${marker.slice(0, -REDACTION.tail.length)}${fill}${REDACTION.tail}`
        : `${marker}${fill}`;
}
/**
 * Keys whose subtree is a TOOL's arguments or a tool's result: what a command was given and what it printed. ⛔ **No key is
 * structural in here** (P1, A-T4 review): an MCP call from repo A such as `create_repository {name: "acme-secret-merger"}`, or a
 * todo list's `id` and `status`, is content of the work done there even though `name` and `id` are scaffolding on the record
 * itself. A tool_result's own `content` is the same kind of subtree.
 */
const TOOL_SUBTREE_KEYS = new Set(["input", "arguments", "toolUseResult", "tool_use_result"]);
/**
 * A schema key is an identifier: letters, digits and underscores, starting with a letter or underscore, at most 64. Anything else as a
 * KEY inside a tool subtree (a path, a file name, a URL, an id, a flag such as `-n`, a name with a space or a hyphen) is data wearing a
 * key's clothes (C26). Deliberately the narrow side: measured against the wider "looks like a path, file name, URL or id" test, it adds
 * two keys in 1.2 million records (`-n`), and a thinner record is the failure direction this module chooses.
 */
const SCHEMA_KEY = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
/** Does any key inside a tool-arguments or tool-result subtree of this record fail `SCHEMA_KEY`? Same subtree test as `isolate`. */
function hasDataKeyInToolSubtree(node, inTool = false) {
    if (Array.isArray(node))
        return node.some((item) => hasDataKeyInToolSubtree(item, inTool));
    if (node === null || typeof node !== "object")
        return false;
    const record = node;
    const isToolResult = record.type === "tool_result";
    for (const key of Object.keys(record)) {
        if (inTool && !SCHEMA_KEY.test(key))
            return true;
        const childInTool = inTool || TOOL_SUBTREE_KEYS.has(key) || (isToolResult && key === "content");
        if (hasDataKeyInToolSubtree(record[key], childInTool))
            return true;
    }
    return false;
}
/**
 * R17: withhold every content-bearing string of a record that ran inside another work tree. On the record's OWN scaffolding,
 * strings under a STRUCTURAL key stay; everything else, and EVERYTHING inside a tool-arguments or tool-result subtree, becomes a
 * length-preserving marker; a string too short for a marker becomes a same-length run of `*` (`withholdString`), never kept.
 */
function isolate(node, ctx, keptKey, inTool = false) {
    if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i += 1) {
            const item = node[i];
            if (typeof item === "string") {
                if (keptKey && !inTool)
                    continue;
                const withheld = withholdString(item);
                if (withheld === null)
                    continue;
                node[i] = withheld;
                ctx.redacted += 1;
            }
            else {
                isolate(item, ctx, keptKey, inTool);
            }
        }
        return;
    }
    if (node === null || typeof node !== "object")
        return;
    const record = node;
    const isToolResult = record.type === "tool_result";
    for (const key of Object.keys(record)) {
        const value = record[key];
        const childInTool = inTool || TOOL_SUBTREE_KEYS.has(key) || (isToolResult && key === "content");
        if (typeof value === "string") {
            if (inTool || !STRUCTURAL_KEYS.has(key)) {
                const withheld = withholdString(value);
                if (withheld !== null) {
                    record[key] = withheld;
                    ctx.redacted += 1;
                }
            }
        }
        else {
            isolate(value, ctx, !childInTool && STRUCTURAL_KEYS.has(key), childInTool);
        }
    }
}
const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
/**
 * What a blanked string becomes: the usual length-preserving marker, or, when the string is too short to hold even the smallest honest marker, a
 * same-length run of `*` (C18 #4a). `null` only for the empty string, which has nothing to hide.
 */
function withholdString(value) {
    const marker = markerFor(value);
    if (marker !== null)
        return marker;
    const target = Buffer.byteLength(JSON.stringify(value)) - 2;
    return target > 0 ? "*".repeat(target) : null;
}
/** The path this object names, or null if it names none. */
function namesAFile(record, pathKeys) {
    for (const key of Object.keys(record)) {
        if (!pathKeys.has(key))
            continue;
        const value = record[key];
        if (typeof value === "string" && value !== "")
            return value;
    }
    return null;
}
/** `structuredPatch: [{ lines: [...] }]` — the changed lines of the file. */
function redactPatch(patch, ctx) {
    if (!Array.isArray(patch))
        return;
    for (const hunk of patch) {
        if (hunk === null || typeof hunk !== "object" || Array.isArray(hunk))
            continue;
        const lines = hunk.lines;
        if (!Array.isArray(lines))
            continue;
        for (let i = 0; i < lines.length; i += 1) {
            if (typeof lines[i] === "string")
                withholdLeaf(lines, i, ctx);
        }
    }
}
function replaceString(record, key, value, ctx) {
    // C39 (b): a value too short for the 13-byte marker becomes a same-length run of `*` (`withholdString`), never kept. 0.8.0 kept it and
    // counted it as skipped; `isolate` already withheld such a value in another repo's record, so the trade is no longer needed.
    void value;
    withholdLeaf(record, key, ctx);
}
/**
 * A marker whose JSON-ENCODED byte length is exactly the original's.
 *
 * Encoded, not raw: what has to match is the bytes on the wire, and
 * `JSON.stringify` escapes newlines, quotes and control characters, so a
 * 400-byte source file is rarely 400 bytes of JSON. The marker is pure ASCII
 * with nothing `JSON.stringify` escapes, so its encoded length is simply its
 * own length plus the two quotes — which is what makes the padding exact.
 *
 * Null when even `[out-of-tree]` does not fit. The caller counts that and leaves
 * the value alone: a short span left intact is a small leak, and a mis-sized one
 * is a permanently gap-flagged stream.
 */
export function markerFor(original) {
    const target = Buffer.byteLength(JSON.stringify(original)) - 2;
    if (target < 0)
        return null;
    const head = REDACTION.head(Buffer.byteLength(original));
    const fill = target - head.length - REDACTION.tail.length;
    const marker = fill >= 0
        ? `${head}${REDACTION.fill.repeat(fill)}${REDACTION.tail}`
        : target >= REDACTION.short.length
            ? REDACTION.short + REDACTION.fill.repeat(target - REDACTION.short.length)
            : null;
    if (marker === null)
        return null;
    // Belt and braces: the arithmetic above is exact, and this is what proves it
    // for THIS value rather than in general.
    return Buffer.byteLength(JSON.stringify(marker)) === target + 2 ? marker : null;
}
/**
 * `isInsideAny`, memoised for one span.
 *
 * `isInside` resolves BOTH sides with `realpathSync` — reused rather than
 * reimplemented, because a string prefix test is exactly what misses
 * `~/code/repo/x -> /etc`, the hole `/cso` finding 1 found in `paths.ts`. An
 * unresolvable path resolves to "outside": its record is labelled.
 *
 * The cache exists because one span can carry hundreds of records naming a
 * handful of paths, and each miss is two `realpath` syscalls PER ROOT against a
 * hook's wall-clock budget (DESIGN.md §13.7). It lives for one span and is not
 * shared, so a path that changes between invocations is re-resolved.
 *
 * ## ⛔ THE KEY IS LENGTH-PREFIXED NOW, because it carries a LIST
 *
 * `<root>NUL<candidate>` was injective while the root was ONE string. Joining a
 * SET with that same separator is not: `["a" NUL "b"], "c"` and `["a"], "b" NUL
 * "c"` produce the identical key, and one span would then serve a cached
 * containment verdict for a boundary nobody asked about — silently, in the
 * direction that leaks as readily as the direction that redacts.
 *
 * `<n>NUL<len>NUL<root>…<candidate>` decodes uniquely: the count says how many
 * roots follow and each root's own length says where it ends, so nothing a root
 * or a candidate can hold is able to impersonate a delimiter. The NUL stays the
 * separator it always was — a POSIX path cannot contain one — with the lengths
 * as the belt to its braces.
 */
function containment(plans = []) {
    const seen = new Map();
    return (roots, candidate) => {
        const prefix = roots.map((root) => `${root.length} ${root}`).join("");
        const key = `${roots.length} ${prefix}${candidate}`;
        const hit = seen.get(key);
        if (hit !== undefined)
            return hit;
        // RU2: a file under the conversation folder is judged OUTSIDE every root, as written or once its links are resolved (a link into the folder).
        // One physical walk per distinct path, cached with the verdict; a path that cannot be resolved was already outside.
        const inside = (isInsideAny(roots, candidate) || isPlanFile(plans, candidate)) && !conversationFile(candidate);
        seen.set(key, inside);
        return inside;
    };
}
/** RU2: is `candidate` (as written, or physically) a path under the conversation folder? */
function conversationFile(candidate) {
    if (namesConversationFolder(candidate))
        return true;
    const physical = physicalPath(candidate);
    return physical !== null && namesConversationFolder(physical);
}
/** RU2: note the calls in `record` whose input names the conversation folder: a Claude `tool_use` block (its id), a Codex call (its `call_id`). */
function noteConversationCalls(record, rules, span) {
    const message = record.message;
    if (message !== null && typeof message === "object") {
        const blocks = message.content;
        if (Array.isArray(blocks)) {
            for (const block of blocks) {
                if (block === null || typeof block !== "object")
                    continue;
                const b = block;
                if (b.type === "tool_result" && typeof b.tool_use_id === "string" && span.ids.has(b.tool_use_id)) {
                    const started = startedBackgroundTask(record);
                    if (started !== null)
                        span.held.add(started);
                    continue;
                }
                if (b.type !== "tool_use" || typeof b.id !== "string")
                    continue;
                const skip = callSkipKeys(rules.contentKeys);
                if (inputNamesConversationFolder(b.input, skip, rules.nestedJsonKeys, undefined, typeof b.name === "string" ? b.name : null) ||
                    callReachesConversationFolder(b.input, typeof record.cwd === "string" ? record.cwd : null, typeof b.name === "string" ? b.name : null) ||
                    backgroundRefs(b.input, skip).some((ref) => span.held.has(ref))) {
                    span.ids.add(b.id);
                }
            }
        }
    }
    const payload = record.payload;
    if ((record.type === "turn_context" || record.type === "session_meta") && payload !== null && typeof payload === "object") {
        const cwd = payload.cwd;
        if (typeof cwd === "string")
            span.turn = cwd;
    }
    // Codex: an output of a withheld call teaches the sessions and cells it started; a later poll of one reads the conversation too.
    const output = outputIdOf(record);
    if (output !== null && span.ids.has(output)) {
        const started = codexStartedBy(record);
        for (const session of started.sessions)
            span.sessions.add(session);
        for (const cell of started.cells)
            span.cells.add(cell);
    }
    const polls = codexPollsOf(record);
    const pollsHeld = polls !== null &&
        (polls.sessions.some((session) => span.sessions.has(session)) || polls.cells.some((cell) => span.cells.has(cell)) || (polls.anySession && span.sessions.size + span.cells.size > 0));
    const call = codexCallReadsConversation(record, span.turn, (name) => span.kept.has(name));
    for (const name of call.keeps)
        span.kept.add(name);
    if (pollsHeld || call.reads) {
        const id = record.payload.call_id;
        if (typeof id === "string")
            span.ids.add(id);
    }
}
/**
 * RU2, Codex, record-local: a call whose input names the conversation folder, a command event that repeats such a command beside its output, and the
 * output of a call this span saw name it are each withheld WHOLE (the shape every other Codex record withheld from a copy takes). The checkpoint gives the
 * same verdict through the unjudged mark (`codex_folders.ts`); this holds where no checkpoint judges.
 */
function codexConversationRecord(record, span) {
    if (codexCallNamesConversationFolder(record, span?.turn ?? null) || codexEventNamesConversationFolder(record, span?.turn ?? null))
        return true;
    if (span === undefined || span.ids.size === 0)
        return false;
    const p = record.payload;
    const output = outputIdOf(record);
    if (output === null || p === null || typeof p !== "object")
        return false;
    const raw = p.call_id;
    return typeof raw === "string" && span.ids.has(raw);
}
//# sourceMappingURL=redact.js.map