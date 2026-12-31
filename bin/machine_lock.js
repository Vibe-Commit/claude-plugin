import{mkdirSync as c}from"node:fs";import{join as a}from"node:path";import{claimPath as u}from"./hooks/fire_lock.js";import{stateDir as i}from"./paths.js";const f=15e3;
const l=10;function m(r){return a(i(r),"machine.lock")}function s(r){Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,r)}function k(r,o,t){try{c(i(r),{
recursive:true,mode:448})}catch{return{kind:"busy"}}const n=Date.now()+o;for(;;){const e=u(m(r),f);if(e!==null){try{return{kind:"ran",value:t()}}finally{e.release()}}
if(Date.now()>=n)return{kind:"busy"};s(l)}}function w(r,o,t){const n=k(r,o,t);return n.kind==="ran"?n.value:t()}export{f as LOCK_STALE_MS,k as withMachineLock,w as withMachineLockOrProceed};
