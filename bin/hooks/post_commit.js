import{lstatSync as b}from"node:fs";import{EXIT as v}from"../exit.js";import{admitsTranscript as g,agentForTranscript as k,committingSession as y,creditsNobody as I}from"../agents/registry.js";
import{UNKNOWN_AGENT_ID as S}from"../agents/types.js";import{isCaptureAllowed as A}from"../consent.js";import{gitProbe as d,headRef as M,onceRepoSlug as T}from"../git.js";
import{recordDropped as l}from"../dropped_tally.js";import{detectSquash as N}from"../inferred_squash.js";import{recordInferredSkipped as P}from"../inferred_tally.js";
import{readAncestry as F}from"../process_ancestry.js";import{resolveProjectKeys as C}from"../project.js";import{lastFiring as O}from"../firing.js";import{appendInferred as z,
appendPending as D,appendSpool as E,attributionFor as K}from"../spool.js";import{observeCommit as q,partialCloneOf as h}from"../commit_observation.js";import{noteObservationSkipped as c}from"../commit_outbox.js";
import{wakeUploader as G}from"../uploader_wake.js";function se(e){try{H(e)}catch{}return v.ok}const p=3e4;function H(e){const r=C(e.cwd,false,p);if(r===null)return false;
const o=r.worktree;const n=T(o,p);if(!A(e.home,r,n))return false;try{const m=(e.observation??q)({home:e.home,env:e.env,toplevel:o,consent:r.consent,slug:n,...e.
nowMs===void 0?{}:{nowMs:e.nowMs}});G(e.selfPath,e.home,e.env,m===null||m===void 0)}catch{}const t=y(e.env,e.ancestry??F);if(t.kind==="walk_failed"){l(e.home,o,
"walk_failed",1,e.nowMs);return false}if(I(e.home,e.env,t))return false;const s=K(e.home,o,t.sessionId,t.agent);if(s.kind==="refused"){l(e.home,o,"agent_mismatc\
h",1,e.nowMs);return false}if(s.kind==="none")return false;const i=s.session;const a=M(o,p);if(a===null){l(e.home,o,"head_unread",1,e.nowMs);return false}const w=i.
attribution==="env_session_uncorroborated"?D:E;const u={repoKey:o,sessionId:i.sessionId};const _=w(e.home,u,{sha:a.sha,branch:a.branch,at:U(o),files:W(o,e.home),
attribution:i.attribution,observedAt:e.nowMs??Date.now(),...R(e,i.sessionId)});try{const m=h(o);if(m!==false){c(e.home,"squash_partial")}else{const f=N(o,a);z(e.
home,u,f.pairs);if(f.skipped!==null)P(e.home,o,f.skipped)}}catch{}return _}function R(e,r){try{const o=O(e.home,r);if(o===null)return{};if(k(e.home,e.env,o.transcript)===
S)return{};if(!g(e.home,e.env,o.transcript))return{};const n=b(o.transcript);if(!n.isFile())return{};return Number.isSafeInteger(n.size)&&n.size>=0?{observedPos:n.
size}:{}}catch{return{}}}function U(e){const r=d(e,["log","--no-show-signature","-1","--format=%cI"]);return r===null?"":r.trim()}function W(e,r,o="HEAD"){const n=h(
e);if(n!==false){if(r!==void 0)c(r,n===true?"spool_partial_clone":"spool_partial_unknown");return[]}const t=d(e,["diff-tree","-z","--root","--no-commit-id","--n\
ame-only","-r",o],{GIT_NO_LAZY_FETCH:"1"});if(t===null)return[];return t.split("\0").filter(s=>s!=="")}export{W as changedFiles,H as observe,se as runPostCommit};
