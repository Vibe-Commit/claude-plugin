import{closeSync as U,fstatSync as X,openSync as z,readFileSync as Y,readSync as J,statSync as K}from"node:fs";import{basename as Q,dirname as V,isAbsolute as Z,
join as A}from"node:path";import{commandOf as tt,outputTextOf as nt}from"./codex_folders.js";import{invokesGitCommit as et}from"./commit_command.js";import{isMessageIn as ot}from"./commit_message.js";
import{isCopyOfDeleted as st}from"./deleted_copies.js";import{gitProbe as v}from"./git.js";import{isDeletedFromLocal as rt,isOlder as it}from"./locals_first.js";
import{usesLocalRoot as ft}from"./mode.js";import{onDisk as ct}from"./packed_sessions.js";import{recordsIn as at}from"./pending_bound.js";import{codexOriginalOf as mt,
COPIED_MS as ut}from"./typed_prompts.js";import{workTreeRootOf as F}from"./work_tree.js";const l=t=>t!==null&&typeof t==="object"&&!Array.isArray(t)?t:{};const E=t=>typeof t.
timestamp==="string"?Date.parse(t.timestamp):NaN;function G(t,n){for(const{record:o}of at(t,n,n+1))return o;return null}const lt=t=>typeof t==="string"?t:Array.
isArray(t)?t.map(n=>typeof n==="string"?n:l(n).text??"").join("\n"):"";const dt=t=>["stdout","stderr"].map(n=>l(t.toolUseResult)[n]).filter(n=>typeof n==="strin\
g").join("\n");function pt(t,n,o,e){if(t.forkedFrom!==void 0||t.requestSessionId!==void 0&&t.requestSessionId!==o||typeof t.cwd!=="string")return[];const s=i=>Array.
isArray(l(i.message).content)?l(i.message).content.map(l):[];const r=t.cwd;return s(t).flatMap(i=>{const{command:m}=l(i.input);const f=s(n).find(c=>c.type==="to\
ol_result"&&c.tool_use_id===i.id);if(i.type!=="tool_use"||i.name!=="Bash"||typeof m!=="string"||f===void 0||!et(m)||typeof e(m,r)!=="object")return[];return[{command:m,
cwd:r,output:lt(f.content),raw:dt(n),from:E(t),to:E(n)}]})}function gt(t,n,o){const e=tt(t,o);if(e===null||e.command===null||e.cwd===null)return[];const{command:s,
cwd:r}=e;if(t!==n)return[{command:s,cwd:r,output:nt(n)?.all??"",raw:"",from:E(t),to:E(n)}];const{item:i,started_at_ms:m,completed_at_ms:f}=l(t.payload);const{aggregated_output:c}=l(
i);return typeof c==="string"&&typeof m==="number"&&typeof f==="number"?[{command:s,cwd:r,output:c,raw:"",from:m,to:f}]:[]}function ht(t){const{birthtimeMs:n,ctimeMs:o}=K(
t);return n<o?Math.floor(n):-Infinity}function yt(t){const n=mt(t);if(n===null)return-Infinity;return Number.isFinite(n.at)?n.at+ut:Infinity}const I=1e3;const wt=8*
1024*1024;const R=1e3;const It=/^commit(?: \([^)]*\))?: (.*)$/;const W=(t,n,o)=>{const e=It.exec(o)?.[1];return e===void 0?[]:[{sha:t,at:Number(n)*I,title:e.trim()}]};
function Ot(t,n){const o=t.split("\n").slice(n?1:0).flatMap(e=>{const s=e.indexOf("	");const r=e.slice(0,s===-1?0:s).split(" ");const i=r.at(-2)??"";return/^\d+$/.
test(i)?[{sha:r[1],seconds:i,message:e.slice(s+1)}]:[]});return{since:n?Number(o[0]?.seconds??Infinity)*I:-Infinity,entries:o.flatMap(({sha:e,seconds:s,message:r})=>W(
e,s,r))}}function St(t){const n=t.split("\n").flatMap(o=>{const[,e,s,r]=/^([0-9a-f]{40,64})\tHEAD@\{(\d+)\}\t(.*)$/.exec(o)??[];return e===void 0?[]:[{sha:e,seconds:s,
message:r}]});return{since:n.length<R?-Infinity:Number(n.at(-1).seconds)*I,entries:n.flatMap(({sha:o,seconds:e,message:s})=>W(o,e,s))}}const d="silent";function Mt(t,n){
let o;try{o=z(n,"r")}catch(e){if(e.code!=="ENOENT")return d;const s=v(t,["reflog","show","--date=unix","--format=%H%x09%gd%x09%gs","-n",String(R),"HEAD"]);return s===
null?d:St(s)}try{const{size:e}=X(o);const s=Buffer.alloc(Math.min(e,wt));const r=J(o,s,0,s.length,e-s.length);return Ot(s.subarray(0,r).toString("utf8"),e>s.length)}catch{
return d}finally{U(o)}}function _t(t){const n=v(t,["rev-parse","--git-path","hooks","--git-path","logs/HEAD"]);if(n===null)return d;const[o,e,s]=n.split("\n");if(o===
void 0||e===void 0||o===""||e===""||s!=="")return null;const r=m=>Z(m)?m:A(t,m);const i=r(o);for(const m of[A(i,"post-commit"),...Q(i)==="_"?[A(V(i),"post-commi\
t")]:[]]){try{if(Y(m,"utf8").includes("vibecommit"))return null}catch(f){if(!["ENOENT","ENOTDIR"].includes(String(f.code)))return null}}return Mt(t,r(e))}const Nt=/^\[.*?\s([0-9a-f]{7,40})\]/gm;
const Et=/\b[0-9a-f]{7,64}\b/g;const T=7;const x=/nothing to commit|nothing added to commit|no changes added to commit|^(?:fatal|error): /m;function bt(t,n=""){
const[o,e]=[t,n].map(s=>[...s.matchAll(Nt)].map(r=>r[1]));return{ids:new Set(t.match(Et)),gits:o,services:[...o,...e],cameToNothing:x.test(t)||x.test(n)}}function P(t){
const n=new Map;for(const o of new Set(t)){const e=n.get(o.slice(0,T));if(e===void 0)n.set(o.slice(0,T),[o]);else e.push(o)}return o=>(n.get(o.slice(0,T))??[]).
some(e=>e.startsWith(o)||o.startsWith(e))}function At(t,{fileKey:n,path:o,callAt:e,resultAt:s}){try{const r=G(o,e);const i=s===e?r:G(o,s);if(r===null||i===null)
return[];if(!t.codex){const f=ht(ct(o));return pt(r,i,t.sessionId,t.shell).filter(({from:c})=>c>=f)}const m=yt(o);return gt(r,i,t.turnFolderAt(n,e)).filter(({from:f})=>f>
m)}catch{return[]}}function xt(t,n){if(n.length===0||ft(t.home)||rt(t.home,t.sessionId)||st(t.home,t.env,t.sessionId,t.transcriptPath))return{found:[],unanswered:false};
const o=new Map;const e=new Map;const s=[];const r=n.map(f=>At(t,f).flatMap(({command:c,cwd:g,output:b,raw:h,from:O,to:u})=>{const S=t.shell(c,g);const y=typeof S===
"object"?F(S.folder,o):null;return y===null||!(O<=u)?[]:[{command:c,cwd:g,from:O,to:u,root:y,isOwn:y===F(g,o),...bt(b,h)}]}));const i=r.flat().filter(({isOwn:f,
services:c})=>f&&c.length>0);const m=new Map([...new Set(i.map(({root:f})=>f))].map(f=>[f,P(i.filter(c=>c.root===f).flatMap(({services:c})=>c))]));for(const[f,c]of n.
entries()){for(const{command:g,cwd:b,from:h,to:O,root:u,isOwn:S,ids:y,gits:$,services:q,cameToNothing:D}of r[f]){const C=P($);const B=[...y].filter(a=>!(S&&m.get(
u)?.(a)===true)&&(!D||C(a)));if(B.length===0)continue;if(!e.has(u)){const a=t.isChosen(u);e.set(u,a===null?d:a?_t(u):null)}const M=e.get(u)??null;if(M===null||M===
d||M.since>h-I)continue;const H=[...new Map(M.entries.filter(({at:a})=>a+I>h&&a<=O).map(a=>[a.sha,a])).values()];const L=new Set;for(const a of B){const _=H.filter(
({sha:N})=>N.startsWith(a));if(_.length===1)L.add(_[0])}for(const{sha:a,at:_,title:N}of L){if(!C(a)&&(D||H.filter(p=>p.title===N).length>1||!ot(g,N)))continue;const j=Math.
max(_,h);if(it(t.home,j))continue;const k=q.some(p=>a.startsWith(p));const w=s.findIndex(p=>p.sha===a&&p.root===u);if(w===-1)s.push({...c,shownBy:[c],root:u,startedIn:b,
sha:a,madeAt:j,named:k});else s[w]={...s[w],shownBy:[...s[w].shownBy,c],named:k||s[w].named}}}}return{found:s,unanswered:[...e.values()].includes(d)}}export{St as logOfCommand,Ot as logOfFile,xt as outsideCommits,bt as saidIn};
