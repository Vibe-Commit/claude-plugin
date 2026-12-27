/**
 * WHAT GIT KNOWS ABOUT COMMITS, for the local package, which starts no program: their parents, times and changes, where the reflog says they came from, and
 * for a commit made on GitHub the one work on this computer that it is a copy of.
 *
 * ⛔ THE RULE FOR A COMMIT MADE ON GITHUB: the CHANGE must be the same, to the last space, measured from where the branch left. The same files afterwards are not
 * enough, because a revert has those too. Copies of one work count once (an amend, a rebase and a cherry-pick keep the time it was written), and so does a
 * commit with nothing added on top. Two works that fit give no link: a wrong link is worse than none.
 *
 * Only git is asked, and in local mode it fetches nothing. A question git doesn't answer is a commit with less known about it, never an error.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { gitEnv } from "./git_env.js";
import { modeAt } from "./mode.js";
import { ingestUrl } from "./post.js";
import { repoKeyDigest, stateDir } from "./paths.js";
const SHA = /^[0-9a-f]{40}$/;
const TIMEOUT_MS = 30_000;
/** A change larger than this is not compared. */
const MAX_DIFF = 16 * 1024 * 1024;
/** How long before the merge its work may have been committed. */
const WINDOW_S = 90 * 86_400;
/** GitHub's clock and this one may differ. */
const CLOCKS_DIFFER_S = 120;
const CANDIDATES = 40;
/** A squash of more commits than this stays unanswered: a list without its beginning would look whole. */
const MAX_SOURCES = 5_000;
function git(dir, args, input) {
    const ran = spawnSync("git", ["-C", dir, ...args], { env: gitEnv(), timeout: TIMEOUT_MS, maxBuffer: MAX_DIFF, stdio: ["pipe", "pipe", "ignore"], ...(input === undefined ? {} : { input }) });
    return ran.status === 0 && ran.error === undefined ? ran.stdout : null;
}
const lines = (out) => (out?.toString("utf8") ?? "").split("\n").filter((line) => line !== "");
/**
 * The change between two commits as one ID, or null: no change, too large, or git can't say. A binary file's part is its new content, which `patch-id` leaves out:
 * with it alone two different images would look the same.
 */
