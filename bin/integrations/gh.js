/**
 * The GitHub half of `vibecommit integrations`, done through the person's own `gh`: the Agents secret, the Copilot configuration read, and the
 * pull request that adds or removes the review skill.
 *
 * ⛔ The VibeCommit token is handed to `gh` on STANDARD INPUT and nowhere else: never an argument, never the environment, never printed. A GitHub
 *   token (`GH_TOKEN`) is in the environment of one `gh` run, so a second signed-in account is used for one command and the active account is
 *   never switched (`gh auth switch` is never run).
 * ⛔ `gh` is given a session of its own with no terminal, so it can't prompt in an agent's window, and `GH_PROMPT_DISABLED` is set.
 * ⛔ Every answer is a value. A missing or failing `gh` is `null` or a named kind, never an exception, and never a reason to hang.
 */
import { runProgram } from "../run_program.js";
import { terminalSafe } from "../printable.js";
const GH_TIMEOUT_MS = 30_000;
export function ghRunner(env) {
    return (args, options = {}) => runProgram("gh", args, {
        // GH_HOST: the token and the secret go to github.com and nowhere else, whatever host the person's own `gh` is set to use.
        env: { ...env, GH_PROMPT_DISABLED: "1", NO_COLOR: "1", GH_HOST: "github.com", ...(options.auth === undefined ? {} : { GH_TOKEN: options.auth.token }) },
        timeoutMs: GH_TIMEOUT_MS,
        noTerminal: true,
        ...(options.input === undefined ? {} : { input: options.input }),
    });
}
/** Can this `gh` write an Agents secret? It is asked, not assumed from a version number: the help names `agents` for `--app`. */
export async function ghSupport(gh) {
    const version = await gh(["--version"]);
    if (version === null || version.code !== 0)
        return { kind: "missing" };
    const shown = /gh version (\d+\.\d+\.\d+)/.exec(version.stdout)?.[1] ?? null;
    const help = await gh(["secret", "set", "--help"]);
    return help !== null && help.code === 0 && /\bagents\b/.test(help.stdout) ? { kind: "ok" } : { kind: "old", version: shown };
}
/** The GitHub accounts `gh` is signed in to on github.com, in the order it lists them, and which one is the active account. */
export async function ghAccounts(gh) {
    const run = await gh(["auth", "status"]);
    if (run === null)
        return [];
    const found = [];
    // The account the last `Logged in to <host> account <login>` line named, when that host is github.com: an `Active account: true` line belongs to it,
    // and one under an account of another host (GitHub Enterprise) belongs to nobody here.
    let current = null;
    for (const row of `${run.stdout}\n${run.stderr}`.split("\n")) {
        const logged = /Logged in to (\S+) account (\S+)/.exec(row);
        if (logged !== null) {
            if (logged[1] !== "github.com") {
                current = null;
                continue;
            }
            current = found.find((f) => f.login === logged[2]) ?? null;
            if (current === null) {
                current = { login: logged[2], active: false };
                found.push(current);
            }
            continue;
        }
        if (current !== null && /Active account:\s*true/.test(row))
            current.active = true;
    }
    return found;
}
async function api(gh, auth, method, path, body) {
    const run = await gh(["api", "-X", method, path, ...(body === undefined ? [] : ["--input", "-"])], { auth, ...(body === undefined ? {} : { input: JSON.stringify(body) }) });
    if (run === null)
        return { kind: "failed" };
    if (run.code !== 0)
        return /HTTP 404/.test(run.stderr) ? { kind: "not-found" } : { kind: "failed" };
    if (run.stdout.trim() === "")
        return { kind: "ok", value: null };
    try {
        return { kind: "ok", value: JSON.parse(run.stdout) };
    }
    catch {
        return { kind: "failed" };
    }
}
const obj = (v) => (v !== null && typeof v === "object" && !Array.isArray(v) ? v : {});
/** The first signed-in account that is an admin of the repository, or null. ⛔ Never switches the active account. */
export async function adminAccount(gh, repo) {
    for (const { login: account, active } of await ghAccounts(gh)) {
        const t = await gh(["auth", "token", "--hostname", "github.com", "--user", account]);
        let token = t !== null && t.code === 0 ? t.stdout.trim() : "";
        if (token === "" && active) {
            // The active account's token comes from the environment (`GH_TOKEN`, `GITHUB_TOKEN`), which `--user` doesn't see: `gh auth status` lists the
            // login, and `gh auth token --user <login>` says "no oauth token found". Plain `gh auth token` answers for the active account, which is that one.
            const plain = await gh(["auth", "token", "--hostname", "github.com"]);
            token = plain !== null && plain.code === 0 ? plain.stdout.trim() : "";
        }
        if (token === "")
            continue;
        const auth = { account, token };
        const answer = await api(gh, auth, "GET", `repos/${repo}`);
        if (answer.kind === "ok" && obj(obj(answer.value).permissions).admin === true)
            return auth;
    }
    return null;
}
// ---------------------------------------------------------------------------------------------------------------------------------------------
// The Agents secret
// ---------------------------------------------------------------------------------------------------------------------------------------------
/** The value is the whole header (`Bearer <token>`), on standard input. */
export async function setSecret(gh, auth, repo, name, value) {
    const run = await gh(["secret", "set", name, "--app", "agents", "-R", repo], { auth, input: value });
    return run !== null && run.code === 0;
}
export async function deleteSecret(gh, auth, repo, name) {
    const run = await gh(["secret", "delete", name, "--app", "agents", "-R", repo], { auth });
    return run !== null && run.code === 0;
}
/** True or false, or null when `gh` couldn't say. */
export async function secretPresent(gh, auth, repo, name) {
    const run = await gh(["secret", "list", "--app", "agents", "-R", repo], { auth });
    if (run === null || run.code !== 0)
        return null;
    return run.stdout.split("\n").some((line) => line.split(/\s+/)[0] === name);
}
/** GitHub's Copilot configuration for the repository: its MCP configuration object, null for none, or "unknown". */
export async function copilotMcpConfiguration(gh, auth, repo) {
    const answer = await api(gh, auth, "GET", `repos/${repo}/copilot/cloud-agent/configuration`);
    if (answer.kind !== "ok")
        return "unknown";
    const mcp = obj(answer.value).mcp_configuration;
    return mcp === null || mcp === undefined ? null : typeof mcp === "object" ? mcp : "unknown";
}
const BRANCH = "vibecommit/review-skill";
const sectionOf = (skill) => `${skill.sectionBegin}\n${skill.body}\n${skill.sectionEnd}\n`;
const wholeFile = (skill) => `---\nname: ${skill.name}\ndescription: ${skill.description}\n---\n${sectionOf(skill)}`;
const countOf = (text, needle) => (needle === "" ? 0 : text.split(needle).length - 1);
/** Where each marker is, counting only a marker that is a WHOLE LINE (spaces at either end allowed). */
function markerLines(text, skill) {
    const begins = [];
    const ends = [];
    let offset = 0;
    for (const line of text.split("\n")) {
        const t = line.trim();
        if (t === skill.sectionBegin)
            begins.push({ start: offset, end: offset + line.length });
        if (t === skill.sectionEnd)
            ends.push({ start: offset, end: offset + line.length });
        offset += line.length + 1;
    }
    return { begins, ends };
}
/**
 * The markers in a file: none, exactly one begin line followed by one end line, or anything else (`odd`: nothing is changed in such a file). A marker
 * that sits inside other text (an example in a sentence) is not a section's edge, and a file holding one is `odd`, so what is around it is never taken.
 */
