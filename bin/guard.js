/**
 * THE ONE DOOR TO THE NETWORK. `index.ts` puts `guardedFetch` in the place of `fetch` before anything else runs, for every process of this client.
 *
 * Before each request the mode file is read again:
 *  - In the cloud the request goes out unchanged. Its answer is thrown away if the computer was switched meanwhile, so a sign-in that was under way during
 *    `connect --local` ends with nothing to save.
 *  - In local mode nothing goes out. A request on the list below is answered by the local package, on this computer. Every other one is refused, whatever its
 *    address, and so is a new route that nobody put on the list.
 *  - With a mode file that can't be trusted, or one that changed since this process started, nothing goes out.
 *
 * A LEAF, like `mode.ts`: every hook loads it.
 */
import { deleteDue, enterMode, LOCAL_HOST, LOCAL_ORIGIN, lookAtLocal, modeAt, modeNow } from "./mode.js";
/** What the local package answers: the method and the path, without its query. */
export const ANSWERED_LOCALLY = [
    "POST /ingest/v1/session",
    "POST /ingest/v1/commits",
    "GET /ingest/v1/grants",
    "POST /ingest/v1/grants/sync",
    "POST /mcp",
    "POST /erasure/session/preview",
    "POST /erasure/session",
    "POST /erasure/session/cancel",
    "POST /local/v1/scan-old-sessions",
    "POST /local/v1/repository-facts",
    "POST /local/v1/upload-export",
];
/** Every caller of `fetch` already treats a throw as "no answer", so a refusal needs nothing from any of them. */
class RequestRefused extends TypeError {
    constructor(why) {
        super(`VibeCommit made no request: ${why}`);
        this.name = "RequestRefused";
    }
}
const askPackage = async (home, request, signal) => (await import("./local_package.js")).askPackage(home, request, signal);
/** How many old sessions nobody has read yet (`oldSessionsLeft`). The package knows only the ones it was given. */
const LEFT_HEADER = "x-old-sessions-left";
const urlOf = (input) => new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
async function answerLocally(home, url, init, ask) {
    if (deleteDue(home) !== null)
        throw new RequestRefused("everything recorded here is being deleted");
    const method = (init?.method ?? "GET").toUpperCase();
    if (url.origin !== LOCAL_ORIGIN)
        throw new RequestRefused("this computer is in local mode");
    if (!ANSWERED_LOCALLY.includes(`${method} ${url.pathname}`))
        throw new RequestRefused(`local mode has no answer to ${method} ${url.pathname}`);
    const headers = new Headers(init?.headers);
    headers.delete("authorization");
    const signal = init?.signal ?? undefined;
    signal?.throwIfAborted();
    const body = init?.body == null ? new Uint8Array() : new Uint8Array(await new Response(init.body).arrayBuffer());
    headers.delete(LEFT_HEADER);
    const request = { method, path: `${url.pathname}${url.search}`, headers: Object.fromEntries(headers), body };
    if (url.pathname !== "/mcp")
        return asResponse(await ask(home, request, signal));
    const { oldSessionsLeft, readFirst } = await import("./old_sessions.js");
    // Worked out for each question: a reading goes on between two of them.
    const question = () => {
        const left = oldSessionsLeft(home);
        return left === null ? request : { ...request, headers: { ...request.headers, [LEFT_HEADER]: left } };
    };
    const { savesNow, whenSaved } = await import("./saves_now.js");
    const saves = savesNow(home, process.env);
    let answer = await ask(home, question(), signal);
    // The answer that is there stands when a second can't be had.
    const again = async () => await ask(home, question(), signal).catch(() => answer);
    const first = answer.headers["x-read-first"];
    if (first !== undefined && (await readFirst(home, process.env, first)))
        answer = await again();
    // ⛔ A session that has just ended isn't in the package yet, and of its commits the answer would say that no session made them.
    if (NO_SESSION.test(Buffer.from(answer.body).toString("latin1")) && (await whenSaved(home, process.env, saves)))
        answer = await again();
    return asResponse(answer);
}
/** What the package says of a commit it knows no session for, in the text of its answer. */
const NO_SESSION = /\bno_session\b/;
function asResponse(answer) {
    return new Response(answer.status === 204 || answer.status === 304 ? null : new Uint8Array(answer.body), { status: answer.status, headers: { ...answer.headers } });
}
export function guardedFetch(home, real, ask = askPackage) {
    return async (input, init) => {
        const mode = modeNow(home);
        if (mode === "unreadable")
            throw new RequestRefused("the file that says whether this computer is in local mode can't be read");
        if (mode !== modeAt(home))
            throw new RequestRefused("this computer was switched between local mode and the cloud");
        const url = urlOf(input);
        if (mode === "local")
            return await answerLocally(home, url, init, ask);
        // An address left over from local mode: nobody is there, and even looking up its name would be a request.
        if (url.hostname === LOCAL_HOST)
            throw new RequestRefused("the address is one of local mode's");
        const response = await real(input, init);
        if (modeNow(home) !== "cloud") {
            void response.body?.cancel().catch(() => undefined);
            throw new RequestRefused("this computer was switched to local mode while the server answered");
        }
        return response;
    };
}
/** With `--local`, in either mode. The worker saves what was left waiting when the computer went back to the cloud. */
const LOOKS_AT_LOCAL = ["why", "read", "erase", "__upload-worker"];
/** The first thing every process of this client does. Returns when everything recorded here is to be deleted, or null: the caller sees to that (`delete_local.ts`). */
export function startGuarded(home, env, argv = []) {
    if (LOOKS_AT_LOCAL.includes(argv[0] ?? "") && argv.includes("--local"))
        lookAtLocal(home);
    enterMode(home, env);
    globalThis.fetch = guardedFetch(home, globalThis.fetch);
    return deleteDue(home);
}
//# sourceMappingURL=guard.js.map