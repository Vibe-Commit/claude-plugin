import{closeSync as Q,openSync as X,readSync as Z,statSync as S}from"node:fs";import{canonicalHookEvent as $,dialectFor as ee}from"./agents/registry.js";import{
deletedLastAt as ne,isErased as te}from"./erased_list.js";import{readFirings as oe}from"./firing.js";import{SESSION_END_EVENT as D}from"./hooks/session_end.js";
import{cloudName as L,endOf as z,historyAccount as N,localExport as se,saveMoved as M}from"./history_moves.js";import{isSettled as ie,isUpto as re,mayWait as T,
readDone as ae,readNow as le,saveNow as ce}from"./history_state.js";import{askConversation as ue,uploadCopy as fe,withLabels as de}from"./history_upload.js";import{
endPackage as me}from"./local_package.js";import{withoutOff as pe,withPaths as we}from"./history_lines.js";import{isCopyOfDeleted as _}from"./deleted_copies.js";
import{hasMoreInLocal as he,hasRestInLocal as ge,isDeletedFromLocal as ye,isFromLocal as A,isOlder as ke,letSessionGo as F,localEnd as O}from"./locals_first.js";
import{normalizeSlug as v}from"./consent.js";import{deleteDue as Se,modeChanged as Oe,switchesToCloud as ve,wasLocalAt as Ie,wasLocalOnce as W,wentLocalAfter as be}from"./mode.js";
import{HOOK_WAITS_MS as Ee}from"./mode_switch.js";import{isHeld as K,REPOSITORY_NOT_GRANTED as De}from"./holds.js";import{askedAgain as Ne}from"./open_turns.js";
import{onDisk as Me}from"./packed_sessions.js";import{isWrittenAfter as xe}from"./pending_bound.js";import{markDelivered as Le}from"./policy.js";import{noteNotGranted as ze}from"./post.js";
import{overwriteSecretsInSpan as C}from"./secrets/overwrite.js";import{forgetCommits as Te,prependSpool as _e,WIRE_RUNGS as Ae}from"./spool.js";import{fileState as b,
loadSessionState as I,saveSessionState as H,withFileState as Fe}from"./state.js";import{findSubagentTranscripts as R,standingNow as We}from"./session_targets.js";
import{isNewWithoutList as Ke,promptsIn as G,recordedTo as Ce,timesOf as P,typedFrom as He}from"./typed_prompts.js";const Re=(e,o,n,a)=>n.event!==D||oe(e,o).firings.
some(({firing:t})=>t.at>=a&&t.at<=n.at&&$(ee(t.agent),t.event)!==D);const Ge=(e,o)=>o>=Date.now()-Ee&&o<(ne(e)??-Infinity)&&be(e,o);function B(e,o){const{home:n,
env:a,sessionId:t,transcript:s}=e;const i=ve(n);const r=i.filter(m=>m<=o.at).at(-1);if(Ie(n,o.at))return[];const c=_(n,a,t,s);if((i.at(-1)??Infinity)>Date.now()&&
(c||A(n,t)))return[];const f=ye(n,t)&&!Ke(n,a,t,s);if(r===void 0)return(f||c)&&!Ge(n,o.at)?[]:e.targets;if(f||c)return[];const[l,u]=[P(n,a,s),He(n,s,r)];const d=S(
s,{throwIfNoEntry:false})?.size??0;const p=O(n,t);const w=N(n,e.url,a,e.credential);const g=p===null?[]:ae(n).filter(m=>m.id===t&&m.account===w&&ie(m)&&re(m,p)&&
(m.agreedMs??0)>=r).map(({repo:m})=>v(L(m)));let h=null;return e.targets.filter(({ledgerKey:m,slug:y})=>{const{sentOffset:k}=b(I(n,{repoKey:m,sessionId:t}),"mai\
n");if(g.includes(v(y)))return true;if(!ge(n,{repoKey:m,sessionId:t},d)&&!G(s,k>d?0:k,o.main,u,l).before)return true;return h??=l===null?Re(n,t,o,r):G(s,0,o.main,
u,l,Ce(n,t,d),o.at).typed})}const In=e=>W(e.home)&&B({...e,hook:null,timeoutMs:0,heartbeat:()=>true},{at:Date.now(),event:D,main:S(e.transcript).size}).length<e.
targets.length;function Pe({home:e,env:o,sessionId:n,transcript:a},t,{at:s,main:i,sub:r,rest:c=i}){const f=P(e,o,a);const l=f??(()=>null);const u=(w,g,h)=>{const m=S(
w,{throwIfNoEntry:false})?.size??Infinity;return t.some(({ledgerKey:y})=>{const{sentOffset:k}=b(I(e,{repoKey:y,sessionId:n}),g);return xe(w,k>m?0:k,Math.min(h,m),
s,l)})};if(u(a,"main",i))return null;const d=Object.fromEntries(R(e,o,a).flatMap(({fileKey:w,path:g})=>{const h=r!==void 0?r[w]:f===null?void 0:S(g,{throwIfNoEntry:false})?.
size;return h===void 0||u(g,w,h)?[]:[[w,h]]}));const p={at:s,main:c,sub:d};for(const{ledgerKey:w}of t)F(e,{repoKey:w,sessionId:n},p);return p}const Be="[OUT-OF-\
TREE";function Ue(e,o){const[n,a]=[C(Buffer.from(e)),C(o)];if(n.equals(a))return true;for(let t=0;t<n.length;){const s=n.indexOf(10,t)===-1?n.length:n.indexOf(10,
t)+1;const i=n.subarray(t,s);if(!i.equals(a.subarray(t,s))&&!(i.includes(Be)&&a.indexOf(10,t)===s-1))return false;t=s}return true}function je(e){try{return X(Me(
e),"r")}catch{return null}}async function qe(e,o,n,a){const t=je(a);if(t===null)return false;try{const s=n.spans.at(-1)?.[1]??0;for(let i=0;i<s;){const{status:r,
headers:c,body:f}=await e({schema:1,session_id:o,file:n.file,from:i});const l=Number(c["x-from"]);if(r===503)throw new Error("no answer");if(r!==200||!Number.isSafeInteger(
l)||l<i||f.length===0)return false;const u=Buffer.alloc(f.length);if(Z(t,u,0,u.length,l)!==u.length||!Ue(f,u))return false;i=l+f.length}return true}finally{Q(t)}}
async function Ve(e,o,n){const a=new Map([["main",e.transcript],...R(e.home,e.env,e.transcript).map(({fileKey:s,path:i})=>[s,i])]);const t=[];for(const s of o.session.
files){const i=a.get(s.file);if(i!==void 0&&await qe(n,e.sessionId,s,i))t.push(s);else if(s.file==="main")return null}return{...o,session:{...o.session,files:t}}}
const x="held";async function bn(e){const{home:o,hook:n,sessionId:a}=e;if(!W(o))return null;const t=n==="named"?e.targets:n!==null?B(e,n):A(o,a)||_(o,e.env,a,e.
transcript)?[]:e.targets;const s=n!==null&&n!=="named"&&ke(o,n.at);const i=s&&t.length>0?Pe(e,t,n):null;const r=s&&i===null?[]:t;const c=new Set;if(!s){const l=await Ye(
{...e,targets:r},c);if(l!==null)return l;for(const u of r)if(!c.has(u))F(o,{repoKey:u.ledgerKey,sessionId:a});if(c.size>0&&c.size===r.length)return{kind:"later",
...r.every(({slug:u})=>K(o,u,Date.now()))?{held:true}:{}}}const f=l=>new Set([...l].map(({ledgerKey:u})=>u));return c.size===0&&i===null&&r.length===e.targets.length?
null:{kind:"some",held:f(c),waits:f(e.targets.filter(l=>!r.includes(l))),only:i}}async function Ye(e,o){const{home:n,sessionId:a}=e;const t=S(e.transcript,{throwIfNoEntry:false})?.
size;const s=t!==void 0&&t<(O(n,a)??0);const i=e.targets.filter(({kind:l,ledgerKey:u})=>l==="repo"&&he(n,{repoKey:u,sessionId:a})&&!(s&&b(I(n,{repoKey:u,sessionId:a}),
"main").sentOffset>0));const r=i.filter(({slug:l})=>!K(n,l,Date.now()));for(const l of i)if(!r.includes(l))o.add(l);if(r.length===0)return null;const c=N(n,e.url,
e.env,e.credential);if(c===null)return{kind:"later"};const f={...e,account:c};try{const l=await se(n,a);if(l.kind==="none")return null;if(l.kind!=="ok")return await(l.
kind==="busy"?Y:J)(f,r,o);const u=await Ve(f,l.exported,l.ask);for(const d of r){const p=u===null?await E(f,d,{local:l.exported.session.conversation_id,repo:U(l.
exported,d)}):await Je(f,d,u,l.ask);if(p===x)o.add(d);else if(p!==null)return p}return null}catch{return await Y(f,r,o)}finally{me(n)}}const U=({session:e},{slug:o})=>e.
repos.find(n=>v(L(n))===v(o));const j=({home:e,url:o,env:n,credential:a,sessionId:t,heartbeat:s,account:i},{slug:r,ledgerKey:c})=>!Oe(e)&&!te(e,t)&&Se(e)===null&&
We(e,t,c,r)==="granted"&&N(e,o,n,a)===i&&s();const q=({heartbeat:e})=>e()?{kind:"later"}:{kind:"lost"};function V(e,{slug:o},{retryAfterMs:n,status:a,code:t}){if(a!==
403)return{kind:"later",...n===void 0?{}:{retryAfterMs:n}};if(t===De)ze(e,o,Date.now());return x}async function Je(e,o,n,a){const{home:t,sessionId:s}=e;const i=n.
session.conversation_id;const r=U(n,o);if(r===void 0)return null;const c=await fe({url:e.url,credential:e.credential,ask:a,exported:we(t,o.slug,r,de(pe(t,o.slug,
r,n),r)),repo:r,slug:o.slug,goesOn:true,waits:Ne(t,s,o.slug),under:le(t,s,r),before:()=>j(e,o),held:e.heartbeat,note:d=>ce(t,{id:s,repo:r,...d}),named:d=>M(t,{upto:Math.
max(z(n.session),O(t,s)??0),account:e.account,id:s,repo:r,result:{kind:"known",conversation:d},local:i}),timeoutMs:e.timeoutMs});switch(c.kind){case"stopped":return q(
e);case"later":if(c.local!==true)return V(e,o,c);return T(t,s)?{kind:"later"}:await E(e,o,{local:i,repo:r});case"signed-out":return null;case"refused":case"unre\
adable":return await E(e,o,{local:i,repo:r})}const f={repoKey:o.ledgerKey,sessionId:s};const l=c.reached.open.flatMap(({sha:d,at_ms:p,byte:w,evidence:g,paths:h})=>{
const m=Ae.find(y=>y===g);return m===void 0||w===null?[]:[{sha:d,branch:null,at:p===null?"":new Date(p).toISOString(),files:h??[],attribution:m,observedPos:w,...p===
null?{}:{observedAt:p}}]});if(c.kind==="moved")Te(t,s,c.shas);if(l.length>0&&!_e(t,f,l))return{kind:"later"};let u=I(t,f);for(const[d,p]of Object.entries(c.reached.
files))u=Fe(u,d,Le(b(u,d),p,Date.now()));if(!H(t,f,{...u,seq:Math.max(u.seq,c.reached.seq)}))return{kind:"later"};M(t,{upto:Math.max(z(n.session),O(t,s)??0),account:e.
account,id:s,repo:r,result:c,local:i,agreedMs:e.hook==="named"?Date.now():e.hook?.at});return null}async function Y(e,o,n){return T(e.home,e.sessionId)?{kind:"l\
ater"}:await J(e,o,n)}async function J(e,o,n){for(const a of o){const t=await E(e,a);if(t===x)n.add(a);else if(t!==null)return t}return null}async function E(e,o,{
local:n,repo:a=v(o.slug)}={}){const{home:t,sessionId:s}=e;const i=await ue({url:e.url,credential:e.credential,slug:o.slug,session:{session_id:s,agent:e.agent},before:()=>j(
e,o),held:e.heartbeat,timeoutMs:e.timeoutMs});if("kind"in i)return i.kind==="later"?V(e,o,i):i.kind==="stopped"?q(e):null;const r={repoKey:o.ledgerKey,sessionId:s};
const c=I(t,r);if(!H(t,r,{...c,seq:Math.max(c.seq,i.seq)}))return{kind:"later"};M(t,{upto:O(t,s)??0,account:e.account,id:s,repo:a,result:{kind:"known",...i.conversation===
void 0?{}:{conversation:i.conversation}},local:n});return null}export{bn as localPartFirst,In as staysHere};
