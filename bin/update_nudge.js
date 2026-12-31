import{mkdirSync as p,readFileSync as f}from"node:fs";import{writeFileAtomic as d}from"./atomic_write.js";import{UPDATE as m}from"./copy/index.js";import{installChannel as h}from"./install.js";
import{modeAt as _}from"./mode.js";import{mcpUrl as g}from"./oauth/discovery.js";import{stateDir as T,updateCheckPath as s}from"./paths.js";import{paint as a}from"./term.js";
import{CLIENT_VERSION as u,CLIENT_VERSION_HEADER as C}from"./version.js";const E="/client/latest";const y=24*60*60*1e3;const N=2e3;const w=/^\d+\.\d+\.\d+$/;function l(n,o){
const t=n.split(".").map(Number);const i=o.split(".").map(Number);for(let e=0;e<3;e+=1){if((t[e]??0)!==(i[e]??0))return(t[e]??0)>(i[e]??0)}return false}const c=n=>typeof n===
"string"&&w.test(n)?n:void 0;function S(n,o){try{const t=JSON.parse(f(s(n),"utf8"));if(typeof t.checked_at_ms!=="number"||o-t.checked_at_ms>y)return null;if(t.checked_at_ms>
o)return null;return{npm:c(t.npm),plugin:c(t.plugin)}}catch{return null}}function k(n,o,t){try{p(T(n),{recursive:true,mode:448});d(s(n),`${JSON.stringify({checked_at_ms:o,
...t})}
`,384)}catch{}}async function A(n,o){const t=new AbortController;const i=setTimeout(()=>t.abort(),N);try{const e=await o(new URL(E,n).toString(),{headers:{accept:"\
application/json",[C.toLowerCase()]:u},signal:t.signal,redirect:"error"});if(e.status!==200)return{};const r=await e.json();return{npm:c(r?.npm),plugin:c(r?.plugin)}}catch{
return{}}finally{clearTimeout(i)}}async function D(n,o={}){try{if(n.env.VIBECOMMIT_NO_UPDATE_CHECK==="1"||_(n.home)!=="cloud")return[];if(n.stdout.isTTY!==true)
return[];const t=h(n.env,n.selfPath);if(t.kind==="unknown")return[];const i=g(n.env);if(i===null)return[];const e=n.now().getTime();let r=S(n.home,e);if(r===null){
r=await A(i,o.fetch??fetch);k(n.home,e,r)}if(t.kind==="npm"){if(r.npm===void 0||!l(r.npm,u))return[];return["",`  ${a(n.colour,"muted",m.npm(r.npm,u))}`,`    ${a(
n.colour,"accent",m.npmCommand)}`]}if(r.plugin===void 0||!l(r.plugin,u))return[];return["",`  ${a(n.colour,"muted",m.plugin(r.plugin))}`]}catch{return[]}}export{E as LATEST_PATH,l as isNewer,D as updateNudge};
