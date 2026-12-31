import{COMMANDS as c,STATUS as r}from"../copy/index.js";import{loadCredential as u}from"../credential.js";import{GRANTS_TIMEOUT_MS as h}from"../grants_sync.js";
import{normalizeSlug as d,readAccountState as s}from"../consent.js";import{heldNames as i}from"../holds.js";import{refreshAccountGrants as w}from"../hooks/session_grants.js";
import{channelCommand as A}from"../install.js";import{terminalSafe as S}from"../printable.js";import{allowedSlugs as g}from"../slug_consent.js";import{wrap as v}from"../term.js";
import{canAsk as M}from"../terminal.js";const z=o=>g(o,i(o));async function D(o){const e=u({env:o.env,home:o.home});if(e.kind!=="ok"||i(o.home).length===0)return;
await w({env:o.env,home:o.home,credential:e.credential,patient:{timeoutMs:h,held:true},now:o.now})}const N=(o,e)=>M(o)?A(o.env,o.selfPath,[c.connect,...e].join(
" ")):null;const T=o=>o.length<2?o.join():`${o.slice(0,-1).join(", ")} and ${o.at(-1)}`;function E(o,e,a){const{held:l={}}=s(o.home);const n=t=>l[d(t)]?.never===
true;return[e.filter(t=>!n(t)),e.filter(n)].flatMap((t,m)=>{const f=m===0?r.waitForAccount:r.waitForAccountNew;return t.length===0?[]:v(f(T(t.map(p=>S(p))),t.length,
N(o,t)),a)})}export{D as askAboutHeld,N as turnOnThere,E as waitingLines,z as waitingNames};
