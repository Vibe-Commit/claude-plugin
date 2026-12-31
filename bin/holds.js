import{readFileSync as _}from"node:fs";import{writeFileAtomic as x}from"./atomic_write.js";import{accountGrants as S,normalizeSlug as i,readAccountState as s,writeAccountState as g}from"./consent.js";
import{savedAccountPath as A}from"./paths.js";import{backoffMs as O}from"./policy.js";import{scaledMs as u}from"./timer_scale.js";const Y="repository_not_grante\
d";const f=15*6e4;const N=3e4;const y=60*6e4;const d=t=>Date.parse(t.account?.synced_at??"")||0;const a=(t,e)=>t<=e+1e3?t:0;function j(t,e,n){const r=s(t);const o=r.
held?.[i(e)];if(o===void 0||o.open===true)return false;return!((r.failed??0)>0&&n-Math.max(a(o.at,n),a(d(r),n))>=y)}const l=t=>Object.entries(t.held??{}).flatMap(
([e,{open:n}])=>n===true?[]:[e]);const H=t=>l(s(t));function L(t,e,n){const r=s(t).held?.[i(e)];return r===void 0||r.open===true?null:a(r.since,n)||null}function p(t,e){
try{const n=s(t);const r=e(n.held??{});if(r!==null)g(t,{...n,held:r})}catch{}}function F(t,e,n){p(t,r=>{const o=i(e);const c=r[o];const m=c?.open===true||c?.again===
true;const h=c===void 0||c.open===true?0:a(c.since,n);return{...r,[o]:{since:h||n,at:n,...m?{again:true}:{}}}})}function G(t,e){p(t,n=>{const{[i(e)]:r,...o}=n;return r===
void 0?null:o})}function I(t){try{const e=A(t);const{held:n,...r}=JSON.parse(_(e,"utf8"));if(n!==void 0)x(e,`${JSON.stringify(r,null,2)}
`,384)}catch{}}function J({held:t={}},e,n){const r=(o,c)=>!e.excluded.includes(o)&&S(e,o)&&(c.again!==true||n-a(c.at,n)>=u(f));return{held:Object.fromEntries(Object.
entries(t).map(([o,c])=>[o,r(o,c)?{...c,open:true}:c]))}}function P(t,e){if(l(t).length===0)return false;const n=e-Math.max(a(Date.parse(t.last_get_at??"")||0,e),
a(d(t),e));const r=(t.failed??0)>0?O(t.failed,()=>.5):t.stale?N:f;return n>=u(r)}export{f as HELD_ASK_MS,Y as REPOSITORY_NOT_GRANTED,J as afterList,I as dropHolds,P as heldListIsDue,H as heldNames,L as heldSince,j as isHeld,F as noteRefusal,
G as noteTaken};
