/**
 * What "this repository" means ON THE WIRE — `CR-019d`, the client half of
 * `CR-019`.
 *
 * ⚠ **This is not `project.ts`'s question and the two answers are not
 * interchangeable.** `resolveProjectKey()` answers "which work tree is this?"
 * with a local filesystem path, and that path is (since `CR-017d`) half the
 * local state key — it never leaves the machine. `resolveRepoSlug()` answers
 * "which repository is this, in terms the SERVER can resolve?" and its value
 * goes on the wire as `X-Repo-Slug`. Conflating them would put an absolute path
 * from a developer's laptop into a tenant-scoped lookup, so they stay separate
 * functions with separate return shapes.
 *
 * ⛔ **THIS PARAGRAPH USED TO CALL THAT PATH "THE CONSENT KEY" TOO, AND `D184`
 * MADE THAT FALSE.** The consent gate now keys on the canonicalised git COMMON
 * DIR — `resolveProjectKeys(dir).consent` — and `resolveProjectKey`'s own
 * docblock says so in terms (`project.ts:197`). Corrected here rather than left
 * standing, because this is the paragraph a reader meets first and it was
 * teaching the retired model.
 *
 * ## The contract this must satisfy, read from the merged server, not inferred
 *
 * `CR-019b` shipped and `X-Repo-Slug` is REQUIRED. `parseIngestHeaders`
 * (`vibecommit-mcp/src/conversation/ingest_session.ts`) rejects an absent header
 * — and a present one that is empty after `.trim()` — with a 400 whose reason is
 * `missing X-Repo-Slug`, and rejects anything over 256 characters. So there is
 * no lenient path to fall back to: this module always returns a non-empty slug
 * for a directory that has a git toplevel at all.
 *
 * D57 §OV1 is why the server is strict: *"A NULL `repository_id` is
 * fail-closed-invisible per `org_access_model.sql`, so without this every hook
 * capture would be hidden from its own author."* `readable_repository_ids` is a
 * POSITIVE list, so a capture with no repository renders to nobody — including
 * the person who just made it. A 400 is strictly better than that silence.
 *
 * ## The two keys have different GRAIN, and that is correct in both directions
 *
 * This is where the local and wire identities line up, so it is where the
 * mismatch between them belongs on the record. A linked `git worktree` has its
 * own toplevel — verified, `rev-parse --show-toplevel` returns the worktree
 * directory, not the main clone — so two worktrees of one repository are two
 * `repoKey`s and therefore two local offset ledgers, while sharing one `origin`
 * makes them one `repoSlug` and one server `repository_id`.
 *
 * Both halves of that are the behaviour you want. Locally, separate ledgers are
 * the safe direction: the state key exists to keep two work trees from applying
 * each other's byte offsets (`CR-017d`, D58), and over-separating costs a resync
 * at worst. On the wire, one identity is simply true — two worktrees of one
 * repository ARE one repository, and minting two would fragment the audit record
 * of a single repo.
 *
 * ⛔ **THE SPLIT IS NOW THE STATE BUCKET'S ALONE, AND IT USED TO BE EVERYTHING'S
 * (`D184`).** Read the paragraph above as being about the OFFSET LEDGER, because
 * that is all it still governs. Consent no longer follows the toplevel: it keys
 * on the git common dir, which a main clone and every worktree linked to it
 * SHARE. So the two statements a reader is likely to run together are now
 * opposites — two worktrees are **two** state buckets and **one** consent
 * grant — and the `CR-017d`/D58 reasoning above is kept verbatim because it is
 * still exactly right about the half it was written for.
 *
 * ⚠ **The reason they moved apart is the same fact seen from two sides.** A
 * per-worktree consent key made an agent session inside a `git worktree` capture
 * NOTHING, silently, while `D19` makes worktree-per-builder the house convention
 * — so sharing was the fix. A per-worktree state key is what stops two work
 * trees applying each other's byte offsets — so separating is the fix. One
 * value could not do both, and `project.ts` is where the two are produced
 * together precisely so taking the wrong one has to be deliberate.
 *
 * The one reachable oddity: two worktrees driven by ONE Claude Code session (so,
 * one `session_id`) would keep two independent client ledgers against a single
 * server stream key. The server is idempotent on `(session, offset)` and treats
 * a disagreement as a resync, so the cost is re-sent bytes, never a cross-repo
 * bleed. Not designed around; recorded so the next person meets it as a known
 * property rather than a surprise.
 *
 * ## Case, and why this does not lowercase
 *
 * `resolve_repository` canonicalises with `lower(trim(coalesce(slug, '')))` and
 * the App-installation oracle compares `lower(r.repo_full_name) = v_slug`, so
 * both sides are lowercased and case cannot affect resolution. What case DOES
 * affect is the row the server writes: `display_name` is
 * `trim(p_source_repo_full_name)` — the raw value sent here. Preserving the
 * remote's own case therefore gives a correctly-cased display name for free,
 * and lowercasing would throw that away for no gain.
 *
 * @provenance vibecommit-mcp src/conversation/ingest_session.ts — parseIngestHeaders, read
 * @provenance vibecommit-schema org_access_model.sql — readable_repository_ids, read
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, openSync, readSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { gitEnv, withoutFilters } from "./git_env.js";
import { startsNothingThatConnects } from "./mode.js";
import { spawnTimeoutMs } from "./spawn_budget.js";
/**
 * Per-spawn CEILINGS — the most any one call may take when no hook budget is
 * armed (a CLI verb). ⚠ **A ceiling is not a bound**: four of these on one hook
 * path summed to 20s against a 5s watchdog, which is `TODOS[87]`. What bounds
 * them is `spawnTimeoutMs`, which hands back the SMALLER of the ceiling and what
 * is left of one shared window.
 */
const GIT_TIMEOUT_MS = 5_000;
/** Tighter than the git probes: `ssh -G` is pure config evaluation, measured ~4ms. */
const SSH_TIMEOUT_MS = 2_000;
/**
 * Hosts whose URLs are confidently GitHub.com — and therefore the ONLY hosts
 * that emit an UNQUALIFIED two-segment `owner/repo`.
 *
 * `ssh.github.com` is GitHub's documented port-443 SSH endpoint, used by anyone
 * behind a firewall that blocks 22. It is the same host in every sense that
 * matters here, and dropping those users to `local:` would silently cost them
 * repository attribution for a config GitHub itself tells them to use.
 *
 * ⚠ **THIS SET MUST NOT GROW TO INCLUDE GHES OR ANY OTHER FORGE** (D157). It is
 * not "hosts we support" — it is "hosts whose slug the App-installation oracle
 * can resolve". `resolve_repository` matches the oracle on
 * `github_installation_repos.repo_full_name`, which is `owner/repo`, so a host
 * added here starts claiming the github.com namespace. Every other host is
 * host-qualified instead — see `parseRemoteSlug`.
 */
