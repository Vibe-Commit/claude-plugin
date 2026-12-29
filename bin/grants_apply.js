/**
 * WHAT A GRANTS REPLY MAY CHANGE ON THIS MACHINE, AND WHEN IT MAY.
 *
 * Both grants paths (the SessionStart GET and a verb's sync) end here when they have a 200:
 *
 * ⛔ **A REPLY APPLIES ONLY TO THE CREDENTIAL THAT ASKED, ONLY UNDER THE MACHINE LOCK** (`machine_lock.ts`, the lock `off`, a picker removal and the save of a credential take). Under it the reply
 * is applied only if (1) the credential it was made with is still the installed one and still names the same upload identity, (2) no local revocation happened after its request began (a
 * counter, not a clock: any revocation since the ticket was opened is "at or after the request start"), and (3) its epoch is at least the last epoch applied FOR THIS ACCOUNT, whichever agent profile asked (the server counts
 * epochs per account, so two accounts' epochs are never compared). Otherwise it is dropped and the state stays as it was.
 *
 * ⛔ **A KEY IS CACHED ONLY FOR A REPOSITORY CAPTURE IS ALLOWED FOR NOW** (`slug_consent.ts`): a reply may return the key of a repository the server still lists as granted after the user turned it
 * off here while offline, and that key is not kept.
 *
 * ⛔ **A CONFIRMED SNAPSHOT DECIDES THIS IDENTITY'S QUEUE.** A repository the snapshot excludes, or no longer covers (no pending grant of this machine's explains the gap), loses this
 * identity's queued observations and observed shas as well as its key, so a later re-grant cannot send what was observed before the revocation. A single `repository_not_granted` answer is not a
 * snapshot and stays a retry (`commit_upload.ts`).
 */
import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { writeFileAtomic } from "./atomic_write.js";
import { clearOutboxFor, clearOutboxWhere } from "./commit_outbox.js";
import { loadCredential } from "./credential.js";
import { normalizeSlug, ownerOfSlug, readGrants } from "./consent.js";
import { applyLineKeys, dropLineKeyEverywhere } from "./line_keys.js";
import { withMachineLock, withMachineLockOrProceed } from "./machine_lock.js";
import { grantsEpochsPath, localRevocationPath } from "./paths.js";
import { credentialFingerprint } from "./post.js";
import { modeAt } from "./mode.js";
import { slugConsent } from "./slug_consent.js";
import { boundAccount, boundIdentity } from "./upload_account.js";
/** How long a revocation waits for the lock before it goes on without it (turning a repository off must never fail). */
const REVOKE_WAIT_MS = 2_000;
/** How long a hook waits for the lock before it drops its reply (the next hook asks again). */
const APPLY_WAIT_MS = 300;
// ---------------------------------------------------------------------------
// Revocations
// ---------------------------------------------------------------------------
/** How many local revocations this machine has recorded. A request reads it when it begins; a reply applies only if it is unchanged. */
export function revocationSeq(home) {
    try {
        const n = Number(readFileSync(localRevocationPath(home), "utf8").trim());
        return Number.isSafeInteger(n) && n >= 0 ? n : 0;
    }
    catch {
        return 0;
    }
}
function bumpRevocationSeq(home) {
    try {
        mkdirSync(dirname(localRevocationPath(home)), { recursive: true, mode: 0o700 });
        writeFileAtomic(localRevocationPath(home), `${revocationSeq(home) + 1}\n`, 0o600);
    }
    catch {
        // a reply is then judged by its credential and epoch alone
    }
}
/**
 * `off` or a picker removal: a repository (or an owner's, `owner/`, except `keep`) stops. Under the machine lock it records the revocation, clears the repository's queued records and observed
 * shas under every identity, and forgets its key and its place in the wanted list under every identity. Never throws.
 */
