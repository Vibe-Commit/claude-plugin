import{EMPTY_GRANTS as Q,GrantsUnreadableError as Z,isLocalSlug as G,normalizeOwner as _,normalizeSlug as f,readAccountState as I,readGrants as L,updateGrants as P,
writeAccountState as nn}from"./consent.js";import{applyGrantsReply as en,applyIfCurrent as tn,keysAllowedNow as on,openTicket as rn}from"./grants_apply.js";import{
afterList as an}from"./holds.js";import{allowedSlugs as sn}from"./slug_consent.js";import{startsNothingThatConnects as un}from"./mode.js";import{clearKeysWanted as ln,
parseLineKeys as cn,readLineKeys as dn,wantedNow as fn}from"./line_keys.js";import{isRecordedCredential as mn}from"./upload_account.js";import{isPrintableName as pn}from"./printable.js";
import{MAX_ERROR_BODY_BYTES as Y,readCappedJson as $}from"./post.js";import{CLIENT_VERSION as hn,CLIENT_VERSION_HEADER as yn}from"./version.js";const kn="/inges\
t/v1/grants";const gn="/ingest/v1/grants/sync";const z=3e3;const k=500;const wn=64*1024;const $n=1024*1024;const Sn=16;function D(e){if(e===void 0)return[];return[
...new Set(e.map(f).filter(t=>t!==""&&(!G(t)||un())))].slice(0,Sn)}function j(e,t){return new URL(t,e).toString()}function K(e,t){return{authorization:`Bearer ${e.
expose()}`,accept:"application/json",...t?{"content-type":"application/json"}:{},[yn.toLowerCase()]:hn}}function x(e,t){if(!Array.isArray(e))return null;const r=[];
for(const n of e){if(typeof n!=="string")return null;const o=t(n);if(o!==""&&!r.includes(o))r.push(o)}return r}function b(e){return e===null?null:e.filter(pn)}function U(e){
if(e===null||typeof e!=="object"||Array.isArray(e))return null;const t=e;if(t.schema!==1)return null;if(typeof t.epoch!=="number"||!Number.isSafeInteger(t.epoch)||
t.epoch<0)return null;const r=b(x(t.owners,_));const n=b(x(t.repos,f));const o=b(x(t.excluded,f));if(r===null||n===null||o===null)return null;const a=cn(t);return{
epoch:t.epoch,owners:r,repos:n,excluded:o,...a===void 0?{}:{lineKeys:a}}}async function zn(e,t,r){const n=new AbortController;const o=setTimeout(()=>n.abort(),r.
timeoutMs??z);try{const a=new URL(j(e,kn));for(const c of D(r.keyRepos))a.searchParams.append("repo",c);const s=await r.fetch(a.toString(),{method:"GET",headers:K(
t,false),signal:n.signal,redirect:"error"});if(s.status===401)return{kind:"unauthorized"};if(s.status!==200)return{kind:"unavailable"};const i=U(await $(s,n.signal,
r.maxBodyBytes??Y));return i===null?{kind:"unavailable"}:{kind:"ok",...i}}catch{return{kind:"unavailable"}}finally{clearTimeout(o)}}const vn=e=>({op:e.op,kind:e.
kind,value:e.value});function _n(e,t,r){const n=new Set(e.excluded);const o=[...new Set(e.owners.map(_))].filter(i=>i!=="");const a=[...new Set([...e.repos,...t].
map(f))].filter(i=>i!==""&&!G(i)&&!n.has(i));const s=r?[...o.map(i=>({op:"grant",kind:"owner",value:i})),...a.map(i=>({op:"grant",kind:"repo",value:i}))]:[];return{
ops:[...s,...e.pending.map(vn)],named:{owners:o,repos:a}}}function xn(e,t){const r=[];const n=[];for(let o=0;o<e.ops.length;o+=k)n.push(e.ops.slice(o,o+k));if(n.
length===0)n.push([]);for(const o of n){const a=JSON.stringify({schema:1,ops:o,named:e.named,...t.length>0?{key_repos:t}:{}});if(Buffer.byteLength(a,"utf8")>wn)
return null;r.push(a)}return r}const bn=4;const H=({op:e,kind:t,value:r},n)=>{if(T(e)==="exclude")return n.excluded.includes(r)===(e==="exclude");return(t==="ow\
ner"?n.owners:n.repos).includes(r)===(e==="grant")};const Tn={grant:"revoke",revoke:"grant",exclude:"include",include:"exclude"};const X=({ops:e,from:t},r)=>e.filter(
n=>H(n,t)&&!H(n,r)).map(n=>({...n,op:Tn[n.op]}));function Rn(e,t){const r=L(e.home);if(r.kind!=="ok"||X(t,r.grants).length===0)return false;P(e.home,n=>{const o=X(
t,n).filter(a=>!n.pending.some(s=>s.op===a.op&&s.kind===a.kind&&s.value===a.value));return o.length===0?n:{...n,pending:Nn(n.pending,o,e.now())}});return true}async function Dn(e,t,r,n){
const o=Date.now()+(n.timeoutMs??z);try{for(let a=1;;a+=1){const s=[];const i=await An(e,t,r,n,o,g=>s.push(g));const c=i!=="overtaken"&&i.kind!=="synced"&&i.kind!==
"unavailable";const m=!c&&s[0]!==void 0&&Rn(n,s[0]);if(i!=="overtaken"&&!m)return i;if(a===bn||Date.now()>=o)return{kind:"unavailable"}}}catch{return{kind:"unav\
ailable"}}}async function An(e,t,r,n,o,a){try{if(!mn(n.home,t))return{kind:"unavailable"};const s=L(n.home);if(s.kind==="unreadable")return{kind:"unreadable"};const i=s.
kind==="ok"?s.grants:Q;const c=_n(i,r,i.synced_at===null);const m=D(sn(n.home,[...n.keyRepos??[],...n.identity===void 0?[]:[...fn(n.home,n.identity),...dn(n.home,
n.identity).map(u=>u.repo)]]));const g=rn(n.home,{credential:t,identity:n.identity??"",...n.env===void 0?{}:{env:n.env,url:e}});const R=xn(c,m);if(R===null)return{
kind:"too-large"};const q=c.ops.length-i.pending.length;let w=null;for(const[u,d]of R.entries()){const E=o-Date.now();if(E<=0)return{kind:"unavailable"};const v=new AbortController;
const W=setTimeout(()=>v.abort(),E);if(u===0)a({ops:c.ops,from:i});try{const h=await n.fetch(j(e,gn),{method:"POST",headers:K(t,true),body:d,signal:v.signal,redirect:"\
error"});if(h.status===401)return{kind:"unauthorized"};if(h.status===400){const M=u*k;const F=Math.min(c.ops.length,M+k);return{kind:"rejected",pendingRejected:Math.
max(0,F-Math.max(M,q))}}if(h.status!==200)return{kind:"unavailable"};const B=await $(h,v.signal,n.maxBodyBytes??Y);const C=U(B);const y=B?.unsynced_machines;if(C===
null||typeof y!=="number"||!Number.isSafeInteger(y)||y<0){return{kind:"unavailable"}}w={...C,unsynced:y}}finally{clearTimeout(W)}}if(w===null)return{kind:"unava\
ilable"};const{unsynced:V,lineKeys:p,...l}=w;const A=new Set(i.pending.map(u=>`${u.op}
${u.kind}
${u.value}
${u.at}`));const N=n.now().toISOString();let S=null;const O=n.identity===void 0?null:on(n.home,{...p===void 0?{}:{lineKeys:p},owners:l.owners,repos:l.repos,excluded:l.
excluded});const J=tn(n.home,g,l.epoch,()=>{if(A.size>0||i.synced_at===null){try{P(n.home,u=>({...u,pending:u.pending.filter(d=>!A.has(`${d.op}
${d.kind}
${d.value}
${d.at}`)),synced_at:u.synced_at??N}))}catch(u){if(u instanceof Z){S={kind:"unavailable"};return}throw u}}if(n.identity!==void 0&&O!==null){en(n.home,n.identity,
O,m);if(p!==void 0)ln(n.home,n.identity,p.keys.map(u=>u.repo))}nn(n.home,{account:{owners:l.owners,repos:l.repos,excluded:l.excluded,epoch:l.epoch,synced_at:N},
refused:[],stale:false,last_get_at:I(n.home).last_get_at,...an(I(n.home),l,n.now().getTime())})});if(S!==null)return S;if(!J)return"overtaken";return{kind:"sync\
ed",unsyncedMachines:V,account:l}}catch{return{kind:"unavailable"}}}const T=e=>e==="grant"||e==="revoke"?"grant":"exclude";function Nn(e,t,r){let n=[...e];for(const o of t){
const a=o.kind==="owner"?_(o.value):f(o.value);if(a==="")continue;n=n.filter(s=>!(T(s.op)===T(o.op)&&s.kind===o.kind&&s.value===a));n.push({op:o.op,kind:o.kind,
value:a,at:r.toISOString()})}return n}export{kn as GRANTS_PATH,gn as GRANTS_SYNC_PATH,z as GRANTS_TIMEOUT_MS,$n as GRANTS_VERB_BODY_BYTES,wn as SYNC_MAX_BYTES,k as SYNC_MAX_OPS,zn as fetchAccountGrants,
D as keyReposOf,Nn as mergePending,_n as planSync,Dn as syncGrants};
