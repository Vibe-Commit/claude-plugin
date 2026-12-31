import{accessSync as g,constants as u,existsSync as c,lstatSync as h,statSync as b}from"node:fs";import{dirname as y}from"node:path";import{agentHookVerdicts as H}from"./agent_install.js";
import{inspectCaptureHooks as p,installChannel as I,resolveHooksDir as C,staleCommitHookBinary as w}from"./install.js";import{credentialsPath as E,rootDir as S}from"./paths.js";
const d={inspectCommitHooks:p,agentVerdicts:H};function K(n,e={}){if(!n.grantsOn)return{kind:"not-on"};const o={...d,...e};try{return O(n,o)}catch(r){return{kind:"\
unknown",error:r instanceof Error?r.message:String(r)}}}function O(n,e){const o=I(n.env,n.selfPath).kind==="plugin";const r=P(n.home,n.env);const t=n.commitHooks??
n.toplevels.map(s=>m(s,n.selfPath,e));const i=e.agentVerdicts(n.home,n.env,n.selfPath);const a=A(i,o);const l=!o&&D(i);const k=t.some(s=>s.writable&&(s.stale||!o&&
(s.state.kind==="off"||s.state.kind==="foreign")));const f=k||l||n.syncUnauthorized;return{kind:"checked",noCredential:r,commitHooks:t,agents:a,noAgentHooks:l,syncUnauthorized:n.
syncUnauthorized,repair:f||a.length>0,onlyAbsent:!f&&a.length===1&&a[0].kind==="absent"?a[0].agentId:null}}function P(n,e){if((e.VIBECOMMIT_TOKEN??"").trim()!==
"")return false;const o=S(n);if(c(o)&&(b(o).mode&63)!==0)return false;try{h(E(n));return false}catch(r){if(F(r)==="ENOENT")return true;throw r}}function N(n,e,o={}){
const r={...d,...o};return n.map(t=>m(t,e,r))}function m(n,e,o){const r=o.inspectCommitHooks(n);const t=r.kind==="on"||r.kind==="off"||r.kind==="foreign";const i=t?
C(n):null;return{toplevel:n,state:r,stale:t&&w(n,e,i)!==null,writable:U(i)}}function U(n){let e=n;if(e===null)return false;while(!c(e)){const o=y(e);if(o===e)return false;
e=o}try{g(e,u.W_OK|u.X_OK);return true}catch{return false}}function A(n,e){const o=[];const r=n.some(t=>t.kind==="readable"&&t.ours!=="none");for(const t of n){
if(t.kind!=="readable"||t.unwritable!==null)continue;if(t.stale)o.push({agentId:t.agentId,kind:"stale"});else if(e)continue;else if(t.ours==="some")o.push({agentId:t.
agentId,kind:"missing"});else if(t.agentId==="pi"&&t.ours==="none"&&r)o.push({agentId:t.agentId,kind:c(t.path)?"missing":"absent"})}return o}function D(n){if(n.
length===0)return false;if(n.some(e=>e.kind==="refused"))return false;if(n.some(e=>e.kind==="readable"&&(e.ours!=="none"||e.stale)))return false;return n.some(e=>e.
kind==="readable"&&e.unwritable===null)}function F(n){return n?.code}export{N as commitFindingsFor,K as setupState};
