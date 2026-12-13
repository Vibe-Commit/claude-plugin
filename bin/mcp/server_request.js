/**
 * One request from `vibecommit mcp` to the server's `/mcp`, in the protocol's 2026-07-28 form: no session and no handshake, so every
 * request says who is asking. What comes back is the JSON-RPC answer as data; the bridge decides what the agent sees.
 *
 * @provenance vibecommit-mcp src/handshake/protocol.ts — the 2026-07-28 headers and `_meta` keys it requires, retyped
 */
const PROTOCOL_VERSION = "2026-07-28";
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/** A header value has to be plain ASCII; the protocol wraps anything else in base64. */
const headerValue = (text) => (/^[\x21-\x7e]+$/.test(text) ? text : `=?base64?${Buffer.from(text, "utf8").toString("base64")}?=`);
export async function askServer(endpoint, access, agent, request, deps) {
    const call = request.method === "tools/call" ? request : null;
    let status = 0;
    try {
        const res = await deps.fetch(endpoint, {
            method: "POST",
            headers: {
                // The request boundary: the one place this token's plaintext is used here.
                authorization: `Bearer ${access.expose()}`,
                "content-type": "application/json",
                accept: "application/json, text/event-stream",
                "mcp-protocol-version": PROTOCOL_VERSION,
                "mcp-method": request.method,
                ...(call === null ? {} : { "mcp-name": headerValue(call.name) }),
                "x-vibecommit-agent": agent.kind,
            },
            body: JSON.stringify({
                jsonrpc: "2.0",
                id: 1,
                method: request.method,
                params: {
                    ...(call === null ? {} : { name: call.name, arguments: call.arguments }),
                    _meta: {
                        "io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
                        "io.modelcontextprotocol/clientCapabilities": {},
                        "io.modelcontextprotocol/clientInfo": agent.clientInfo,
                        // ⛔ THE ONLY KEY FORWARDED FROM THE AGENT'S OWN `_meta`. Codex puts local folder paths in another one.
                        ...(call === null || call.sessionId === null ? {} : { sessionId: call.sessionId }),
                    },
                },
            }),
            signal: deps.signal,
            // A followed redirect arrives without the sign-in, or carries it somewhere nobody configured.
            redirect: "error",
        });
        status = res.status;
        if (status === 401)
            return { kind: "unauthorized" };
        const body = (await res.json());
        if (isObject(body) && isObject(body.error))
            return { kind: "rpc-error", error: body.error };
        if (isObject(body) && isObject(body.result))
            return { kind: "result", result: body.result };
        return { kind: "http-error", status };
    }
    catch {
        // Headers came and the body was not JSON: the server answered. No headers: it did not.
        return status === 0 || deps.signal.aborted ? { kind: "unreachable" } : { kind: "http-error", status };
    }
}
//# sourceMappingURL=server_request.js.map