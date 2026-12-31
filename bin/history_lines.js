import{dirname as w}from"node:path";import{observeCommit as _}from"./commit_observation.js";import{OUTBOX_MAX_RECORDS as v,observedShas as S,outboxWaiting as C}from"./commit_outbox.js";
import{isCaptureAllowed as O,normalizeSlug as c}from"./consent.js";import{resolveRepoSlug as g}from"./git.js";import{localClones as M}from"./hook_clones.js";import{
changedFiles as k}from"./hooks/post_commit.js";import{refreshAccountGrants as y}from"./hooks/session_grants.js";import{lineKeyFor as u}from"./line_keys.js";import{
readPerClone as b}from"./machine_state.js";import{resolveProjectKeys as p}from"./project.js";import{readMoves as A}from"./repository_facts.js";const R=30*864e5;
const T=v/2;async function z(r){const{home:e,env:s,identity:n,slug:o,nowMs:l}=r;if(u(e,n,o)===null)await y({home:e,env:s,credential:r.credential,repo:o});if(u(e,
n,o)===null)return;const f=S(e,n,l);for(const{worktree:t,consent:a}of h(e,o)){const d=(A(a)??[]).filter(({kind:i,at_s:m})=>i!=="other"&&i!=="rebase"&&l-m*1e3<=R).
sort((i,m)=>m.at_s-i.at_s);for(const{sha:i}of d){if(f.has(i))continue;f.add(i);while(C(e,n)>=T)if(!await r.makeRoom())return;_({home:e,env:s,toplevel:t,consent:a,
slug:()=>o,nowMs:l,earlier:i})}}}function B(r,e,s,n){const o=t=>t.repo===s&&t.paths===null;if(!n.commits.some(o))return n;const l=h(r,e);const f=t=>l.map(({worktree:a})=>k(
a,void 0,t)).find(a=>a.length>0)??null;return{...n,commits:n.commits.map(t=>o(t)?{...t,paths:f(t.sha)}:t)}}function h(r,e){const s=new Map;for(const n of new Set(
[...M(r),...b(r).map(({commonDir:o})=>o)])){const o=p(n)??p(w(n));if(o===null||s.has(o.consent)||c(g(o.worktree))!==c(e))continue;if(O(r,o,()=>e))s.set(o.consent,
o)}return[...s.values()]}export{z as queueCommits,B as withPaths};