export const GITHUB_HOSTS = new Set(["github.com", "ssh.github.com"]);
/**
 * A hostname we are willing to hand to `ssh` and to put in a slug.
 *
 * ⚠ **THIS IS AN ARGUMENT-INJECTION GUARD, NOT A VALIDATOR.** `execFileSync`
 * closes the shell-injection hole but NOT the option-injection one: a host is
 * attacker-influenced (it comes from `.git/config`, which travels with a clone),
 * and `fromScpLike`'s host group happily matches a leading `-`. Measured:
 * `ssh -G "-oProxyCommand=…"` is parsed as FLAGS and prints ssh's usage. So a
 * host that is not plainly a hostname never reaches `ssh` — and `--` below is
 * the second, independent guard, because two cheap guards on a spawn beat one.
 *
 * No leading or trailing `-` or `.`, and nothing outside the LDH set, which is
 * what a real DNS name is anyway.
 */
export const HOSTNAME = /^[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$/;
/**
 * A GitHub account name: alphanumerics and hyphens, no leading or trailing
 * hyphen. Deliberately GitHub's own rule rather than "anything without a
 * slash" — see the confidence note on `resolveRepoSlug`.
 */
export const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;
/** A GitHub repository name. `.` and `..` are excluded below, not here. */
export const REPO = /^[A-Za-z0-9._-]+$/;
/**
 * `owner/repo` for a work tree whose `origin` is GitHub, `host/owner/repo` for
 * any other host, else `local:<sha256(abspath)[0:12]>`.
 *
 * **Takes the TOPLEVEL, not a `cwd`.** Every caller already has it: the hook
 * resolves `resolveProjectKey(input.cwd)` once, before consent is asked (a null
 * there only means the turn ended outside a work tree; the session's own records
 * may still name granted repos, see `session_targets`), so re-deriving it here would be a second
 * `git rev-parse` spent against the hook's wall-clock budget (DESIGN.md §13.7)
 * to recompute a value the caller is holding — and a second call could disagree
 * with the first, which is the same reason `CR-017d` reuses it for the state key
 * rather than recomputing.
 *
 * **Never returns empty.** A work tree always has an identity: with a remote it
 * is the remote's, without one it is the path's. That is what lets the server
 * require the header (D58 §ER25).
 *
 * ## ⚠ Why `local:` had to stop being the answer for a real remote (D157)
 *
 * `localSlug` hashes the developer's OWN ABSOLUTE PATH. That is correct for a
 * work tree with no remote — there is nothing else to key on, and two such trees
 * genuinely are two repositories. It is WRONG for a tree that has a remote:
 * every colleague, and every second clone on one machine, mints a DIFFERENT
 * repository for what is provably one repo. Captures never join, the graph
 * cannot span them, and **nothing errors** — the failure is silent by
 * construction, which is what made it survive this long.
 *
 * So `local:` now survives only where it is true: **no remote at all**, or a
 * remote whose path is not `owner/repo` and therefore cannot be named without
 * guessing (`parseRemoteSlug` refuses rather than guesses — `CR-019d`).
 */
export function resolveRepoSlug(toplevel, strict = false, ceilingMs = GIT_TIMEOUT_MS) {
    const remote = gitRemoteUrl(toplevel, strict, ceilingMs);
    const slug = remote === null ? null : parseRemoteSlug(remote);
    return slug ?? localSlug(toplevel);
}
/**
 * `resolveRepoSlug` WITHOUT its silent fallback (any-folder capture, R16 · D18): the wire identity, or **null when git could not
 * say**.
 *
 * `resolveRepoSlug` answers `local:<hash of the path>` whenever the remote lookup returns nothing, and "nothing" covers a remote
 * that is truly absent AND a lookup that timed out or failed. With a spawn budget armed the caller can tell them apart by asking
 * whether the window is spent; `finalize` and `backfill` arm none, so a timeout there stored a WRONG REPOSITORY IDENTITY as the
 * target's sticky slug. This tells them apart at the source: `git remote get-url` exits **2** for "No such remote" (measured,
 * git 2.39.5) and anything else (a timeout, a missing binary, 128) is an error → null → the caller defers.
 *
 * A non-GitHub host reached by an ssh alias is resolved with `ssh -G`; if that lookup FAILS (absent, timed out, no `hostname` line)
 * the plain parse would answer `alias/owner/repo`, an identity that is wrong and, being sticky, stays wrong (C17 #13a). Here that is
 * null as well: the caller defers.
 */
export function strictRepoSlug(toplevel) {
    const timeout = spawnTimeoutMs(GIT_TIMEOUT_MS);
    if (timeout === null)
        return null;
    let url;
    try {
        const out = execFileSync("git", ["-C", toplevel, "remote", "get-url", "origin"], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
            timeout,
            env: gitEnv(),
        }).trim();
        url = out === "" ? null : out;
    }
    catch (error) {
        if (error.status === 2)
            url = null;
        else
            return null;
    }
    let aliasFailed = false;
    const slug = url === null ? null : parseRemoteSlug(url, () => (aliasFailed = true));
    if (aliasFailed)
        return null;
    return slug ?? localSlug(toplevel);
}
/**
 * `strictRepoSlug` as a memoized thunk, for the resolver's `known` repo (C17 #13b): the hook's `onceRepoSlug` falls back to
 * `local:<hash>` on a timeout, and the resolver stores what it is given as the target's sticky identity. The consent gate keeps its
 * own thunk.
 */
export function onceStrictRepoSlug(toplevel) {
    let done = false;
    let slug = null;
    return () => {
        if (!done) {
            slug = strictRepoSlug(toplevel);
            done = true;
        }
        return slug;
    };
}
/**
 * `resolveRepoSlug` as a memoized thunk — what the consent gates hand to `isCaptureAllowed`.
 *
 * The slug costs `git remote get-url` and, for a host that is not GitHub, an `ssh -G`. The gate needs it only when the
 * answer depends on it (a `grants.json` is present), and the hook that asked often needs it again straight after (the
 * `X-Repo-Slug` header), so both share this one resolution: a second call could disagree with the first, and would cost
 * a second spawn against the hook's budget.
 */
