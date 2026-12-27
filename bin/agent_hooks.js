/**
 * Registering our hook in an AGENT's own config — `CR-195`, D205.
 *
 * ⛔ **THIS IS NOT `install.ts`'s CHAINING, AND THE DIFFERENCE IS THE CONTAINER,
 * NOT THE RULE.** The rule is the same one D154 settled for git hooks — *never
 * clobber; whatever was there keeps working*. The MECHANISM cannot be the same:
 *
 *   - `.git/hooks/post-commit` is a **single-slot executable file**. One path,
 *     one script, no way for two owners to coexist — so `writeHook` renames the
 *     incumbent aside and invokes it explicitly. That is the only move available.
 *   - `~/.claude/settings.json` is a **multi-slot document**, and `hooks.Stop`
 *     is an ARRAY that already expresses coexistence natively.
 *
 * ⛔ **So renaming here would be catastrophic rather than conservative.** That
 * file holds the user's model, permissions, enabled plugins, marketplaces and
 * theme; moving it aside to write our own would delete all of it, and on a
 * machine with an existing `Stop` hook it would fire on the very first
 * `connect`. The faithful translation of *never clobber* into this container is
 * **append into the array and leave every other byte alone**.
 *
 * ## The three rules, and what each one is defending against
 *
 *   1. **APPEND, never replace.** A foreign entry is never removed, rewritten or
 *      reordered. Ours goes last.
 *   2. **IDEMPOTENT — by the marker when it survives, and by OUR EXACT COMMAND
 *      when it does not.** JSON has nowhere to put a comment, so ours carries
 *      `_vibecommit`. Without an identity, `connect` run twice appends twice and
 *      the hook fires twice per event — two processes racing on one session
 *      state file. ⚠ The marker field is TOLERATED by all three readers, and
 *      that is measured rather than assumed: Codex parses and clamps with the
 *      field present on the inner and outer object alike, and Cursor's validator
 *      checks only known members (`HWu`/`jWu`/`$Wu` in its bundle).
 *
 *      ⛔ **BUT TOLERATED ON READ IS NOT KEPT ON WRITE — `CR-224`, `TODOS[138]`.**
 *      Claude Code's own settings writer STRIPS unknown keys from hook entries
 *      the next time it saves `settings.json` for any reason. MEASURED against
 *      Claude Code 2.1.285 with a throwaway `CLAUDE_CONFIG_DIR`: an entry
 *      carrying `_vibecommit`, a second foreign key on the entry and a third on
 *      the inner hook went through `claude plugin marketplace add` (which writes
 *      `extraKnownMarketplaces`) and came back with ALL THREE gone — while an
 *      unknown TOP-LEVEL key survived, so it is the hooks schema that strips,
 *      not the file writer wholesale. So on the one machine that matters most the
 *      marker is gone by the second `connect`, and a marker-only identity
 *      appended a duplicate every run. See `isOurs` for what replaced it.
 *   3. ⛔ **REFUSE on unparseable, never overwrite.** A file we could not read is
 *      a file whose contents we cannot preserve. Overwriting it would be the
 *      destructive outcome wearing a success message — the exact defect class
 *      this whole unit exists to delete. Fail-closed, the same direction as
 *      `install.ts`'s `core.hooksPath` refusal.
 *
 * ## ⛔ TWO DOCUMENT SHAPES, MEASURED — they are NOT interchangeable
 *
 * The brief recorded all three agents as "identical to Claude Code". That is
 * true of the STDIN payload and false of the CONFIG document:
 *
 * | | `claude` shape | `cursor` shape |
 * |---|---|---|
 * | used by | Claude Code, Codex CLI | Cursor |
 * | top-level `version` | absent | ⛔ REQUIRED positive integer |
 * | entry | `[{ hooks: [{ type, command, timeout }] }]` | ⛔ flat `[{ command, timeout }]` |
 * | unknown event key | ignored | ⛔ validation ERROR |
 *
 * Cursor's is read out of its shipped bundle (`parseAndValidateHooksConfig` →
 * `M6s` → `zWu` → `HWu`), which rejects a document with no numeric `version`
 * outright. Codex's is MEASURED: a probe wrote the `claude` shape to a throwaway
 * `CODEX_HOME` and Codex parsed it, recognised the event and clamped the
 * timeout — which it could only do having read the inner entry.
 *
 * Antigravity's is a third (`NAMED_HOOK`): measured with `agy` 1.6.3, which ran the flat entries under a hook of any name, in seconds.
 *
 * Pi's is no document at all: one whole file of ours (`agents/pi_addon.ts`). Its first line says so, and a file without that line is never written over.
 *
 * ⚠ **Writing the wrong shape does not error.** It produces a file that parses,
 * registers nothing, and reports success — the same matches-nothing failure as
 * an unrecognised event name, relocated to the document level.
 */
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { piAddon, piAddonProgram } from "./agents/pi_addon.js";
/**
 * What marks an entry as ours — the FAST PATH, not the whole identity.
 *
 * ⚠ **A FIELD, never a substring of the command.** A substring match would claim
 * a user's own hook that happens to mention this product. ⛔ But a field is only
 * as durable as the host lets it be, and Claude Code's writer drops it (rule 2
 * above, measured). So an entry WITHOUT the marker is still ours when its
 * command is one we could have written — see `isOurs`, which anchors on the
 * WHOLE command string and never on part of it.
 */
