/**
 * Session names: the name of a session that touched several repositories, for the request that carries the span it was withheld from.
 *
 * A multi-repository copy withholds the `custom-title` / `ai-title` records, byte for byte as 0.19.3 does (`redact.ts`). When it does, `readSpan`
 * remembers the record's name here against the compressed bytes it returns, and `attemptSend` adds `X-Session-Name` to the request that carries exactly
 * those bytes. The transcript body is not touched. The name goes with EVERY copy of the session, to whatever organization the copy goes to: anyone who can
 * read that repository's copy sees it, even if the session was mostly about another repository.
 */
const NAMES = new WeakMap();
/** The longest name (in code points, as the server counts a title) that is sent; a longer one is not. Keeps the header far under the server's own limit. */
export const MAX_SESSION_NAME_CHARS = 500;
/** A name that can be sent: not blank, and at most `MAX_SESSION_NAME_CHARS` code points. An unusable one is skipped where names are collected, so it never hides a usable one. */
export function usableSessionName(name) {
    return name.trim() !== "" && [...name].length <= MAX_SESSION_NAME_CHARS;
}
/** Remember the span's name against the bytes `readSpan` returns: the latest custom name, else the latest automatic one. */
export function rememberSessionName(body, names) {
    const name = names.custom ?? names.ai;
    if (name === undefined)
        return;
    NAMES.set(body, `${names.custom !== undefined ? "custom" : "ai"}.${name}`);
}
/**
 * `X-Session-Name` for the request that carries `body`: `custom.<base64url of the UTF-8 name>` or `ai.<...>`. `undefined` when the span withheld
 * no usable name (see `usableSessionName`).
 */
export function sessionNameHeader(body) {
    const tagged = NAMES.get(body);
    if (tagged === undefined)
        return undefined;
    const dot = tagged.indexOf(".");
    const name = tagged.slice(dot + 1);
    if (!usableSessionName(name))
        return undefined;
    return `${tagged.slice(0, dot)}.${Buffer.from(name, "utf8").toString("base64url")}`;
}
//# sourceMappingURL=session_name.js.map