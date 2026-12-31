import{mkdirSync as f,readFileSync as d}from"node:fs";import{writeFileAtomic as p}from"./atomic_write.js";import{loadCredential as _}from"./credential.js";import{
credentialMetaPath as a,stateDir as x}from"./paths.js";import{credentialFingerprint as g}from"./post.js";const c=t=>typeof t==="string"&&t!==""?t:null;function m(t){
if(typeof t!=="object"||t===null||Array.isArray(t))return null;const e=t;const n=c(e.seen_at);if(n===null)return null;return{expires_at:c(e.expires_at),credential_id:c(
e.credential_id),org_id:c(e.org_id),account:c(e.account),seen_at:n}}function l(t){let e;try{e=JSON.parse(d(a(t),"utf8"))}catch{return{}}if(typeof e!=="object"||
e===null||Array.isArray(e))return{};const n={};for(const[i,o]of Object.entries(e)){const r=m(o);if(r!==null)n[i]=r}return n}function y(t,e){return l(t)[e]??null}
function S(t,e,n,i=[]){try{const o=new Set([e,...i]);const r={};for(const[u,s]of Object.entries(l(t))){if(o.has(u))r[u]=s}r[e]=n;f(x(t),{recursive:true,mode:448});
p(a(t),`${JSON.stringify(r,null,2)}
`,384);return true}catch{return false}}function D(t,e){const n=[];for(const i of[e,{}]){const o=_({env:i,home:t});if(o.kind==="ok")n.push(g(o.credential))}return n}
const F=14*24*60*60*1e3;const N=24*60*60*1e3;const M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function E(t){const e=Date.parse(
t);if(!Number.isFinite(e))return null;const n=new Date(e);return`${n.getUTCDate()} ${M[n.getUTCMonth()]} ${n.getUTCFullYear()}`}function J(t,e){const n=t?.expires_at??
null;if(n===null)return null;const i=Date.parse(n);if(!Number.isFinite(i)||i<=e||i-e>F)return null;return n}function j(t,e,n,i,o){try{if(!Number.isFinite(Date.parse(
i)))return null;const r=y(t,n);if(r!==null&&r.expires_at===i&&o.getTime()-Date.parse(r.seen_at)<N){return r}const u={expires_at:i,credential_id:r?.credential_id??
null,org_id:r?.org_id??null,account:r?.account??null,seen_at:o.toISOString()};return S(t,n,u,D(t,e))?u:r}catch{return null}}export{F as CREDENTIAL_ENDING_WINDOW_MS,E as endDateText,J as endingSoon,D as loadedFingerprints,y as metaFor,j as noteCredentialExpiry,l as readCredentialMeta,
S as recordCredentialMeta};
