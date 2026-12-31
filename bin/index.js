#!/usr/bin/env node
import{realpathSync as a,writeSync as d}from"node:fs";import{homedir as s}from"node:os";import{fileURLToPath as f}from"node:url";import{EXIT as r}from"./exit.js";
import{startGuarded as l}from"./guard.js";import{whatIsLeft as v}from"./mode_switch.js";import{readStdin as c}from"./stdin.js";import{isVerb as h}from"./verbs.js";
function u(t,o){if(o[0]==="hook")return"hook";return t.CLAUDE_HOOK_EVENT?"hook":"interactive"}function k(){for(const t of[process.stdout,process.stderr]){t.on("\
error",o=>{if(o.code==="EPIPE")process.exit(r.ok)})}}function w(){const t=process.argv[1];if(!t)return false;try{return a(f(import.meta.url))===a(t)}catch{return false}}
if(w()){const t=l(s(),process.env,process.argv.slice(2));const o=process.argv.slice(2);if(v(s())!==null)await import("./to_local.js").then(({finishSwitch:e})=>e(
s())).catch(()=>void 0);if(t!==null){const e=await import("./delete_local.js").then(({keepDeletePromise:i})=>i(s(),process.env,Date.now())).catch(()=>true);if(e&&
["hook","post-commit","post-rewrite","__upload-worker","__read-old-sessions"].includes(o[0]??"")){if(o[0]==="hook"||o[0]==="post-rewrite")await c();process.exit(
r.ok)}}if(o[0]!=="mcp")k();if(o[0]==="stamp"){const e=n=>process.exit(n);const i=o[1]==="--agent=cursor"?import("./hooks/cursor_stamp.js").then(({runCursorStamp:n})=>n(
{readStdin:c,write:p=>void d(1,p),exit:e,home:s(),nowMs:Date.now})):import("./hooks/stamp.js").then(({runStamp:n})=>n({readStdin:c,write:(p,m)=>void process.stdout.
write(p,()=>m()),exit:e,env:process.env}));void i.catch(()=>process.exit(r.ok))}else if(o[0]==="post-commit"){void import("./hooks/post_commit.js").then(({runPostCommit:e})=>process.
exit(e({home:s(),cwd:process.cwd(),env:process.env,selfPath:process.argv[1]??""}))).catch(()=>process.exit(r.ok))}else if(o[0]==="post-rewrite"){void Promise.all(
[import("./hooks/post_rewrite.js"),c()]).then(([{runPostRewrite:e},i])=>process.exit(e({home:s(),cwd:process.cwd(),env:process.env,kind:o[1]??"",stdin:i,selfPath:process.
argv[1]??""}))).catch(()=>process.exit(r.ok))}else if(o[0]==="__upload-worker"){void import("./commands/upload_worker.js").then(({runUploadWorkerMain:e})=>e(process.
env,s())).then(e=>process.exit(e)).catch(()=>process.exit(r.ok))}else if(o[0]==="__read-old-sessions"){void import("./commands/read_old_sessions.js").then(({runReadOldSessions:e})=>e(
s(),process.env)).finally(()=>process.exit(r.ok))}else if(o[0]==="__upload-history"){void import("./commands/upload_history.js").then(({runUploadHistory:e})=>e(
s(),process.env,process.argv[1]??"")).finally(()=>process.exit(r.ok))}else if(o[0]==="__finish-sign-in"){void import("./commands/background_sign_in.js").then(({
runFinishSignIn:e})=>e(o[1],process.env)).finally(()=>process.exit(r.ok))}else if(o[0]==="mcp"){void import("./mcp/serve.js").then(({serveMcp:e})=>e(o.slice(1),
process.env,s()))}else if(u(process.env,o)==="hook"){void Promise.all([import("./hooks/entry.js"),import("./agents/registry.js")]).then(([{runHook:e},{resolveAgentId:i}])=>e(
{env:process.env,home:s(),nodeVersion:process.versions.node,agentId:i(o),readStdin:c,selfPath:process.argv[1]??""})).catch(()=>process.exit(r.ok))}else{void import("./cli.js").
then(({runCli:e})=>e(o))}}export{u as invocationMode,h as isVerb};
