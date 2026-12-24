/**
 * The registry — `CR-183`, D164.
 *
 * The one place that knows which dialects exist. Two things are derived from it
 * and from nothing else: which adapter a `--agent=` value selects, and the set
 * of roots the confinement check runs over.
 *
 * ## ⛔ Why `--agent=` is the selector, and why two alternatives are SECURITY
 * rejections rather than taste
 *
 *   - **an environment variable** — rejected because Codex exports
 *     `CLAUDE_PLUGIN_ROOT` itself, so the obvious variable is set by the wrong
 *     agent and says the wrong thing.
 *   - **`hook_event_name`** — rejected because both members of this lane fire
 *     the same three events. It discriminates nothing.
 *   - ⛔ **the `transcript_path` prefix, as the PRIMARY selector** — rejected
 *     because that is *the attacker-influenced input `isInside` exists to
 *     constrain.* A path that CLAIMS to sit under a root may not be what
 *     decides which root we will read from.
 *
 * ⚠ **`CR-185` picking the SCRUBBER by the containing root is not a
 * contradiction — read D164 §5 before you think it is.** Choosing a STRICTER
 * scrubber because a path sits outside every known root is fail-closed;
 * choosing a WIDER root because a path claims to be there is not. The
 * confinement boundary is computed from this registry either way, so a wrong
 * SELECTION can pick a suboptimal redaction profile and can never widen the
 * boundary.
 */
import { isInside, isInsideAny } from "../paths.js";
import { ANTIGRAVITY } from "./antigravity.js";
import { CLAUDE_CODE } from "./claude_code.js";
import { CODEX_CLI } from "./codex_cli.js";
import { CURSOR } from "./cursor.js";
import { PI } from "./pi.js";
import { executableName } from "./evidence.js";
import { HOOK_EVENTS, UNKNOWN_AGENT_ID, } from "./types.js";
/**
 * Every dialect, in registration order.
 *
 * ⛔ **The ids are D164 §1's, spelled exactly.** `test/agent-registry.test.ts`
 * pins them against the literal list, because the four-way cross-repo spelling
 * fails silently in the direction that matters: emit `codex_cli` and the server
 * does not recognise it, the default extractor runs, and the row lands `unknown`
 * permanently with no error anywhere.
 */
export const DIALECTS = [CLAUDE_CODE, CODEX_CLI, CURSOR, ANTIGRAVITY, PI];
/**
 * What an invocation with no `--agent=` is.
 *
 * Claude Code, because that is what every install shipped before this flag
 * existed — the `.claude-plugin` bundle's command carries no `--agent=` and
 * must keep working unchanged.
 */
export const DEFAULT_AGENT_ID = "claude-code";
/** The flag. ⛔ `--agent=<value>`; there is no space-separated form. */
const AGENT_FLAG = "--agent=";
/**
 * Read the adapter id off argv.
 *
 * ⛔ **CALLED FROM `index.ts`, beside `invocationMode`, and NOWHERE ELSE.** The
 * hook path never sees argv: `runHook` takes a `HookEnvironment`, and the id
 * reaches it as a field on that object — the same seam that already injects
 * `home` and `nodeVersion` so the whole path can be driven by a test. ⛔ And
 * `parseHookInput` must NOT select the adapter: stdin is the input the
 * confinement boundary exists to constrain, and a selector read from there is
 * the rejection above with an extra step.
 *
 * ⚠ **Resolving an id is NOT entering hook mode**, and the difference is the
 * trap this wave is most likely to ship. `invocationMode` returns `"hook"` only
 * when `argv[0] === "hook"` (or a legacy env var is set), and Codex sets
 * neither — so a registered command whose FIRST argument is this flag runs the
 * binary INTERACTIVELY, inside a hook. ⛔ **The registered command must lead
 * with the `hook` verb.** `test/agent-registry.test.ts` holds both arms.
 *
 * Returns the LITERAL it was given. It is deliberately not narrowed to
 * `AgentId`: an id we do not recognise still has to travel, and the honest thing
 * to carry is what the operator wrote.
 */
export function resolveAgentId(argv) {
    for (const arg of argv) {
        if (!arg.startsWith(AGENT_FLAG))
            continue;
        const value = arg.slice(AGENT_FLAG.length).trim();
        if (value !== "")
            return value;
    }
    return DEFAULT_AGENT_ID;
}
/**
 * The dialect an id selects.
 *
 * ⛔ **AN UNKNOWN ID FALLS BACK; IT NEVER STOPS CAPTURE (plan §D7, founder
 * ruling).** The client still reads, still redacts and still sends. Refusing was
 * considered and rejected: a misconfigured hook that captures NOTHING is a worse
 * outcome than one that captures conservatively, and the server has an honest
 * label (`unknown`, D164 §1) for a producer it does not recognise — so nothing
 * downstream has to guess.
 *
 * ⚠ **The fallback is a BEHAVIOUR choice only.** The literal the operator gave
 * is not rewritten by this function; callers that put the agent on the wire read
 * the id, not the dialect.
 */
