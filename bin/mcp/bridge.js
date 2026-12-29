/**
 * `vibecommit mcp`: the history tools, for any agent, with the one sign-in this machine already has.
 *
 * ```
 *   agent ── stdio, the agent's protocol version ──► bridge ── HTTPS, 2026-07-28, the saved sign-in ──► /mcp
 * ```
 *
 * It answers the handshake and the tool list itself and forwards only tool calls, so an agent sees the same server before and after
 * sign-in, and the protocol the agent speaks has nothing to do with the one the server does.
 *
 *  - ⛔ THE SIGN-IN IS READ FROM DISK ON EVERY CALL. Signing in, switching accounts and being revoked all take effect in an agent that is
 *    already running, and a refresh another process made is found instead of repeated.
 *  - The packaged tool list is what an agent sees before sign-in. After it the server's own list replaces it, and the agent is told once.
 *  - A failure is a tool RESULT with `isError`, never a protocol error: agents show the first to the model and often hide the second.
 */
import { MCP } from "../copy/mcp.js";
import { setUpCommandFor } from "../install.js";
import { authorizedAccessToken, rotateUnderLock } from "../oauth/authorized.js";
import { CLIENT_VERSION } from "../version.js";
import { agentKind } from "./agent_kind.js";
import { CALLER_SESSION_ARG, SAVE_TOOL } from "../hooks/stamp.js";
import { callerSession } from "./caller_session.js";
import { asksForSecretPath, scrubbedArguments, scrubbedTool } from "./scrub_call.js";
import { askServer } from "./server_request.js";
import { PACKAGED_INSTRUCTIONS, PACKAGED_TOOLS } from "./tool_list.js";
/** Every version whose handshake and tool messages are the ones below, newest first. An agent that asks for another is offered the newest. */
const AGENT_PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
/** A tool call waits this long. Longer than the server takes, short enough that an agent gets an answer and not a hang. */
export const CALL_TIMEOUT_MS = 60_000;
/** The server's tool list is asked for while the agent starts, so it gets little time: the packaged list is always there. */
export const LIST_TIMEOUT_MS = 3_000;
const RPC = { parse: -32700, invalidRequest: -32600, methodNotFound: -32601, invalidParams: -32602, internal: -32603 };
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const isId = (value) => typeof value === "string" || typeof value === "number";
const text = (value, fallback) => (typeof value === "string" && value !== "" ? value : fallback);
/** The session a call says it comes from: Codex's `sessionId`, or Antigravity's root conversation, the one its sub-agents are recorded under. */
function sessionIn(meta) {
    const id = isObject(meta) ? (meta.sessionId ?? meta["antigravity.google/root_conversation_id"]) : null;
    return typeof id === "string" ? id : null;
}
/** The tool that hands over a whole session to be continued. */
const RESUME_TOOL = "resume_session";
/** What a page of `resume_session` says about the session it is of, or null for any other answer. */
function sessionShown(result) {
    const [part] = Array.isArray(result.content) ? result.content : [];
    try {
        const page = isObject(part) && typeof part.text === "string" ? JSON.parse(part.text) : null;
        return isObject(page) && isObject(page.conversation) ? page.conversation : null;
    }
    catch {
        return null;
    }
}
const toolError = (message) => ({ content: [{ type: "text", text: message }], isError: true });
/** The server's result without the two fields only its own protocol version has. */
function agentResult(result) {
    const { resultType: _resultType, _meta, ...rest } = result;
    return rest;
}
export function createBridge(deps) {
    let agent = { kind: agentKind(null, deps.agentFlag), clientInfo: { name: "vibecommit", version: CLIENT_VERSION } };
    /** The list the agent has, as JSON, when it is the packaged one. `null`: it has none yet, or the server's. */
    let packagedListShown = false;
    const withCallerSession = callerSession(deps);
    const inFlight = new Map();
    const refreshes = new Set();
    const signInDeps = { home: deps.home, fetch: deps.fetch, nowMs: deps.nowMs };
    const tracked = (work) => {
        refreshes.add(work);
        void work.finally(() => refreshes.delete(work)).catch(() => undefined);
        return work;
    };
    /** Ask the server with the sign-in on disk. A 401 refreshes once and asks once more: two statements and no loop (`readWithSession`'s rule). */
    async function ask(endpoint, request, signal) {
        const to = { ...signInDeps, endpoint };
        const first = await tracked(authorizedAccessToken(to));
        if (first.kind !== "ok")
            return { kind: "not-authorized", authorized: first };
        const answer = await askServer(endpoint, first.access, agent, request, { fetch: deps.fetch, signal });
        if (answer.kind !== "unauthorized")
            return answer;
        const second = await tracked(rotateUnderLock(to, first.refresh));
        if (second.kind !== "ok")
            return { kind: "not-authorized", authorized: second };
        return await askServer(endpoint, second.access, agent, request, { fetch: deps.fetch, signal });
    }
    /** The server's own list, or `null` when there is no sign-in or no answer in time. */
    async function serverTools() {
        if (deps.endpoint === null)
            return null;
        const limit = deps.listTimeoutMs ?? LIST_TIMEOUT_MS;
        let timer;
        // A race and not an abort: the refresh under `ask` must run to its save whatever the agent was told meanwhile.
        const late = new Promise((resolve) => { timer = setTimeout(() => resolve(null), limit); });
        const asked = ask(deps.endpoint, { method: "tools/list" }, AbortSignal.timeout(limit)).then((answer) => (answer.kind === "result" && Array.isArray(answer.result.tools) ? answer.result.tools : null), () => null);
        try {
            return await Promise.race([asked, late]);
        }
        finally {
            clearTimeout(timer);
        }
    }
    async function listTools() {
        const tools = await serverTools();
        packagedListShown = tools === null;
        return { tools: tools ?? PACKAGED_TOOLS };
    }
    /** A call just worked, so there is a sign-in now. If the agent still has the packaged list and the server's differs, say so, once. */
    async function offerServerList() {
        if (!packagedListShown)
            return;
        packagedListShown = false;
        const tools = await serverTools();
        if (tools === null)
            packagedListShown = true;
        else if (JSON.stringify(tools) !== JSON.stringify(PACKAGED_TOOLS))
            deps.send({ jsonrpc: "2.0", method: "notifications/tools/list_changed" });
    }
    function notAuthorized(authorized) {
        const command = setUpCommandFor(deps.env, deps.selfPath);
        switch (authorized.kind) {
            case "no-session":
                if (authorized.otherServer === true)
                    return MCP.otherServer;
                return authorized.load.kind === "absent" || authorized.load.kind === "ok"
                    ? MCP.notSignedIn(command)
                    : MCP.signInUnusable(authorized.load.path, command);
            case "expired":
                return authorized.machineRevoked === true ? MCP.machineRevoked : MCP.signInEnded(command);
            case "busy":
                return MCP.signInBusy;
            case "unreachable":
                return authorized.status === undefined ? MCP.unreachable : MCP.serverError(authorized.status);
            case "malformed":
                return MCP.unreachable;
        }
    }
    async function callTool(id, params) {
        const given = isObject(params) ? params : {};
        const name = given.name;
        if (typeof name !== "string" || name === "") {
            deps.send({ jsonrpc: "2.0", id, error: { code: RPC.invalidParams, message: "tools/call needs the name of a tool" } });
            return;
        }
        const reply = (result) => deps.send({ jsonrpc: "2.0", id, result });
        if (deps.endpoint === null)
            return reply(toolError(MCP.badAddress));
        const sessionId = sessionIn(given._meta);
        const cancel = new AbortController();
        const limitMs = deps.callTimeoutMs ?? CALL_TIMEOUT_MS;
        const late = AbortSignal.timeout(limitMs);
        inFlight.set(id, cancel);
        try {
            const endpoint = deps.endpoint;
            const asked = withCallerSession(agent, name, given.arguments ?? {});
            let sent;
            try {
                if (asksForSecretPath(name, asked))
                    return reply({ content: [{ type: "text", text: MCP.secretPath }] });
                sent = scrubbedArguments(name, asked);
            }
            catch {
                return reply(toolError(name === SAVE_TOOL ? MCP.saveUnread : MCP.questionUnread));
            }
            const call = () => ask(endpoint, { method: "tools/call", name: scrubbedTool(name), arguments: sent, sessionId }, AbortSignal.any([cancel.signal, late]));
            let answer = await call();
            let note = null;
            const shown = name === RESUME_TOOL && answer.kind === "result" && isObject(sent) && sent.cursor === undefined ? sessionShown(answer.result) : undefined;
            const session = shown?.session_id;
            const isAnother = typeof session === "string" && session !== sessionId && isObject(sent) && session !== sent[CALLER_SESSION_ARG];
            if (shown?.closed === true && isAnother && (await deps.keepsNewest?.(session)) === true)
                note = MCP.lastTurnLocal;
            if (shown?.closed === false && answer.kind === "result") {
                // The session's newest turn is still open, so it is on no page. It is closed first, once, where the session ran, and never the session that asks.
                const tried = isAnother && (await deps.closeLastTurn(session));
                if (tried !== false) {
                    const again = await call();
                    if (again.kind === "result" && again.result.isError !== true)
                        answer = again;
                }
                if (sessionShown(answer.result)?.closed === false)
                    note = tried === "local" ? MCP.lastTurnLocal : MCP.lastTurnMissing;
            }
            // The protocol's rule for a cancelled request: no answer at all.
            if (cancel.signal.aborted)
                return;
            switch (answer.kind) {
                case "result":
                    reply(note === null ? agentResult(answer.result) : { ...agentResult(answer.result), content: [...answer.result.content, { type: "text", text: note }] });
                    await offerServerList();
                    return;
                case "rpc-error":
                    deps.send({ jsonrpc: "2.0", id, error: answer.error });
                    return;
                case "not-authorized":
                    return reply(toolError((await deps.localProblem?.(answer.authorized.kind !== "no-session" ? "there" : answer.authorized.load.kind === "absent" ? "none" : "unusable")) ?? notAuthorized(answer.authorized)));
                case "unauthorized":
                    // Refused again straight after a refresh: this sign-in is over, whatever its dates say.
                    return reply(toolError(MCP.signInEnded(setUpCommandFor(deps.env, deps.selfPath))));
                case "http-error":
                    return reply(toolError((await deps.localProblem?.("there")) ?? MCP.serverError(answer.status)));
                case "unreachable":
                    return reply(toolError((await deps.localProblem?.("there")) ?? (late.aborted ? MCP.noAnswerInTime(limitMs / 1000) : MCP.unreachable)));
            }
        }
        finally {
            inFlight.delete(id);
        }
    }
    async function request(id, method, params) {
        const reply = (result) => deps.send({ jsonrpc: "2.0", id, result });
        switch (method) {
            case "initialize": {
                const given = isObject(params) ? params : {};
                const client = isObject(given.clientInfo) ? given.clientInfo : {};
                agent = {
                    kind: agentKind(client.name, deps.agentFlag),
                    clientInfo: { name: text(client.name, "unknown"), version: text(client.version, "unknown") },
                };
                const wanted = given.protocolVersion;
                return reply({
                    protocolVersion: typeof wanted === "string" && AGENT_PROTOCOL_VERSIONS.includes(wanted) ? wanted : AGENT_PROTOCOL_VERSIONS[0],
                    capabilities: { tools: { listChanged: true } },
                    serverInfo: { name: "vibecommit", version: CLIENT_VERSION },
                    instructions: PACKAGED_INSTRUCTIONS,
                });
            }
            case "ping":
                return reply({});
            case "tools/list":
                return reply(await listTools());
            case "tools/call":
                return await callTool(id, params);
            default:
                deps.send({ jsonrpc: "2.0", id, error: { code: RPC.methodNotFound, message: `Method not found: ${method}` } });
        }
    }
    return {
        receive(line) {
            if (line.trim() === "")
                return;
            let message;
            try {
                message = JSON.parse(line);
            }
            catch {
                deps.send({ jsonrpc: "2.0", id: null, error: { code: RPC.parse, message: "Not JSON" } });
                return;
            }
            if (!isObject(message) || typeof message.method !== "string") {
                // A response to a request we never make is ignored; anything else is not a message.
                if (isObject(message) && ("result" in message || "error" in message))
                    return;
                deps.send({ jsonrpc: "2.0", id: null, error: { code: RPC.invalidRequest, message: "Not a JSON-RPC request" } });
                return;
            }
            if (!isId(message.id)) {
                const params = message.params;
                if (message.method === "notifications/cancelled" && isObject(params) && isId(params.requestId))
                    inFlight.get(params.requestId)?.abort();
                return;
            }
            const { id, method, params } = message;
            // A throw here would end the process and every other call with it (a disk that is full when a refreshed sign-in is saved).
            request(id, method, params).catch((error) => {
                deps.send({ jsonrpc: "2.0", id, error: { code: RPC.internal, message: error instanceof Error ? error.message : "Internal error" } });
            });
        },
        async signInSettled() {
            // A call still running may start another one while the first is saved.
            while (refreshes.size > 0)
                await Promise.allSettled([...refreshes]);
        },
    };
}
//# sourceMappingURL=bridge.js.map