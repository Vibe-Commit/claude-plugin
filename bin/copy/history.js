/** Words for moving local mode's history to an account. */
const sessions = (count) => `${count} ${count === 1 ? "session" : "sessions"}`;
export const HISTORY = {
    uploadCommand: (repos) => `vibecommit connect --cloud --upload-history=${repos}`,
    whyLocal: "vibecommit why --local",
    readLocal: "vibecommit read --local",
    heading: (count) => `${sessions(count)} recorded in local mode can be uploaded:`,
    row: (repo, count, where) => `${repo}: ${sessions(count)}${where === null ? "" : `, to ${where}`}`,
    more: (count) => `and ${count} more`,
    personal: "your Personal account",
    whole: "A session is uploaded whole. If it also worked in a repository you haven't chosen, that part goes with it, marked as being about another repository.",
    resumed: "A session in which you type a new prompt later is uploaded with its earlier part, whatever you answer here.",
    linesOnly: "Links that local mode found only by comparing lines aren't uploaded. The account works them out again for commits from the last 30 days. For that it gets the IDs, the file names and hashes of the added lines of commits made on this computer in that time in these repositories, as far as git's reflog still lists them, also those made without an agent.",
    /** Before the question, while an earlier yes is still being carried out. */
    alsoStops: "An upload you agreed to earlier isn't finished yet. A no stops that one too.",
    question: "Upload them? [y/N] ",
    how: (command) => `They weren't uploaded. To upload them: ${command}`,
    /** A no while an earlier yes was still being carried out. */
    noMore: (command) => `The upload is stopped. What has arrived by now stays in your VibeCommit account. To upload the rest: ${command}`,
    /** Nobody was asked, and an earlier yes stands. */
    goesOn: (status) => `The upload that was agreed to before goes on in the background. \`${status}\` shows how far it is.`,
    notInIt: (command) => `Not everything listed here is part of it. To upload the rest too: ${command}`,
    started: (status) => `Uploading in the background. \`${status}\` shows how far it is.`,
    stays: (why, read) => `Everything recorded in local mode stays on this computer too. To read it: \`${why}\` and \`${read}\`. Your agents' search and \`resume\` use the cloud now.`,
    notChosen: (names) => `Recorded on this computer until now, and not chosen for the cloud: ${names}. A session that also worked in a chosen repository is uploaded with its work in these included.`,
    unknownRepo: (names) => `Not uploaded, because nothing was recorded there in local mode or it isn't chosen for the cloud: ${names}.`,
    nothingLeft: (names) => `Everything recorded in local mode was uploaded already: ${names}.`,
    signInChanges: "The sign-in on this computer is being changed, so nothing was uploaded. Run the command again.",
    notRead: "The history recorded in local mode can't be read right now, so nothing of it was uploaded.",
    unreadable: (count) => `${sessions(count)} from local mode can't be read, so ${count === 1 ? "it isn't" : "they aren't"} uploaded. ${count === 1 ? "It stays" : "They stay"} on this computer.`,
    heldHere: (count, command) => `${sessions(count)} from local mode ${count === 1 ? "isn't" : "aren't"} listed here. To upload ${count === 1 ? "it" : "them"} with the links of ${count === 1 ? "its" : "their"} commits: ${command}`,
    /** ⛔ No command: somebody deleted that, and an agent would run it. */
    deletedHere: (count) => `${sessions(count)} from local mode ${count === 1 ? "isn't" : "aren't"} listed, because what local mode recorded of ${count === 1 ? "it" : "them"} was deleted or is about to be.`,
    /** Nobody knows then which ones were deleted, so none is offered. */
    deletedListUnreadable: (count) => `${sessions(count)} ${count === 1 ? "isn't" : "aren't"} listed, because ~/.vibecommit/deleted-local-sessions can't be read. That file says which sessions were deleted from local mode.`,
    /** `status`, for the ones somebody typed in again. ⛔ No command: an agent would run it. `waits`: an agent's delete isn't due yet, and can be taken back. */
    deletedInUse: (count, waits) => count === 1
        ? `1 session was deleted from local mode${waits ? " or is about to be" : ""}, so nothing more of it is uploaded, even after the new prompt in it.`
        : `${count} sessions were deleted from local mode${waits ? " or are about to be" : ""}, so nothing more of them is uploaded, even after the new prompts in them.`,
    deletedCopiesInUse: (count, waits) => count === 1
        ? `1 session is a copy of one that was deleted from local mode${waits ? " or is about to be" : ""}, so it isn't uploaded, even after the new prompt in it.`
        : `${count} sessions are copies of ones that were deleted from local mode${waits ? " or are about to be" : ""}, so they aren't uploaded, even after the new prompts in them.`,
    deletedListInTheWay: "~/.vibecommit/deleted-local-sessions can't be read. It says which sessions were deleted from local mode. Until it can be read, VibeCommit uploads by itself only sessions that began after the last switch to the cloud.",
    onlyCloud: "`--upload-history` belongs to the cloud. Use it with `--cloud`.",
    /** ⛔ No command in it: `backfill` would take every earlier session along, and an agent that runs it isn't asked. A prompt is a person's. `after`: the clock has to get there first. */
    held: (count, after) => {
        const prompt = `type a new prompt in it${after === null ? "" : ` after ${after}`}.`;
        return count === 1
            ? `1 session isn't fully uploaded: part of it may be from local mode. To upload it anyway, ${prompt}`
            : `${count} sessions aren't fully uploaded: parts of them may be from local mode. To upload one anyway, ${prompt}`;
    },
    /** That is more than a day away. */
    heldLong: (toLocal, toCloud) => `This computer's clock says that the switch to the cloud is still to come. If the clock is wrong, set it right. If it's right, run \`${toLocal}\` and then \`${toCloud}\`. You sign in and choose your repositories again. After that, a new prompt is enough.`,
    label: "history",
    running: (done, of) => (of === 0 ? "starting to upload" : `${done} of ${sessions(of)} from local mode uploaded, still going`),
    /** Its last turn is closed with the upload, so nobody may be in the middle of it. */
    waits: "The next session was used in local mode a short while ago. Its upload waits until 30 minutes after that.",
    stopped: (done, of, command) => `${done} of ${sessions(of)} from local mode are uploaded, and nothing is uploading the rest. To go on: ${command}`,
    moved: (count) => `${sessions(count)} from local mode uploaded`,
    there: (count) => `${sessions(count)} ${count === 1 ? "is" : "are"} in your account already and ${count === 1 ? "stays as it is" : "stay as they are"} there. Commit links that only VibeCommit Local found aren't added to ${count === 1 ? "it" : "them"}.`,
    left: (count) => `${sessions(count)} from local mode couldn't be uploaded. ${count === 1 ? "It's" : "They're"} still on this computer.`,
    without: (count) => `${count} ${count === 1 ? "commit has" : "commits have"} no link to a session in your account, because nobody can say there which prompt made ${count === 1 ? "it" : "them"}.`,
    partly: (count) => `${sessions(count)} ${count === 1 ? "is" : "are"} missing something in your account: a line that is too long for an upload, the work of a sub-agent, or a part that can't be read on this computer any more. What this computer has of ${count === 1 ? "it" : "them"} stays here.`,
    trouble: "VibeCommit's local package gave no answer. A session that began in local mode waits up to 10 minutes for it, and is then uploaded without the commit links from local mode.",
    notSaved: (count, commits) => `Not saved in local mode yet: ${sessions(count)} and ${commits} ${commits === 1 ? "commit" : "commits"}. The next \`why --local\` or \`read --local\` saves them.`,
    eraseBoth: "It was recorded in local mode first. That copy on this computer is erased with it.",
    erasedHere: "The copy from local mode on this computer is erased too.",
    hiddenHere: "The copy from local mode on this computer is hidden too, and deleted after the same time.",
    notErasedHere: (command) => `The copy from local mode is still on this computer. To erase it: ${command}`,
    stillHiddenHere: (command) => `The copy from local mode on this computer couldn't be taken back. It is still hidden and will be deleted. To take it back: ${command}`,
    cancelHereCommand: (id) => `vibecommit erase --local --cancel ${id}`,
    eraseHereCommand: (id) => `vibecommit erase --local ${id}`,
    inAccount: (command) => `There is a copy in your VibeCommit account too. To erase that one: ${command}`,
    maybeInAccount: (command) => `If the session was uploaded, that copy is still in your VibeCommit account. To erase it: ${command}`,
    nothingHere: "There is nothing from local mode on this computer.",
    beingDeleted: "Nothing was uploaded, because the history from local mode is waiting to be deleted.",
};
//# sourceMappingURL=history.js.map