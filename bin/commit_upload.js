import{dirname as O}from"node:path";import{readErased as g}from"./erased_list.js";import{noteGrantEpoch as T,queuedRecordStanding as E,readAccountState as R,writeAccountState as I}from"./consent.js";
import{loadCredential as N}from"./credential.js";import{clearOutboxFor as x,outboxHasWork as j,readOutboxIndex as D,readOutboxRecord as C,removeObservations as y}from"./commit_outbox.js";
import{noteTaken as L,REPOSITORY_NOT_GRANTED as U}from"./holds.js";import{dropLineKey as P}from"./line_keys.js";import{withMachineLockOrProceed as $}from"./machine_lock.js";
import{modeAt as B}from"./mode.js";import{commitsOfOff as G}from"./off_parts.js";import{offTimes as b}from"./off_times.js";import{MAX_ERROR_BODY_BYTES as k,noteNotGranted as H,
readCappedJson as _,credentialFingerprint as K}from"./post.js";import{loadTargetRecord as X}from"./session_targets.js";import{boundIdentity as Y}from"./upload_account.js";
import{CLIENT_VERSION as F,CLIENT_VERSION_HEADER as V}from"./version.js";const q="/ingest/v1/commits";const M=16;const J=3.5*1024*1024;const Q=3e4;const z="inva\
lid_commits_request";const S=/^[0-9a-f]{40}$/;const W=/^[0-9a-f]{16}$/;const Z=/^[0-9a-f]{32}$/;const ee=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const te=new Set(["no_key","shallow","partial_clone","merge","diff_failed","over_bytes","over_lines","over_time"]);const c=t=>typeof t==="string";function re(t,i=()=>false){
const r=t;const o={id:r.id,kind:r.kind};if(Number.isSafeInteger(r.at)&&r.at>=0)o.hashed_at=r.at;if(c(r.sha)&&S.test(r.sha))o.sha=r.sha;if(Array.isArray(r.parents)&&
r.parents.every(s=>c(s)&&S.test(s)))o.parents=r.parents;if(c(r.committed_at))o.committed_at=r.committed_at;if(c(r.checkout)&&Z.test(r.checkout))o.checkout=r.checkout;
if(Array.isArray(r.paths)&&r.paths.every(c))o.paths=r.paths;if(Array.isArray(r.files)){const s=r.files.flatMap(e=>{const a=e;return a!==null&&typeof a==="object"&&
c(a.path)&&Array.isArray(a.tags)&&a.tags.every(u=>c(u)&&W.test(u))?[{path:a.path,tags:a.tags}]:[]});if(s.length>0)o.files=s}const n=r.key;if(n!==void 0&&n!==null&&
typeof n==="object"&&Number.isSafeInteger(n.v)&&c(n.scope)&&ee.test(n.scope))o.key={v:n.v,scope:n.scope};if(Number.isSafeInteger(r.nv))o.nv=r.nv;if(c(r.skip)&&te.
has(r.skip))o.skip=r.skip;if(Array.isArray(r.sessions)){o.sessions=r.sessions.flatMap(s=>{const e=s;return e!==null&&typeof e==="object"&&c(e.agent)&&c(e.id)&&!i(
e.id)?[{agent:e.agent,id:e.id}]:[]})}if(Array.isArray(r.pairs)){o.pairs=r.pairs.flatMap(s=>{const e=s;return e!==null&&typeof e==="object"&&c(e.ancestor)&&c(e.successor)&&
S.test(e.ancestor)&&S.test(e.successor)?[{ancestor:e.ancestor,successor:e.successor}]:[]})}return o}function ne(t){try{const i=(t.now??Date.now)();if(!j(t.home,
t.identity))return[];const r=new Map;const o=new Map;const n=[];const s=[];for(const e of D(t.home,t.identity,i)){const a=`${e.consent??""}\0${e.repo}`;let u=r.
get(a);if(u===void 0){u=E(t.home,{worktree:"",consent:e.consent??""},e.repo);r.set(a,u);o.set(a,b(t.home,e.consent===void 0?[]:[e.consent],e.repo))}if(u==="gone"||
o.get(a).some(({from:l,to:d})=>e.at>=l&&e.at<(d??Infinity)))s.push(e.path);else if(u==="granted")n.push(e)}y(s);return n}catch{return[]}}function A(t){const i=Number(
t.headers.get("retry-after"));return Number.isFinite(i)&&i>0?Math.min(i,300)*1e3:void 0}function v(t){if(t===null||typeof t!=="object")return null;const i=t.error;
if(typeof i==="string")return i;if(i!==null&&typeof i==="object"&&typeof i.code==="string")return i.code;return null}const oe=new Set(["stored","duplicate","rej\
ected"]);const se=new Set(["stored","dropped","none"]);const ae=new Set(["invalid","unsupported_hash","conflict"]);const ie=new Set(["key_retired","key_unknown",
"nv","expired"]);function ue(t,i){if(t===null||typeof t!=="object"||Array.isArray(t))return null;const r=t;if(r.schema!==1||!Array.isArray(r.results)||typeof r.
refresh_keys!=="boolean"||r.results.length!==i.length)return null;const o=[];for(const[n,s]of r.results.entries()){if(s===null||typeof s!=="object")return null;
const e=s;if(!c(e.status)||!oe.has(e.status)||!c(e.tags)||!se.has(e.tags))return null;if(!Number.isSafeInteger(e.paths_dropped)||e.paths_dropped<0)return null;if(e.
status==="rejected"&&!(c(e.reason)&&ae.has(e.reason)))return null;if(e.status!=="rejected"&&e.reason!==void 0)return null;if(e.id===null){if(e.status!=="rejecte\
d"||e.reason!=="invalid")return null}else if(e.id!==i[n])return null;if(e.tags==="dropped"&&e.status==="stored"){if(!(c(e.tags_reason)&&ie.has(e.tags_reason)))return null}else if(e.
tags_reason!==void 0)return null;o.push({id:e.id,status:e.status,tags:e.tags})}return{results:o,refreshKeys:r.refresh_keys}}function ce(t,i,r,o,n){const s=X(t,n)?.
transcriptPath??null;const e=r.consent;try{if(s===null||e===void 0)return b(t,e===void 0?[]:[e],o.repo).length>0;return G(t,i,{sessionId:n,repoKey:O(e),repoSlug:o.
repo},s)({observedAt:o.at})}catch{return true}}function le({home:t,env:i},r,o,n){const s=r.find(p=>!n.has(p.repo));if(s===void 0)return null;const e=s.repo;const a=[];
let u=0;for(const p of r){if(p.repo!==e)continue;if(a.length>=Math.min(o,M))break;if(a.length>0&&u+p.bytes>J)break;const h=C(p);if(h===null)continue;a.push({entry:p,
record:h});u+=p.bytes}if(a.length===0)return null;const l=g(t);const d=p=>l==="unreadable"||l.has(p);const m=a.map(({entry:p,record:h})=>re(h,w=>d(w)||ce(t,i,p,
h,w)));const f=JSON.stringify({schema:1,repo:e,observations:m});return{repo:e,batch:a,body:f}}function pe(t){try{$(t,1e3,()=>I(t,{...R(t),stale:true}))}catch{}}
async function de(t){const i=t.now??Date.now;const r=i();const o=()=>Math.max(0,i()-r);try{const n=ne(t);if(n.length===0)return{kind:"idle"};const s=N({env:t.env,
home:t.home});if(s.kind!=="ok")return{kind:"fatal",why:"no-credential",elapsedMs:o()};if(Y(t.home,{url:t.url,env:t.env},s.credential)!==t.identity){return{kind:"\
fatal",why:"account-changed",elapsedMs:o()}}return await he(t,s.credential,n,o)}catch{return{kind:"later",elapsedMs:o()}}}async function fe(t,{repo:i,batch:r}){
const{tellFacts:o}=await import("./repository_facts.js");const n=new Map;for(const{entry:s,record:e}of r){if(s.consent===void 0)continue;const a=[e.sha,...(e.pairs??
[]).flatMap(({ancestor:u,successor:l})=>[u,l])].filter(u=>u!==void 0);n.set(s.consent,[...n.get(s.consent)??[],...a])}for(const[s,e]of n){if(await o({home:t.home,
env:t.env,repo:i,commonDir:s,shas:e,nowMs:(t.now??Date.now)()})===null)return false}return true}async function he(t,i,r,o){const n=le(t,r,t.batchLimit??M,t.holdRepos??
new Set);if(n===null)return{kind:"idle"};if(B(t.home)==="local"&&!await fe(t,n))return{kind:"later",elapsedMs:o(),repo:n.repo};const s=new AbortController;const e=setTimeout(
()=>s.abort(),t.requestTimeoutMs??Q);try{let a;try{a=await(t.fetch??fetch)(new URL(q,t.url).toString(),{method:"POST",headers:{authorization:`Bearer ${i.expose()}`,
"content-type":"application/json",accept:"application/json",[V.toLowerCase()]:F},body:n.body,signal:s.signal,redirect:"error"})}catch{return{kind:"later",elapsedMs:o(),
repo:n.repo}}T(t.home,Number(a.headers.get("x-grant-epoch"))||null);const u=n.batch.map(l=>l.entry.path);if(a.status===200){const l=ue(await _(a,s.signal,k),n.batch.
map(f=>f.record.id));if(l===null)return{kind:"later",elapsedMs:o(),repo:n.repo};let d=0;let m=0;for(const f of l.results){if(f.status==="rejected")d+=1;if(f.tags===
"dropped")m+=1}y(u);L(t.home,n.repo);if(l.refreshKeys)pe(t.home);return{kind:"delivered",elapsedMs:o(),sent:u.length,rejected:d,tagsDropped:m,repo:n.repo}}if(a.
status===401)return{kind:"fatal",why:"rejected",elapsedMs:o(),fingerprint:K(i)};if(a.status===400&&v(await _(a,s.signal,k))===z){y(u);return{kind:"dropped",elapsedMs:o(),
count:u.length,repo:n.repo}}if(a.status===413){if(n.batch.length>1){return await de({...t,batchLimit:1})}y(u);return{kind:"dropped",elapsedMs:o(),count:1,repo:n.
repo}}if(a.status===403){const l=v(await _(a,s.signal,k));if(l==="repository_excluded"){const d=x(t.home,n.repo,new Set,t.identity);P(t.home,t.identity,n.repo);
return{kind:"dropped",elapsedMs:o(),count:Math.max(d,u.length),repo:n.repo}}if(l===U)H({home:t.home,env:t.env,credential:i},n.repo,(t.now??Date.now)());return{kind:"\
later",elapsedMs:o(),retryAfterMs:A(a),repo:n.repo}}return{kind:"later",elapsedMs:o(),retryAfterMs:A(a),repo:n.repo}}finally{clearTimeout(e)}}export{q as COMMITS_PATH,Q as COMMITS_TIMEOUT_MS,J as MAX_BODY_BYTES,M as MAX_OBSERVATIONS_PER_REQUEST,de as commitUploadStep,ne as sendableEntries,re as wireObservation};