export function markersIn(text, skill) {
    const { begins, ends } = markerLines(text, skill);
    if (countOf(text, skill.sectionBegin) !== begins.length || countOf(text, skill.sectionEnd) !== ends.length)
        return "odd";
    if (begins.length === 0 && ends.length === 0)
        return "none";
    return begins.length === 1 && ends.length === 1 && begins[0].start < ends[0].start ? "one" : "odd";
}
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
/**
 * The text of a file from GitHub's contents API, or null when it can't be read EXACTLY: not base64 (GitHub sends `encoding: "none"` for a large file),
 * or bytes that aren't UTF-8 (a replacement character would be written back over the person's file). One decoder, for reading and for writing.
 */
export function decodeFile(doc) {
    if (typeof doc.content !== "string" || (doc.encoding !== undefined && doc.encoding !== "base64"))
        return null;
    const compact = doc.content.replace(/\s+/g, "");
    if (compact.length % 4 !== 0 || !BASE64.test(compact))
        return null;
    const bytes = Buffer.from(compact, "base64");
    try {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        return Buffer.from(text, "utf8").equals(bytes) ? text : null;
    }
    catch {
        return null;
    }
}
export const encodeFile = (text) => Buffer.from(text, "utf8").toString("base64");
/** The file after adding the marked section: a new file, a new section at the end, or the section replaced. Anything else in it is left alone. Only for a file whose markers are `none` or `one`. */
export function withSection(existing, skill) {
    if (existing === null)
        return wholeFile(skill);
    if (markersIn(existing, skill) === "one") {
        const { begins, ends } = markerLines(existing, skill);
        return existing.slice(0, begins[0].start) + sectionOf(skill) + existing.slice(ends[0].end).replace(/^\r?\n/, "");
    }
    return `${existing}${existing.endsWith("\n") ? "" : "\n"}\n${sectionOf(skill)}`;
}
/** The file after taking the section out: `null` to delete a file that was only ours, the same text when there was no section. */
export function withoutSection(existing, skill) {
    if (existing === wholeFile(skill))
        return null;
    if (markersIn(existing, skill) !== "one")
        return existing;
    const { begins, ends } = markerLines(existing, skill);
    const before = existing.slice(0, begins[0].start).replace(/(\r?\n)+$/, "");
    const after = existing.slice(ends[0].end).replace(/^(\r?\n)+/, "");
    const eol = existing.includes("\r\n") ? "\r\n" : "\n";
    // Text on both sides keeps one blank line between it, so the team's paragraphs aren't joined; text on one side ends the file with one line break.
    if (before === "")
        return after;
    return after === "" ? `${before}${eol}` : `${before}${eol}${eol}${after}`;
}
/** True when the review skill on the default branch holds our marked section; null when `gh` couldn't say. */
export async function skillInstalled(gh, auth, repo, skill) {
    const meta = await api(gh, auth, "GET", `repos/${repo}`);
    const base = meta.kind === "ok" ? obj(meta.value).default_branch : null;
    if (typeof base !== "string" || base === "")
        return null;
    const file = await api(gh, auth, "GET", `repos/${repo}/contents/${skill.path}?ref=${encodeURIComponent(base)}`);
    if (file.kind === "not-found")
        return false;
    // A file that can't be read exactly is unknown, never "missing". It counts only as a complete section: one begin line followed by one end line.
    const text = file.kind === "ok" ? decodeFile(obj(file.value)) : null;
    return text === null ? null : markersIn(text, skill) === "one";
}
/** The branch the skill's pull requests come from. */
export const SKILL_BRANCH = BRANCH;
const TITLES = { add: "Add the VibeCommit review skill", remove: "Remove the VibeCommit review skill section" };
const httpUrl = (v) => (typeof v === "string" && /^https:\/\/github\.com\/[^\s]+$/.test(v) ? terminalSafe(v) : null);
/**
 * The open pull request from our branch, null when there is none, "unknown" when GitHub couldn't say. One into a branch other than the default is
 * reported first, with `sameBase: false`.
 */
