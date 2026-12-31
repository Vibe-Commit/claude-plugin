import{randomBytes as s}from"node:crypto";import{closeSync as p,linkSync as h,openSync as d,readFileSync as u,unlinkSync as l,writeFileSync as k}from"node:fs";import{
join as _}from"node:path";import{rootDir as w}from"../paths.js";const x=1e4;const y=x+5e3;const T=y+2e3;const m=20;function E(t){return _(w(t),"refresh.lock")}const S=t=>new Promise(
n=>{setTimeout(n,t)});function M(){return JSON.stringify({pid:process.pid,at:Date.now(),nonce:s(8).toString("hex")})}function g(t){try{const n=JSON.parse(t).at;
return typeof n==="number"?n:null}catch{return null}}function c(t){const n=M();const e=`${t}.${process.pid}.${s(6).toString("hex")}`;try{const r=d(e,"wx",384);try{
k(r,n)}finally{p(r)}}catch{return null}try{h(e,t)}catch{return null}finally{try{l(e)}catch{}}return n}function I(t,n){try{if(u(t,"utf8")!==n)return;l(t)}catch{}}
function L(t,n){try{if(u(t,"utf8")!==n)return;l(t)}catch{}}async function D(t,n,e=Date.now){const r=E(t);const a=e()+T;let i=c(r);while(i===null){let o;try{o=u(
r,"utf8")}catch{if(e()>=a)return{kind:"timeout"};await S(m);i=c(r);continue}const f=g(o);if(f===null||e()-f>y){I(r,o);i=c(r);if(i!==null)break}if(e()>=a)return{
kind:"timeout"};await S(m);i=c(r)}try{return{kind:"ok",value:await n()}}finally{L(r,i)}}export{x as REFRESH_REQUEST_TIMEOUT_MS,y as STALE_MS,T as WAIT_TIMEOUT_MS,E as refreshLockPath,D as withRefreshLock};
