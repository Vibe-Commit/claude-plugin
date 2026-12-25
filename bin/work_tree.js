import { existsSync, statSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { nearestExistingPhysical } from "./physical_path.js";
/**
 * The work tree a place belongs to, found by `stat` alone (no spawn): the nearest ancestor holding `.git` (a directory, or
 * the file a linked worktree and a submodule have). ⛔ NEAREST WINS, so a nested repo beats its parent (Q4).
 */
export function workTreeRootOf(path, cache) {
    if (!isAbsolute(path))
        return null;
    const start = nearestExistingPhysical(path);
    if (start === null)
        return null;
    const walked = [];
    let dir = start;
    try {
        if (!statSync(start).isDirectory())
            dir = dirname(start);
    }
    catch {
        return null;
    }
    let found = null;
    for (;;) {
        const known = cache.get(dir);
        if (known !== undefined) {
            found = known;
            break;
        }
        walked.push(dir);
        if (existsSync(join(dir, ".git"))) {
            found = dir;
            break;
        }
        const parent = dirname(dir);
        if (parent === dir)
            break;
        dir = parent;
    }
    for (const visited of walked)
        cache.set(visited, found);
    return found;
}
//# sourceMappingURL=work_tree.js.map