import{mkdirSync as a,readFileSync as f}from"node:fs";import{dirname as l}from"node:path";import{writeFileAtomic as m}from"./atomic_write.js";import{clearOutboxFor as S,
clearOutboxWhere as K}from"./commit_outbox.js";import{loadCredential as O}from"./credential.js";import{normalizeSlug as A,ownerOfSlug as y,readGrants as E}from"./consent.js";
import{applyLineKeys as _,dropLineKeyEverywhere as I}from"./line_keys.js";import{withMachineLock as L,withMachineLockOrProceed as N}from"./machine_lock.js";import{
grantsEpochsPath as u,localRevocationPath as d}from"./paths.js";import{credentialFingerprint as v}from"./post.js";import{modeAt as k}from"./mode.js";import{slugConsent as P}from"./slug_consent.js";
import{boundAccount as R,boundIdentity as j}from"./upload_account.js";const q=2e3;const C=300;function s(n){try{const e=Number(f(d(n),"utf8").trim());return Number.
isSafeInteger(e)&&e>=0?e:0}catch{return 0}}function F(n){try{a(l(d(n)),{recursive:true,mode:448});m(d(n),`${s(n)+1}
`,384)}catch{}}function X(n,e,r=new Set){try{N(n,q,()=>{F(n);S(n,e,r);I(n,e,r)})}catch{}}function p(n){try{const e=JSON.parse(f(u(n),"utf8"));if(e===null||typeof e!==
"object"||Array.isArray(e))return{};return Object.fromEntries(Object.entries(e).filter(r=>typeof r[1]==="number"&&Number.isSafeInteger(r[1])))}catch{return{}}}function M(n,e,r){
try{a(l(u(n)),{recursive:true,mode:448});m(u(n),`${JSON.stringify({...p(n),...Object.fromEntries(e.map(o=>[o,r]))})}
`,384)}catch{}}function Z(n,e){const r=e.env===void 0||e.url===void 0?null:R(n,{url:e.url,env:e.env},e.credential);return{seq:s(n),identity:e.identity,account:r??
e.identity,fingerprint:v(e.credential),...e.env===void 0?{}:{env:e.env},...e.url===void 0?{}:{url:e.url}}}function T(n,e,r){if(s(n)!==e.seq)return false;if(e.env!==
void 0&&e.url!==void 0){const t=O({env:e.env,home:n});if(t.kind!=="ok"||v(t.credential)!==e.fingerprint)return false;if(j(n,{url:e.url,env:e.env},t.credential)!==
e.identity)return false}const o=p(n);return[e.identity,e.account].every(t=>r>=(o[t]??0))}function ee(n,e,r,o){try{const t=L(n,C,()=>{if(!T(n,e,r))return false;o();
M(n,[e.identity,e.account],r);return true});return t.kind==="ran"&&t.value}catch{return false}}function ne(n,e){try{if(e.lineKeys===void 0)return e;const r=P(n);
return{...e,lineKeys:{keys:e.lineKeys.keys.filter(o=>!e.excluded.includes(o.repo)&&r(o.repo)),omitted:e.lineKeys.omitted}}}catch{const{lineKeys:r,...o}=e;return o}}
function re(n,e,r,o){try{if(r.lineKeys!==void 0){_(n,e,r.lineKeys,o,{owners:r.owners,repos:r.repos,excluded:r.excluded})}if(k(n)==="local")return;const t=E(n);const g=t.
kind==="ok"&&t.grants.synced_at!==null;const w=t.kind==="ok"?t.grants.pending:[];const b=i=>r.repos.includes(i)||r.owners.includes(y(i));const x=i=>w.some(c=>c.
op==="grant"&&(c.kind==="repo"?A(c.value)===i:c.value===y(i)));K(n,e,i=>r.excluded.includes(i)||g&&!b(i)&&!x(i))}catch{}}export{re as applyGrantsReply,ee as applyIfCurrent,ne as keysAllowedNow,Z as openTicket,s as revocationSeq,X as revokeRepoLocally};