export function dialectFor(agentId) {
    return DIALECTS.find((dialect) => dialect.id === agentId) ?? CLAUDE_CODE;
}
/**
 * ⛔ **THE ONE PREDICATE FOR "CAN THIS AGENT'S SESSIONS BE CAPTURED UNDER A FOLDER?" (C34).** A folder target needs the dialect to isolate
 * its content records (`isolatesContentRecords`): the resolver gates on the same registry value (`dialectIsolates`, by transcript path),
 * and everything that OFFERS a folder (the picker, `connect`'s counts and copy, the parent-folder backfill) asks it here, by agent id.
 * Never a constant or a list of names: when Codex's isolation lands and its capability flips, every one of them follows.
 */
export function agentIsolatesRecords(agentId) {
    return DIALECTS.find((dialect) => dialect.id === agentId)?.isolatesContentRecords === true;
}
/**
 * ⛔ **WHICH OF THE THREE EVENTS IS THIS `hook_event_name`? — `CR-195`, D205.**
 *
 * Returns the canonical `HookEventName`, or `null` for a string that names none
 * of them. `null` is a real answer and not a failure: Claude Code, Codex and
 * Cursor between them fire far more events than the three this client registers,
 * and a `SubagentStop` payload arriving here is ordinary rather than wrong.
 *
 * ## ⛔ The dialect's own table first, then a case-insensitive fallback
 *
 * The exact match is the answer whenever the agent spells events the way its
 * dialect says it does. The fallback exists for the case that has already bitten
 * this client once — ⚠ **a spelling nobody anticipated** — and the asymmetry is
 * what justifies it:
 *
 *   - **failing to recognise `SessionEnd` costs the final turn, permanently.**
 *     That event has no next invocation to pick up what was missed.
 *   - **recognising one spuriously costs 150 ms of reserve and one settle.**
 *
 * Those are not the same size, so this resolves in the direction that captures.
 * ⛔ It is D164 §D7's ruling applied to events rather than to agent ids — *"an
 * unknown id falls back; it never stops capture … a misconfigured hook that
 * captures NOTHING is a worse outcome than one that captures conservatively"* —
 * and it is the same shape: a BEHAVIOUR fallback that rewrites nothing on the
 * wire.
 *
 * ⚠ **The fallback can only ever ADD recognition, never redirect it.** It runs
 * only after the exact match has already failed, so a dialect's own spelling
 * always wins; and `HOOK_EVENTS` is unambiguous case-insensitively, so no
 * canonical event can be resolved as a different canonical event.
 * `test/dialect-events.test.ts` pins both directions, including the distinctness
 * that makes the second claim true rather than merely currently true.
 *
 * ⚠ **NOT a widening of the confinement boundary and not adjacent to one.** The
 * value read here decides how long to wait and whether to settle; it never
 * reaches a path that decides what may be READ. That stays `transcriptRoots`.
 */
export function canonicalHookEvent(dialect, wireName) {
    if (wireName === "")
        return null;
    const exact = HOOK_EVENTS.find((event) => dialect.eventNames[event] === wireName);
    if (exact !== undefined)
        return exact;
    const folded = wireName.toLowerCase();
    return HOOK_EVENTS.find((event) => event.toLowerCase() === folded) ?? null;
}
/**
 * Every transcript root, deduped — ⛔ **the confinement boundary, computed from
 * the REGISTRY and never from input.**
 *
 * A union rather than "the selected dialect's root" on purpose. The selection
 * comes from a flag an install may have got wrong; the boundary must not. With
 * the union, a wrong selection costs a suboptimal redaction profile (D164 §5)
 * and cannot make a file readable that was not readable before.
 *
 * Deduped because two dialects can be pointed at one directory by environment —
 * `CODEX_HOME` and `CLAUDE_CONFIG_DIR` are both operator-set — and a duplicated
 * root would make `isInsideAny` do the same `realpath` pair twice for no reason.
 */