export const AGENT_HOOK_MARKER = "vibecommit-capture-hook v1";
/** The field carrying it. Leading underscore: a hint that it is not the agent's. */
const MARKER_KEY = "_vibecommit";
/**
 * Antigravity's file is a set of NAMED hooks, `{"<name>": {"<Event>": [{type, command, timeout}]}}`, with no `hooks` key. Everything of ours sits under
 * one name, so no other hook is ever touched, and the entries carry no marker: the name and the anchored command say whose they are.
 */
const NAMED_HOOK = "vibecommit";
/** The key of the document that holds our events. */
const containerOf = (shape) => (shape === "antigravity" ? NAMED_HOOK : "hooks");
/** Our events' entries in a parsed document, or `undefined`. */
function entriesIn(doc, shape, event) {
    const container = isRecord(doc) ? doc[containerOf(shape)] : undefined;
    return isRecord(container) ? container[event] : undefined;
}
/**
 * Why a hook that already has our name in Antigravity's file is left alone, or `null` when it is one this client wrote. ⛔ The name is not proof: a
 * person can have called their own hook that. And one they turned off stays off.
 */
function namedHookRefusal(hook) {
    const { enabled, ...events } = hook;
    if (enabled === false)
        return `its \`${NAMED_HOOK}\` hook is turned off (\`"enabled": false\`)`;
    const written = (entry) => isRecord(entry) && hasOnlyKeys(entry, ["type", "command", "timeout"]) && typeof entry.command === "string" && parseOurCommand(entry.command)?.verb === "hook --agent=antigravity";
    const ours = Object.values(events).every((entries) => Array.isArray(entries) && entries.every(written));
    return ours ? null : `it already has a hook named \`${NAMED_HOOK}\` that VibeCommit didn't write`;
}
/** The `version` we mint when CREATING a `cursor` document. */
const CURSOR_CONFIG_VERSION = 1;
/**
 * The command an agent's config invokes.
 *
 * ⛔ **`hook` LEADS, AND THE FLAG NEVER DOES.** `invocationMode` returns `"hook"`
 * only when `argv[0] === "hook"`, so a registered command whose first argument
 * is `--agent=` runs the binary INTERACTIVELY — inside a hook, printing to a
 * stream the agent reads back into the user's turn. `registry.ts` names this as
 * the trap the wave was most likely to ship, and `test/agent-registry.test.ts`
 * holds both arms.
 *
 * ⚠ **The flag is passed explicitly for every agent, Claude Code included**,
 * even though `DEFAULT_AGENT_ID` makes it redundant there. A config that names
 * its own agent is self-describing, and — since Cursor reads Claude Code's
 * settings and maps them onto its own events — it is the only thing that tells
 * the two invocations apart when both fire.
 *
 * ⚠ **It lives HERE, beside its own inverse (`HOOK_COMMAND`), since `CR-224`.**
 * The merge below recognises our entry by this exact shape once the host has
 * stripped the marker, so the builder and the recogniser are one grammar and
 * must not be able to drift apart across two files.
 */
