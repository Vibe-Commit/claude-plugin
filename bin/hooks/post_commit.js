import{lstatSync as b}from"node:fs";import{EXIT as v}from"../exit.js";import{admitsTranscript as g,agentForTranscript as k,committingSession as y,creditsNobody as I}from"../agents/registry.js";
import{UNKNOWN_AGENT_ID as S}from"../agents/types.js";import{isCaptureAllowed as A}from"../consent.js";import{gitProbe as d,headRef as M,onceRepoSlug as T}from"../git.js";
import{recordDropped as l}from"../dropped_tally.js";import{madeWhileOn as N}from"../off_times.js";import{detectSquash as P}from"../inferred_squash.js";import{recordInferredSkipped as F}from"../inferred_tally.js";
import{readAncestry as O}from"../process_ancestry.js";import{resolveProjectKeys as C}from"../project.js";import{lastFiring as z}from"../firing.js";import{appendInferred as D,
appendPending as E,appendSpool as K,attributionFor as q}from"../spool.js";import{observeCommit as G,partialCloneOf as h}from"../commit_observation.js";import{noteObservationSkipped as c}from"../commit_outbox.js";
import{wakeUploader as W}from"../uploader_wake.js";function ae(e){try{H(e)}catch{}return v.ok}const p=3e4;function H(e){const r=C(e.cwd,false,p);if(r===null)return false;
const o=r.worktree;const n=T(o,p);if(!A(e.home,r,n))return false;try{const m=(e.observation??G)({home:e.home,env:e.env,toplevel:o,consent:r.consent,slug:n,...e.
nowMs===void 0?{}:{nowMs:e.nowMs}});W(e.selfPath,e.home,e.env,m===null||m===void 0)}catch{}const t=y(e.env,e.ancestry??O);if(t.kind==="walk_failed"){l(e.home,o,
"walk_failed",1,e.nowMs);return false}if(I(e.home,e.env,t))return false;const i=q(e.home,o,t.sessionId,t.agent);if(i.kind==="refused"){l(e.home,o,"agent_mismatc\
h",1,e.nowMs);return false}if(i.kind==="none")return false;const s=i.session;const a=M(o,p);if(a===null){l(e.home,o,"head_unread",1,e.nowMs);return false}const w=s.
attribution==="env_session_uncorroborated"?E:K;const u={repoKey:o,sessionId:s.sessionId};const _=w(e.home,u,{sha:a.sha,branch:a.branch,at:U(o),files:j(o,e.home),
attribution:s.attribution,observedAt:e.nowMs??Date.now(),...R(e,s.sessionId)});try{const m=h(o);if(m!==false){c(e.home,"squash_partial")}else{const f=P(o,a);D(e.
home,u,N(e.home,r,n(),f.pairs));if(f.skipped!==null)F(e.home,o,f.skipped)}}catch{}return _}function R(e,r){try{const o=z(e.home,r);if(o===null)return{};if(k(e.home,
e.env,o.transcript)===S)return{};if(!g(e.home,e.env,o.transcript))return{};const n=b(o.transcript);if(!n.isFile())return{};return Number.isSafeInteger(n.size)&&
n.size>=0?{observedPos:n.size}:{}}catch{return{}}}function U(e){const r=d(e,["log","--no-show-signature","-1","--format=%cI"]);return r===null?"":r.trim()}function j(e,r,o="\
HEAD"){const n=h(e);if(n!==false){if(r!==void 0)c(r,n===true?"spool_partial_clone":"spool_partial_unknown");return[]}const t=d(e,["diff-tree","-z","--root","--n\
o-commit-id","--name-only","-r",o],{GIT_NO_LAZY_FETCH:"1"});if(t===null)return[];return t.split("\0").filter(i=>i!=="")}export{j as changedFiles,H as observe,ae as runPostCommit};
