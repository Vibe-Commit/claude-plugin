/**
 * Registering capture with every agent on this machine — `CR-195`/U4b, D205.
 *
 * ⛔ **THIS IS THE FILE `/install` HAS BEEN DESCRIBING SINCE BEFORE IT EXISTED.**
 * `app/install/page.tsx` told users that `vibecommit connect` *"wires Claude Code
 * hooks on Stop, PreCompact and SessionEnd"*. It did not: `connect` wrote GIT
 * hooks only, and nothing in `src/` ever wrote `settings.json`. The three events
 * were registered in exactly one place — `claude-plugin/hooks/hooks.json` — so
 * the npm path gave a user no session capture at all, silently, while the page
 * said otherwise.
 *
 * ## What is written, and what decides it
 *
 * Everything below is DERIVED from the registry rather than restated here:
 *
 *   - **which file** — `dialect.hookConfig.path(home, env)`, honouring
 *     `CLAUDE_CONFIG_DIR` and `CODEX_HOME` because those products honour them;
 *   - **which document shape** — `dialect.hookConfig.shape`, two shapes across
 *     three agents (Cursor's is its own);
 *   - **which event names** — `dialect.eventNames`, camelCase for Cursor;
 *   - **which timeouts** — `dialect.events[event].registeredTimeoutMs`, so the
 *     number written into an agent's config and the number this client checks
 *     its own watchdog against cannot drift apart.
 *
 * ⚠ That last one matters more than it looks. `EventBudget` requires
 * `clientBudgetMs < registeredTimeoutMs`, and until this file existed the
 * "registered" half was a MIRROR of a JSON file hand-maintained in another
 * repository — `test/agent-registry.test.ts` says so, and says a drift in it is
 * invisible from here. For the three files this writes, the mirror becomes the
 * source.
 *
 * ## ⛔ Only agents that are actually here
 *
 * A config is written only when the directory that would contain it already
 * exists. Creating `~/.cursor/hooks.json` on a machine with no Cursor is not
 * harmless: it is a file the user never asked for, in a tool they do not run,
 * that a future Cursor install would silently inherit. ⚠ The directory — never
 * the config file — is the evidence, because the file's absence is the ordinary
 * first-install case and is exactly what this function is for.
 */
import { accessSync, constants, existsSync } from "node:fs";
import { dirname } from "node:path";
import { hasRegistration, hookCommand, mergeHookDocument, readAgentConfig, registrationStale, stampCommand, clearAgentHooks, writeAgentHooks, } from "./agent_hooks.js";
import { DIALECTS } from "./agents/registry.js";
import { HOOK_EVENTS } from "./agents/types.js";
import { piAgentDir } from "./paths.js";
import { CURSOR_STAMP_EVENT, CURSOR_STAMP_MATCHERS, CURSOR_STAMP_REGISTERED_TIMEOUT_MS } from "./hooks/cursor_stamp.js";
import { STAMP_EVENT, STAMP_REGISTERED_TIMEOUT_MS, STAMPED_TOOL_NAMES } from "./hooks/stamp.js";
/**
 * Every event this client registers, in one agent's own vocabulary: the lifecycle events for every agent, and what tells a history search
 * which session it comes from. In Claude Code that is the caller-session stamp (`hooks/stamp.ts`), one `PreToolUse` entry per stamped tool
 * name with that exact name as its matcher. In Cursor two `beforeMCPExecution` entries leave a note for `vibecommit mcp`
 * (`hooks/cursor_stamp.ts`). Codex and Antigravity need none: each names its session in the call's `_meta` (`mcp/bridge.ts`).
 */