export function hookCommand(binPath, agentId) {
    return `${quote(binPath)} hook --agent=${agentId}`;
}
/** Double-quote for the shells these configs are read by. */
function quote(value) {
    return `"${value.replace(/(["\\$`])/g, "\\$1")}"`;
}
/**
 * ⛔ `hookCommand`'s output, recognised — ANCHORED AT BOTH ENDS.
 *
 * The quoted path is `quote`'s grammar exactly: any character except the four it
 * escapes, or one of those four behind a backslash. `^…$` is the whole point:
 * `time "<ours>" hook --agent=x`, `"<ours>" hook --agent=x && echo done` and
 * `echo "<ours>" hook --agent=x` are all the USER's commands, and a pattern
 * without both anchors would claim them.
 */
const HOOK_COMMAND = /^"((?:[^"\\$`]|\\["\\$`])*)" hook --agent=([a-z][a-z0-9-]*)$/;
/**
 * The command Claude Code's `PreToolUse` stamp entries run (`hooks/stamp.ts`): the hidden `stamp` verb, which `index.ts` dispatches
 * before the `hook` branch. No `--agent=` flag there, as it was before Cursor had a stamp of its own (`hooks/cursor_stamp.ts`).
 */
export function stampCommand(binPath, agent = "claude-code") {
    return `${quote(binPath)} stamp${agent === "cursor" ? " --agent=cursor" : ""}`;
}
/** `stampCommand`'s output, recognised, anchored at both ends for the same reason as `HOOK_COMMAND`. */
const STAMP_COMMAND = /^"((?:[^"\\$`]|\\["\\$`])*)" (stamp(?: --agent=cursor)?)$/;
/**
 * `hookCommand` or `stampCommand`, inverted. `null` for anything neither could have produced. `verb` is everything after the binary
 * (`hook --agent=<id>`, `stamp` or `stamp --agent=cursor`), so two commands run the same thing exactly when their verbs are equal.
 */
