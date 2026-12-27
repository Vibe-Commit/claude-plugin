/**
 * This computer's own key: 32 random bytes in capture's state folder, never sent anywhere. `read` seals a kept place with it, and `resume` signs the two
 * messages around a carried-over conversation, so that capture can tell its own from text that only looks like them.
 *
 * ⛔ ONE KEY FOR THE COMPUTER, IN BOTH MODES. With another key after a switch, a session carried over before it would look damaged, and nothing of it would be
 * recorded (`resume/carried_over.ts`).
 */
import { randomBytes } from "node:crypto";
import { linkSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { machineDir } from "./mode.js";
const KEY_FILE = "read-partial.key";
const folder = (home) => join(machineDir(home), "state");
function keyAt(path) {
    if (!lstatSync(path).isFile())
        return null;
    const hex = readFileSync(path, "utf8").trim();
    return /^[0-9a-fA-F]{64}$/.test(hex) ? Buffer.from(hex, "hex") : null;
}
/** The key, made on first use when `create`. Null when it cannot be read or made. */
export function sealKey(home, create) {
    const path = join(folder(home), KEY_FILE);
    try {
        return keyAt(path);
    }
    catch {
        if (!create)
            return null;
    }
    const made = `${path}.${process.pid}.${randomBytes(4).toString("hex")}`;
    try {
        mkdirSync(folder(home), { recursive: true, mode: 0o700 });
        writeFileSync(made, `${randomBytes(32).toString("hex")}\n`, { mode: 0o600, flag: "wx" });
        try {
            // ⛔ Never over a key that is there: two first uses at once must end with one key, or what the first one signed is worth nothing.
            linkSync(made, path);
        }
        catch {
            // Another process was first, and its key is the one read below.
        }
        return keyAt(path);
    }
    catch {
        return null;
    }
    finally {
        rmSync(made, { force: true });
    }
}
//# sourceMappingURL=seal_key.js.map