export async function openSkillPullRequest(gh, auth, repo, defaultBranch) {
    let base = defaultBranch;
    if (base === undefined) {
        const meta = await api(gh, auth, "GET", `repos/${repo}`);
        const name = meta.kind === "ok" ? obj(meta.value).default_branch : null;
        if (typeof name !== "string" || name === "")
            return "unknown";
        base = name;
    }
    const owner = repo.split("/")[0];
    const open = await api(gh, auth, "GET", `repos/${repo}/pulls?state=open&head=${encodeURIComponent(`${owner}:${BRANCH}`)}`);
    if (open.kind !== "ok" || !Array.isArray(open.value))
        return open.kind === "not-found" ? null : "unknown";
    let found = null;
    for (const one of open.value) {
        const pull = obj(one);
        const url = httpUrl(pull.html_url);
        if (url === null)
            continue;
        // An open pull request from our branch into any other branch makes the branch occupied: it is reported first and nothing may be written to it.
        if (obj(pull.base).ref !== base)
            return { url, way: "other", sameBase: false };
        const title = typeof pull.title === "string" ? pull.title : "";
        found ??= { url, way: title === TITLES.add ? "add" : title === TITLES.remove ? "remove" : "other", sameBase: true };
    }
    return found;
}
/**
 * Open a pull request that adds (`add`) or removes (`remove`) the review skill's marked section, through the API: no checkout is needed.
 * ⛔ A file that already exists keeps everything outside the marked section. A file whose markers are odd, or that can't be read, is not touched.
 * ⛔ Our branch is put back on the base only when everything it changes against the base is the skill file.
 */
