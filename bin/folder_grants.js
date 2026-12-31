import{chmodSync as f,mkdirSync as p,readFileSync as l}from"node:fs";import{dirname as y}from"node:path";import{writeFileAtomic as x}from"./atomic_write.js";import{
inTurn as g}from"./choices_lock.js";import{foldersPath as a,rootDir as m}from"./paths.js";function i(r){let t;try{t=l(a(r),"utf8")}catch{return{}}try{const e=JSON.
parse(t);if(e===null||typeof e!=="object"||Array.isArray(e))return{};const c={};for(const[u,o]of Object.entries(e)){if(o!==null&&typeof o==="object"&&!Array.isArray(
o)){const{at:d,state:n}=o;if(n!=="granted"&&n!=="excluded")continue;c[u]={at:typeof d==="string"?d:"",state:n}}}return c}catch{return{}}}function h(r){return Object.
entries(i(r)).filter(([,t])=>t.state==="granted").map(([t])=>t).sort()}function v(r){return Object.entries(i(r)).filter(([,t])=>t.state==="excluded").map(([t])=>t).
sort()}function O(r,t){if(t==="")return false;const e=i(r);return Object.prototype.hasOwnProperty.call(e,t)&&e[t].state==="granted"}function F(r,t){if(O(r,t))return"\
granted";if(t==="")return"undecided";return Object.prototype.hasOwnProperty.call(i(r),t)?"denied":"undecided"}function s(r,t,e,c){const u=a(r);p(y(u),{recursive:true,
mode:448});f(m(r),448);const o=n=>x(u,`${JSON.stringify({...n,[t]:{at:c.toISOString(),state:e}},null,2)}
`,384);const d=()=>{const n=i(r);if(n[t]?.state==="excluded")return false;o(n);return true};g(r,()=>{const n=i(r);return{value:void 0,write:()=>o(n),...e==="exc\
luded"?{offAgain:d}:{}}})}function P(r,t,e){s(r,t,"granted",e)}function k(r,t,e){s(r,t,"excluded",e)}export{k as excludeFolder,v as excludedFolders,F as folderStandingOf,P as grantFolder,h as grantedFolders,O as isFolderGranted,i as readFolderGrants};