export function onceRepoSlug(toplevel, ceilingMs = GIT_TIMEOUT_MS) {
    let slug;
    return () => (slug ??= resolveRepoSlug(toplevel, false, ceilingMs));
}
/**
 * The remote slug of the clone whose git COMMON DIR is `commonDir` — a consent key from `projects.json` — or null.
 *
 * `vibecommit off` uses it to find the other clones on this machine that are the same repo. Unlike `resolveRepoSlug`
 * it never falls back to `local:<path hash>`: a clone with no readable remote, or a directory that no longer exists,
 * is "unknown" here, and unknown must not match anything.
 */
export function remoteSlugOfCommonDir(commonDir) {
    const remote = gitRemoteUrl(commonDir);
    return remote === null ? null : parseRemoteSlug(remote);
}
/**
 * The names of a clone that has no remote, as the caller knows. Such a name is made from the work tree's path, so each of its work trees has one of its own. Beside its git folder
 * lies only an ordinary clone's: a bare repository has added ones, and a submodule's is written down in its settings.
 */
export function unnamedSlugsOf(commonDir) {
    const added = (gitProbe(commonDir, ["worktree", "list", "--porcelain"]) ?? "").split("\n").flatMap((line) => (line.startsWith("worktree ") ? [line.slice(9)] : []));
    const set = (gitProbe(commonDir, ["config", "--get", "core.worktree"]) ?? "").trim();
    return [...new Set([dirname(commonDir), ...added, ...(set === "" ? [] : [resolve(commonDir, set)])])].map(localSlug);
}
/** Git said nothing: it took too long, didn't start, or ended other than with the two codes it says no with. Only a `strict` question throws it. */
export class GitSilent extends Error {
}
/** What a failed git call answers: null, the no. ⛔ THROWS `GitSilent` for a `strict` question that git didn't answer: that is not a no. */
export function saidNo(error, strict) {
    const status = error?.status;
    if (strict && status !== 2 && status !== 128)
        throw new GitSilent();
    return null;
}
/** The answer to strict questions, or "silent" when git left one of them open. */
export function unlessSilent(ask) {
    try {
        return ask();
    }
    catch (error) {
        if (error instanceof GitSilent)
            return "silent";
        throw error;
    }
}
/**
 * `origin`'s URL, or null when there is no `origin` (or git cannot say).
 *
 * `execFileSync` with an argument array, never a shell string — a repository
 * path containing a space or a `;` is ordinary on a developer's machine and
 * would be a command-injection sink through `execSync`. Same discipline as
 * `project.ts`'s `gitToplevel`, for the same reason.
 */
export function gitRemoteUrl(dir, strict = false, ceilingMs = GIT_TIMEOUT_MS) {
    const timeout = spawnTimeoutMs(ceilingMs);
    if (timeout === null)
        return saidNo(null, strict);
    try {
        const out = execFileSync("git", ["-C", dir, "remote", "get-url", "origin"], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
            timeout,
            env: gitEnv(),
        });
        const url = out.trim();
        return url === "" ? null : url;
    }
    catch (error) {
        // No `origin`, not a work tree, git missing, timeout — all the same answer:
        // we cannot name a remote, so the caller falls back to the local identity.
        // (`strict` tells the last two from the first two.)
        return saidNo(error, strict);
    }
}
/**
 * Run one git command, or return null — the shared probe.
 *
 * ⚠ **AN ARGUMENT ARRAY, NEVER A SHELL STRING.** A repository path containing a
 * space or a `;` is ordinary on a developer's machine and a shell string is a
 * command-injection sink. Identical shape to `gitRemoteUrl` above and
 * `project.ts`'s `gitToplevel`: `-C <dir>`, utf8, stderr discarded, a
 * five-second bound, and a failure that resolves to a VALUE rather than
 * throwing.
 *
 * ⚠ **MOVED HERE FROM `src/commands/why.ts` BY `CR-108`**, because `report`
 * needs the same probe and a second copy is how the two drift. `why`'s screens
 * are byte-identical afterwards — `test/why.test.ts` is the oracle for that,
 * and the move changes no behaviour: this is the same function.
 */
export function gitProbe(dir, args, env, strict = false, settings = [], ceilingMs = GIT_TIMEOUT_MS) {
    const timeout = spawnTimeoutMs(ceilingMs);
    if (timeout === null)
        return saidNo(null, strict);
    try {
        return execFileSync("git", ["-C", dir, ...args], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
            timeout,
            // A bound that is a bound: a git that ignores SIGTERM must not hold the caller (a user's `git commit`) past it.
            killSignal: "SIGKILL",
            env: gitEnv(env, settings),
        });
    }
    catch (error) {
        return saidNo(error, strict);
    }
}
/** The settings' names of the filters a repository has, as `withoutFilters` takes them. ⛔ Null: git didn't say, and then there can be some. With 1 it says that there are none. */
function filtersOf(root) {
    const ask = ["config", "-z", "--name-only", "--get-regexp", "^filter\\..*\\.(clean|smudge|process|required)$"];
    return gitProbe(root, ask) ?? (gitStatus(root, ask) === 1 ? "" : null);
}
/** What a file in the work tree changes against HEAD, as `git diff -U0` prints it. Null: git couldn't say. */
export function diffOfFile(root, path) {
    const filters = startsNothingThatConnects() ? filtersOf(root) : "";
    if (filters === null)
        return null;
    return gitProbe(root, ["--literal-pathspecs", "diff", "--no-color", "--no-ext-diff", "--no-textconv", "-U0", "HEAD", "--", path], undefined, false, withoutFilters(filters));
}
/** `gitProbe`, asked strictly. */
export const strictProbe = (dir, args) => gitProbe(dir, args, undefined, true);
/**
 * Is a rebase running in the repository `dir` is in? `rebase-merge` (the merge and interactive backends) or `rebase-apply` (the apply backend, and `git am`) exists in the git dir.
 *
 * ⛔ **THE PATHS COME FROM GIT, NOT FROM JOINING `.git` ONTO THE TOPLEVEL.** A linked worktree's rebase state is its own and does not live in the main clone's git dir, and
 * `--git-common-dir`'s answer is relative in a main clone and absolute in a worktree: `--git-path` answers for the shape it is in, and is resolved against `dir`.
 *
 * ⚠ A probe failure is FALSE, not in a rebase: for `post-rewrite` that records the pair (one extra pair is deduplicated, a false positive would discard a real `--amend`), and for the commit
 * observation it observes the commit (one extra record the rewrite's own pairs replace). `probe` lets a caller with a tighter bound ask with its own.
 */
