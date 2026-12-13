/**
 * Where this client may send a credential: https anywhere, or plain http to this machine.
 *
 * A LEAF, so `vibecommit mcp` can check its address without loading the whole upload client (`post.ts`).
 */
/**
 * Loopback hosts, the only place a plaintext ingest URL is tolerated.
 * The contract test needs `http://127.0.0.1:<port>`; nothing else does.
 */
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);
/**
 * `/cso` finding 2 (2026-08-09), MEDIUM. The override used to be passed to
 * `fetch` unexamined, so `http://` put `Authorization: Bearer vcik_…` on the
 * wire in cleartext — and the ingest credential is long-lived with no rotation
 * by design, so one interception is a durable compromise rather than a
 * 15-minute one.
 */
export function isAllowedIngestUrl(raw) {
    let url;
    try {
        url = new URL(raw);
    }
    catch {
        return false;
    }
    if (url.protocol === "https:")
        return true;
    return url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname);
}
//# sourceMappingURL=allowed_url.js.map