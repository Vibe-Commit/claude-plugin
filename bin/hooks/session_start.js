/**
 * `SessionStart` — the event that never uploads (0.7.0, eng review D3 · A, D4 · A, A4).
 *
 * It does three things in a clone that is already captured, and one more that asks nothing of the clone:
 *
 *   1. installs the clone's two git hooks, once, and ONLY when that is a plain write;
 *   2. says so, once, as the hook's one `systemMessage` (style guide §10.1 states 6-8);
 *   3. says the other things a session start can know without sending anything: the machine has no
 *      credential (state 1), the credential ends soon (state 5), `grants.json` is unreadable (state 9).
 *   4. (slice 2) when the account state is stale and an hour has passed, makes ONE bounded `GET` of the account's grants
 *      (`session_grants.ts`) and, if the account grants repositories this machine has not named, says so once per account
 *      epoch (state 10). It names no repo and sends nothing about the clone: the request is the machine's credential and a path.
 *
 * ⛔ **IT NEVER READS `transcript_path` AND NEVER UPLOADS.** `entry.ts` resolves the canonical event first and
 * branches here BEFORE the consent gate and before the transcript confinement check, so this module is not a
 * path a transcript can reach. There is no `fetch` call here, and the one request anything it imports can make is
 * `session_grants.ts`'s GET, which runs only on a stale account state, at most hourly (a machine that has never been told a
 * different epoch makes none); the cells in `test/session-start.test.ts` assert 0 requests and an unopened transcript for
 * each of the three dialects.
 *
 * ⚠ **The consent gate is still applied — HERE**, because installing git hooks into a repo is a write into
 * the user's clone and "absence means no" covers writes as much as reads. An ungranted or excluded clone gets
 * silence and no file.
 *
 * ## The budget
 *
 * SessionStart runs on each agent's STOP clocks, with no fast path of its own (eng review D7 · B, Alexander's
 * choice over a 1.5 s cap). That is a logged shortcut — gstack-shortcut(dec-e650afbf) — and the constants carry
 * the marker in `src/agents/*.ts`. The ceiling: a hung git call here can hold a session's start up by as long
 * as the agent's REGISTERED timeout. `startSpawnBudget` (armed in `runHook`) still bounds every spawn.
 */
import { randomBytes } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { grantsUnreadable, isCaptureAllowed, isLocalSlug, namesARepository, readAccountState } from "../consent.js";
import { endingSoon, metaFor } from "../credential_meta.js";
import { loadCredential } from "../credential.js";
import { onceRepoSlug, strictRepoSlug } from "../git.js";
import { isOffThere, refreshAccountGrants } from "./session_grants.js";
import { noteHookClones } from "../hook_clones.js";
import { installChannel, installCaptureHooks } from "../install.js";
import { cloneMarkerPath } from "../paths.js";
import { credentialFingerprint } from "../post.js";
import { resolveProjectKeys } from "../project.js";
import { readingEndsSoonMs } from "../reading_end.js";
/** The file in the git COMMON dir that names this clone. Shared by every linked worktree; `gc` never touches it. */
// ⚠ Not `vibecommit-…`: `test/provenance.test.ts` reads every `vibecommit-<word>` token in src/ as a sibling repository
// that must be declared, so a filename of that shape fails it. The name is a plain one for that reason alone.
const CLONE_ID_FILE = "capture-clone-id";
/**
 * This clone's identity for the once-per-clone markers: a random nonce in `<common-dir>/capture-clone-id`,
 * written once, on the first install in a granted clone (eng review D4 · A, VQ's ruling on PR 4's P1).
 *
 * ⛔ **WHY A NONCE AND NOT SOMETHING DERIVED FROM GIT.** The first version keyed on the common dir plus the oldest
 * HEAD reflog entry, and that key MOVES: a linked worktree has its own HEAD reflog, `git gc` expires old entries
 * (reachable ones after 90 days, unreachable after 30), and a reflog past about 18k entries overflows the spawn's
 * 1 MiB buffer. Each gave a new key, so a deleted hook was written back — the one thing D4 forbids. A file in the
 * common dir has none of those failure modes: worktrees share it, `gc` leaves it alone, and a fresh clone at the
 * same path has no `.git` of the old one, so it has no id and installs again — D4's three properties, kept.
 *
 * Returns null when the id can be neither read nor made (a read-only `.git`): no key means no install, which is the
 * safe direction. `wx` makes the first writer win; a racing second session reads the winner's value.
 */
