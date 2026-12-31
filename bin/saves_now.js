import{existsSync as l}from"node:fs";import{outboxWrittenSince as u}from"./commit_outbox.js";import{WAITS as S}from"./copy/index.js";import{firingSessions as d,
readCursor as c,readFirings as p}from"./firing.js";import{sessionFiringsPath as g}from"./paths.js";import{ingestUrl as m}from"./post.js";import{sayWait as _}from"./terminal.js";
import{otherAccountOf as w,uploadIdentity as A}from"./upload_account.js";const T=1e4;const y=5e3;const M=100;const W=1e3;function x(t,i){const o=m(i);if(o===null)
return[];const s=Date.now()-T;const f=d(t,s).flatMap(n=>{const r=p(t,n,c(t,n).offset).firings.at(-1);if(r===void 0||w(t,{url:o,env:i},r.firing.id)!==null)return[];
return[()=>c(t,n).offset>=r.end||!l(g(t,n))]});const e=A(t,{url:o,env:i});return[...f,...(e===null?[]:u(t,e,s)).map(n=>()=>!l(n))]}async function b(t,i,o){const s=[
...o,...x(t,i)];const f=Date.now();let e=false;for(;;){const n=s.filter(a=>!a());const r=Date.now()-f;if(n.length===0||r<0||r>=y)return n.length<s.length;if(!e&&
r>=W){_(S.stillSaving);e=true}await new Promise(a=>setTimeout(a,M))}}export{x as savesNow,b as whenSaved};
