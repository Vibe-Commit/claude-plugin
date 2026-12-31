import{EXIT as g}from"../exit.js";import{committingSession as y,creditsNobody as k}from"../agents/registry.js";import{isCaptureAllowed as u}from"../consent.js";
import{onceRepoSlug as S,rebaseInProgress as R}from"../git.js";import{observeRewrite as I}from"../commit_observation.js";import{wakeUploader as P}from"../uploader_wake.js";
import{observedShas as O}from"../commit_outbox.js";import{identityOfEnv as A}from"../line_keys.js";import{madeWhileOn as E}from"../off_times.js";import{readAncestry as F}from"../process_ancestry.js";
import{resolveProjectKeys as K}from"../project.js";import{activeSessionFor as j,appendRewrites as p,collapseObservedIntermediates as h,isFullSha as c,readPending as C,
readSpool as D,recordRebaseAmends as N,takeRebaseAmends as T}from"../spool.js";function Z(e){try{U(e)}catch{}return g.ok}function U(e){const o=W(e.stdin);if(o.length===
0)return 0;const r=K(e.cwd);if(r===null)return 0;const n=r.worktree;const s=S(n);if(e.kind==="amend"&&R(n)){if(u(e.home,r,s))N(e.home,n,o);return 0}if(!u(e.home,
r,s))return 0;const t=i=>E(e.home,r,s(),i);const f=e.kind==="rebase"?T(e.home,n):[];try{const i=A(e.home,e.env);const w=i===null?new Set:O(e.home,i,Date.now());
const b=t([...o,...h(f,o,w)]);const a=(e.observation??I)({home:e.home,env:e.env,toplevel:n,consent:r.consent,slug:s},b);if(typeof a==="number"?a>0:a!==null&&a!==
void 0)P(e.selfPath,e.home,e.env)}catch{}const m=y(e.env,e.ancestry??F);if(m.kind==="agent"&&k(e.home,e.env,m))return 0;const d=j(e.home,n,m.kind==="agent"?m.sessionId:
null);if(d===null)return 0;const l={repoKey:n,sessionId:d.sessionId};if(f.length===0)return p(e.home,l,t(o));const v=new Set([...D(e.home,l),...C(e.home,l)].map(
i=>i.sha));return p(e.home,l,t([...o,...h(f,o,v)]))}function W(e){const o=[];for(const r of e.split("\n")){const n=r.trim().split(/\s+/);if(n.length<2)continue;
const[s,t]=n;if(!c(s)||!c(t))continue;if(s===t)continue;o.push({ancestor:s,successor:t})}return o}export{U as observeRewrites,Z as runPostRewrite};