export function cloneId(commonDir) {
    const path = join(commonDir, CLONE_ID_FILE);
    const read = () => {
        try {
            const text = readFileSync(path, "utf8").trim();
            return /^[0-9a-f]{32}$/.test(text) ? text : null;
        }
        catch {
            return null;
        }
    };
    const existing = read();
    if (existing !== null)
        return existing;
    try {
        writeFileSync(path, `${randomBytes(16).toString("hex")}\n`, { flag: "wx", mode: 0o600 });
    }
    catch {
        // Lost the race (EEXIST) or cannot write; either way the file, if there is one, is the answer.
    }
    return read();
}
/** The install record: `clone/<digest>/installed.json`, beside the notice markers. */
function installRecordPath(home, key) {
    return cloneMarkerPath(home, key, "installed");
}
/** What the install record says. `wrote` is whether THIS client put a hook there, which is what owes the clone state 6. */
function readInstallRecord(home, key) {
    try {
        const parsed = JSON.parse(readFileSync(installRecordPath(home, key), "utf8"));
        return { wrote: parsed.wrote === true };
    }
    catch {
        return null;
    }
}
/** Best effort; a record we cannot write means the next session tries again, which is the safe direction. */
function writeInstallRecord(home, key, wrote) {
    try {
        const path = installRecordPath(home, key);
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
        writeFileSync(path, `${JSON.stringify({ at: new Date().toISOString(), wrote })}\n`, { flag: "wx", mode: 0o600 });
    }
    catch {
        // An existing record (`wx`) or an unwritable home: both leave the clone as it was.
    }
}
/**
 * Install this clone's git hooks if, and only if, it is the first time and the write is a plain one.
 *
 * Returns the notice STATE to speak (6, 7 or 8), or null for "nothing to say" — which includes a clone that
 * already had an install record (D4: a hook the user deleted stays deleted; `vibecommit connect` puts it back
 * with the user watching), one whose slots were already ours, and a write that failed.
 *
 * ⭐ **STATE 6 IS OWED UNTIL IT HAS BEEN SAID.** The install record says the hooks were written; whether the
 * notice was SAID is its own once-per-clone claim. So a clone installed in a session where state 1 or 5 outranked
 * 6, or installed by Cursor's `sessionStart` (which says nothing), still owes state 6, and the next hook that can
 * speak says it — until `renderNotice` has claimed it, after which it is never owed again.
 *
 * What is recorded, and what is not: an install, and a clone whose slots were already ours, write the record. A
 * `core.hooksPath` redirect and a foreign hook write no hook and no install record — the clone id IS written (it
 * is a consented repo, and the markers for states 7 and 8 are keyed by it), so those states stay once per clone —
 * and a later session re-probes, cheaply and silently. A `failed` write is retried next session for the same
 * reason.
 */
