/**
 * Is the `vibecommit` a user types OURS? — `CR-025`, D55.
 *
 * D55 named the npm package `@vibe-commit/capture` because the bare
 * `vibecommit` is taken — by `vibecommit@1.0.6`, which is **itself a commit
 * CLI**. The BIN name stayed `vibecommit`, and D55 accepted the residual
 * collision as unlikely. The register corrects that to closer to certain: the
 * overlap population is exactly developers who install commit tooling.
 *
 * **This detects the collision. It does not reopen the decision** — the bin
 * name is settled and D57 §DX5's verb surface is locked.
 *
 * What the clash costs is narrow and worth stating precisely, because the error
 * copy has to: hook capture is UNAFFECTED, because the plugin invokes the binary
 * by path. What breaks is the verbs a human types — `status`, `why`, `report`
 * would run the other program.
 *
 * ## Resolved in-process, not by shelling out
 *
 * PATH lookup is a `readdir`-free stat of one candidate per PATH entry, so doing
 * it here costs nothing and avoids a subprocess entirely — no argument array to
 * get wrong, no shell to quote for, and no dependency on `which`/`command -v`
 * being present or behaving the same across platforms. It also makes the whole
 * thing testable by handing in an `env`, which a subprocess-based version could
 * only fake by building a directory of shims.
 */