export function transcriptRoots(home, env) {
    return [...new Set(DIALECTS.map((dialect) => dialect.transcriptRoot(home, env)))];
}
/**
 * ⛔ **MAY THIS PATH BE READ AS A TRANSCRIPT? — confinement, THEN the file
 * gate (`CR-193`, D177 §2).**
 *
 * Two different questions, asked in an order that cannot be swapped:
 *
 *   1. `isInsideAny(transcriptRoots(...))` — *may this path be read at all.*
 *      Registry-computed, never derived from input, byte-unchanged from
 *      `CR-183`. `/cso` finding 1.
 *   2. the containing dialect's `admitsFile` — *is this file a transcript.* A
 *      root can be exactly right and still hold files that are not transcripts;
 *      there are 112 of them under Cursor's.
 *
 * ⛔ **STEP 2 CAN ONLY REFUSE.** It runs over a path step 1 already admitted, so
 * every outcome is a narrowing — D177 §7's direction test, which is what makes
 * this the accepted shape rather than the rejected `transcript_path`-as-boundary
 * one. The boundary is still the registry's.
 *
 * ⚠ **The `unknown` arm keeps step 1's answer, deliberately.** A path inside two
 * roots is admitted by the boundary and is `unknown` to `agentForTranscript`;
 * `dialectFor` then falls back to Claude, whose gate is the plain `.jsonl` test.
 * Refusing on `unknown` here would be a THIRD boundary rule, and it would refuse
 * captures D177 §7 decided to keep (the header is omitted, the bytes still go).
 *
 * ⚠ Two root resolutions rather than one — `isInsideAny` resolves, then
 * `agentForTranscript` resolves again. Measured against the alternative, which
 * is folding the two into one pass by editing `agentForTranscript`: that
 * function is the wire's producer oracle and `test/wire-agent.test.ts` gates it,
 * so a handful of `realpath` calls inside a multi-second budget is the cheaper
 * side of that trade.
 */
export function admitsTranscript(home, env, transcriptPath) {
    if (!isInsideAny(transcriptRoots(home, env), transcriptPath))
        return false;
    const dialect = dialectFor(agentForTranscript(home, env, transcriptPath));
    return dialect.admitsFile(dialect.transcriptRoot(home, env), transcriptPath);
}
/**
 * ⛔ **WHICH AGENT PRODUCED THIS TRANSCRIPT — the containing registry root's,
 * NEVER the `--agent=` flag's (`CR-204`, D177 §7).**
 *
 * ## Why the flag cannot be the answer
 *
 * `DEFAULT_AGENT_ID` is `claude-code` and **no install passes the flag** — the
 * `.claude-plugin` bundle's command is `node "…/bin/index.js" hook`, no flag, as
 * the docblock above records. So a flag-derived wire value is `claude-code` for
 * every path that did not remember to set it: a FALSE PROVENANCE CLAIM,
 * permanent, in the artifact whose entire worth is faithfulness. The wire is not
 * a place to be wrong in a plausible direction
 * (`project_plausible_answer_hazard_class`).
 *
 * ## ⛔ This is `CR-185`'s shape, not `CR-183`'s rejected one
 *
 * `rulesForTranscript` in `redact.ts` is the same three lines with `RULES` in
 * place of `id`, and its own docblock carries the distinction verbatim:
 *
 *   - choosing a **stricter scrubber** — or a LESS specific producer — because a
 *     path sits outside every known root is **fail-closed**;
 *   - choosing a **wider root** because a path *claims* to be there is not.
 *
 * ⛔ **The confinement boundary is untouched and still runs FIRST.** This is a
 * LOOKUP AGAINST an already-computed boundary: `transcriptRoots` decides what
 * may be read, `isInsideAny` refuses everything else, and only then does this
 * ask which of the roots that already admitted the file names its producer. It
 * can never widen anything, and its arity is 3 — ⛔ **the flag is not a
 * parameter of it at all.**
 *
 * ## Zero or two → `unknown`, ⛔ which the wire step turns into an OMISSION
 *
 * Exactly one match names the agent. Two dialects can be pointed at one
 * directory by environment (`CLAUDE_CONFIG_DIR` and `CODEX_HOME` are both
 * operator-set and both sides resolve through `realpath`), and a path inside two
 * roots is a path whose producer is not known. `unknown` is D164 §3's honest
 * label for exactly that.
 *
 * ⛔ **It is not, however, what goes on the wire.** `buildIngestHeaders` OMITS
 * `x-agent` for this answer, because the server treats an absent header and a
 * present `unknown` as different facts: absent is *"nothing to say"* and leaves
 * a stream's pinned agent alone, while a present `unknown` resolves and
 * DISAGREES with any non-`unknown` pin — which drops the buffered tail and sheds
 * the in-flight turn. Selecting `unknown` here is therefore a decision to say
 * nothing, not a value to assert. `post.ts` carries the full argument.
 *
 * ⚠ **The zero-match arm has NO CLIENT CALLER on the hook path**, said plainly
 * rather than left to be assumed (`feedback_unexercisable_branch_not_verified`):
 * `isInsideAny(transcriptRoots(...))` refuses everything outside the union
 * before a delta is ever built. It is a second independent line, and
 * `test/agent-registry.test.ts` exercises it by calling this function directly.
 */
