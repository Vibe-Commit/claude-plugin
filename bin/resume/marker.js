/**
 * The two messages `vibecommit resume` puts around the conversation it loads into a new session. Each is a user message and the whole text of it:
 *
 *   [VibeCommit: continued from conversation:<id> · <code>]
 *   [VibeCommit: end of the carried-over part · <code>]
 *
 * The code is random and signed with this computer's key (`seal_key.ts`), and the same in both. Capture trusts a line only when its code is one this
 * computer signed: a line somebody typed, pasted or received decides nothing. The server reads the same forms (`resume_marker.ts` there).
 *
 * The code is 48 letters, a to p, one for each half byte, and the id is the conversation's UUID written the same way, 32 letters: a run of digits can read
 * as a card number, and the secret scrubber would then change it. Where the agent needs the id, `resume` names it as a UUID at the top of what it loads.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sealKey } from "../seal_key.js";
const DOMAIN = "vibecommit/resume-marker/v1";
const NONCE_BYTES = 8;
const MAC_BYTES = 16;
const CODE_LENGTH = 2 * (NONCE_BYTES + MAC_BYTES);
const ID_LENGTH = 32;
const UUID_LENGTH = 36;
/** What a line of a session file must hold to be worth reading as one of the two. */
export const START_NEEDLE = "[VibeCommit: continued from conversation:";
export const END_NEEDLE = "[VibeCommit: end of the carried-over part";
const letters = (bytes) => [...bytes].map((b) => String.fromCharCode(97 + (b >> 4), 97 + (b & 15))).join("");
const lettersOnly = (text, length) => text.length === length && [...text].every((c) => c >= "a" && c <= "p");
const bytesOf = (code) => Buffer.from(Array.from({ length: code.length / 2 }, (_, i) => ((code.charCodeAt(2 * i) - 97) << 4) | (code.charCodeAt(2 * i + 1) - 97)));
const macOf = (key, nonce) => createHmac("sha256", key).update(DOMAIN).update(nonce).digest().subarray(0, MAC_BYTES);
/** A new signed code, or null when this computer's key can't be made. */
export function newCode(home) {
    const key = sealKey(home, true);
    if (key === null)
        return null;
    const nonce = randomBytes(NONCE_BYTES);
    return letters(Buffer.concat([nonce, macOf(key, nonce)]));
}
function signedHere(home, code) {
    const key = sealKey(home, false);
    if (key === null)
        return false;
    const bytes = bytesOf(code);
    return timingSafeEqual(bytes.subarray(NONCE_BYTES), macOf(key, bytes.subarray(0, NONCE_BYTES)));
}
export const startLine = (conversationId, code) => `${START_NEEDLE}${letters(Buffer.from(conversationId.replaceAll("-", ""), "hex"))} · ${code}]`;
export const endLine = (code) => `${END_NEEDLE} · ${code}]`;
const isUuid = (text) => text.length === UUID_LENGTH && [...text].every((c, i) => ([8, 13, 18, 23].includes(i) ? c === "-" : "0123456789abcdef".includes(c)));
/** The code of a line that is `opening`, a code and nothing else, whoever wrote it; else null. */
function codeAfter(opening, text) {
    const before = `${opening} · `;
    const code = text.slice(before.length, -1);
    return text.startsWith(before) && text.endsWith("]") && lettersOnly(code, CODE_LENGTH) ? code : null;
}
/** The code of a whole start line, whoever wrote it; else null. */
function codeOfStart(text) {
    const id = text.slice(START_NEEDLE.length, START_NEEDLE.length + ID_LENGTH);
    return text.startsWith(START_NEEDLE) && lettersOnly(id, ID_LENGTH) ? codeAfter(START_NEEDLE + id, text) : null;
}
/** What a message is: a start line of ours (`code`), one that opens like a start line and is not a whole one of ours (`damaged`), or neither. */
export function readStart(home, message) {
    const text = message.trim();
    if (!text.startsWith(START_NEEDLE))
        return null;
    const code = codeOfStart(text);
    return code !== null && signedHere(home, code) ? { code } : "damaged";
}
/** The code of an end line this computer signed, else null. */
export function readEnd(home, message) {
    const code = codeAfter(END_NEEDLE, message.trim());
    return code !== null && signedHere(home, code) ? code : null;
}
const OPENED_NEEDLE = "Go on with the recorded session conversation:";
/**
 * What a session opens with when the conversation can't be loaded into it. Its first sentence names the conversation, in the exact words the server looks
 * for (`continuedFrom` in its `resume_marker.ts`). It has no code, and nothing is ever left out because of it. The id stands as a UUID, because the agent
 * has to read it: where the secret scrubber takes it for a card number (about 1 in 600), the new session has no link to the one before it.
 */
export const openingLine = (conversationId) => `${OPENED_NEEDLE}${conversationId}.`;
/**
 * Whether a session's first message is one VibeCommit wrote, to say which conversation the session goes on from: a whole start line, or the opening line
 * with `rest`, what `resume` puts after it. A person's own words, before, after or instead of these, make it their message.
 */
export function isEarlierLink(message, rest) {
    const text = message.trim();
    if (codeOfStart(text) !== null)
        return true;
    const id = text.slice(OPENED_NEEDLE.length, OPENED_NEEDLE.length + UUID_LENGTH);
    return isUuid(id) && text === `${openingLine(id)} ${rest}`;
}
//# sourceMappingURL=marker.js.map