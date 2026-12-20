/**
 * CodeRabbit's connections API, from `vibecommit integrations`: create, update or delete the MCP connection for one repository that points at
 * VibeCommit. Each connected repository has its own, under the name the server gives it.
 *
 * ⛔ The API key is read from `CODERABBIT_API_KEY` by the caller, used for these requests and nothing else: never stored, never printed, never
 *   sent anywhere but CodeRabbit's own address. A key goes only to https, or to a loopback address a test stands up.
 * ⛔ The VibeCommit token goes into the one request body that sets the connection's header, and is never printed or kept.
 * ⛔ Nothing here is a body CodeRabbit sent: only a status is ever shown, because an error body can echo what was sent.
 *
 * NOT TRIED AGAINST A LIVE CODERABBIT. The shapes are the documented OpenAPI's (`POST` and `PUT /v1/connections`, `x-coderabbitai-api-key`).
 * `POST` and `PUT` take the same body: `connection` (which requires sourceId, connectionName, description, fieldValues, apiKeys and mcp) and, beside
 * it, `mcpSettings`. The Usage guidance is `mcpSettings.userPrompt` (max 10000); the connection's `description` is display metadata and gets one
 * short sentence. `mcpSettings.custom_headers` (max 3000, a string) is where the follow-up trial's `{{ pr.url }}` header test goes: it is not sent now.
 * ⛔ `PUT` replaces the whole connection and `DELETE` removes it, so a connection is ours only when its name AND its `mcp.serverOrigin` are
 *   VibeCommit's. Someone's own connection that happens to share the name is never overwritten or deleted.
 * ⛔ A key belongs to one CodeRabbit organization, and `find()` can't tell whose connection it is looking at. So nothing is made, replaced or deleted
 *   before `GET /v1/me` has said the key is for the GitHub account being connected (`accountOf`), and our connections carry a MARK in `description`
 *   (`markText`): the GitHub account, the repository and our connection's id. A connection with this repository's name and our address is replaced
 *   or deleted only when its mark names the same account and THIS connection's id. The name and repository are not enough: after a rename, a new
 *   repository under the old name gets the same ones, and its token would land in a connection that sits in the old repository's Review scope.
 *   One marked for another connection, or with no mark (made by hand), is never touched.
 */
const TIMEOUT_MS = 20_000;
export const CODERABBIT_API = "https://api.coderabbit.ai";
/** The sentence a connection's description always starts with: what it is for. The mark follows it. */
export const DESCRIPTION = "Reads the conversations behind a pull request, from VibeCommit.";
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const MARK = new RegExp(`^${escaped(DESCRIPTION)} GitHub account ([a-z0-9][a-z0-9-]{0,38})\\. Repository ([a-z0-9][a-z0-9-]{0,38}/[a-z0-9._-]{1,100})\\. Connection (${UUID})\\.$`);
/** The description of a connection we made: the sentence, then `GitHub account <owner>. Repository <owner/name>. Connection <id>.` */
export const markText = (m) => `${DESCRIPTION} GitHub account ${m.account.toLowerCase()}. Repository ${m.repository.toLowerCase()}. Connection ${m.connectionId.toLowerCase()}.`;
/** A description's mark, parsed strictly: the whole text is exactly what `markText` makes, or there is no mark. */
export function parseMark(description) {
    if (typeof description !== "string")
        return null;
    const m = MARK.exec(description);
    return m === null ? null : { account: m[1], repository: m[2], connectionId: m[3] };
}
/**
 * The GitHub account a key is for, or null when that can't be told: the provider is GitHub, the key is of type `user` (an agentic key passes `/v1/me`
 * but CodeRabbit refuses its changes to connections, and a workspace key needs an organization named), and the organization's login is a GitHub login.
 * Lower case.
 */
export function accountOf(me) {
    if (me.provider === null || me.provider.toLowerCase() !== "github")
        return null;
    if (me.keyType !== "user")
        return null;
    return me.name !== null && /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(me.name) ? me.name.toLowerCase() : null;
}
/**
 * A connection is replaced only when it is the one marked for this account and `connectionId`, the repository's own VibeCommit connection. With no
 * connection yet (`null`) nothing that is there is ever replaced. None of the name at all: a new one. Anything else: blocked.
 */
export function pickConnection(found, account, connectionId) {
    const own = (m) => connectionId !== null && m.account === account.toLowerCase() && m.connectionId === connectionId.toLowerCase();
    const mine = found.filter((f) => f.mark !== null && own(f.mark));
    if (mine.length === 1)
        return { kind: "replace", id: mine[0].id, updatedAt: mine[0].updatedAt };
    if (found.length === 0)
        return { kind: "create" };
    return { kind: "blocked", marks: found.flatMap((f) => (f.mark === null || own(f.mark) ? [] : [f.mark])), unmarked: found.some((f) => f.mark === null), ambiguous: mine.length > 1 };
}
/** The origin of an address, or null when it isn't one. */
const originOf = (v) => {
    if (typeof v !== "string")
        return null;
    try {
        return new URL(v).origin;
    }
    catch {
        return null;
    }
};
const obj = (v) => (v !== null && typeof v === "object" && !Array.isArray(v) ? v : {});
/**
 * CodeRabbit's own address, or, for a test's stand-in, a LOOPBACK address in `CODERABBIT_API_URL`. Any other override is not used: the key goes to
 * CodeRabbit's address or to this machine and nowhere else.
 */
