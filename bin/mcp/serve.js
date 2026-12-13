/**
 * The process around `bridge.ts`: one JSON-RPC message per line on stdin and stdout, and nothing else on stdout, ever.
 */
import { mcpUrl } from "../oauth/discovery.js";
import { createBridge } from "./bridge.js";
const AGENT_FLAG = "--agent=";
export function serveMcp(argv, env, home) {
    const bridge = createBridge({
        home,
        env,
        selfPath: process.argv[1] ?? "",
        agentFlag: argv.find((arg) => arg.startsWith(AGENT_FLAG))?.slice(AGENT_FLAG.length) ?? null,
        startedBy: process.ppid,
        endpoint: mcpUrl(env),
        fetch: globalThis.fetch,
        nowMs: Date.now,
        send: (message) => void process.stdout.write(`${JSON.stringify(message)}\n`),
    });
    // ⛔ Split on "\n" by hand. `readline` also splits on U+2028 and U+2029, which JSON allows raw inside a string, so a tool call that
    // carries one would arrive as two broken halves.
    let pending = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => {
        const lines = (pending + chunk).split("\n");
        pending = lines.pop() ?? "";
        for (const line of lines)
            bridge.receive(line);
    });
    // stdin closing is how an agent says goodbye. Nothing exits here: calls in flight finish, and then the process has nothing left to do.
    // An agent that is closing may also kill us, or close the pipe an answer is written to. A refresh in flight is saved first: the server has
    // already retired the old token, and without the new one this machine is signed out.
    const leave = () => void bridge.signInSettled().then(() => process.exit(0));
    for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"])
        process.once(signal, leave);
    for (const stream of [process.stdout, process.stderr])
        stream.on("error", leave);
}
//# sourceMappingURL=serve.js.map