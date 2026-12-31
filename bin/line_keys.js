import{createHash as M}from"node:crypto";import{chmodSync as h,closeSync as j,constants as k,existsSync as N,lstatSync as J,mkdirSync as g,openSync as T,readSync as F,
readdirSync as w,rmSync as p,statSync as x,fstatSync as P,utimesSync as z}from"node:fs";import{join as _}from"node:path";import{writeFileAtomic as m}from"./atomic_write.js";
import{normalizeSlug as u,ownerOfSlug as Y}from"./consent.js";import{withMachineLock as B,withMachineLockOrProceed as H}from"./machine_lock.js";import{modeAt as R}from"./mode.js";
import{allowedSlugs as U,slugConsent as X}from"./slug_consent.js";import{checkoutKeyOf as C,keyBytes as W}from"./line_tags.js";import{checkoutKeySentDir as A,lineKeysDir as f,
lineKeysPath as v,lineKeysWantedPath as a,rootDir as Z}from"./paths.js";import{physicalPath as q}from"./physical_path.js";import{ingestUrl as G}from"./post.js";
import{uploadIdentity as Q}from"./upload_account.js";const V=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;const S=/^[0-9A-Za-z._-]{1,128}$/;
const ee=100;const L=256*1024;function Ne(t,e){const r=G(e);return r===null?null:Q(t,{url:r,env:e})}function D(t){if(t===null||typeof t!=="object"||Array.isArray(
t))return null;const e=t;if(typeof e.repo!=="string"||typeof e.scope!=="string"||typeof e.key!=="string")return null;if(typeof e.v!=="number"||!Number.isSafeInteger(
e.v)||e.v<1)return null;const r=u(e.repo);if(r===""||!V.test(e.scope)||W(e.key)===null)return null;return{repo:r,scope:e.scope,v:e.v,key:e.key}}function xe(t){if(t===
null||typeof t!=="object"||Array.isArray(t))return void 0;const e=t;if(!Array.isArray(e.line_keys))return void 0;const r=[];for(const o of e.line_keys.slice(0,ee)){
const s=D(o);if(s!==null&&!r.some(c=>c.repo===s.repo))r.push(s)}const n=typeof e.line_keys_omitted==="number"&&Number.isSafeInteger(e.line_keys_omitted)&&e.line_keys_omitted>
0?e.line_keys_omitted:0;return{keys:r,omitted:n}}function E(t,e){try{for(const o of[Z(t),f(t)])if((x(o).mode&63)!==0)return null;const r=J(e);if(!r.isFile()||(r.
mode&63)!==0||r.size>L)return null;const n=T(e,k.O_RDONLY|k.O_NOFOLLOW|k.O_NONBLOCK);try{const o=P(n);if(!o.isFile()||o.ino!==r.ino||o.size>L)return null;const s=Buffer.
alloc(o.size);let c=0;while(c<s.length){const i=F(n,s,c,s.length-c,c);if(i===0)break;c+=i}return s.subarray(0,c).toString("utf8")}finally{j(n)}}catch{return null}}
function K(t,e){try{if(!S.test(e))return[];const r=E(t,v(t,e));if(r===null)return[];const n=JSON.parse(r);if(n===null||typeof n!=="object"||!Array.isArray(n.keys))
return[];const o=[];for(const s of n.keys){const c=D(s);if(c!==null&&!o.some(i=>i.repo===c.repo))o.push(c)}return o}catch{return[]}}function te(t,e,r){const n=u(
r);if(n==="")return null;return K(t,e).find(o=>o.repo===n)??null}function $(t,e,r){const n=v(t,e);if(r.length===0){p(n,{force:true});return}g(f(t),{recursive:true,
mode:448});h(f(t),448);m(n,`${JSON.stringify({v:1,keys:r})}
`,384);h(n,384)}const re=(t,e)=>!t.excluded.includes(e)&&(t.repos.includes(e)||t.owners.includes(Y(e)));function We(t,e,r,n,o){try{if(!S.test(e))return false;const s=K(
t,e);const c=new Set(n.map(u));const i=new Set(r.keys.map(d=>d.repo));const l=s.filter(d=>!i.has(d.repo)&&!c.has(d.repo)&&(o===void 0||R(t)==="local"||re(o,d.repo)));
const O=[...r.keys,...l];if(JSON.stringify(O)===JSON.stringify(s))return false;$(t,e,O);return true}catch{return false}}function ne(t,e,r,n=new Set){try{if(!S.test(
e))return;const o=u(r);const s=i=>o.endsWith("/")?i.repo.startsWith(o)&&!n.has(i.repo):i.repo===o;const c=K(t,e);if(c.some(s))$(t,e,c.filter(i=>!s(i)))}catch{}}
function oe(t){try{return w(f(t)).filter(e=>e.endsWith(".json")&&!e.endsWith(".wanted.json")).map(e=>e.slice(0,-5))}catch{return[]}}function se(t){try{return w(
f(t)).filter(e=>e.endsWith(".wanted.json")).map(e=>e.slice(0,-".wanted.json".length))}catch{return[]}}function ce(t,e,r,n){try{const o=u(r);const s=l=>o.endsWith(
"/")?l.startsWith(o)&&!n.has(l):l===o;const c=y(t,e);const i=c.filter(l=>!s(l));if(i.length===c.length)return;if(i.length===0)p(a(t,e),{force:true});else m(a(t,
e),`${JSON.stringify(i)}
`,384)}catch{}}function ve(t,e,r=new Set){for(const n of oe(t))ne(t,n,e,r);for(const n of se(t))ce(t,n,e,r)}function Le(t){try{p(f(t),{recursive:true,force:true})}catch{}}
const b=16;function y(t,e){try{if(!S.test(e))return[];const r=E(t,a(t,e));if(r===null)return[];const n=JSON.parse(r);return Array.isArray(n)?n.filter(o=>typeof o===
"string").map(u).filter(o=>o!=="").slice(0,b):[]}catch{return[]}}function De(t,e){try{return U(t,y(t,e))}catch{return[]}}const ie=150;function Ee(t,e,r){try{if(!S.
test(e))return false;const n=u(r);if(n==="")return false;const o=B(t,ie,()=>{const s=y(t,e);if(s.includes(n)||s.length>=b)return false;I(t,e,[...s,n]);return true});
return o.kind==="ran"&&o.value}catch{return false}}function $e(t,e){try{const r=X(t);const n=y(t,e);const o=new Map(n.map(s=>[s,r(s)]));if(![...o.values()].includes(
false))return;H(t,1e3,()=>{const s=y(t,e);const c=s.filter(i=>o.get(i)!==false);if(c.length!==s.length)I(t,e,c)})}catch{}}function I(t,e,r){if(r.length===0){p(a(
t,e),{force:true});return}g(f(t),{recursive:true,mode:448});h(f(t),448);m(a(t,e),`${JSON.stringify(r)}
`,384)}function be(t,e,r){try{const n=new Set(r.map(u));const o=y(t,e).filter(s=>!n.has(s));if(o.length===0)p(a(t,e),{force:true});else m(a(t,e),`${JSON.stringify(
o)}
`,384)}catch{}}function ue(t,e,r){try{if(r.kind!=="repo"||r.multi===true||r.worktrees.length!==1)return null;const n=te(t,e,r.slug);const o=n===null?null:W(n.key);
if(n===null||o===null)return null;const s=r.worktrees[0];return`${n.v}.${C(o,q(s)??s)}`}catch{return null}}const fe=30;function le(t,e,r,n){const o=M("sha256").
update(`${e}\0${r}\0${u(n)}`).digest("hex").slice(0,32);return _(A(t),o)}function ae(t,e){try{const r=A(t);for(const n of w(r)){try{if(e-x(_(r,n)).mtimeMs>fe*864e5)
p(_(r,n),{force:true})}catch{}}}catch{}}function Ie(t,e,r,n,o=Date.now()){try{const s=le(t,e,r,n.slug);const c=ue(t,e,n);if(c!==null){if(!N(s)){g(A(t),{recursive:true,
mode:448});m(s,"",384);ae(t,o)}else{const i=new Date(o);z(s,i,i)}return c}return N(s)?"none":null}catch{return null}}export{We as applyLineKeys,ue as checkoutKeyHeader,Ie as checkoutKeyHeaderFor,Le as clearAllLineKeys,be as clearKeysWanted,ne as dropLineKey,ve as dropLineKeyEverywhere,
Ne as identityOfEnv,te as lineKeyFor,Ee as noteKeyWanted,xe as parseLineKeys,$e as pruneWanted,y as readKeysWanted,K as readLineKeys,De as wantedNow};
