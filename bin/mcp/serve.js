import{LOCAL as n}from"../copy/local.js";import{channelCommand as f}from"../install.js";import{deleteDue as w,enterMode as L,modeAt as S,modeFileUnusable as T,wasLocalOnce as I}from"../mode.js";
import{mcpUrl as b}from"../oauth/discovery.js";import{createBridge as C}from"./bridge.js";const u="--agent=";const F=25e3;function G(m,s,t){const r=process.argv[1]??
"";const i={home:t,env:s,cwd:process.cwd(),nodeVersion:process.versions.node,selfPath:r,now:()=>new Date};const l=C({home:t,env:s,selfPath:r,closeLastTurn:async e=>{
const{closeLastTurn:o}=await import("../resume/close_picked.js");return await o(i,e,F)},keepsNewest:async e=>I(t)&&(await import("../resume/close_picked.js")).keepsNewest(
i,e),agentFlag:m.find(e=>e.startsWith(u))?.slice(u.length)??null,startedBy:process.ppid,get endpoint(){return b(s)},localProblem:async e=>{if(T(t))return n.modeFileWhat;
if(S(t)!=="local")return null;const o=w(t);if(o!==null)return n.deleteWaits(`${new Date(o).toISOString().slice(0,16).replace("T"," ")} UTC`);if(e!=="there")return[
...e==="none"?[n.recordsNothingWhat,n.recordLabel]:[n.markerUnusable],f(s,r,n.connectCommand)].join("\n\n  ");const{faultFixes:c,packageFault:g}=await import("../local_package.js");
const a=g(t);return a===null?n.noAnswer(f(s,r,n.statusCommand)):[n.fault(a),...c(t,a)].join("\n\n  ")},fetch:globalThis.fetch,nowMs:Date.now,send:e=>void process.
stdout.write(`${JSON.stringify(e)}
`)});let d="";process.stdin.setEncoding("utf8");process.stdin.on("data",e=>{const o=(d+e).split("\n");d=o.pop()??"";if(o.length>0)L(t,s);for(const c of o)l.receive(
c)});const p=()=>void l.signInSettled().then(()=>process.exit(0));for(const e of["SIGTERM","SIGINT","SIGHUP"])process.once(e,p);for(const e of[process.stdout,process.
stderr])e.on("error",p)}export{G as serveMcp};
