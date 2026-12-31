import{appendFileSync as j,readdirSync as v,readFileSync as y,renameSync as N,rmSync as x,statSync as E}from"node:fs";import{join as o}from"node:path";import{appendEvents as L,
sumRun as R}from"./event_tally.js";import{repoSessionsDir as g}from"./paths.js";const _=7*24*36e5;const $=50;const B=36e5;const T=".pending.jsonl";const D=/^(.+\.pending\.jsonl)\.expired-(\d+)$/;
const b="pruned-pending.tally";const a=e=>e.split("\n").filter(n=>n.trim()!=="");function F(e,n,t){if(!(t-n>_))return false;for(const r of a(e)){let i;try{i=JSON.
parse(r)}catch{continue}const l=i!==null&&typeof i==="object"?i.observedAt:void 0;if(typeof l==="number"&&Number.isFinite(l)&&!(t-l>_))return false}return true}
function G(e,n){try{return F(y(e,"utf8"),E(e).mtimeMs,n)}catch{return false}}function O(e){try{const n=JSON.parse(e).sha;return typeof n==="string"?n:null}catch{
return null}}function M(e,n,t){let r=null;try{r=y(n,"utf8")}catch{}if(r===null){N(e,n);return}const i=new Set(a(r).map(O));for(const l of a(t))if(!i.has(O(l)))j(
n,`${l}
`);x(e,{force:true})}function P(e,n,t){let r;let i;try{r=y(e,"utf8");i=E(e).mtimeMs}catch{return 0}if(!F(r,i,t)){M(e,n,r);return 0}x(e,{force:true});return a(r).
length}function H(e,n,t,r={},i=()=>false){let l=0;let s=0;try{const c=g(e,n);if(c===null)return{files:l,lines:s};const I=v(c).sort();let p=$;for(const u of I){if(p<=
0)break;try{const d=D.exec(u);if(d!==null){if(t-Number(d[2])<=B)continue;p-=1;const h=P(o(c,u),o(c,d[1]),t);if(h>0){l+=1;s+=h}continue}if(!u.endsWith(T))continue;
const f=o(c,u);if(!G(f,t)||i(u.slice(0,-T.length)))continue;p-=1;const m=`${f}.expired-${t}`;N(f,m);r.afterRename?.(m,f);const S=P(m,f,t);if(S>0){l+=1;s+=S}}catch{}}
if(l>0||s>0)k(c,l,s,t)}catch{}return{files:l,lines:s}}const A={reasons:new Set(["files","lines"]),legacy:e=>{if(!(Number.isSafeInteger(e.files)&&Number.isSafeInteger(
e.lines)&&typeof e.at==="number"&&Number.isFinite(e.at)))return null;return[{r:"files",n:e.files,at:e.at},{r:"lines",n:e.lines,at:e.at}].filter(n=>n.n>0)}};function k(e,n,t,r){
try{L(o(e,b),A,[{r:"files",n},{r:"lines",n:t}],r)}catch{}}function W(e,n,t){const r=g(e,n);if(r===null)return null;const i=R(o(r,b),A,t);if(i===null||i.files===
0&&i.lines===0)return null;return{files:i.files,lines:i.lines}}export{_ as PENDING_TTL_MS,$ as PRUNE_MAX_FILES,B as TOMBSTONE_GRACE_MS,F as pendingExpired,G as pendingFileExpired,H as pruneOrphanPending,W as readPruneTally,
k as recordPruneTally};
