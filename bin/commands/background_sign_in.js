/**
 * A sign-in that outlasts the command that began it.
 *
 * An agent's shell stops a command after about two minutes, and a person who has to find a password or a second factor takes longer. So where
 * nobody can be asked, the browser half runs in a process of its own (`__finish-sign-in`), which owns the listener GitHub comes back to and
 * everything after it. The command waits for it until 90 seconds after the command began, then says it is still waiting, and returns.
 *
 * The two talk through one file, written whole and only by the background process. It holds an address and lines for the screen, never a
 * token. A sign-in that finishes after a newer one is ended on the server and not saved (`saveSignIn`).
 */
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Writable } from "node:stream";
import { writeFileAtomic } from "../atomic_write.js";
import { COMMANDS } from "../copy/index.js";
import { GITHUB_SIGNIN } from "../copy/sign_in.js";
import { loadCredential } from "../credential.js";
import { channelCommand } from "../install.js";
import { openBrowser as platformOpenBrowser } from "../oauth/signin.js";
import { stateDir } from "../paths.js";
import { paint, wrap } from "../term.js";
import { writeLines } from "./context.js";
import { clockTime } from "./device_credential.js";
import { probeCredential } from "./probe.js";
import { signInInBrowser } from "./sign_in.js";
/** All a command waits where nobody can be asked, from when it began. Claude Code's shell gives one 120 seconds. */
const RETURN_AFTER_MS = 90_000;
const POLL_MS = 250;
const PREFIX = "sign-in-report-";
const reportPath = (home, attempt) => join(stateDir(home), `${PREFIX}${attempt}.json`);
function readReport(home, attempt) {
    try {
        return JSON.parse(readFileSync(reportPath(home, attempt), "utf8"));
    }
    catch {
        return null;
    }
}
/** What earlier sign-ins left when the command that began them had already returned. */
function dropOldReports(home) {
    try {
        for (const name of readdirSync(stateDir(home)))
            if (name.startsWith(PREFIX))
                rmSync(join(stateDir(home), name), { force: true });
    }
    catch {
        // No state folder yet.
    }
}
/** The command's half: start the process, show the address, and wait for the end or for 90 seconds. */
export async function signInInBackground(ctx, job, deps) {
    const now = () => ctx.now().getTime();
    const returnAtMs = (deps.startedAtMs ?? now() - process.uptime() * 1_000) + RETURN_AFTER_MS;
    const sleep = deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    dropOldReports(ctx.home);
    (deps.startFinisher ?? ((one) => spawnFinisher(ctx, one)))(job);
    let shown = false;
    for (;;) {
        const report = readReport(ctx.home, job.attempt);
        if (report?.kind === "waiting" && !shown) {
            shown = true;
            const minutes = Math.max(1, Math.round((job.endsAtMs - now()) / 60_000));
            writeLines(ctx.stdout, ["", ...wrap(GITHUB_SIGNIN.opening, 2), `  ${paint(ctx.colour, "accent", report.url)}`, ...wrap(GITHUB_SIGNIN.approveWithin(minutes), 2)]);
        }
        if (report?.kind === "done") {
            rmSync(reportPath(ctx.home, job.attempt), { force: true });
            ctx.stdout.write(report.out);
            ctx.stderr.write(report.err);
            const load = loadCredential({ env: {}, home: ctx.home });
            if (!report.saved || load.kind !== "ok")
                return { kind: "failed" };
            const { account, machineId } = report;
            return { kind: "saved", credential: load.credential, ...(account === null || machineId === null ? {} : { signedInAs: { account, machineId } }) };
        }
        if (now() >= returnAtMs)
            break;
        await sleep(POLL_MS);
    }
    writeLines(ctx.stdout, [
        "",
        ...wrap(GITHUB_SIGNIN.stillWaiting(clockTime(new Date(job.endsAtMs))), 2),
        `  ${GITHUB_SIGNIN.checkLater} ${channelCommand(ctx.env, ctx.selfPath, COMMANDS.status)}`,
    ]);
    return { kind: "waiting", firstTime: job.firstTime };
}
/** Detached with no streams, as the upload worker is: it must outlive the agent's shell, and its folder must not pin a work tree. */
function spawnFinisher(ctx, job) {
    const child = spawn(process.execPath, [ctx.selfPath, "__finish-sign-in", JSON.stringify(job)], { detached: true, stdio: "ignore", windowsHide: true, cwd: ctx.home, env: ctx.env });
    // One that can't start never reports, and the command says it is still waiting. The next run starts over.
    child.on("error", () => { });
    child.unref();
}
/** The background half. Its screen is the report. */
export async function finishInBackground(home, env, selfPath, job, deps = {}) {
    const text = { out: "", err: "" };
    const into = (name) => new Writable({
        decodeStrings: false,
        write(chunk, _encoding, done) {
            text[name] += String(chunk);
            done();
        },
    });
    const ctx = {
        env,
        home,
        cwd: home,
        nodeVersion: process.versions.node,
        colour: false,
        stdinIsTty: false,
        stdout: into("out"),
        stderr: into("err"),
        ask: () => Promise.reject(new Error("a background sign-in asks nothing")),
        now: deps.now ?? (() => new Date()),
        selfPath,
    };
    const report = (value) => {
        mkdirSync(stateDir(home), { recursive: true, mode: 0o700 });
        writeFileAtomic(reportPath(home, job.attempt), JSON.stringify(value), 0o600);
    };
    const load = loadCredential({ env: {}, home });
    const prior = load.kind === "ok" ? { credential: load.credential, who: await probeCredential(ctx, load.credential, deps.fetch, { record: false }) } : null;
    let result = { kind: "failed" };
    try {
        result = await signInInBrowser(ctx, job, { prior, openBrowser: deps.openBrowser ?? platformOpenBrowser }, deps, (url) => report({ kind: "waiting", url }));
    }
    finally {
        const saved = result.kind === "saved" ? result : null;
        report({ kind: "done", saved: saved !== null, account: saved?.signedInAs?.account ?? null, machineId: saved?.signedInAs?.machineId ?? null, out: text.out, err: text.err });
    }
}
/** The process entry for `__finish-sign-in`. Never prints, always exits 0: there is nobody to tell but the report. */
export async function runFinishSignIn(argument, env) {
    try {
        await finishInBackground(homedir(), env, process.argv[1] ?? "", JSON.parse(argument ?? ""));
    }
    catch {
        // The report says it failed, or nothing can be written here at all.
    }
}
//# sourceMappingURL=background_sign_in.js.map