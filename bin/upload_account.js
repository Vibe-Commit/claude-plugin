/**
 * WHICH ACCOUNT A QUEUED UPLOAD BELONGS TO, AND WHICH CREDENTIAL IS THAT ACCOUNT'S.
 *
 * A firing waits in the queue with a digest of "who this upload is for" (`identity.ts`). For the saved credential that digest was one
 * constant, so a renewed credential kept its queue. It also meant that a machine switched to another account sent the old account's
 * waiting sessions to the new one. This file records the account, so the digest stays the same through a renewal and changes on a switch.
 *
 * `queues` gives each account that has used this machine the word its digest is made with. `""` is the plain digest: the one every older
 * version wrote, kept by the account this machine had when the record began, so an update strands nothing. Switching back finds it again.
 *
 * `credential` is the fingerprint of the credential saved with the record. The two are separate files, so a crash between the two writes
 * leaves the new account beside the old credential: the fingerprint is how a sender sees that, and sends nothing.
 *
 * Names and fingerprints only: no credential is read or written here.
 */
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { writeFileAtomic } from "./atomic_write.js";
import { credentialSourceOf, identityDigest } from "./identity.js";
import { stateDir, uploadAccountPath } from "./paths.js";
import { credentialFingerprint } from "./post.js";
/** GitHub names are compared without case. */
const same = (login) => login.trim().toLowerCase();
/** An account nobody can name: the owner of a queue that came before the record, or of a record that can't be read. No GitHub name has it. */
const UNKNOWN = "?";
/** What stands for a credential whose account is not known yet: its own queue, so nothing that waits for somebody else goes out with it. */
const credentialName = (fingerprint) => `credential:${fingerprint}`;
const isName = (account) => account !== UNKNOWN && !account.startsWith("credential:");
/** ⛔ Only a MISSING file is the plain digest: read as "no switch", a damaged one would send the old account's queue to the new account. */
const UNREADABLE = { account: UNKNOWN, credential: "", queues: { [UNKNOWN]: UNKNOWN } };
function readUploadAccount(home) {
    let raw;
    try {
        raw = readFileSync(uploadAccountPath(home), "utf8");
    }
    catch (error) {
        return error.code === "ENOENT" ? null : UNREADABLE;
    }
    try {
        const { account, credential, queues, since } = JSON.parse(raw);
        if (typeof account !== "string" || typeof credential !== "string" || typeof queues !== "object")
            return UNREADABLE;
        const read = Object.entries(queues).filter((entry) => typeof entry[1] === "string");
        if (!read.some(([name]) => name === account))
            return UNREADABLE;
        return { account, credential, queues: Object.fromEntries(read), ...(typeof since === "number" ? { since } : {}) };
    }
    catch {
        return UNREADABLE;
    }
}
/** The word to add to the digest, or `null` for the plain one. Never throws: a hook calls it on every turn. */
export function queueAccount(home) {
    const recorded = readUploadAccount(home);
    return recorded === null ? null : recorded.queues[recorded.account] || null;
}
/** Has this machine's saved credential never been another account's? A record that can't be read doesn't say so. */
export function hadOneAccount(home) {
    const recorded = readUploadAccount(home);
    return recorded === null || (Object.keys(recorded.queues).length === 1 && recorded.queues[recorded.account] === "");
}
/** The digest of "who this upload is for" on this machine. Every producer and every consumer of the queue asks this, never `identityDigest`. */
export function uploadIdentity(home, input) {
    return identityDigest({ ...input, account: queueAccount(home) });
}
/**
 * The upload identity of a LOADED credential, from ONE read of the account record: the record is read once, the credential's fingerprint is checked against it, and the queue word is taken from
 * that same read. `null` when the saved credential is not the one on record (a switch in progress, or a crash between its two writes): such a credential has no identity, and the caller skips.
 * ⛔ Never call `isRecordedCredential` and `uploadIdentity` one after the other: another process may switch accounts between the two reads and the pair would name two different accounts.
 */
