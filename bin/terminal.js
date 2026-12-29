/**
 * IS THERE SOMEBODY TO ASK? One rule for every command that asks (`connect`, `auth`, `backfill`).
 *
 * Standard input is a terminal: a person is typing, so the command shows what will happen and asks. That holds when its output goes to a
 * file too (`vibecommit connect | tee log`): the question, and what was printed since the last one, are then shown on the error stream.
 *
 * Anywhere else, which is how agents run commands, running it is the yes. The command takes the narrowest choice, does the work, and prints
 * what it did with the notice that applies. It never refuses and never waits for an answer. The one exception is `--device`.
 */
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { wrap } from "./term.js";
/** A person is typing into this command, so it may ask. */
export function canAsk(ctx) {
    return ctx.stdinIsTty;
}
/**
 * One question and its answer. ⛔ It rejects when the input ends first (Ctrl+D, a closed window), as it does for Ctrl+C: `readline`'s own
 * question then waits for ever, the process ends with nothing else to do, and what the answer "no" would have undone stays.
 *
 * The interface is made for each question: one that exists resumes the input, and a command that asks nothing would wait for it to close.
 */
export async function askLine(input, output, question, terminal) {
    // One that ended at an earlier question says nothing about it again.
    if (input.readableEnded || input.destroyed)
        throw new Error("the input has ended");
    const rl = createInterface({ input, output, ...(terminal === undefined ? {} : { terminal }) });
    try {
        return await new Promise((resolve, reject) => {
            // After the answer, when both come at once. A last line with no line break is no answer: `readline` closes without giving it.
            rl.once("close", () => setImmediate(() => reject(new Error("the input ended before an answer"))));
            rl.question(question).then(resolve, reject);
        });
    }
    finally {
        rl.close();
    }
}
/** A line for a person who watches a command wait for longer than a second. An agent or a script gets nothing: it would read it as an error. */
export function sayWait(text) {
    if (process.stderr.isTTY === true)
        process.stderr.write(`${wrap(text, 2).join("\n")}\n`);
}
/**
 * The streams a command gets. Only a person whose output is redirected needs anything special: they can type and cannot see. Everything
 * still goes to the file as it would on a terminal, and each question first repeats on stderr what led up to it.
 */
export function screenFor(stdinIsTty, stdout, stderr) {
    if (!stdinIsTty || stdout.isTTY === true)
        return { stdout, forQuestion: () => stdout };
    let unseen = "";
    return {
        stdout: new Writable({
            decodeStrings: false,
            write(chunk, _encoding, done) {
                unseen += String(chunk);
                stdout.write(chunk);
                // ⛔ At once, not when the file has taken it: the next chunk would wait here until then, so a question would come without the lines
                // before it, and `process.exit` would lose the last ones.
                done();
            },
        }),
        forQuestion: () => {
            stderr.write(unseen);
            unseen = "";
            return stderr;
        },
    };
}
//# sourceMappingURL=terminal.js.map