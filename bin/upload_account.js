import{mkdirSync as q,readFileSync as y,rmSync as N}from"node:fs";import{writeFileAtomic as x}from"./atomic_write.js";import{credentialSourceOf as A,identityDigest as a}from"./identity.js";
import{stateDir as g,uploadAccountPath as f}from"./paths.js";import{credentialFingerprint as p}from"./post.js";const m=e=>e.trim().toLowerCase();const s="?";const w=e=>`\
credential:${e}`;const O=e=>e!==s&&!e.startsWith("credential:");const d={account:s,credential:"",queues:{[s]:s}};function i(e){let n;try{n=y(f(e),"utf8")}catch(t){
return t.code==="ENOENT"?null:d}try{const{account:t,credential:u,queues:r,since:c}=JSON.parse(n);if(typeof t!=="string"||typeof u!=="string"||typeof r!=="object")
return d;const o=Object.entries(r).filter(l=>typeof l[1]==="string");if(!o.some(([l])=>l===t))return d;return{account:t,credential:u,queues:Object.fromEntries(o),
...typeof c==="number"?{since:c}:{}}}catch{return d}}function E(e){const n=i(e);return n===null?null:n.queues[n.account]||null}function D(e){const n=i(e);return n===
null||Object.keys(n.queues).length===1&&n.queues[n.account]===""}function J(e,n){return a({...n,account:E(e)})}function S(e,n,t){const u=i(e);if(t.source==="fil\
e"&&u!==null&&u.credential!==p(t))return null;return a({...n,account:u===null?null:u.queues[u.account]||null})}const M=(e,{url:n,env:{VIBECOMMIT_TOKEN:t}},u)=>S(
e,{url:n,env:t===void 0?{}:{VIBECOMMIT_TOKEN:t}},u);function U(e,n){const t=n.source==="file"?i(e):null;return t===null||t.credential===p(n)}function B(e,n,t){const u=A(
n.env)==="file"?i(e):null;if(u===null)return null;const r=Object.entries(u.queues).find(([,c])=>a({...n,account:c||null})===t)?.[0];if(r===void 0||r===u.account)
return null;return O(r)?r:""}function F(e){const n=i(e)?.account??s;return O(n)?n:null}function K(e){return i(e)?.since??0}function R(e,n){const t=f(e);const u=i(
e);const r=h(u,n);if(u!==null&&JSON.stringify(r)===JSON.stringify(u))return()=>{};q(g(e),{recursive:true,mode:448});const c=o=>x(t,`${JSON.stringify(o)}
`,384);c(r);return()=>{if(u===null)N(t,{force:true});else c(u)}}function h(e,n){const t=n.fingerprint;const u=w(t);if(n.account===null&&e?.credential===t)return e;
const r=n.account===null?u:m(n.account);if(e===null){const o=n.previous===void 0?r:n.previous===null?s:m(n.previous);return{account:r,credential:t,queues:{[o]:"",
...o===r?{}:{[r]:r}}}}if(r===e.account)return{...e,credential:t};const c=Date.now();if(Object.hasOwn(e.queues,r))return{account:r,credential:t,queues:e.queues,since:c};
if(e.account===u){const{[u]:o,...l}=e.queues;return{...e,account:r,credential:t,queues:{...l,[r]:o??r}}}return{account:r,credential:t,queues:{...e.queues,[r]:r},
since:c}}export{M as boundAccount,S as boundIdentity,D as hadOneAccount,U as isRecordedCredential,B as otherAccountOf,E as queueAccount,R as recordUploadAccount,F as recordedAccount,
K as recordedSince,J as uploadIdentity};