function parseOurCommand(command) {
    const hook = HOOK_COMMAND.exec(command);
    if (hook !== null)
        return { binPath: unquote(hook[1]), verb: `hook --agent=${hook[2]}` };
    const stamp = STAMP_COMMAND.exec(command);
    if (stamp !== null)
        return { binPath: unquote(stamp[1]), verb: stamp[2] };
    return null;
}
function unquote(quoted) {
    return quoted.replace(/\\(["\\$`])/g, "$1");
}
/** Pi's add-on is ours or it is not: there is nothing to merge. A file VibeCommit didn't write stays as it is, also an empty one. */
function wholeFile(raw, registrations) {
    const there = raw !== null;
    if (there && piAddonProgram(raw) === null)
        return { kind: "refused", why: "VibeCommit didn't write it" };
    const events = registrations.map((registration) => registration.event);
    const program = parseOurCommand(registrations[0]?.command ?? "")?.binPath ?? "";
    return { kind: "merged", text: piAddon(program), added: there ? [] : events, updated: there ? events : [], foreign: 0 };
}
/**
 * ⛔ **THE WHOLE MERGE, AS A PURE FUNCTION ON TEXT.**
 *
 * `raw` is the file's current contents, or `null` when it does not exist. No fs,
 * no `home`, no clock — so the semantics that matter can be driven by a test
 * without a temp directory, and the writer below is left with nothing but I/O.
 * That split is deliberate: every rule in the module docblock is a property of
 * this function, and none of them needs a real `~/.claude` to check.
 */
export function mergeHookDocument(raw, shape, registrations, 
/**
 * Does the binary an existing entry points at still exist? Consulted ONLY by
 * the moved-directory arm of `commandIsOurs` (`TODOS[144]`). ⚠ The default
 * answers "yes" — the direction in which a doubt leaves a WORKING hook alone
 * and costs at most a duplicate. `writeAgentHooks` passes `existsSync`.
 */
binaryExists = () => true) {
    if (shape === "pi")
        return wholeFile(raw, registrations);
    let doc;
    if (raw === null || raw.trim() === "") {
        doc = {};
    }
    else {
        let parsed;
        try {
            parsed = JSON.parse(raw);
        }
        catch (error) {
            // ⛔ RULE 3. We hold the user's settings in our hands here; a parse we do
            // not understand is not permission to replace them.
            // FD5 (review 2): never the parser's own message. On current Node it can quote part of the file, and this file can hold
            // secrets (`env`). Only the place is kept: V8's LAST ` at position N` (the message may quote the file first), turned into a
            // line and column of `raw` (review 3). No parentheses, because the caller already wraps the why in them.
            const found = error instanceof Error ? [...error.message.matchAll(/ at position (\d+)/g)] : [];
            const offset = found.length > 0 ? Number(found[found.length - 1][1]) : Number.NaN;
            let where = "";
            if (Number.isInteger(offset) && offset >= 0 && offset <= raw.length) {
                const before = raw.slice(0, offset);
                where = ` at line ${before.split("\n").length}, column ${offset - before.lastIndexOf("\n")}`;
            }
            return { kind: "refused", why: `it is not valid JSON${where}` };
        }
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
            return { kind: "refused", why: "the document is not a JSON object" };
        }
        doc = { ...parsed };
    }
    // ⛔ MINTED ONLY ON CREATE. An existing `version` is the user's (or another
    // tool's) and is left exactly as found — bumping someone else's schema version
    // is the same class of act as renaming their settings file, in a smaller hat.
    if (shape === "cursor" && doc.version === undefined) {
        doc.version = CURSOR_CONFIG_VERSION;
    }
    const container = containerOf(shape);
    const existingHooks = doc[container];
    if (existingHooks !== undefined) {
        if (!isRecord(existingHooks)) {
            // Present and not an object: we cannot merge into it without destroying it.
            return { kind: "refused", why: `\`${container}\` is present but is not an object` };
        }
        const why = shape === "antigravity" ? namedHookRefusal(existingHooks) : null;
        if (why !== null)
            return { kind: "refused", why };
    }
    const hooks = {
        ...(existingHooks ?? {}),
    };
    const added = [];
    const updated = [];
    for (const registration of registrations) {
        const current = hooks[registration.event];
        if (current !== undefined && !Array.isArray(current)) {
            return {
                kind: "refused",
                why: `\`${container}.${registration.event}\` is present but is not an array`,
            };
        }
        const entries = [...(current ?? [])];
        const ours = entryFor(shape, registration);
        const mine = (entry) => isOurs(entry, shape, registration, binaryExists);
        const at = entries.findIndex(mine);
        if (at >= 0) {
            // ⛔ REFRESH IN PLACE, and the position is kept. The binary path moves on
            // every reinstall, so this arm is the ordinary one on a re-`connect` — and
            // appending instead would grow the array without bound.
            entries[at] = ours;
            // ⛔ AND EVERY OTHER COPY OF OURS GOES (`CR-224`). A machine that ran a
            // marker-only `connect` N times after its host stripped the marker holds N
            // copies, each spawning a process on every event. Refreshing only the first
            // would leave N-1 of them firing forever; a re-run has to CONVERGE to one.
            // Only entries `isOurs` claims are removed — rule 1 is about foreign ones,
            // and the claim is anchored on the whole command, so this cannot reach one.
            for (let i = entries.length - 1; i > at; i -= 1) {
                if (mine(entries[i]))
                    entries.splice(i, 1);
            }
            updated.push(registration.event);
        }
        else {
            entries.push(ours);
            added.push(registration.event);
        }
        hooks[registration.event] = entries;
    }
    // Counted per EVENT, against every registration of that event: the six stamp entries share `PreToolUse`, and counting per
    // registration would report each one's five siblings as foreign.
    let foreign = 0;
    for (const event of new Set(registrations.map((registration) => registration.event))) {
        const own = registrations.filter((registration) => registration.event === event);
        foreign += hooks[event].filter((entry) => !own.some((registration) => isOurs(entry, shape, registration, binaryExists))).length;
    }
    doc[container] = hooks;
    return { kind: "merged", text: `${JSON.stringify(doc, null, 2)}\n`, added, updated, foreign };
}
/** The document without our entries, and without a list that held only them. Null: nothing of ours is in it, or it can't be read, and it stays as it is. */
export function withoutOurHooks(raw, shape, registrations) {
    let doc;
    try {
        doc = JSON.parse(raw);
    }
    catch {
        return null;
    }
    const container = containerOf(shape);
    if (!isRecord(doc) || !isRecord(doc[container]))
        return null;
    const hooks = { ...doc[container] };
    let found = false;
    for (const registration of registrations) {
        const entries = hooks[registration.event];
        if (!Array.isArray(entries))
            continue;
        const left = entries.filter((entry) => !isOurs(entry, shape, registration, () => false));
        if (left.length === entries.length)
            continue;
        found = true;
        if (left.length === 0)
            delete hooks[registration.event];
        else
            hooks[registration.event] = left;
    }
    if (!found)
        return null;
    const { [container]: _hooks, ...rest } = doc;
    return `${JSON.stringify(Object.keys(hooks).length === 0 ? rest : { ...doc, [container]: hooks }, null, 2)}\n`;
}
/** Take our entries out of an agent's file. False when they are still in it. */
export function clearAgentHooks(path, shape, registrations) {
    const read = readAgentConfig(path);
    if (read.kind !== "ok")
        return read.kind === "absent";
    try {
        if (shape === "pi") {
            if (piAddonProgram(read.raw) !== null)
                rmSync(read.target);
            return true;
        }
        const text = withoutOurHooks(read.raw, shape, registrations);
        if (text !== null)
            writeFileAtomic(read.target, text, statSync(read.target).mode & 0o777);
        return true;
    }
    catch {
        return false;
    }
}
/**
 * Ours? ⛔ **By the marker, or by being EXACTLY an entry we could have written.**
 *
 * The marker is the fast path and is enough on its own — it is the only field
 * nothing but this module writes. Without it (`CR-224`: Claude Code's writer
 * strips it), an entry is ours only when ALL of these hold:
 *
 *   1. **Its keys are ours and nobody else's.** `{ hooks: [one hook] }` for the
 *      `claude` shape (plus `matcher` for a stamp registration), `{ command, timeout }`
 *      for `cursor`, and the one inner hook carries only `type`/`command`/`timeout`.
 *      A `matcher` we did not write, a second inner hook or any other key means
 *      someone EDITED it, and refreshing it would silently delete their edit.
 *   2. **Its command is ours** — see `commandIsOurs`.
 *
 * ⛔ **THE MATCHER IS COMPARED FIRST, ON THE MARKER PATH TOO.** The six stamp
 * registrations share one `PreToolUse` array and one command, and differ only in
 * their matcher. Without it each would claim the other five as its own copies,
 * and the converge loop in `mergeHookDocument` would delete five of them.
 *
 * ⚠ **THE FAILURE DIRECTION IS DELIBERATE.** A false "not ours" costs one
 * duplicate entry, which the worker's no-op replay of a duplicate firing (U6) already turns into a
 * single capture. A false "ours" overwrites a user's hook — the one outcome this
 * module exists to make impossible. Every doubt resolves to "not ours".
 */
function isOurs(entry, shape, registration, binaryExists) {
    if (!isRecord(entry))
        return false;
    if (entry.matcher !== registration.matcher)
        return false;
    if (entry[MARKER_KEY] === AGENT_HOOK_MARKER)
        return true;
    if (shape === "antigravity") {
        return hasOnlyKeys(entry, ["type", "command", "timeout"]) && typeof entry.command === "string" && commandIsOurs(entry.command, registration.command, binaryExists);
    }
    if (shape === "cursor") {
        return (hasOnlyKeys(entry, registration.matcher === undefined ? ["command", "timeout"] : ["matcher", "command", "timeout"]) &&
            typeof entry.command === "string" &&
            commandIsOurs(entry.command, registration.command, binaryExists));
    }
    const keys = registration.matcher === undefined ? ["hooks"] : ["matcher", "hooks"];
    if (!hasOnlyKeys(entry, keys) || !Array.isArray(entry.hooks) || entry.hooks.length !== 1) {
        return false;
    }
    const inner = entry.hooks[0];
    return (isRecord(inner) &&
        hasOnlyKeys(inner, ["type", "command", "timeout"]) &&
        inner.type === "command" &&
        typeof inner.command === "string" &&
        commandIsOurs(inner.command, registration.command, binaryExists));
}
/**
 * Is one of OUR entries registered for this event in `raw`? Read-only, for `status` (0.7.0): a 0.6.x machine has
 * `Stop`, `PreCompact` and `SessionEnd` but no `SessionStart`, and `npm i -g` alone never adds one.
 *
 * Unparseable, absent or the wrong shape all answer false — "not registered" is the honest reading of a file
 * this client cannot use, and `connect` is the verb that explains a refusal.
 */
export function hasRegistration(raw, shape, registration, binaryExists = existsSync) {
    if (raw === null)
        return false;
    // whole, and as this version writes it, for whatever program it starts
    if (shape === "pi")
        return raw === piAddon(piAddonProgram(raw) ?? "");
    let doc;
    try {
        doc = JSON.parse(raw);
    }
    catch {
        return false;
    }
    const entries = entriesIn(doc, shape, registration.event);
    return Array.isArray(entries) && entries.some((e) => isOurs(e, shape, registration, binaryExists));
}
/**
 * Is one of OUR entries for this event one whose binary no longer exists and is not the one this client is? (CR-PRB T9a, the
 * stale arm of `setup_state.ts`'s repair (c).) Read-only, like `hasRegistration`, and it uses the same `isOurs` rule, so a
 * stale entry is by definition one `hasRegistration` already counts as ours.
 *
 * Unparseable, absent or the wrong shape all answer false.
 */
export function registrationStale(raw, shape, registration, binaryExists = existsSync) {
    if (raw === null)
        return false;
    const mine = parseOurCommand(registration.command);
    if (shape === "pi") {
        const theirs = piAddonProgram(raw) ?? "";
        return theirs !== "" && theirs !== mine?.binPath && !binaryExists(theirs);
    }
    let doc;
    try {
        doc = JSON.parse(raw);
    }
    catch {
        return false;
    }
    const entries = entriesIn(doc, shape, registration.event);
    if (!Array.isArray(entries) || mine === null)
        return false;
    return entries.some((entry) => {
        if (!isOurs(entry, shape, registration, binaryExists))
            return false;
        const command = commandOf(entry, shape);
        const theirs = command === null ? null : parseOurCommand(command);
        return theirs !== null && theirs.binPath !== mine.binPath && !binaryExists(theirs.binPath);
    });
}
/** The command an entry runs, in either document shape. `null` for a marker-only entry that carries none. */
function commandOf(entry, shape) {
    if (!isRecord(entry))
        return null;
    if (shape !== "claude")
        return typeof entry.command === "string" ? entry.command : null;
    if (!Array.isArray(entry.hooks))
        return null;
    const inner = entry.hooks[0];
    return isRecord(inner) && typeof inner.command === "string" ? inner.command : null;
}
/**
 * ⛔ **THE WHOLE STRING, NEVER A SUBSTRING — the trap `TODOS[138]` names.**
 *
 * Two arms, and only two:
 *
 *   - **Identical** to the command we are about to write. The ordinary re-run.
 *   - **`hookCommand`'s or `stampCommand`'s exact shape with only the binary's
 *     DIRECTORY changed.** This is the reinstall — an nvm switch or a new npm
 *     prefix moves `<prefix>/bin/vibecommit`, the command text moves with it, and
 *     an identical-only rule would append a second entry beside one that now
 *     points at a binary that may not exist (so fails on every event). Both
 *     sides must parse as the whole `"<path>" hook --agent=<id>` (or
 *     `"<path>" stamp`) grammar, run the SAME verb — for `hook`, the same agent
 *     (Cursor reads Claude Code's config, so the `--agent=` tail is what tells
 *     the two apart) — and end in the SAME binary name. What a foreign tool
 *     would need to be claimed is our exact argv AND a binary with our name —
 *     which is our binary.
 *
 * ⚠ Invoking the same install by a different NAME (`…/bin/vibecommit` vs
 * `…/dist/index.js`) is not matched and leaves one duplicate. That is the safe
 * direction (see `isOurs`), and `index.js` is too generic a name to claim on.
 *
 * ⛔ **AND THE MOVED-DIRECTORY ARM CLAIMS ONLY A DEAD PATH (`TODOS[144]`).** A
 * claimed entry is REPLACED, so this arm decides which binary the user's hooks
 * run. Claiming a LIVE one hands the hook to whatever binary ran `connect` —
 * and a throwaway install (`npx`, a temp prefix, a test harness's artifacts
 * dir) is exactly that: Gate A repointed a machine's working capture at a
 * directory about to be deleted, after which every hook fails quietly and
 * capture stops. Without this arm the same run appends a second entry and the
 * working one keeps firing (a duplicate firing replays as a no-op, so it is one capture). So: a moved
 * path is claimed only when the binary it names is GONE — the reinstall this
 * arm exists for (an uninstalled prefix, a removed nvm version) — and a live
 * one is left alone. ⚠ Cost, accepted: two live installs leave two entries
 * until one is removed; a duplicate is the safe failure, a hijack is not.
 */
function commandIsOurs(candidate, ours, binaryExists) {
    if (candidate === ours)
        return true;
    const theirs = parseOurCommand(candidate);
    const mine = parseOurCommand(ours);
    if (theirs === null || mine === null)
        return false;
    return (theirs.verb === mine.verb &&
        basename(theirs.binPath) === basename(mine.binPath) &&
        !binaryExists(theirs.binPath));
}
function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}
function hasOnlyKeys(value, allowed) {
    return Object.keys(value).every((key) => allowed.includes(key));
}
/** Our entry, in the shape that agent's reader actually validates. */
function entryFor(shape, registration) {
    if (shape === "antigravity")
        return { type: "command", command: registration.command, timeout: registration.timeoutSec };
    if (shape === "cursor") {
        // ⛔ FLAT. `zWu` validates `hooks[event]` as an array of hook SCRIPTS, and
        // `HWu` requires a `command` on each — so a nested `{ hooks: [...] }` object
        // is rejected outright for having none.
        return {
            [MARKER_KEY]: AGENT_HOOK_MARKER,
            ...(registration.matcher === undefined ? {} : { matcher: registration.matcher }),
            command: registration.command,
            timeout: registration.timeoutSec,
        };
    }
    // ⛔ NESTED, and for the lifecycle events `matcher` is deliberately omitted rather
    // than set to `"*"` — they carry no tool name to match on, and the plugin's own
    // `hooks.json` omits it too. A stamp registration carries its exact tool name.
    return {
        [MARKER_KEY]: AGENT_HOOK_MARKER,
        ...(registration.matcher === undefined ? {} : { matcher: registration.matcher }),
        hooks: [
            { type: "command", command: registration.command, timeout: registration.timeoutSec },
        ],
    };
}
function errnoOf(error) {
    return error?.code;
}
function errorText(error) {
    return error instanceof Error ? error.message : String(error);
}
/**
 * The OS error without its path: Node's message is "CODE: text, syscall 'path'". The caller
 * already prints the (truncated) config path, so the why must not repeat it.
 */
function osReason(error) {
    const code = errnoOf(error);
    const bare = errorText(error).replace(/, [a-z]+ '[^']*'$/, "");
    return code !== undefined && !bare.startsWith(code) ? `${code}: ${bare}` : bare;
}
function unreadableWhy(error) {
    return `it cannot be read: ${osReason(error)}`;
}
function unreadableLinkWhy(error) {
    return `its link target cannot be read: ${osReason(error)}`;
}
/**
 * Where the config actually lives. A missing path is absent. A regular file is its own
 * target. A symlink resolves to its target, which we write through; a DANGLING symlink is
 * refused rather than created through or replaced: a link into a directory that is not
 * there (an unmounted dotfiles checkout, say) is a setup problem for the user to fix, and
 * replacing the link would silently drop it.
 */
function locateConfig(path) {
    let link;
    try {
        link = lstatSync(path);
    }
    catch (error) {
        if (errnoOf(error) === "ENOENT")
            return { kind: "absent" };
        return { kind: "refused", why: unreadableWhy(error) };
    }
    if (!link.isSymbolicLink())
        return { kind: "present", target: path };
    try {
        return { kind: "present", target: realpathSync(path) };
    }
    catch (error) {
        const why = errnoOf(error) === "ENOENT"
            ? "it is a symlink to a file that does not exist"
            : unreadableLinkWhy(error);
        return { kind: "refused", why };
    }
}
/**
 * Merge our registrations into `path` and write it back.
 *
 * ⚠ **Written through a temp file in the same directory, then renamed.** A
 * partial write here is the user's settings truncated, and `rename(2)` within a
 * directory is atomic — so a crash mid-write leaves the original intact rather
 * than a half-document that the next run would then REFUSE to touch, locking
 * the user out of their own config.
 *
 * ⚠ The file's existing mode is preserved when there is one. A settings file
 * the user tightened to `0600` must not be widened by us having rewritten it.
 */
export function writeAgentHooks(path, shape, registrations) {
    // ⛔ Only ENOENT means "absent". Any other read error (EACCES on a 0600 file the
    // user owns in another account's directory, EISDIR, ...) means the config exists
    // and we cannot see it, so writing over it would replace the user's settings with
    // a file holding only our hooks (ENG-36). Refuse, and name the path and the error.
    const located = locateConfig(path);
    if (located.kind === "refused")
        return { kind: "refused", path, why: located.why };
    const target = located.kind === "present" ? located.target : path;
    let raw = null;
    let mode;
    if (located.kind === "present") {
        try {
            raw = readFileSync(target, "utf8");
            mode = statSync(target).mode & 0o777;
        }
        catch (error) {
            if (errnoOf(error) !== "ENOENT") {
                const why = target === path ? unreadableWhy(error) : unreadableLinkWhy(error);
                return { kind: "refused", path, why };
            }
            raw = null;
        }
    }
    const merged = mergeHookDocument(raw, shape, registrations, existsSync);
    if (merged.kind === "refused")
        return { kind: "refused", path, why: merged.why };
    const events = registrations.map((registration) => registration.event);
    // ⛔ **A BYTE-IDENTICAL RESULT IS NOT WRITTEN AT ALL** (0.7.0, VQ ruling). Codex hashes each hook's normalized
    // config (event, matcher, command, timeout) and runs a user-level hook only while a persisted hash matches, so
    // the entry this client writes is something the user has to APPROVE. A re-`connect` with the same binary path
    // rebuilds the same entry; rewriting the file anyway churns its mtime for nothing and invites every tool that
    // watches it to react. A MOVED binary path still lands here as different text and is refreshed, because a stale
    // path is worse than a fresh review — the hook would point at a binary that is gone.
    if (raw !== null && merged.text === raw)
        return { kind: "already", path, events, changed: false };
    // The temp file and the rename live in the TARGET's directory: for a symlinked config
    // that is where the bytes belong, and a rename over the link would replace the link.
    const temp = join(dirname(target), `.${AGENT_HOOK_MARKER.replace(/\W+/g, "-")}.tmp`);
    try {
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(temp, merged.text, { mode: mode ?? 0o600 });
        if (mode !== undefined)
            chmodSync(temp, mode);
        renameSync(temp, target);
    }
    catch (error) {
        return { kind: "failed", path, why: error instanceof Error ? error.message : "write failed" };
    }
    // "already" is not "nothing happened" — the command was still refreshed. It is
    // the answer to *did this connect ADD anything*, which is what a user reads.
    // T8 (ENG-16): a refreshed path is a write too (`changed`), even though it adds no hook.
    return merged.added.length === 0
        ? { kind: "already", path, events, changed: true }
        : { kind: "installed", path, events, changed: true };
}
/**
 * Read an agent's config without writing it. ENOENT is absent; any other read error, and a dangling symlink, is refused. A
 * symlink is read through to its target, which is where `writeAgentHooks` writes.
 */
export function readAgentConfig(path) {
    const located = locateConfig(path);
    if (located.kind === "refused")
        return { kind: "refused", why: located.why };
    const target = located.kind === "present" ? located.target : path;
    try {
        return { kind: "ok", raw: readFileSync(target, "utf8"), target };
    }
    catch (error) {
        if (errnoOf(error) === "ENOENT")
            return { kind: "absent", target };
        return { kind: "refused", why: target === path ? unreadableWhy(error) : unreadableLinkWhy(error) };
    }
}
//# sourceMappingURL=agent_hooks.js.map