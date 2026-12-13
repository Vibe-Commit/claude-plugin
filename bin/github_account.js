/**
 * WHICH GITHUB ACCOUNT TO SIGN IN AS. The first of these that answers:
 *
 *   1. `--github <account>`
 *   2. the account this machine is already signed in to
 *   3. for a repository with an SSH remote on GitHub, the account GitHub names when this machine connects to that remote's host. It follows
 *      SSH aliases, so it is the account that pushes and not the repository's owner
 *   4. the GitHub CLI's active account
 *
 * None of them: the browser opens GitHub, which asks.
 */
import { gitRemoteUrl } from "./git.js";
import { isGithubLogin } from "./github_login.js";
import { runProgram } from "./run_program.js";
const GITHUB = "github.com";
/**
 * ⛔ THE REPOSITORY CHOSE THIS HOST, so it may be anything. It is passed to `ssh` only when it is made of these characters and does not start
 * with `-`, which would be read as an option. `ssh` expands it inside the person's own `Match exec` lines, so no character a shell knows.
 */
const SSH_HOST = /^[A-Za-z0-9._][A-Za-z0-9._-]*$/;
/** The host of a remote that signs in to GitHub over SSH (`git@host:owner/repo`, `ssh://git@host/owner/repo`), or null. */
export function sshHostOf(remote) {
    const url = /^ssh:\/\/git@([^/:]+)(?::\d+)?\//.exec(remote);
    const scp = url === null ? /^git@([^/:]+):/.exec(remote) : null;
    const host = (url ?? scp)?.[1] ?? null;
    return host !== null && SSH_HOST.test(host) ? host : null;
}
const SETTINGS_TIMEOUT_MS = 3_000;
export async function sshSettings(host, env) {
    const run = await runProgram("ssh", ["-G", "--", `git@${host}`], { env, timeoutMs: SETTINGS_TIMEOUT_MS, noTerminal: true });
    if (run === null || run.code !== 0)
        return null;
    const all = (name) => run.stdout.split("\n").flatMap((line) => (line.startsWith(`${name} `) ? [line.slice(name.length + 1).trim()] : []));
    return { hostname: all("hostname")[0] ?? null, identityFiles: all("identityfile"), identityAgent: all("identityagent")[0] ?? null };
}
const CONNECT_TIMEOUT_MS = 10_000;
/**
 * Nothing of the person's goes to the far side and nobody is asked anything: no agent or port forwarding, no X11, no shared connection, no
 * command of theirs run, no prompt. `HostName` repeats what `ssh -G` said, so a setting that changes between the two can't move it.
 */
const ASK_GITHUB = [
    "-T",
    "-a",
    "-x",
    ...["BatchMode=yes", "ClearAllForwardings=yes", "ControlMaster=no", "ControlPath=none", "PermitLocalCommand=no", "RemoteCommand=none", "ConnectTimeout=5", `HostName=${GITHUB}`].flatMap((option) => ["-o", option]),
    "--",
];
/** GitHub's greeting to an SSH connection with no command. A deploy key is greeted as `owner/repo`, which is nobody's account. */
async function accountOfRemote(host, env) {
    // ⛔ THE REMOTE MAY NAME ANY SERVER. Nothing connects unless the person's own settings say this host is GitHub.
    if ((await sshSettings(host, env))?.hostname !== GITHUB)
        return null;
    const run = await runProgram("ssh", [...ASK_GITHUB, `git@${host}`], { env, timeoutMs: CONNECT_TIMEOUT_MS, noTerminal: true });
    const login = /^Hi ([^!\s]+)!/m.exec(`${run?.stderr ?? ""}\n${run?.stdout ?? ""}`)?.[1] ?? null;
    return login !== null && isGithubLogin(login) ? login : null;
}
async function accountOfGithubCli(env) {
    const run = await runProgram("gh", ["config", "get", "user", "--host", GITHUB], { env, timeoutMs: SETTINGS_TIMEOUT_MS, noTerminal: true });
    const login = run?.code === 0 ? run.stdout.trim() : "";
    return isGithubLogin(login) ? login : null;
}
/** `cwd` is any folder in the repository the command runs in. */
export async function findGithubAccount(input) {
    if (input.named !== null)
        return { login: input.named, source: "flag" };
    if (input.signedIn !== null)
        return { login: input.signedIn, source: "signed-in" };
    const host = sshHostOf(gitRemoteUrl(input.cwd) ?? "");
    const pushes = host === null ? null : await accountOfRemote(host, input.env);
    if (pushes !== null)
        return { login: pushes, source: "remote" };
    const active = await accountOfGithubCli(input.env);
    return active === null ? null : { login: active, source: "gh" };
}
//# sourceMappingURL=github_account.js.map