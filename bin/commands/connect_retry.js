/**
 * The command a block on `connect`'s path prints to run it again: the same `connect`, with the names and every accepted argument as given
 * (DX-23, and CLI UX PR-B round prb1 #10). One helper for every such block, so a retry never drops an argument that could upload, such as
 * `--no-backfill`, or `--agent`.
 */
import { AGENT_FLAG_NAMES } from "../copy/history_tools.js";
import { COMMANDS } from "../copy/index.js";
import { channelCommand } from "../install.js";
export function connectRetryCommand(env, selfPath, tokens, options) {
    const flags = [
        ...(options.mode === undefined ? [] : [`--${options.mode}`]),
        ...(options.github != null ? ["--github", options.github] : []),
        ...(options.signIn === true ? ["--sign-in"] : []),
        ...(options.device === true ? ["--device"] : []),
        ...(options.noBackfill === true ? ["--no-backfill"] : []),
        // `--typed` goes only with no names: names plus `--typed` is CONNECT_ARGS_CONFLICT, whose fix line never repeats it.
        ...(options.typed === true && tokens.length === 0 ? ["--typed"] : []),
        ...(options.agents != null ? ["--agents", options.agents.map((id) => AGENT_FLAG_NAMES[id]).join(",")] : []),
        ...(options.agentFlag != null ? [options.agentFlag] : []),
        ...(options.noColor === true ? ["--no-color"] : []),
    ];
    return channelCommand(env, selfPath, [COMMANDS.connect, ...tokens, ...flags].join(" "));
}
//# sourceMappingURL=connect_retry.js.map