export function rebaseInProgress(dir, probe = (d, a) => gitProbe(d, a)) {
    const out = probe(dir, ["rev-parse", "--git-path", "rebase-merge", "--git-path", "rebase-apply"]);
    if (out === null)
        return false;
    return out
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l !== "")
        .some((path) => existsSync(isAbsolute(path) ? path : join(dir, path)));
}
/**
 * 0.17.5 item 1 / Q1.4 (P6 scope): git's exit status, where the status IS the answer: 0, 1, or null for anything else (another exit
 * code, a spawn error, a signal, the spawn budget or the five-second bound). `gitProbe` folds 1 and a timeout into one null, so a
 * `merge-base` that timed out read as "not an ancestor" and deflated the rate.
 */
export function gitStatus(dir, args) {
    const timeout = spawnTimeoutMs(GIT_TIMEOUT_MS);
    if (timeout === null)
        return null;
    try {
        execFileSync("git", ["-C", dir, ...args], { stdio: ["ignore", "ignore", "ignore"], timeout, env: gitEnv() });
        return 0;
    }
    catch (error) {
        const failed = error;
        return failed.status === 1 && (failed.signal ?? null) === null ? 1 : null;
    }
}
/**
 * 0.17.5 item 1: does `ref` name exactly one commit? A range (`HEAD~1..HEAD`) passes `git log` and fails this. rv175-P1 (P6): three
 * answers, through `gitStatus`: true, false (git said no: exit 1, measured for a range on git 2.39.5), or null (git did not answer: a
 * timeout, an error), so a git failure is not reported as a ref that names no single commit.
 */
