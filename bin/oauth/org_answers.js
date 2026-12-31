import{terminalSafe as c}from"../printable.js";const u=r=>typeof r==="object"&&r!==null&&!Array.isArray(r);function s(r){if(!u(r))return null;const{id:t,name:n}=r;
return typeof t==="string"&&t!==""&&typeof n==="string"&&n!==""?{id:t,name:n}:null}function f(r){const{org:t,...n}=r;return n}function p(r){if(!u(r))return null;
if("results"in r&&r.org===null){const t=r.results;if(!Array.isArray(t)||t.length===0)return null;const n=[];for(const e of t){if(!u(e))return null;const l=s(e.org);
if(l===null)return null;n.push({org:l,body:f(e)})}return n}return[{org:s(r.org),body:f(r)}]}function a(r){return c(r).trim()}function i(r){return r.normalize("N\
FKC").trim().toLowerCase()}function y(r){const t=r.map(e=>e===null?null:a(e.name));const n=new Map;for(const e of t)if(e!==null)n.set(i(e),(n.get(i(e))??0)+1);return r.
map((e,l)=>{const o=t[l];if(e===null||o===null||o===void 0)return null;return(n.get(i(o))??0)>1||o===""?`${o}${o===""?"":" "}(${e.id.slice(0,8)})`:o})}function m(r,t){
if(t===null)return r;try{const n=JSON.parse(r);if(!u(n))return r;return`${JSON.stringify({...n,org:t})}
`}catch{return r}}export{p as orgAnswers,y as orgHeadings,a as printableName,m as withOrg};