export async function changeSkill(gh, auth, repo, skill, mode) {
    const meta = await api(gh, auth, "GET", `repos/${repo}`);
    const base = meta.kind === "ok" ? obj(meta.value).default_branch : null;
    if (typeof base !== "string" || base === "")
        return { kind: "failed" };
    // Our branch can't be the default branch: every write below would go straight to it.
    if (base === BRANCH)
        return { kind: "branch-busy" };
    const file = await api(gh, auth, "GET", `repos/${repo}/contents/${skill.path}?ref=${encodeURIComponent(base)}`);
    if (file.kind === "failed")
        return { kind: "failed" };
    const fileDoc = file.kind === "ok" ? obj(file.value) : null;
    // A file that is there but can't be read exactly (too large, not base64, not UTF-8) can't be told from a missing one, and is never written over.
    const existing = fileDoc === null ? null : decodeFile(fileDoc);
    if (fileDoc !== null && existing === null)
        return { kind: "markers" };
    const blob = fileDoc !== null && typeof fileDoc.sha === "string" ? fileDoc.sha : null;
    if (existing !== null && markersIn(existing, skill) === "odd")
        return { kind: "markers" };
    let next;
    if (mode === "add") {
        next = withSection(existing, skill);
        if (next === existing) {
            // The skill is on the default branch, but a pull request that removes it may still be open: merging it would take it out again.
            const pending = await openSkillPullRequest(gh, auth, repo, base);
            return pending !== null && pending !== "unknown" && pending.way !== "add" ? { kind: "open-other-way", url: pending.url } : { kind: "unchanged" };
        }
    }
    else {
        if (existing === null)
            return { kind: "unchanged" };
        next = withoutSection(existing, skill);
        if (next === existing)
            return { kind: "unchanged" };
    }
    const open = await openSkillPullRequest(gh, auth, repo, base);
    if (open === "unknown")
        return { kind: "failed" };
    if (open !== null && !open.sameBase)
        return { kind: "branch-busy" };
    if (open !== null)
        return open.way === mode ? { kind: "open", url: open.url } : { kind: "open-other-way", url: open.url };
    const ref = await api(gh, auth, "GET", `repos/${repo}/git/ref/heads/${base}`);
    const sha = ref.kind === "ok" ? obj(obj(ref.value).object).sha : null;
    if (typeof sha !== "string")
        return { kind: "failed" };
    // No pull request is open from our branch. One left over from an earlier, closed pull request still holds that run's file, and writing to it
    // without that file's sha fails for good: so it is put back on the base, but only when all it changes is the skill file.
    const made = await api(gh, auth, "POST", `repos/${repo}/git/refs`, { ref: `refs/heads/${BRANCH}`, sha });
    if (made.kind !== "ok") {
        const compared = await api(gh, auth, "GET", `repos/${repo}/compare/${encodeURIComponent(base)}...${BRANCH}`);
        if (compared.kind !== "ok")
            return { kind: "failed" };
        const files = obj(compared.value).files;
        if (!Array.isArray(files))
            return { kind: "failed" };
        // Every file it changes is the skill file, by both names: a rename from another path counts as another file.
        if (files.some((f) => obj(f).filename !== skill.path || (obj(f).previous_filename !== undefined && obj(f).previous_filename !== skill.path)))
            return { kind: "branch-busy" };
        if ((await api(gh, auth, "PATCH", `repos/${repo}/git/refs/heads/${BRANCH}`, { sha, force: true })).kind !== "ok")
            return { kind: "failed" };
    }
    const message = TITLES[mode];
    const write = next === null
        ? await api(gh, auth, "DELETE", `repos/${repo}/contents/${skill.path}`, { message, branch: BRANCH, sha: blob })
        : await api(gh, auth, "PUT", `repos/${repo}/contents/${skill.path}`, { message, branch: BRANCH, content: encodeFile(next), ...(blob === null ? {} : { sha: blob }) });
    if (write.kind !== "ok")
        return { kind: "failed" };
    const pr = await api(gh, auth, "POST", `repos/${repo}/pulls`, {
        title: message,
        head: BRANCH,
        base,
        body: mode === "add" ? "Adds the review skill that tells a connected review bot how to read the VibeCommit record. Nothing in it is a secret." : "Takes the VibeCommit section out of the review skill.",
    });
    const url = pr.kind === "ok" ? httpUrl(obj(pr.value).html_url) : null;
    return url === null ? { kind: "failed" } : { kind: "opened", url };
}
//# sourceMappingURL=gh.js.map