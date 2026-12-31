import{existsSync as p,lstatSync as v,readdirSync as f,readFileSync as y,realpathSync as x,rmSync as R}from"node:fs";import{join as i}from"node:path";import{removeAgentHooks as b}from"./agent_install.js";
import{normalizeSlug as S,readAllowList as F}from"./consent.js";import{changeErased as I,deletedPath as g,readErased as h}from"./erased_list.js";import{isSizeLine as j,
raiseLines as w}from"./firing.js";import{hookClones as A}from"./hook_clones.js";import{removeCaptureHooks as C}from"./install.js";import{isAllInCloud as O}from"./locals_first.js";
import{deleteDue as T,looksAtLocal as $,machineDir as z,modeAt as k}from"./mode.js";import{changeMode as P}from"./mode_switch.js";import{forgetLocalChoices as W,
noteDeleted as E}from"./off_times.js";import{endWorkers as H}from"./our_workers.js";import{sessionFileStem as N,targetsDirIn as L}from"./paths.js";import{clearResumeFolder as B,
loadFoldersBehindLink as G}from"./resume/load.js";import{listTargetRecords as D}from"./session_targets.js";const d=".firings.jsonl";const J=".firings.cursor";const c=t=>i(
z(t),"local");const U=t=>p(c(t));function _(t){const r=c(t);const n=e=>{try{return[x(e)]}catch{return[]}};try{if(v(r).isSymbolicLink())return n(r);return[...new Set(
f(r,{recursive:true,withFileTypes:true}).flatMap(e=>e.isSymbolicLink()?n(i(e.parentPath,e.name)):[]))]}catch{return[]}}function q(t,r){P(t,e=>{const{deleteDueMs:o,
...s}=e??{mode:"cloud"};return r===null?s:{...s,deleteDueMs:r}});if(r===null)return;let n="unreadable";try{n=new Set(m(t))}catch{}w(t,n)}function K(t){const r=D(
t).flatMap(({record:n})=>n.targets.flatMap(({worktrees:e,ledgerKey:o,kind:s})=>s==="repo"?[o,...e]:[]));return[...new Set([...A(t),...r,...Object.keys(F(t))])]}
function Q(t,r){try{const{offset:n}=JSON.parse(y(i(t,`${r}${J}`),"utf8"));return typeof n==="number"&&n>=0&&y(i(t,`${r}${d}`)).subarray(n).toString("utf8").split(
"\n").every(e=>e===""||j(e))}catch{return false}}function M(t){const r=i(c(t),"state","sessions");const n=p(r)?f(r,{withFileTypes:true}).filter(e=>e.isDirectory()).
map(({name:e})=>e):[];return new Set(n.flatMap(e=>f(i(r,e))).filter(e=>e.endsWith(".json")).map(e=>e.slice(0,-".json".length)))}function mt(t){try{return M(t).size>
0}catch{return true}}function m(t){const r=L(i(c(t),"state"));const n=M(t);const e=(p(r)?f(r):[]).filter(s=>s.endsWith(d)).map(s=>s.slice(0,-d.length));const o=e.
filter(s=>!Q(r,s));return[...[...n].filter(s=>o.includes(s)||!O(t,s)),...o.filter(s=>!n.has(s))]}function V(t){return new Map(D(t,L(i(c(t),"state"))).flatMap(({
record:{sessionId:r,targets:n,roots:e}})=>{const o=new Map;for(const{slug:a,commonDir:u}of[...n.filter(({kind:l})=>l==="repo"),...Object.values(e).flatMap(l=>l.
state==="repo"?[l]:[])]){const l=o.get(S(a))??new Set;o.set(S(a),u===null?l:l.add(u))}const s=[...[...o].map(([a,u])=>({slug:a,clones:[...u]})),...n.flatMap(({folder:a})=>a===
void 0?[]:[{folder:a}])];return s.length===0?[]:[[N(r),s]]}))}function yt(t){try{return m(t).length>0}catch{return true}}async function X(t,r,n=[]){await H(i(c(
t),"state"));if(k(t)==="local"&&!$(t)){n.push(...b(t,r));for(const e of K(t))n.push(...C(e))}if(_(t).length+G(t).length>0)return false;try{const e=m(t);if(!I(t,
{add:e},g(t)))return false;const o=V(t);E(t,e.map(s=>({session:s,places:o.get(s)??null})));w(t,h(t,g(t)));R(c(t),{recursive:true,force:true,maxRetries:3});W(t);
B(t);if(U(t))return false;q(t,null);return true}catch{return false}}async function St(t,r,n){const e=T(t);if(e!==null&&e<=n)await X(t,r);return k(t)==="local"}export{_ as behindLinks,X as deleteLocalRecord,U as hasLocalRecord,mt as hasSaved,yt as hasSessions,St as keepDeletePromise,q as markForDelete};
