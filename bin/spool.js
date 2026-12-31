import{accessSync as dt,appendFileSync as A,chmodSync as g,constants as pt,existsSync as C,mkdirSync as _,readdirSync as W,readFileSync as m,renameSync as Q,rmSync as P,
statSync as Z,writeFileSync as $}from"node:fs";import{dirname as S,join as x}from"node:path";import{keepsPendingLine as ht}from"./pending_bound.js";import{repoKeyNotePath as mt,
repoSessionsDir as G,sessionFileStem as yt,sessionStatePath as E,stateDir as tt}from"./paths.js";import{writeFileAtomic as M}from"./atomic_write.js";import{recordDropped as D}from"./dropped_tally.js";
import{liveAtOf as gt,readLiveStamp as St}from"./firing.js";import{claimPath as _t}from"./hooks/fire_lock.js";const vt=32;const Yt=100;const X=30*60*1e3;function I(t,n){
const e=E(t,n);if(e===null)return null;return e.replace(/\.json$/,".spool.jsonl")}function O(t,n){const e=mt(t,n);if(e===null||C(e))return;try{_(S(e),{recursive:true,
mode:448});M(e,`${n}
`,384)}catch{}}function qt(t,n,e){const r=I(t,n);if(r===null)return false;try{_(S(r),{recursive:true,mode:448});O(t,n.repoKey);w(r,()=>{A(r,`${JSON.stringify(e)}\

`,{mode:384});g(r,384)});return true}catch{return false}}function Qt(t,n,e){const r=I(t,n);if(r===null)return false;try{_(S(r),{recursive:true,mode:448});O(t,n.
repoKey);w(r,()=>{const s=J(r);const o=new Set(s.flatMap(c=>b(c)?.sha??[]));const i=e.filter(({sha:c})=>!o.has(c)).map(c=>JSON.stringify(c));if(i.length>0)M(r,[
...i,...s].map(c=>`${c}
`).join(""),384)});return true}catch{return false}}function Zt(t,n,e){const r=I(t,n);if(r===null)return"unwritten";let s;try{_(S(r),{recursive:true,mode:448});s=
ut(r)}catch{return"unwritten"}if(s===null)return"busy";try{const o=ft(t,n,e,{});return e.every(({sha:i})=>o.has(i))?"written":"unwritten"}finally{s.release()}}function te(t,n,e){
const r=new Set(e);let s=[];try{s=r.size===0?[]:W(x(tt(t),"sessions"))}catch{}for(const o of s){for(const i of["spool","pending"]){const c=x(tt(t),"sessions",o,
`${yt(n)}.${i}.jsonl`);try{if(!C(c))continue;w(c,()=>{const u=J(c);const a=u.filter(l=>!r.has(b(l)?.sha??""));if(a.length<u.length)M(c,a.map(l=>`${l}
`).join(""),384)})}catch{}}}}function ee(t,n){const e=I(t,n);if(e===null)return[];let r;try{r=m(e,"utf8")}catch{return[]}const s=[];for(const o of r.split("\n")){
if(o.trim()==="")continue;const i=b(o);if(i!==null)s.push(i)}return s}function B(t,n,e){const r=t.split("\n").filter(i=>i.trim()!=="");let s=0;let o=0;while(o<r.
length&&s<n){if(e(r[o]))s+=1;o+=1}return{consumed:r.slice(0,o),rest:r.slice(o)}}const H=t=>b(t)!==null;function ne(t,n=Infinity){let e=0;for(const r of t.split(
"\n"))if(r.trim()!==""&&H(r))e+=1;return Math.min(e,n)}function z(t,n,e){const r=new Map;const s=o=>void r.set(o,(r.get(o)??0)+1);for(const o of e){const i=b(o);
if(i===null)s("torn");else if(!F.includes(i.attribution))s(bt(i.attribution))}for(const[o,i]of r)D(t,n,o,i)}const bt=t=>t==="recency_heuristic"?"held_ambiguous":
"held_unmatched";function re(t,n,e){const r=I(t,n);if(r===null||e<=0)return false;try{w(r,()=>{const{consumed:s,rest:o}=B(m(r,"utf8"),e,H);z(t,n.repoKey,s);$(r,
o.map(i=>`${i}
`).join(""),{mode:384});g(r,384)});return true}catch{return false}}function se(t,n,e,r){const s=I(t,n);if(s===null||e<=0)return false;try{w(s,()=>{const{consumed:o,
rest:i}=B(m(s,"utf8"),e,H);const c=o.filter(u=>{const a=b(u);return a!==null&&F.includes(a.attribution)&&r.has(a.sha)});z(t,n.repoKey,o);$(s,[...c,...i].map(u=>`${u}\

`).join(""),{mode:384});g(s,384)});return true}catch{return false}}function oe(t,n,e,r){const s=I(t,n);if(s===null||e.size===0)return false;try{w(s,()=>{const o=m(
s,"utf8").split("\n").filter(l=>l.trim()!=="");const i=Math.max(...e);const c=[];const u=[];let a=0;for(const l of o){const f=b(l);if(f===null){if(a<=i){u.push(
l);continue}c.push(l);continue}const p=e.has(a);a+=1;if(!p){c.push(l);continue}if(F.includes(f.attribution)&&r.has(f.sha))c.push(l);else u.push(l)}z(t,n.repoKey,
u);$(s,c.map(l=>`${l}
`).join(""),{mode:384});g(s,384)});return true}catch{return false}}function ie(t,n,e,r=Date.now(),s=X){const o=et(t,n,e,null,r,s);return o.kind==="session"?o.session:
null}function ce(t,n,e,r,s=Date.now(),o=X){return et(t,n,e,r,s,o)}function et(t,n,e,r,s,o){const i=u=>({kind:"session",session:u});const c=It(t,n,s,o);if(e!==null&&
c.some(u=>u.sessionId===e)){return i({sessionId:e,attribution:"env_session_id"})}if(e!==null&&E(t,{repoKey:n,sessionId:e})!==null){return i({sessionId:e,attribution:"\
env_session_uncorroborated"})}if(c.length===0)return{kind:"none"};if(e!==null){return i({sessionId:c[0].sessionId,attribution:"env_session_unmatched"})}if(c.length===
1){const u=c[0];if(r!==null&&u.agent!==null&&u.agent!==r)return{kind:"refused",reason:"agent_mismatch"};return i({sessionId:u.sessionId,attribution:"sole_live_s\
ession"})}return i({sessionId:c[0].sessionId,attribution:"recency_heuristic"})}function nt(t){return gt(At(t),t.replace(/\.json$/,".live"))}function At(t){try{const n=JSON.
parse(m(t,"utf8")).liveAt;return typeof n==="number"&&Number.isFinite(n)&&n>0?n:null}catch{return null}}function ue(t,n,e=Date.now(),r=X){const s=E(t,n);if(s===
null||!C(s))return"first-turn";const o=nt(s);return o!==null&&e-o<=r?"first-turn":"stale-own"}function It(t,n,e,r){const s=G(t,n);if(s===null)return[];let o;try{
o=W(s)}catch{return[]}const i=[];const c=new Set;for(const u of o){if(u.endsWith(".json"))c.add(u.slice(0,-".json".length));else if(u.endsWith(".live"))c.add(u.
slice(0,-".live".length))}for(const u of c){const a=`${u}.json`;const l=nt(x(s,a));if(l===null||e-l>r)continue;i.push({sessionId:u,at:l,agent:St(x(s,`${u}.live`))?.
agent??null})}i.sort((u,a)=>a.at-u.at||u.sessionId.localeCompare(a.sessionId));return i}const F=["env_session_id","sole_live_session","commit_in_output"];function le(t,n=vt){
const e=t.slice(0,n);const r=[];const s=[];const o=[];const i=[];const c=[];const u=[];for(const[a,l]of e.entries()){if(!F.includes(l.attribution))continue;u.push(
a);r.push(l.sha);s.push(l.attribution);o.push(l.files);i.push(l.observedAt??null);c.push(l.observedPos??null)}return{shas:r,attributions:s,files:o,observedAts:i,
observedPos:c,lineOf:u,count:e.length}}const wt=16;function U(t,n){const e=E(t,n);if(e===null)return null;return e.replace(/\.json$/,".rewrites.jsonl")}function ae(t,n,e){
const r=U(t,n);if(r===null)return 0;const s=new Set(xt(t,n).map(Y));let o=0;try{_(S(r),{recursive:true,mode:448});O(t,n.repoKey);for(const i of e){const c=Y(i);
if(s.has(c))continue;s.add(c);A(r,`${JSON.stringify(i)}
`,{mode:384});o+=1}if(o>0)g(r,384);return o}catch{return o}}function xt(t,n){const e=U(t,n);if(e===null)return[];let r;try{r=m(e,"utf8")}catch{return[]}const s=[];
for(const o of r.split("\n")){if(o.trim()==="")continue;const i=ct(o);if(i!==null)s.push(i)}return s}function fe(t,n,e){const r=U(t,n);if(r===null||e<=0)return false;
try{const{rest:s}=B(m(r,"utf8"),e,o=>ct(o)!==null);$(r,s.map(o=>`${o}
`).join(""),{mode:384});g(r,384);return true}catch{return false}}function de(t){const n=t.slice(0,wt);return{pairs:n.map(Y),count:n.length}}const Nt=64;function N(t,n){
const e=E(t,n);if(e===null)return null;return e.replace(/\.json$/,".inferred.jsonl")}function rt(t){return typeof t==="string"&&/^[0-9a-f]{40}$/.test(t)}function v(t){
return`${t.successor}:${t.patchId}`}const V=/^[0-9a-f]{40}:[0-9a-f]{40}$/;function T(t){let n;try{n=JSON.parse(t)}catch{return null}if(n===null||typeof n!=="obj\
ect"||Array.isArray(n))return null;const e=n;if(typeof e.delivered==="string"&&V.test(e.delivered))return{kind:"delivered",identity:e.delivered};if(typeof e.attempt===
"string"&&V.test(e.attempt))return{kind:"attempt",identity:e.attempt};if(typeof e.set_aside==="string"&&V.test(e.set_aside))return{kind:"set_aside",identity:e.set_aside};
const r=e.successor;const s=e.patch_id;const o=e.ancestors;if(typeof r!=="string"||!/^[0-9a-f]{40}$/.test(r))return null;if(!rt(s))return null;if(!Array.isArray(
o)||o.length===0)return null;const i=o.filter(c=>typeof c==="string"&&/^[0-9a-f]{40}$/.test(c)&&c!==r);if(i.length===0)return null;return{kind:"group",group:{successor:r,
patchId:s,ancestors:[...new Set(i)]}}}function K(t){let n;try{n=m(t,"utf8")}catch{return{groups:[],delivered:new Set,setAside:new Set,attempts:new Map}}const e=[];
const r=new Set;const s=new Set;const o=new Map;for(const i of n.split("\n")){if(i.trim()==="")continue;const c=T(i);if(c===null)continue;if(c.kind==="delivered")
r.add(c.identity);else if(c.kind==="set_aside")s.add(c.identity);else if(c.kind==="attempt")o.set(c.identity,(o.get(c.identity)??0)+1);else e.push(c.group)}return{
groups:e,delivered:r,setAside:s,attempts:o}}function pe(t,n,e){const r=N(t,n);if(r===null)return 0;const s=e.filter(Et);if(s.length===0)return 0;const o=[];const i=new Map;
for(const u of s){let a=i.get(u.successor);if(a===void 0){a=[];i.set(u.successor,a);o.push(u.successor)}a.push(u)}let c=0;try{_(S(r),{recursive:true,mode:448});
O(t,n.repoKey);const u=K(r);const a=new Set([...u.delivered,...u.setAside,...u.groups.map(v)]);for(const l of o){const f=i.get(l);const p=f[0].patchId;if(!f.every(
d=>d.patchId===p))continue;const y=v({successor:l,patchId:p});if(a.has(y))continue;a.add(y);const h=[...new Set(f.map(d=>d.ancestor))];A(r,`${JSON.stringify({successor:l,
patch_id:p,ancestors:h})}
`,{mode:384});c+=h.length}if(c>0)g(r,384);return c}catch{return c}}function he(t,n){const e=N(t,n);if(e===null)return[];const{groups:r,delivered:s,setAside:o}=K(
e);const i=[];for(const c of r){if(s.has(v(c))||o.has(v(c)))continue;for(const u of c.ancestors)i.push({ancestor:u,successor:c.successor,patchId:c.patchId})}return i}
function me(t,n,e){const r=N(t,n);if(r===null||e.length===0)return false;try{_(S(r),{recursive:true,mode:448});const s=new Set;for(const o of e){const i=v(o);if(s.
has(i))continue;s.add(i);A(r,`${JSON.stringify({delivered:i})}
`,{mode:384})}g(r,384);return true}catch{return false}}function ye(t){if(t.length===0)return{pairs:[],count:0,groups:[]};const{successor:n,patchId:e}=t[0];const r=t.
filter(s=>s.successor===n&&s.patchId===e).slice(0,Nt);return{pairs:r.map($t),count:r.length,groups:[{successor:n,patchId:e}]}}function $t(t){return`${t.ancestor}\
:${t.successor}:${t.patchId}`}function Et(t){return/^[0-9a-f]{40}$/.test(t.ancestor)&&/^[0-9a-f]{40}$/.test(t.successor)&&t.ancestor!==t.successor&&rt(t.patchId)}
const ge=3;function Se(t,n,e){const r=N(t,n);if(r===null)return 0;try{_(S(r),{recursive:true,mode:448});const s=v(e);const o=K(r).attempts.get(s)??0;A(r,`${JSON.
stringify({attempt:s})}
`,{mode:384});g(r,384);return o+1}catch{return 0}}function _e(t,n,e,r){const s=N(t,n);if(s===null)return false;try{_(S(s),{recursive:true,mode:448});A(s,`${JSON.
stringify({set_aside:v(e),reason:r})}
`,{mode:384});g(s,384);return true}catch{return false}}function ve(t,n){const e=N(t,n);if(e===null)return false;const{groups:r,delivered:s,setAside:o}=K(e);if(r.
length===0)return false;return r.every(i=>s.has(v(i))||o.has(v(i)))}function be(t,n){const e=N(t,n);if(e===null)return false;try{P(e,{force:true});return true}catch{
return false}}const st=7*24*36e5;const Ot=/^(.+\.inferred\.jsonl)\.expired-(\d+)$/;const Pt=36e5;const Rt=50;function jt(t,n){const e=T(t);if(e===null)return null;
if(e.kind==="group"&&n.has(v(e.group)))return null;return t}function Lt(t,n,e){let r=null;try{r=m(n,"utf8")}catch{}if(r===null){Q(t,n);return}const s=new Set;for(const o of r.
split("\n")){if(o.trim()==="")continue;const i=T(o);if(i?.kind==="group")s.add(v(i.group))}for(const o of e.split("\n")){if(o.trim()==="")continue;const i=jt(o,
s);if(i!==null)A(n,`${i}
`)}P(t,{force:true})}function ot(t,n,e){let r;let s;try{r=m(t,"utf8");s=Z(t).mtimeMs}catch{return{groups:0,pairs:0}}if(!(e-s>st)){Lt(t,n,r);return{groups:0,pairs:0}}
P(t,{force:true});const o=new Set;const i=[];for(const a of r.split("\n")){if(a.trim()==="")continue;const l=T(a);if(l===null)continue;if(l.kind==="delivered"||
l.kind==="set_aside")o.add(l.identity);else if(l.kind==="group")i.push(l.group)}let c=0;let u=0;for(const a of i){if(o.has(v(a)))continue;c+=1;u+=a.ancestors.length}
return{groups:c,pairs:u}}function Ae(t,n,e,r=()=>false){let s=0;let o=0;let i=0;try{const c=G(t,n);if(c===null)return{files:s,lines:o,pairs:i};const u=W(c).sort();
let a=Rt;for(const l of u){if(a<=0)break;try{const f=Ot.exec(l);if(f!==null){if(e-Number(f[2])<=Pt)continue;a-=1;const k=ot(x(c,l),x(c,f[1]),e);if(k.groups>0){s+=
1;o+=k.groups;i+=k.pairs}continue}if(!l.endsWith(".inferred.jsonl"))continue;const p=x(c,l);const y=Z(p).mtimeMs;if(!(e-y>st)||r(l.slice(0,-".inferred.jsonl".length)))
continue;a-=1;const h=`${p}.expired-${e}`;Q(p,h);const d=ot(h,p,e);if(d.groups>0){s+=1;o+=d.groups;i+=d.pairs}}catch{}}}catch{}return{files:s,lines:o,pairs:i}}function it(t,n){
const e=G(t,n);return e===null?null:x(e,"rebase-amends.jsonl")}const Mt=6*60*60*1e3;const Dt=256;function Ie(t,n,e,r=Date.now()){const s=it(t,n);if(s===null||e.
length===0)return;try{_(S(s),{recursive:true,mode:448});let o=[];try{o=m(s,"utf8").split("\n").filter(i=>i.trim()!=="")}catch{}for(const i of e)o.push(JSON.stringify(
{ancestor:i.ancestor,successor:i.successor,at:r}));$(s,o.slice(-Dt).map(i=>`${i}
`).join(""),{mode:384});g(s,384)}catch{}}function we(t,n,e=Date.now()){const r=it(t,n);if(r===null)return[];let s;try{s=m(r,"utf8")}catch{return[]}try{P(r,{force:true})}catch{}
const o=[];for(const i of s.split("\n")){if(i.trim()==="")continue;try{const c=JSON.parse(i);if(typeof c.ancestor!=="string"||typeof c.successor!=="string")continue;
if(!R(c.ancestor)||!R(c.successor))continue;if(typeof c.at==="number"&&e-c.at>Mt)continue;o.push({ancestor:c.ancestor,successor:c.successor})}catch{}}return o}function xe(t,n,e){
const r=new Map;for(const u of t)r.set(u.ancestor,u.successor);const s=new Set(n.map(u=>u.successor));const o=new Set(n.map(u=>u.ancestor));const i=[];const c=new Set;
for(const u of r.keys()){let a=u;const l=new Set([a]);let f=false;for(;;){const h=r.get(a);if(h===void 0)break;if(l.has(h)){f=true;break}l.add(h);a=h}if(f)continue;
const p=a;if(!s.has(p))continue;if(u===p||o.has(u)||!e.has(u))continue;const y=`${u}:${p}`;if(c.has(y))continue;c.add(y);i.push({ancestor:u,successor:p})}return i}
function Y(t){return`${t.ancestor}:${t.successor}`}function ct(t){let n;try{n=JSON.parse(t)}catch{return null}if(n===null||typeof n!=="object"||Array.isArray(n))
return null;const e=n;const{ancestor:r,successor:s}=e;if(!R(r)||!R(s))return null;if(r===s)return null;return{ancestor:r,successor:s}}function R(t){return typeof t===
"string"&&/^[0-9a-f]{40}$|^[0-9a-f]{64}$/.test(t)}function b(t){let n;try{n=JSON.parse(t)}catch{return null}if(n===null||typeof n!=="object"||Array.isArray(n))return null;
const e=n;const r=e.sha;if(!R(r))return null;const s=typeof e.at==="string"?e.at:"";const o=typeof e.branch==="string"&&e.branch!==""?e.branch:null;const i=Array.
isArray(e.files)?e.files.filter(a=>typeof a==="string"):[];const c=typeof e.observedAt==="number"&&Number.isFinite(e.observedAt)&&e.observedAt>0?e.observedAt:void 0;
const u=typeof e.observedPos==="number"&&Number.isSafeInteger(e.observedPos)&&e.observedPos>=0?e.observedPos:void 0;return{sha:r,branch:o,at:s,files:i,attribution:Ft(
e.attribution),...c===void 0?{}:{observedAt:c},...u===void 0?{}:{observedPos:u}}}function Ft(t){switch(t){case"env_session_id":case"sole_live_session":case"comm\
it_in_output":case"env_session_unmatched":return t;default:return"recency_heuristic"}}const j=512;function L(t,n){const e=E(t,n);if(e===null)return null;return e.
replace(/\.json$/,".pending.jsonl")}const Tt=1e3;const Kt=2e3;const Jt=5;function ut(t){dt(S(t),pt.W_OK);const n=Date.now()+Tt;for(;;){const e=_t(`${t}.lock`,Kt);
if(e!==null||Date.now()>=n)return e;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,Jt)}}function w(t,n){let e=null;try{e=ut(t)}catch{}try{return n()}finally{
e?.release()}}function Ne(t,n,e,r={}){const s=L(t,n);if(s===null)return false;try{const o=lt(t,n);if(o.some(i=>i.sha===e.sha))return false;r.afterDedupeRead?.();
_(S(s),{recursive:true,mode:448});O(t,n.repoKey);w(s,()=>{A(s,`${JSON.stringify(e)}
`,{mode:384});g(s,384)});return true}catch{return false}}function lt(t,n){return at(t,n).slice(-j)}function at(t,n){const e=L(t,n);if(e===null)return[];let r;try{
r=m(e,"utf8")}catch{return[]}const s=[];for(const o of r.split("\n")){const i=b(o);if(i!==null)s.push(i)}return s}function q(t,n){const e=L(t,n);if(e===null)return false;
try{P(e,{force:true});return true}catch{return false}}function $e(t,n,e,r,s,o=Number.POSITIVE_INFINITY,i={}){void e;const c=L(t,n);if(c===null||lt(t,n).length===
0)return 0;return w(c,()=>kt(t,n,r,s,o,i))}function kt(t,n,e,r,s,o){const i=at(t,n);const c=i.slice(-j);if(c.length===0)return 0;const u=i.slice(0,i.length-c.length).
filter(d=>!(d.observedAt!==void 0&&d.observedAt>s));if(u.length>0)D(t,n.repoKey,"pending_over_cap",u.length);const a=c.filter(d=>!(d.observedAt!==void 0&&d.observedAt>
s));const l=a.filter(d=>ht(d,e,r));if(l.length<a.length)D(t,n.repoKey,"pending_before_turn",a.length-l.length);const f=l.map(d=>({...d,attribution:"env_session_\
id"}));const p=I(t,n);const y=p===null||f.length===0?new Set:w(p,()=>ft(t,n,f,o));const h=new Set(l.map(d=>d.sha).filter(d=>!y.has(d)));Ct(t,n,s,h,o);return l.filter(
d=>y.has(d.sha)).length}function ft(t,n,e,r){const s=I(t,n);if(s===null||e.length===0)return new Set;try{_(S(s),{recursive:true,mode:448});O(t,n.repoKey);const o=J(
s).map(a=>{const l=b(a);return{raw:a,sha:l?.sha,observedAt:l?.observedAt}});const i=new Set(o.map(a=>a.sha));const c=[];let u=false;for(const a of e){if(i.has(a.
sha))continue;i.add(a.sha);const{sha:l,observedAt:f}=a;const p={raw:JSON.stringify(a),sha:l,observedAt:f};const y=f===void 0?-1:o.findIndex(h=>h.observedAt!==void 0&&
h.observedAt>f);if(y===-1){o.push(p);c.push(p.raw)}else{o.splice(y,0,p);u=true}}if(u||c.length>0){const a=l=>l.map(f=>`${f}
`).join("");r.beforeWrite?.();if(u)M(s,a(o.map(l=>l.raw)),384);else A(s,a(c),{mode:384});r.afterWrite?.()}g(s,384)}catch{}try{return new Set(J(s).flatMap(o=>b(o)?.
sha??[]))}catch{return new Set}}function J(t){try{return m(t,"utf8").split("\n").filter(n=>n.trim()!=="")}catch(n){if(n.code==="ENOENT")return[];throw n}}function Ct(t,n,e,r,s){
const o=L(t,n);if(o===null)return;if(e===Number.POSITIVE_INFINITY&&r.size===0){q(t,n);return}try{const i=m(o,"utf8").split("\n").filter(c=>{const u=b(c);return u!==
null&&(u.observedAt!==void 0&&u.observedAt>e||r.has(u.sha))});s.afterSettleRead?.();if(i.length>j)D(t,n.repoKey,"pending_over_cap",i.length-j);i.splice(0,Math.max(
0,i.length-j));if(i.length===0)q(t,n);else $(o,i.map(c=>`${c}
`).join(""),{mode:384})}catch{q(t,n)}}export{st as INFERRED_PRUNE_TTL_MS,ge as INFERRED_SET_ASIDE_AFTER,Yt as MAX_CLOSING_SHAS,Nt as MAX_INFERRED_PAIRS,j as MAX_PENDING_SHAS,wt as MAX_SPOOLED_PAIRS,
vt as MAX_SPOOLED_SHAS,X as SESSION_LIVE_WINDOW_MS,F as WIRE_RUNGS,ie as activeSessionFor,pe as appendInferred,Ne as appendPending,ae as appendRewrites,qt as appendSpool,
ce as attributionFor,ye as capInferred,le as capSpool,de as capSuccessors,q as clearPending,xe as collapseObservedIntermediates,be as deleteInferredSpool,me as dropInferredGroups,
fe as dropRewrites,re as dropSpooled,te as forgetCommits,ve as inferredFullyResolved,N as inferredSpoolPath,Zt as insertSpool,R as isFullSha,rt as isPatchId,O as noteRepoKey,
ue as pendingModeFor,L as pendingSpoolPath,Qt as prependSpool,$e as promotePending,Ae as pruneExpiredInferred,he as readInferred,lt as readPending,xt as readRewrites,
ee as readSpool,it as rebaseAmendsPath,Se as recordInferredAttempt,Ie as recordRebaseAmends,U as rewriteSpoolPath,_e as setAsideInferredGroup,se as settleSpooled,
oe as settleSpooledLines,I as spoolPath,we as takeRebaseAmends,ne as wellFormedCommitLines};
