/**
 * Who runs this command (`process_ancestry.ts`), for a command that somebody waits for, never for a hook. A `ps` slower than a second, on a busy Mac, made a person's
 * command look like an agent's, and their delete then waited a day. So a command asks once more, with more time, and says so to a person who watches.
 */
import { WAITS } from "./copy/index.js";
import { ANCESTRY_MAX_MS, readAncestry } from "./process_ancestry.js";
import { sayWait } from "./terminal.js";
const SECOND_LOOK_MS = 9_000;
export function commandAncestry(seams = {}, say = sayWait) {
    const now = seams.now ?? Date.now;
    const startedAt = now();
    const names = readAncestry(seams);
    // Any other failure comes at once, and would come again.
    if (names !== null || now() - startedAt < ANCESTRY_MAX_MS)
        return names;
    say(WAITS.whoRunsThis);
    return readAncestry({ ...seams, maxMs: SECOND_LOOK_MS });
}
//# sourceMappingURL=command_ancestry.js.map