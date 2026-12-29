/** Does a shell command give a commit this title? It is what tells a commit that the command made from one that somebody else made meanwhile (`outside_commits.ts`). */
/** What stands before a message: `-m "`, `-am '`, `--message=`, `-m $'`, or the line that opens a heredoc. The quote (`\x22`, `\x27`) is told apart, because it has to close again. */
const OPENS = /(?:(?:^|\s)-[a-zA-Z]*m ?|\s--message[= ])(?:\$?([\x22\x27]))?$|<<-?\s*\\?[\x22\x27]?\w+[\x22\x27]?[^\n]*(\n)\s*$/;
/** So far back it can open. */
const OPENS_WITHIN = 400;
/** In so many places it is looked for: a title of one letter can be everywhere in a long script. */
const MAX_PLACES = 100;
/** Is this title the message of a command: all of its first line, in the command as it stands or as the shell reads its quotes? */
export function isMessageIn(command, title) {
    if (title === "")
        return false;
    const squeezed = command.replace(/[ \t]+/g, " ");
    const read = [squeezed, squeezed.replace(/\\([\x22$\x60\\])/g, "$1"), squeezed.replaceAll(`'\\''`, "'").replaceAll(`'"'"'`, "'")];
    return read.some((text) => {
        for (let at = text.indexOf(title), left = MAX_PLACES; at !== -1 && left > 0; at = text.indexOf(title, at + 1), left -= 1) {
            const opened = OPENS.exec(text.slice(Math.max(0, at - OPENS_WITHIN), at));
            if (opened === null)
                continue;
            const after = text.slice(at + title.length, at + title.length + 2);
            const [, quote, heredoc] = opened;
            if (after === "" || after.startsWith("\n") || after === "\\n")
                return true;
            if (heredoc === undefined && (quote === undefined ? /^[\s;&|)]/.test(after) : after.startsWith(quote)))
                return true;
        }
        return false;
    });
}
//# sourceMappingURL=commit_message.js.map