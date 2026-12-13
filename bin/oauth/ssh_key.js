/**
 * The SSH keys on this machine, and signing one message with one of them. The private key never leaves the program that holds it: an agent
 * (a password manager and a security key are agents too) or `ssh-keygen`, which reads the file itself.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sshSettings } from "../github_account.js";
import { runProgram } from "../run_program.js";
/** The name every signature is made for. One made for another site, or a git commit, is refused by the server. */
export const SIGNATURE_NAMESPACE = "vibecommit.ai";
const LIST_TIMEOUT_MS = 5_000;
/** `SHA256:…`, as GitHub and `ssh-keygen -l` write it, from a public key line. Null when the line is not a public key. */
export function fingerprintOf(publicKey) {
    const [type, blob] = publicKey.trim().split(/\s+/);
    if (type === undefined || blob === undefined || !/^(ssh|ecdsa|sk)-/.test(type))
        return null;
    const bytes = Buffer.from(blob, "base64");
    if (bytes.length < 16)
        return null;
    return `SHA256:${createHash("sha256").update(bytes).digest("base64").replace(/=+$/, "")}`;
}
/** `~/` in an SSH setting is the person's home. `ssh` prints some settings with it unexpanded. */
const expand = (path, home) => (path.startsWith("~/") ? join(home, path.slice(2)) : path);
/**
 * The keys on this machine whose fingerprint the account lists, the ones an agent holds first: an agent has usually been unlocked already.
 * `hosts` are the SSH hosts whose settings may name a key or an agent of their own (`github.com`, and an alias a remote uses).
 */
export async function keysFor(fingerprints, where) {
    const wanted = new Set(fingerprints);
    const settings = (await Promise.all(where.hosts.map((host) => sshSettings(host, where.env)))).flatMap((found) => found ?? []);
    const sockets = new Set();
    const ambient = where.env.SSH_AUTH_SOCK;
    for (const { identityAgent } of settings) {
        // `none` is "use no agent for this host". `SSH_AUTH_SOCK` names the variable, as no setting does.
        if (identityAgent !== null && identityAgent !== "none" && identityAgent !== "SSH_AUTH_SOCK")
            sockets.add(expand(identityAgent, where.home));
    }
    if (ambient !== undefined && ambient !== "")
        sockets.add(ambient);
    const found = [];
    const add = (key) => {
        if (wanted.has(key.fingerprint) && !found.some((other) => other.fingerprint === key.fingerprint))
            found.push(key);
    };
    for (const socket of sockets) {
        const listed = await runProgram("ssh-add", ["-L"], { env: { ...where.env, SSH_AUTH_SOCK: socket }, timeoutMs: LIST_TIMEOUT_MS, noTerminal: true });
        for (const publicKey of (listed?.stdout ?? "").split("\n")) {
            const fingerprint = fingerprintOf(publicKey);
            if (fingerprint !== null)
                add({ kind: "agent", fingerprint, socket, publicKey });
        }
    }
    const folder = join(where.home, ".ssh");
    const files = new Set([...settings.flatMap((one) => one.identityFiles.map((path) => expand(path, where.home))), ...publicKeysIn(folder)]);
    for (const path of files) {
        const fingerprint = existsSync(path) ? await fileFingerprint(path, where.env) : null;
        if (fingerprint !== null)
            add({ kind: "file", fingerprint, path });
    }
    return found;
}
/** The private key path beside every `*.pub` in the folder. */
function publicKeysIn(folder) {
    try {
        return readdirSync(folder).flatMap((name) => (name.endsWith(".pub") ? [join(folder, name.slice(0, -".pub".length))] : []));
    }
    catch {
        return [];
    }
}
/** From the `.pub` beside it, or from the key file, whose public half `ssh-keygen` reads without its passphrase. */
async function fileFingerprint(path, env) {
    try {
        return fingerprintOf(readFileSync(`${path}.pub`, "utf8"));
    }
    catch {
        const listed = await runProgram("ssh-keygen", ["-l", "-f", path], { env, timeoutMs: LIST_TIMEOUT_MS, noTerminal: true });
        return /\bSHA256:[A-Za-z0-9+/]+/.exec(listed?.code === 0 ? listed.stdout : "")?.[0] ?? null;
    }
}
/**
 * The armored signature of `message`, or null: the key is locked and nobody unlocked it, or the time ran out. With a person there,
 * `ssh-keygen` asks for the passphrase itself, on the terminal.
 */
export async function signWith(key, message, options) {
    // An agent's key is named to `ssh-keygen` by a file with its public half.
    const folder = key.kind === "agent" ? mkdtempSync(join(tmpdir(), "vc-key-")) : null;
    try {
        const file = key.kind === "file" ? key.path : join(folder ?? "", "key.pub");
        if (key.kind === "agent")
            writeFileSync(file, `${key.publicKey}\n`, { mode: 0o600 });
        const run = await runProgram("ssh-keygen", ["-Y", "sign", "-n", SIGNATURE_NAMESPACE, "-f", file], {
            env: key.kind === "agent" ? { ...options.env, SSH_AUTH_SOCK: key.socket } : options.env,
            timeoutMs: options.timeoutMs,
            input: message,
            noTerminal: !options.canAsk,
        });
        return run?.code === 0 && run.stdout.startsWith("-----BEGIN SSH SIGNATURE-----") ? run.stdout : null;
    }
    finally {
        if (folder !== null)
            rmSync(folder, { recursive: true, force: true });
    }
}
//# sourceMappingURL=ssh_key.js.map