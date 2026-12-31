import{dirname as M}from"node:path";import{observeCommit as _}from"./commit_observation.js";import{OUTBOX_MAX_RECORDS as S,observedShas as g,outboxWaiting as y}from"./commit_outbox.js";
import{isCaptureAllowed as C,normalizeSlug as h}from"./consent.js";import{resolveRepoSlug as k}from"./git.js";import{localClones as I}from"./hook_clones.js";import{
gapsIn as w}from"./history_upload.js";import{changedFiles as T}from"./hooks/post_commit.js";import{refreshAccountGrants as b}from"./hooks/session_grants.js";import{
lineKeyFor as d}from"./line_keys.js";import{readPerClone as A}from"./machine_state.js";import{canBeOfOff as R,offTimes as v}from"./off_times.js";import{resolveProjectKeys as O}from"./project.js";
import{readMoves as N}from"./repository_facts.js";const P=30*864e5;const U=S/2;async function Q(r){const{home:s,env:a,identity:t,slug:o,nowMs:f}=r;if(d(s,t,o)===
null)await b({home:s,env:a,credential:r.credential,repo:o});if(d(s,t,o)===null)return;const m=g(s,t,f);for(const{worktree:e,consent:n}of u(s,o)){const l=v(s,[n],
o);const c=(N(n)??[]).filter(({kind:i,at_s:p})=>i!=="other"&&i!=="rebase"&&f-p*1e3<=P&&!R(l,p)).sort((i,p)=>p.at_s-i.at_s);for(const{sha:i}of c){if(m.has(i))continue;
m.add(i);while(y(s,t)>=U)if(!await r.makeRoom())return;_({home:s,env:a,toplevel:e,consent:n,slug:()=>o,nowMs:f,earlier:i})}}}function V(r,s,a,t){const o=e=>e.repo===
a&&e.paths===null;if(!t.commits.some(o))return t;const f=u(r,s);const m=e=>f.map(({worktree:n})=>T(n,void 0,e)).find(n=>n.length>0)??null;return{...t,commits:t.
commits.map(e=>o(e)?{...e,paths:m(e.sha)}:e)}}function Y(r,s,a,t){const{session:o}=t;const f=o.files.map(n=>({file:n,saved:n.saved?.[a]??[],end:n.spans.at(-1)?.[1]??
0}));if(f.every(({saved:n,end:l})=>w(n,0,l).length===0))return t;const m=u(r,s).map(({consent:n})=>n);if(!v(r,m,s).some(({from:n})=>n<=(o.last_ms??Infinity)))return t;
const e=f.flatMap(({file:n,saved:l})=>{const c=l.at(-1)?.[1]??0;return c===0?[]:[{...n,spans:n.spans.flatMap(([i,p])=>i<c?[[i,Math.min(p,c)]]:[]),holes:w(l,0,c)}]});
return{...t,session:{...o,files:e}}}function u(r,s){const a=new Map;for(const t of new Set([...I(r),...A(r).map(({commonDir:o})=>o)])){const o=O(t)??O(M(t));if(o===
null||a.has(o.consent)||h(k(o.worktree))!==h(s))continue;if(C(r,o,()=>s))a.set(o.consent,o)}return[...a.values()]}export{Q as queueCommits,V as withPaths,Y as withoutOff};
