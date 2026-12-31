import{join as u}from"node:path";import{appendEvents as f,sumRun as l}from"./event_tally.js";import{repoSessionsDir as o}from"./paths.js";const a="inferred-skip\
ped.tally";const p=["oversize","sha256","set_aside","pruned"];const d={reasons:new Set(p),legacy:n=>{if(!(Number.isSafeInteger(n.oversize)&&Number.isSafeInteger(
n.sha256)&&typeof n.at==="number"&&Number.isFinite(n.at)))return null;const t=e=>Number.isSafeInteger(e)?e:0;return p.map(e=>({r:e,n:t(n[e]),at:n.at})).filter(e=>e.
n>0)}};function h(n,t,e,s=Date.now(),r=1){try{const i=o(n,t);if(i===null)return;f(u(i,a),d,[{r:e,n:r}],s)}catch{}}function N(n,t,e){const s=o(n,t);if(s===null)return null;
const r=l(u(s,a),d,e);if(r===null||r.oversize===0&&r.sha256===0&&r.set_aside===0&&r.pruned===0)return null;return{oversize:r.oversize,sha256:r.sha256,set_aside:r.
set_aside,pruned:r.pruned}}export{N as readInferredSkipped,h as recordInferredSkipped};
