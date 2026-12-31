import{chmodSync as d,mkdirSync as m,readFileSync as y,statSync as S}from"node:fs";import{join as w}from"node:path";import{writeFileAtomic as h}from"./atomic_write.js";
import{claimPath as p}from"./hooks/fire_lock.js";import{deletedPath as f,machineDir as a}from"./mode.js";const u=e=>w(a(e),"erased-sessions");function l(e,r=u(e)){
try{return new Set(y(r,"utf8").split("\n").filter(t=>t!==""))}catch(t){return t.code==="ENOENT"?new Set:"unreadable"}}function O(e){try{return S(f(e),{throwIfNoEntry:false})?.
mtimeMs??Infinity}catch{return null}}function P(e,r){const t=l(e);return t==="unreadable"||t.has(r)}const E=/^[^\s]{1,200}$/;const _=15e3;const A=2e3;const L=10;
function x(e,r){for(const t=Date.now()+A;;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,L)){const o=p(`${e}.lock`,_);if(o!==null){try{return r()}finally{
o.release()}}if(Date.now()>=t)return false}}function T(e,r,t=u(e)){const o=(r.add??[]).filter(n=>E.test(n));const c=new Set(r.remove??[]);if(o.length===0&&c.size===
0)return true;try{m(a(e),{recursive:true,mode:448});d(a(e),448)}catch{return false}return x(t,()=>{const n=l(e,t);if(n==="unreadable")return false;const s=new Set(
[...[...n].filter(i=>!c.has(i)),...o]);if(s.size===n.size&&[...s].every(i=>n.has(i)))return true;try{h(t,[...s].map(i=>`${i}
`).join(""),384);return true}catch{return false}})}export{T as changeErased,O as deletedLastAt,f as deletedPath,u as erasedPath,P as isErased,l as readErased};
