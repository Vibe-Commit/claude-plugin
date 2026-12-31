import{existsSync as C,statSync as U}from"node:fs";import{isLocalSlug as $}from"./consent.js";import{clockAfter as v,COMMANDS as A,WAS_OFF as d}from"./copy/index.js";
import{HISTORY as c}from"./copy/history.js";import{LOCAL as D}from"./copy/local.js";import{deletedPath as R,isErased as k,readErased as z}from"./erased_list.js";
import{firingSessions as F,readCursor as H,readFirings as y}from"./firing.js";import{channelCommand as w}from"./install.js";import{deletedAs as B}from"./deleted_copies.js";
import{isDeletedFromLocal as I,localEnd as G,wasLocals as Y}from"./locals_first.js";import{deleteDue as j,switchesToCloud as m,wasLocalAt as q,wasLocalOnce as p}from"./mode.js";
import{areNotesUnreadable as J,canNote as K,notesFault as Q}from"./off_times.js";import{onDisk as g}from"./packed_sessions.js";import{countsTowardCap as V,recordsIn as X}from"./pending_bound.js";
import{ingestUrl as Z}from"./post.js";import{loadTargetRecord as L,standingNow as N}from"./session_targets.js";import{endingWhileOff as x,fileState as O,loadSessionState as S}from"./state.js";
import{renderErrorBlock as T,tildePath as M,truncatePath as ee,wrap as h}from"./term.js";import{canAsk as P}from"./terminal.js";import{promptsIn as b,recordedTo as W,
timesOf as _,typedFrom as ne}from"./typed_prompts.js";import{otherAccountOf as te}from"./upload_account.js";function re(e,t,r){const o=Z(t);if(o===null||!p(e))return 0;
const n=(m(e).at(-1)??0)>r;return F(e).filter(i=>{if(y(e,i,H(e,i).offset).firings.length>0)return false;const s=y(e,i).firings.at(-1)?.firing;if(s===void 0||!(q(
e,s.at)||n&&Y(e,s.sid))||k(e,s.sid)||I(e,s.sid)||te(e,{url:o,env:t},s.id)!==null)return false;if(!C(g(s.transcript)))return false;return(L(e,s.sid)?.targets??[]).
some(({kind:f,ledgerKey:a,slug:l})=>f==="repo"&&O(S(e,{repoKey:a,sessionId:s.sid}),"main").sentOffset<s.eof&&N(e,s.sid,a,l)==="granted")}).length}function se(e,t){
const r={itself:0,copy:0};if(!p(e))return r;for(const o of F(e)){const n=y(e,o).firings.at(-1)?.firing;if(n===void 0||k(e,n.sid)||!C(g(n.transcript)))continue;const i=B(
e,t,n.sid,n.transcript);if(i===null)continue;const{size:s}=U(g(n.transcript));if(!b(n.transcript,0,s,m(e)[0]??Infinity,_(e,t,n.transcript),W(e,n.sid,s)).typed)continue;
const f=a=>{const{sentOffset:l}=O(S(e,{repoKey:a,sessionId:n.sid}),"main");return l<n.eof||l>s};if((L(e,n.sid)?.targets??[]).some(({kind:a,ledgerKey:l,slug:u})=>a===
"repo"&&f(l)&&N(e,n.sid,l,u)==="granted"))r[i]+=1}return r}function ke(e,t,r,o){if(!p(e))return false;try{const{size:n}=U(g(o));const i=Math.max(0,...(L(e,r)?.targets??
[]).map(({ledgerKey:a})=>O(S(e,{repoKey:a,sessionId:r}),"main").sentOffset));if(![...X(o,i,n)].some(({record:a})=>V(a)||a.type==="response_item"))return false;if(I(
e,r))return true;const[s,f]=[ne(e,o,m(e).at(-1)??Infinity),_(e,t,o)];if(b(o,0,n,s,f,W(e,r,n),Date.now()).typed)return false;return(G(e,r)??0)>i||b(o,i,n,s,f).before}catch{
return false}}function E(e){const t=Q(e.home);const r=M(t.path,e.home);if(!t.isDamaged)return{...t,path:r,why:[],fixLabel:d.notesUnreadableWhy,fixes:[d.notesUnreadableFix(
r)]};if(P(e))return{...t,path:r,why:[],fixLabel:d.localsDamaged,fixes:[d.localsDamagedFix(r)]};return{...t,path:r,why:[d.localsDamagedAgent(w(e.env,e.selfPath,A.
status))],fixes:[]}}function Fe(e,t){if(K(e.home))return[];const{path:r,why:o,fixLabel:n,fixes:i}=E(e);return["",...T({kind:"warn",what:d.offNotNoted(t,r),why:o,
fixLabel:n,fixes:i},e.colour)]}function Ie(e,t){if(J(e.home)){const{path:i,isLocals:s,why:f,fixLabel:a,fixes:l}=E(e);return["",...T({kind:"warn",what:s?`${d.localsUnreadable(
i)} ${d.untilItCan}`:d.notesUnreadable(i),why:f,fixLabel:a,fixes:l},e.colour)]}const r=t===null?0:x(e.home,t.key);if(t===null||r===0)return[];const o=$(t.name);
const n=P(e)&&!o?w(e.env,e.selfPath,`${A.connect} ${t.name}`):null;return["",...h(d.inStatus(o?ee(M(t.key,e.home),46):t.name,r,n),2)]}const oe=864e5;function Ne(e){
const[t,r]=[m(e.home).at(-1)??0,e.now().getTime()];const o=re(e.home,e.env,r);const n=se(e.home,e.env);const i=j(e.home)!==null;const s=p(e.home)&&z(e.home,R(e.
home))==="unreadable";const f=s?[c.deletedListInTheWay]:[...n.itself>0?[c.deletedInUse(n.itself,i)]:[],...n.copy>0?[c.deletedCopiesInUse(n.copy,i)]:[]];if(o===0)
return f.flatMap(u=>["",...h(u,2)]);const a=u=>w(e.env,e.selfPath,u);const l=[c.held(o,t>r?v(t,r):null),...t-r>oe?[c.heldLong(a(D.connectCommand),a(D.toCloudCommand))]:
[],...f];return l.flatMap(u=>["",...h(u,2)])}export{se as deletedSessionsInUse,ke as goesOnHere,Ne as heldSessionLines,re as heldSessions,Fe as notNotedLines,E as notesRepair,Ie as wasOffLines};
