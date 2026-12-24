/**
 * The add-on `connect` puts into Pi: one file that is ours from its first line to its last.
 *
 * Pi has no hooks. It loads every file of `~/.pi/agent/extensions`, inside itself, and that is why this one is small: it starts our program and hands it the
 * message Claude Code's hooks send. Everything else is in the package, where an update reaches it without `connect`.
 *
 * What the file promises Pi, and `test/pi-addon.test.ts` holds it to:
 *   - It throws nothing into Pi, whatever is missing.
 *   - It makes Pi wait only when Pi is left, for `PI_ADDON_WAIT_MS` at most. Pi waits for every handler that returns a promise, so the others return nothing.
 *     A program that hangs doesn't keep Pi running either: neither it nor its pipes hold the process.
 *   - The program it starts is in a group of its own, so it finishes when the terminal closes.
 *   - Without a session file (`pi --no-session`) it does nothing.
 */
import { CALLER_SESSION_ARG, SEARCH_TOOLS } from "../hooks/stamp.js";
/** Pi waits this long for our program when it is left, and never otherwise. */
export const PI_ADDON_WAIT_MS = 3_000;
const FIRST_LINE = "// vibecommit-capture-hook v1: written by VibeCommit. `vibecommit connect` writes this file again, and changes made here are lost.";
const PROGRAM_LINE = /^const PROGRAM = (".*");$/m;
/** The program an add-on of ours starts, `""` when that line is damaged, or null for a file somebody else wrote. */
export function piAddonProgram(raw) {
    if (raw.split("\n", 1)[0]?.trimEnd() !== FIRST_LINE)
        return null;
    try {
        return JSON.parse(PROGRAM_LINE.exec(raw)?.[1] ?? '""');
    }
    catch {
        return "";
    }
}
export function piAddon(program, waitMs = PI_ADDON_WAIT_MS) {
    return `${FIRST_LINE}
// It tells VibeCommit when Pi starts, when it is idle and when it is left, and which session a typed command or one of VibeCommit's own searches is from.
import { spawn } from "node:child_process";
import { statSync } from "node:fs";

const PROGRAM = ${JSON.stringify(program)};
const SEARCHES = ${JSON.stringify(SEARCH_TOOLS.map((tool) => `mcp__vibecommit__${tool}`))};

function tell(event, ctx) {
  return new Promise((done) => {
    try {
      const file = ctx.sessionManager.getSessionFile();
      if (!file) return done();
      const message = { hook_event_name: event, session_id: ctx.sessionManager.getSessionId(), transcript_path: file, cwd: ctx.cwd };
      const size = event === "SessionStart" ? statSync(file, { throwIfNoEntry: false })?.size : undefined;
      if (size !== undefined) message.transcript_size = size;
      const child = spawn(PROGRAM, ["hook", "--agent=pi"], { detached: true, stdio: ["pipe", "pipe", "ignore"] });
      let answer = "";
      child.on("error", () => done());
      child.stdin.on("error", () => {});
      child.stdout.on("error", () => {});
      child.stdout.on("data", (text) => (answer += text));
      child.on("close", () => {
        try {
          const notice = JSON.parse(answer).systemMessage;
          if (typeof notice === "string") ctx.ui.notify(notice, "info");
        } catch {}
        done();
      });
      for (const held of [child, child.stdin, child.stdout]) held.unref();
      child.stdin.end(JSON.stringify(message));
    } catch {
      done();
    }
  });
}

export default function (pi) {
  pi.on("session_start", (_event, ctx) => {
    // A command typed with ! gets the variables of this process. Pi names the session only to its model's shell.
    try {
      delete process.env.PI_SESSION_ID;
      delete process.env.PI_SESSION_FILE;
      const file = ctx.sessionManager.getSessionFile();
      if (file) Object.assign(process.env, { PI_SESSION_ID: ctx.sessionManager.getSessionId(), PI_SESSION_FILE: file });
    } catch {}
    void tell("SessionStart", ctx);
  });
  pi.on("agent_settled", (_event, ctx) => void tell("SessionEnd", ctx));
  pi.on("session_shutdown", (event, ctx) => {
    // /new, /fork, /resume and /reload end a session too, and Pi stays
    if (event.reason !== "quit") return void tell("SessionEnd", ctx);
    let timer;
    const late = new Promise((done) => (timer = setTimeout(done, ${waitMs})));
    return Promise.race([tell("SessionEnd", ctx), late]).finally(() => clearTimeout(timer));
  });
  pi.on("tool_call", (event, ctx) => {
    try {
      if (SEARCHES.includes(event.toolName) && ctx.sessionManager.getSessionFile()) event.input.${CALLER_SESSION_ARG} = ctx.sessionManager.getSessionId();
    } catch {}
  });
}
`;
}
//# sourceMappingURL=pi_addon.js.map