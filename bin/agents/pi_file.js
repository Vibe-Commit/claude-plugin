import{closeSync as o,openSync as s,readSync as u}from"node:fs";import{isAbsolute as c}from"node:path";import{piSessionOf as f}from"../paths.js";const d=64*1024;
const l=e=>typeof e==="string"?e:"";function y(e){const t=f(e);const r=t===null?null:a(e);if(r===null)return null;let n;try{n=JSON.parse(r)}catch{return null}const i=Date.
parse(l(n?.timestamp));if(n?.type!=="session"||n.id!==t||!c(l(n.cwd))||!Number.isFinite(i))return null;return{id:l(t),cwd:l(n.cwd),startedMs:i,parent:l(n.parentSession)||
null,oldForm:n.version===void 0||Number(n.version)<3}}function a(e){let t=null;try{t=s(e,"r");const r=Buffer.alloc(d);const n=r.subarray(0,u(t,r,0,r.length,0)).
indexOf(10);return n===-1?null:r.toString("utf8",0,n)}catch{return null}finally{if(t!==null)o(t)}}export{y as readPiSession};
