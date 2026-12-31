import{randomUUID as N}from"node:crypto";import{chmodSync as $,constants as R,copyFileSync as k,lstatSync as y,mkdirSync as u,mkdtempSync as A,readFileSync as D,
realpathSync as S,renameSync as _,rmSync as l,statSync as C,writeFileSync as d}from"node:fs";import{dirname as f,join as i,relative as T}from"node:path";import{
CLAUDE_NAME_LIMIT as P,encodeProjectPath as b}from"../agents/claude_code.js";import{codexThreadIdOf as j}from"../agents/codex_cli.js";import{encodePiFolder as U}from"../agents/pi.js";
import{readEntries as I}from"../agents/session_listing.js";import{AGENT_NAMES as J}from"../copy/history_tools.js";import{RESUME as x}from"../copy/resume.js";import{
isRunning as M}from"../hooks/fire_lock.js";import{machineDir as H}from"../mode.js";import{codexTranscriptRoot as B,piFlatSessions as G,piTranscriptRoot as W,transcriptRoot as Y}from"../paths.js";
import{carriedOver as K}from"./carried_over.js";import{importIntoCodex as V}from"./codex_import.js";import{cursorStorePath as X,writeCursorStore as g}from"./cursor_store.js";
import{endLine as q,newCode as z,openingLine as Q,startLine as Z}from"./marker.js";import{claudeSessionFile as v,piSessionFile as oo}from"./session_file.js";const to={
"claude-code":"claude","codex-cli":"codex",cursor:"cursor-agent",antigravity:"agy",pi:"pi"};const ro=false;const eo=60*60*1e3;async function ko(o){const t=to[o.
agent];const r=ao[o.agent];if(r!==null&&o.messages.length>0){try{const s=await so(o,r);if(s!==null)return{loaded:true,program:t,args:s}}catch{}}const e=`${Q(o.conversation)}\
 ${x.openingRest}`;return{loaded:false,program:t,args:o.agent==="antigravity"?["-i",e]:[e]}}const m=o=>i(H(o),"conversations");const p=/^load-(\d+)-/;function F(o){
const t=m(o);if(y(t,{throwIfNoEntry:false})?.isDirectory()!==true)return[];return(I(t)??[]).flatMap(r=>{const e=Number(p.exec(r.name)?.[1]??0);return r.isDirectory()&&
e>0?[{path:i(t,r.name),pid:e}]:[]})}function Ao(o){try{const t=m(o);if(!y(t).isSymbolicLink())return[];const r=S(t);return(I(r)??[]).flatMap(e=>e.isDirectory()&&
p.test(e.name)&&!M(Number(p.exec(e.name)[1]))?[i(r,e.name)]:[])}catch{return[]}}function Do(o){for(const{path:t,pid:r}of F(o))if(!M(r))l(t,{recursive:true,force:true})}
async function so(o,t){const r=z(o.home);if(r===null)return null;const e=m(o.home);u(e,{recursive:true,mode:448});for(const{path:c}of F(o.home))if(o.nowMs-C(c).
mtimeMs>eo)l(c,{recursive:true,force:true});const s=A(i(e,`load-${process.pid}-`));try{const c={start:Z(o.conversation,r),messages:o.messages,end:q(r)};return await t(
o,{work:s,text:c,sessionId:N(),cwd:S(o.cwd)})}finally{l(s,{recursive:true,force:true})}}function E(o,t){const r=b(t.cwd);if(r.length>P)return null;const e=i(t.work,
".claude","projects",r,`${t.sessionId}.jsonl`);u(f(e),{recursive:true,mode:448});d(e,v(t.text,{sessionId:t.sessionId,cwd:t.cwd,atMs:o.nowMs}),{mode:384});return{
folder:r,file:e}}const no=async(o,t)=>{const r=E(o,t);if(r===null||!h(o,r.file))return null;d(r.file,`${JSON.stringify({type:"custom-title",customTitle:a(o),sessionId:t.
sessionId})}
`,{flag:"a"});w(r.file,i(Y(o.home,o.env),r.folder,`${t.sessionId}.jsonl`));return["--resume",t.sessionId]};const co=async(o,t)=>{if(o.startNothing===true)return null;
const r=E(o,t);const e=r===null?null:await V({program:o.program,path:o.env.PATH,home:t.work,file:r.file,cwd:t.cwd,title:a(o)});if(e===null||!h(o,e.rollout))return null;
const s=j(e.rollout);if(s===null)return null;w(e.rollout,i(f(B(o.home,o.env)),T(e.codexHome,e.rollout)));return["resume",s]};const io=async(o,t)=>{g(X(o.home,t.
cwd,t.sessionId),t.text,{id:t.sessionId,title:a(o),atMs:o.nowMs});return["--resume",t.sessionId]};const lo=async(o,t)=>{const r=`${new Date(o.nowMs).toISOString().
replaceAll(":","-").replaceAll(".","-")}_${t.sessionId}.jsonl`;const e=i(t.work,r);d(e,oo(t.text,{sessionId:t.sessionId,cwd:t.cwd,atMs:o.nowMs,title:a(o)}),{mode:384});
if(!h(o,e))return null;const s=W(o.home,o.env);const c=i(s,...G(o.home,o.env)===null?[`--${U(t.cwd)}--`]:[],r);w(e,c);return["--session",c]};const ao={"claude-c\
ode":no,"codex-cli":co,cursor:ro?io:null,antigravity:null,pi:lo};const a=o=>x.title(J[o.from]??"another agent");const uo=new Set(["cwd","workdir","workspace_roo\
ts","writable_roots"]);function h(o,t){const{held:r}=K(o.home,t,0);if(r===null||r.damaged===true)return false;const e=D(t);const s=`${e.subarray(0,r.from).toString(
"utf8")}${e.subarray(r.to).toString("utf8")}`.split("\n").map(n=>n===""?"":JSON.stringify(JSON.parse(n),(O,L)=>uo.has(O)?void 0:L)).join("\n");const c=o.messages.
flatMap(n=>n.role==="shell"?[n.command,n.output]:[n.text]).map(n=>JSON.stringify(n.trim().slice(0,80)).slice(1,-1));return!c.some(n=>n.length>=24&&s.includes(n))}
function w(o,t){u(f(t),{recursive:true,mode:448});const r=`${t}.${process.pid}.tmp`;try{k(o,r,R.COPYFILE_EXCL);$(r,384);_(r,t)}catch(e){l(r,{force:true});throw e}}export{to as PROGRAMS,Do as clearResumeFolder,ko as load,F as loadFolders,Ao as loadFoldersBehindLink,m as resumeFolder};