export function resolvesToCommit(dir, ref) {
    const status = gitStatus(dir, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
    return status === 0 ? true : status === 1 ? false : null;
}
/**
 * Is this a shallow clone?
 *
 * ⚠ **LOAD-BEARING RATHER THAN DEFENSIVE** (D67's posture), and it is the same
 * hazard for two different verbs. `git blame` on a shallow clone attributes
 * every line older than the graft boundary to the boundary commit; a
 * REACHABILITY question on a shallow clone is wrong the same way, because the
 * commits that would answer it may simply not be in the clone. Both return a
 * PLAUSIBLE WRONG ANSWER — D98's hazard class — and shallow clones live in CI
 * containers, which is where nobody is reading the output.
 *
 * ⚠ **FAILS CLOSED.** If git cannot answer, we do not know the clone is
 * complete, and an answer we cannot stand behind is worse than a refusal.
 */
export function isShallowClone(dir) {
    const out = gitProbe(dir, ["rev-parse", "--is-shallow-repository"]);
    return out === null || out.trim() !== "false";
}
/**
 * Is `sha` an ancestor of `ref` — i.e. still reachable from it?
 *
 * ⚠ **THE ONE THING THE SERVER CANNOT ANSWER.** `commit_coverage` returns the
 * shas we hold an edge for and deliberately no rate, because reachability is a
 * property of the user's clone and that process has no repository (D67). This
 * is the client half of that split.
 *
 * ⚠ **FAILS CLOSED, and the direction matters.** `merge-base --is-ancestor`
 * exits 0 for yes and 1 for no, so `gitProbe` returns `""` for reachable and
 * `null` for BOTH "not reachable" and "git could not answer". Those are
 * different facts, and collapsing them would silently count an unanswerable
 * probe as unreachable — deflating the rate rather than refusing it. So the
 * caller is handed `null` for "unknown" and must decide, and `report` refuses.
 */
export function isReachable(dir, sha, ref) {
    // 0.17.5 item 1 + Q1.4 (P6 scope): three answers the caller tells apart. `"absent"`: the sha is not in this clone (the list is
    // repository-wide, so this is the ordinary case; the caller's fix is `git fetch`). `false`: ONLY when `merge-base` itself exited 1 for a
    // sha that is here, against a ref that names one commit. `null`: git did not answer (a timeout, an error), so the caller refuses.
    // Measured (git 2.39.5): `merge-base --is-ancestor` exits 0 / 1, and 128 for an absent sha or a range; `cat-file -e <sha>` exits 0 / 1.
    const ancestor = gitStatus(dir, ["merge-base", "--is-ancestor", sha, ref]);
    if (ancestor === 0)
        return true;
    // ⚠ A REFUSAL AND A NEGATIVE ARE DIFFERENT ANSWERS. If `ref` does not resolve,
    // or the sha is not in this clone at all, the question was never asked — so
    // report `null` rather than folding it into a `false` the caller would count.
    //
    // ⚠ And note the phrasing above avoids the token `from` before a double
    // quote: `test/provenance.test.ts`'s linkage wall is a REGEX over raw text,
    // `/(?:from|import)\s*\(?\s*"([^"]+)"/`, so ordinary prose can read as an
    // import specifier escaping the package. `why.ts` carries the same warning.
    // This comment cost one red run to learn, in the direction that is safe.
    if (resolvesToCommit(dir, ref) !== true)
        return null;
    const present = gitStatus(dir, ["cat-file", "-e", sha]);
    if (present === 1)
        return "absent";
    if (present === null)
        return null;
    return ancestor === 1 ? false : null;
}
/**
 * The `git patch-id` of one commit — the CLIENT-ASSERTED half of a successor
 * pair (`CR-133d`, D111 §1).
 *
 * ⚠ **THE CLIENT IS THE ONLY SIDE THAT CAN COMPUTE THIS.** The server provably
 * cannot: no git dependency, no clone, and its only `child_process` is a
 * best-effort `git show` on no live path (D108). A patch id is a fact about a
 * DIFF, so it survives the rewrite that changes the sha — which is what lets a
 * successor pair resolve through a rebase or GitHub's squash-merge button.
 *
 * ⚠ **IT IS EVIDENCE THE CLIENT ASSERTS, NOT SOMETHING WE WITNESSED** (D111 §1
 * condition 3, the same posture as `cli_read` in D73). Whatever consumes this
 * must record it as client-asserted; nothing here establishes that the caller's
 * repository is the one the server thinks it is.
 *
 * ⚠ **NULL RATHER THAN A GUESS, AND THE REASON IS PERMANENCE.** `match_kind` is
 * in the primary key and `reject_history_mutation` raises on every UPDATE
 * including `service_role` (D105, D108), so **a wrong row can never be
 * retracted**. That makes guessing not a degraded-but-acceptable mode. Every
 * unanswerable case below therefore returns `null`, exactly like `isReachable`
 * beside it, and the caller must be able to express "no patch id" as a state
 * rather than as a value.
 *
 * MEASURED cases that return `null` — none of them is an error:
 *   - a MERGE commit — `diff-tree` emits no patch for one, and a merge has no
 *     single diff to identify;
 *   - an EMPTY commit — nothing to hash;
 *   - a sha absent from this clone, which is the ordinary SHALLOW-clone case
 *     (`isShallowClone` above exists for the same reason);
 *   - git missing, a timeout, or output that is not a hex id.
 *
 * ⚠ `--root` is deliberate: without it the INITIAL commit of a repository has
 * no patch id at all, which would silently exclude the one commit every
 * repository has.
 *
 * ⚠ `--no-ext-diff` is load-bearing, not tidiness: a developer's configured
 * external differ would otherwise rewrite the bytes being hashed, and the
 * resulting id would be stable only on that machine.
 *
 * ⚠ **NO SHELL, so no pipe.** `git patch-id` normally reads a pipe; feeding it
 * through `input` keeps the argument-array rule `gitProbe` documents above — a
 * repository path containing a space or a `;` is ordinary.
 */
export function gitPatchId(dir, ref) {
    // `GIT_NO_LAZY_FETCH=1`: a blob a partial clone does not have is an error here, never a fetch inside the user's `git commit`.
    const diff = gitProbe(dir, ["diff-tree", "-p", "--root", "--no-color", "--no-ext-diff", ref], { GIT_NO_LAZY_FETCH: "1" });
    return patchIdOfDiff(dir, diff);
}
/**
 * The `git patch-id` of the diff between two TREES-ish — `TODOS[177]`. The same plumbing, the same flags and the same hashing as
 * `gitPatchId`, so `gitRangePatchId(B, T)` and `gitPatchId(F)` are comparable byte for byte: for an inferred squash `F` the two
 * diffs are the SAME diff (`parent(F) == B`, `tree(F) == tree(T)`), which is the evidence the inferred header stores.
 *
 * ⚠ `diff-tree -p`, not porcelain `git diff` / `git show`: a developer's `diff.noprefix`, `diff.renames` or `diff.mnemonicPrefix`
 * configures the porcelain and would change the bytes being hashed on that machine only. NULL when the diff is empty (two
 * identical trees have no patch-id) or git cannot answer.
 */
export function gitRangePatchId(dir, from, to) {
    const diff = gitProbe(dir, ["diff-tree", "-p", "--no-color", "--no-ext-diff", from, to], { GIT_NO_LAZY_FETCH: "1" });
    return patchIdOfDiff(dir, diff);
}
function patchIdOfDiff(dir, diff) {
    // ⚠ An empty diff is NOT a failure — it is a merge, or an empty commit. Both
    // are "no patch id exists", which is the same answer as "we could not ask".
    if (diff === null || diff.trim() === "")
        return null;
    // ⚠ A SECOND SPAWN IN ONE FUNCTION, so it re-reads the budget rather than
    // reusing `gitProbe`'s number — the `diff-tree` above may have consumed most
    // of the window, and a stale timeout would let the pair overrun together.
    const timeout = spawnTimeoutMs(GIT_TIMEOUT_MS);
    if (timeout === null)
        return null;
    let out;
    try {
        out = execFileSync("git", ["-C", dir, "patch-id", "--stable"], {
            input: diff,
            encoding: "utf8",
            stdio: ["pipe", "pipe", "ignore"],
            timeout,
            env: gitEnv(),
        });
    }
    catch {
        return null;
    }
    // `patch-id` prints "<patch-id> <commit-ish>". Take the id and PROVE it is one
    // — anything else is a git we do not understand, and half an id is worse than
    // none. 40 hex for sha1 repositories, 64 for sha256.
    const id = out.trim().split(/\s+/)[0] ?? "";
    return /^[0-9a-f]{40}$|^[0-9a-f]{64}$/.test(id) ? id : null;
}
/** A 40-hex sha1 or 64-hex sha256 object name. Nothing else is a sha. */
const SHA = /^[0-9a-f]{40}$|^[0-9a-f]{64}$/;
/**
 * `HEAD`'s sha and branch — **the ONE new spawn `CR-170` adds to the Claude Code
 * hook path**, and it is for REF MOVES, not for commits.
 *
 * Commits are observed by `post-commit` (D154), which cannot see a `pull`, a
 * `checkout` or a `reset --hard` — those move a ref **without creating a
 * commit**, so no commit hook fires and only a direct look at `HEAD` records it.
 *
 * ⛔ **ONE SPAWN, BUT NOT COMBINED WITH `--show-toplevel`.** MEASURED
 * 2026-08-17: `git rev-parse --show-toplevel nosuchref` prints the toplevel and
 * THEN exits **128**, so `execFileSync` throws and the toplevel is lost with it —
 * and on a repository with no commits `rev-parse HEAD` is exactly that case
 * (measured: exit 128, `HEAD` on stdout, a usage line on stderr). Folding the two
 * together would make an empty repo lose its project key, which is the `C3`
 * regression. The toplevel keeps its own spawn; this is the second.
 *
 * ⛔ **THE OUTPUT IS VALIDATED, NEVER TRUSTED.** MEASURED, same day: when the rev
 * argument is itself 40 hex, `rev-parse` exits **0 and ECHOES IT BACK** as though
 * it had resolved something. Nothing distinguishes that from a real answer except
 * checking the shape — the same reason `gitPatchId` tests its own return before
 * believing it. ⚠ Marked as an inference: the echo-back is not reachable from
 * THIS caller, which passes the literal `HEAD`, so the test below is defence
 * against a future caller and against a git we do not understand, not a live path.
 */
export function headRef(dir, ceilingMs = GIT_TIMEOUT_MS) {
    const out = gitProbe(dir, ["rev-parse", "HEAD", "--abbrev-ref", "HEAD"], undefined, false, [], ceilingMs);
    if (out === null)
        return null;
    const lines = out.trim().split("\n");
    if (lines.length < 2)
        return null;
    const sha = lines[0].trim();
    if (!SHA.test(sha))
        return null;
    const ref = lines[1].trim();
    // `HEAD` is what `--abbrev-ref` prints when detached. Not a branch name.
    return { sha, branch: ref === "" || ref === "HEAD" ? null : ref };
}
/**
 * The branch `HEAD` is on, born or not, or null on a detached HEAD or a failure.
 *
 * 0.17.4 [6b] (P6 ruling, option a): `symbolic-ref` names the branch even before its first commit, where `rev-parse --abbrev-ref HEAD`
 * failed. So `report` on an unborn branch now reaches the history read and says git could not read the ref's history
 * (`REPORT.refUnreadableWhy`), instead of the false "HEAD is detached here". A detached HEAD makes `symbolic-ref -q` exit 1 with no output:
 * null, as before.
 */
export function currentBranch(dir) {
    const out = gitProbe(dir, ["symbolic-ref", "-q", "--short", "HEAD"]);
    if (out === null)
        return null;
    const ref = out.trim();
    // `HEAD` is not a branch name, and reporting "coverage on HEAD" would name nothing the reader can check, so the caller asks for `--ref`
    // instead of guessing.
    return ref === "" || ref === "HEAD" ? null : ref;
}
/**
 * `owner/repo` from a github.com remote, `host/owner/repo` from any other host,
 * or null when the URL cannot be named without guessing.
 *
 * ⚠ **RENAMED FROM `parseGitHubSlug` BY `CR-167`**, because it stopped being
 * about GitHub. A function that answers `gitlab.com/owner/repo` while calling
 * itself `parseGitHubSlug` is the kind of name the next reader trusts and should
 * not. Nothing outside this module and its test imported the old name.
 *
 * ## ⚠ SEGMENT COUNT IS THE DISCRIMINATOR, AND THE SERVER ALREADY PARSES IT
 *
 * `cr033a` §4 branches on the slash count: exactly one slash means the host is
 * IMPLIED to be github.com and segment 1 is the owner; otherwise segment 1 is
 * the host and segment 2 is the owner. This function emits into that grammar
 * rather than inventing one.
 *
 * ⛔ **github.com therefore stays UNQUALIFIED at two segments.**
 * `resolve_repository` matches the App-installation oracle on
 * `github_installation_repos.repo_full_name`, which is `owner/repo`. Qualifying
 * github.com would silently break every oracle join — the exact failure class
 * this change exists to fix, re-introduced from the other side.
 *
 * ## Null is still the safe answer, and that asymmetry is still the design
 *
 * A wrong slug is worse than no slug. `local:` is designed to be safe: it can
 * never collide with a real repository (neither a two- nor a three-segment slug
 * can contain a `:`), and `resolve_repository` resolves it ungated because a
 * local-only work tree has no external owner to check against. A
 * confidently-wrong slug, by contrast, attributes a capture to a repository the
 * user may not own. So every branch below still fails to null rather than
 * guessing, and callers turn null into `local:`.
 *
 * ⚠ **HOST-QUALIFYING DOES NOT WEAKEN THE SUFFIX-ATTACK GUARD, IT RELOCATES IT.**
 * `github.com.evil.example` no longer returns null — it returns
 * `github.com.evil.example/owner/repo`. The security property was never "returns
 * null"; it is **"is never mistaken for a github.com slug"**, and a three-segment
 * slug provably cannot collide with the two-segment github.com namespace. The
 * server agrees independently: `cr033a` §4 reads segment 1 as the HOST, so that
 * slug is scoped to a namespace claim on `github.com.evil.example`, never to
 * `owner`'s GitHub account.
 *
 * Exported for its own tests: the parsing is where the confidence lives, and it
 * is pure apart from one `ssh -G`, so it is tested directly rather than through
 * a spawned `git`.
 */
export function parseRemoteSlug(remoteUrl, onAliasFailure) {
    const raw = remoteUrl.trim();
    if (raw === "")
        return null;
    const parts = raw.includes("://") ? fromUrl(raw) : fromScpLike(raw);
    if (parts === null)
        return null;
    const segments = parts.path
        .replace(/\.git$/, "")
        .split("/")
        .filter((segment) => segment !== "");
    // EXACTLY two. A URL with more is not a remote — it is a web URL someone
    // pasted (`.../owner/repo/tree/main`), and silently taking its first two
    // segments would be exactly the confident guess this function refuses to make.
    //
    // ⚠ This bound is checked BEFORE `ssh -G` runs: a URL we are going to refuse
    // anyway must not cost a spawn on the hook's budget.
    if (segments.length !== 2)
        return null;
    const [owner, repo] = segments;
    if (!OWNER.test(owner))
        return null;
    if (!REPO.test(repo) || repo === "." || repo === "..")
        return null;
    // ⛔ Local mode doesn't start `ssh`, not even to ask what an alias stands for: a person's ssh settings can start other programs. So nobody knows whether this
    // is GitHub under another name, and the repository keeps the name it is cloned by, marked as this computer's own.
    if (startsNothingThatConnects() && parts.ssh && !GITHUB_HOSTS.has(parts.host.toLowerCase())) {
        const own = `local:${parts.host.toLowerCase()}/${owner}/${repo}`;
        return HOSTNAME.test(parts.host) && own.length <= SLUG_MAX ? own : null;
    }
    // Hostnames are case-insensitive; `GitHub.com` is the same host.
    const host = resolveSshAlias(parts, onAliasFailure).toLowerCase();
    // A host we would not hand to `ssh` is a host we will not put on the wire
    // either. Same guard, same reason: doubt resolves to `local:`.
    if (!GITHUB_HOSTS.has(host) && !HOSTNAME.test(host))
        return null;
    const slug = GITHUB_HOSTS.has(host) ? `${owner}/${repo}` : `${host}/${owner}/${repo}`;
    // ⚠ THE SERVER'S BOUND, ENFORCED WHERE THE VALUE IS BUILT. `parseIngestHeaders`
    // 400s on a slug over `REPO_SLUG_MAX`, and a 400 loses the capture outright —
    // strictly worse than `local:`, which is always 18 characters and always
    // resolves. `OWNER` and `REPO` are unbounded `+` quantifiers by design (we do
    // not hardcode any forge's limits), so nothing upstream caps this.
    //
    // ⚠ Measured, both halves, because they have different provenance: a 300-char
    // HOST is a regression this change would otherwise introduce (such a remote
    // used to return null and fall to `local:`), while a 200+200 `owner/repo` on
    // github.com already returned 401 characters on `main`. One guard closes both.
    return slug.length <= SLUG_MAX ? slug : null;
}
/**
 * `parseIngestHeaders`'s upper bound on `X-Repo-Slug`, mirrored here.
 *
 * Duplicating the server's constant is deliberate: this module cannot import it
 * across the repo boundary, and the alternative is discovering the limit as a
 * 400 in the field. The lower bound needs no check — every branch above returns
 * either `null` or a slug containing at least one non-empty segment.
 *
 * @provenance vibecommit-mcp src/conversation/ingest_session.ts — REPO_SLUG_MAX, read
 */
const SLUG_MAX = 256;
/**
 * The remote's host, after resolving an `ssh_config` alias — the half of D157
 * that fixes this project's OWN dogfooding.
 *
 * ⚠ **AN SSH ALIAS IS INVISIBLE TO EVERY OTHER READER OF THE URL.** Our own
 * clones use `git@github-vibecommit:…`, mandatory because plain `git@github.com`
 * resolves to the wrong key, so `github-vibecommit` is not a hostname at all —
 * it is a key into the user's `~/.ssh/config`. Only `ssh` can expand it, so
 * `ssh -G <host>` is consulted and its `hostname` line taken. Measured on
 * OpenSSH 10.3: `ssh -G github-vibecommit` prints `hostname github.com`.
 *
 * ⚠ **ONLY FOR SSH TRANSPORTS, WHICH IS WHAT GIT ITSELF DOES.** An `https://`
 * host is a DNS name that never passes through `ssh_config`; expanding it would
 * let an unrelated `Host` stanza silently rewrite a web remote. So the flag
 * comes from the parse — scp-like form and `ssh://` only, never `https`, `http`
 * or `git://`.
 *
 * ⚠ **AND NEVER FOR A HOST THAT IS ALREADY KNOWN-GITHUB.** Measured identity
 * (`ssh -G github.com` → `github.com`), so the spawn would buy nothing — and
 * this is the common case, which means the overwhelming majority of hooks pay
 * ZERO new process spawns for this change. Only alias and self-hosted users pay,
 * and they pay ~4ms (measured: 10 runs in 41ms, no network I/O — `-G` evaluates
 * config and does not connect or resolve DNS).
 *
 * ⚠ **EVERY FAILURE RETURNS THE HOST UNCHANGED, WHICH IS EXACTLY TODAY'S
 * BEHAVIOUR.** `ssh` absent (a minimal container), too old for `-G` (pre-6.8),
 * a `Match exec` stanza that errors, a timeout, or output with no `hostname`
 * line — all mean "we could not expand this", and an unexpanded host is the
 * status quo rather than a new failure mode. Nothing here can make a slug worse
 * than it is today; it can only fail to improve it.
 *
 * ⚠ **THE BOUND IS 2s, TIGHTER THAN THE 5s ITS NEIGHBOURS USE.** This runs on
 * the hook path, where a synchronous spawn blocks the event loop and therefore
 * defeats the watchdog outright (`TODOS[87]`), so a NEW spawn there earns a
 * tighter bound than the git probes that predate the concern. 2s is ~500x the
 * measured cost; the only way to approach it is a user's own `Match exec`.
 */
function resolveSshAlias(parts, onFailure) {
    const { host, ssh } = parts;
    if (!ssh)
        return host;
    if (GITHUB_HOSTS.has(host.toLowerCase()))
        return host;
    // ⛔ Never hand `ssh` an option-shaped string — see `HOSTNAME`.
    if (!HOSTNAME.test(host))
        return host;
    // ⚠ THE FIFTH CONSUMER OF THE HOOK'S SPAWN BUDGET (`CR-167` added it after
    // `TODOS[87]` was written). Its 2s ceiling was already tighter than the git
    // probes' 5s precisely because it runs on the hook path — but a ceiling is not
    // a bound, so it now derives from the same shared window as the rest.
    const timeout = spawnTimeoutMs(SSH_TIMEOUT_MS);
    // Budget spent: the host is returned UNEXPANDED, which is the same answer as
    // ssh being absent — a slug that is merely unqualified, never a wrong one.
    if (timeout === null) {
        onFailure?.();
        return host;
    }
    let out;
    try {
        // `--` is the second guard: even if `HOSTNAME` were widened one day, ssh
        // stops reading flags here. Verified on OpenSSH 10.3 — with `--`, an
        // option-shaped host is rejected as a hostname rather than parsed as a flag.
        out = execFileSync("ssh", ["-G", "--", host], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
            timeout,
        });
    }
    catch {
        onFailure?.();
        return host;
    }
    for (const line of out.split("\n")) {
        // ⚠ `hostname`, NOT `host`. `ssh -G` prints BOTH, and `host` echoes the
        // ALIAS we asked about — taking it would make this function a no-op that
        // looks like it works. Anchored and tokenised so `hostname` cannot match
        // the `host` line's prefix.
        const found = /^hostname[ \t]+(\S+)[ \t]*$/.exec(line);
        // Re-check the ANSWER, not just the question: `ssh_config` is user-supplied
        // and its `HostName` can be anything, including a `%h` token that did not
        // expand.
        if (found !== null) {
            if (HOSTNAME.test(found[1]))
                return found[1];
            onFailure?.();
            return host;
        }
    }
    onFailure?.();
    return host;
}
/**
 * `https://`, `ssh://`, `git://` — anything with a scheme.
 *
 * `ssh` marks the ones git routes through `ssh_config`, and it is TRUE only for
 * `ssh:`. `git:` is the git daemon protocol and `https:`/`http:` are web
 * transports; none of them consults an ssh alias, so neither do we.
 */
