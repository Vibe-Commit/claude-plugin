import{closeSync as S,mkdirSync as I,openSync as y,readdirSync as _,readFileSync as D,readSync as L,rmSync as T,utimesSync as z,writeFileSync as M}from"node:fs";
import{join as u}from"node:path";import{constants as F,zstdDecompressSync as g}from"node:zlib";import{isRunning as v}from"./hooks/fire_lock.js";import{packedCopyOf as k,
stateDir as A}from"./paths.js";const B=256*1024+64;class s extends Error{}let i=null;let x=false;const m=n=>u(A(n),"unpacked");function O(n){let t;try{t=_(m(n))}catch{
return}for(const r of t){if(r===String(process.pid)?i!==null:v(Number(r)))continue;p(u(m(n),r))}}function E(){if(i===null)return;const{folder:n}=i;i=null;p(n)}function p(n){
try{T(n,{recursive:true,force:true})}catch{}}async function q(n,t){if(i===null){O(n);i={folder:u(m(n),String(process.pid)),files:new Map,users:0};if(!x)process.
on("exit",E);x=true}const r=i;r.users+=1;try{return await t()}finally{r.users-=1;if(r.users===0)E()}}function H(n){const t=U(n);return t===null||typeof t==="str\
ing"?n:t.copy}const J=n=>U(n)==="failed";function U(n){if(i===null)return null;const t=i.files.get(n);if(t!==void 0)return t;const r=k(n);if(r===null)return null;
const e=u(i.folder,`${i.files.size}.jsonl`);let o={copy:e};try{Z(r,e)}catch(c){p(e);o=c instanceof s?"damaged":"failed"}i.files.set(n,o);return o}function Z(n,t){
const r=D(n.path);const e=N(r);I(u(t,".."),{recursive:true,mode:448});const o=y(t,"wx",384);try{for(const{from:c,to:l,size:f}of e){const a=j(r.subarray(c,l));if(f!==
null&&a.length!==f)throw new s;M(o,a)}}finally{S(o)}z(t,n.mtimeMs/1e3,n.mtimeMs/1e3)}function j(n){try{return g(n)}catch(t){const r=String(t.code);throw r.startsWith(
"ZSTD_error_")&&r!=="ZSTD_error_memory_allocation"?new s:t}}function K(n){const t=i===null?null:k(n);if(t===null)return null;let r;try{r=y(t.path,"r");const e=Buffer.
alloc(Math.min(B,t.size));const o=L(r,e,0,e.length,0);return g(e.subarray(0,o),{finishFlush:F.ZSTD_e_flush})}catch{return null}finally{if(r!==void 0)S(r)}}const C=4247762216;
function N(n){const t=[];let r=0;const e=o=>{if(r+o>n.length)throw new s;const c=r;r+=o;return c};while(r<n.length){const o=r;const c=n.readUInt32LE(e(4));if(c>=
407710288&&c<=407710303){e(n.readUInt32LE(e(4)));continue}if(c!==C)throw new s;const l=n[e(1)];const f=(l&32)!==0;if(!f)e(1);e([0,1,2,4][l&3]);const a=R(n,e,l>>
6,f);for(let h=false;!h;){const d=n.readUIntLE(e(3),3);h=(d&1)===1;const w=d>>1&3;if(w===3)throw new s;e(w===1?1:d>>3)}if((l&4)!==0)e(4);t.push({from:o,to:r,size:a})}
if(t.length===0)throw new s;return t}function R(n,t,r,e){if(r===0)return e?n[t(1)]:null;if(r===1)return n.readUInt16LE(t(2))+256;if(r===2)return n.readUInt32LE(
t(4));return Number(n.readBigUInt64LE(t(8)))}export{O as clearLeftUnpacked,J as couldntUnpack,H as onDisk,K as startOfPacked,q as withUnpacked};
