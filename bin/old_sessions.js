import{appendFileSync as R,existsSync as J,mkdirSync as k,readFileSync as w,rmSync as A,statSync as j}from"node:fs";import{dirname as b,join as L}from"node:path";
import{writeFileAtomic as M}from"./atomic_write.js";import{grantsUnreadable as _,isCaptureAllowed as C}from"./consent.js";import{readErased as E}from"./erased_list.js";
import{isRunning as H,lockHolder as F}from"./hooks/fire_lock.js";import{claimHeldForUs as h,claimPath as v,lockIsHeld as P}from"./lock_file.js";import{looksAtLocal as N,
switchesToCloud as $}from"./mode.js";import{onDisk as B}from"./packed_sessions.js";import{stateDir as U}from"./paths.js";const o=(r,t)=>L(U(r),"old-sessions",t);
const d=10*6e4;function y(r){const t=F(o(r,"lock"));return t!==null&&H(t)&&P(o(r,"lock"),d)}function ir(r){const t=o(r,"lock");const e=h(t);if(e?.refresh()===true)
return e;D(r);return v(t,d)??h(t)}function D(r){if(!y(r))A(o(r,"lock"),{force:true})}function cr(r,t){v(o(r,"lock"),d,t)}function u(r){try{const t=JSON.parse(w(
r,"utf8"));return t!==null&&typeof t==="object"?t:null}catch{return null}}function lr(r,t){k(b(o(r,"list.json")),{recursive:true,mode:448});M(o(r,"list.json"),JSON.
stringify(t),384)}function Y(r){const{repos:t,parents:e}=u(o(r,"list.json"))??{};return{repos:Array.isArray(t)?t:[],parents:Array.isArray(e)?e:[]}}function ar(r,t){
try{k(b(o(r,"progress.json")),{recursive:true,mode:448});M(o(r,"progress.json"),JSON.stringify({...t,by:process.pid}),384)}catch{}}function fr(r){const t=u(o(r,
"progress.json"));const e=y(r);if(t===null)return e?{done:0,of:0,failed:0,nowhere:0,never:0,running:e}:null;const n=s=>typeof s==="number"&&s>=0?s:0;return{done:n(
t.done),of:n(t.of),failed:n(t.failed),nowhere:n(t.nowhere),never:I(r),running:e}}const ur=({done:r,failed:t})=>Math.max(0,r-t);const m=r=>Array.isArray(r)?r.filter(
t=>t!==null&&typeof t==="object"):[];const q=r=>m(u(o(r,"progress.json"))?.never).filter(({id:t})=>typeof t==="string");function pr(r){const t=u(o(r,"progress.j\
son"));const e=n=>typeof n==="number"?n:0;return{left:m(t?.left),outside:e(t?.outside),silent:e(t?.silent)}}function g(r){const t=new Map;return({slug:e,commonDir:n,
clone:s})=>{if(typeof e!=="string"||typeof n!=="string"||typeof s!=="string")return false;const l=JSON.stringify([e,n,s]);const a=t.get(l)??C(r,{worktree:s,consent:n},
()=>e);t.set(l,a);return a}}function T(r,t=g(r)){const[e,n]=[q(r),E(r)];return e.filter(s=>n!=="unreadable"&&!n.has(s.id)&&(s.slug===void 0||t(s)))}const I=(r,t=g(
r))=>T(r,t).length;const dr=r=>T(r).flatMap(({lastMs:t,path:e})=>{try{if(typeof e==="string")return[j(e).mtimeMs]}catch{}return typeof t==="number"?[t]:[]});const O=999999;
function yr(r){if(N(r)||_(r))return null;const t=y(r)?F(o(r,"lock")):null;const e=(i,f)=>`${Math.min(i,O)}; running=${t===null?0:1}; failed=${Math.min(f,O)}`;const n=u(
o(r,"progress.json"));if(n===null)return J(o(r,"progress.json"))?null:e(t===null?0:1,0);const s=g(r);const l=i=>typeof i==="number"&&Number.isInteger(i)&&i>=0?i:
0;const a=Array.isArray(n.left)?m(n.left).filter(s).reduce((i,f)=>i+l(f.count),0)+l(n.outside)+l(n.silent):Math.max(0,l(n.of)-l(n.done))+l(n.failed);return e(t!==
null&&n.by!==t?Math.max(1,a):a,I(r,s))}function mr(r){try{const t=w(o(r,"next"),"utf8").split("\n").filter(e=>e!=="");A(o(r,"next"),{force:true});return t}catch{
return[]}}function z(r,t){try{R(o(r,"next"),t.map(e=>`${e}
`).join(""),{mode:384})}catch{}}const G=12*1024*1024;const K=8e3;function Q(r,t){try{return N(r)&&j(B(t)).mtimeMs>=($(r).at(-1)??Infinity)}catch{return false}}async function gr(r,t,e){
let n;try{n=JSON.parse(e)}catch{return false}if(!Array.isArray(n))return false;const s=new Set(n.filter(c=>typeof c==="string"));const{repos:l,parents:a}=Y(r);const i=[
...l,...a].filter(({sessionId:c,path:p})=>c!==null&&s.has(c)&&!Q(r,p));if(i.length===0)return false;const f=i.reduce((c,{size:p})=>c+p,0)<=G;let x;const S=f&&await Promise.
race([import("./commands/read_old_sessions.js").then(({readThese:c})=>c(r,t,i)).catch(()=>false),new Promise(c=>{x=setTimeout(()=>c(false),K)})]);clearTimeout(x);
if(!S)z(r,i.map(({sessionId:c})=>c));return S}export{z as askFor,ir as claimReading,D as clearDeadLock,cr as holdFor,pr as leftBefore,q as neverRead,dr as neverReadEnds,yr as oldSessionsLeft,gr as readFirst,
ur as readIn,Y as readList,fr as readingNow,lr as saveList,ar as saveProgress,mr as takeAskedFor};
