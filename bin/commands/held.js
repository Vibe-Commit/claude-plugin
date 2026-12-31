import{COMMANDS as i,STATUS as m}from"../copy/index.js";import{loadCredential as a}from"../credential.js";import{GRANTS_TIMEOUT_MS as l}from"../grants_sync.js";
import{heldNames as e}from"../holds.js";import{refreshAccountGrants as p}from"../hooks/session_grants.js";import{channelCommand as f}from"../install.js";import{
terminalSafe as h}from"../printable.js";import{allowedSlugs as d}from"../slug_consent.js";import{wrap as c}from"../term.js";const k=o=>d(o,e(o));async function C(o){
const t=a({env:o.env,home:o.home});if(t.kind!=="ok"||e(o.home).length===0)return;await p({env:o.env,home:o.home,credential:t.credential,patient:{timeoutMs:l,held:true},
now:o.now})}const s=(o,t)=>f(o.env,o.selfPath,[i.connect,...t].join(" "));const u=o=>o.length<2?o.join():`${o.slice(0,-1).join(", ")} and ${o.at(-1)}`;const O=(o,t,n)=>t.
length===0?[]:c(m.waitForAccount(u(t.map(r=>h(r))),t.length,s(o,t)),n);export{C as askAboutHeld,s as turnOnThere,O as waitingLines,k as waitingNames};
