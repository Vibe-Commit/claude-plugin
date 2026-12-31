import{isInside as p,isInsideAny as g}from"../paths.js";import{ANTIGRAVITY as I}from"./antigravity.js";import{CLAUDE_CODE as u}from"./claude_code.js";import{CODEX_CLI as k}from"./codex_cli.js";
import{CURSOR as E}from"./cursor.js";import{PI as x}from"./pi.js";import{executableName as f}from"./evidence.js";import{HOOK_EVENTS as c,UNKNOWN_AGENT_ID as A}from"./types.js";
const i=[u,k,E,I,x];const _="claude-code";const a="--agent=";function v(e){for(const t of e){if(!t.startsWith(a))continue;const n=t.slice(a.length).trim();if(n!==
"")return n}return _}function l(e){return i.find(t=>t.id===e)??u}function U(e){return i.find(t=>t.id===e)?.isolatesContentRecords===true}function h(e,t){if(t===
"")return null;const n=c.find(r=>e.eventNames[r]===t);if(n!==void 0)return n;const o=t.toLowerCase();return c.find(r=>r.toLowerCase()===o)??null}function C(e,t){
return[...new Set(i.map(n=>n.transcriptRoot(e,t)))]}function H(e,t,n){if(!g(C(e,t),n))return false;const o=l(N(e,t,n));return o.admitsFile(o.transcriptRoot(e,t),
n)}function N(e,t,n){const o=i.filter(r=>p(r.transcriptRoot(e,t),n));return o.length===1?o[0].id:A}function K(e,t,n){if(n.agent===null)return false;const o=l(n.
agent);return n.sessionId===null?o.commitNeedsId:o.refusesCommits?.(e,t,n.sessionId)===true}function T(e,t){try{const n=i.filter(r=>r.sessionIdFromEnv(e)!==null||
r.markedInEnv(e));if(n.length===0)return{kind:"agent",agent:null,sessionId:null};if(n.length===1)return{kind:"agent",agent:n[0].id,sessionId:n[0].sessionIdFromEnv(
e)};const o=t();if(o===null)return{kind:"walk_failed"};for(const r of o){const d=f(r);const s=n.find(m=>m.claimsProcess(d));if(s!==void 0)return{kind:"agent",agent:s.
id,sessionId:s.sessionIdFromEnv(e)}}return{kind:"walk_failed"}}catch{return{kind:"walk_failed"}}}function V(e,t){const n=T(e,t);if(n.kind==="walk_failed")return"\
unknown";if(n.agent!==null)return n.agent;const o=t();if(o===null)return"unknown";for(const r of o.map(f)){const d=i.find(s=>s.claimsProcess(r));if(d!==void 0)return d.
id}return null}export{_ as DEFAULT_AGENT_ID,i as DIALECTS,H as admitsTranscript,N as agentForTranscript,U as agentIsolatesRecords,h as canonicalHookEvent,T as committingSession,
K as creditsNobody,l as dialectFor,v as resolveAgentId,V as runningAgent,C as transcriptRoots};
