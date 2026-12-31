import{closeSync as j,fstatSync as x,openSync as G,readFileSync as R,readSync as W,statSync as v}from"node:fs";import{basename as P,dirname as $,isAbsolute as q,
join as M}from"node:path";import{commandOf as z,outputTextOf as X}from"./codex_folders.js";import{invokesGitCommit as U}from"./commit_command.js";import{isMessageIn as Y}from"./commit_message.js";
import{isCopyOfDeleted as J}from"./deleted_copies.js";import{gitProbe as C}from"./git.js";import{isDeletedFromLocal as K,isOlder as Q}from"./locals_first.js";import{
usesLocalRoot as V}from"./mode.js";import{onDisk as Z}from"./packed_sessions.js";import{recordsIn as tt}from"./pending_bound.js";import{codexOriginalOf as nt,COPIED_MS as ot}from"./typed_prompts.js";
import{workTreeRootOf as D}from"./work_tree.js";const d=t=>t!==null&&typeof t==="object"&&!Array.isArray(t)?t:{};const _=t=>typeof t.timestamp==="string"?Date.parse(
t.timestamp):NaN;function k(t,n){for(const{record:s}of tt(t,n,n+1))return s;return null}const et=t=>typeof t==="string"?t:Array.isArray(t)?t.map(n=>d(n).text??"").
join("\n"):"";function st(t,n,s,o){if(t.forkedFrom!==void 0||t.requestSessionId!==void 0&&t.requestSessionId!==s||typeof t.cwd!=="string")return[];const e=i=>Array.
isArray(d(i.message).content)?d(i.message).content.map(d):[];const r=t.cwd;return e(t).flatMap(i=>{const{command:f}=d(i.input);const m=e(n).find(a=>a.type==="to\
ol_result"&&a.tool_use_id===i.id);if(i.type!=="tool_use"||i.name!=="Bash"||typeof f!=="string"||m===void 0||!U(f)||typeof o(f,r)!=="object")return[];return[{command:f,
cwd:r,output:et(m.content),from:_(t),to:_(n)}]})}function rt(t,n,s){const o=z(t,s);if(o===null||o.command===null||o.cwd===null)return[];const{command:e,cwd:r}=o;
if(t!==n)return[{command:e,cwd:r,output:X(n)?.all??"",from:_(t),to:_(n)}];const{item:i,started_at_ms:f,completed_at_ms:m}=d(t.payload);const{aggregated_output:a}=d(
i);return typeof a==="string"&&typeof f==="number"&&typeof m==="number"?[{command:e,cwd:r,output:a,from:f,to:m}]:[]}function it(t){const{birthtimeMs:n,ctimeMs:s}=v(
t);return n<s?Math.floor(n):-Infinity}function ft(t){const n=nt(t);if(n===null)return-Infinity;return Number.isFinite(n.at)?n.at+ot:Infinity}const h=1e3;const ct=8*
1024*1024;const B=1e3;const mt=/^commit(?: \([^)]*\))?: (.*)$/;const L=(t,n,s)=>{const o=mt.exec(s)?.[1];return o===void 0?[]:[{sha:t,at:Number(n)*h,title:o.trim()}]};
function at(t,n){const s=t.split("\n").slice(n?1:0).flatMap(o=>{const e=o.indexOf("	");const r=o.slice(0,e===-1?0:e).split(" ");const i=r.at(-2)??"";return/^\d+$/.
test(i)?[{sha:r[1],seconds:i,message:o.slice(e+1)}]:[]});return{since:n?Number(s[0]?.seconds??Infinity)*h:-Infinity,entries:s.flatMap(({sha:o,seconds:e,message:r})=>L(
o,e,r))}}function ut(t){const n=t.split("\n").flatMap(s=>{const[,o,e,r]=/^([0-9a-f]{40,64})\tHEAD@\{(\d+)\}\t(.*)$/.exec(s)??[];return o===void 0?[]:[{sha:o,seconds:e,
message:r}]});return{since:n.length<B?-Infinity:Number(n.at(-1).seconds)*h,entries:n.flatMap(({sha:s,seconds:o,message:e})=>L(s,o,e))}}const l="silent";function dt(t,n){
let s;try{s=G(n,"r")}catch(o){if(o.code!=="ENOENT")return l;const e=C(t,["reflog","show","--date=unix","--format=%H%x09%gd%x09%gs","-n",String(B),"HEAD"]);return e===
null?l:ut(e)}try{const{size:o}=x(s);const e=Buffer.alloc(Math.min(o,ct));const r=W(s,e,0,e.length,o-e.length);return at(e.subarray(0,r).toString("utf8"),o>e.length)}catch{
return l}finally{j(s)}}function lt(t){const n=C(t,["rev-parse","--git-path","hooks","--git-path","logs/HEAD"]);if(n===null)return l;const[s,o,e]=n.split("\n");if(s===
void 0||o===void 0||s===""||o===""||e!=="")return null;const r=f=>q(f)?f:M(t,f);const i=r(s);for(const f of[M(i,"post-commit"),...P(i)==="_"?[M($(i),"post-commi\
t")]:[]]){try{if(R(f,"utf8").includes("vibecommit"))return null}catch(m){if(!["ENOENT","ENOTDIR"].includes(String(m.code)))return null}}return dt(t,r(o))}const pt=/^\[.*?\s([0-9a-f]{7,40})\]/gm;
const gt=/\b[0-9a-f]{7,64}\b/g;const ht=/nothing to commit|nothing added to commit|no changes added to commit|^(?:fatal|error): /m;const yt=t=>({ids:new Set(t.match(
gt)),gits:[...t.matchAll(pt)].map(n=>n[1]),cameToNothing:ht.test(t)});function It(t,{fileKey:n,path:s,callAt:o,resultAt:e}){try{const r=k(s,o);const i=e===o?r:k(
s,e);if(r===null||i===null)return[];if(!t.codex){const m=it(Z(s));return st(r,i,t.sessionId,t.shell).filter(({from:a})=>a>=m)}const f=ft(s);return rt(r,i,t.turnFolderAt(
n,o)).filter(({from:m})=>m>f)}catch{return[]}}function Bt(t,n){if(n.length===0||V(t.home)||K(t.home,t.sessionId)||J(t.home,t.env,t.sessionId,t.transcriptPath))return{
found:[],unanswered:false};const s=new Map;const o=new Map;const e=[];for(const r of n){for(const{command:i,cwd:f,output:m,from:a,to:N}of It(t,r)){const S=t.shell(
i,f);const u=typeof S==="object"?D(S.folder,s):null;if(u===null||u===D(f,s)||!(a<=N))continue;const{ids:b,gits:F,cameToNothing:H}=yt(m);if(b.size===0)continue;if(!o.
has(u)){const c=t.isChosen(u);o.set(u,c===null?l:c?lt(u):null)}const y=o.get(u)??null;if(y===null||y===l||y.since>a-h)continue;const E=[...new Map(y.entries.filter(
({at:c})=>c+h>a&&c<=N).map(c=>[c.sha,c])).values()];const A=new Set;for(const c of b){const I=E.filter(({sha:O})=>O.startsWith(c));if(I.length===1)A.add(I[0])}for(const{
sha:c,at:I,title:O}of A){const w=F.some(p=>c.startsWith(p));if(!w&&(H||E.filter(p=>p.title===O).length>1||!Y(i,O)))continue;const T=Math.max(I,a);if(Q(t.home,T))
continue;const g=e.findIndex(p=>p.sha===c&&p.root===u);if(g===-1)e.push({...r,shownBy:[r],root:u,startedIn:f,sha:c,madeAt:T,named:w});else e[g]={...e[g],shownBy:[
...e[g].shownBy,r],named:w||e[g].named}}}}return{found:e,unanswered:[...o.values()].includes(l)}}export{ut as logOfCommand,at as logOfFile,Bt as outsideCommits,yt as saidIn};
