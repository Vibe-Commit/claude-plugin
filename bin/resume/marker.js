import{createHmac as y,randomBytes as N,timingSafeEqual as C}from"node:crypto";import{sealKey as i}from"../seal_key.js";const L="vibecommit/resume-marker/v1";const s=8;
const l=16;const $=2*(s+l);const u=32;const a=36;const o="[VibeCommit: continued from conversation:";const f="[VibeCommit: end of the carried-over part";const d=t=>[
...t].map(e=>String.fromCharCode(97+(e>>4),97+(e&15))).join("");const m=(t,e)=>t.length===e&&[...t].every(n=>n>="a"&&n<="p");const b=t=>Buffer.from(Array.from({
length:t.length/2},(e,n)=>t.charCodeAt(2*n)-97<<4|t.charCodeAt(2*n+1)-97));const E=(t,e)=>y("sha256",t).update(L).update(e).digest().subarray(0,l);function v(t){
const e=i(t,true);if(e===null)return null;const n=N(s);return d(Buffer.concat([n,E(e,n)]))}function h(t,e){const n=i(t,false);if(n===null)return false;const r=b(
e);return C(r.subarray(s),E(n,r.subarray(0,s)))}const S=(t,e)=>`${o}${d(Buffer.from(t.replaceAll("-",""),"hex"))} \xB7 ${e}]`;const T=t=>`${f} \xB7 ${t}]`;const D=t=>t.
length===a&&[...t].every((e,n)=>[8,13,18,23].includes(n)?e==="-":"0123456789abcdef".includes(e));function p(t,e){const n=`${t} \xB7 `;const r=e.slice(n.length,-1);
return e.startsWith(n)&&e.endsWith("]")&&m(r,$)?r:null}function g(t){const e=t.slice(o.length,o.length+u);return t.startsWith(o)&&m(e,u)?p(o+e,t):null}function x(t,e){
const n=e.trim();if(!n.startsWith(o))return null;const r=g(n);return r!==null&&h(t,r)?{code:r}:"damaged"}function B(t,e){const n=p(f,e.trim());return n!==null&&
h(t,n)?n:null}const c="Go on with the recorded session conversation:";const _=t=>`${c}${t}.`;function H(t,e){const n=t.trim();if(g(n)!==null)return true;const r=n.
slice(c.length,c.length+a);return D(r)&&n===`${_(r)} ${e}`}export{f as END_NEEDLE,o as START_NEEDLE,T as endLine,H as isEarlierLink,v as newCode,_ as openingLine,B as readEnd,x as readStart,S as startLine};
