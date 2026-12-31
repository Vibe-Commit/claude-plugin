import{readdirSync as v,readFileSync as F,statSync as P}from"node:fs";import{join as d}from"node:path";import{agentForTranscript as x,dialectFor as _}from"./agents/registry.js";
import{lastFiring as I,recordFiring as M}from"./firing.js";import{isCaptureAllowed as R,normalizeSlug as u}from"./consent.js";import{onceRepoSlug as T,resolveRepoSlug as b}from"./git.js";
import{localEnd as j}from"./locals_first.js";import{sessionFileStem as z,stateDir as C,targetsDir as D}from"./paths.js";import{resolveProjectKeys as g}from"./project.js";
import{cloneOfTarget as K}from"./session_targets.js";import{appendPending as O,appendSpool as A,readPending as m,readSpool as l,WIRE_RUNGS as E}from"./spool.js";
import{fileState as L,loadSessionState as N}from"./state.js";const W=/^(.+)\.(?:spool|pending)\.jsonl$/;const S=n=>{try{return v(n)}catch{return[]}};function y(n){
const s=[];const t=d(C(n),"sessions");for(const f of S(t)){const a=new Set(S(d(t,f)).flatMap(c=>W.exec(c)?.[1]??[]));if(a.size===0)continue;let e;try{e=F(d(D(n),
`${f}.repo`),"utf8").trim()}catch{continue}for(const c of a)if(l(n,{repoKey:e,sessionId:c}).length+m(n,{repoKey:e,sessionId:c}).length>0)s.push([c,e])}return s}
function nn(n,{env:s,identity:t,findTranscript:f}){let a=0;for(const[e,c]of new Map(y(n))){try{const o=I(n,e);const r=o?.transcript??f(e);if(r===null)continue;const i=x(
n,s,r);const p=g(c);const w=o!==null?{cwd:o.cwd,...o.keys===void 0?{}:{keys:o.keys},...o.slug===void 0?{}:{slug:o.slug}}:{cwd:c,...p===null?{}:{keys:{worktree:p.
worktree,consent:p.consent}}};const k=M(n,o?.sid??e,{at:Date.now(),sid:o?.sid??e,event:_(i).eventNames.Stop??"Stop",eof:P(r).size,transcript:r,...w,agent:o?.agent??
i,id:t,prior:{}});if(k)a+=1}catch{}}return a}const $=n=>y(n).map(([s,t])=>({key:{repoKey:t,sessionId:s},sent:l(n,{repoKey:t,sessionId:s}),pending:m(n,{repoKey:t,
sessionId:s})}));function tn(n,s,t){return $(n).flatMap(({key:f,sent:a})=>{if(f.sessionId!==z(s)||u(K(n,s,f.repoKey)?.slugOf()??b(f.repoKey))!==u(t))return[];const{
lastSentAt:e,sentOffset:c}=L(N(n,f),"main");return a.flatMap(({sha:o,attribution:r,observedAt:i,files:p})=>E.includes(r)&&i!==void 0&&i<=e?[{sha:o,repo:t,evidence:r,
byte:c,turn_to:null,at_ms:i,paths:p}]:[])})}function en(n,s){for(const{key:t,sent:f,pending:a}of s){const e=g(t.repoKey);if(e===null||!R(n,e,T(e.worktree)))continue;
const[c,o]=[j(n,t.sessionId)??0,new Set(l(n,t).map(({sha:r})=>r))];for(const{observedAt:r,...i}of f){if(i.attribution==="commit_in_output")continue;if(o.has(i.sha)||
i.observedPos!==void 0&&i.observedPos<=c)continue;A(n,t,i.observedPos===void 0&&r!==void 0?{...i,observedAt:r}:i)}for(const r of a)O(n,t,r)}}export{tn as askedAgain,en as copyToLocal,nn as fireForWaitingCommits,$ as waitingCommits};
