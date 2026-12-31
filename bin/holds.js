import{readFileSync as H}from"node:fs";import{writeFileAtomic as M}from"./atomic_write.js";import{accountGrants as x,isLocalSlug as R,normalizeSlug as m,ownerOfSlug as g,
readAccountState as _,writeAccountState as y}from"./consent.js";import{canNote as v,offTimes as I}from"./off_times.js";import{savedAccountPath as K}from"./paths.js";
import{backoffMs as Y}from"./policy.js";import{listTargetRecords as F}from"./session_targets.js";import{loadSessionState as G}from"./state.js";import{scaledMs as b}from"./timer_scale.js";
const tt="repository_not_granted";const N=15*6e4;const J=3e4;const P=60*6e4;const O=t=>Date.parse(t.account?.synced_at??"")||0;const p=(t,e)=>t<=e+1e3?t:0;function et(t,e,n){
const o=_(t);const s=o.held?.[m(e)];if(s===void 0||s.open===true)return false;return!((o.failed??0)>0&&n-Math.max(p(s.at,n),p(O(o),n))>=P)}const T=t=>Object.entries(
t.held??{}).flatMap(([e,{open:n}])=>n===true?[]:[e]);const nt=t=>T(_(t));function ot(t,e,n,o){try{const s=I(t,e,n).at(-1);return s?.to===null?p(s.from,o)||null:
null}catch{return null}}function W(t){const e=new Map;for(const{record:{sessionId:n,targets:o}}of F(t)){for(const{slug:s,ledgerKey:r,commonDir:l}of o){const u=Object.
values(G(t,{repoKey:r,sessionId:n}).files).map(({lastSentAt:d})=>d);const{at:c,clones:i}=e.get(m(s))??{at:0,clones:[]};e.set(m(s),{at:Math.max(c,...u),clones:l===
null||i.includes(l)?i:[...i,l]})}}return e}const k=t=>new Map([...W(t)].map(([e,{at:n}])=>[e,n]));function w(t,e,n,o){const{account:s,lost:r={}}=t;const l=s!==null&&
x(s,e)&&!s.excluded.includes(e);const u=l?O(t):Math.max(r[e]??0,r[`${g(e)}/`]??0);return Math.max(p(u,o),p(n.get(e)??0,o))}function j(t,e){try{const n=_(t);const o=e(
n);if(o!==null)y(t,{...n,...o[0]},o[1])}catch{}}function st(t,e,n){const o=m(e);const s=k(t);j(t,r=>{const{held:l={}}=r;const u=l[o]?.open===true||l[o]?.again===
true;const c=w(r,o,s,n);const i=r.account!==null&&x(r.account,o)||[o,`${g(o)}/`].some(d=>r.lost?.[d]!==void 0)||(s.get(o)??0)>0;return[{held:{...l,[o]:{at:n,...u?
{again:true}:{},...c===0&&!i?{never:true}:{}}}},c||n]})}function rt(t,e,n){const o=m(e);if(o===""||R(o))return;const s=k(t);j(t,r=>r.refused.includes(o)?null:[{
refused:[...r.refused,o]},w(r,o,s,n)||n])}function ct(t,e){const n=m(e);j(t,({held:o={},lost:s={},account:r})=>{const[{[n]:l,...u},{[n]:c,...i}]=[o,s];const d=r!==
null&&s[`${g(n)}/`]!==void 0&&!r.repos.includes(n);if((l??c)===void 0&&!d)return null;return[{held:u,lost:i,...c===void 0&&!d?{}:{account:{...r,repos:[...r.repos,
n]}}}]})}const E=({account:t,refused:e,held:n={},lost:o={}})=>[...e,...t?.excluded??[],...Object.keys(n).filter(s=>n[s].open!==true),...Object.keys(o)];function at(t,e,n,o){
const s=E(n);if(E(e).some(a=>!s.includes(a))&&!v(t))throw new Error("the times when it was off can't be noted");const[r,{lost:l={},account:u}]=[new Set([...e.refused,
...e.account?.excluded??[]]),e];const c=(n.account?.excluded??[]).map(m).filter(a=>!r.has(a));const i=Object.entries(n.lost??{}).filter(([a])=>l[a]===void 0);const d=c.
length+i.length===0?new Map:k(t);const L=a=>[...d.keys()].filter(f=>`${g(f)}/`===a&&u?.repos.includes(f)!==true);const S=new Map;const A=(...a)=>{const f=Math.max(
...a.map(D=>w(e,D,d,o)))||o;return S.get(f)??S.set(f,{refused:[],lost:{}}).get(f)};for(const a of c)A(a).refused.push(a);for(const[a,f]of i)A(a,...L(a)).lost[a]=
f;const $=(n.account?.repos??[]).filter(a=>l[a]===void 0&&l[`${g(a)}/`]===void 0);let h={...e,lost:l,account:u&&{...u,repos:[...u.repos,...$]}};for(const[a,f]of S)
y(t,h={...h,refused:[...h.refused,...f.refused],lost:{...h.lost,...f.lost}},a);y(t,n)}function lt(t){try{const e=K(t);const{held:n,...o}=JSON.parse(H(e,"utf8"));
if(n!==void 0)M(e,`${JSON.stringify(o,null,2)}
`,384)}catch{}}function it(t,e,n){const{held:o={},lost:s={},account:r}=t;const l=Object.fromEntries([...(r?.owners??[]).map(c=>`${c}/`),...r?.repos??[]].map(c=>[
c,O(t)]));const u=(c,i)=>!e.excluded.includes(c)&&x(e,c)&&(i.again!==true||n-p(i.at,n)>=b(N));return{held:Object.fromEntries(Object.entries(o).map(([c,i])=>[c,u(
c,i)?{...i,open:true}:i])),lost:Object.fromEntries(Object.entries({...s,...l}).filter(([c])=>!x(e,c)))}}function ut(t,e){if(T(t).length===0)return false;const n=e-
Math.max(p(Date.parse(t.last_get_at??"")||0,e),p(O(t),e));const o=(t.failed??0)>0?Y(t.failed,()=>.5):t.stale?J:N;return n>=b(o)}export{N as HELD_ASK_MS,tt as REPOSITORY_NOT_GRANTED,it as afterList,lt as dropHolds,ut as heldListIsDue,nt as heldNames,ot as heldSince,et as isHeld,rt as noteNo,
st as noteRefusal,ct as noteTaken,at as saveList,W as takenFrom};
