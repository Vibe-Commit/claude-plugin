/**
 * What the review-connection routes answer, read into typed values. Every field is checked: the answer is the server's, and what it holds is
 * printed, written to a repository or sent to CodeRabbit, so a shape that isn't the contract's is `null` and the command says it can't read it.
 *
 * The setup text is the server's alone (the review skill, the Copilot block, CodeRabbit's guidance, the steps left for a person). This client
 * keeps no copy of it, so a finding from the live trial changes the server and not this package.
 *
 * CodeRabbit has one connection per repository, so its setup comes per repository (`RepoSetup`): on each connection, and, for a repository that isn't
 * connected yet, as `repository_setup` on a list that names it. The server builds the connection's name in CodeRabbit; this client never does.
 *
 * Contract: the review-bot build's CONTRACT.md sections B.3, B.4 and M, retyped.
 */
const obj = (v) => (v !== null && typeof v === "object" && !Array.isArray(v) ? v : {});
const text = (v) => (typeof v === "string" && v !== "" ? v : null);
const time = (v) => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? Date.parse(v) : null);
const strings = (v) => (Array.isArray(v) && v.every((s) => typeof s === "string") ? v : null);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
const STATES = new Set(["waiting", "working", "paused", "stopped", "ended"]);
export function parseSetup(v) {
    const d = obj(v);
    const c = obj(d.copilot);
    const s = obj(c.skill);
    const r = obj(d.coderabbit);
    const mcpUrl = text(d.mcp_url);
    const [skillPath, skillName, skillDescription, skillBody, begin, end] = [s.path, s.name, s.description, s.body, s.section_begin, s.section_end].map(text);
    const [secretName, scheme, page, crName, crTransport, crHeader, crScheme, guidance] = [c.secret_name, c.authorization_scheme, c.settings_page, r.server_name, r.transport, r.auth_header_name, r.authorization_scheme, r.usage_guidance].map(text);
    const [cSteps, cLeft, rSteps, rLeft, rNoKey, cHand, rHand] = [strings(c.steps_for_person), strings(c.left_after_disconnect), strings(r.steps_for_person), strings(r.left_after_disconnect), strings(r.left_without_api_key), strings(c.left_by_hand), strings(r.left_by_hand)];
    if ([mcpUrl, skillPath, skillName, skillDescription, skillBody, begin, end, secretName, scheme, page, crName, crTransport, crHeader, crScheme, guidance].includes(null))
        return null;
    if (cSteps === null || cLeft === null || rSteps === null || rLeft === null || rNoKey === null || cHand === null || rHand === null || typeof c.config_block !== "object" || c.config_block === null)
        return null;
    // The token goes out as `Authorization: Bearer …` and nothing else. A different header or scheme from the server is not taken.
    if (scheme !== "Bearer" || crScheme !== "Bearer" || crHeader !== "Authorization")
        return null;
    return {
        mcpUrl: mcpUrl,
        copilot: {
            secretName: secretName,
            authorizationScheme: scheme,
            configBlock: c.config_block,
            skill: { path: skillPath, name: skillName, description: skillDescription, body: skillBody, sectionBegin: begin, sectionEnd: end },
            settingsPage: page,
            stepsForPerson: cSteps,
            leftAfterDisconnect: cLeft,
            leftByHand: cHand,
        },
        coderabbit: { serverName: crName, transport: crTransport, authHeaderName: crHeader, authorizationScheme: crScheme, usageGuidance: guidance, stepsForPerson: rSteps, leftAfterDisconnect: rLeft, leftWithoutKey: rNoKey, leftByHand: rHand },
    };
}
export function parseRepoSetup(v) {
    const d = obj(v);
    const [repository, serverName, mcpUrl, transport, header, scheme, guidance] = [d.repository, d.server_name, d.mcp_url, d.transport, d.auth_header_name, d.authorization_scheme, d.usage_guidance].map(text);
    const [steps, left, noKey, byHand] = [strings(d.steps_for_person), strings(d.left_after_disconnect), strings(d.left_without_api_key), strings(d.left_by_hand)];
    if ([repository, serverName, mcpUrl, transport, guidance].includes(null) || !SLUG.test(repository))
        return null;
    if (steps === null || left === null || noKey === null || byHand === null || scheme !== "Bearer" || header !== "Authorization")
        return null;
    return { repository: repository, serverName: serverName, mcpUrl: mcpUrl, transport: transport, authHeaderName: header, authorizationScheme: scheme, usageGuidance: guidance, stepsForPerson: steps, leftAfterDisconnect: left, leftWithoutKey: noKey, leftByHand: byHand };
}
function repos(v) {
    if (!Array.isArray(v))
        return null;
    const out = [];
    for (const one of v) {
        const d = obj(one);
        const repository = text(d.repository);
        const access = text(d.access);
        if (repository === null || access === null || !SLUG.test(repository))
            return null;
        out.push({ repository, access });
    }
    return out;
}
export function parseConnection(v) {
    const d = obj(v);
    const id = text(d.id);
    const state = text(d.state);
    const account = text(d.github_account);
    const repositories = repos(d.repositories);
    if (id === null || !UUID.test(id) || (d.bot !== "copilot" && d.bot !== "coderabbit") || state === null || !STATES.has(state) || account === null || repositories === null)
        return null;
    // A setup that is there and isn't the contract's is not read around.
    const setup = d.setup === null || d.setup === undefined ? null : parseRepoSetup(d.setup);
    if (setup === null && d.setup !== null && d.setup !== undefined)
        return null;
    const read = d.last_read === null || d.last_read === undefined ? null : obj(d.last_read);
    const readAt = read === null ? null : time(read.at);
    const ended = d.ended === null || d.ended === undefined ? null : obj(d.ended);
    return {
        id,
        bot: d.bot,
        githubAccount: account,
        state: state,
        repositories,
        setup,
        createdAtMs: time(d.created_at),
        lastRead: read === null || readAt === null ? null : { atMs: readAt, pullRequest: typeof read.pull_request === "number" && Number.isSafeInteger(read.pull_request) ? read.pull_request : null },
        accessEndsAtMs: time(d.access_ends_at),
        endedAtMs: ended === null ? null : time(ended.at),
    };
}
/** The `connections` of a list answer, or null when any one isn't the contract's. An empty list is a real answer. */
export function parseConnections(doc) {
    if (!Array.isArray(doc.connections))
        return null;
    const out = [];
    for (const one of doc.connections) {
        const c = parseConnection(one);
        if (c === null)
            return null;
        out.push(c);
    }
    return out;
}
//# sourceMappingURL=setup.js.map