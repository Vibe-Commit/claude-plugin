import{appendFileSync as a,mkdirSync as l,readFileSync as p}from"node:fs";import{dirname as f,join as i}from"node:path";import{machineDir as m,modeAt as u}from"./mode.js";
import{stateDir as h}from"./paths.js";const e=t=>i(h(t),"hook-clones");const w=t=>s(i(m(t),"local","state","hook-clones"));const y=t=>s(e(t));function s(t){try{
return p(t,"utf8").split("\n").flatMap(n=>{try{const o=JSON.parse(n);return typeof o==="string"?[o]:[]}catch{return[]}})}catch{return[]}}function x(t,n){if(u(t)!==
"local")return;try{const o=new Set(y(t));const c=[...new Set(n)].filter(r=>!o.has(r));if(c.length===0)return;l(f(e(t)),{recursive:true,mode:448});a(e(t),c.map(r=>`\

${JSON.stringify(r)}`).join(""),{mode:384})}catch{}}export{y as hookClones,w as localClones,x as noteHookClones};
