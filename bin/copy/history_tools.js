/** What `connect` and `backfill` say about VibeCommit's history tools, and what to ask an agent once it has them. */
/** What each agent is called in a sentence. */
export const AGENT_NAMES = { "claude-code": "Claude Code", "codex-cli": "Codex", cursor: "Cursor", antigravity: "Antigravity", pi: "Pi" };
/** What `--agents` is given for it in a printed command. */
export const AGENT_FLAG_NAMES = { "claude-code": "claude-code", "codex-cli": "codex", cursor: "cursor", antigravity: "antigravity", pi: "pi" };
export const HISTORY_TOOLS = {
    // --- the question, at a terminal ---
    heading: "Which agents get VibeCommit's history tools?",
    /** ⛔ SETTLED WORDING (the Release 1 design). It is what the person says yes to when they pick an agent. */
    access: "VibeCommit adds its history tools to the agents you pick. They can read every session you can read.",
    has: "has them",
    byPlugin: "set up by the plugin",
    all: "all",
    none: "none",
    answers: (enterPicksAll) => `Numbers like 1 2, all or none. Enter ${enterPicksAll ? "picks all" : "changes nothing"}: `,
    notUnderstood: (token) => `Not one of the choices: ${token}`,
    // --- what was done ---
    reportHeading: "VibeCommit's history tools",
    added: "added",
    already: "already there",
    stillOff: "repaired, and still turned off",
    removed: "removed",
    failed: "not added, see below",
    notRemoved: "not removed, see below",
    foldersLeft: "added, but not for every folder, see below",
    needsPackage: "needs the npm package, see below",
    absent: "not found on this machine",
    failedWhat: (agent) => `The history tools could not be added to ${agent}.`,
    notRemovedWhat: (agent) => `The history tools could not be removed from ${agent}.`,
    folderLeftWhat: (agent, folder) => `${agent} still has an older VibeCommit entry for ${folder}. It could not be removed, and there it is the one ${agent} uses.`,
    runThis: "To do it yourself, run:",
    addToFile: (file) => `To do it yourself, add this to ${file}:`,
    removeFromFile: (file) => `To do it yourself, take this entry out of ${file}:`,
    packageFirst: (agents) => `To add them to ${agents}, install the npm package first. This copy of VibeCommit moves with each update:`,
    // --- where nobody could be asked ---
    canRead: (agent) => `From its next session on, ${agent} can read every session you can read.`,
    undo: (agent, command) => `To take the history tools out of ${agent} again: ${command}`,
    undoInFile: (agent, file) => `To take the history tools out of ${agent} again, remove "vibecommit" from ${file}.`,
    anyAgent: "<claude-code|codex|cursor|antigravity|pi>",
    leftOut: (agent, command) => `${agent} does not have VibeCommit's history tools. To add them: ${command}`,
    notRecognized: (command) => `No agent got VibeCommit's history tools, because none was recognized as running this. To add them: ${command}`,
    // --- what next ---
    ask: (agent, question) => `Ask ${agent}: ${question}`,
    startThenAsk: (agent, question) => `Start a new session in ${agent}, then ask: ${question}`,
    question: (agent, where, date) => `what did I ask ${agent} about in ${where} on ${date}?`,
    startThenRecall: (agent) => `Start a new session in ${agent}, then ask it what you worked on.`,
    nothingYet: (agent) => `Nothing from this machine has been uploaded yet. Use ${agent} as usual, then ask it what you worked on.`,
    nothingYetStart: (agent) => `Nothing from this machine has been uploaded yet. Start a new session in ${agent}, use it as usual, then ask it what you worked on.`,
};
//# sourceMappingURL=history_tools.js.map