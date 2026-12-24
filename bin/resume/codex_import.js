/**
 * A Claude Code session file as a Codex session, made by Codex's own importer: `codex app-server`, method `externalAgentConfig/import`.
 *
 * It runs with a HOME and a CODEX_HOME of its own, so that nothing of the person's setup is read, no hook runs, and nothing is left among their Claude Code
 * sessions. Measured on 0.177.4 (2026-12-23): it takes only files under `$HOME/.claude/projects`, needs no sign-in and no config, keeps every message whole
 * and in order, and cuts a tool's output to about 4,000 characters. The rollout it writes, moved to the same place in another CODEX_HOME, opens by its id.
 *
 * The method is not in Codex's documentation and can change. Whatever goes wrong here is `null`, and the session is opened with a first message instead.
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { subdirectories, readEntries } from "../agents/session_listing.js";
import { CLIENT_VERSION } from "../version.js";
const TIMEOUT_MS = 60_000;
/** How long the program may take to end once it is told to. */
const END_MS = 1_000;
const METHOD = `externalAgentConfig/import`;
/** The rollout Codex wrote, and the Codex home it is in; `null` when it wrote none, or not exactly one. */
export async function importIntoCodex(given) {
    const codexHome = join(given.home, "codex");
    mkdirSync(codexHome, { recursive: true, mode: 0o700 });
    if (!(await runImport(given, codexHome)))
        return null;
    const root = join(codexHome, "sessions");
    const found = subdirectories(root)
        .flatMap((year) => subdirectories(year.path))
        .flatMap((month) => subdirectories(month.path))
        .flatMap((day) => (readEntries(day.path) ?? []).filter((e) => e.isFile() && e.name.startsWith("rollout-") && e.name.endsWith(".jsonl")).map((e) => join(day.path, e.name)));
    return found.length === 1 ? { codexHome, rollout: found[0] } : null;
}
function runImport(given, codexHome) {
    return new Promise((resolve) => {
        let child;
        let completed = false;
        let ending;
        // The answer is given when the program has ended: what it wrote is then all on disk.
        const end = () => {
            clearTimeout(timer);
            clearTimeout(ending);
            resolve(completed);
        };
        // npm's `codex` starts the real program as a child, which has the same pipes: it ends with its input, or with the signal the launcher hands on. One that
        // does neither is not waited for.
        const stop = () => {
            if (ending !== undefined)
                return;
            ending = setTimeout(() => {
                child.kill("SIGKILL");
                child.stdout.destroy();
                child.unref();
                end();
            }, END_MS);
            child.stdin.destroy();
            child.kill();
        };
        const timer = setTimeout(stop, given.timeoutMs ?? TIMEOUT_MS);
        try {
            child = spawn(given.program, ["app-server"], { cwd: given.cwd, env: { PATH: given.path, HOME: given.home, CODEX_HOME: codexHome }, stdio: ["pipe", "pipe", "ignore"] });
        }
        catch {
            return end();
        }
        child.on("error", end);
        child.on("close", end);
        child.stdin.on("error", () => { });
        const send = (message) => void child.stdin.write(`${JSON.stringify(message)}\n`);
        createInterface({ input: child.stdout }).on("line", (line) => {
            let message;
            try {
                message = JSON.parse(line);
            }
            catch {
                return;
            }
            if (message.error !== undefined)
                stop();
            else if (message.id === 1) {
                send({ method: "initialized" });
                const session = { path: given.file, cwd: given.cwd, title: given.title };
                send({ id: 2, method: METHOD, params: { migrationItems: [{ itemType: "SESSIONS", description: given.title, cwd: null, details: { sessions: [session] } }] } });
            }
            else if (message.method === `${METHOD}/completed`) {
                completed = true;
                stop();
            }
        });
        send({ id: 1, method: "initialize", params: { clientInfo: { name: "vibecommit", version: CLIENT_VERSION }, capabilities: { experimentalApi: false } } });
    });
}
//# sourceMappingURL=codex_import.js.map