import{readFileSync as a}from"node:fs";import{join as u}from"node:path";import{claimPath as n,lockIsHeld as s}from"../lock_file.js";import{sessionFileStem as p,
targetsDir as f,uploaderLockPath as i}from"../paths.js";import{claimPath as D,lockIsHeld as I}from"../lock_file.js";const L=2e3;function m(t,r){return u(f(t),`${p(
r)}.writer.lock`)}async function M(t,r,e){const l=m(t,r);for(;;){const o=n(l,e.staleAfterMs);if(o!==null)return o;if(Date.now()>=e.deadlineAtMs)return null;await e.
wait(x)}}function P(t,r){return n(i(t,r),c)}const d=15e3;const c=4*d;function h(t,r,e=Date.now()){return s(i(t,r),c,e)}const x=20;function k(t){try{const{pid:r}=JSON.
parse(a(t,"utf8"));return typeof r==="number"&&r>0?r:null}catch{return null}}function R(t){try{process.kill(t,0);return true}catch(r){return r.code==="EPERM"}}export{L as STALE_MARGIN_MS,d as UPLOADER_BEAT_MS,c as UPLOADER_STALE_MS,D as claimPath,M as claimSessionWriter,P as claimUploader,R as isRunning,k as lockHolder,
I as lockIsHeld,m as sessionWriterLockPath,h as uploaderAlive};