export function registrationsFor(dialect, binPath) {
    const lifecycle = HOOK_EVENTS.flatMap((event) => {
        const name = dialect.eventNames[event];
        return name === null ? [] : [{ event, name }];
    }).map(({ event, name }) => ({
        event: name,
        command: hookCommand(binPath, dialect.id),
        // ⛔ SECONDS, from the registry's milliseconds. Every one of the three
        // configs takes seconds; `EventBudget` is in milliseconds because the
        // client's own watchdog is. For Codex this lands `SessionEnd` on 3 s, which
        // is exactly the cap Codex clamps to whatever we ask for — measured, so the
        // number we write is the number that takes effect.
        timeoutSec: Math.max(1, Math.round(dialect.events[event].registeredTimeoutMs / 1000)),
    }));
    if (dialect.id === "cursor") {
        const stamp = { event: CURSOR_STAMP_EVENT, command: stampCommand(binPath, "cursor"), timeoutSec: CURSOR_STAMP_REGISTERED_TIMEOUT_MS / 1000 };
        return [...lifecycle, ...CURSOR_STAMP_MATCHERS.map((matcher) => ({ ...stamp, matcher }))];
    }
    if (dialect.id !== "claude-code")
        return lifecycle;
    const stamp = STAMPED_TOOL_NAMES.map((tool) => ({
        event: STAMP_EVENT,
        matcher: tool,
        command: stampCommand(binPath),
        timeoutSec: Math.max(1, Math.round(STAMP_REGISTERED_TIMEOUT_MS / 1000)),
    }));
    return [...lifecycle, ...stamp];
}
/** Is this agent on the machine at all? The DIRECTORY, never the config file. Pi's add-on lies one folder deeper, in one that Pi doesn't make itself. */
export function agentPresent(dialect, home, env) {
    return existsSync(dialect.id === "pi" ? piAgentDir(home, env) : dirname(dialect.hookConfig.path(home, env)));
}
/**
 * Register capture with every agent present on this machine.
 *
 * ⚠ **Never throws and never partially aborts.** Each agent is independent: a
 * refusal to overwrite one unparseable `settings.json` must not stop the other
 * two being wired, and the caller reports all three. That is the same shape
 * `installCaptureHooks` uses for its two git hooks and the same reason —
 * a per-target verdict is the only honest answer when the targets are unrelated.
 */
export function installAgentHooks(home, env, binPath, 
/** Every agent on this machine when left out. */
only) {
    return DIALECTS.filter(({ id }) => only === undefined || only.includes(id)).map((dialect) => {
        const path = dialect.hookConfig.path(home, env);
        if (!agentPresent(dialect, home, env)) {
            return { agentId: dialect.id, path, install: null };
        }
        return {
            agentId: dialect.id,
            path,
            install: writeAgentHooks(path, dialect.hookConfig.shape, registrationsFor(dialect, binPath)),
        };
    });
}
/** Take capture out of every agent on this computer. The Claude Code plugin's hooks are the plugin's own. */
export function removeAgentHooks(home, env) {
    // Any copy of this client counts, by the two names one is started by.
    return DIALECTS.flatMap((dialect) => {
        const path = dialect.hookConfig.path(home, env);
        return clearAgentHooks(path, dialect.hookConfig.shape, ["vibecommit", "index.js"].flatMap((program) => registrationsFor(dialect, program))) ? [] : [path];
    });
}
/** The verdict for every agent that is on this machine (`agentPresent`). An agent that is not here has no verdict. */
export function agentHookVerdicts(home, env, binPath) {
    return DIALECTS.filter((dialect) => agentPresent(dialect, home, env)).map((dialect) => verdictFor(dialect, home, env, binPath));
}
function verdictFor(dialect, home, env, binPath) {
    const path = dialect.hookConfig.path(home, env);
    const shape = dialect.hookConfig.shape;
    const registrations = registrationsFor(dialect, binPath);
    const read = readAgentConfig(path);
    if (read.kind === "refused")
        return { kind: "refused", agentId: dialect.id, path, why: read.why };
    const raw = read.kind === "ok" ? read.raw : null;
    const merged = mergeHookDocument(raw, shape, registrations, existsSync);
    if (merged.kind === "refused")
        return { kind: "refused", agentId: dialect.id, path, why: merged.why };
    const held = registrations.filter((registration) => hasRegistration(raw, shape, registration)).length;
    return {
        kind: "readable",
        agentId: dialect.id,
        path,
        ours: held === 0 ? "none" : held === registrations.length ? "all" : "some",
        stale: registrations.some((registration) => registrationStale(raw, shape, registration)),
        unwritable: unwritableDir(dirname(read.target)),
    };
}
/**
 * The directory itself when a write into it would fail, else `null`. The temp file and the rename live there (`writeAgentHooks`). Pi's folder for add-ons
 * may not exist yet: then the one it will be made in counts.
 */
function unwritableDir(folder) {
    const dir = existsSync(folder) ? folder : dirname(folder);
    try {
        accessSync(dir, constants.W_OK | constants.X_OK);
        return null;
    }
    catch {
        return dir;
    }
}
//# sourceMappingURL=agent_install.js.map