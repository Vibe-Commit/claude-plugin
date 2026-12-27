/**
 * The account routes: what is signed in to this person's account, and erasing a session. They take the saved sign-in, and no agent's tools
 * reach them: `vibecommit mcp` names an agent on every request, and the server refuses a request here that has that name.
 *
 * @provenance vibecommit-mcp src/transport/cli_routes.ts — the routes, their answers and error codes, retyped
 */
import { UUID_SHAPE } from "../post.js";
import { authorizedAccessToken, rotateUnderLock } from "./authorized.js";
/** A sign-in the server no longer takes: the machine was revoked, or it signed in before machines were recorded. */
const ended = (error) => ({
    kind: "not-authorized",
    authorized: { kind: "expired", error, ...(error === "machine_revoked" ? { machineRevoked: true } : {}) },
});
/**
 * One request, with a body for a `POST`. A token the server won't take is renewed once and tried once more, as for a read. A 403 and a 404 are
 * refusals that name their rule; `also` adds the statuses a route uses for its own (the review-connection routes' 400, 409 and 503).
 */
export async function askAccount(deps, route, body, also = []) {
    const first = await authorizedAccessToken(deps);
    if (first.kind !== "ok")
        return { kind: "not-authorized", authorized: first };
    const answer = await send(deps, route, body, first.access, also);
    if (answer !== "unauthorized")
        return answer;
    const second = await rotateUnderLock(deps, first.refresh);
    if (second.kind !== "ok")
        return { kind: "not-authorized", authorized: second };
    const again = await send(deps, route, body, second.access, also);
    return again === "unauthorized" ? ended("unauthorized") : again;
}
async function send(deps, route, body, access, also) {
    let res;
    let doc;
    try {
        res = await deps.fetch(new URL(route, deps.endpoint), {
            method: body === undefined ? "GET" : "POST",
            headers: { authorization: `Bearer ${access.expose()}`, accept: "application/json", ...(body === undefined ? {} : { "content-type": "application/json" }) },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            signal: AbortSignal.timeout(deps.timeoutMs),
            // The header is the sign-in: never hand it to a hop nobody configured.
            redirect: "error",
        });
    }
    catch {
        return { kind: "unreachable" };
    }
    try {
        const parsed = await res.json();
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
            return { kind: "failed" };
        doc = parsed;
    }
    catch {
        // A server from before these routes answers 404 with no JSON.
        return res.status === 404 ? { kind: "refused", error: "", doc: {} } : { kind: "failed" };
    }
    // 201: `connect` makes a connection.
    if (res.status === 200 || res.status === 201)
        return { kind: "ok", doc };
    const error = typeof doc.error === "string" ? doc.error : "";
    if (res.status === 401)
        return error === "machine_revoked" || error === "sign_in_again" ? ended(error) : "unauthorized";
    return res.status === 403 || res.status === 404 || also.includes(res.status) ? { kind: "refused", error, doc } : { kind: "failed" };
}
/** ⛔ The IDs go into printed commands, so nothing but an ID is taken for one. */
const uuid = (value) => (typeof value === "string" && UUID_SHAPE.test(value) ? value : null);
const SHORT_ID = /^[0-9a-f]{8}$/i;
const text = (value) => (typeof value === "string" && value !== "" ? value : null);
const time = (value) => (typeof value === "string" && Number.isFinite(Date.parse(value)) ? Date.parse(value) : null);
const count = (value) => (typeof value === "number" && value > 0 ? value : 0);
const docs = (value) => (Array.isArray(value) ? value.filter((one) => one !== null && typeof one === "object") : []);
export function machinesIn(value) {
    return docs(value).flatMap((doc) => {
        const id = uuid(doc.id);
        if (id === null)
            return [];
        const short = text(doc.short_id);
        return [
            {
                id,
                shortId: short !== null && SHORT_ID.test(short) ? short : id.slice(0, 8),
                label: text(doc.label) ?? "",
                atMs: time(doc.created_at),
                via: text(doc.via),
                key: text(doc.key),
                current: doc.current === true,
                revoked: text(doc.revoked_at) !== null,
                keyBlocked: doc.key_blocked === true,
                canRead: doc.can_read === true,
                canUpload: doc.can_upload === true,
                kind: text(doc.kind) ?? "machine",
            },
        ];
    });
}
export function eraseIn(doc) {
    const conversation = uuid(doc.conversation_id);
    const status = text(doc.status);
    if (conversation === null || status === null)
        return null;
    const copy = doc.team_copy;
    return {
        conversation,
        status,
        dueMs: time(doc.due_at),
        atMs: time(doc.date),
        agent: text(doc.agent),
        repo: text(doc.repo),
        firstPrompt: text(doc.first_prompt),
        turns: count(doc.turns),
        alsoIn: count(doc.also_in_sessions),
        teamCopy: copy !== null && typeof copy === "object" ? { name: text(copy.org_name) } : null,
        session: text(doc.session_id),
    };
}
export const erasesIn = (value) => docs(value).flatMap((doc) => eraseIn(doc) ?? []);
//# sourceMappingURL=account.js.map