import{CALLER_SESSION_ARG as i,SEARCH_TOOLS as o}from"../hooks/stamp.js";const r=3e3;const t="// vibecommit-capture-hook v1: written by VibeCommit. `vibecommit \
connect` writes this file again, and changes made here are lost.";const c=/^const PROGRAM = (".*");$/m;function d(e){if(e.split("\n",1)[0]?.trimEnd()!==t)return null;
try{return JSON.parse(c.exec(e)?.[1]??'""')}catch{return""}}function l(e,n=r){return`${t}
// It tells VibeCommit when Pi starts, when it is idle and when it is left, and which session a typed command or one of VibeCommit's own searches is from.
import { spawn } from "node:child_process";
import { statSync } from "node:fs";

const PROGRAM = ${JSON.stringify(e)};
const SEARCHES = ${JSON.stringify(o.map(s=>`mcp__vibecommit__${s}`))};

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
    const late = new Promise((done) => (timer = setTimeout(done, ${n})));
    return Promise.race([tell("SessionEnd", ctx), late]).finally(() => clearTimeout(timer));
  });
  pi.on("tool_call", (event, ctx) => {
    try {
      if (SEARCHES.includes(event.toolName) && ctx.sessionManager.getSessionFile()) event.input.${i} = ctx.sessionManager.getSessionId();
    } catch {}
  });
}
`}export{r as PI_ADDON_WAIT_MS,l as piAddon,d as piAddonProgram};
