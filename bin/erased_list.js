import{chmodSync as m,mkdirSync as y,readFileSync as S,statSync as p}from"node:fs";import{join as w}from"node:path";import{writeFileAtomic as h}from"./atomic_write.js";
import{claimPath as E}from"./hooks/fire_lock.js";import{deletedPath as u,machineDir as a}from"./mode.js";import{forgetStruck as _}from"./off_times.js";const l=t=>w(
a(t),"erased-sessions");function d(t,r=l(t)){try{return new Set(S(r,"utf8").split("\n").filter(e=>e!==""))}catch(e){return e.code==="ENOENT"?new Set:"unreadable"}}
function P(t){try{return p(u(t),{throwIfNoEntry:false})?.mtimeMs??Infinity}catch{return null}}function T(t,r){const e=d(t);return e==="unreadable"||e.has(r)}const A=/^[^\s]{1,200}$/;
const L=15e3;const x=2e3;const I=10;function b(t,r){for(const e=Date.now()+x;;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,I)){const n=E(`${t}.lock`,
L);if(n!==null){try{return r()}finally{n.release()}}if(Date.now()>=e)return false}}function z(t,r,e=l(t)){const n=(r.add??[]).filter(o=>A.test(o));const c=new Set(
r.remove??[]);if(n.length===0&&c.size===0)return true;try{y(a(t),{recursive:true,mode:448});m(a(t),448)}catch{return false}const f=b(e,()=>{const o=d(t,e);if(o===
"unreadable")return false;const s=new Set([...[...o].filter(i=>!c.has(i)),...n]);if(s.size===o.size&&[...s].every(i=>o.has(i)))return true;try{h(e,[...s].map(i=>`${i}\

`).join(""),384);return true}catch{return false}});if(f)_(t,n);return f}export{z as changeErased,P as deletedLastAt,u as deletedPath,l as erasedPath,T as isErased,d as readErased};
