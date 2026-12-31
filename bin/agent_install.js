import{accessSync as T,constants as S,existsSync as f}from"node:fs";import{dirname as p}from"node:path";import{hasRegistration as E,hookCommand as _,mergeHookDocument as l,
readAgentConfig as A,registrationStale as C,stampCommand as k,clearAgentHooks as R,writeAgentHooks as O}from"./agent_hooks.js";import{DIALECTS as g}from"./agents/registry.js";
import{HOOK_EVENTS as I}from"./agents/types.js";import{piAgentDir as w}from"./paths.js";import{CURSOR_STAMP_EVENT as x,CURSOR_STAMP_MATCHERS as H,CURSOR_STAMP_REGISTERED_TIMEOUT_MS as y}from"./hooks/cursor_stamp.js";
import{STAMP_EVENT as D,STAMP_REGISTERED_TIMEOUT_MS as N,STAMPED_TOOL_NAMES as P}from"./hooks/stamp.js";function c(t,o){const r=I.flatMap(n=>{const e=t.eventNames[n];
return e===null?[]:[{event:n,name:e}]}).map(({event:n,name:e})=>({event:e,command:_(o,t.id),timeoutSec:Math.max(1,Math.round(t.events[n].registeredTimeoutMs/1e3))}));
if(t.id==="cursor"){const n={event:x,command:k(o,"cursor"),timeoutSec:y/1e3};return[...r,...H.map(e=>({...n,matcher:e}))]}if(t.id!=="claude-code")return r;const i=P.
map(n=>({event:D,matcher:n,command:k(o),timeoutSec:Math.max(1,Math.round(N/1e3))}));return[...r,...i]}function M(t,o,r){return f(t.id==="pi"?w(o,r):p(t.hookConfig.
path(o,r)))}function X(t,o,r,i){return g.filter(({id:n})=>i===void 0||i.includes(n)).map(n=>{const e=n.hookConfig.path(t,o);if(!M(n,t,o)){return{agentId:n.id,path:e,
install:null}}return{agentId:n.id,path:e,install:O(e,n.hookConfig.shape,c(n,r))}})}function q(t,o){return g.flatMap(r=>{const i=r.hookConfig.path(t,o);return R(
i,r.hookConfig.shape,["vibecommit","index.js"].flatMap(n=>c(r,n)))?[]:[i]})}function z(t,o,r){return g.filter(i=>M(i,t,o)).map(i=>U(i,t,o,r))}function U(t,o,r,i){
const n=t.hookConfig.path(o,r);const e=t.hookConfig.shape;const a=c(t,i);const s=A(n);if(s.kind==="refused")return{kind:"refused",agentId:t.id,path:n,why:s.why};
const m=s.kind==="ok"?s.raw:null;const d=l(m,e,a,f);if(d.kind==="refused")return{kind:"refused",agentId:t.id,path:n,why:d.why};const h=a.filter(u=>E(m,e,u)).length;
return{kind:"readable",agentId:t.id,path:n,ours:h===0?"none":h===a.length?"all":"some",stale:a.some(u=>C(m,e,u)),unwritable:v(p(s.target))}}function v(t){const o=f(
t)?t:p(t);try{T(o,S.W_OK|S.X_OK);return null}catch{return o}}export{z as agentHookVerdicts,M as agentPresent,X as installAgentHooks,c as registrationsFor,q as removeAgentHooks};