function fromUrl(raw) {
    let url;
    try {
        url = new URL(raw);
    }
    catch {
        return null;
    }
    // `git+ssh://` and friends parse, but a scheme we have not reasoned about is
    // a doubt, and doubt resolves to `local:`.
    if (!["https:", "http:", "ssh:", "git:"].includes(url.protocol))
        return null;
    // `url.hostname` drops any userinfo and port for us, which is what makes
    // `ssh://git@ssh.github.com:443/owner/repo.git` resolve correctly.
    return { host: url.hostname, path: url.pathname, ssh: url.protocol === "ssh:" };
}
/**
 * The scp-like form git accepts: `[user@]host:path`, e.g.
 * `git@github.com:owner/repo.git`.
 *
 * Not a URL, so `new URL` cannot read it — and misreading it as one is a real
 * hazard rather than a hypothetical: `new URL("git@github.com:owner/repo")`
 * succeeds with protocol `git@github.com:`, which would sail past a naive
 * scheme check.
 *
 * ⚠ **ALWAYS `ssh: true`** — this form is ssh-only in git, and it is the form
 * every aliased remote takes, so it is the whole reason `resolveSshAlias`
 * exists. `git@github-vibecommit:Vibe-Commit/vibecommit-capture.git` reaches
 * here with host `github-vibecommit`, which is not a hostname at all.
 */
