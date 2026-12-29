/** What the client says about local mode. Its own module, not a block in `strings.ts`: a hook that speaks loads it, and that file is most of the CLI's copy. */
const FAULTS = {
    missing: "The local package isn't installed any more.",
    "node-missing": "The Node that VibeCommit was set up with isn't there any more.",
    version: "The local package and this client don't fit together.",
    stopped: "The local package stopped before it answered.",
    "unreadable-answer": "The local package gave an answer this client can't read.",
    "old-copy": "Another copy of VibeCommit on this computer is too old to know local mode.",
};
export const LOCAL = {
    updateCommand: "npm install -g @vibe-commit/capture @vibe-commit/local",
    connectCommand: "vibecommit connect --local",
    addHereCommand: "vibecommit connect .",
    turnOnCommand: (names) => (names.length === 0 ? "vibecommit connect" : `vibecommit connect ${names.join(" ")}`),
    toCloudCommand: "vibecommit connect --cloud",
    statusCommand: "vibecommit status",
    whyCommand: "vibecommit why",
    // --- `connect --local` ---
    notInstalledWhat: "The local package isn't installed.",
    notInstalledWhy: "Nothing was changed. Local mode needs `@vibe-commit/local`, which keeps the sessions on this computer.",
    notWorkingWhy: (fault) => `${FAULTS[fault]} Nothing was changed.`,
    notWorkingWhat: "The local package doesn't work.",
    unwritableWhat: "VibeCommit can't write to ~/.vibecommit.",
    unwritableWhy: "This computer's mode is saved there.",
    notBoth: "`--local` and `--cloud` can't be used together.",
    recordsWhat: (summary) => `VibeCommit records ${summary} on this computer.`,
    /** It was off, and the package hasn't taken it back yet. */
    stillOffWhat: (names) => `Still off: ${names}.`,
    stillOffWhy: "VibeCommit's local package hasn't confirmed the change, so nothing is recorded there yet.",
    recordsWhy: "Sessions and commits are kept in ~/.vibecommit/local. Nothing is sent anywhere.",
    recordsNothingWhat: "This computer is in local mode, and records nothing yet.",
    /** What stands in for the account (`local_sign_in.ts`). */
    markerUnusable: "VibeCommit can't use ~/.vibecommit/local/session.json, so its history tools can't answer. The file holds no secret. To write it again:",
    recordLabel: "To record a repository, run in it:",
    recordsNothing: (command) => `To record a repository, run \`${command}\` in it, or name it: \`${command} <owner/repo>\`.`,
    stop: (command) => `To stop recording a repository, run inside it: ${command}`,
    nextStep: (command) => `Work with your agent as usual. Then ask why a line is there: ${command} <file>:<line>`,
    switchedWhat: "Nothing from this computer goes to the cloud any more.",
    signInDeleted: (address) => `The sign-in was deleted here. Your account still lists this computer. To take it off: ${address}`,
    signInLeft: "Part of the cloud sign-in couldn't be deleted from ~/.vibecommit. The next VibeCommit command tries again.",
    queueLeft: (sessions, commits) => `Still waiting to be uploaded: ${sessions} ${sessions === 1 ? "session" : "sessions"} and ${commits} ${commits === 1 ? "commit" : "commits"}. Kept for 14 days, then deleted. They're uploaded only if you go back to the same account in that time and choose their repositories again. To delete them now, delete ~/.vibecommit/state.`,
    running: (count) => (count === 1 ? "1 session is running. It's recorded here from its start, if its repository is chosen." : `${count} sessions are running. They're recorded here from their start, if their repositories are chosen.`),
    noLonger: (names) => `Uploaded until now, and not recorded here: ${names}.`,
    recordThem: "To record them here too",
    tokenIgnored: "VIBECOMMIT_TOKEN is set. Local mode doesn't use it.",
    oldSignIn: (command) => `An older copy of VibeCommit signed in on this computer. It doesn't know local mode, so it can upload what you recorded in it. \`${command}\` deletes that sign-in here.`,
    oldSignInDeleted: (address) => `An older copy of VibeCommit had signed in on this computer. That sign-in is deleted here now, because that copy doesn't know local mode. Your account still lists it. To take it off: ${address}`,
    oldSignInStays: "An older copy of VibeCommit signed in on this computer, and that sign-in couldn't be deleted. Delete these files yourself, if they are there: ~/.vibecommit/credentials.json and ~/.vibecommit/session.json.",
    cloudWasBack: "An older copy of VibeCommit had set itself up for the cloud on this computer, which is in local mode. What it saved for that is deleted here.",
    switchFinished: "The switch to local mode had stopped halfway. It's finished now: the cloud sign-in is deleted from this computer.",
    notLocalYetWhat: "Not local yet: another copy of VibeCommit is too old.",
    notLocalYetWhy: "It has no sign-in to upload with, unless VibeCommit says here that the sign-in is still on this computer. It can still make requests. So nothing is recorded until it's updated or removed. Commits wait for up to 14 days.",
    notCloudWhat: "This computer stays in local mode: another copy of VibeCommit is too old.",
    notCloudWhy: "It doesn't know which sessions you erased here, so it could upload them. Update or remove it, then run this again.",
    copyAt: (path) => `The copy: ${path}`,
    restartClaude: "Then restart Claude Code.",
    // --- `off --local --delete` ---
    cancelDeleteCommand: "vibecommit off --local --delete --cancel",
    deleteCommand: "vibecommit off --local --delete",
    deleteUsage: (command) => `To delete everything VibeCommit recorded on this computer: ${command}. To take that back while it waits, add --cancel. Without these options, it stops one repository.`,
    deleteWhat: (hooks) => `This deletes every session and commit VibeCommit recorded on this computer${hooks ? ", and takes its hooks out of your agents and repositories" : ""}. Your agents' own files stay.`,
    deleteAtOnce: "It happens at once and can't be undone.",
    deleteLater: "It happens in 24 hours. Until then nothing is recorded or shown, and you can cancel.",
    deleteQuestion: "Delete it? [y/N] ",
    deleteDeclined: "Nothing was changed.",
    deleteDone: "Everything VibeCommit recorded on this computer is deleted.",
    /** Which of the two lists stay. Only IDs are in them. */
    deleteKeepsErased: "One file stays, ~/.vibecommit/erased-sessions: the IDs of the sessions you erased, so that they can't come back. It holds nothing else.",
    deleteKeepsDeleted: "One file stays, ~/.vibecommit/deleted-local-sessions: the IDs of the sessions this deletes, so that VibeCommit doesn't upload them by itself if you use an account later. It holds nothing else.",
    deleteKeepsBoth: "Two files stay, and they hold only session IDs. ~/.vibecommit/erased-sessions: the ones you erased, so that they can't come back. ~/.vibecommit/deleted-local-sessions: the ones this deletes, so that VibeCommit doesn't upload them by itself if you use an account later.",
    deleteKeepsPlugin: (command) => `VibeCommit's Claude Code plugin stays, and does nothing now. To take it out: ${command}`,
    deleteNext: (again, toCloud) => `This computer stays in local mode and records nothing. To record here again: ${again}. To use the cloud: ${toCloud}`,
    deleteWaits: (when) => `Everything recorded on this computer is deleted when an agent or a VibeCommit command runs after ${when}. Until then nothing is recorded or shown.`,
    deleteWaitsInCloud: (when) => `What was recorded on this computer in local mode is deleted when an agent or a VibeCommit command runs after ${when}. Until then local mode can't be turned on. The cloud isn't affected.`,
    deleteCancel: (command) => `To cancel: ${command}`,
    deleteCancelled: "The delete was cancelled. Everything is there, and VibeCommit records again.",
    deleteNone: "Nothing is waiting to be deleted.",
    deleteNothing: "VibeCommit has nothing recorded on this computer.",
    deleteStuck: "Something in ~/.vibecommit/local couldn't be deleted. Nothing in it is shown any more, and the next VibeCommit command tries again.",
    deleteLink: (path) => `A link in ~/.vibecommit/local leads to ${path}. VibeCommit deletes nothing behind a link, so that part is still there. Delete it yourself, and the next VibeCommit command deletes the rest.`,
    deleteKeepsHooks: (paths) => `VibeCommit couldn't take its hooks out of: ${paths}. They record nothing any more. You can take them out yourself.`,
    deleteLinkedResume: (paths) => `~/.vibecommit/conversations is a link, and VibeCommit deletes nothing behind a link. \`resume\` left text of a session there, in: ${paths}. Delete that, and nothing else there. The next VibeCommit command deletes the rest.`,
    deleteHeading: "Nothing is recorded on this computer: everything here is waiting to be deleted.",
    deleteMode: "local, stopped: what was recorded here is being deleted, see below",
    // --- old sessions ---
    readOldOption: "vibecommit connect --local --read-old-sessions",
    /** `outside`: the ones run from folders outside a repository. What they worked in is known only once they are read. */
    oldFound: (inside, outside) => {
        const above = outside === 1 ? "was started in a folder that isn't a repository. It's saved only if it" : "were started in folders that aren't repositories. They're saved only if they";
        if (inside === 0)
            return `${outside} earlier ${outside === 1 ? "session" : "sessions"} ${above} worked in what you've chosen.`;
        const found = inside === 1 ? "1 earlier session in what you've chosen is still on this computer." : `${inside} earlier sessions in what you've chosen are still on this computer.`;
        return outside === 0 ? found : `${found} ${outside} more ${above} worked in what you've chosen.`;
    },
    oldQuestion: (count) => {
        const it = count === 1 ? "it" : "them";
        return `Read ${it} too, in the background? With ${it}, \`why\` can answer for commits you already have. [Y/n] `;
    },
    oldLeft: (count, command) => `${count === 1 ? "It wasn't read. To read it" : "They weren't read. To read them"}, so that \`why\` can answer for commits you already have: ${command}`,
    oldLater: (command) => `Earlier sessions can't be read before that. Then run: ${command}`,
    readingStarted: (count, status) => `Reading ${count} earlier ${count === 1 ? "session" : "sessions"} in the background, newest first. \`${status}\` shows how far it is.`,
    readingAlready: (done, of, status) => `Earlier sessions are being ${of === 0 ? "looked for" : `read already: ${done} of ${of} are done`}. \`${status}\` shows how far it is.`,
    lookingAgain: "Earlier sessions are looked through for commits once more, in the background.",
    nothingOld: "Nothing to read: this computer has no earlier session in what you've chosen.",
    cursorOld: "Cursor's old sessions can't be read. New ones are recorded.",
    noReflog: (count, path) => `${count} ${count === 1 ? "session is" : "sessions are"} left out, because git keeps no reflog in ${path}.`,
    folderGone: (count) => `${count} ${count === 1 ? "session is left out, because the folder it ran in no longer exists" : "sessions are left out, because the folders they ran in no longer exist"}.`,
    gitSilent: (count) => `${count} ${count === 1 ? "session wasn't" : "sessions weren't"} looked at, because git didn't answer.`,
    onlyLocal: (backfill) => `\`--read-old-sessions\` belongs to local mode. In the cloud, \`${backfill}\` uploads earlier sessions.`,
    // --- `connect --cloud` ---
    noSignInYet: (finish, stay) => `Nothing is recorded until you're signed in. To sign in: \`${finish}\`. To stay on this computer: \`${stay}\`.`,
    nowCloud: "This computer is in cloud mode now. What was recorded here stays in ~/.vibecommit/local.",
    // --- `why` ---
    noSession: (shas) => `No recorded session matches ${shas}.`,
    /** ⛔ After the way back to the cloud there is no command (null), here and in `notAllRead`: `backfill` uploads them then, and an agent that runs it isn't asked. */
    neverRead: (command) => command === null ? "Sessions from before VibeCommit was set up weren't read in local mode." : `Sessions from before VibeCommit was set up haven't been read. To read them: ${command}`,
    olderThanOldest: (shas, date) => `Older than the oldest session read here${date === null ? "" : ` (${date})`}: ${shas}.`,
    madeOnGithub: (shas) => `Made on GitHub, and no single branch here has the same change: ${shas}.`,
    githubLater: (shas) => `Made on GitHub, and not compared with the commits here yet: ${shas}. Ask again to go on.`,
    twoSessions: (shas) => `More than one session fits, so none is shown: ${shas}.`,
    stillReading: (shas, done, of) => `Earlier sessions are still being read (${done} of ${of}), so there's no answer yet for ${shas}. Ask again later.`,
    notAllRead: (shas, command) => command === null ? `Not every earlier session was read in local mode, so ${shas} may be in one that's left.` : `Not every earlier session has been read, so ${shas} may be in one that's left. To go on reading: ${command}`,
    /** `of`: how many commits went into it. Fewer of them are named when only some changed the file. */
    sameChange: (sha, sources, of) => {
        const names = `${sources.slice(0, 3).join(", ")}${sources.length > 3 ? ", …" : ""}`;
        const shown = sources.length === 1 ? "the session shown is the one that made it" : "the sessions shown are the ones that made them";
        if (of > sources.length)
            return `${sha} holds ${of} commits made here. ${sources.length === 1 ? `One of them, ${names}, changed this file` : `${sources.length} of them changed this file (${names})`}, and ${shown}.`;
        return `${sha} is the same change as ${sources.length === 1 ? names : `${sources.length} commits made here (${names})`}, and ${shown}.`;
    },
    promptsNotShown: (sha, count) => `${count} earlier ${count === 1 ? "prompt" : "prompts"} for ${sha} ${count === 1 ? "isn't" : "aren't"} shown.`,
    noEditFound: (shas) => `No recorded edit names this file, so the prompts shown are those that led up to the commit, whatever they changed: ${shas}.`,
    // --- `status` ---
    modeLabel: "mode",
    modeValue: "local: recorded sessions stay on this computer",
    modeNotYet: "not local yet: nothing is recorded, see below",
    savedLabel: "last saved",
    savingLabel: "saving",
    saving: (view) => view.state === "up_to_date"
        ? "up to date"
        : `${view.state === "sending" ? "going on" : view.state === "waiting_to_retry" ? "waiting to try again" : "not running, tries again on your next agent turn"} · ${view.sessions} ${view.sessions === 1 ? "session" : "sessions"} with turns not saved yet`,
    savingCommits: (waiting, dropped) => [...(waiting > 0 ? [`${waiting} commit ${waiting === 1 ? "record" : "records"} not saved yet`] : []), ...(dropped > 0 ? [`${dropped} dropped, not saved`] : [])].join(", "),
    keptLabel: "kept",
    kept: (size, sessions) => `${sessions} ${sessions === 1 ? "session" : "sessions"}, ${size}, in ~/.vibecommit/local`,
    /** Below `kept`, while the package hasn't read all of them into its index: after an update that makes a new one, for example. ⛔ Not that it is going on: `status` can't tell. */
    keptSearchable: (count) => count === 0 ? "none of them can be searched yet, so answers from the history can miss them" : `${count} of them can be searched so far; answers from the history can miss the rest`,
    earlierLabel: "earlier",
    reading: (done, of) => (of === 0 ? "looking for sessions and their commits" : `${done} of ${of} sessions read, still going`),
    /** Beside a commit with no session: one of these could have been it. */
    someNeverRead: (count, shas) => `${count} earlier ${count === 1 ? "session" : "sessions"} couldn't be read, so ${shas} may be in ${count === 1 ? "it" : "one of them"}.`,
    /** ⛔ No command: another try changes nothing. */
    neverReadable: (count) => `${count} earlier ${count === 1 ? "session" : "sessions"} can't be read: ${count === 1 ? "its file is" : "their files are"} gone, or VibeCommit can't use what's in ${count === 1 ? "it" : "them"}.`,
    readingStopped: (done, of, command) => `${done} of ${of} earlier sessions are read, and nothing is reading the rest. To go on: ${command}`,
    readNowhere: (count) => `${count} ${count === 1 ? "session" : "sessions"} read that ${count === 1 ? "belongs" : "belong"} to nothing you've chosen, so ${count === 1 ? "it isn't" : "they aren't"} kept`,
    readingFailed: (count, command) => `${count} earlier ${count === 1 ? "session" : "sessions"} couldn't be read. To try again: ${command}`,
    unreadable: (count) => `${count} ${count === 1 ? "session is" : "sessions are"} saved, but this version can't read ${count === 1 ? "it" : "them"} yet.`,
    fault: (fault) => `${FAULTS[fault]} Nothing can be saved until that's fixed. Commits wait for up to 14 days. A session waits in its agent's own file, so it's lost if the agent deletes the file first.`,
    /** Each with its command, in the order they are run. */
    fixes: (fault) => fault === "missing" || fault === "node-missing" ? [LOCAL.updateCommand, LOCAL.connectCommand] : [LOCAL.updateCommand],
    fixLabel: "To fix it",
    modeFileWhat: "~/.vibecommit/mode.json can't be used, so VibeCommit makes no requests and saves nothing.",
    modeFileWhy: "That file says whether this computer records to the cloud or only to itself. It's missing or damaged, or other users of this computer can change it.",
    modeFileFix: "Say which one it is:",
    modeFixes: ["vibecommit connect --local", "vibecommit connect --cloud"],
    noAnswerWhat: "VibeCommit's local package gave no answer.",
    noAnswerWhy: "Nothing went anywhere. If the command changes something, it may or may not have been done, and it is safe to run it again.",
    lookLabel: "Try again in a minute. To see whether something is wrong with it:",
    noAnswer: (status) => `VibeCommit's local package gave no answer. Try again in a minute. \`${status}\` shows whether something is wrong with it.`,
    byHand: "one command left for you, see below",
    toolsByHand: (agent) => `In local mode VibeCommit doesn't start ${agent}, so it can't add its history tools to it.`,
    toolsOutByHand: (agent) => `In local mode VibeCommit doesn't start ${agent}, so it can't take its history tools out of it.`,
    noAccount: (what, toCloud) => `\`${what}\` needs a cloud account, and this computer is in local mode. To switch: \`${toCloud}\`.`,
    switchedMeanwhile: "This computer was switched to local mode during the sign-in, so nothing was saved.",
    changedMeanwhile: "This computer's mode was changed while this command was running, so it stopped here.",
    /** Hook notices: one line, at most 120 characters. */
    noticeModeFile: "VibeCommit saves nothing right now: ~/.vibecommit/mode.json can't be used. Run `vibecommit status`.",
    noticeWaiting: "VibeCommit can't save sessions right now: its local package has a problem. Run `vibecommit status`.",
};
//# sourceMappingURL=local.js.map