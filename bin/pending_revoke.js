import{chmodSync as v,mkdirSync as O,readFileSync as x,unlinkSync as T}from"node:fs";import{writeFileAtomic as h}from"./atomic_write.js";import{envCredentialToken as E,
fileCredentialToken as A,IngestCredential as L,INGEST_TOKEN_PREFIX as P,normalizedCredentialToken as C}from"./credential.js";import{LEASE_MS as D,leased as M,readPendingRevokes as R,
readQueue as a}from"./pending_revoke_file.js";import{REVOKE_TIMEOUT_MS as l,selfRevokeOutcome as I}from"./oauth/retire.js";import{claimPath as b}from"./hooks/fire_lock.js";
import{credentialsPath as q,pendingRevokeLockPath as K,pendingRevokePath as w,rootDir as _}from"./paths.js";import{isAllowedIngestUrl as N}from"./post.js";import{
readPendingRevokes as ce}from"./pending_revoke_file.js";const F=8;const U=91*24*60*60*1e3;function p(e,n){if(n.length===0){try{T(w(e))}catch{}return}O(_(e),{recursive:true,
mode:448});v(_(e),448);h(w(e),`${JSON.stringify({revokes:n},null,2)}
`,384)}const z=2e3;const G=3e3;const W=20;function g(e,n){const t=K(e);const r=Date.now()+z;for(;;){const o=b(t,G);if(o!==null){try{return n()}finally{o.release()}}
if(Date.now()>=r)return null;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,W)}}function X(e){const n=a(e);if(n.kind==="refused")return{kind:"refused",
read:n.read,path:w(e)};return{kind:"open",rows:n.kind==="ok"?n.rows:[]}}function re(e,n,t,r,o={}){try{const s=n.expose();if(!s.startsWith(P))return{kind:"failed"};
const d=g(e,()=>{const u=X(e);if(u.kind==="refused")return{kind:"refused",read:u.read};const c=u.rows;if(c.some(f=>f.token===s))return{kind:"written"};if(c.length>=
F)return{kind:"full"};const i=o.lease===true?{pid:process.pid,lease_until:new Date(r.getTime()+D).toISOString()}:null;p(e,[...c,{token:s,minted_at:r.toISOString(),
origin:new URL(t).origin,lease:i}]);return{kind:"written"}});return d??{kind:"failed"}}catch{return{kind:"failed"}}}function k(e,n){B(e,new Set([n]))}function J(e,n){
try{g(e,()=>{const t=a(e);if(t.kind!=="ok"||!t.rows.some(r=>r.token===n&&r.lease!==null))return;p(e,t.rows.map(r=>r.token===n?{...r,lease:null}:r))})}catch{}}function oe(e,n){
const t=a(e);if(t.kind==="refused")return"unusable";return t.kind==="ok"&&t.rows.some(r=>r.token===n)?"held":"gone"}function B(e,n){try{g(e,()=>{const t=a(e);if(t.
kind!=="ok")return;const r=t.rows.filter(o=>!n.has(o.token));if(r.length!==t.rows.length)p(e,r)})}catch{}}async function S(e,n,t,r){if(!N(e))return null;const o=await I(
e,new L(n,"file"),{fetch:t,timeoutMs:r});return o.kind==="retired"||o.kind==="gone"?"revoked":o.kind==="unknown"?"unrevocable":null}function H(e,n){const t=new Set;
try{const o=x(q(e),"utf8");try{const d=JSON.parse(o)?.token;if(typeof d==="string"&&d!=="")t.add(d)}catch{}const s=A(o);if(s!==null)t.add(s)}catch{}const r=E(n);
if(r!==null)t.add(r);return t}function Q(e,n){if(n.has(e))return true;const t=C(e);return t!==null&&n.has(t)}async function ie(e,n,t,r){const o=n.expose();let s=null;
try{const d=a(e);const u=d.kind==="ok"?d.rows.find(i=>i.token===o):void 0;if(d.kind==="refused"&&d.read.kind==="insecure-file")s=d.read;if(u!==void 0){const i=await S(
u.origin,o,r,l);if(i!==null){k(e,o);return{kind:i,insecure:s}}J(e,o);return{kind:"waiting",insecure:s}}const c=await S(t,o,r,l);return{kind:c??"orphan",insecure:s}}catch{
return{kind:"orphan",insecure:s}}}async function se(e,n,t,r,o=l){try{const s=a(e);if(s.kind!=="ok")return 0;const d=Date.now();for(const u of s.rows){const c=a(
e);if(c.kind!=="ok")break;const i=c.rows.find(m=>m.token===u.token);if(i===void 0)continue;if(Q(i.token,H(e,n))){k(e,i.token);continue}if(M(i,r))continue;const f=r.
getTime()-Date.parse(i.minted_at);if(Number.isFinite(f)&&f>U){k(e,i.token);continue}const y=o-(Date.now()-d);if(y<=0)break;if(await S(i.origin,i.token,t,y)!==null)
k(e,i.token)}return R(e).length}catch{return R(e).length}}export{F as MAX_ROWS,z as RECORD_LOCK_WAIT_MS,l as REVOKE_TIMEOUT_MS,re as addPendingRevoke,oe as holdsRow,ce as readPendingRevokes,X as recordGate,J as releaseLease,
k as removePendingRevoke,se as retryPendingRevokes,ie as revokeHeld,g as withRecordLock};
