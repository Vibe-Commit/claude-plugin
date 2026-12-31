import{closeSync as G,fstatSync as x,openSync as R,readFileSync as W,readSync as v,statSync as P}from"node:fs";import{basename as $,dirname as q,isAbsolute as z,
join as N}from"node:path";import{commandOf as X,outputTextOf as U}from"./codex_folders.js";import{invokesGitCommit as Y}from"./commit_command.js";import{isMessageIn as J}from"./commit_message.js";
import{isCopyOfDeleted as K}from"./deleted_copies.js";import{gitProbe as D}from"./git.js";import{isDeletedFromLocal as Q,isOlder as V}from"./locals_first.js";import{
usesLocalRoot as Z}from"./mode.js";import{onDisk as tt}from"./packed_sessions.js";import{recordsIn as C}from"./pending_bound.js";import{COPIED_MS as nt}from"./typed_prompts.js";
import{workTreeRootOf as k}from"./work_tree.js";const d=t=>t!==null&&typeof t==="object"&&!Array.isArray(t)?t:{};const w=t=>typeof t.timestamp==="string"?Date.parse(
t.timestamp):NaN;function B(t,e){for(const{record:s}of C(t,e,e+1))return s;return null}const ot=t=>typeof t==="string"?t:Array.isArray(t)?t.map(e=>d(e).text??"").
join("\n"):"";function et(t,e,s,n){if(t.forkedFrom!==void 0||t.requestSessionId!==void 0&&t.requestSessionId!==s||typeof t.cwd!=="string")return[];const o=i=>Array.
isArray(d(i.message).content)?d(i.message).content.map(d):[];const r=t.cwd;return o(t).flatMap(i=>{const{command:f}=d(i.input);const m=o(e).find(a=>a.type==="to\
ol_result"&&a.tool_use_id===i.id);if(i.type!=="tool_use"||i.name!=="Bash"||typeof f!=="string"||m===void 0||!Y(f)||typeof n(f,r)!=="object")return[];return[{command:f,
cwd:r,output:ot(m.content),from:w(t),to:w(e)}]})}function st(t,e,s){const n=X(t,s);if(n===null||n.command===null||n.cwd===null)return[];const{command:o,cwd:r}=n;
if(t!==e)return[{command:o,cwd:r,output:U(e)?.all??"",from:w(t),to:w(e)}];const{item:i,started_at_ms:f,completed_at_ms:m}=d(t.payload);const{aggregated_output:a}=d(
i);return typeof a==="string"&&typeof f==="number"&&typeof m==="number"?[{command:o,cwd:r,output:a,from:f,to:m}]:[]}function rt(t){const{birthtimeMs:e,ctimeMs:s}=P(
t);return e<s?Math.floor(e):-Infinity}function it(t){const[e]=C(t,0,1,/"forked_from_id"/);const{forked_from_id:s,timestamp:n}=d(e?.record.payload);if(typeof s!==
"string")return-Infinity;const o=Date.parse(String(n));return Number.isFinite(o)?o+nt:Infinity}const h=1e3;const ft=8*1024*1024;const L=1e3;const ct=/^commit(?: \([^)]*\))?: (.*)$/;
const F=(t,e,s)=>{const n=ct.exec(s)?.[1];return n===void 0?[]:[{sha:t,at:Number(e)*h,title:n.trim()}]};function mt(t,e){const s=t.split("\n").slice(e?1:0).flatMap(
n=>{const o=n.indexOf("	");const r=n.slice(0,o===-1?0:o).split(" ");const i=r.at(-2)??"";return/^\d+$/.test(i)?[{sha:r[1],seconds:i,message:n.slice(o+1)}]:[]});
return{since:e?Number(s[0]?.seconds??Infinity)*h:-Infinity,entries:s.flatMap(({sha:n,seconds:o,message:r})=>F(n,o,r))}}function at(t){const e=t.split("\n").flatMap(
s=>{const[,n,o,r]=/^([0-9a-f]{40,64})\tHEAD@\{(\d+)\}\t(.*)$/.exec(s)??[];return n===void 0?[]:[{sha:n,seconds:o,message:r}]});return{since:e.length<L?-Infinity:
Number(e.at(-1).seconds)*h,entries:e.flatMap(({sha:s,seconds:n,message:o})=>F(s,n,o))}}const l="silent";function ut(t,e){let s;try{s=R(e,"r")}catch(n){if(n.code!==
"ENOENT")return l;const o=D(t,["reflog","show","--date=unix","--format=%H%x09%gd%x09%gs","-n",String(L),"HEAD"]);return o===null?l:at(o)}try{const{size:n}=x(s);
const o=Buffer.alloc(Math.min(n,ft));const r=v(s,o,0,o.length,n-o.length);return mt(o.subarray(0,r).toString("utf8"),n>o.length)}catch{return l}finally{G(s)}}function dt(t){
const e=D(t,["rev-parse","--git-path","hooks","--git-path","logs/HEAD"]);if(e===null)return l;const[s,n,o]=e.split("\n");if(s===void 0||n===void 0||s===""||n===
""||o!=="")return null;const r=f=>z(f)?f:N(t,f);const i=r(s);for(const f of[N(i,"post-commit"),...$(i)==="_"?[N(q(i),"post-commit")]:[]]){try{if(W(f,"utf8").includes(
"vibecommit"))return null}catch(m){if(!["ENOENT","ENOTDIR"].includes(String(m.code)))return null}}return ut(t,r(n))}const lt=/^\[.*?\s([0-9a-f]{7,40})\]/gm;const pt=/\b[0-9a-f]{7,64}\b/g;
const gt=/nothing to commit|nothing added to commit|no changes added to commit|^(?:fatal|error): /m;const ht=t=>({ids:new Set(t.match(pt)),gits:[...t.matchAll(lt)].
map(e=>e[1]),cameToNothing:gt.test(t)});function yt(t,{fileKey:e,path:s,callAt:n,resultAt:o}){try{const r=B(s,n);const i=o===n?r:B(s,o);if(r===null||i===null)return[];
if(!t.codex){const m=rt(tt(s));return et(r,i,t.sessionId,t.shell).filter(({from:a})=>a>=m)}const f=it(s);return st(r,i,t.turnFolderAt(e,n)).filter(({from:m})=>m>
f)}catch{return[]}}function kt(t,e){if(e.length===0||Z(t.home)||Q(t.home,t.sessionId)||K(t.home,t.env,t.sessionId,t.transcriptPath))return{found:[],unanswered:false};
const s=new Map;const n=new Map;const o=[];for(const r of e){for(const{command:i,cwd:f,output:m,from:a,to:O}of yt(t,r)){const S=t.shell(i,f);const u=typeof S===
"object"?k(S.folder,s):null;if(u===null||u===k(f,s)||!(a<=O))continue;const{ids:b,gits:H,cameToNothing:j}=ht(m);if(b.size===0)continue;if(!n.has(u)){const c=t.isChosen(
u);n.set(u,c===null?l:c?dt(u):null)}const y=n.get(u)??null;if(y===null||y===l||y.since>a-h)continue;const E=[...new Map(y.entries.filter(({at:c})=>c+h>a&&c<=O).
map(c=>[c.sha,c])).values()];const A=new Set;for(const c of b){const I=E.filter(({sha:_})=>_.startsWith(c));if(I.length===1)A.add(I[0])}for(const{sha:c,at:I,title:_}of A){
const M=H.some(p=>c.startsWith(p));if(!M&&(j||E.filter(p=>p.title===_).length>1||!J(i,_)))continue;const T=Math.max(I,a);if(V(t.home,T))continue;const g=o.findIndex(
p=>p.sha===c&&p.root===u);if(g===-1)o.push({...r,shownBy:[r],root:u,startedIn:f,sha:c,madeAt:T,named:M});else o[g]={...o[g],shownBy:[...o[g].shownBy,r],named:M||
o[g].named}}}}return{found:o,unanswered:[...n.values()].includes(l)}}export{at as logOfCommand,mt as logOfFile,kt as outsideCommits,ht as saidIn};