export function boundIdentity(home, input, credential) {
    const recorded = readUploadAccount(home);
    if (credential.source === "file" && recorded !== null && recorded.credential !== credentialFingerprint(credential))
        return null;
    return identityDigest({ ...input, account: recorded === null ? null : recorded.queues[recorded.account] || null });
}
/**
 * The account and the server alone: `boundIdentity` without the agents' own folders, which are part of a queue's name and have no say in whose it is. ⛔ Asked with
 * the credential that is about to be used, and null in a change of accounts, as there.
 */
export const boundAccount = (home, { url, env: { VIBECOMMIT_TOKEN: token } }, credential) => boundIdentity(home, { url, env: token === undefined ? {} : { VIBECOMMIT_TOKEN: token } }, credential);
/** Is this the credential that was saved with the account on record? One from the environment has no account here and names itself. */
export function isRecordedCredential(home, credential) {
    const recorded = credential.source === "file" ? readUploadAccount(home) : null;
    return recorded === null || recorded.credential === credentialFingerprint(credential);
}
/**
 * The account a queued upload waits for, when it is another account of this machine's saved credential: its name, or `""` when there is one
 * and nobody can name it. `null` when it is not: it is ours, or it was queued under an environment token, or with another agent profile.
 */
export function otherAccountOf(home, input, identity) {
    const recorded = credentialSourceOf(input.env) === "file" ? readUploadAccount(home) : null;
    if (recorded === null)
        return null;
    const owner = Object.entries(recorded.queues).find(([, word]) => identityDigest({ ...input, account: word || null }) === identity)?.[0];
    if (owner === undefined || owner === recorded.account)
        return null;
    return isName(owner) ? owner : "";
}
/** The account this machine's credential belongs to, when somebody could say. */
export function recordedAccount(home) {
    const account = readUploadAccount(home)?.account ?? UNKNOWN;
    return isName(account) ? account : null;
}
/** When this machine switched to the account it is signed in to now (epoch ms), or 0 when it began with it. */
export function recordedSince(home) {
    return readUploadAccount(home)?.since ?? 0;
}
/**
 * Record the account a credential belongs to. ⛔ CALL IT BEFORE THE CREDENTIAL IS SAVED: the upload worker loads the credential and THEN
 * asks for the identity, so with this order it can see the new account with the old credential (and stop), never the reverse.
 *
 * Returns what puts the old record back, for a credential that could not be saved after all.
 *
 * @throws when it cannot be written. The caller has not saved the credential yet, and must not.
 */
export function recordUploadAccount(home, input) {
    const path = uploadAccountPath(home);
    const before = readUploadAccount(home);
    const next = nextRecord(before, input);
    if (before !== null && JSON.stringify(next) === JSON.stringify(before))
        return () => { };
    mkdirSync(stateDir(home), { recursive: true, mode: 0o700 });
    const write = (record) => writeFileAtomic(path, `${JSON.stringify(record)}\n`, 0o600);
    write(next);
    return () => {
        if (before === null)
            rmSync(path, { force: true });
        else
            write(before);
    };
}
function nextRecord(before, input) {
    const credential = input.fingerprint;
    const unnamed = credentialName(credential);
    // Nobody could say whose it is this time, and somebody already has.
    if (input.account === null && before?.credential === credential)
        return before;
    const account = input.account === null ? unnamed : same(input.account);
    if (before === null) {
        // The record begins: the plain digest goes to the account this machine already had, or to this one when it had none.
        const owner = input.previous === undefined ? account : input.previous === null ? UNKNOWN : same(input.previous);
        return { account, credential, queues: { [owner]: "", ...(owner === account ? {} : { [account]: account }) } };
    }
    if (account === before.account)
        return { ...before, credential };
    const since = Date.now();
    if (Object.hasOwn(before.queues, account))
        return { account, credential, queues: before.queues, since };
    if (before.account === unnamed) {
        // The credential whose account nobody could say has one now. It is the same queue under its real name.
        const { [unnamed]: word, ...others } = before.queues;
        return { ...before, account, credential, queues: { ...others, [account]: word ?? account } };
    }
    return { account, credential, queues: { ...before.queues, [account]: account }, since };
}
//# sourceMappingURL=upload_account.js.map