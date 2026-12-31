import{readErased as b}from"./erased_list.js";import{noteGrantEpoch as M,queuedRecordStanding as A,readAccountState as v,writeAccountState as O}from"./consent.js";
import{loadCredential as E}from"./credential.js";import{clearOutboxFor as T,outboxHasWork as g,readOutboxIndex as I,readOutboxRecord as R,removeObservations as h}from"./commit_outbox.js";
import{noteTaken as N,REPOSITORY_NOT_GRANTED as x}from"./holds.js";import{dropLineKey as j}from"./line_keys.js";import{withMachineLockOrProceed as D}from"./machine_lock.js";
import{modeAt as C}from"./mode.js";import{MAX_ERROR_BODY_BYTES as y,noteNotGranted as L,readCappedJson as k,credentialFingerprint as U}from"./post.js";import{boundIdentity as $}from"./upload_account.js";
import{CLIENT_VERSION as B,CLIENT_VERSION_HEADER as G}from"./version.js";const H="/ingest/v1/commits";const S=16;const P=3.5*1024*1024;const K=3e4;const X="inva\
lid_commits_request";const m=/^[0-9a-f]{40}$/;const Y=/^[0-9a-f]{16}$/;const F=/^[0-9a-f]{32}$/;const V=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const q=new Set(["no_key","shallow","partial_clone","merge","diff_failed","over_bytes","over_lines","over_time"]);const u=e=>typeof e==="string";function J(e,i=()=>false){
const r=e;const s={id:r.id,kind:r.kind};if(Number.isSafeInteger(r.at)&&r.at>=0)s.hashed_at=r.at;if(u(r.sha)&&m.test(r.sha))s.sha=r.sha;if(Array.isArray(r.parents)&&
r.parents.every(o=>u(o)&&m.test(o)))s.parents=r.parents;if(u(r.committed_at))s.committed_at=r.committed_at;if(u(r.checkout)&&F.test(r.checkout))s.checkout=r.checkout;
if(Array.isArray(r.paths)&&r.paths.every(u))s.paths=r.paths;if(Array.isArray(r.files)){const o=r.files.flatMap(t=>{const a=t;return a!==null&&typeof a==="object"&&
u(a.path)&&Array.isArray(a.tags)&&a.tags.every(c=>u(c)&&Y.test(c))?[{path:a.path,tags:a.tags}]:[]});if(o.length>0)s.files=o}const n=r.key;if(n!==void 0&&n!==null&&
typeof n==="object"&&Number.isSafeInteger(n.v)&&u(n.scope)&&V.test(n.scope))s.key={v:n.v,scope:n.scope};if(Number.isSafeInteger(r.nv))s.nv=r.nv;if(u(r.skip)&&q.
has(r.skip))s.skip=r.skip;if(Array.isArray(r.sessions)){s.sessions=r.sessions.flatMap(o=>{const t=o;return t!==null&&typeof t==="object"&&u(t.agent)&&u(t.id)&&!i(
t.id)?[{agent:t.agent,id:t.id}]:[]})}if(Array.isArray(r.pairs)){s.pairs=r.pairs.flatMap(o=>{const t=o;return t!==null&&typeof t==="object"&&u(t.ancestor)&&u(t.successor)&&
m.test(t.ancestor)&&m.test(t.successor)?[{ancestor:t.ancestor,successor:t.successor}]:[]})}return s}function Q(e){try{const i=(e.now??Date.now)();if(!g(e.home,e.
identity))return[];const r=new Map;const s=[];const n=[];for(const o of I(e.home,e.identity,i)){const t=`${o.consent??""}\0${o.repo}`;let a=r.get(t);if(a===void 0){
a=A(e.home,{worktree:"",consent:o.consent??""},o.repo);r.set(t,a)}if(a==="granted")s.push(o);else if(a==="gone")n.push(o.path)}h(n);return s}catch{return[]}}function _(e){
const i=Number(e.headers.get("retry-after"));return Number.isFinite(i)&&i>0?Math.min(i,300)*1e3:void 0}function w(e){if(e===null||typeof e!=="object")return null;
const i=e.error;if(typeof i==="string")return i;if(i!==null&&typeof i==="object"&&typeof i.code==="string")return i.code;return null}const z=new Set(["stored","\
duplicate","rejected"]);const W=new Set(["stored","dropped","none"]);const Z=new Set(["invalid","unsupported_hash","conflict"]);const ee=new Set(["key_retired",
"key_unknown","nv","expired"]);function te(e,i){if(e===null||typeof e!=="object"||Array.isArray(e))return null;const r=e;if(r.schema!==1||!Array.isArray(r.results)||
typeof r.refresh_keys!=="boolean"||r.results.length!==i.length)return null;const s=[];for(const[n,o]of r.results.entries()){if(o===null||typeof o!=="object")return null;
const t=o;if(!u(t.status)||!z.has(t.status)||!u(t.tags)||!W.has(t.tags))return null;if(!Number.isSafeInteger(t.paths_dropped)||t.paths_dropped<0)return null;if(t.
status==="rejected"&&!(u(t.reason)&&Z.has(t.reason)))return null;if(t.status!=="rejected"&&t.reason!==void 0)return null;if(t.id===null){if(t.status!=="rejected"||
t.reason!=="invalid")return null}else if(t.id!==i[n])return null;if(t.tags==="dropped"&&t.status==="stored"){if(!(u(t.tags_reason)&&ee.has(t.tags_reason)))return null}else if(t.
tags_reason!==void 0)return null;s.push({id:t.id,status:t.status,tags:t.tags})}return{results:s,refreshKeys:r.refresh_keys}}function re(e,i,r,s){const n=i.find(
l=>!s.has(l.repo));if(n===void 0)return null;const o=n.repo;const t=[];let a=0;for(const l of i){if(l.repo!==o)continue;if(t.length>=Math.min(r,S))break;if(t.length>
0&&a+l.bytes>P)break;const p=R(l);if(p===null)continue;t.push({entry:l,record:p});a+=l.bytes}if(t.length===0)return null;const c=b(e);const d=l=>c==="unreadable"||
c.has(l);const f=JSON.stringify({schema:1,repo:o,observations:t.map(l=>J(l.record,d))});return{repo:o,batch:t,body:f}}function ne(e){try{D(e,1e3,()=>O(e,{...v(e),
stale:true}))}catch{}}async function oe(e){const i=e.now??Date.now;const r=i();const s=()=>Math.max(0,i()-r);try{const n=Q(e);if(n.length===0)return{kind:"idle"};
const o=E({env:e.env,home:e.home});if(o.kind!=="ok")return{kind:"fatal",why:"no-credential",elapsedMs:s()};if($(e.home,{url:e.url,env:e.env},o.credential)!==e.identity){
return{kind:"fatal",why:"account-changed",elapsedMs:s()}}return await ae(e,o.credential,n,s)}catch{return{kind:"later",elapsedMs:s()}}}async function se(e,{repo:i,
batch:r}){const{tellFacts:s}=await import("./repository_facts.js");const n=new Map;for(const{entry:o,record:t}of r){if(o.consent===void 0)continue;const a=[t.sha,
...(t.pairs??[]).flatMap(({ancestor:c,successor:d})=>[c,d])].filter(c=>c!==void 0);n.set(o.consent,[...n.get(o.consent)??[],...a])}for(const[o,t]of n){if(await s(
{home:e.home,env:e.env,repo:i,commonDir:o,shas:t,nowMs:(e.now??Date.now)()})===null)return false}return true}async function ae(e,i,r,s){const n=re(e.home,r,e.batchLimit??
S,e.holdRepos??new Set);if(n===null)return{kind:"idle"};if(C(e.home)==="local"&&!await se(e,n))return{kind:"later",elapsedMs:s(),repo:n.repo};const o=new AbortController;
const t=setTimeout(()=>o.abort(),e.requestTimeoutMs??K);try{let a;try{a=await(e.fetch??fetch)(new URL(H,e.url).toString(),{method:"POST",headers:{authorization:`\
Bearer ${i.expose()}`,"content-type":"application/json",accept:"application/json",[G.toLowerCase()]:B},body:n.body,signal:o.signal,redirect:"error"})}catch{return{
kind:"later",elapsedMs:s(),repo:n.repo}}M(e.home,Number(a.headers.get("x-grant-epoch"))||null);const c=n.batch.map(d=>d.entry.path);if(a.status===200){const d=te(
await k(a,o.signal,y),n.batch.map(p=>p.record.id));if(d===null)return{kind:"later",elapsedMs:s(),repo:n.repo};let f=0;let l=0;for(const p of d.results){if(p.status===
"rejected")f+=1;if(p.tags==="dropped")l+=1}h(c);N(e.home,n.repo);if(d.refreshKeys)ne(e.home);return{kind:"delivered",elapsedMs:s(),sent:c.length,rejected:f,tagsDropped:l,
repo:n.repo}}if(a.status===401)return{kind:"fatal",why:"rejected",elapsedMs:s(),fingerprint:U(i)};if(a.status===400&&w(await k(a,o.signal,y))===X){h(c);return{kind:"\
dropped",elapsedMs:s(),count:c.length,repo:n.repo}}if(a.status===413){if(n.batch.length>1){return await oe({...e,batchLimit:1})}h(c);return{kind:"dropped",elapsedMs:s(),
count:1,repo:n.repo}}if(a.status===403){const d=w(await k(a,o.signal,y));if(d==="repository_excluded"){const f=T(e.home,n.repo,new Set,e.identity);j(e.home,e.identity,
n.repo);return{kind:"dropped",elapsedMs:s(),count:Math.max(f,c.length),repo:n.repo}}if(d===x)L({home:e.home,env:e.env,credential:i},n.repo,(e.now??Date.now)());
return{kind:"later",elapsedMs:s(),retryAfterMs:_(a),repo:n.repo}}return{kind:"later",elapsedMs:s(),retryAfterMs:_(a),repo:n.repo}}finally{clearTimeout(t)}}export{H as COMMITS_PATH,K as COMMITS_TIMEOUT_MS,P as MAX_BODY_BYTES,S as MAX_OBSERVATIONS_PER_REQUEST,oe as commitUploadStep,Q as sendableEntries,J as wireObservation};