export function revokeRepoLocally(home, repo, keep = new Set()) {
    try {
        withMachineLockOrProceed(home, REVOKE_WAIT_MS, () => {
            bumpRevocationSeq(home);
            clearOutboxFor(home, repo, keep);
            dropLineKeyEverywhere(home, repo, keep);
        });
    }
    catch {
        // nothing more can be done: the worker's own checks hold a record this machine no longer allows
    }
}
// ---------------------------------------------------------------------------
// Epochs, per identity
// ---------------------------------------------------------------------------
function readEpochs(home) {
    try {
        const parsed = JSON.parse(readFileSync(grantsEpochsPath(home), "utf8"));
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
            return {};
        return Object.fromEntries(Object.entries(parsed).filter((e) => typeof e[1] === "number" && Number.isSafeInteger(e[1])));
    }
    catch {
        return {};
    }
}
function writeEpoch(home, names, epoch) {
    try {
        mkdirSync(dirname(grantsEpochsPath(home)), { recursive: true, mode: 0o700 });
        writeFileAtomic(grantsEpochsPath(home), `${JSON.stringify({ ...readEpochs(home), ...Object.fromEntries(names.map((name) => [name, epoch])) })}\n`, 0o600);
    }
    catch {
        // the next reply is then judged against an older epoch, which only admits more
    }
}
/** Open a ticket for a request about to be made with `credential`, whose identity `boundIdentity` has just derived from it. */
export function openTicket(home, input) {
    const account = input.env === undefined || input.url === undefined ? null : boundAccount(home, { url: input.url, env: input.env }, input.credential);
    return { seq: revocationSeq(home), identity: input.identity, account: account ?? input.identity, fingerprint: credentialFingerprint(input.credential), ...(input.env === undefined ? {} : { env: input.env }), ...(input.url === undefined ? {} : { url: input.url }) };
}
function stillCurrent(home, ticket, epoch) {
    if (revocationSeq(home) !== ticket.seq)
        return false;
    if (ticket.env !== undefined && ticket.url !== undefined) {
        const load = loadCredential({ env: ticket.env, home });
        if (load.kind !== "ok" || credentialFingerprint(load.credential) !== ticket.fingerprint)
            return false;
        if (boundIdentity(home, { url: ticket.url, env: ticket.env }, load.credential) !== ticket.identity)
            return false;
    }
    // By profile too: that is how an older version kept them.
    const known = readEpochs(home);
    return [ticket.identity, ticket.account].every((name) => epoch >= (known[name] ?? 0));
}
/**
 * Run `apply` under the machine lock if the reply is still the newest word for the credential that asked. Returns whether it ran; false means the reply was dropped (a replaced credential, a
 * revocation since the request began, an older epoch, or a lock that stayed busy) and nothing was written. `apply` must not throw past its own writes' failures.
 */
export function applyIfCurrent(home, ticket, epoch, apply) {
    try {
        const locked = withMachineLock(home, APPLY_WAIT_MS, () => {
            if (!stillCurrent(home, ticket, epoch))
                return false;
            apply();
            writeEpoch(home, [ticket.identity, ticket.account], epoch);
            return true;
        });
        return locked.kind === "ran" && locked.value;
    }
    catch {
        return false;
    }
}
/**
 * The reply with only the keys of repositories capture is allowed for now. **CALL IT BEFORE {@link applyIfCurrent}**: judging a name may spawn `git remote get-url` (per-clone consents), and
 * nothing that spawns a process runs under the machine lock. A consent changed between this and the write is caught by the next request, which names only allowed slugs, and by the
 * worker, which re-checks consent before each send. Never throws.
 */
export function keysAllowedNow(home, reply) {
    try {
        if (reply.lineKeys === undefined)
            return reply;
        const allowed = slugConsent(home);
        return { ...reply, lineKeys: { keys: reply.lineKeys.keys.filter((k) => !reply.excluded.includes(k.repo) && allowed(k.repo)), omitted: reply.lineKeys.omitted } };
    }
    catch {
        const { lineKeys: _dropped, ...rest } = reply;
        return rest;
    }
}
/**
 * Apply an accepted reply for one identity: its keys (already narrowed by {@link keysAllowedNow}), and the snapshot's verdict on its queue. `asked` is every slug the request named.
 * Call it inside {@link applyIfCurrent}. Never throws.
 */
export function applyGrantsReply(home, identity, reply, asked) {
    try {
        if (reply.lineKeys !== undefined) {
            applyLineKeys(home, identity, reply.lineKeys, asked, { owners: reply.owners, repos: reply.repos, excluded: reply.excluded });
        }
        // What this computer records for itself, nobody else has a say in.
        if (modeAt(home) === "local")
            return;
        const grants = readGrants(home);
        // Before this machine's first sync the account has not heard of what it named: a snapshot's omission says nothing yet.
        const confirmed = grants.kind === "ok" && grants.grants.synced_at !== null;
        const pending = grants.kind === "ok" ? grants.grants.pending : [];
        const covered = (repo) => reply.repos.includes(repo) || reply.owners.includes(ownerOfSlug(repo));
        const explained = (repo) => pending.some((p) => p.op === "grant" && (p.kind === "repo" ? normalizeSlug(p.value) === repo : p.value === ownerOfSlug(repo)));
        clearOutboxWhere(home, identity, (repo) => reply.excluded.includes(repo) || (confirmed && !covered(repo) && !explained(repo)));
    }
    catch {
        // the worker's own checks still hold a record the machine no longer allows
    }
}
//# sourceMappingURL=grants_apply.js.map