function fromScpLike(raw) {
    const match = /^(?:[^@/]+@)?([^@/:]+):(.+)$/.exec(raw);
    if (match === null)
        return null;
    const [, host, path] = match;
    return { host, path, ssh: true };
}
/**
 * The local-only identity: `local:` plus 12 hex of the toplevel's SHA-256.
 *
 * Shape and prefix are both fixed by the server (D58 §ER25) — `resolve_repository`
 * branches on `v_slug not like 'local:%'` to skip the ownership oracle, because
 * a work tree with no remote has no external owner and gating it would gate a
 * developer against themselves. The prefix is emitted lowercase because this
 * module constructs it: the server's own canonicalisation would also lowercase
 * it, but relying on that for a literal we control would be relying on someone
 * else's normalisation to make our own output correct.
 *
 * A digest rather than the path itself: the path is 1..256-bounded only by luck,
 * it can exceed the server's `REPO_SLUG_MAX`, and it would put an absolute
 * filesystem path — usernames included — into a server-side row and its
 * `display_name`.
 */
function localSlug(toplevel) {
    return `local:${createHash("sha256").update(toplevel).digest("hex").slice(0, 12)}`;
}
/** How much of `logs/HEAD` is read to find its first line. A reflog line is a couple of hundred bytes; this is far more. */
const REFLOG_FIRST_LINE_MAX = 64 * 1024;
/**
 * The oldest HEAD reflog entry's time, in unix seconds.
 *
 * ## ⛔ It reads ONE LINE, because listing the reflog is a cliff
 *
 * The first version listed the whole reflog (`reflog show --format=%gd`) and took the last line. That is about 18 bytes an
 * entry, and past Node's 1 MiB default buffer (roughly 58,000 entries, a heavily rebased clone) the call threw and `gitProbe`
 * answered `null`, which reads as "no reflog": a false line, and an upload withheld for it. Raising the buffer only moves
 * the cliff. `logs/HEAD` is append-only, oldest entry first, so the oldest entry is its FIRST line, and reading the first
 * line costs the same on any reflog.
 *
 *   - **The path** comes from `git rev-parse --git-path logs/HEAD`, which is right for a linked worktree (HEAD's reflog is
 *     per worktree) — still ONE spawn, as the listing was.
 *   - **The line** is `<old> <new> <name> <email> <seconds> <tz>\t<message>`; the time is the `<seconds> <tz>` field before
 *     the tab. `HEAD@{<seconds>}`, which the listing printed, is the same number.
 *   - **A missing file** is not the same as a missing reflog: a reftable repository keeps its reflog elsewhere and has no
 *     `logs/HEAD`. Then git is asked in a bounded way (`oldestReflogViaGit`) before the answer is `null`.
 *   - **An empty file** (an expired reflog) is `null`. So is a repo with no commits yet, or git failing — each means the
 *     path-reuse test cannot be made.
 */
