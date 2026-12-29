/**
 * A save an agent makes itself (`commit_conversation`), with its known secrets overwritten before it leaves the machine.
 *
 * The hooks overwrite what they upload (`hooks/entry.ts`). A save goes another way, through the bridge, and it used to go as the agent wrote it, so
 * the server saw a secret first. What is written over a secret is the hooks' own (`secrets/overwrite.ts`), and the server scrubs both ways of saving with
 * the same rules, so it stores the label it stored before and a turn keeps its hash.
 *
 * ⛔ WHAT HAS THE FORM OF AN ID IS LEFT ALONE in the fields that hold one. A commit's 40 characters can read as a secret, beside a word like `aws_secret_access_key`
 * in its subject and now and then by themselves, and a commit without its ID can't be linked. Anything else in such a field, a branch's name for example, is read by
 * itself. Everything else is read like a transcript, also what the tool doesn't know: the server refuses that, but only after it has arrived.
 *
 * ⛔ IT THROWS WHEN IT CAN'T READ SOMETHING, such as a record nested thousands deep. The bridge then sends nothing and says so.
 */
import { SAVE_TOOL } from "../hooks/stamp.js";
import { overwriteSecrets, overwriteSecretsInSpan } from "../secrets/overwrite.js";
const SAVE_IDS = new Set(["repo_id", "model", "commit_sha", "branch", "caller_session"]);
const COMMIT_IDS = new Set(["sha", "authored_at"]);
const REWRITE_IDS = new Set(["ancestor_sha", "successor_sha", "match_kind", "patch_id"]);
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const record = (value) => JSON.parse(overwriteSecrets(JSON.stringify(value)));
function read(value) {
    if (typeof value === "string")
        return overwriteSecretsInSpan(Buffer.from(value)).toString("utf8");
    if (Array.isArray(value))
        return value.map(read);
    return isObject(value) ? record(value) : value;
}
/** A commit's, a patch's or a session's. */
const ID = /^(?:[0-9a-f]{7,64}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;
const alone = (value) => (typeof value === "string" && ID.test(value) ? value : record({ value }).value);
/** An object whose IDs are looked at one by one, and whose other fields are read together, as the one record they are. */
function besides(ids, value) {
    if (!isObject(value))
        return read(value);
    const fields = Object.entries(value);
    return { ...Object.fromEntries(fields.filter(([key]) => ids.has(key)).map(([key, id]) => [key, alone(id)])), ...record(Object.fromEntries(fields.filter(([key]) => !ids.has(key)))) };
}
function argument(key, value) {
    if (SAVE_IDS.has(key))
        return alone(value);
    if (key === "recent_git_log" && Array.isArray(value))
        return value.map((commit) => besides(COMMIT_IDS, commit));
    return key === "commit_sha_successor" ? besides(REWRITE_IDS, value) : read(value);
}
/** The arguments of a tool call as they are sent. Only a save is changed. */
export function scrubbedSave(tool, given) {
    if (tool !== SAVE_TOOL)
        return given;
    return isObject(given) ? Object.fromEntries(Object.entries(given).map(([key, value]) => [key, argument(key, value)])) : read(given);
}
//# sourceMappingURL=scrub_save.js.map