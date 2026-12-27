/** Run one local program (`ssh`, `ssh-keygen`, `gh`, `claude`, `codex`…) with no shell and a time limit. */
import { spawn } from "node:child_process";
import { startsNothingThatConnects } from "./mode.js";
/** Far more than any answer read here. A program that prints more is stopped. */
const MAX_OUTPUT = 1024 * 1024;
/** `null`: the program is not on this machine, ran out of time, or printed without end. Never throws. */
export function runProgram(command, args, options) {
    // ⛔ Every program started here can connect (ssh, gh, an agent). Local mode starts none of them, and the callers have an answer for one that isn't there.
    if (startsNothingThatConnects())
        return Promise.resolve(null);
    return new Promise((resolve) => {
        const out = { stdout: "", stderr: "" };
        let settled = false;
        const settle = (value) => {
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            resolve(value);
        };
        let child;
        const stop = () => {
            try {
                // Its own session is its own process group, and a ProxyCommand in it must not outlive it.
                if (options.noTerminal === true && child.pid !== undefined)
                    process.kill(-child.pid, "SIGKILL");
                else
                    child.kill("SIGKILL");
            }
            catch {
                // Already gone.
            }
            settle(null);
        };
        const timer = setTimeout(() => stop(), options.timeoutMs);
        try {
            child = spawn(command, [...args], { env: options.env, cwd: options.cwd, detached: options.noTerminal === true, stdio: ["pipe", "pipe", "pipe"] });
        }
        catch {
            settle(null);
            return;
        }
        child.on("error", () => settle(null));
        for (const name of ["stdout", "stderr"]) {
            child[name]?.setEncoding("utf8").on("data", (chunk) => {
                out[name] += chunk;
                if (out[name].length > MAX_OUTPUT)
                    stop();
            });
        }
        child.on("close", (code) => settle({ code, ...out }));
        // A program that exits without reading its input closes the pipe under us, which is not a failure.
        child.stdin?.on("error", () => { });
        child.stdin?.end(options.input ?? "");
    });
}
//# sourceMappingURL=run_program.js.map