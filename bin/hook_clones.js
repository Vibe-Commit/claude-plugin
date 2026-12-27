/** The clones that got our git hooks in local mode, so that `off --local --delete` can take them out of every one. It lies with the local records and goes with them. */
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { machineDir, modeAt } from "./mode.js";
import { stateDir } from "./paths.js";
const listPath = (home) => join(stateDir(home), "hook-clones");
/** Local mode's list, asked from the cloud's mode. */
export const localClones = (home) => clonesIn(join(machineDir(home), "local", "state", "hook-clones"));
export const hookClones = (home) => clonesIn(listPath(home));
function clonesIn(path) {
    try {
        return readFileSync(path, "utf8").split("\n").flatMap((line) => {
            try {
                const path = JSON.parse(line);
                return typeof path === "string" ? [path] : [];
            }
            catch {
                return []; // the empty end, or a line that was cut off
            }
        });
    }
    catch {
        return [];
    }
}
/** Never throws: a hook that can't be noted still does its work. In the cloud's mode nothing is noted. */
export function noteHookClones(home, clones) {
    if (modeAt(home) !== "local")
        return;
    try {
        const known = new Set(hookClones(home));
        const more = [...new Set(clones)].filter((clone) => !known.has(clone));
        if (more.length === 0)
            return;
        mkdirSync(dirname(listPath(home)), { recursive: true, mode: 0o700 });
        // The line break first: what a stop in the middle of a line left stays a line of its own.
        appendFileSync(listPath(home), more.map((clone) => `\n${JSON.stringify(clone)}`).join(""), { mode: 0o600 });
    }
    catch {
        // `off --local --delete` also looks at the sessions' own records.
    }
}
//# sourceMappingURL=hook_clones.js.map