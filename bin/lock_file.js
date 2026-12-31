import{closeSync as a,linkSync as w,mkdirSync as x,openSync as y,readFileSync as u,renameSync as N,unlinkSync as l,writeFileSync as d}from"node:fs";import{randomBytes as i}from"node:crypto";
import{join as O}from"node:path";function k(t,r,n=process.pid){const e=i(8).toString("hex");const c=JSON.stringify({pid:n,at:Date.now(),staleAfterMs:r,nonce:e});
if(!m(t,c)){const o=p(t);if(o!==null&&o!=="gone"&&Date.now()-o.at<=(o.staleAfterMs??r))return null;if(o!=="gone"){try{l(t)}catch{return null}}if(!m(t,c))return null}
return S(t,e)}function D(t){try{const{pid:r,nonce:n}=JSON.parse(u(t,"utf8"));return r===process.pid&&typeof n==="string"?S(t,n):null}catch{return null}}function S(t,r){
const n=()=>{try{const o=JSON.parse(u(t,"utf8"));return o!==null&&typeof o==="object"&&o.nonce===r?{parsed:o}:null}catch{return null}};let e=false;let c=false;return{
release:()=>{if(e)return;e=true;try{if(n()!==null)l(t)}catch{}},refresh:()=>{if(e||c)return false;try{const o=n();if(o===null){c=true;return false}const g=JSON.
stringify({...o.parsed,at:Date.now()});const s=`${t}.${process.pid}.${i(6).toString("hex")}`;const f=y(s,"wx",384);try{d(f,g)}finally{a(f)}try{N(s,t)}catch(h){try{
l(s)}catch{}throw h}return true}catch{c=true;return false}}}}function J(t,r,n=Date.now()){const e=p(t);return e!==null&&e!=="gone"&&n-e.at<=(e.staleAfterMs??r)}
function m(t,r){const n=`${t}.${process.pid}.${i(6).toString("hex")}`;try{x(O(t,".."),{recursive:true,mode:448});const e=y(n,"wx",384);try{d(e,r)}finally{a(e)}}catch{
return false}try{w(n,t);return true}catch{return false}finally{try{l(n)}catch{}}}const b=10*6e4;function p(t){try{const r=JSON.parse(u(t,"utf8"));if(typeof r.at!==
"number")return null;const n=r.staleAfterMs;const e=typeof n==="number"&&Number.isFinite(n)&&n>0?Math.min(n,b):null;return{at:r.at,staleAfterMs:e}}catch(r){return r.
code==="ENOENT"?"gone":null}}export{D as claimHeldForUs,k as claimPath,J as lockIsHeld};
