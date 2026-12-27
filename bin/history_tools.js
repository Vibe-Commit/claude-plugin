/**
 * VibeCommit's history tools in the agents on this machine: an entry named `vibecommit` in each agent's own MCP setup, which starts
 * `vibecommit mcp`. Claude Code, Codex and Antigravity are changed through their own commands, and Cursor and Pi through their file. Cursor has no command for it.
 * Pi has `pi mcp add` since 0.99, and an older Pi would take those words as a prompt and send them to its model.
 *
 * The entry names Node and this package by their full paths: an agent opened from the desktop does not have the PATH of the person's shell.
 * So it is only written from a copy that stays where it is. npx's copy is deleted when npm likes, and the plugin's folder changes with
 * each update; from either, the npm package comes first.
 */
import { accessSync, constants, existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { delimiter, dirname, isAbsolute, join, sep } from "node:path";
import { agentPresent } from "./agent_install.js";
import { readAgentConfig } from "./agent_hooks.js";
import { dialectFor } from "./agents/registry.js";
import { writeFileAtomic } from "./atomic_write.js";
import { installChannel, resolveOnPath } from "./install.js";
import { modeAt } from "./mode.js";
import { claudeConfigPath, piAgentDir } from "./paths.js";
import { runProgram } from "./run_program.js";
/** The entry's name in every agent's setup, and the plugin's own name. */
const NAME = "vibecommit";
/** `claude`, `codex` and `agy` start in well under a second. One that hangs must not hang `connect`. */
const PROGRAM_TIMEOUT_MS = 20_000;
// ---------------------------------------------------------------------------
// What is there
// ---------------------------------------------------------------------------
export function readTools(m, agentId) {
    const present = agentPresent(dialectFor(agentId), m.home, m.env);
    if (agentId === "claude-code" && pluginBringsTools(m))
        return { agentId, present, state: "plugin", entry: claudeEntry(m) };
    const found = agentId === "claude-code" ? claudeEntry(m) : agentId === "codex-cli" ? codexEntry(m) : jsonEntry(readJson(agentId === "antigravity" ? antigravityFile(m) : serversFile(m, agentId)));
    if (agentId === "pi" && found !== null && shownInPi(m).enabled === false)
        return { agentId, present, state: "off", entry: found };
    const works = found !== null && startsMcp(found) && (agentId !== "pi" || shownInPi(m).exposure !== undefined);
    return { agentId, present, state: found === null ? "none" : works ? "added" : "old", entry: found };
}
/** It starts `vibecommit mcp`, so the agent has the tools, also where the entry is out of date in some other way. */
export const startsMcp = (entry) => entry.args.includes("mcp");
/** `connect` wrote it: the flag is the last argument, and no setup page prints it. */
export const writtenByConnect = (entry) => entry !== null && entry.args.at(-2) === "mcp" && entry.args.at(-1)?.startsWith("--agent=") === true;
/** It names a Node or a package that is gone, so the agent can't start it. */
export const entryIsDead = (entry) => [entry.command, entry.args[0] ?? ""].some((path) => path.startsWith("/") && !existsSync(path));
/** An entry under our name. Any shape that does not start a program is an empty command: it is there, and it is not `vibecommit mcp`. */
function jsonEntry(document) {
    const servers = isRecord(document) ? document.mcpServers : undefined;
    const entry = isRecord(servers) ? servers[NAME] : undefined;
    if (entry === undefined)
        return null;
    const { command, args } = isRecord(entry) ? entry : {};
    return { command: typeof command === "string" ? command : "", args: Array.isArray(args) ? args.filter((arg) => typeof arg === "string") : [] };
}
const isByFile = (agentId) => agentId === "cursor" || agentId === "pi";
const serversFile = (m, agentId) => join(agentId === "cursor" ? join(m.home, ".cursor") : piAgentDir(m.home, m.env), "mcp.json");
/**
 * How Pi shows our tools. By itself it keeps every MCP tool behind a script the model has to write, and a model rarely looks there. `commit_conversation`
 * can't read Pi's sessions, and they are recorded anyway.
 */
const SHOWN_IN_PI = { exposure: "direct", toolExposure: { commit_conversation: "hidden" } };
/** What the entry in Pi says about that now, and whether it is off. The person can change both in Pi (`/mcp`), and they stay as they left them. */
function shownInPi(m) {
    const document = readJson(serversFile(m, "pi"));
    const servers = isRecord(document) ? document.mcpServers : undefined;
    const entry = isRecord(servers) ? servers[NAME] : undefined;
    if (!isRecord(entry))
        return {};
    const kept = (key) => (entry[key] === undefined ? {} : { [key]: entry[key] });
    return { ...kept("enabled"), ...kept("exposure"), ...kept("toolExposure") };
}
/** The whole entry for an agent's file. `asked`: the person asked for the tools now, so one that is off goes on. */
function fileEntry(m, agentId, entry, asked) {
    if (agentId === "cursor")
        return { ...entry };
    const { enabled, ...shown } = shownInPi(m);
    return { ...entry, ...(asked || enabled === undefined ? {} : { enabled }), ...(shown.exposure === undefined ? SHOWN_IN_PI : {}), ...shown };
}
const claudeEntry = (m) => jsonEntry(readJson(claudeConfigPath(m.home, m.env)));
/** The folders where Claude Code has an entry of our name for that folder alone. There it wins over the one for every folder. */
function claudeFolders(m) {
    const document = readJson(claudeConfigPath(m.home, m.env));
    const projects = isRecord(document) && isRecord(document.projects) ? document.projects : {};
    return Object.keys(projects).filter((folder) => jsonEntry(projects[folder]) !== null && existsSync(folder));
}
/** Is our plugin installed for every folder, and on? One installed for a single folder brings the tools to that folder only. */
function pluginBringsTools(m) {
    const folder = claudeFolder(m);
    const installed = readJson(join(folder, "plugins", "installed_plugins.json"));
    const plugins = isRecord(installed) && isRecord(installed.plugins) ? installed.plugins : {};
    const settings = readJson(join(folder, "settings.json"));
    const enabled = isRecord(settings) && isRecord(settings.enabledPlugins) ? settings.enabledPlugins : {};
    return Object.entries(plugins).some(([id, installs]) => id.startsWith(`${NAME}@`) && enabled[id] !== false && Array.isArray(installs) && installs.some((one) => isRecord(one) && one.scope === "user"));
}
const claudeFolder = (m) => dirname(dialectFor("claude-code").hookConfig.path(m.home, m.env));
/** Where `agy mcp add` writes. */
const antigravityFile = (m) => join(dirname(dialectFor("antigravity").hookConfig.path(m.home, m.env)), "mcp_config.json");
const codexFile = (m) => join(dirname(dialectFor("codex-cli").hookConfig.path(m.home, m.env)), "config.toml");
/** Every file where an agent keeps the programs that bring it tools. */
export const toolFiles = (m) => [claudeConfigPath(m.home, m.env), codexFile(m), antigravityFile(m), serversFile(m, "cursor"), serversFile(m, "pi")];
/**
 * Codex's entry, as `codex mcp add` writes it: a `[mcp_servers.vibecommit]` table. Read by hand, because this package has no TOML reader.
 * An entry written in another form reads as none, and `codex mcp add` then replaces it all the same.
 */
function codexEntry(m) {
    const lines = readText(codexFile(m))?.split(/\r?\n/) ?? [];
    const start = lines.findIndex((line) => [`[mcp_servers.${NAME}]`, `[mcp_servers."${NAME}"]`].includes(line.trim()));
    if (start < 0)
        return null;
    const rest = lines.slice(start + 1);
    const end = rest.findIndex((line) => line.startsWith("["));
    const table = (end < 0 ? rest : rest.slice(0, end)).join("\n");
    const STRING = /"(?:[^"\\\n]|\\.)*"|'[^'\n]*'/g;
    const strings = (text) => (text?.match(STRING) ?? []).map(tomlString);
    const command = strings(/^command\s*=(.*)$/m.exec(table)?.[1])[0] ?? "";
    // The array may run over lines, and a path in it may hold a `]`, so it ends at the first `]` outside a string.
    const args = /^args\s*=\s*\[((?:"(?:[^"\\\n]|\\.)*"|'[^'\n]*'|[^"'\]])*)\]/m.exec(table)?.[1];
    return { command, args: strings(args) };
}
function tomlString(quoted) {
    if (quoted.startsWith("'"))
        return quoted.slice(1, -1);
    try {
        return JSON.parse(quoted);
    }
    catch {
        return quoted.slice(1, -1);
    }
}
function readText(path) {
    try {
        return readFileSync(path, "utf8");
    }
    catch {
        return null;
    }
}
function readJson(path) {
    try {
        return JSON.parse(readFileSync(path, "utf8"));
    }
    catch {
        // ⛔ Never the parser's message: it can quote the file, and an agent's setup can hold secrets.
        return null;
    }
}
function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}
// ---------------------------------------------------------------------------
// What to write
// ---------------------------------------------------------------------------
/** Does this copy of the program stay where it is? */
export function staysPut(m) {
    return installChannel(m.env, m.selfPath).kind !== "plugin" && !real(m.selfPath).split(sep).includes("_npx");
}
export function wantedEntry(m, agentId) {
    return { command: nodePath(m.env), args: [real(m.selfPath), "mcp", `--agent=${agentId}`] };
}
/**
 * This Node, by a path that stays. Homebrew's real path has the version in it and is gone after an upgrade, while the link on the PATH
 * stays. Other installers keep old versions, and some put a link on the PATH that lasts only as long as the shell.
 */