export function installOnce(ctx, keys) {
    // No binary path to point a git hook at, or the plugin channel — which installs no git hooks, by contract
    // ("the plugin installs no git hooks" stays true; TODOS [173] (a2) is Alexander's call).
    if (ctx.selfPath === "" || installChannel(ctx.env, ctx.selfPath).kind === "plugin") {
        return { state: null, cloneKey: "" };
    }
    const key = cloneId(keys.consent);
    if (key === null)
        return { state: null, cloneKey: "" };
    const record = readInstallRecord(ctx.home, key);
    if (record !== null) {
        const owed = record.wrote && !existsSync(cloneMarkerPath(ctx.home, key, "hooks_added"));
        return { state: owed ? "hooks_added" : null, cloneKey: key };
    }
    const result = installCaptureHooks(keys.worktree, ctx.selfPath, { plainWriteOnly: true });
    const kinds = [result.commit.kind, result.rewrite.kind];
    if (kinds.includes("hooks-path"))
        return { state: "hooks_path_set", cloneKey: key };
    if (kinds.includes("foreign"))
        return { state: "own_commit_hook", cloneKey: key };
    if (kinds.includes("failed"))
        return { state: null, cloneKey: key };
    const wrote = (v) => v.kind === "installed" || v.kind === "chained";
    const didWrite = wrote(result.commit) || wrote(result.rewrite);
    if (didWrite)
        noteHookClones(ctx.home, [keys.worktree]);
    writeInstallRecord(ctx.home, key, didWrite);
    return { state: didWrite ? "hooks_added" : null, cloneKey: key };
}
/**
 * THE WORKER'S INSTALL (U10). Every agent session on a machine that starts in a parent folder has a turn-end cwd that is not a work tree, so the hook's
 * own `installOnce` (Cursor's first `Stop`, `SessionStart`) only ever sees a folder and no consented clone got its git hooks, and commit links stayed
 * dead. The WORKER knows which consented repos it delivers to, so when it is about to deliver to a REPO target it asks for the same install.
 *
 * It is `installOnce`, called with the keys of that target's clone: one install record per clone, a plain write into EMPTY slots only (a hook the
 * user deleted stays deleted, a foreign hook and a `core.hooksPath` redirect keep their outcomes), nothing for the plugin channel. The state it returns
 * is dropped: the worker prints nothing, and state 6 stays OWED through the install record and its marker, for the next hook that can speak.
 *
 * ⛔ EVERY DISTINCT CLONE of the target, not the first one: a `multi` repo target can list SEPARATE clones of one repo (the main clone, and an agent's
 * scratchpad `git clone`), and a commit made in a clone with no hook is never seen. Worktrees of one clone share a hooks folder, so one install per git
 * common dir. Each clone is judged on its own, and a failure or refusal in one never stops the others.
 *
 * ⛔ A CACHED IDENTITY NEVER AUTHORIZES A FRESH INSTALL. `installOnce` writes only into a clone with NO install record, and that is exactly the clone a
 * remembered answer is least able to speak for: an agent can delete a scratchpad clone and clone another repository at the same path during one worker's
 * life. So the memo (`knownClones`) remembers only clones that are already RECORDED (never a refusal: a foreign hook or a `core.hooksPath` redirect can be
 * lifted, and the next delivery asks again), keyed by the clone's id file and its directory's `.git`, which a replacement clone does not share; those skip every probe. A clone with no such memory has its keys and a STRICT slug (`strictRepoSlug`: a lookup
 * that failed is `null`, never a `local:` fallback that slips past a slug exclusion) resolved NOW, and a failed lookup defers the install to the next delivery.
 * Consent is checked with the target's slug and with the clone's own.
 *
 * Same admission as delivery (`isCaptureAllowed`). A folder target has no git. `heartbeat` is the delivery's session-lock beat: the probes are synchronous
 * spawns that no timer can beat through, so it is asked between directories and the install stops when the lock is lost. Never throws: delivery must not
 * fail because a hook could not be written.
 */
