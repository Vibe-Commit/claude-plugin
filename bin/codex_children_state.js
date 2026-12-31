import{mkdirSync as p,readFileSync as u}from"node:fs";import{join as y}from"node:path";import{writeFileAtomic as m}from"./atomic_write.js";import{isCodexFoldId as f,
stateDir as d}from"./paths.js";const S=new Set(["late","idle","folder"]);const h="codex-children.json";const a=1;const j=2e4;function l(e){return y(d(e),h)}function x(e){
const t=new Map;let o;try{o=JSON.parse(u(l(e),"utf8"))}catch{return t}const n=o?.threads;if(o.v!==a||n===null||typeof n!=="object"||Array.isArray(n))return t;for(const[
r,i]of Object.entries(n)){if(!f(r)||i===null||typeof i!=="object")continue;const{parent:s,skip:c}=i;if(s===null)t.set(r,{parent:null});else if(typeof s==="strin\
g"&&f(s)&&s!==r){t.set(r,typeof c==="string"&&S.has(c)?{parent:s,skip:c}:{parent:s})}}return t}function k(e,t){if(t.size===0)return;const o=x(e);for(const[r,i]of t){
o.delete(r);o.set(r,i)}const n=[...o].slice(-j);try{p(d(e),{recursive:true,mode:448});m(l(e),`${JSON.stringify({v:a,threads:Object.fromEntries(n)})}
`,384)}catch{}}export{x as loadCodexThreadNotes,k as saveCodexThreadNotes};
