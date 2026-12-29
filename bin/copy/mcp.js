/**
 * What `vibecommit mcp` says when it cannot answer a tool call. An AGENT reads these, inside a tool result, and acts on them, so each one
 * says what is true, gives the one command that helps, or says that no command does.
 *
 * Its own module, not a block in `strings.ts`: every agent window runs its own `vibecommit mcp`, and that file is most of the CLI's copy.
 */
export const MCP = {
    notSignedIn: (command) => "VibeCommit isn't signed in on this machine, so this tool can't read the session history yet. " +
        `To sign in, run this command, or ask the person to run it:\n\n  ${command}\n\n` +
        "Then call this tool again. It works without restarting anything.",
    signInEnded: (command) => "VibeCommit's sign-in on this machine has ended. " +
        `To sign in again, run this command, or ask the person to run it:\n\n  ${command}\n\n` +
        "Then call this tool again. It works without restarting anything.",
    signInUnusable: (path, command) => `VibeCommit's saved sign-in can't be used (${path}). ` +
        `To sign in again, run this command, or ask the person to run it:\n\n  ${command}\n\n` +
        "Then call this tool again.",
    // ⛔ NO COMMAND HERE. The person ended this machine's access on purpose, and an agent given a way back would take it.
    machineRevoked: "This machine's access to VibeCommit was revoked, so this tool can't read the session history here. " +
        "Don't try to reconnect it. Tell the person it was revoked and let them decide what to do.",
    lastTurnMissing: "The newest turn of this session is still open and could not be recorded yet, so it is not in this answer. Tell the person, because it holds what was said last.",
    /** ⛔ No command: the agent would run it, and that uploads. */
    lastTurnLocal: "The newest part of this session is not in this answer. Some of it may be from local mode, so it was not uploaded. Tell the person, because it holds what was said last.",
    /** `scrub_call.ts` could not read it. ⛔ Nothing about the record itself: what can't be read can hold a secret. */
    saveUnread: "VibeCommit couldn't check this save for secrets on this machine, so the session wasn't saved and nothing was sent. " +
        "One of its records couldn't be read, for example because it's nested too deeply. Leave that record out and save again, or tell the person.",
    questionUnread: "VibeCommit couldn't check this call for secrets on this machine, so nothing was sent. One of its arguments couldn't be read, for example because it's nested too deeply. " +
        "Call it again with simpler arguments, or tell the person.",
    /** ⛔ It repeats neither the path nor the secret. */
    secretPath: "This file's path holds something that looks like a secret, such as a token, so VibeCommit sent nothing and didn't look the file up. " +
        "To find the sessions behind it, take a commit from `git log` on the file and call `find_conversations` with `commit`.",
    unreachable: "VibeCommit's server can't be reached right now, so this tool has no answer. Try again in a minute.",
    // ⛔ Never "nothing was changed": some of the tools write, and the server may have finished after the agent stopped waiting.
    noAnswerInTime: (seconds) => `VibeCommit's server didn't answer within ${seconds} seconds. If this tool saves something, it may have been saved, so check before you call it again.`,
    serverError: (status) => `VibeCommit's server couldn't answer this call (HTTP ${status}). Nothing here needs fixing. Try again in a minute.`,
    /** The two look the same from here: the lock can't be taken. Only the first one passes, so an agent is told when to stop. */
    signInBusy: "Another VibeCommit process is renewing this machine's sign-in, or this one can't write to ~/.vibecommit, which a sandbox can cause. " +
        "Call this tool again in a few seconds. If the answer is the same, stop and tell the person.",
    otherServer: "VIBECOMMIT_MCP_URL names a different server than the one this machine is signed in to, so the sign-in was not sent there. " +
        "It may come from this project's settings. Unset it, then restart this agent, or ask the person whether they set it on purpose.",
    badAddress: "VIBECOMMIT_MCP_URL is set to an address VibeCommit won't send a sign-in to. It must start with https://. Unset it, then restart this agent.",
};
//# sourceMappingURL=mcp.js.map