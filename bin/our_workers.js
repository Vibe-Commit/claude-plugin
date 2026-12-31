import{execFileSync as u}from"node:child_process";import{readdirSync as l,rmSync as a}from"node:fs";import{join as i}from"node:path";import{isRunning as m,lockHolder as c}from"./hooks/fire_lock.js";
import{targetsDirIn as d}from"./paths.js";const w=5e3;const g=50;const k=/[\\/](?:index\.js|vibecommit) (?:__upload-worker|__read-old-sessions)(?: --local)?\s*$/;
function f(o){try{return k.test(u("ps",["-ww","-o","args=","-p",String(o)],{encoding:"utf8",timeout:2e3,stdio:["ignore","pipe","ignore"]}))}catch{return false}}
function p(o){const t=d(o);const r=[i(o,"old-sessions","lock")];const s=[];try{for(const n of l(t))if(n.endsWith(".lock"))(n.startsWith("uploader.")?r:s).push(i(
t,n))}catch{}return{own:r,sessions:s}}function e(o){return p(o).own.flatMap(t=>{const r=c(t);return r!==null&&r!==process.pid&&m(r)?[r]:[]})}function h(o){for(const t of e(
o)){try{if(!f(t))continue;process.kill(t);const{own:r,sessions:s}=p(o);for(const n of[...r,...s])if(c(n)===t)a(n,{force:true})}catch{}}}async function x(o){const t=Date.
now()+w;const r=new Set(e(o).filter(n=>!f(n)));const s=()=>e(o).some(n=>!r.has(n));while(s()&&Date.now()<t)await new Promise(n=>setTimeout(n,g));if(s())h(o)}export{x as endWorkers,h as endWorkersNow,f as isOurWorker};
