/** What the two ways of Local's history to an account share: the move somebody said yes to (`commands/upload_history.ts`), and a session that goes on (`history_first.ts`). */
import { isLocalSlug, normalizeSlug } from "./consent.js";
import { parseRemoteSlug, unnamedSlugsOf } from "./git.js";
import { isSettled, isUpto, noteDone, noteTrouble, readDone } from "./history_state.js";
import { askPackage, packagePatience } from "./local_package.js";
import { readPerClone } from "./machine_state.js";
import { slugConsent } from "./slug_consent.js";
import { boundIdentity } from "./upload_account.js";
const EXPORT = "/local/v1/upload-export";
/** Local's own copy, asked from the cloud's mode: a program on this computer, and no request. */
export const asker = (home) => async (body) => {
    const answer = await askPackage(home, { method: "POST", path: EXPORT, headers: { "content-type": "application/json" }, body: Buffer.from(JSON.stringify(body)) }, packagePatience());
    if (answer.status === 200)
        noteTrouble(home, false);
    return answer;
};
const docOf = ({ status, body }) => {
    try {
        return status === 200 ? JSON.parse(Buffer.from(body).toString("utf8")) : null;
    }
    catch {
        return null;
    }
};
/** Every session that isn't erased, a page at a time. Null: the package gave no answer. */
export async function listSessions(ask) {
    const sessions = [];
    let unreadable = 0;
    for (let after = null;;) {
        const page = docOf(await ask({ schema: 1, after }));
        if (page === null)
            return null;
        sessions.push(...page.sessions);
        unreadable += page.unreadable ?? 0;
        if (page.next === null)
            return { sessions, unreadable };
        after = page.next;
    }
}
/** Where Local's copy of the main file ends. */
export const endOf = ({ files }) => files.find(({ file }) => file === "main")?.spans.at(-1)?.[1] ?? 0;
/** The same for its sub-agents' files. */
export const agentEnds = ({ files }) => Object.fromEntries(files.flatMap(({ file, spans }) => (file === "main" ? [] : [[file, spans.at(-1)?.[1] ?? 0]])));
/** `none`: Local doesn't have it, or it was erased. */
export async function localExport(home, sessionId) {
    const ask = asker(home);
    const answer = await ask({ schema: 1, session_id: sessionId });
    if (answer.status === 404)
        return { kind: "none" };
    const exported = docOf(answer);
    return exported === null ? { kind: answer.status === 503 ? "busy" : "unreadable" } : { kind: "ok", exported, ask };
}
/** A repository's name in the cloud. Behind an ssh alias local mode couldn't ask what the alias stands for; now the client can. */
export function cloudName(repo) {
    const [, alias, owner, name] = /^local:([^/]+)\/([^/]+)\/([^/]+)$/.exec(repo) ?? [];
    return alias === undefined ? repo : (parseRemoteSlug(`git@${alias}:${owner}/${name}.git`) ?? repo);
}
/**
 * Whose account this credential's uploads go to. ⛔ Asked with the credential that is about to be used: the account's name and its credential are two files, and
 * null says that they don't belong together, in a change of accounts. The agents' own folders, which are part of a queue's name, have no say in it.
 */
export const historyAccount = (home, url, { VIBECOMMIT_TOKEN: token }, credential) => boundIdentity(home, { url, env: token === undefined ? {} : { VIBECOMMIT_TOKEN: token } }, credential);
/** May this repository's sessions go to the cloud, as things are now? One with no name of its own is named by its folder, and chosen by its clone. */
export function isChosen(home, slug) {
    if (slugConsent(home)(slug))
        return true;
    return isLocalSlug(slug) && readPerClone(home).some(({ commonDir, slug: remote }) => remote === null && unnamedSlugsOf(commonDir).some((name) => normalizeSlug(name) === normalizeSlug(slug)));
}
/** Write down that this session is in the account now, for this repository, or only which one it is there. */
export function saveMoved(home, { account, id, repo, result, local, upto, agreedMs }) {
    if (readDone(home).some((one) => one.account === account && one.id === id && one.repo === repo && (isSettled(one) || (one.kind === result.kind && one.conversation === result.conversation)) && isUpto(one, upto)))
        return;
    const without = result.without ?? 0;
    const skipped = result.kind !== "known" && (result.skipped === true || readDone(home).some((one) => one.account === account && one.id === id && one.repo === repo && one.skipped === true));
    noteDone(home, { account, id, repo, kind: result.kind, ...(result.conversation === undefined ? {} : { conversation: result.conversation }), ...(local === undefined ? {} : { local }), ...(without > 0 ? { without } : {}), ...(result.partly === true || skipped ? { partly: true } : {}), ...(skipped ? { skipped: true } : {}), upto, ...(agreedMs === undefined ? {} : { agreedMs }) });
}
//# sourceMappingURL=history_moves.js.map