import { accessSync, chmodSync, constants, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { delimiter, dirname, isAbsolute, join, resolve, sep } from "node:path";
import { envTokenSet } from "./credential.js";
import { gitProbe } from "./git.js";
import { terminalSafe } from "./printable.js";
/** The command name D55 kept. */
const BIN = "vibecommit";
/**
 * Classify the `vibecommit` on PATH against the program actually running.
 *
 * `selfPath` is this process's entry point. Both sides are `realpath`'d before
 * comparison, because the normal install IS a symlink — npm puts a link in
 * `.../bin/vibecommit` pointing at the package's `dist/index.js`, so a string
 * compare would call our own correct install foreign.
 *
 * Unresolvable either side is treated as NOT ours. That is the conservative
 * direction here: the cost of a false "foreign" is one printed block a user can
 * read and dismiss; the cost of a false "ours" is silence about a real clash,
 * which is the failure this exists to catch.
 */
export function classifyInstall(env, selfPath) {
    const found = resolveOnPath(env, BIN);
    if (found === null)
        return { kind: "absent" };
    const self = realpathOrNull(selfPath);
    const other = realpathOrNull(found);
    if (self !== null && other !== null && self === other)
        return { kind: "ours" };
    return { kind: "foreign", resolved: other ?? found };
}
/** The file the plugin repo pins its vendored bundle with, next to `bin/` (`claude-plugin`). */
const PLUGIN_BUNDLE_PIN = "capture-bundle.json";
/**
 * Is this the plugin's copy? Also where somebody put a link to it on PATH. `installChannel` answers `npm` there, which is right for the
 * command it gives, but such a copy still brings the plugin's hooks.
 */
export function isPluginCopy(selfPath) {
    const self = realpathOrNull(selfPath);
    return self !== null && existsSync(join(dirname(dirname(self)), PLUGIN_BUNDLE_PIN));
}
export function installChannel(env, selfPath) {
    const self = realpathOrNull(selfPath);
    if (self === null)
        return { kind: "unknown", command: BIN };
    if (classifyInstall(env, selfPath).kind === "ours")
        return { kind: "npm", command: BIN };
    if (isPluginCopy(selfPath)) {
        // F4 (CR-PRB3): this command is only ever DISPLAYED (every consumer prints it; the hook and config writers take the raw selfPath, and
        // nothing spawns it), so the path is cleaned here, once, BEFORE the quoting decision and the escape: removing a control character
        // must not leave a quote or a backslash unbalanced. Quoted only when it has to be: a plugin cache path can hold a space.
        const shown = terminalSafe(self);
        return { kind: "plugin", command: /[\s"'$`\\]/.test(shown) ? `node "${shown.replace(/(["$`\\])/g, "\\$1")}"` : `node ${shown}` };
    }
    return { kind: "npm", command: BIN };
}
/** What a user types to replace this machine's credential, for THIS install: `<channel command> auth`. */
export function authCommandFor(env, selfPath) {
    return `${installChannel(env, selfPath).command} ${AUTH_VERB}`;
}
const AUTH_VERB = "auth";
/**
 * Rewrite a command written as `vibecommit <rest>` (every fix command in `strings.ts` is, so the copy reads the same
 * everywhere) into THIS install's command: `<channel command> <rest>`. 0.7.0 PR 7: a plugin-only machine has no
 * `vibecommit` on PATH, so every fix line a block prints goes through here, and so do the `fix.commands` of a `--json`
 * failure. A string that does not start with `vibecommit ` (a `chmod`, a `printf … |` pipe) is returned unchanged.
 */
export function channelCommand(env, selfPath, command) {
    if (!command.startsWith(`${BIN} `))
        return command;
    return `${installChannel(env, selfPath).command}${command.slice(BIN.length)}`;
}
/**
 * What a person types to run `connect`, for THIS install: `<channel command> connect`. PR 6 item 6: the consent refusal tells
 * an agent which command to relay, and on a plugin-only machine there is no `vibecommit` on PATH, so the same channel rule as
 * `authCommandFor` applies.
 */
export function connectCommandFor(env, selfPath) {
    return `${installChannel(env, selfPath).command} connect`;
}
const INSTALL_PACKAGE = "npm install -g @vibe-commit/capture";
/** For a copy that will not stay where it is: the npm package first, then its `connect` for these agents. */
export const installThenConnectAgents = (names) => `${INSTALL_PACKAGE} && ${BIN} connect --agents ${names}`;
/**
 * ⛔ The verb that signs this machine in to read. `connect` makes no sign-in while `VIBECOMMIT_TOKEN` is set, because it could not replace
 * the variable, so an agent sent there would come back to the same answer for ever. `auth` signs in all the same.
 */
const signInVerb = (env) => (envTokenSet(env) ? AUTH_VERB : "connect");
/** What signs this machine in to read, for THIS install. */
export const signInCommandFor = (env, selfPath) => `${installChannel(env, selfPath).command} ${signInVerb(env)}`;
/** The same, as a named account. `connect --github` is the circle above while the variable is set. */
export const signInAsCommandFor = (env, selfPath, account) => `${signInCommandFor(env, selfPath)} --github ${account}`;
/** The same for `why`, `read` and `report`: `--sign-in` also works on a server that has only the sign-in on its website. */
export const readSignInCommandFor = (env, selfPath) => (envTokenSet(env) ? signInCommandFor(env, selfPath) : `${connectCommandFor(env, selfPath)} --sign-in`);
/**
 * The same, as `vibecommit mcp` tells an agent. Under `npx` it is the install first, because the hooks `connect` writes would point at npx's
 * own copy, which npm deletes when it likes.
 */
export function setUpCommandFor(env, selfPath) {
    return realpathOrNull(selfPath)?.split(sep).includes("_npx") === true
        ? `${INSTALL_PACKAGE} && ${BIN} ${signInVerb(env)}`
        : signInCommandFor(env, selfPath);
}
/**
 * 0.17.5 (A4, P6 scope): `auth --device`'s own rerun, for THIS install: `<channel command> auth --device`. Its failures printed
 * `connect --device`, which runs `connect`, not the sign-in that failed. Built as `DEVICE.needsTerminalCommand` builds auth's `--stdin`.
 */
export function authDeviceCommandFor(env, selfPath) {
    return `${authCommandFor(env, selfPath)} --device`;
}
/** The first executable `name` on PATH, or null. */
export function resolveOnPath(env, name) {
    const raw = env.PATH;
    if (raw === undefined || raw === "")
        return null;
    for (const dir of raw.split(delimiter)) {
        if (dir === "")
            continue;
        const candidate = join(dir, name);
        try {
            // A directory named `vibecommit` on PATH is not a command.
            if (!statSync(candidate).isFile())
                continue;
            accessSync(candidate, constants.X_OK);
            return candidate;
        }
        catch {
            // Not there, not readable, not executable — keep looking.
        }
    }
    return null;
}
function realpathOrNull(path) {
    if (path === "")
        return null;
    try {
        return realpathSync(path);
    }
    catch {
        return null;
    }
}
// ---------------------------------------------------------------------------
// The `post-commit` hook install — `CR-170`, D154.
//
// ⛔ THREE OF THIS PATH'S FAILURE MODES ARE SILENT NO-OPS (D98's class), and a
// silent no-op here means capture quietly observes nothing forever:
//
//   1. `core.hooksPath` set  -> `.git/hooks` is ignored ENTIRELY by git, so
//      writing there succeeds, reports success, and does nothing at all.
//   2. an existing `post-commit` -> overwriting it breaks the user's own tooling.
//   3. no report -> the user cannot tell (1) or (2) happened.
//
// All three are LOUD below: each is its own verdict, and `connect` prints it.
// ---------------------------------------------------------------------------
/** Marks a `post-commit` as ours. Also the idempotency check. */
export const HOOK_MARKER = "vibecommit-capture-hook v1";
/**
 * Where a pre-existing hook is moved so the chain can still run it.
 *
 * ⚠ **THE SPELLING IS LOAD-BEARING, AND THE FIRST TWO ATTEMPTS FAILED A GUARD.**
 * `test/provenance.test.ts` is a wall over RAW TEXT with two separate tripwires,
 * and ordinary explanatory prose sets off both:
 *
 *   1. it scans for the product name followed by a hyphen and a word, and reads
 *      every hit as a sibling REPOSITORY that must be declared. A filename
 *      suffix of that shape is indistinguishable from a repo name to a regex,
 *      so `.<product>-original` failed for a reason unrelated to provenance;
 *   2. it counts bare marker tags and requires each to parse as a full
 *      three-part declaration, so merely NAMING the tag in a sentence registers
 *      a malformed one.
 *
 * Both were hit while writing this comment, in that order. The suffix is
 * renamed and the prose avoids both literals — the guards are not weakened.
 * `git.ts` carries the same warning about its linkage regex, for the same reason.
 */
export const CHAINED_SUFFIX = ".chained-by-vibecommit";
/**
 * The hook body.
 *
 * ⚠ **The original runs FIRST and its exit status is preserved**; ours runs
 * after and can never change the outcome. MEASURED 2026-08-17: git IGNORES
 * `post-commit`'s exit code entirely (a hook exiting 7 still leaves
 * `git commit` at 0), so this cannot break a commit either way — but preserving
 * the status keeps the chained hook's own contract with anything that reads it.
 *
 * `>/dev/null 2>&1` on our side: hook output lands in the user's own terminal,
 * and a capture tool has no business writing there.
 *
 * ## ⛔ `post-rewrite` TAKES ITS INPUT ON STDIN, AND A STREAM IS READ ONCE
 *
 * `post-commit` is handed nothing. `post-rewrite` is handed the ancestor/successor
 * pairs on stdin (`M6`) — and **a chained hook that reads stdin leaves ours with
 * an empty stream, and ours would leave theirs with one.** Copying the
 * `post-commit` body would therefore have silently broken every pre-existing
 * `post-rewrite` hook the moment we chained it: their tooling would run, read
 * nothing, and conclude nothing was rewritten.
 *
 * So the stdin variant buffers the stream ONCE and feeds a copy to each. ⚠
 * `$(cat)` strips trailing newlines and cannot carry a NUL, which is fine and is
 * checked rather than assumed: this stream is `<40-hex> <40-hex>` lines, ASCII,
 * one per rewrite. `printf '%s\n'` restores the single trailing newline.
 */
function hookScript(binPath, hookName, readsStdin) {
    const chained = `"$d/${hookName}${CHAINED_SUFFIX}"`;
    const ours = `${shellQuote(binPath)} ${hookName}`;
    return [
        "#!/bin/sh",
        `# ${HOOK_MARKER}`,
        "# Installed by `vibecommit connect`. Safe to delete; capture then observes",
        "# no commits for this clone.",
        'd=$(dirname "$0")',
        "status=0",
        ...(readsStdin ? ["input=$(cat)"] : []),
        `if [ -x "$d/${hookName}${CHAINED_SUFFIX}" ]; then`,
        readsStdin
            ? `  printf '%s\\n' "$input" | ${chained} "$@" || status=$?`
            : `  ${chained} "$@" || status=$?`,
        "fi",
        readsStdin
            ? `printf '%s\\n' "$input" | ${ours} "$@" >/dev/null 2>&1 || true`
            : `${ours} >/dev/null 2>&1 || true`,
        "exit $status",
        "",
    ].join("\n");
}
/** Single-quote for `sh`. A repository path containing a space is ordinary. */
function shellQuote(value) {
    return `'${value.replace(/'/g, `'\\''`)}'`;
}
/**
 * Install (or re-point) the `post-commit` hook for the work tree at `toplevel`.
 *
 * ⛔ **`core.hooksPath` IS CHECKED FIRST AND IS A REFUSAL, NOT A WARNING.** When
 * it is set — husky sets it, and so do many monorepos — git does not look in
 * `.git/hooks` at all. Writing there would succeed at the filesystem level and
 * report success, while capture silently observed nothing for the life of the
 * clone. We do not write into the configured directory either: that directory is
 * owned by whatever tool configured it, and a file we drop in gets regenerated
 * away without warning. The honest move is to say so.
 *
 * ⛔ **THAT CLAIM WAS TRUE AND IS NOT ANY MORE — `TODOS[127]`.** This said
 * *"VERIFIED that our own repos set NEITHER `core.hooksPath` NOR husky, so
 * dogfooding cannot exercise this path."* `code` sets `core.hooksPath`, and
 * dogfooding is exactly how the false negative surfaced: `connect` refused a
 * clone whose hooks would have run. ⚠ Corrected rather than deleted, because a
 * verified-then-falsified claim is worth more to the next reader than a silent
 * edit — the lesson is that "our repos don't do X" decays without a guard, and
 * nothing here watches it.
 */
export function installPostCommitHook(toplevel, binPath) {
    return installCaptureHooks(toplevel, binPath).commit;
}
export function installCaptureHooks(toplevel, binPath, options) {
    const configured = gitProbe(toplevel, ["config", "--get", "core.hooksPath"]);
    // `--get` exits 1 when unset, which `gitProbe` reports as null. A SET value
    // is the failure case here, which is the opposite of the usual reading.
    //
    // ⛔ **SET IS NOT THE SAME AS REDIRECTED — `TODOS[127]`.** A value pointing at
    // the directory git would have used ANYWAY is not a redirect, and refusing it
    // costs the user their commit binding for nothing. Alexander hit exactly this:
    // `code` sets `core.hooksPath` to `<toplevel>/.git/hooks` and `connect`
    // answered "could NOT be installed". MEASURED in a throwaway `git init` — a
    // `post-commit` under a `core.hooksPath` pointed at its own default DOES fire.
    if (configured !== null && configured.trim() !== "") {
        if (!redirectsHooks(toplevel, configured.trim())) {
            // Not a redirect. Fall through and install exactly as an unset repo would.
        }
        else {
            // ⛔ BOTH refuse. `.git/hooks` is dead for every hook in it, not just ours.
            const verdict = { kind: "hooks-path", configured: configured.trim() };
            return { commit: verdict, rewrite: verdict };
        }
    }
    const hooksDir = resolveHooksDir(toplevel);
    if (hooksDir === null) {
        const verdict = { kind: "failed", why: "not a git work tree" };
        return { commit: verdict, rewrite: verdict };
    }
    if (options?.plainWriteOnly === true) {
        const commitPath = join(hooksDir, "post-commit");
        const rewritePath = join(hooksDir, "post-rewrite");
        const commitNow = readIfPresent(commitPath);
        const rewriteNow = readIfPresent(rewritePath);
        const theirs = (text) => text !== null && !text.includes(HOOK_MARKER);
        if (theirs(commitNow) || theirs(rewriteNow)) {
            return {
                commit: { kind: "foreign", path: commitPath },
                rewrite: { kind: "foreign", path: rewritePath },
            };
        }
        return {
            commit: commitNow === null
                ? writeHookIntoEmptySlot(hooksDir, "post-commit", hookScript(binPath, "post-commit", false))
                : { kind: "already", path: commitPath },
            rewrite: rewriteNow === null
                ? writeHookIntoEmptySlot(hooksDir, "post-rewrite", hookScript(binPath, "post-rewrite", true))
                : { kind: "already", path: rewritePath },
        };
    }
    return {
        commit: writeHook(hooksDir, "post-commit", hookScript(binPath, "post-commit", false)),
        rewrite: writeHook(hooksDir, "post-rewrite", hookScript(binPath, "post-rewrite", true)),
    };
}
/**
 * Write one hook into a slot that was EMPTY when the caller looked, and only if it still is: an exclusive create (`wx`). Two workers that both saw
 * the slot empty (two deliveries for two targets of one clone, two machines' worth of agents on one disk) cannot both write it, and neither can
 * overwrite a hook that appeared between the read and the write. A file that is there by now is the existing outcome for a filled slot, `already`.
 */
function writeHookIntoEmptySlot(hooksDir, hookName, script) {
    const hookPath = join(hooksDir, hookName);
    try {
        mkdirSync(hooksDir, { recursive: true });
        writeFileSync(hookPath, script, { mode: 0o755, flag: "wx" });
        chmodSync(hookPath, 0o755);
        return { kind: "installed", path: hookPath };
    }
    catch (error) {
        if (error.code === "EEXIST")
            return { kind: "already", path: hookPath };
        return { kind: "failed", why: error instanceof Error ? error.message : "write failed" };
    }
}
/** Take our two hooks out of a clone, and put back the one that ours went in front of. A hook that isn't ours stays as it is. The ones of ours that couldn't be taken out. */
export function removeCaptureHooks(clone) {
    const hooksDir = resolveHooksDir(clone);
    if (hooksDir === null)
        return [];
    const left = [];
    for (const name of ["post-commit", "post-rewrite"]) {
        const path = join(hooksDir, name);
        if (readIfPresent(path)?.includes(HOOK_MARKER) !== true)
            continue;
        try {
            if (existsSync(`${path}${CHAINED_SUFFIX}`))
                renameSync(`${path}${CHAINED_SUFFIX}`, path);
            else
                rmSync(path);
        }
        catch {
            // It stays, and does nothing: this clone isn't recorded any more.
            left.push(path);
        }
    }
    return left;
}
/** Write one hook into an empty slot, over ours, or in front of theirs. */
function writeHook(hooksDir, hookName, script) {
    const hookPath = join(hooksDir, hookName);
    const existing = readIfPresent(hookPath);
    try {
        mkdirSync(hooksDir, { recursive: true });
        if (existing !== null && existing.includes(HOOK_MARKER)) {
            // Ours already. Rewrite anyway — the binary may have moved since.
            writeFileSync(hookPath, script, { mode: 0o755 });
            chmodSync(hookPath, 0o755);
            return { kind: "already", path: hookPath };
        }
        if (existing !== null) {
            // ⛔ CHAIN, NEVER CLOBBER. Their hook keeps running, from a path ours
            // invokes explicitly, and it goes first.
            const original = `${hookPath}${CHAINED_SUFFIX}`;
            renameSync(hookPath, original);
            chmodSync(original, 0o755);
            writeFileSync(hookPath, script, { mode: 0o755 });
            chmodSync(hookPath, 0o755);
            return { kind: "chained", path: hookPath, original };
        }
        writeFileSync(hookPath, script, { mode: 0o755 });
        chmodSync(hookPath, 0o755);
        return { kind: "installed", path: hookPath };
    }
    catch (error) {
        return { kind: "failed", why: error instanceof Error ? error.message : "write failed" };
    }
}
/**
 * The hooks directory git itself would use.
 *
 * `rev-parse --git-path hooks` rather than `<toplevel>/.git/hooks`, because the
 * two differ for a linked work tree and for a repository with a separate git
 * dir — and it answers RELATIVE to the work tree, so it is resolved here.
 */
/**
 * ⛔ **DOES `core.hooksPath` SEND HOOKS SOMEWHERE ELSE? — `TODOS[127]`.**
 *
 * ⛔ **NOT `rev-parse --git-path hooks`, AND THAT IS THE WHOLE TRAP.** The
 * obvious narrowing is to compare the configured value against that command's
 * output, and it is wrong in the direction that does damage: `--git-path hooks`
 * **respects `core.hooksPath`**, so it returns the configured directory itself
 * and the two are equal for EVERY set value — husky's included. That comparison
 * retires the refusal entirely and starts writing into directories other tools
 * own and regenerate. MEASURED both ways before this function was written.
 *
 * The honest question is *"is this the directory git would use if the setting
 * were absent"*, so the answer comes from `--git-common-dir`, which is what the
 * default is built from and is not itself affected by the setting.
 *
 * ⚠ **FAILS CLOSED.** Anything unresolvable — a probe that fails, a path that
 * normalises to neither form — is treated as a REDIRECT and refused. The two
 * errors are not the same size: a false refusal costs commit binding and says
 * so out loud, while a false accept drops a file into a directory another tool
 * regenerates, silently, which is the failure the refusal exists to prevent.
 */
function redirectsHooks(toplevel, configured) {
    const common = gitProbe(toplevel, ["rev-parse", "--git-common-dir"]);
    if (common === null || common.trim() === "")
        return true;
    const commonDir = common.trim();
    const fallback = join(isAbsolute(commonDir) ? commonDir : join(toplevel, commonDir), "hooks");
    // `core.hooksPath` is interpreted relative to the top of the work tree.
    const a = resolve(toplevel, configured);
    const b = resolve(toplevel, fallback);
    if (a === b)
        return false;
    // Only then pay for `realpath`, which also settles a symlinked `.git`.
    const ra = realpathOrNull(a);
    const rb = realpathOrNull(b);
    return !(ra !== null && rb !== null && ra === rb);
}
export function inspectCaptureHooks(toplevel) {
    const configured = gitProbe(toplevel, ["config", "--get", "core.hooksPath"]);
    if (configured !== null && configured.trim() !== "" && redirectsHooks(toplevel, configured.trim())) {
        return { kind: "hooks-path", configured: configured.trim() };
    }
    const hooksDir = resolveHooksDir(toplevel);
    if (hooksDir === null)
        return { kind: "unknown" };
    const slots = ["post-commit", "post-rewrite"].map((name) => readIfPresent(join(hooksDir, name)));
    if (slots.some((text) => text !== null && !text.includes(HOOK_MARKER)))
        return { kind: "foreign" };
    return slots.every((text) => text !== null) ? { kind: "on" } : { kind: "off" };
}
export function resolveHooksDir(toplevel) {
    const out = gitProbe(toplevel, ["rev-parse", "--git-path", "hooks"]);
    if (out === null)
        return null;
    const path = out.trim();
    if (path === "")
        return null;
    return isAbsolute(path) ? path : join(toplevel, path);
}
function readIfPresent(path) {
    try {
        return readFileSync(path, "utf8");
    }
    catch {
        return null;
    }
}
/** The quoted binary of one of OUR hook lines, as `hookScript` writes it: `shellQuote`'s grammar, then the hook's name. */
const OUR_HOOK_BINARY = /'((?:[^']|'\\'')*)' (?:post-commit|post-rewrite)\b/g;
/**
 * The binary one of our commit hooks names when it no longer exists and is not `selfPath` (CR-PRB T9a, the stale arm of
 * the setup predicate's (b)). Our hook bakes in the absolute path and swallows every failure, and `inspectCaptureHooks`
 * checks the marker only, so a removed binary reads as `on` and links nothing. Read-only. `null` when no hook of ours
 * names a missing binary.
 */
export function staleCommitHookBinary(toplevel, selfPath, resolved) {
    // `resolved`: the hooks directory the caller already resolved (one git probe per clone, not one per check).
    const hooksDir = resolved !== undefined ? resolved : resolveHooksDir(toplevel);
    if (hooksDir === null)
        return null;
    for (const name of ["post-commit", "post-rewrite"]) {
        const text = readIfPresent(join(hooksDir, name));
        if (text === null || !text.includes(HOOK_MARKER))
            continue;
        for (const match of text.matchAll(OUR_HOOK_BINARY)) {
            const binPath = match[1].replace(/'\\''/g, "'");
            if (binPath !== selfPath && !existsSync(binPath))
                return binPath;
        }
    }
    return null;
}
//# sourceMappingURL=install.js.map