export function agentForTranscript(home, env, transcriptPath) {
    const matches = DIALECTS.filter((dialect) => isInside(dialect.transcriptRoot(home, env), transcriptPath));
    return matches.length === 1 ? matches[0].id : UNKNOWN_AGENT_ID;
}
/**
 * ⛔ **WHICH AGENT, AND WHICH OF ITS SESSIONS, MADE THIS COMMIT — read from the commit's environment, and from the process tree only when the environment cannot say.**
 *
 * Every dialect is asked for two kinds of evidence: its session id (`sessionIdFromEnv`) and its marker (`markedInEnv`); a dialect with either is EVIDENCED.
 *
 *   - NO dialect evidenced → `{agent: null, sessionId: null}`: the ladder runs as it always did for a commit with no id (`sole_live_session` for one live session, D5).
 *   - ONE dialect evidenced → that agent and its id (or no id): no walk, no spawn. A commit with only a Claude Code id is exactly today's.
 *   - TWO OR MORE evidenced (D4: two ids; D9: an id of one and a MARKER of another) → the process tree decides (`ancestry`, called here and only here): the NEAREST ancestor
 *     whose executable an EVIDENCED dialect claims is the agent that ran `git`.
 *       · it has an id in the environment → that id;
 *       · it has no id → a no-id commit of that agent: an id inherited from the OUTER agent is IGNORED, never used;
 *       · no ancestor is claimed, or the listing is unavailable or out of bounds → `walk_failed`.
 *
 * ⛔ **THE PRECEDENCE LIVES HERE AND NOWHERE ELSE.** `post-commit`, `post-rewrite` and `backfill` used to decide "whose id" in three places; they ask this.
 * Before it, only the default dialect (Claude Code) was asked, so Codex launched from a Claude Code shell was filed under the OUTER session: a wrong, PERMANENT edge
 * (cr071) whenever that session was live in the clone (T0 X2).
 *
 * `ancestry` is a thunk so the one-agent and no-agent paths spawn nothing. It returns executable names nearest-first, or `null` (could not tell).
 * Pure given its inputs; never throws.
 */
/**
 * Whether what this agent does to a repository's commits now is filed under none of its sessions: it needs an id and there is none (`commitNeedsId`), or it
 * says so itself (`refusesCommits`). Asked for a commit and for a rewrite: a line of either in a session's spool brings the repository into that session.
 */
export function creditsNobody(home, env, by) {
    if (by.agent === null)
        return false;
    const dialect = dialectFor(by.agent);
    return by.sessionId === null ? dialect.commitNeedsId : dialect.refusesCommits?.(home, env, by.sessionId) === true;
}
export function committingSession(env, ancestry) {
    try {
        const evidenced = DIALECTS.filter((dialect) => dialect.sessionIdFromEnv(env) !== null || dialect.markedInEnv(env));
        if (evidenced.length === 0)
            return { kind: "agent", agent: null, sessionId: null };
        if (evidenced.length === 1)
            return { kind: "agent", agent: evidenced[0].id, sessionId: evidenced[0].sessionIdFromEnv(env) };
        const names = ancestry();
        if (names === null)
            return { kind: "walk_failed" };
        for (const comm of names) {
            const name = executableName(comm);
            const nearest = evidenced.find((dialect) => dialect.claimsProcess(name));
            if (nearest !== undefined)
                return { kind: "agent", agent: nearest.id, sessionId: nearest.sessionIdFromEnv(env) };
        }
        return { kind: "walk_failed" };
    }
    catch {
        return { kind: "walk_failed" };
    }
}
/**
 * Which agent is running this command, for a person's or an agent's own command line rather than a commit: the one whose evidence is in the
 * environment, else the nearest one in the process tree. `null`: none is. `"unknown"`: the process tree could not be read, so nobody can say.
 */
export function runningAgent(env, ancestry) {
    const found = committingSession(env, ancestry);
    if (found.kind === "walk_failed")
        return "unknown";
    if (found.agent !== null)
        return found.agent;
    const names = ancestry();
    if (names === null)
        return "unknown";
    for (const name of names.map(executableName)) {
        const claimed = DIALECTS.find((dialect) => dialect.claimsProcess(name));
        if (claimed !== undefined)
            return claimed.id;
    }
    return null;
}
//# sourceMappingURL=registry.js.map