function changeId(dir, from, to) {
    const diff = git(dir, ["diff-tree", "-p", "--full-index", "--no-color", "--no-ext-diff", "--no-textconv", from, to]);
    if (diff === null || diff.length === 0)
        return null;
    const id = git(dir, ["patch-id", "--verbatim"], diff)?.toString("utf8").split(/\s/)[0] ?? "";
    const binary = [...diff.toString("latin1").matchAll(/^index [0-9a-f]{40}\.\.([0-9a-f]{40}).*\nBinary files (.*) differ$/gm)].map((match) => `${match[1]} ${match[2]}`);
    if (binary.length === 0)
        return SHA.test(id) ? id : null;
    return createHash("sha1").update([id, ...binary.sort()].join("\n")).digest("hex");
}
/** `git patch-id` of one commit on its own. Null for a merge and for a commit with no parent. */
const ownChange = (dir, { sha, parents }) => (parents.length === 1 ? changeId(dir, parents[0], sha) : null);
const FORMAT = "--format=%H%x00%P%x00%T%x00%ct%x00%at%x00%cn%x00%ce";
function parsed(out) {
    return lines(out).flatMap((line) => {
        const [sha = "", parents = "", tree = "", committed = "", written = "", name = "", email = ""] = line.split("\0");
        if (!SHA.test(sha) || !SHA.test(tree))
            return [];
        return [{ sha, parents: parents.split(" ").filter((one) => SHA.test(one)), tree, committed_s: Number(committed), written_s: Number(written), on_github: name === "GitHub" && email === "noreply@github.com" }];
    });
}
function kindOf(message) {
    if (/^commit \(amend\)/.test(message))
        return "amend";
    if (/^(commit \(merge\)|merge )/.test(message))
        return "merge";
    if (/^(commit \(cherry-pick\)|cherry-pick)/.test(message))
        return "cherry-pick";
    if (/^(rebase|pull\b.*\((pick|reword|edit|squash|fixup|finish|continue)\))/.test(message))
        return "rebase";
    if (/^(revert|commit \(revert\))/.test(message))
        return "revert";
    return /^commit( \(initial\))?:/.test(message) ? "commit" : "other";
}
function filesUnder(folder) {
    try {
        return readdirSync(folder, { withFileTypes: true, recursive: true }).flatMap((entry) => (entry.isFile() ? [join(entry.parentPath, entry.name)] : []));
    }
    catch {
        return [];
    }
}
/** Every move the reflogs of this repository hold, of all its work trees. Read from their files, so a work tree that is gone from disk still counts. Null: it keeps none. */
export function readMoves(commonDir) {
    const trees = join(commonDir, "worktrees");
    let folders = [];
    try {
        folders = readdirSync(trees);
    }
    catch {
        // no other work trees
    }
    const files = [join(commonDir, "logs", "HEAD"), ...filesUnder(join(commonDir, "logs", "refs", "heads")), ...folders.map((name) => join(trees, name, "logs", "HEAD"))];
    const moves = new Map();
    let any = false;
    for (const file of files) {
        let text;
        try {
            text = readFileSync(file, "utf8");
        }
        catch {
            continue;
        }
        for (const line of text.split("\n")) {
            const match = /^[0-9a-f]{40} ([0-9a-f]{40}) .*> (\d+) [+-]\d{4}\t(.*)$/.exec(line);
            if (match === null)
                continue;
            any = true;
            const move = { sha: match[1], at_s: Number(match[2]), kind: kindOf(match[3]) };
            moves.set(`${move.sha} ${move.at_s} ${move.kind}`, move);
        }
    }
    return any ? [...moves.values()] : null;
}
/** The commits this computer has that a merge on GitHub could be a copy of. Listed once for all of them. */
function localWork(dir, merges) {
    if (merges.length === 0)
        return [];
    const since = Math.min(...merges.map(({ committed_s }) => committed_s)) - WINDOW_S;
    // The files come after each commit's line, and none for a merge. A line of ours starts with a byte that no path has.
    const out = git(dir, ["-c", "core.quotePath=true", "log", "--all", "--reflog", "--name-only", "--no-renames", `--since=@${since}`, `--format=%x01${FORMAT.slice("--format=".length)}`]);
    return (out?.toString("utf8") ?? "").split("\x01").flatMap((part) => {
        const [head = "", ...files] = part.split("\n");
        return parsed(Buffer.from(head)).flatMap((one) => (one.on_github ? [] : [{ ...one, files: files.filter((file) => file !== "") }]));
    });
}
const filesBetween = (dir, from, to) => lines(git(dir, ["-c", "core.quotePath=true", "diff-tree", "-r", "--name-only", "--no-renames", from, to])).join("\n");
const isAncestor = (dir, one, other) => git(dir, ["merge-base", "--is-ancestor", one, other]) !== null;
function sameChangeAs(dir, merge, work) {
    const parent = merge.parents[0];
    if (merge.parents.length !== 1 || parent === undefined)
        return null;
    const want = changeId(dir, parent, merge.sha);
    const files = filesBetween(dir, parent, merge.sha);
    if (want === null || files === "")
        return null;
    const [file] = files.split("\n");
    const early = work.filter(({ committed_s }) => committed_s <= merge.committed_s + CLOCKS_DIFFER_S && committed_s >= merge.committed_s - WINDOW_S);
    const known = new Map(early.map((one) => [one.sha, one]));
    const touching = early.filter((one) => one.files.includes(file)).sort((a, b) => b.committed_s - a.committed_s);
    // The same files afterwards is only where to look first; also the one way to find a branch whose last commit merged main.
    const candidates = [...new Set([...early.filter(({ tree }) => tree === merge.tree).map(({ sha }) => sha), ...touching.map(({ sha }) => sha).slice(0, CANDIDATES)])];
    const found = [];
    for (const sha of candidates) {
        const tip = known.get(sha);
        const base = git(dir, ["merge-base", parent, sha])?.toString("utf8").trim() ?? "";
        if (!SHA.test(base) || base === sha)
            continue;
        // The names of the files are cheap to compare, and tell most apart.
        const whole = filesBetween(dir, base, sha) === files && changeId(dir, base, sha) === want;
        if (!whole && (tip.files.join("\n") !== files || ownChange(dir, tip) !== want))
            continue;
        const branch = whole ? lines(git(dir, ["rev-list", "--reverse", "--topo-order", `--max-count=${MAX_SOURCES + 1}`, `${base}..${sha}`])) : [sha];
        if (branch.length > MAX_SOURCES)
            return null;
        if (branch.at(-1) === sha)
            found.push({ tip, sources: branch, how: whole ? "squash" : "rebase" });
    }
    // One work each: its copies were written at the same second, and what only adds nothing to it lies on top of it.
    const works = [];
    for (const one of found.sort((a, b) => b.tip.committed_s - a.tip.committed_s || Number(b.how === "squash") - Number(a.how === "squash"))) {
        if (!works.some(({ tip }) => tip.written_s === one.tip.written_s || isAncestor(dir, one.tip.sha, tip.sha) || isAncestor(dir, tip.sha, one.tip.sha)))
            works.push(one);
    }
    return works.length === 1 ? { sha: merge.sha, sources: works[0].sources, how: works[0].how } : null;
}
/** Everything about these commits. `fits`: the ones an old session's output names, whose change is needed whatever they are. The sources of a match come with it.
 * `mergesAtMost`: finding what a merge is a copy of takes a second, so the ones past this many, in the order given, are left out for the next time. */
