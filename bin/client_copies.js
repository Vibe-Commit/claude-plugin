/**
 * THE OTHER COPIES OF THIS CLIENT ON THE COMPUTER, and which of them are too old to know local mode. Such a copy can't upload, because the sign-in is gone, but
 * it can still make a request. So while one is left, nothing is recorded in local mode, and `status` names the command that brings it up to date.
 *
 * A copy knows local mode when `mode.js` lies beside its `index.js`: no version numbers, and the same test for npm's copy and the plugin's.
 *
 * Looked for where something would start one: the PATH, the Claude Code plugin, and the files where the agents keep their hooks and tools.
 */
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { basename, delimiter, dirname, join, sep } from "node:path";
import { DIALECTS } from "./agents/registry.js";
import { writeFileAtomic } from "./atomic_write.js";
import { toolFiles } from "./history_tools.js";
import { claudeSettingsPath, stateDir } from "./paths.js";
const PACKAGE = "@vibe-commit/capture";
const readJson = (path) => {
    try {
        return JSON.parse(readFileSync(path, "utf8"));
    }
    catch {
        return null;
    }
};
const record = (value) => (value !== null && typeof value === "object" && !Array.isArray(value) ? value : {});
/** The `index.js` this path starts, when it is a copy of this client. */
export function clientAt(path) {
    try {
        const real = realpathSync(path);
        const root = dirname(dirname(real));
        if (basename(real) !== "index.js")
            return null;
        return record(readJson(join(root, "package.json"))).name === PACKAGE || existsSync(join(root, "capture-bundle.json")) ? real : null;
    }
    catch {
        return null;
    }
}
const isOld = (index) => existsSync(index) && !existsSync(join(dirname(index), "mode.js"));
function onPath({ env }) {
    return (env.PATH ?? "").split(delimiter).flatMap((dir) => (dir === "" ? [] : (clientAt(join(dir, "vibecommit")) ?? [])));
}
/** The plugin's copies that Claude Code would start: installed, for any folder, and not turned off. */
export function inPlugin({ home, env }) {
    const settings = claudeSettingsPath(home, env);
    const off = record(record(readJson(settings)).enabledPlugins);
    const installed = record(record(readJson(join(dirname(settings), "plugins", "installed_plugins.json"))).plugins);
    return Object.entries(installed).flatMap(([id, installs]) => !id.startsWith("vibecommit@") || off[id] === false || !Array.isArray(installs)
        ? []
        : installs.flatMap((one) => {
            const folder = record(one).installPath;
            const path = typeof folder === "string" ? clientAt(join(folder, "bin", "index.js")) : null;
            return path === null ? [] : [{ id, path }];
        }));
}
const LONGEST_PATH = 1_024;
/** Every copy a file names by its full path. The files have five shapes and two kinds of quotes, so the paths are found by how they end. */
function namedIn(file) {
    let text;
    try {
        text = readFileSync(file, "utf8");
    }
    catch {
        return [];
    }
    const found = [];
    for (const { index, 0: end } of text.matchAll(/\/index\.js|\/vibecommit(?=["'\\\s])/g)) {
        const stop = index + end.length;
        const line = text.slice(Math.max(text.lastIndexOf("\n", index) + 1, index - LONGEST_PATH), stop);
        // From the longest start to the shortest: a folder's name may hold a space.
        for (const { index: at } of line.matchAll(/(?<=^|[\s"'`=(])\//g)) {
            const client = clientAt(line.slice(at));
            if (client === null)
                continue;
            found.push(client);
            break;
        }
    }
    return found;
}
const inAgents = (m) => [...DIALECTS.map((dialect) => dialect.hookConfig.path(m.home, m.env)), ...toolFiles(m)].flatMap(namedIn);
const quoted = (path) => (/^[\w@%+=:,./-]+$/.test(path) ? path : `'${path.replace(/'/g, "'\\''")}'`);
function fixFor(path) {
    const parts = path.split(sep);
    const npx = parts.indexOf("_npx");
    if (npx >= 0)
        return `rm -rf ${quoted(parts.slice(0, npx + 2).join(sep))}`;
    const modules = parts.lastIndexOf("node_modules");
    if (modules < 0)
        return null;
    const global = parts[modules - 1] === "lib";
    return `npm install ${global ? "-g " : ""}--prefix ${quoted(parts.slice(0, global ? modules - 1 : modules).join(sep))} ${PACKAGE}@latest`;
}
export function findOldCopies(m) {
    const all = [
        ...inPlugin(m).map(({ id, path }) => ({ path, found: "plugin", fix: `claude plugin update ${id}` })),
        ...onPath(m).map((path) => ({ path, found: "path", fix: fixFor(path) })),
        ...inAgents(m).map((path) => ({ path, found: "agent", fix: fixFor(path) })),
    ];
    return all.filter((copy, i) => isOld(copy.path) && all.findIndex((other) => other.path === copy.path) === i);
}
// ---------------------------------------------------------------------------
// What the last look found
// ---------------------------------------------------------------------------
const keptPath = (home) => join(stateDir(home), "old-copies.json");
/** Look again, and keep the answer for the hooks and the worker, which don't look everywhere each time. */
export function lookForOldCopies(m) {
    const copies = findOldCopies(m);
    if (copies.length === 0)
        rmSync(keptPath(m.home), { force: true });
    else {
        mkdirSync(stateDir(m.home), { recursive: true, mode: 0o700 });
        writeFileAtomic(keptPath(m.home), `${JSON.stringify({ v: 1, copies })}\n`, 0o600);
    }
    return copies;
}
/**
 * The copies of the last look that are still old, so recording starts by itself once they are updated. One that was on the PATH is only looked at where it was:
 * an agent may have another PATH than the shell where `connect` ran.
 */
export function oldCopiesLeft(m) {
    const kept = record(readJson(keptPath(m.home))).copies;
    if (!Array.isArray(kept))
        return [];
    const now = new Set(findOldCopies(m).map(({ path }) => path));
    const left = kept.filter((copy) => (copy.found === "path" ? isOld(copy.path) : now.has(copy.path)));
    if (left.length === 0)
        rmSync(keptPath(m.home), { force: true });
    return left;
}
//# sourceMappingURL=client_copies.js.map