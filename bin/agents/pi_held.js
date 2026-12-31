import{randomBytes as N}from"node:crypto";import{closeSync as A,constants as F,existsSync as M,fstatSync as _,linkSync as I,mkdirSync as L,openSync as B,readFileSync as C,
rmSync as D,writeFileSync as T}from"node:fs";import{basename as m,dirname as W}from"node:path";import{writeFileAtomic as $}from"../atomic_write.js";import{piFactPath as y,
piSessionOf as x}from"../paths.js";import{physicalPath as O}from"../physical_path.js";import{linesFrom as u,linesWith as j,parsedLine as d}from"../session_lines.js";
import{readPiSession as w}from"./pi_file.js";const J=6e4;const f=t=>typeof t==="object"&&t!==null&&!Array.isArray(t);function a(t,e,n){try{return C(y(t,e,n),"ut\
f8")}catch(r){if(r.code==="ENOENT")return null;throw r}}function g(t,e,n,r){const o=y(t,e,n);const i=`${o}.${process.pid}.${N(4).toString("hex")}`;try{L(W(o),{recursive:true,
mode:448});T(i,r,{mode:384,flag:"wx"});I(i,o)}catch(l){if(l.code!=="EEXIST")throw l}finally{D(i,{force:true})}return a(t,e,n)}const S=(t,e,n)=>{const r=a(t,e,n);
if(r===null)return null;const o=Number(r);if(!Number.isSafeInteger(o)||o<0||String(o)!==r)throw new Error("what is kept about this session is damaged");return o};
function tn(t,e){const n=w(e);if(n===null||g(t,n.id,"file",m(e))!==m(e))return false;if(n.oldForm){let r=0;p(e,(o,i)=>{for(const l of u(o,0,i))if(d(l.bytes)!==null)
r+=1});$(y(t,n.id,"lines"),String(r),384)}return true}function p(t,e){const n=B(t,F.O_RDONLY|F.O_NONBLOCK);try{const r=_(n);if(!r.isFile())throw new Error("not \
a file");return e(n,r.size)}finally{A(n)}}const K=(t,e)=>a(t,e,"file");function E(t,e){const n=x(e);const r=n===null?null:K(t,n);return r!==null&&r!==m(e)}const k=(t,e)=>{
if(t===e)return true;const n=O(t);return n!==null&&n===O(e)};function U(t){const e=new Set;try{p(t,(n,r)=>{for(const o of u(n,0,r)){const i=d(o.bytes);if(f(i)&&
typeof i.id==="string")e.add(i.id)}})}catch{}return e}function v(t,e,n){let r=0;for(const o of u(t,0,e)){if(n===0)break;n-=1;r=o.end}return{from:0,to:r}}function H(t,e,n,r){
if(n.parent===null)return null;const o=u(t,0,e).next().value.end;let i=o;if(r!==null){for(const s of u(t,o,e)){if(s.end===r)return{from:o,to:r};if(s.end>r)break}
throw new Error("what is kept about this session is damaged")}const l=U(n.parent);for(const s of l.size===0?[]:u(t,o,e)){const c=d(s.bytes);if(!f(c)||!l.has(c.type===
"label"&&!l.has(c.id)?c.targetId:c.id))break;i=s.end}for(const s of u(t,i,e)){const c=d(s.bytes);if(f(c)&&Date.parse(String(c.timestamp))<n.startedMs)i=s.end}return{
from:o,to:i}}const h="<cwd>\n";const b="\n</cwd>";function R(t){const e=d(t);const n=f(e)&&e.type==="message"&&f(e.message)?e.message:null;const r=n?.role==="sy\
stem"&&f(n.sections)?n.sections.cwd:null;const o=typeof r==="string"?r.trim():"";return o.startsWith(h)&&o.endsWith(b)&&o.length>h.length+b.length?o.slice(h.length,
-b.length):null}function X(t,e,n,r){const o=r.cwd.replaceAll("\\","/");for(const i of j(t,"<cwd>",e,n,n)){const l=R(i.bytes);if(l!==null&&!k(l,o))return i.start}
return null}function en(t,e){const n=x(e)??"";return JSON.stringify(["copied","stop","file","lines"].map(r=>a(t,n,r)))}function P(t,e,n,r){const o=w(e);if(o===null)
throw new Error("not a session file Pi wrote");if(E(t,e))throw new Error("another file is recorded under this session's id");const i=o.oldForm?null:S(t,o.id,"li\
nes");const l=i===null?H(n,r,o,S(t,o.id,"copied")):v(n,r,i);const s=[X(n,l?.to??0,r,o),S(t,o.id,"stop")].filter(c=>c!==null);return{recorded:l===null||l.to===l.
from?null:l,until:s.length===0?null:Math.min(...s)}}function rn(t,e,n){try{if(a(t,e,"stop")!==null||n!==null&&E(t,n))return true;return n!==null&&M(n)&&p(n,(r,o)=>P(
t,n,r,o)).until!==null}catch{return true}}function on(t,e,n){const r=w(e);if(r===null)return;const o=n.nowMs-r.startedMs;if(n.opened!==null&&r.parent!==null&&o>=
0&&o<J)g(t,r.id,"copied",String(n.opened));if(k(n.cwd,r.cwd))return;if(n.opened===null&&p(e,(i,l)=>P(t,e,i,l)).until!==null)return;g(t,r.id,"stop",String(n.opened??
0))}export{tn as claimPiFile,rn as goesUnrecorded,E as isAnotherPiFile,on as keepFromPi,en as piFactsOf,P as piHeld,K as recordedPiFile};
