import{readdirSync as Z}from"node:fs";import{join as N}from"node:path";import{runningAgent as G}from"../agents/registry.js";import{COMMANDS as A,shortDate as $}from"../copy/index.js";
import{ACCOUNT as J,ERASE as x,ERASE_HERE as m}from"../copy/account.js";import{HISTORY as p}from"../copy/history.js";import{LOCAL as ee}from"../copy/local.js";import{
changeErased as L,isErased as ne}from"../erased_list.js";import{EXIT as d}from"../exit.js";import{endPairs as W,isSettled as oe,readDone as te,movedAs as U}from"../history_state.js";
import{channelCommand as _}from"../install.js";import{looksAtLocal as F,machineDir as re,modeAt as S,readMode as se}from"../mode.js";import{eraseIn as B}from"../oauth/account.js";
import{clearLeftUnpacked as ae}from"../packed_sessions.js";import{sessionFileStem as ie}from"../paths.js";import{readStateAt as le}from"../state.js";import{HTTP_TIMEOUT_MS as ue}from"../oauth/signin.js";
import{terminalSafe as v}from"../printable.js";import{WRAP_COLUMNS as de,wrap as T}from"../term.js";import{canAsk as fe}from"../terminal.js";import{renderVerbHelp as me}from"../verb_help.js";
import{eraseLocalCopy as ce,keepLocalCopy as he,localCopyOf as pe}from"./erase_copy.js";import{failAccount as k,noAnswer as I,requestAccount as R,saysYes as ye}from"./account_request.js";
import{writeLines as g}from"./context.js";const we=3e4;const Ee=2e3;const Ae=6e4;const C=e=>S(e.home)==="local"?m:x;function _e(e,o){const r=U(e,o);if(r!==void 0&&
oe(r))return"yes";const n=N(re(e),"state","sessions");try{const t=Z(n);const a=`${ie(o)}.json`;return t.some(s=>Object.values(le(N(n,s,a)).files).some(({sentOffset:l})=>l>
0))?"yes":"maybe"}catch{return null}}const ge=/^[A-Za-z0-9-]{1,64}$/;async function Xe(e,o,r){const n=C(e);if(o.includes("--help")||o.includes("-h")){const f="e\
rase";g(e.stdout,me(f));return d.ok}const[t,...a]=o.filter(f=>!f.startsWith("-"));if(t===void 0||a.length>0||!ge.test(t)){return k(e,d.usage,"ERASE_NEEDS_CONVER\
SATION",n.usageWhat,n.usageWhy,n.usageFix,[A.eraseShape])}const s=S(e.home)==="local";if(s)r={...r,timeoutMs:r.timeoutMs??Ae};if(o.includes("--cancel"))return await Se(
e,r,t);const l=H(e,A.erase(t));const i=await V(e,r,"/erasure/session/preview",{conversation_id:t},l,false);if(typeof i==="number")return i;if(i.status==="done")
return c(e,n.alreadyErased);if(i.status==="deleting")return c(e,n.started);const u=s||se(e.home).kind!=="ok"?null:await pe(e.home,t);const y=fe(e);const h=y&&G(
e.env,r.ancestry)===null;const w=i.status==="waiting";if(w&&!h){if(s)W(e.home,t);return c(e,n.alreadyWaiting(b(i)),z(e,t))}if(y){const f=w?n.alreadyWaiting(b(i)):
n.heading;const O=w?[]:["",...T(h?n.atOnce:n.afterADay,2)];g(e.stdout,[...T(f,2),...Y(e,i,u!==null),...O,""]);if(!await ye(e,w?n.nowQuestion:n.question)){g(e.stdout,
["",...T(n.declined,2)]);return d.ok}g(e.stdout,[""])}if(s)W(e.home,t);if(s)ae(e.home);if(s&&(i.session===null||!L(e.home,{add:[i.session]})))return k(e,d.failure,
"STATE_FOLDER_UNWRITABLE",m.listWhat,m.listWhy);const E=await V(e,r,"/erasure/session",{conversation_id:t,when:h?"now":"later"},l,true);if(s)L(e.home,{add:[i.session]});
if(typeof E==="number")return E;const D=s?_e(e.home,i.session):null;const q=_(e.env,e.selfPath,ee.toCloudCommand);const K=f=>{if(!F(e.home))return(f==="yes"?m.cloudCopy:
m.cloudMaybe)(q);const O=U(e.home,i.session)?.conversation;return(f==="yes"?p.inAccount:p.maybeInAccount)(_(e.env,e.selfPath,O===void 0?A.eraseShape:A.erase(O)))};
const Q=async()=>{if(u!==null&&u!=="unreadable"&&await ce(e.home,t,u,h?"now":"later"))return h?p.erasedHere:p.hiddenHere;return p.notErasedHere(_(e.env,e.selfPath,
p.eraseHereCommand(te(e.home).find(({conversation:f})=>f===t.toLowerCase())?.local??t)))};const P=u!==null?[await Q()]:D===null?[]:[K(D)];const X=u!==null&&u!==
"unreadable"&&ne(e.home,u.session);const M=(X?m:n).stillOpen(_(e.env,e.selfPath,A.off));if(h)return c(e,E.status==="done"||!s&&await Te(e,r,t)?n.erased:n.finishing,
M,...P);if(!y)g(e.stdout,[...Y(e,{...i,turns:E.turns,alsoIn:E.alsoIn},u!==null),""]);if(E.status==="done")return c(e,n.alreadyErased);if(E.status==="deleting")return c(
e,n.started,M);return c(e,n.hidden(b(E)),...y?[]:[n.whatStays],M,...P,z(e,t))}async function Se(e,o,r){const n=C(e);const t=await R(e,o,"/erasure/session/cancel",
{conversation_id:r});if(t.kind!=="ok")return j(e,t,H(e,A.eraseCancel(r)),true);if(t.doc.status==="cancelled"&&S(e.home)==="local")W(e.home,r);if(t.doc.status===
"cancelled"){const a=S(e.home)!=="local"||typeof t.doc.session_id!=="string"||L(e.home,{remove:[t.doc.session_id]});if(!a)return k(e,d.failure,"STATE_FOLDER_UNW\
RITABLE",m.stillListedWhat,m.stillListedWhy);const s=S(e.home)==="cloud"?await he(e.home,r):null;const l=s?.kind==="hidden"?[p.stillHiddenHere(_(e.env,e.selfPath,
p.cancelHereCommand(s.id)))]:s?.kind==="listed"?[`${m.stillListedWhat} ${m.stillListedWhy}`]:[];c(e,n.cancelled,...l);return l.length===0?d.ok:d.failure}if(t.doc.
status==="none")return c(e,n.nothingWaiting);c(e,n.started);return d.failure}async function V(e,o,r,n,t,a){const s=await R(e,o,r,n);if(s.kind!=="ok")return j(e,
s,t,a);return B(s.doc)??I(e,{kind:"failed"},t,a)}function j(e,o,r,n){const t=C(e);if(o.kind!=="refused")return I(e,o,r,n);if(o.error==="not_found")return k(e,d.
failure,"ERASE_NOT_FOUND",t.notFoundWhat,t.notFoundWhy);if(o.error!=="not_allowed")return I(e,o,r,n);const a=o.doc.org_name;return k(e,d.failure,"ERASE_NOT_ALLO\
WED",t.notAllowedWhat(typeof a==="string"?v(a):null),t.notAllowedWhy)}async function Te(e,o,r){const n=o.sleep??(a=>new Promise(s=>setTimeout(s,a)));const t=e.now().
getTime()+we;for(;;){await n(Ee);const a=t-e.now().getTime();if(a<=0)return false;const s=Math.min(a,o.timeoutMs??ue);const l=await R(e,{...o,timeoutMs:s},"/era\
sure/session/preview",{conversation_id:r});if(l.kind==="ok"&&B(l.doc)?.status==="done")return true;if(l.kind==="not-authorized"&&["expired","no-session"].includes(
l.authorized.kind))return false}}function c(e,...o){g(e.stdout,o.flatMap((r,n)=>[...n===0?[]:[""],...T(r,2)]));return d.ok}const z=(e,o)=>C(e).toCancel(_(e.env,
e.selfPath,H(e,A.eraseCancel(o))));const H=(e,o)=>F(e.home)?o.replace(/^vibecommit erase\b/,"$& --local"):o;function Y(e,o,r){const n=C(e);const t=[[n.date,o.atMs===
null?null:$(o.atMs,e.now().getTime())],[n.agent,o.agent===null?null:J.agent(o.agent)],[n.repository,o.repo],[n.firstPrompt,o.firstPrompt],[n.turns,o.turns===0?null:
String(o.turns)]];const a=de-18;const s=([y,h])=>{if(h===null)return[];const w=v(h).replace(/\s+/g," ").trim();return[`    ${y.padEnd(14)}${w.length>a?`${w.slice(
0,a-1)}\u2026`:w}`]};const{alsoIn:l,teamCopy:i}=o;const u=[...l>0?[n.alsoIn(l)]:[],...i===null?[]:[n.teamCopy(i.name===null?null:v(i.name))],r?p.eraseBoth:n.localCopy];
return["",...t.flatMap(s),"",...u.flatMap(y=>T(y,2))]}const b=e=>e.dueMs===null?"\u2014":ke(e.dueMs);const ke=e=>`${$(e,e)}, ${new Date(e).toISOString().slice(11,
16)} UTC`;export{ke as atText,b as dueText,Xe as erase};
