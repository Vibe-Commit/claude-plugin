import{closeSync as X,existsSync as F,mkdirSync as y,openSync as U,readdirSync as l,readFileSync as b,readSync as z,renameSync as C,rmSync as p,statSync as d}from"node:fs";
import{dirname as T,join as f}from"node:path";import{writeFileAtomic as S}from"./atomic_write.js";import{writtenSince as L}from"./firing.js";import{withMachineLock as Y}from"./machine_lock.js";
import{cloudFile as j,hasModeFile as H,machineDir as g,usesLocalRoot as P}from"./mode.js";import{commitObservedPath as m,commitOutboxDir as V,OUTBOX as h,outboxRoot as k,
stateDir as v}from"./paths.js";const O=14*24*60*60*1e3;const E=1e3;const ht=["no_key","shallow","partial_clone","merge","diff_failed","over_bytes","over_lines",
"over_time"];const K=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;const _=/^[0-9A-Za-z._-]{1,128}$/;function x(t,e){return _.test(e)?V(t,e):
null}function G(t){try{return l(t).length}catch{return 0}}const D=t=>[k(t),...H(t)?[f(g(t),"state",h)]:[]];const $=t=>P(t)?[k(t)]:D(t);function*w(t){for(const e of t){
for(const r of A(e))for(const n of A(f(e,r)))yield{root:e,identity:r,name:n}}}function A(t){try{return l(t)}catch{return[]}}function I(t,e,r=D(t)){let n=0;for(const{
root:s,identity:c,name:o}of w(r)){const i=f(s,c,o);try{if(e-d(i).mtimeMs>O){p(i,{force:true});n+=1}}catch{}}return n}function mt(t,e){const r=f(g(t),"state");let n=true;
const s=o=>["ENOENT","ENOTDIR"].includes(o.code??"");const c=o=>{try{return l(o)}catch(i){n&&=s(i);return[]}};for(const o of c(f(r,h))){for(const i of c(f(r,h,o))){
const u=f(r,h,o,i);try{if(Math.floor(d(u).mtimeMs)>e)continue;const a=f(r,j(h),o);y(a,{recursive:true,mode:448});C(u,f(a,i))}catch(a){n&&=s(a)&&!F(u)}}}return n}
function xt(t,e){const r=f(g(t),"state");I(t,e,[f(r,h),f(r,j(h))]);const n=f(r,"notices","_session-targets");try{for(const s of l(n)){const c=/^(.+)\.firings\.(?:jsonl|cursor)$/.
exec(s)?.[1];if(c===void 0)continue;const[o,i]=[f(n,`${c}.firings.jsonl`),f(n,`${c}.firings.cursor`)];const u=d(o,{throwIfNoEntry:false})?.mtimeMs;if(u!==void 0&&
e-u<=O)continue;for(const a of[f(n,`${c}.targets`),i,o])p(a,{force:true})}}catch{}}const Q=2e3;const Z=512*1024;const q=384*1024;function R(t){let e=t;for(;;){const r=`${JSON.
stringify({v:1,shas:e})}
`;if(Buffer.byteLength(r,"utf8")<=q||e.length<=1)return r;e=e.slice(Math.max(1,Math.ceil(e.length*.1)))}}function M(t,e){try{if(!_.test(e))return[];const r=m(t,
e);if(d(r).size>Z)return[];const n=JSON.parse(b(r,"utf8"));const s=n?.shas;if(!Array.isArray(s))return[];return s.flatMap(c=>{const o=c;return o!==null&&typeof o===
"object"&&typeof o.sha==="string"&&typeof o.repo==="string"&&Number.isSafeInteger(o.at)?[{sha:o.sha,repo:o.repo,at:o.at}]:[]})}catch{return[]}}function yt(t,e,r,n,s){
try{if(!_.test(e))return;const c=M(t,e).filter(i=>s-i.at<=O&&i.sha!==n);const o=[...c,{sha:n,repo:r,at:s}].slice(-Q);y(T(m(t,e)),{recursive:true,mode:448});S(m(
t,e),R(o),384)}catch{}}function Ot(t,e,r){return new Set(M(t,e).filter(n=>r-n.at<=O).map(n=>n.sha))}function B(t){try{return l(T(m(t,"x"))).filter(e=>e.endsWith(
".json")).map(e=>e.slice(0,-5))}catch{return[]}}function N(t,e,r){try{const n=M(t,e);const s=n.filter(c=>!r(c));if(s.length===n.length)return;if(s.length===0)p(
m(t,e),{force:true});else S(m(t,e),R(s),384)}catch{}}function tt(t,e,r,n){for(const s of n===void 0?B(t):[n]){N(t,s,c=>e.endsWith("/")?c.repo.startsWith(e)&&!r.
has(c.repo):c.repo===e)}}function St(t,e){for(const r of B(t))N(t,r,n=>e-n.at>O)}const et=100;function rt(t,e,r=1){try{if(!(r>=1))return;const n=f(v(t),"commit-\
observation-skips.json");Y(t,et,()=>{let s={};try{s=JSON.parse(b(n,"utf8"))}catch{s={}}s[e]=(typeof s[e]==="number"?s[e]:0)+Math.floor(r);y(v(t),{recursive:true,
mode:448});S(n,`${JSON.stringify(s)}
`,384)})}catch{}}function bt(t,e,r,n=Date.now()){try{const s=x(t,e);if(s===null||!K.test(r.id))return false;y(v(t),{recursive:true,mode:448});y(s,{recursive:true,
mode:448});I(t,n);if(G(s)>=E){rt(t,"outbox_full");return false}S(f(s,`${r.id}.json`),`${JSON.stringify(nt(r))}
${JSON.stringify(r)}
`,384);return true}catch{return false}}const J=8192;function nt(t){return{v:1,id:t.id,kind:t.kind,at:t.at,exp:t.exp,repo:t.repo,...t.consent===void 0?{}:{consent:t.
consent}}}function W(t,e){const r=U(t,"r");try{const n=Buffer.alloc(J);const s=z(r,n,0,J,0);const c=n.subarray(0,s).indexOf(10);if(c<0)throw new Error("shape");
const o=JSON.parse(n.subarray(0,c).toString("utf8"));if(o.v!==1||o.id!==e||typeof o.exp!=="number"||typeof o.at!=="number"||typeof o.repo!=="string"||o.kind!=="\
commit"&&o.kind!=="rewrite")throw new Error("shape");return{id:e,kind:o.kind,at:o.at,exp:o.exp,repo:o.repo,...typeof o.consent==="string"?{consent:o.consent}:{}}}finally{
X(r)}}function ot(t,e,r,n=E){const s=[];try{const c=x(t,e);if(c===null)return s;for(const o of l(c)){if(!o.endsWith(".json"))continue;const i=f(c,o);try{const u=W(
i,o.slice(0,-5));if(u.exp<=r){p(i,{force:true});continue}s.push({...u,path:i,bytes:d(i).size})}catch{try{if(r-d(i).mtimeMs>6e4)p(i,{force:true})}catch{}}}}catch{
return s}s.sort((c,o)=>c.at-o.at);return s.slice(0,n)}function st(t){let e;try{e=b(t.path,"utf8")}catch{return null}try{const r=JSON.parse(e.slice(e.indexOf("\n")+
1));if(r.v!==1||r.id!==t.id||r.repo!==t.repo)throw new Error("shape");return r}catch{ct([t.path]);return null}}function gt(t,e,r,n=E){const s=[];for(const c of ot(
t,e,r,n)){const o=st(c);if(o!==null)s.push({record:o,path:c.path})}return s}function vt(t,e){try{const r=x(t,e);return r===null?0:l(r).filter(n=>n.endsWith(".js\
on")).length}catch{return 0}}function Et(t,e,r){try{const n=x(t,e);if(n===null)return[];const s=l(n).filter(c=>c.endsWith(".json")).map(c=>f(n,c));return s.filter(
c=>L(d(c,{throwIfNoEntry:false})?.mtimeMs??0,r))}catch{return[]}}function _t(t,e){try{const r=x(t,e);return r!==null&&l(r).some(n=>n.endsWith(".json"))}catch{return false}}
function wt(t,e){try{const r=x(t,e);if(r===null)return null;const n=d(r);return`${n.mtimeMs}:${n.size}`}catch{return null}}function ct(t){for(const e of t){try{
p(e,{force:true})}catch{}}}function Mt(t,e,r=new Set,n){let s=0;for(const{root:c,identity:o,name:i}of w($(t))){if(n!==void 0&&o!==n)continue;const u=f(c,o,i);try{
const a=W(u,i.slice(0,-5)).repo;if(e.endsWith("/")?a.startsWith(e)&&!r.has(a):a===e){p(u,{force:true});s+=1}}catch{}}tt(t,e,r,n);return s}function Nt(t,e,r){let n=0;
const s=new Map;const c=o=>{let i=s.get(o);if(i===void 0){i=r(o);s.set(o,i)}return i};for(const{root:o,identity:i,name:u}of w($(t))){if(i!==e||!u.endsWith(".jso\
n"))continue;const a=f(o,i,u);try{if(c(W(a,u.slice(0,-5)).repo)){p(a,{force:true});n+=1}}catch{}}N(t,e,o=>c(o.repo));return n}export{Q as OBSERVED_MAX,E as OUTBOX_MAX_RECORDS,O as OUTBOX_TTL_MS,ht as SKIP_REASONS,bt as appendObservation,Mt as clearOutboxFor,Nt as clearOutboxWhere,mt as hideOutbox,
rt as noteObservationSkipped,yt as noteObservedSha,Ot as observedShas,_t as outboxHasWork,wt as outboxStamp,vt as outboxWaiting,Et as outboxWrittenSince,xt as purgeCloudQueue,
I as purgeExpired,St as purgeObservedExpired,gt as readOutbox,ot as readOutboxIndex,st as readOutboxRecord,ct as removeObservations};
