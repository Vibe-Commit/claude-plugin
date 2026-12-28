/**
 * The process around `bridge.ts`: one JSON-RPC message per line on stdin and stdout, and nothing else on stdout, ever.
 */
import { LOCAL } from "../copy/local.js";
import { channelCommand } from "../install.js";
import { deleteDue, enterMode, modeAt, modeFileUnusable, wasLocalOnce } from "../mode.js";
import { mcpUrl } from "../oauth/discovery.js";
import { createBridge } from "./bridge.js";
const AGENT_FLAG = "--agent=";
/** How long a call waits for a session's last turn to be closed. The whole call has `CALL_TIMEOUT_MS`. */
const CLOSE_LIMIT_MS = 25_000;
export function serveMcp(argv, env, home) {
    const selfPath = process.argv[1] ?? "";
    const context = { home, env, cwd: process.cwd(), nodeVersion: process.versions.node, selfPath, now: () => new Date() };
    const bridge = createBridge({
        home,
        env,
        selfPath,
        closeLastTurn: async (session) => {
            // Only now: it loads `finalize`, which is most of the CLI, and few windows ever continue a session.
            const { closeLastTurn } = await import("../resume/close_picked.js");
            return await closeLastTurn(context, session, CLOSE_LIMIT_MS);
        },
        keepsNewest: async (session) => wasLocalOnce(home) && (await import("../resume/close_picked.js")).keepsNewest(context, session),
        agentFlag: argv.find((arg) => arg.startsWith(AGENT_FLAG))?.slice(AGENT_FLAG.length) ?? null,
        startedBy: process.ppid,
        get endpoint() {
            return mcpUrl(env);
        },
        localProblem: async (signIn) => {
            if (modeFileUnusable(home))
                return LOCAL.modeFileWhat;
            if (modeAt(home) !== "local")
                return null;
            const due = deleteDue(home);
            if (due !== null)
                return LOCAL.deleteWaits(`${new Date(due).toISOString().slice(0, 16).replace("T", " ")} UTC`);
            // As in the commands (`inThisMode`): that sign-in is there from the first `connect` until everything is deleted.
            if (signIn !== "there")
                return [...(signIn === "none" ? [LOCAL.recordsNothingWhat, LOCAL.recordLabel] : [LOCAL.markerUnusable]), channelCommand(env, selfPath, LOCAL.connectCommand)].join("\n\n  ");
            const { faultFixes, packageFault } = await import("../local_package.js");
            const fault = packageFault(home);
            return fault === null ? LOCAL.noAnswer(channelCommand(env, selfPath, LOCAL.statusCommand)) : [LOCAL.fault(fault), ...faultFixes(home, fault)].join("\n\n  ");
        },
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
        // An agent's window stays open across a switch, so each call goes by the mode of its own moment.
        if (lines.length > 0)
            enterMode(home, env);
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