export function installForWorkerTarget(ctx, target, heartbeat) {
    try {
        if (target.kind !== "repo" || ctx.selfPath === "")
            return;
        const seen = new Set();
        for (const dir of [...target.worktrees, target.ledgerKey]) {
            if (heartbeat !== undefined && !heartbeat())
                return;
            try {
                const memoKey = `${ctx.home}\0${dir}`;
                const known = knownClones.get(memoKey);
                if (known !== undefined) {
                    // Validated BEFORE the same-delivery dedupe: a remembered worktree whose directory was replaced by an independent clone must not be skipped as "already
                    // seen" through the old common dir another entry of this target shares. Valid only while the clone and the directory's `.git` are the ones remembered.
                    if (cloneIdIfPresent(known.consent) === known.cloneKey && dotGitIdentity(dir) === known.dotGit) {
                        seen.add(known.consent);
                        continue;
                    }
                    knownClones.delete(memoKey);
                }
                const keys = resolveProjectKeys(dir);
                if (keys === null || seen.has(keys.consent))
                    continue;
                seen.add(keys.consent);
                const id = cloneIdIfPresent(keys.consent);
                if (id !== null && readInstallRecord(ctx.home, id) !== null) {
                    knownClones.set(memoKey, { consent: keys.consent, cloneKey: id, dotGit: dotGitIdentity(dir) });
                    continue;
                }
                const own = strictRepoSlug(keys.worktree);
                if (own === null)
                    continue; // git could not say: defer, never a `local:` identity for an install
                if (!isCaptureAllowed(ctx.home, keys, () => target.slug) || !isCaptureAllowed(ctx.home, keys, () => own))
                    continue;
                const { cloneKey } = installOnce(ctx, keys);
                // Only a RECORDED install is remembered. A refusal (a foreign hook, a `core.hooksPath` redirect) can be lifted during a worker's life, and the next
                // delivery asks again, as it always did.
                if (cloneKey !== "" && readInstallRecord(ctx.home, cloneKey) !== null)
                    knownClones.set(memoKey, { consent: keys.consent, cloneKey, dotGit: dotGitIdentity(dir) });
            }
            catch {
                // One clone's failure never stops the others.
            }
        }
    }
    catch {
        // Delivery goes on.
    }
}
/** The clone id file's content, WITHOUT making one (`cloneId` writes it): null when there is none. */
function cloneIdIfPresent(commonDir) {
    try {
        const text = readFileSync(join(commonDir, CLONE_ID_FILE), "utf8").trim();
        return /^[0-9a-f]{32}$/.test(text) ? text : null;
    }
    catch {
        return null;
    }
}
/**
 * What `<dir>/.git` IS, from the file system alone (no git spawn): its device and inode, and the `gitdir:` pointer when it is a file (a linked worktree).
 * A linked worktree removed and replaced by an independent clone at the same path still names the OLD common dir's id from the memo, so the id alone
 * cannot tell them apart; this can. Empty when there is no `.git` to read.
 */
function dotGitIdentity(dir) {
    try {
        const path = join(dir, ".git");
        const st = lstatSync(path);
        return `${st.dev}:${st.ino}:${st.isFile() ? readFileSync(path, "utf8").trim() : ""}`;
    }
    catch {
        return "";
    }
}
/** Per (home, directory): clones this worker has seen RECORDED, with the id they had and the identity of the directory's `.git`. See `installForWorkerTarget`. */
const knownClones = new Map();
/**
 * The `SessionStart` hook body. Returns the stdout payload or null; never throws past the caller's catch, and
 * opens no transcript.
 *
 * Precedence — one hook speaks at most once: 9, then 10, then 1, then 5, then reading's end, then 7, 8, 6. (States 2 and 4 need a send, and
 * 3 is `hookBody`'s own check ahead of the branch, so on a runtime below the Node floor 3 outranks 9: nothing
 * else on such a runtime works either.) A state that is already claimed returns null and the next one speaks.
 *
 * State 10 needs a usable credential, so it cannot share a session with state 1; it outranks 5 and the three install states.
 * It is the one notice that can speak from a clone THIS machine does not capture — the clone an account grant names is exactly
 * such a clone — so it is gated on the clone having a remote (as state 9 is), not on `isCaptureAllowed`. What it sends is the
 * machine's credential and no word about the clone.
 */
