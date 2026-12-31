import{existsSync as u,statSync as c}from"node:fs";import{dirname as l,isAbsolute as a,join as d}from"node:path";import{nearestExistingPhysical as m}from"./physical_path.js";
function b(i,o){if(!a(i))return null;const r=m(i);if(r===null)return null;const s=[];let t=r;try{if(!c(r).isDirectory())t=l(r)}catch{return null}let n=null;for(;;){
const e=o.get(t);if(e!==void 0){n=e;break}s.push(t);if(u(d(t,".git"))){n=t;break}const f=l(t);if(f===t)break;t=f}for(const e of s)o.set(e,n);return n}export{b as workTreeRootOf};
