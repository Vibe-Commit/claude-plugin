import{existsSync as f,lstatSync as k,readdirSync as c,readFileSync as w,realpathSync as L,rmSync as R,statSync as x}from"node:fs";import{join as o}from"node:path";
import{removeAgentHooks as D}from"./agent_install.js";import{readAllowList as h}from"./consent.js";import{changeErased as F,deletedPath as m,readErased as b}from"./erased_list.js";
import{raiseLines as y}from"./firing.js";import{hookClones as A}from"./hook_clones.js";import{removeCaptureHooks as j}from"./install.js";import{isAllInCloud as v}from"./locals_first.js";
import{deleteDue as I,looksAtLocal as M,machineDir as C,modeAt as S}from"./mode.js";import{changeMode as O}from"./mode_switch.js";import{endWorkers as T}from"./our_workers.js";
import{targetsDirIn as $}from"./paths.js";import{clearResumeFolder as P,loadFoldersBehindLink as W}from"./resume/load.js";import{listTargetRecords as E}from"./session_targets.js";
const u=".firings.jsonl";const H=".firings.cursor";const a=t=>o(C(t),"local");const N=t=>f(a(t));function z(t){const e=a(t);const n=s=>{try{return[L(s)]}catch{return[]}};
try{if(k(e).isSymbolicLink())return n(e);return[...new Set(c(e,{recursive:true,withFileTypes:true}).flatMap(s=>s.isSymbolicLink()?n(o(s.parentPath,s.name)):[]))]}catch{
return[]}}function B(t,e){O(t,s=>{const{deleteDueMs:l,...i}=s??{mode:"cloud"};return e===null?i:{...i,deleteDueMs:e}});if(e===null)return;let n="unreadable";try{
n=new Set(p(t))}catch{}y(t,n)}function G(t){const e=E(t).flatMap(({record:n})=>n.targets.flatMap(({worktrees:s,ledgerKey:l,kind:i})=>i==="repo"?[l,...s]:[]));return[
...new Set([...A(t),...e,...Object.keys(h(t))])]}function J(t,e){try{const{offset:n}=JSON.parse(w(o(t,`${e}${H}`),"utf8"));return typeof n==="number"&&n>=x(o(t,
`${e}${u}`)).size}catch{return false}}function p(t){const e=o(a(t),"state");const[n,s]=[o(e,"sessions"),$(e)];const l=f(n)?c(n,{withFileTypes:true}).filter(r=>r.
isDirectory()).map(({name:r})=>r):[];const i=new Set(l.flatMap(r=>c(o(n,r))).filter(r=>r.endsWith(".json")).map(r=>r.slice(0,-".json".length)));const g=(f(s)?c(
s):[]).filter(r=>r.endsWith(u)).map(r=>r.slice(0,-u.length));const d=g.filter(r=>!J(s,r));return[...[...i].filter(r=>d.includes(r)||!v(t,r)),...d.filter(r=>!i.has(
r))]}function at(t){try{return p(t).length>0}catch{return true}}async function U(t,e,n=[]){await T(o(a(t),"state"));if(S(t)==="local"&&!M(t)){n.push(...D(t,e));
for(const s of G(t))n.push(...j(s))}if(z(t).length+W(t).length>0)return false;try{if(!F(t,{add:p(t)},m(t)))return false;y(t,b(t,m(t)));R(a(t),{recursive:true,force:true,
maxRetries:3});P(t);if(N(t))return false;B(t,null);return true}catch{return false}}async function lt(t,e,n){const s=I(t);if(s!==null&&s<=n)await U(t,e);return S(
t)==="local"}export{z as behindLinks,U as deleteLocalRecord,N as hasLocalRecord,at as hasSessions,lt as keepDeletePromise,B as markForDelete};
