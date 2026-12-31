import{statSync as T}from"node:fs";import{Writable as y}from"node:stream";import{finalize as I,findTranscript as k,STILL_WRITING_MS as i}from"../commands/finalize.js";
import{goesOnHere as L}from"../held_sessions.js";import{dialectIsolates as g,loadTargetRecord as v,onlyWorkTree as P}from"../session_targets.js";const l=(e,n)=>{
try{return k(e.home,e.env,n)}catch{return null}};function d(e,n){const o=l(e,n);const t=o===null?void 0:T(o,{throwIfNoEntry:false})?.mtimeMs;return t===void 0?null:
e.now().getTime()-t}function E(e,n){const o=l(e,n);return o!==null&&L(e.home,e.env,n,o)}async function M(e,n,o,t=r=>new Promise(s=>setTimeout(s,r))){const r=d(e,
n);if(r===null)return false;if(r<i){await t(i-r+100);if((d(e,n)??0)<i)return false}const s=l(e,n);if(s===null)return false;const a=g(e.home,e.env,s)?e.cwd:P(v(e.
home,n));if(a===null)return false;const u=()=>new y({write:(c,_,h)=>h()});let f=false;const p=I({...e,cwd:a,colour:false,stdinIsTty:false,stdout:u(),stderr:u(),
ask:()=>Promise.reject(new Error("nobody is asked"))},["--session",n],{staysLocal:()=>void(f=true)}).then(()=>void 0,()=>void 0);let m;const w=new Promise(c=>m=
setTimeout(c,o));await Promise.race([p,w]);clearTimeout(m);return f?"local":true}export{M as closeLastTurn,E as keepsNewest,d as quietFor};
