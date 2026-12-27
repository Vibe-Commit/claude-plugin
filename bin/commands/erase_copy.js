/**
 * THE COPY ON THIS COMPUTER OF A SESSION THAT WAS MOVED TO AN ACCOUNT. `erase` in the cloud's mode covers both: what somebody erased must not stay readable
 * with `why --local`, and must not be uploaded once more.
 */
import { existsSync } from "node:fs";
import { changeErased } from "../erased_list.js";
import { notePair, pairOf, readDone } from "../history_state.js";
import { askPackage, endPackage, greetPackage, historyPath, packagePatience } from "../local_package.js";
const post = async (home, path, body) => {
    try {
        const { status, body: answer } = await askPackage(home, { method: "POST", path, headers: { "content-type": "application/json" }, body: Buffer.from(JSON.stringify(body)) }, packagePatience());
        return status === 200 ? JSON.parse(Buffer.from(answer).toString("utf8")) : null;
    }
    catch {
        return null;
    }
    finally {
        endPackage(home);
    }
};
/** Null: this computer has no copy of it. `unreadable`: it has one, and the package that keeps it gives no answer. */
export async function localCopyOf(home, conversationId) {
    const session = readDone(home).find(({ conversation }) => conversation === conversationId.toLowerCase())?.id;
    if (session === undefined || !existsSync(historyPath(home)))
        return null;
    // Erased already, or never there: the package says "not found" for both.
    const preview = await post(home, "/local/v1/upload-export", { schema: 1, session_id: session });
    const id = preview?.session?.conversation_id;
    if (typeof id === "string")
        return { session, id };
    return (await post(home, "/local/v1/upload-export", { schema: 1, after: null })) === null ? "unreadable" : null;
}
/**
 * False: it is still there. ⛔ The list first, as in local mode, and once more at the end. A greeting of the package takes a session off whose last erase was
 * cancelled, until the new one is asked for. So this process greets it before that, and another one's greeting may still have come in between.
 */
export async function eraseLocalCopy(home, conversationId, copy, when) {
    const list = { add: [copy.session] };
    const isWell = typeof (await greetPackage(home)) !== "string";
    if (!changeErased(home, list)) {
        endPackage(home);
        return false;
    }
    // ⛔ Before the package is asked: on the list alone it is an erase already, whatever the answer is.
    notePair(home, conversationId, copy);
    const isAsked = isWell && (await post(home, "/erasure/session", { conversation_id: copy.id, when })) !== null;
    return changeErased(home, list) && isAsked;
}
/**
 * Take back here what the erase in the account had started here. ⛔ Only that: somebody can have erased the copy on this computer on its own, and that stands.
 * `hidden`: it couldn't be taken back, with the package's ID of it. `listed`: it was, and only the list can't be changed now.
 */
export async function keepLocalCopy(home, conversationId) {
    const copy = pairOf(home, conversationId);
    if (copy === null || !existsSync(historyPath(home)))
        return { kind: "kept" };
    const answer = await post(home, "/erasure/session/cancel", { conversation_id: copy.id });
    if (answer === null || answer.status === "started")
        return { kind: "hidden", id: copy.id };
    if (!changeErased(home, { remove: [copy.session] }))
        return { kind: "listed" };
    notePair(home, conversationId, null);
    return { kind: "kept" };
}
//# sourceMappingURL=erase_copy.js.map