export function firstReflogSeconds(top, probe = gitProbe) {
    const where = probe(top, ["rev-parse", "--git-path", "logs/HEAD"]);
    if (where === null || where.trim() === "")
        return null;
    const file = resolve(top, where.trim());
    let fd;
    try {
        fd = openSync(file, "r");
    }
    catch (error) {
        // Only a file that is not there falls back; a file that is there and cannot be read is a failure to know.
        return error.code === "ENOENT" ? oldestReflogViaGit(top, probe) : null;
    }
    try {
        const block = Buffer.alloc(REFLOG_FIRST_LINE_MAX);
        const read = readSync(fd, block, 0, block.length, 0);
        const text = block.subarray(0, read).toString("utf8");
        const end = text.indexOf("\n");
        const line = end >= 0 ? text.slice(0, end) : text;
        if (line === "")
            return null;
        // C67: the zone is a fixed-length tail; the digits before it are walked back by hand (an unanchored `(\d+) [+-]\d{4}$` is quadratic on a long digit run).
        const head = line.split("\t")[0];
        const zone = / [+-]\d{4}$/.exec(head);
        if (zone === null)
            return null;
        let from = zone.index;
        while (from > 0 && head[from - 1] >= "0" && head[from - 1] <= "9")
            from -= 1;
        return from === zone.index ? null : Number(head.slice(from, zone.index));
    }
    catch {
        return null;
    }
    finally {
        closeSync(fd);
    }
}
/**
 * The oldest reflog entry by asking git, without listing the reflog: count the entries, then print only the last one
 * (`--skip=<n-1> -n 1`). For a repository whose reflog is not a `logs/HEAD` file (reftable). Two spawns and bounded output.
 */
export function oldestReflogViaGit(top, probe = gitProbe) {
    const counted = probe(top, ["rev-list", "-g", "--count", "HEAD"]);
    if (counted === null)
        return null;
    const entries = Number(counted.trim());
    if (!Number.isInteger(entries) || entries < 1)
        return null;
    const out = probe(top, ["reflog", "show", "--date=unix", "--format=%gd", `--skip=${entries - 1}`, "-n", "1", "HEAD"]);
    if (out === null)
        return null;
    const match = /^HEAD@\{(\d+)\}$/.exec(out.trim());
    return match === null ? null : Number(match[1]);
}
//# sourceMappingURL=git.js.map