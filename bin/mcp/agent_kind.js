/**
 * Which agent started this `vibecommit mcp`. One sign-in serves every agent, so the server can no longer tell them apart by their tokens;
 * the bridge names the agent on every request instead, with one of the server's fixed kinds.
 *
 * It is a label, not proof: a program can call itself anything, exactly as it could with a client name of its own.
 *
 * @provenance vibecommit-mcp src/read/pr_record_clients.ts — the `ClientKind` values, retyped
 */
/** What an agent calls itself, without case or punctuation, up to its first difference: `codex-mcp-client`, `Cursor`, `cursor-vscode`. */
const KINDS = [
    // Not plain `claude`: `claude-ai` is the Claude desktop app.
    ["claudecode", "claude_code"],
    ["codex", "codex_cli"],
    ["cursor", "cursor"],
    // `antigravity-client`.
    ["antigravity", "antigravity"],
    ["visualstudiocode", "vscode_copilot"],
    ["vscode", "vscode_copilot"],
    ["windsurf", "windsurf"],
    ["cline", "cline"],
    ["continue", "continue_dev"],
    ["roo", "roo_code"],
    ["kiro", "kiro"],
];
export const UNKNOWN_KIND = "unknown";
function kindOf(name) {
    const plain = name.toLowerCase().replace(/[^a-z0-9]/g, "");
    // The whole name: many names start with these two letters.
    if (plain === "pi")
        return "pi";
    return KINDS.find(([prefix]) => plain.startsWith(prefix))?.[1] ?? UNKNOWN_KIND;
}
/**
 * The name the agent gives at the handshake, then the `--agent=` its setup was written with. In that order: some agents read another
 * agent's MCP setup, and then the flag names the wrong one.
 */
export function agentKind(clientName, flag) {
    const fromName = typeof clientName === "string" ? kindOf(clientName) : UNKNOWN_KIND;
    return fromName === UNKNOWN_KIND && flag !== null ? kindOf(flag) : fromName;
}
//# sourceMappingURL=agent_kind.js.map