export function repositoryFacts(commonDir, shas, fits = new Set(), mergesAtMost = Infinity) {
    const about = (list) => (list.length === 0 ? [] : parsed(git(commonDir, ["log", "--no-walk=unsorted", "--stdin", FORMAT], `${list.join("\n")}\n`)));
    // `git log` stops at the first name it doesn't know.
    const here = new Set(lines(git(commonDir, ["cat-file", "--batch-check=%(objectname) %(objecttype)"], `${shas.join("\n")}\n`)).flatMap((line) => (line.endsWith(" commit") ? [line.split(" ")[0]] : [])));
    const found = about([...here]);
    const merges = found.filter(({ on_github, parents }) => on_github && parents.length === 1).slice(0, mergesAtMost);
    const left = new Set(merges.map(({ sha }) => sha));
    const looked = found.filter(({ sha, on_github, parents }) => !on_github || parents.length !== 1 || left.has(sha));
    const work = localWork(commonDir, merges);
    const same = merges.flatMap((merge) => sameChangeAs(commonDir, merge, work) ?? []);
    const has = new Set(looked.map(({ sha }) => sha));
    const commits = [...looked, ...about([...new Set(same.flatMap(({ sources }) => sources))].filter((sha) => !has.has(sha)))];
    const all = readMoves(commonDir);
    const wanted = new Set(commits.map(({ sha }) => sha));
    const moves = (all ?? []).filter(({ sha }) => wanted.has(sha));
    const copied = new Set(moves.filter(({ kind }) => kind === "rebase" || kind === "cherry-pick").map(({ sha }) => sha));
    return {
        facts: {
            has_reflog: all !== null,
            commits: commits.map(({ written_s: _written, ...one }) => ({ ...one, patch_id: copied.has(one.sha) || fits.has(one.sha) ? ownChange(commonDir, one) : null })),
            moves,
            same_change: same,
        },
        later: found.flatMap(({ sha }) => (looked.some((one) => one.sha === sha) ? [] : [sha])),
    };
}
/** What commit each of these short IDs is, in this repository. `ambiguous`: more than one, so nobody can say. The rest are no commit here. */
export function findCommits(commonDir, ids) {
    if (ids.length === 0)
        return { fits: new Set(), ambiguous: [] };
    // Told to, git takes the commit where a file has the same first letters.
    const out = lines(git(commonDir, ["-c", "core.disambiguate=commit", "cat-file", "--batch-check=%(objectname) %(objecttype)"], `${ids.join("\n")}\n`));
    return {
        fits: new Set(out.flatMap((line) => (line.endsWith(" commit") ? [line.split(" ")[0]] : []))),
        ambiguous: out.flatMap((line) => (line.endsWith(" ambiguous") ? [line.split(" ")[0]] : [])),
    };
}
const FACTS_PATH = "/local/v1/repository-facts";
const MOST_COMMITS = 1_000;
const REQUEST_MS = 60_000;
/** A commit made on GitHub that nothing fits is looked at again after this: its branch may come later. */
const LOOK_AGAIN_MS = 86_400_000;
const toldPath = (home, commonDir) => join(stateDir(home), "facts-told", `${repoKeyDigest(commonDir)}.txt`);
/** The commits the package has been told about. */
function told(home, commonDir, nowMs) {
    try {
        return new Set(readFileSync(toldPath(home, commonDir), "utf8").split("\n").flatMap((line) => {
            const [sha = "", until] = line.split(" ");
            return SHA.test(sha) && (until === undefined || Number(until) > nowMs) ? [sha] : [];
        }));
    }
    catch {
        return new Set();
    }
}
/** Tell the package what git knows about these commits, without the ones it was told about. Null: it gave no answer, and nothing is remembered. */
export async function tellFacts(request) {
    const { home, env, repo, commonDir, nowMs } = request;
    const url = ingestUrl(env);
    if (url === null || modeAt(home) !== "local")
        return null;
    const known = told(home, commonDir, nowMs);
    const shas = [...new Set(request.shas)].filter((sha) => SHA.test(sha) && (request.fits?.has(sha) === true || !known.has(sha)));
    const ambiguous = request.ambiguous ?? [];
    const links = [];
    const later = [];
    for (let i = 0; i === 0 ? shas.length + ambiguous.length > 0 : i < shas.length; i += MOST_COMMITS) {
        const { facts, later: left } = repositoryFacts(commonDir, shas.slice(i, i + MOST_COMMITS), request.fits, request.mergesAtMost);
        later.push(...left);
        try {
            const response = await fetch(new URL(FACTS_PATH, url), {
                method: "POST",
                headers: { "content-type": "application/json", accept: "application/json" },
                body: JSON.stringify({ schema: 1, repo, ...facts, ambiguous: i === 0 ? ambiguous : [] }),
                signal: AbortSignal.timeout(REQUEST_MS),
            });
            if (response.status !== 200)
                return null;
            const said = (await response.json());
            if (Array.isArray(said.links))
                links.push(...said.links);
        }
        catch {
            return null;
        }
        const matched = new Set(facts.same_change.map(({ sha }) => sha));
        remember(home, commonDir, facts.commits.map(({ sha, on_github, parents }) => (on_github && parents.length === 1 && !matched.has(sha) ? `${sha} ${nowMs + LOOK_AGAIN_MS}` : sha)));
    }
    return { links, later };
}
function remember(home, commonDir, entries) {
    try {
        mkdirSync(dirname(toldPath(home, commonDir)), { recursive: true, mode: 0o700 });
        appendFileSync(toldPath(home, commonDir), entries.map((entry) => `${entry}\n`).join(""), { mode: 0o600 });
    }
    catch {
        // It is told again, which changes nothing.
    }
}
//# sourceMappingURL=repository_facts.js.map