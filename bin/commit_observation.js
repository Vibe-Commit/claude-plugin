/**
 * THE OBSERVATION STEP — every consented commit, observed (contract section E2, plan Phase 1, D18).
 *
 * `post-commit` and `post-rewrite` call this right after the consent gate and before the session ladder can return, so a commit nobody can attribute
 * (a human's, an idle clone's, a refused agent's) is still observed. It writes ONE record to the account's outbox (`commit_outbox.ts`); the uploader
 * sends it. Nothing here touches the spool.
 *
 * ## ⛔ THE RULES THIS RUNS UNDER (it runs inside the user's `git commit`)
 *
 *   - **It never throws and it never writes to stdout or stderr.** Its caller also wraps it in its own try; a throw here must not change the spool line.
 *   - **No network.** Not one request, and not a lazy fetch: a partial clone gets paths only (D4), checked from config before the diff, and the diff runs with
 *     `GIT_NO_LAZY_FETCH=1` (git 2.44's `--no-lazy-fetch`, ignored by older gits) as the second guard.
 *   - **A budget of 1 s for the whole step, 4 MiB of diff and 5,000 significant lines.** Over any bound the commit is sent with its PATHS ONLY and the
 *     record says which bound (`skip`). Nothing is truncated: a partial set of tags would be a wrong answer that looks right.
 *   - **No key, no tags.** Lines are hashed with the cached scoped key (`line_keys.ts`) in memory; with no key only paths are sent. No unkeyed hash of a
 *     line exists anywhere in this step.
 *   - **A shallow clone is paths-less too** (D26): a graft boundary makes the diff the whole tree, so the record carries no parents, paths or tags. It still
 *     carries the session ids from the environment.
 */
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { DIALECTS } from "./agents/registry.js";
import { appendObservation, noteObservationSkipped, noteObservedSha, OUTBOX_TTL_MS } from "./commit_outbox.js";
import { namesARepository, normalizeSlug, readAccountState, writeAccountState } from "./consent.js";
import { loadCredential } from "./credential.js";
import { rebaseInProgress } from "./git.js";
import { gitEnv } from "./git_env.js";
import { lineKeyFor, noteKeyWanted } from "./line_keys.js";
import { withMachineLock } from "./machine_lock.js";
import { checkoutKeyOf, keyBytes, NORMALISATION_VERSION, tagsOfPatch } from "./line_tags.js";
import { physicalPath } from "./physical_path.js";
import { clearSpawnBudget, SPAWN_BUDGET_FRACTION, startSpawnBudget } from "./spawn_budget.js";
import { ingestUrl } from "./post.js";
import { boundIdentity } from "./upload_account.js";
/** The whole step, spawns included. */
export const STEP_BUDGET_MS = 1000;
const EARLIER_BUDGET_MS = 20_000;
export const MAX_DIFF_BYTES = 4 * 1024 * 1024;
export const MAX_SIGNIFICANT_LINES = 5000;
/** The server's own bounds on one observation (contract D2). */
const MAX_PATHS = 10_000;
const MAX_PATH_CHARS = 1024;
const MAX_PAIRS = 200;
const MAX_PARENTS = 16;
/** How long a hook waits for the machine lock to mark the keys stale. */
const MARK_STALE_WAIT_MS = 150;
/** The serialized record, which the route bounds at 4 MiB for the whole request. A record over this loses its paths and tags (counted), never the commit itself. */
export const MAX_RECORD_JSON_BYTES = 3_500_000;
const MAX_SESSIONS = 32;
/**
 * The environment git runs in. A CONFIG probe (the partial-clone question) must read the repository's own configuration the way git itself does for an object lookup: an inherited `GIT_CONFIG`
 * would make `git config` read that one file alone, and a non-C locale would make its key patterns miss a remote whose name is not valid text; so the probe runs without `GIT_CONFIG` and with
 * `LC_ALL=C`.
 */
