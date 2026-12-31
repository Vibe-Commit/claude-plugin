import{EMPTY_GRANTS as Q,GrantsUnreadableError as Z,isLocalSlug as M,normalizeOwner as x,normalizeSlug as m,readAccountState as nn,readGrants as G,updateGrants as I}from"./consent.js";
import{applyGrantsReply as en,applyIfCurrent as tn,keysAllowedNow as on,openTicket as rn}from"./grants_apply.js";import{afterList as an,saveList as sn}from"./holds.js";
import{allowedSlugs as un}from"./slug_consent.js";import{startsNothingThatConnects as ln}from"./mode.js";import{clearKeysWanted as cn,parseLineKeys as dn,readLineKeys as fn,
wantedNow as mn}from"./line_keys.js";import{isRecordedCredential as pn}from"./upload_account.js";import{isPrintableName as hn}from"./printable.js";import{MAX_ERROR_BODY_BYTES as L,
readCappedJson as P}from"./post.js";import{CLIENT_VERSION as yn,CLIENT_VERSION_HEADER as kn}from"./version.js";const gn="/ingest/v1/grants";const wn="/ingest/v1\
/grants/sync";const Y=3e3;const w=500;const Sn=64*1024;const zn=1024*1024;const vn=16;function $(e){if(e===void 0)return[];return[...new Set(e.map(m).filter(t=>t!==
""&&(!M(t)||ln())))].slice(0,vn)}function z(e,t){return new URL(t,e).toString()}function D(e,t){return{authorization:`Bearer ${e.expose()}`,accept:"application/\
json",...t?{"content-type":"application/json"}:{},[kn.toLowerCase()]:yn}}function b(e,t){if(!Array.isArray(e))return null;const r=[];for(const n of e){if(typeof n!==
"string")return null;const o=t(n);if(o!==""&&!r.includes(o))r.push(o)}return r}function T(e){return e===null?null:e.filter(hn)}function j(e){if(e===null||typeof e!==
"object"||Array.isArray(e))return null;const t=e;if(t.schema!==1)return null;if(typeof t.epoch!=="number"||!Number.isSafeInteger(t.epoch)||t.epoch<0)return null;
const r=T(b(t.owners,x));const n=T(b(t.repos,m));const o=T(b(t.excluded,m));if(r===null||n===null||o===null)return null;const a=dn(t);return{epoch:t.epoch,owners:r,
repos:n,excluded:o,...a===void 0?{}:{lineKeys:a}}}async function Dn(e,t,r){const n=new AbortController;const o=setTimeout(()=>n.abort(),r.timeoutMs??Y);try{const a=new URL(
z(e,gn));for(const d of $(r.keyRepos))a.searchParams.append("repo",d);const s=await r.fetch(a.toString(),{method:"GET",headers:D(t,false),signal:n.signal,redirect:"\
error"});if(s.status===401)return{kind:"unauthorized"};if(s.status!==200)return{kind:"unavailable"};const i=j(await P(s,n.signal,r.maxBodyBytes??L));return i===
null?{kind:"unavailable"}:{kind:"ok",...i}}catch{return{kind:"unavailable"}}finally{clearTimeout(o)}}const _n=e=>({op:e.op,kind:e.kind,value:e.value});function xn(e,t,r){
const n=new Set(e.excluded);const o=[...new Set(e.owners.map(x))].filter(i=>i!=="");const a=[...new Set([...e.repos,...t].map(m))].filter(i=>i!==""&&!M(i)&&!n.has(
i));const s=r?[...o.map(i=>({op:"grant",kind:"owner",value:i})),...a.map(i=>({op:"grant",kind:"repo",value:i}))]:[];return{ops:[...s,...e.pending.map(_n)],named:{
owners:o,repos:a}}}function bn(e,t){const r=[];const n=[];for(let o=0;o<e.ops.length;o+=w)n.push(e.ops.slice(o,o+w));if(n.length===0)n.push([]);for(const o of n){
const a=JSON.stringify({schema:1,ops:o,named:e.named,...t.length>0?{key_repos:t}:{}});if(Buffer.byteLength(a,"utf8")>Sn)return null;r.push(a)}return r}const Tn=4;
const K=({op:e,kind:t,value:r},n)=>{if(R(e)==="exclude")return n.excluded.includes(r)===(e==="exclude");return(t==="owner"?n.owners:n.repos).includes(r)===(e===
"grant")};const Rn={grant:"revoke",revoke:"grant",exclude:"include",include:"exclude"};const U=({ops:e,from:t},r)=>e.filter(n=>K(n,t)&&!K(n,r)).map(n=>({...n,op:Rn[n.
op]}));function An(e,t){const r=G(e.home);if(r.kind!=="ok"||U(t,r.grants).length===0)return false;I(e.home,n=>{const o=U(t,n).filter(a=>!n.pending.some(s=>s.op===
a.op&&s.kind===a.kind&&s.value===a.value));return o.length===0?n:{...n,pending:On(n.pending,o,e.now())}});return true}async function jn(e,t,r,n){const o=Date.now()+
(n.timeoutMs??Y);try{for(let a=1;;a+=1){const s=[];const i=await Nn(e,t,r,n,o,S=>s.push(S));const d=i!=="overtaken"&&i.kind!=="synced"&&i.kind!=="unavailable";const p=!d&&
s[0]!==void 0&&An(n,s[0]);if(i!=="overtaken"&&!p)return i;if(a===Tn||Date.now()>=o)return{kind:"unavailable"}}}catch{return{kind:"unavailable"}}}async function Nn(e,t,r,n,o,a){
try{if(!pn(n.home,t))return{kind:"unavailable"};const s=G(n.home);if(s.kind==="unreadable")return{kind:"unreadable"};const i=s.kind==="ok"?s.grants:Q;const d=xn(
i,r,i.synced_at===null);const p=$(un(n.home,[...n.keyRepos??[],...n.identity===void 0?[]:[...mn(n.home,n.identity),...fn(n.home,n.identity).map(u=>u.repo)]]));const S=rn(
n.home,{credential:t,identity:n.identity??"",...n.env===void 0?{}:{env:n.env,url:e}});const H=n.now().toISOString();const A=bn(d,p);if(A===null)return{kind:"too\
-large"};const X=d.ops.length-i.pending.length;let v=null;for(const[u,y]of A.entries()){const l=o-Date.now();if(l<=0)return{kind:"unavailable"};const f=new AbortController;
const W=setTimeout(()=>f.abort(),l);if(u===0)a({ops:d.ops,from:i});try{const k=await n.fetch(z(e,wn),{method:"POST",headers:D(t,true),body:y,signal:f.signal,redirect:"\
error"});if(k.status===401)return{kind:"unauthorized"};if(k.status===400){const C=u*w;const F=Math.min(d.ops.length,C+w);return{kind:"rejected",pendingRejected:Math.
max(0,F-Math.max(C,X))}}if(k.status!==200)return{kind:"unavailable"};const E=await P(k,f.signal,n.maxBodyBytes??L);const B=j(E);const g=E?.unsynced_machines;if(B===
null||typeof g!=="number"||!Number.isSafeInteger(g)||g<0){return{kind:"unavailable"}}v={...B,unsynced:g}}finally{clearTimeout(W)}}if(v===null)return{kind:"unava\
ilable"};const{unsynced:q,lineKeys:h,...c}=v;const N=new Set(i.pending.map(u=>`${u.op}
${u.kind}
${u.value}
${u.at}`));const V=n.now().toISOString();let _=null;const O=n.identity===void 0?null:on(n.home,{...h===void 0?{}:{lineKeys:h},owners:c.owners,repos:c.repos,excluded:c.
excluded});const J=tn(n.home,S,c.epoch,()=>{if(N.size>0||i.synced_at===null){try{I(n.home,l=>({...l,pending:l.pending.filter(f=>!N.has(`${f.op}
${f.kind}
${f.value}
${f.at}`)),synced_at:l.synced_at??V}))}catch(l){if(l instanceof Z){_={kind:"unavailable"};return}throw l}}if(n.identity!==void 0&&O!==null){en(n.home,n.identity,
O,p);if(h!==void 0)cn(n.home,n.identity,h.keys.map(l=>l.repo))}const[u,y]=[nn(n.home),n.now().getTime()];sn(n.home,u,{account:{owners:c.owners,repos:c.repos,excluded:c.
excluded,epoch:c.epoch,synced_at:H},refused:[],stale:false,last_get_at:u.last_get_at,...an(u,c,y)},y)});if(_!==null)return _;if(!J)return"overtaken";return{kind:"\
synced",unsyncedMachines:q,account:c}}catch{return{kind:"unavailable"}}}const R=e=>e==="grant"||e==="revoke"?"grant":"exclude";function On(e,t,r){let n=[...e];for(const o of t){
const a=o.kind==="owner"?x(o.value):m(o.value);if(a==="")continue;n=n.filter(s=>!(R(s.op)===R(o.op)&&s.kind===o.kind&&s.value===a));n.push({op:o.op,kind:o.kind,
value:a,at:r.toISOString()})}return n}export{gn as GRANTS_PATH,wn as GRANTS_SYNC_PATH,Y as GRANTS_TIMEOUT_MS,zn as GRANTS_VERB_BODY_BYTES,Sn as SYNC_MAX_BYTES,w as SYNC_MAX_OPS,Dn as fetchAccountGrants,
$ as keyReposOf,On as mergePending,xn as planSync,jn as syncGrants};