export function codeRabbitBase(env) {
    const raw = env.CODERABBIT_API_URL;
    if (raw === undefined || raw === "")
        return CODERABBIT_API;
    try {
        const u = new URL(raw);
        const loopback = u.hostname === "127.0.0.1" || u.hostname === "localhost" || u.hostname === "[::1]";
        return loopback && (u.protocol === "http:" || u.protocol === "https:") ? u.origin : CODERABBIT_API;
    }
    catch {
        return CODERABBIT_API;
    }
}
export function codeRabbit(fetchImpl, base, key) {
    const call = async (method, path, body) => {
        let res;
        try {
            res = await fetchImpl(new URL(path, base), {
                method,
                headers: { "x-coderabbitai-api-key": key, accept: "application/json", ...(body === undefined ? {} : { "content-type": "application/json" }) },
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
                signal: AbortSignal.timeout(TIMEOUT_MS),
                // The key is a header: never follow it to another address.
                redirect: "error",
            });
        }
        catch {
            return { kind: "no-answer" };
        }
        if (!res.ok)
            return { kind: "refused", status: res.status };
        try {
            return { kind: "ok", value: (await res.json()) };
        }
        catch {
            return { kind: "ok", value: null };
        }
    };
    const connection = (setup, token, updatedAt, mark) => ({
        // The guidance the bot is given. (`custom_headers` would go here too, for the header trial; it is not sent.)
        mcpSettings: { userPrompt: setup.usageGuidance },
        connection: {
            sourceId: "custom",
            connectionName: setup.serverName,
            description: markText(mark),
            fieldValues: {},
            apiKeys: [],
            authKind: "mcp",
            connectionPurpose: "runtime_access",
            policyMode: "read_only",
            mcp: {
                enabled: true,
                serverName: setup.serverName,
                serverUrl: setup.mcpUrl,
                transport: setup.transport,
                authMethod: "api_keys",
                authHeaderName: setup.authHeaderName,
                authHeaderValue: `${setup.authorizationScheme} ${token}`,
            },
            ...(updatedAt === null ? {} : { expectedUpdatedAt: updatedAt }),
        },
    });
    return {
        async me() {
            const a = await call("GET", "/v1/me");
            if (a.kind !== "ok")
                return a;
            // Only the three fields are read; anything else CodeRabbit says is never kept or shown.
            const scope = obj(obj(a.value).scope);
            const text = (v) => (typeof v === "string" && v !== "" ? v : null);
            return { kind: "ok", value: { provider: text(scope.provider), name: text(scope.name), keyType: text(obj(obj(a.value).principal).key_type) } };
        },
        async find(setup) {
            const a = await call("GET", "/v1/connections");
            if (a.kind !== "ok")
                return a;
            const list = obj(a.value).connections;
            // A list without a `connections` array isn't CodeRabbit's answer: it is a failure, never "no connection".
            if (!Array.isArray(list))
                return { kind: "no-answer" };
            const ours = originOf(setup.mcpUrl);
            const found = [];
            for (const c of list.map(obj)) {
                if (c.connectionName !== setup.serverName || ours === null || originOf(obj(c.mcp).serverOrigin) !== ours || typeof c.integrationId !== "string")
                    continue;
                found.push({ id: c.integrationId, updatedAt: typeof c.updatedAt === "string" ? c.updatedAt : null, mark: parseMark(c.description) });
            }
            return { kind: "ok", value: found };
        },
        async save(setup, token, existing, mark) {
            const a = existing === null ? await call("POST", "/v1/connections", connection(setup, token, null, mark)) : await call("PUT", `/v1/connections/${encodeURIComponent(existing.id)}`, connection(setup, token, existing.updatedAt, mark));
            if (a.kind !== "ok")
                return a;
            // A write whose body isn't `ok: true` was not taken.
            return obj(a.value).ok === true ? { kind: "ok", value: existing === null ? "created" : "updated" } : { kind: "no-answer" };
        },
        async remove(id) {
            const a = await call("DELETE", `/v1/connections/${encodeURIComponent(id)}`);
            if (a.kind !== "ok")
                return a;
            return obj(a.value).ok === true ? { kind: "ok", value: null } : { kind: "no-answer" };
        },
    };
}
//# sourceMappingURL=coderabbit.js.map