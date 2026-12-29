/**
 * What goes to a history tool, from an agent or from a command, with its known secrets overwritten before it leaves the machine.
 *
 * What is written over a secret is the hooks' own (`secrets/overwrite.ts`), and the server scrubs both ways of saving with the same rules, so of a save it stores the
 * label it stored before and a turn keeps its hash. In a question the same secret always becomes the same text, or a `cursor` would no longer fit its question.
 *
 * ⛔ WHAT HAS THE FORM OF AN ID IS LEFT ALONE in the fields that hold one. A commit's 40 characters can read as a secret, beside a word like `aws_secret_access_key`
 * in its subject and now and then by themselves, and a commit without its ID can't be linked or found. A question's names and paths are changed only for a real secret, not for
 * digits that could be a card's. Everything else is read like a transcript, also what the tool doesn't know, its name included: the server refuses that, but only after it has arrived.
 *
 * ⛔ IT THROWS WHEN IT CAN'T READ SOMETHING, such as a record nested thousands deep. The bridge then sends nothing and says so.
 */
import { SAVE_TOOL } from "../hooks/stamp.js";
import { holdsSecret, overwriteSecrets, overwriteSecretsInSpan } from "../secrets/overwrite.js";
const SAVE_IDS = new Set(["repo_id", "model", "commit_sha", "branch", "caller_session"]);
const SAVE_PARTS = new Set(["transcript_records", "transcript_file_location"]);
const COMMIT_IDS = new Set(["sha", "authored_at"]);
const REWRITE_IDS = new Set(["ancestor_sha", "successor_sha", "match_kind", "patch_id"]);
/** In a question: ids, names, addresses, paths, dates and words of the tool's own. */
const QUESTION_NAMES = new Set([
    ...["conversation", "conversation_id", "repository_id", "commit", "commits", "pr_commits", "pull_request", "caller_session", "caller"],
    ...["repo", "org", "path", "file", "ref", "rev", "name", "client_name", "left", "right", "known_hashes"],
    ...["since", "until", "turns", "view", "side", "scope"],
]);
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
/** The rules read a record's values. What the agent called them itself goes out too. */
function renamed(value) {
    if (Array.isArray(value))
        return value.map(renamed);
    return isObject(value) ? Object.fromEntries(Object.entries(value).map(([key, field]) => [record({ key }).key, renamed(field)])) : value;
}
/** An object whose known fields are looked at one by one, and whose others are read together, as the one record they are. */
function besides(value, one) {
    if (!isObject(value))
        return read(value);
    const rest = {};
    const known = {};
    for (const [key, field] of Object.entries(value)) {
        const done = one(key, field);
        if (done === null)
            rest[key] = field;
        else
            known[key] = done[0];
    }
    return { ...known, ...renamed(record(rest)) };
}
const ids = (names) => (key, value) => (names.has(key) ? [alone(value)] : null);
function savePart(key, value) {
    if (SAVE_IDS.has(key))
        return [alone(value)];
    if (key === "recent_git_log" && Array.isArray(value))
        return [value.map((commit) => besides(commit, ids(COMMIT_IDS)))];
    if (key === "commit_sha_successor")
        return [besides(value, ids(REWRITE_IDS))];
    return SAVE_PARTS.has(key) ? [read(value)] : null;
}
const isPlainName = (value) => ID.test(value) || !holdsSecret(value);
function named(value) {
    if (typeof value === "string")
        return isPlainName(value) ? value : alone(value);
    if (Array.isArray(value))
        return value.map(named);
    return isObject(value) ? Object.fromEntries(Object.entries(value).map(([key, one]) => [named(key), named(one)])) : value;
}
/** The server gave the `cursor`, and it holds nothing of the question's words. */
const questionPart = (key, value) => (key === "cursor" ? [value] : QUESTION_NAMES.has(key) ? [named(value)] : null);
/** The arguments of a tool call as they are sent. */
export function scrubbedArguments(tool, given) {
    if (tool === SAVE_TOOL)
        return besides(given, savePart);
    if (!isObject(given))
        return read(given);
    // The branch a count is for, which the answer only repeats: left out, because a changed name would be another branch's.
    const { ref, ...others } = given;
    return besides(typeof ref === "string" && !isPlainName(ref) ? others : given, questionPart);
}
/** A tool's name as it is sent. A name nobody knows is the server's to refuse. */
export const scrubbedTool = (tool) => named(tool);
/** Does the question ask about a file whose own path holds a secret? ⛔ Then it isn't asked: with the secret overwritten the answer would be that nothing was found. */
export function asksForSecretPath(tool, given) {
    if (tool === SAVE_TOOL || !isObject(given))
        return false;
    return [given.path, given.file].some((path) => typeof path === "string" && !isPlainName(path));
}
//# sourceMappingURL=scrub_call.js.map