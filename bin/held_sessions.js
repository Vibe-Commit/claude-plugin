import{existsSync as C,statSync as L}from"node:fs";import{clockAfter as E}from"./copy/index.js";import{HISTORY as c}from"./copy/history.js";import{LOCAL as T}from"./copy/local.js";
import{deletedPath as F,isErased as I,readErased as k}from"./erased_list.js";import{firingSessions as U,readCursor as z,readFirings as g}from"./firing.js";import{
channelCommand as H}from"./install.js";import{deletedAs as N}from"./deleted_copies.js";import{isDeletedFromLocal as A,localEnd as P,wasLocals as R}from"./locals_first.js";
import{deleteDue as W,switchesToCloud as u,wasLocalAt as v,wasLocalOnce as p}from"./mode.js";import{onDisk as m}from"./packed_sessions.js";import{countsTowardCap as G,
recordsIn as Y}from"./pending_bound.js";import{ingestUrl as j}from"./post.js";import{loadTargetRecord as y,standingNow as M}from"./session_targets.js";import{fileState as O,
loadSessionState as S}from"./state.js";import{wrap as D}from"./term.js";import{promptsIn as w,recordedTo as _,timesOf as b,typedFrom as q}from"./typed_prompts.js";
import{otherAccountOf as B}from"./upload_account.js";function J(t,f,r){const s=j(f);if(s===null||!p(t))return 0;const n=(u(t).at(-1)??0)>r;return U(t).filter(o=>{
if(g(t,o,z(t,o).offset).firings.length>0)return false;const e=g(t,o).firings.at(-1)?.firing;if(e===void 0||!(v(t,e.at)||n&&R(t,e.sid))||I(t,e.sid)||A(t,e.sid)||
B(t,{url:s,env:f},e.id)!==null)return false;if(!C(m(e.transcript)))return false;return(y(t,e.sid)?.targets??[]).some(({kind:a,ledgerKey:i,slug:d})=>a==="repo"&&
O(S(t,{repoKey:i,sessionId:e.sid}),"main").sentOffset<e.eof&&M(t,e.sid,i,d)==="granted")}).length}function K(t,f){const r={itself:0,copy:0};if(!p(t))return r;for(const s of U(
t)){const n=g(t,s).firings.at(-1)?.firing;if(n===void 0||I(t,n.sid)||!C(m(n.transcript)))continue;const o=N(t,f,n.sid,n.transcript);if(o===null)continue;const{size:e}=L(
m(n.transcript));if(!w(n.transcript,0,e,u(t)[0]??Infinity,b(t,f,n.transcript),_(t,n.sid,e)).typed)continue;const a=i=>{const{sentOffset:d}=O(S(t,{repoKey:i,sessionId:n.
sid}),"main");return d<n.eof||d>e};if((y(t,n.sid)?.targets??[]).some(({kind:i,ledgerKey:d,slug:l})=>i==="repo"&&a(d)&&M(t,n.sid,d,l)==="granted"))r[o]+=1}return r}
function ut(t,f,r,s){if(!p(t))return false;try{const{size:n}=L(m(s));const o=Math.max(0,...(y(t,r)?.targets??[]).map(({ledgerKey:i})=>O(S(t,{repoKey:i,sessionId:r}),
"main").sentOffset));if(![...Y(s,o,n)].some(({record:i})=>G(i)||i.type==="response_item"))return false;if(A(t,r))return true;const[e,a]=[q(t,s,u(t).at(-1)??Infinity),
b(t,f,s)];if(w(s,0,n,e,a,_(t,r,n),Date.now()).typed)return false;return(P(t,r)??0)>o||w(s,o,n,e,a).before}catch{return false}}const Q=864e5;function pt(t){const[
f,r]=[u(t.home).at(-1)??0,t.now().getTime()];const s=J(t.home,t.env,r);const n=K(t.home,t.env);const o=W(t.home)!==null;const e=p(t.home)&&k(t.home,F(t.home))===
"unreadable";const a=e?[c.deletedListInTheWay]:[...n.itself>0?[c.deletedInUse(n.itself,o)]:[],...n.copy>0?[c.deletedCopiesInUse(n.copy,o)]:[]];if(s===0)return a.
flatMap(l=>["",...D(l,2)]);const i=l=>H(t.env,t.selfPath,l);const d=[c.held(s,f>r?E(f,r):null),...f-r>Q?[c.heldLong(i(T.connectCommand),i(T.toCloudCommand))]:[],
...a];return d.flatMap(l=>["",...D(l,2)])}export{K as deletedSessionsInUse,ut as goesOnHere,pt as heldSessionLines,J as heldSessions};