export async function sessionStartPayload(ctx) {
    const keys = resolveProjectKeys(ctx.cwd);
    if (keys === null)
        return null;
    const slugOf = onceRepoSlug(keys.worktree);
    // ⛔ CURSOR'S `sessionStart` HAS NO USER-VISIBLE FIELD (Open Question 1, static read), so it installs and says
    // NOTHING: it renders no notice and, because `renderNotice` is what claims, it claims none. Rendering here would
    // print a line nobody sees AND use up the clone's state 6 and the machine's once-a-day 9 and 5, leaving Claude
    // Code and Codex quiet. State 6 stays owed (`installOnce`) for the next hook that can speak — Cursor's first
    // `stop`. Ahead of the state-9 branch for the same reason. And it makes no GET: the answer would be a notice nobody sees,
    // and the stale mark stays for a hook that can speak.
    // Antigravity's has a field, but it goes to the model and not to the person.
    if (ctx.agentId === "cursor" || ctx.agentId === "antigravity") {
        if (isCaptureAllowed(ctx.home, keys, slugOf))
            installOnce(ctx, keys);
        return null;
    }
    // State 9 first. An unreadable `grants.json` denies every repo with a remote, so the hook can say so once a
    // day per machine — but only from a clone it WOULD have captured, so a folder with no remote hears nothing.
    if (grantsUnreadable(ctx.home) && !isLocalSlug(slugOf())) {
        return ctx.notice("grants_unreadable");
    }
    const allowed = isCaptureAllowed(ctx.home, keys, slugOf);
    // The side effect comes before any notice, so a higher-precedence notice never costs the install — and state 6
    // stays OWED to a later session rather than lost (`installOnce`).
    const installed = allowed ? installOnce(ctx, keys) : null;
    // ⛔ A clone this machine does NOT capture may still be where an account grant is named, so it may make the one GET — under VT's five
    // conditions (#89): (1) the request is the bare `GET /ingest/v1/grants` with only the credential, client-version and accept headers;
    // (2) nothing is written into the clone (no clone id, no git config, no hook); (3) no transcript is opened or stat'ed (this module never
    // names `transcript_path`); (4) the conditions are machine-wide — stale, at most hourly across ALL clones, `timeoutMs` ≤ 1,000, 64 KiB,
    // a stalled or oversize answer stays stale; (5) THE SLUG RESOLVES LAZILY: the remote is looked up (a git spawn) only when the account
    // state this machine already holds names at least one owner or repo AND is stale. A machine whose cached account is empty never spawns git
    // for this, and a clone with no remote asks nothing.
    if (!allowed) {
        const cached = readAccountState(ctx.home);
        const isNamed = cached.stale && cached.account !== null && cached.account.owners.length + cached.account.repos.length > 0;
        if (!isNamed && !isOffThere(ctx.home, cached))
            return null;
        if (isLocalSlug(slugOf()))
            return null;
    }
    const load = loadCredential({ env: ctx.env, home: ctx.home });
    if (load.kind === "ok") {
        // State 10. The GET is due only when the account state is stale and an hour has passed (`session_grants.ts`).
        const found = await refreshAccountGrants({
            env: ctx.env,
            home: ctx.home,
            credential: load.credential,
            // Section D1: a captured clone names its own repository, so an owner grant still gets its key.
            ...(allowed && namesARepository(ctx.home, slugOf()) ? { repo: slugOf() } : {}),
            ...(ctx.fetch === undefined ? {} : { fetch: ctx.fetch }),
            ...(ctx.now === undefined ? {} : { now: ctx.now }),
            ...(ctx.budgetLeftMs === undefined ? {} : { budgetLeftMs: ctx.budgetLeftMs }),
        });
        if (found !== null) {
            const unnamed = ctx.notice("account_grants_unnamed", undefined, undefined, undefined, found);
            if (unnamed !== null)
                return unnamed;
        }
    }
    // Everything below is about a clone this machine captures. A clone it does not capture is silent, as it always was.
    if (!allowed || installed === null)
        return null;
    if (load.kind !== "ok") {
        const notConnected = ctx.notice("not_connected");
        if (notConnected !== null)
            return notConnected;
    }
    else {
        const endsAt = endingSoon(metaFor(ctx.home, credentialFingerprint(load.credential)), Date.now());
        if (endsAt !== null) {
            const ending = ctx.notice("credential_ending", load.credential, endsAt);
            if (ending !== null)
                return ending;
        }
    }
    const readsUntil = readingEndsSoonMs(ctx.home, (ctx.now ?? (() => new Date()))().getTime());
    if (readsUntil !== null) {
        const ending = ctx.notice("reading_ending", undefined, new Date(readsUntil).toISOString());
        if (ending !== null)
            return ending;
    }
    if (installed.state === null)
        return null;
    return ctx.notice(installed.state, undefined, undefined, installed.cloneKey);
}
//# sourceMappingURL=session_start.js.map