function nodePath(env) {
    const self = process.execPath;
    const linked = self.includes(`${sep}Cellar${sep}`) ? resolveOnPath({ PATH: fullPaths(env) }, "node") : null;
    return linked !== null && real(linked) === real(self) ? linked : self;
}
/** The PATH without its relative entries, which mean another folder in every folder. */
const fullPaths = (env) => (env.PATH ?? "").split(delimiter).filter(isAbsolute).join(delimiter);
function real(path) {
    try {
        return realpathSync(path);
    }
    catch {
        return path;
    }
}
export const sameEntry = (a, b) => a !== null && a.command === b.command && a.args.length === b.args.length && a.args.every((arg, i) => arg === b.args[i]);
// ---------------------------------------------------------------------------
// Changing it
// ---------------------------------------------------------------------------
/** `asked` false: the entry is only put right, and one that the person turned off stays off. */
export async function addTools(m, agentId, asked = true) {
    const now = readTools(m, agentId);
    if (now.state === "plugin")
        return { kind: "plugin" };
    if (!staysPut(m))
        return { kind: "needs-package" };
    const entry = wantedEntry(m, agentId);
    if (isByFile(agentId)) {
        if (!now.present)
            return { kind: "absent" };
        if (now.state === "added" && sameEntry(now.entry, entry))
            return { kind: "already" };
        const file = serversFile(m, agentId);
        const ours = fileEntry(m, agentId, entry, asked);
        return changeServers(file, ours) ? { kind: "added" } : { kind: "failed", byHand: JSON.stringify({ mcpServers: { [NAME]: ours } }), file };
    }
    const add = addCommand(agentId, entry);
    const failed = { kind: "failed", byHand: add.map(quoted).join(" "), file: null };
    // An agent's own program may use the network, so local mode leaves starting it to the person.
    if (modeAt(m.home) !== "cloud") {
        if (sameEntry(now.entry, entry))
            return { kind: "already" };
        const first = agentId === "claude-code" && now.entry !== null ? [removeCommand(agentId)] : [];
        return { kind: "by-hand", byHand: [...first, add].map((command) => command.map(quoted).join(" ")).join(" && ") };
    }
    if (agentId === "codex-cli" || agentId === "antigravity") {
        if (sameEntry(now.entry, entry))
            return { kind: "already" };
        // It replaces an entry of the same name.
        return (await run(m, add)) ? { kind: "added" } : failed;
    }
    const inFolder = removeCommand("claude-code", "local");
    for (const folder of claudeFolders(m))
        await run(m, inFolder, folder);
    const same = sameEntry(now.entry, entry);
    // `claude mcp add` refuses a name that is taken.
    if (!same && now.entry !== null)
        await run(m, removeCommand("claude-code"));
    if (!same && !(await run(m, add)))
        return failed;
    const left = claudeFolders(m).map((folder) => ({ folder, byHand: `cd ${quoted(folder)} && ${inFolder.join(" ")}` }));
    return left.length > 0 ? { kind: "folders-left", left } : { kind: same ? "already" : "added" };
}
export async function removeTools(m, agentId) {
    if (isByFile(agentId)) {
        const file = serversFile(m, agentId);
        return changeServers(file, null) ? { kind: "removed" } : { kind: "failed", byHand: JSON.stringify(NAME), file };
    }
    const remove = removeCommand(agentId);
    if (modeAt(m.home) !== "cloud")
        return { kind: "by-hand", byHand: remove.map(quoted).join(" ") };
    return (await run(m, remove)) ? { kind: "removed" } : { kind: "failed", byHand: remove.map(quoted).join(" "), file: null };
}
/** What takes the tools out again: a command, or for Cursor and Pi the file to take the entry out of. */
export function undoTools(m, agentId) {
    return isByFile(agentId) ? { file: serversFile(m, agentId) } : { command: removeCommand(agentId).join(" ") };
}
/** The command each of these agents is started with. */
const PROGRAM = { "claude-code": "claude", "codex-cli": "codex", antigravity: "agy" };
const addCommand = (agentId, entry) => agentId === "claude-code"
    ? [PROGRAM[agentId], "mcp", "add", "--scope", "user", NAME, "--", entry.command, ...entry.args]
    : [PROGRAM[agentId], "mcp", "add", NAME, "--", entry.command, ...entry.args];
