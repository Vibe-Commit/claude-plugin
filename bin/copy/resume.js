/** What `resume` says, to the person at the terminal and, inside a loaded session, to the agent. */
export const RESUME = {
    // --- the list and the two questions ---
    heading: (where) => `Recent sessions in ${where}`,
    everywhere: "every repository you can read",
    row: (n, agent, age, turns, label) => `${n}  ${agent}  ${age}  ${turns}  ${label}`.trimEnd(),
    turns: (n) => (n === 0 ? "open" : `${n} turn${n === 1 ? "" : "s"}`),
    noLabel: "(no text)",
    which: "Which one? ",
    openIn: (choices) => `Open it in: ${choices}   `,
    notUnderstood: (token) => `Not one of the choices: ${token}`,
    cancelled: "Nothing was opened.",
    // --- what happened ---
    /** `cut`: of the oldest of the `loaded` turns, only the end is there. */
    loaded: (loaded, total, cut, agent) => {
        if (!cut && loaded === total)
            return `Loaded ${total} turn${total === 1 ? "" : "s"} into ${agent}.`;
        const what = !cut ? `the last ${loaded} of ${total} turns` : loaded === 1 ? "the end of the last turn" : `the last ${loaded - 1} of ${total} turns, and the end of the one before,`;
        return `Loaded ${what} into ${agent}. The rest is too long to load.`;
    },
    withEarlier: (n) => `It goes on from ${n === 1 ? "an earlier session, which is" : `${n} earlier sessions, which are`} loaded too.`,
    opensWithMessage: (agent) => `${agent} can't open this session as its own, so it starts with a message that tells it to read the conversation.`,
    opening: "Opening it.",
    command: (command) => `    ${command}`,
    toOpen: (command) => `To open it, run: ${command}`,
    /** ⛔ No command: an agent would run it, and that uploads. */
    lastTurnLocal: "The newest part of this session is missing. Some of it may be from local mode, so it wasn't uploaded.",
    lastTurnMissing: "The session's last turn was still open and could not be recorded yet, so it is missing.",
    turnsMissing: (turns) => `Not in the record, so missing here: ${turns}.`,
    otherRepository: (from, here) => `This session is from ${from}. What comes next is recorded in ${here}.`,
    thisFolder: "this folder",
    resuming: (pages) => `Continuing a read that stopped early: ${pages} pages already read.`,
    repositoryUnknown: "This repository's name could not be looked up, so these are from every repository you can read.",
    // --- failures ---
    usage: "vibecommit resume <conversation> --in codex",
    usageFix: "For example:",
    usageWhat: "An argument is not in a shape `resume` accepts.",
    badConversationWhy: "Give one conversation, the value a history tool's result names, or none for the newest.",
    badAgentWhy: "--in takes one agent: claude-code, codex, cursor, antigravity or pi.",
    nothingWhat: (where) => `No recorded session was found in ${where}.`,
    nothingWhy: "Only sessions that were captured and uploaded can be continued.",
    nothingFix: "See what is captured here:",
    allRunningWhat: "Every recent session is still running.",
    allRunningWhy: "Name the one to continue.",
    repositoryUnknownWhat: "This repository's name could not be looked up, so no session was chosen.",
    repositoryUnknownWhy: "Its address comes from `git remote get-url origin`, and from `ssh -G` where the address uses a name from your SSH settings.",
    nameOneFix: "Name the session to continue:",
    notInstalledWhat: (agent) => `${agent} isn't on this machine.`,
    installed: (agents) => `These are: ${agents}.`,
    noAgentWhat: "No agent that can go on with a session was found on this machine.",
    noAgentWhy: "`resume` opens Claude Code, Codex, Pi, and the command lines of Cursor and Antigravity.",
    didNotStart: (agent) => `${agent} did not start.`,
    runItFix: "Run it yourself:",
    ended: (agent, how) => `${agent} ended with ${typeof how === "number" ? `exit code ${how}` : how}.`,
    openAgainFix: "To open the session again:",
    rerunCommand: (conversation, agent) => `vibecommit resume${conversation === null ? "" : ` ${conversation}`}${agent === null ? "" : ` --in ${agent}`}`,
    listCommand: "vibecommit resume",
    // --- inside the loaded session, for the agent ---
    title: (agent) => `Continued from ${agent}`,
    topNote: (notes) => `[About this session: ${notes.join(" ")}]`,
    turnsNotLoaded: (conversation, to) => `Turns 1 to ${to} of conversation:${conversation} are too long to load, all or in part. VibeCommit's resume_session tool can read them.`,
    callsCut: (conversation, n) => `${n} tool call${n === 1 ? "" : "s"} of conversation:${conversation} ${n === 1 ? "has" : "have"} no output here, or ${n === 1 ? "is" : "are"} left out, for lack of room. VibeCommit's resume_session tool can read ${n === 1 ? "it" : "them"}.`,
    earlierNotLoaded: (conversation) => `It goes on from conversation:${conversation}, which is not loaded. VibeCommit's resume_session tool can read it.`,
    newestPartNotHere: (conversation) => `The newest part of conversation:${conversation} was not uploaded, so it is not here.`,
    lastTurnNotHere: (conversation) => `The newest turn of conversation:${conversation} was still open, so it is not here.`,
    turnNotHere: (turn, reason) => `[Turn ${turn} is not here: ${reason}]`,
    leftOut: (what) => `[Not carried over: ${what}]`,
    endOnly: "[the beginning of this message is not loaded]",
    outputLeftOut: "[output not loaded]",
    toolLine: (tool, input, outcome) => `[Tool call: ${tool}${input === "" ? "" : ` ${input}`}${outcome === "" ? "" : ` → ${outcome}`}]`,
    /** After the sentence that names the conversation (`marker.ts`). */
    openingRest: "Read it with VibeCommit's resume_session tool, page after page until it says done. Then say in two or three sentences where the work stopped, and wait for me.",
};
//# sourceMappingURL=resume.js.map