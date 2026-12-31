import{EXIT as g}from"../exit.js";import{committingSession as w,creditsNobody as y}from"../agents/registry.js";import{isCaptureAllowed as d}from"../consent.js";
import{onceRepoSlug as k,rebaseInProgress as S}from"../git.js";import{observeRewrite as R}from"../commit_observation.js";import{wakeUploader as I}from"../uploader_wake.js";
import{observedShas as P}from"../commit_outbox.js";import{identityOfEnv as A}from"../line_keys.js";import{readAncestry as O}from"../process_ancestry.js";import{
resolveProjectKeys as E}from"../project.js";import{activeSessionFor as F,appendRewrites as u,collapseObservedIntermediates as p,isFullSha as h,readPending as K,
readSpool as j,recordRebaseAmends as C,takeRebaseAmends as D}from"../spool.js";function V(e){try{N(e)}catch{}return g.ok}function N(e){const o=T(e.stdin);if(o.length===
0)return 0;const r=E(e.cwd);if(r===null)return 0;const n=r.worktree;const s=k(n);if(e.kind==="amend"&&S(n)){if(d(e.home,r,s))C(e.home,n,o);return 0}if(!d(e.home,
r,s))return 0;const t=e.kind==="rebase"?D(e.home,n):[];try{const a=A(e.home,e.env);const v=a===null?new Set:P(e.home,a,Date.now());const b=[...o,...p(t,o,v)];const l=(e.
observation??R)({home:e.home,env:e.env,toplevel:n,consent:r.consent,slug:s},b);if(typeof l==="number"?l>0:l!==null&&l!==void 0)I(e.selfPath,e.home,e.env)}catch{}
const i=w(e.env,e.ancestry??O);if(i.kind==="agent"&&y(e.home,e.env,i))return 0;const f=F(e.home,n,i.kind==="agent"?i.sessionId:null);if(f===null)return 0;const m={
repoKey:n,sessionId:f.sessionId};if(t.length===0)return u(e.home,m,o);const c=new Set([...j(e.home,m),...K(e.home,m)].map(a=>a.sha));return u(e.home,m,[...o,...p(
t,o,c)])}function T(e){const o=[];for(const r of e.split("\n")){const n=r.trim().split(/\s+/);if(n.length<2)continue;const[s,t]=n;if(!h(s)||!h(t))continue;if(s===
t)continue;o.push({ancestor:s,successor:t})}return o}export{N as observeRewrites,V as runPostRewrite};