function probeEnv(configProbe) {
    const env = { ...gitEnv({ GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0" }) };
    if (configProbe) {
        delete env.GIT_CONFIG;
        env.LC_ALL = "C";
    }
    return env;
}
function runGit(dir, args, limits) {
    const left = limits.deadlineAt - limits.clock();
    if (left <= 0)
        return { kind: "timeout" };
    try {
        const done = spawnSync("git", ["-C", dir, ...args], {
            timeout: left,
            // A bound that is a bound: a git (or a wrapper) that ignores SIGTERM must not hold a user's `git commit` for as long as it likes.
            killSignal: "SIGKILL",
            maxBuffer: limits.maxBytes,
            stdio: ["ignore", "pipe", "ignore"],
            env: probeEnv(limits.configProbe === true),
        });
        const code = done.error?.code;
        if (code === "ETIMEDOUT")
            return { kind: "timeout" };
        if (code === "ENOBUFS")
            return { kind: "bytes" };
        if (done.error !== undefined || done.status === null)
            return { kind: "failed" };
        return done.status === 0 ? { kind: "ok", out: done.stdout } : { kind: "exit", status: done.status };
    }
    catch {
        return { kind: "failed" };
    }
}
/** Every dialect's session id in the environment: what the commit's process could see, with no walk of the process tree. */
export function sessionsOfEnv(env) {
    const out = [];
    for (const dialect of DIALECTS) {
        let id = null;
        try {
            id = dialect.sessionIdFromEnv(env);
        }
        catch {
            id = null;
        }
        // One id the server would refuse (a control character, a C1 control, a lone surrogate) must not lose the whole record, so it is left out here.
        // eslint-disable-next-line no-control-regex
        if (id !== null && id.length >= 1 && id.length <= 128 && !/[\u0000-\u001f\u007f-\u009f]/.test(id) && !LONE_SURROGATE.test(id))
            out.push({ agent: dialect.id, id });
    }
    return out.slice(0, MAX_SESSIONS);
}
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const FULL_SHA = /^[0-9a-f]{40}$/;
/**
 * Is this a partial clone, asked of git's CONFIG alone (no network), inside one second? `null`: git did not answer, which a caller that must not touch the network treats as partial.
 * Shared with the session spool's path list (`hooks/post_commit.ts`), so both ask the same question the same way.
 */
export function partialCloneOf(dir, clock = Date.now) {
    return isPartialClone(dir, { deadlineAt: clock() + 1000, clock, maxBytes: 64 * 1024 });
}
/**
 * Is this a partial clone? Git's CONFIG only, no network. A repository is partial when ANY of these says so, because git itself treats each as a promisor remote:
 *  - `extensions.partialClone` is set (it names the promisor remote);
 *  - a `remote.<name>.partialCloneFilter` is set (a filter alone makes the remote a promisor for git 2.39);
 *  - a `remote.<name>.promisor` is true, read with git's OWN boolean rules (`--type=bool`: `true`, `yes`, `on`, any non-zero number; `false`, `no`, `off`, `0`, `00` and the empty string are false).
 * `null`: git did not answer (a failure, a timeout, a value that is not a boolean): the caller must then act as for a partial clone.
 */
function isPartialClone(dir, callerLimits) {
    // Every caller gets the config probe's environment (no inherited `GIT_CONFIG`, `LC_ALL=C`): set here, for both reads, and not by the caller.
    const limits = { ...callerLimits, configProbe: true };
    const strings = runGit(dir, ["config", "--get-regexp", "^(extensions\\.partialclone|remote\\..*\\.partialclonefilter)$"], limits);
    if (strings.kind === "ok" && strings.out.toString("utf8").split("\n").some((l) => l.trim() !== ""))
        return true;
    if (strings.kind !== "ok" && !(strings.kind === "exit" && strings.status === 1))
        return null;
    const flags = runGit(dir, ["config", "--type=bool", "--get-regexp", "^remote\\..*\\.promisor$"], limits);
    if (flags.kind === "exit")
        return flags.status === 1 ? false : null;
    if (flags.kind !== "ok")
        return null;
    return flags.out
        .toString("utf8")
        .split("\n")
        .filter((l) => l.trim() !== "")
        .some((l) => l.trim().split(/\s+/).pop() === "true");
}
/**
 * The slug, inside the step's budget. The consent gate has usually resolved it already (the thunk is shared); when it has not, resolving it can spawn `git remote get-url` and `ssh -G`,
 * so the spawn budget is armed for what is left of the step and disarmed after, and a lookup that runs out is no slug at all.
 */
function boundedSlug(deps, deadlineAt, clock) {
    const left = deadlineAt - clock();
    if (left <= 0)
        return null;
    try {
        startSpawnBudget(left / SPAWN_BUDGET_FRACTION, clock());
        return deps.slug();
    }
    catch {
        return null;
    }
    finally {
        clearSpawnBudget();
    }
}
function prepare(deps, deadlineAt, clock) {
    const url = ingestUrl(deps.env);
    if (url === null)
        return null;
    // ⛔ NO ACCOUNT, NO OBSERVATION. A record made with no credential would sit under the plain identity, which the first account to sign in on this machine inherits: that person
    // would upload a stranger's commits. It is skipped, and counted.
    const load = loadCredential({ env: deps.env, home: deps.home });
    if (load.kind !== "ok") {
        noteObservationSkipped(deps.home, "no_account");
        return null;
    }
    // ⛔ THE IDENTITY IS THE LOADED CREDENTIAL'S OWN, FROM ONE READ OF THE ACCOUNT RECORD (`boundIdentity`). A switch writes the account record and then the credential; between the two (or after a
    // crash between them) the record names the new account beside the old credential, and a record queued then would be sent by the new account. The identity is derived right here, before the
    // slug is resolved (which takes time), and never read again: skipped, and counted, when the credential is not the one on record.
    const identity = boundIdentity(deps.home, { url, env: deps.env }, load.credential);
    if (identity === null) {
        noteObservationSkipped(deps.home, "account_mismatch");
        return null;
    }
    const slug = boundedSlug(deps, deadlineAt, clock);
    if (slug === null)
        return null;
    const repo = normalizeSlug(slug);
    // In the cloud a clone with no remote has no destination: there is nobody to route the observation to.
    if (!namesARepository(deps.home, repo))
        return null;
    return { identity, repo };
}
/**
 * Observe the commit that just happened. Returns the record written, or null. **NEVER THROWS.**
 */
export function observeCommit(deps) {
    try {
        const clock = deps.clock ?? Date.now;
        const startedAt = clock();
        const limits = { deadlineAt: startedAt + (deps.earlier === undefined ? STEP_BUDGET_MS : EARLIER_BUDGET_MS), clock, maxBytes: MAX_DIFF_BYTES };
        const prepared = prepare(deps, limits.deadlineAt, clock);
        if (prepared === null)
            return null;
        const head = runGit(deps.toplevel, ["log", "-1", "--no-show-signature", "--format=%H%x00%P%x00%cI", deps.earlier ?? "HEAD"], limits);
        if (head.kind !== "ok")
            return null; // no HEAD, or git would not answer: nothing to say about a commit we cannot name
        const [sha = "", parentField = "", committedAt = ""] = head.out.toString("utf8").trim().split("\0");
        if (!FULL_SHA.test(sha))
            return null; // a SHA-256 repository is unsupported until a decision
        const parents = parentField.split(" ").filter((p) => p !== "");
        if (parents.some((p) => !FULL_SHA.test(p)))
            return null;
        // ⛔ A COMMIT MADE BY A REBASE IS NOT OBSERVED: each replayed commit would be a record of its own, and `post-rewrite` carries the pairs of the whole rewrite. Counted.
        if (deps.earlier === undefined && rebaseInProgress(deps.toplevel, (dir, args) => {
            const r = runGit(dir, args, limits);
            return r.kind === "ok" ? r.out.toString("utf8") : null;
        })) {
            noteObservationSkipped(deps.home, "rebase_in_progress");
            return null;
        }
        const stored = lineKeyFor(deps.home, prepared.identity, prepared.repo);
        const key = stored === null ? null : keyBytes(stored.key);
        const checkout = key === null ? undefined : checkoutKeyOf(key, physicalPath(deps.toplevel) ?? deps.toplevel);
        let skip;
        let paths;
        let files;
        let withParents = true;
        // ⛔ THE ORDER IS THE GUARD, and no `diff-tree` of any kind runs before both probes have answered (D4, D26): a treeless partial clone would fetch trees for even a
        // `--name-only`, and a graft boundary makes any diff the whole tree.
        const shallow = runGit(deps.toplevel, ["rev-parse", "--is-shallow-repository"], limits);
        if (shallow.kind !== "ok" || shallow.out.toString("utf8").trim() !== "false") {
            // ⛔ FAILS CLOSED (D26), a timeout too: if git cannot say the clone is complete, it is shallow. An amended boundary commit would otherwise become a permanent root commit.
            skip = "shallow";
            withParents = false;
        }
        else {
            const partial = isPartialClone(deps.toplevel, limits);
            if (partial === null)
                skip = "diff_failed";
            else if (partial)
                skip = "partial_clone";
            else if (parents.length > 1)
                skip = "merge"; // a merge has no single diff; sending `paths: []` would read as "changed nothing"
            if (parents.length > MAX_PARENTS)
                withParents = false; // the server takes at most 16; an octopus merge is sent without them rather than refused whole
            if (skip === undefined) {
                const names = runGit(deps.toplevel, ["diff-tree", "-z", "--root", "--no-commit-id", "--name-only", "-r", sha], limits);
                if (names.kind === "ok")
                    paths = names.out.toString("utf8").split("\0").filter((p) => p !== "");
                else
                    skip = names.kind === "timeout" ? "over_time" : names.kind === "bytes" ? "over_bytes" : "diff_failed";
                if (paths !== undefined && paths.length > MAX_PATHS) {
                    paths = undefined;
                    skip = "over_bytes";
                }
            }
            if (skip === undefined && key === null) {
                skip = "no_key";
                // An owner grant may cover this repository while nothing named it, so the next grants read names it (`line_keys.ts`).
                if (noteKeyWanted(deps.home, prepared.identity, prepared.repo))
                    markKeysWantedStale(deps.home);
            }
            if (skip === undefined && key !== null) {
                const patch = runGit(deps.toplevel, ["-c", "core.quotepath=false", "diff-tree", "-M", "-p", "-U0", "--root", "--no-commit-id", "--no-color", "--no-ext-diff", "--no-textconv", "--src-prefix=a/", "--dst-prefix=b/", sha], limits);
                if (patch.kind !== "ok") {
                    skip = patch.kind === "timeout" ? "over_time" : patch.kind === "bytes" ? "over_bytes" : "diff_failed";
                }
                else {
                    const tagged = tagsOfPatch(patch.out, { key, maxSignificant: MAX_SIGNIFICANT_LINES, now: clock, deadlineAt: limits.deadlineAt });
                    // What looked like a secret was not hashed: counted, by number only.
                    if (tagged.secretLines > 0)
                        noteObservationSkipped(deps.home, "secret_lines", tagged.secretLines);
                    if (tagged.secretFiles > 0)
                        noteObservationSkipped(deps.home, "secret_files", tagged.secretFiles);
                    if (tagged.timedOut)
                        skip = "over_time";
                    else if (tagged.overLines)
                        skip = "over_lines";
                    else if (clock() > limits.deadlineAt)
                        skip = "over_time";
                    else
                        files = tagged.files.filter((f) => f.path.length <= MAX_PATH_CHARS);
                }
            }
        }
        if (files !== undefined && files.length === 0)
            files = undefined;
        const nowMs = deps.nowMs ?? Date.now();
        const record = {
            v: 1,
            id: randomUUID(),
            kind: "commit",
            at: nowMs,
            exp: nowMs + OUTBOX_TTL_MS,
            repo: prepared.repo,
            consent: deps.consent,
            sha,
            ...(withParents ? { parents } : {}),
            ...(committedAt !== "" ? { committed_at: committedAt } : {}),
            ...(checkout === undefined ? {} : { checkout }),
            ...(paths === undefined ? {} : { paths }),
            // `key` rides with `checkout` or `files` (a checkout is only comparable with its key version); `nv` rides with `files` alone (contract E5).
            ...(stored === null || (checkout === undefined && files === undefined) ? {} : { key: { v: stored.v, scope: stored.scope } }),
            ...(files === undefined ? {} : { files, nv: NORMALISATION_VERSION }),
            ...(skip === undefined ? {} : { skip }),
            sessions: deps.earlier === undefined ? sessionsOfEnv(deps.env) : [],
        };
        const bounded = boundRecord(record);
        if (!appendObservation(deps.home, prepared.identity, bounded, nowMs))
            return null;
        noteObservedSha(deps.home, prepared.identity, prepared.repo, sha, nowMs);
        return bounded;
    }
    catch {
        return null;
    }
}
/**
 * The record, bounded by its SERIALIZED size (the route's bound), not by the raw git output the hook already limited. Over the bound it drops the paths, and with them the line tags
 * (they are keyed by path), and says `over_bytes`. It never drops the observation: the commit's identity and its session ids still go.
 */
function boundRecord(record) {
    if (Buffer.byteLength(JSON.stringify(record), "utf8") <= MAX_RECORD_JSON_BYTES)
        return record;
    const { paths: _paths, files: _files, nv: _nv, ...rest } = record;
    void _paths;
    void _files;
    void _nv;
    const withoutKey = record.checkout === undefined ? (({ key: _key, ...r }) => (void _key, r))(rest) : rest;
    return { ...withoutKey, skip: "over_bytes" };
}
/** A hook found a repository with no key: mark the account state stale so the next SessionStart reads the grants naming it. Never throws. */
/** One read-modify-write of the account record, so under the machine lock the CLI and the worker take; a hook waits briefly and skips (the wanted list is still there for the next sync). */
function markKeysWantedStale(home) {
    try {
        withMachineLock(home, MARK_STALE_WAIT_MS, () => writeAccountState(home, { ...readAccountState(home), stale: true }));
    }
    catch {
        // the wanted list is still there for the next sync
    }
}
/** Observe the pairs a rewrite just made, with no diff and no tags. **NEVER THROWS.** Returns how many records were written. */
export function observeRewrite(deps, pairs) {
    try {
        const clock = deps.clock ?? Date.now;
        const prepared = prepare(deps, clock() + STEP_BUDGET_MS, clock);
        if (prepared === null || pairs.length === 0)
            return 0;
        const nowMs = deps.nowMs ?? Date.now();
        const sessions = sessionsOfEnv(deps.env);
        let written = 0;
        for (let i = 0; i < pairs.length; i += MAX_PAIRS) {
            const record = {
                v: 1,
                id: randomUUID(),
                kind: "rewrite",
                at: nowMs,
                exp: nowMs + OUTBOX_TTL_MS,
                repo: prepared.repo,
                consent: deps.consent,
                sessions,
                pairs: pairs.slice(i, i + MAX_PAIRS),
            };
            if (appendObservation(deps.home, prepared.identity, record))
                written += 1;
        }
        return written;
    }
    catch {
        return 0;
    }
}
//# sourceMappingURL=commit_observation.js.map