const removeCommand = (agentId, scope = "user") => agentId === "claude-code" ? [PROGRAM[agentId], "mcp", "remove", "--scope", scope, NAME] : [PROGRAM[agentId], "mcp", "remove", NAME];
const quoted = (arg) => (/^[A-Za-z0-9._/:=@+,-]+$/.test(arg) ? arg : `'${arg.replace(/'/g, "'\\''")}'`);
/**
 * ⛔ By its full path, and with only full paths in its PATH: this starts it in the person's project folders, where a relative entry (`.`,
 * `node_modules/.bin`) would find a program of that repository, this one or the `node` that runs it.
 * ⛔ HOME is the home this command was given, whatever the environment says: the agent's program changes the setup it finds there.
 */
async function run(m, [name, ...args], cwd) {
    const PATH = fullPaths(m.env);
    const program = resolveOnPath({ PATH }, name ?? "");
    if (program === null)
        return false;
    const result = await runProgram(program, args, { env: { ...m.env, PATH, HOME: m.home }, timeoutMs: PROGRAM_TIMEOUT_MS, noTerminal: true, ...(cwd === undefined ? {} : { cwd }) });
    return result?.code === 0;
}
/** Put our entry in an agent's file, or take it out (`null`), and leave everything else in it as it is. False when that can't be done. */
function changeServers(file, entry) {
    const read = readAgentConfig(file);
    if (read.kind === "refused")
        return false;
    if (read.kind === "absent" && entry === null)
        return true;
    let document = {};
    try {
        if (read.kind === "ok" && read.raw.trim() !== "")
            document = JSON.parse(read.raw);
    }
    catch {
        return false;
    }
    if (!isRecord(document) || (document.mcpServers !== undefined && !isRecord(document.mcpServers)))
        return false;
    const { [NAME]: _ours, ...servers } = document.mcpServers ?? {};
    const text = JSON.stringify({ ...document, mcpServers: entry === null ? servers : { ...servers, [NAME]: entry } }, null, 2);
    try {
        // It is replaced, not written into, which would get past a file the person has made read-only.
        if (read.kind === "ok")
            accessSync(read.target, constants.W_OK);
        // Through a link, to the file it points at, with the mode it has: other entries in it can hold secrets.
        writeFileAtomic(read.target, `${text}\n`, read.kind === "ok" ? statSync(read.target).mode & 0o777 : 0o600);
        return true;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=history_tools.js.map