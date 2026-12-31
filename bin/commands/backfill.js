import{lstatSync as ve,realpathSync as re}from"node:fs";import{basename as In,isAbsolute as vn}from"node:path";import{classifyCodexRollout as Cn,codexThreadRows as On}from"../agents/codex_children.js";
import{codexThreadIdOf as Ce}from"../agents/codex_cli.js";import{isAnotherPiFile as Rn}from"../agents/pi_held.js";import{loadCodexThreadNotes as Tn,saveCodexThreadNotes as Oe}from"../codex_children_state.js";
import{admitsTranscript as Re,agentIsolatesRecords as En,DIALECTS as Nn,runningAgent as An}from"../agents/registry.js";import{BACKFILL as s,COMMANDS as $,FINALIZE as Ln,
REJECTED as Pn,SCAN as Te,URLS as ie,shortDate as zn}from"../copy/index.js";import{captureStanding as Dn,grantsUnreadable as Fn,hasAnyConsent as Ee,isCaptureAllowed as Ne}from"../consent.js";
import{folderStandingOf as de}from"../folder_grants.js";import{envCredentialToken as _n,loadCredential as $n}from"../credential.js";import{EXIT as L}from"../exit.js";
import{firstReflogSeconds as Un,onceStrictRepoSlug as Hn,strictProbe as Kn,unlessSilent as X}from"../git.js";import{FOLDER_REPOSITORY_FORBIDDEN as Ae,planChunk as Bn}from"../policy.js";
import{CAPTURE_NOT_APPROVED as jn,ingestUrl as Wn}from"../post.js";import{antigravityConversationOf as Gn,isCodexFoldId as qn,packedCopyOf as Le,piSessionOf as Vn,
sessionFileStem as Xn}from"../paths.js";import{commandAncestry as Yn}from"../command_ancestry.js";import{resolveProjectKeys as ae}from"../project.js";import{TOP_LEVEL_CWD_ONLY as Jn,
capOf as Zn,codexFoldSkipOf as Qn,findSubagentTranscriptsChecked as le,forgetCodexFoldSkips as xn,groupKey as et,loadTargetRecord as Pe,scanTranscriptKeys as nt,
stopKeyOf as ue,stopTarget as tt,workTreeRootOf as ot}from"../session_targets.js";import{SESSION_LIVE_WINDOW_MS as ze}from"../spool.js";import{hookFired as st,repliesEnded as rt,
runsThisCommand as it}from"../unhooked.js";import{forgetOffer as dt}from"../machine_state.js";import{fileSize as at,recordCutter as lt}from"../hooks/entry.js";import{
fileState as Y,loadSessionState as J,sealIsCurrent as fe,sentStreams as ut}from"../state.js";import{HISTORY as ce}from"../copy/history.js";import{LOCAL as ft}from"../copy/local.js";
import{isCopyOfDeleted as De}from"../deleted_copies.js";import{isAllInCloud as ct,isDeletedFromLocal as Z,isLocals as Fe,subagentsInLocal as pt}from"../locals_first.js";
import{isSettled as ht,readDone as mt}from"../history_state.js";import{deletedPath as kt,isErased as _e,readErased as $e}from"../erased_list.js";import{modeAt as pe,
readMode as gt}from"../mode.js";import{onDisk as wt,withUnpacked as j}from"../packed_sessions.js";import{terminalSafe as he}from"../printable.js";import{glyph as yt,
paint as N,renderErrorBlock as Q,tildePath as W,truncateMiddle as Ue,truncatePath as me,wrap as v,WRAP_COLUMNS as He}from"../term.js";import{canAsk as St}from"../terminal.js";
import{recallStep as bt}from"./agent_tools.js";import{writeLines as M}from"./context.js";import{askAboutHeld as Mt,waitingNames as It}from"./held.js";import{credentialProblem as vt}from"./credential_problem.js";
import{authCommandFor as Ke,channelCommand as D,connectCommandFor as Be}from"../install.js";import{uploadIdentity as Ct}from"../upload_account.js";import{closeSession as Ot,
closeSpecOf as je,subagentSizes as Rt,unreadableSubagents as Tt}from"../close_session.js";import{ingestUrlUnavailableBlock as Et,resolveSessionTargets as We}from"./finalize.js";
import{olderThanClone as ke,scanMachine as Ge}from"./scan.js";import{renderVerbHelp as Nt}from"../verb_help.js";const At=50*1024*1024;const Lt=e=>pe(e)==="local"?
Infinity:At;const Pt=4e3;const ge=5;const zt=4*1024*1024;const qe=36;const R=4;const x=6;const B=3;const Ve=12;function we(e,n){const t=In(n,".jsonl");if(e==="c\
odex-cli"){return Ce(n)}if(e==="antigravity")return Gn(n);if(e==="pi")return Vn(n);return t===""?null:t}const Dt=4;function ye(e){try{const n=ve(wt(e));return n.
isFile()?{size:n.size,mtimeMs:n.mtimeMs}:null}catch{const n=Le(e);return n===null?null:{size:n.size*Dt,mtimeMs:n.mtimeMs,packed:n.size}}}const Se=(e,n)=>(n.packed??
n.size)>Lt(e);function Xe(e,n,t){const{sentOffset:o}=Y(e,n);return t.packed===void 0?o>=t.size:o>0&&fe(e)&&e.finalized.at>=t.mtimeMs}function Ft(e,n=Ge){const t=n(
e.home,e.env);const o=new Map;const r=m=>{if(!o.has(m))o.set(m,X(()=>Un(m,Kn)));return o.get(m)??null};const i=new Map;const d=m=>{if(!i.has(m))i.set(m,X(()=>ae(
m,true)));return i.get(m)??null};let l=t.notListed.gitSilentSessions??0;let c=0;const w=m=>{try{return Rn(e.home,m)}catch{c+=1;return true}};const f=[];const a=new Map;
const u=Tn(e.home);let k=0;let T=0;let I=0;const p=pe(e.home)==="local";const S=gt(e.home).kind==="ok";const P=$e(e.home);const y=new Set;const O=m=>!p&&S&&Fe(e.
home,m)&&y.add(m)!==void 0;const h=new Set;const g=m=>m!==null&&Z(e.home,m)&&h.add(m)!==void 0;const F=!p&&S?pt(e.home):new Map;const b=m=>{const A=!p&&S?u.get(
m)?.parent??F.get(m):void 0;return A!==void 0&&(Z(e.home,A)||Fe(e.home,A)&&!ct(e.home,A))};const _=m=>P==="unreadable"||m!==null&&(P.has(m)||O(m)||b(m));const G=[];
const q=new Set(It(e.home));const z=[];for(const m of p?[...t.repos,...t.withoutRemote??[]]:t.repos){if(q.has(m.slug)){z.push(m.slug);continue}const A=[];const oe=new Map;
for(const C of m.members??[]){const K=d(C.clone);if(K===null||K==="silent"){l+=1;continue}if(!oe.has(C.clone)){oe.set(C.clone,Ne(e.home,K,()=>m.slug))}if(oe.get(
C.clone)!==true)continue;const U=ye(C.session.path);if(U===null||w(C.session.path))continue;const H=we(C.agent,C.session.path);if(_(H))continue;if(H===null?U.size===
0:Xe(J(e.home,{repoKey:C.clone,sessionId:H}),"main",U)){const se=p&&C.agent!=="cursor"?r(C.clone):null;if(typeof se==="number"&&!ke(U.mtimeMs,se))G.push({...Ze(
C,m.slug,H,U),firstReflogSec:se});continue}if(C.agent==="codex-cli"&&H!==null&&Ye(e.home,u,H,U))continue;if(C.agent==="cursor"){T+=1;continue}const V=r(C.clone);
if(V==="silent"){l+=1;continue}if(V===null){a.set(C.clone,(a.get(C.clone)??0)+1);continue}if(ke(U.mtimeMs,V))continue;if(Se(e.home,U)){I+=1;continue}if(g(H))continue;
A.push({...Ze(C,m.slug,H,U),firstReflogSec:V})}if(A.length===0)continue;A.sort((C,K)=>C.mtimeMs-K.mtimeMs||(C.path<K.path?-1:1));f.push({slug:m.slug,candidates:A});
k+=A.length}const E=[];const Ie=Ut(e,t,u,w,_,g,E);k+=Ie.length;return{repos:f,parent:Ie,total:k,cursorSessions:T,overSize:I,gitSilent:l,recordUnreadable:c,folderGone:$t(
e.home,t.withoutFolder??[],_),...p?{sent:G,outside:E}:{},...z.length===0?{}:{notInAccount:z},...y.size===0?{}:{heldHere:{count:_t(e.home,y),command:D(e.env,e.selfPath??
"",ft.toCloudCommand)}},...h.size===0?{}:{deletedHere:h.size},noReflog:[...a.entries()].map(([m,A])=>({path:m,sessions:A})).sort((m,A)=>m.path<A.path?-1:1)}}function _t(e,n){
const t=new Set(mt(e).flatMap(o=>ht(o)?[o.id]:[]));return[...n].filter(o=>!t.has(o)).length}function $t(e,n,t){if(n.length===0)return 0;const o=ut(e);return n.filter(
({agent:r,session:i})=>{const d=we(r,i.path);return!t(d)&&(d===null||!(o.has(Xn(d))||o.has(`agent-${d}`)))}).length}function Ut(e,n,t,o,r,i,d){const l=(e.now??(()=>new Date))().
getTime();if(!Ee(e.home))return[];const c=[];for(const w of n.folders??[]){for(const f of w.members??[]){if(!En(f.agent))continue;const a=ye(f.session.path);if(a===
null||Se(e.home,a)||o(f.session.path))continue;const u=we(f.agent,f.session.path);if(u===null||r(u))continue;if(f.agent==="codex-cli"&&Ye(e.home,t,u,a))continue;
const k=Ht(e.home,e.env,u,f.session.path,a,l-a.mtimeMs>=ze);if(!k&&i(u))continue;(k?d:c).push({agent:f.agent,sessionId:u,path:f.session.path,dir:w.path,mtimeMs:a.
mtimeMs,startedMs:f.session.startedMs??f.session.mtimeMs,size:a.size})}}return c.sort((w,f)=>w.mtimeMs-f.mtimeMs||(w.path<f.path?-1:1))}function Ye(e,n,t,o){const r=n.
get(t);if(r===void 0)return false;if(r.parent===null||r.skip!==void 0)return true;return tn(e,r.parent).some(i=>Xe(i,`agent-${t}`,o))}function Je(e,n,t,o){if(Y(
e,"main").sentOffset<n)return false;for(const r of t){const i=o===void 0?r.size:Math.min(r.size,Zn(o,r.fileKey));if(Y(e,r.fileKey).sentOffset<i)return false}return true}
function Ht(e,n,t,o,r,i){const d=Pe(e,t);if(d===null||!d.settled)return false;if(r.packed!==void 0&&d.updatedAt<r.mtimeMs)return false;const l=r.packed===void 0?
r.size:d.scan.main?.size??-1;const c=le(e,n,o,"plan");if(c.listFailed)return false;const w=c.found;let f=d.scan.main?.size===l;for(const p of w)if(d.scan[p.fileKey]?.
size!==p.size)f=false;const a=d.targets.some(p=>p.kind==="folder"&&d.stopped[ue(p)]!==void 0);if(!f&&!a)return false;const u=p=>{const S=J(e,{repoKey:p.ledgerKey,
sessionId:t});return S.endHold===null&&Je(S,l,w,void 0)&&(fe(S)||!i)};const k=new Set;for(const p of Object.values(d.roots)){if(p.state!=="repo")continue;if(Dn(
e,{worktree:p.toplevel,consent:p.commonDir},p.slug)!=="granted")continue;k.add(et(p))}for(const p of k){const S=d.targets.find(P=>P.kind==="repo"&&P.groupKey===
p);if(S!==void 0&&d.stopped[ue(S)]!==void 0)continue;if(S===void 0||!u(S))return false}const T=Object.keys(d.roots).length===0&&d.unresolved.length===0;const I=d.
targets.find(p=>p.kind==="folder");if(I!==void 0){if(d.stopped[ue(I)]!==void 0)return true;if(T&&de(e,I.folder??"")==="granted"){return d.scan.main?.offset===l&&
u(I)}return true}if(T&&d.launchFolder!==null){try{if(de(e,re(d.launchFolder))==="granted")return false}catch{}}return true}function Ze(e,n,t,o){return{agent:e.agent,
slug:n,sessionId:t,path:e.session.path,dir:e.dir,clone:e.clone,commonDir:e.commonDir,mtimeMs:o.mtimeMs,startedMs:e.session.startedMs??e.session.mtimeMs,size:o.size}}
const Qe=Nn.map(e=>e.id);function Kt(e){const n=new Map;for(const o of e.candidates){const r=n.get(o.dir)??{"claude-code":0,"codex-cli":0,cursor:0,antigravity:0,
pi:0};r[o.agent]+=1;n.set(o.dir,r)}const t=o=>Qe.reduce((r,i)=>r+o[i],0);return[...n.entries()].map(([o,r])=>({dir:o,counts:r})).sort((o,r)=>t(r.counts)-t(o.counts)||
(o.dir<r.dir?-1:1))}function xe(e,n,t){const o=[];if(e.cursorSessions>0)o.push(...v(s.cursorNotUploaded(e.cursorSessions),R));if(e.overSize>0)o.push(...v(s.overSizeNote(
e.overSize),R));for(const r of e.noReflog){o.push(...v(s.noReflogNote(r.sessions,me(W(r.path,t),40)),R))}if(e.heldHere!==void 0&&e.heldHere.count>0)o.push(...v(
ce.heldHere(e.heldHere.count,e.heldHere.command),R));if(e.deletedHere!==void 0){const r=$e(t,kt(t))==="unreadable"?ce.deletedListUnreadable:ce.deletedHere;o.push(
...v(r(e.deletedHere),R))}if(e.notInAccount!==void 0)o.push(...v(s.notInAccount(e.notInAccount.map(r=>he(r)).join(", "),e.notInAccount.length),R));if((e.folderGone??
0)>0)o.push(...v(s.folderGoneNote(e.folderGone),R));return o.map(r=>N(n,"muted",r))}function Bt(e,n){const{colour:t,home:o,nowMs:r}=n;const i=y=>`${s.notYetUploaded(
y.candidates.length)} \xB7 ${Te.since(zn(Math.min(...y.candidates.map(O=>O.startedMs)),r))}`;const d=y=>Qe.filter(O=>y[O]>0).map(O=>`${Te.agent[O]} ${y[O]}`).join(
" \xB7 ");const l=e.repos.map(y=>Kt(y));const c=Math.max(0,...e.repos.map(i).map(y=>y.length),...l.flatMap(y=>y.map(O=>d(O.counts).length)));const w=He-c;const f=Math.
max(8,Math.min(qe,...[Math.max(0,...e.repos.map(y=>y.slug.length))],w-R-B));const a=Math.max(Ve,w-x-2);const u=y=>me(W(y,o),a);const k=Math.max(0,...l.flatMap(y=>y.
map(O=>u(O.dir).length)));const T=Math.max(R+f+B,x+k+2);const I=n.standalone===false;const p=[""];if(e.repos.length>0){p.push(...I?[`  ${N(t,"strong",s.offerHeadingOptional)}`]:
v(s.offerHeading(e.repos.length,true),2),"")}for(const[y,O]of e.repos.entries()){p.push(`${" ".repeat(R)}${N(t,"text",`${Ue(O.slug,f).padEnd(T-R)}${i(O)}`)}`);for(const h of l[y]){
p.push(`${" ".repeat(x)}${N(t,"muted",`${u(h.dir).padEnd(T-x)}${d(h.counts)}`)}`)}}const S=e.parent??[];if(S.length>0){if(e.repos.length>0)p.push("");p.push(...v(
s.parentHeading(S.length),2),"");const y=new Map;for(const b of S)y.set(b.dir,(y.get(b.dir)??0)+1);const O=[...y.entries()].sort((b,_)=>_[1]-b[1]||(b[0]<_[0]?-1:
1));const h=Math.max(Ve,He-R-B-s.parentRowCounts(99999).length);const g=O.map(([b,_])=>({path:me(W(b,o),h),count:_}));const F=Math.max(...g.map(b=>b.path.length));
for(const b of g){p.push(`${" ".repeat(R)}${N(t,"text",`${b.path.padEnd(F+B)}${s.parentRowCounts(b.count)}`)}`)}p.push("",...v(s.parentNote,R).map(b=>N(t,"muted",
b)))}const P=xe(e,t,o);if(P.length>0)p.push("",...P);p.push("",...(I?s.uploadNoteOptional:s.uploadNote).map(y=>`  ${y}`),"");return p}function jt(e){const n=nt(
e,0,zt,Jn,{first:true,includeUnterminatedTail:true});if(n.kind==="unreadable")return{kind:"unreadable"};const t=n.hits.find(o=>o.kind==="cwd");return t===void 0?
{kind:"none"}:{kind:"found",cwd:t.value}}function Wt(e,n){if(!vn(e))return false;try{const t=re(e);return X(()=>ae(t,true)?.consent===n)}catch{return false}}function en(e,n,t,o,r){
const i=e.now().getTime();const d=st(e.home,o,r);const l=i-n.mtimeMs>=ze||!d&&rt(e.home,e.env,t,n.size,i);const c=it(e.env,o);return{seal:l&&!c,open:!l&&!d&&!c}}
const nn=e=>({kind:"failed",reason:s.subagentUnreadable,...e===null?{}:{unread:e}});function be(e,n){if("delivery"in e){const{delivery:t}=e;const o=t.kind==="no\
thing-to-send"?t.why:t.kind==="attempted"?t.stuck:void 0;if(o==="read-failed"){return e.kind==="subagents-held"?nn(e.path??null):{kind:"failed",reason:s.couldntBeRead}}
if(o==="unwritable")return{kind:"failed",reason:s.stateNotSaved};if(o==="subagents-left")return{kind:"failed",reason:s.subagentLeft}}switch(e.kind){case"stopped":
return{kind:"rejected"};case"delivered":return{kind:"uploaded",...n===void 0?{}:{open:n}};case"sealed":case"already":case"refused":case"unacknowledged":return{kind:"\
uploaded"};case"never-captured":return{kind:"failed",reason:s.refusedByServer};case"paused":case"lock-lost":return{kind:"skipped",reason:s.parentBusy};case"not-\
delivered":case"subagents-held":{const t=e.delivery;if(t.kind==="stopped")return{kind:"rejected"};if(t.kind==="nothing-to-send")return{kind:"uploaded"};if(t.kind===
"no-repo")return{kind:"failed",reason:s.noRepoIdentity};if(t.disposition==="ok")return{kind:"uploaded"};if(t.disposition==="fatal")return{kind:"rejected"};if(t.
disposition==="later"){if(t.detail?.code===jn)return{kind:"held"};if(t.held===true)return{kind:"failed",reason:s.notOnThere};if(t.detail?.code==="repository_for\
bidden"){return{kind:"failed",reason:s.repositoryForbidden}}if(t.refusalHeld===true)return{kind:"failed",reason:s.refusedByServer,refused:true};return{kind:"sto\
pped",unreachable:t.unreachable===true}}return{kind:"failed",reason:s.refusedByServer,refused:true}}}}function ee(e,n,t){return Math.max(0,...tn(e,n).map(o=>Y(o,
t).sentOffset))}const tn=(e,n)=>(Pe(e,n)?.targets??[]).map(({ledgerKey:t})=>J(e,{repoKey:t,sessionId:n}));const Gt={header:s.codexHeaderUnreadable,"no-parent":s.
codexNoParent,"parent-unmatched":s.codexParentUnmatched};function on(e,n,t,o){const r=Cn(n,e.codexIndex());if(r.kind==="root")return null;if(r.kind==="skip"){const l=Ce(
n);if(r.why==="no-parent"&&l!==null&&qn(l))e.learned.set(l,{parent:null});return{kind:"skipped",reason:Gt[r.why]}}const i=`agent-${r.childId}`;e.learned.set(r.childId,
{parent:r.parentId});const d=r.parentId;e.children.push({parentId:d,childId:r.childId,fileKey:i,path:n,sentBefore:ee(e.ctx.home,d,i),closeParent:l=>t(l,d),refusal:l=>l===
void 0?o(n,r.childId):o(l,d)});return{kind:"deferred"}}function sn(e,n,t){const o=e.ctx.home;if(t?.kind==="failed"||t?.kind==="held"||t!==void 0&&Me(t))return t;
const r=ee(o,n.parentId,n.fileKey);const i=r>0?n.refusal():null;if(i!==null&&Me(i))return r>n.sentBefore?{kind:"uploaded"}:i;const d=r>0&&qt(n.path,r);if(!d&&r>
n.sentBefore)return{kind:"uploaded"};if(!d&&r>0)return{kind:"skipped",reason:s.codexAlreadySent};if(!d&&ee(o,n.parentId,"main")===0)return{kind:"skipped",reason:s.
codexParentNotUploaded};if(rn(e,n)){e.learned.set(n.childId,{parent:n.parentId,skip:"folder"});return{kind:"skipped",reason:an.folder}}if(d)return{kind:"failed",
reason:s.codexPartSent};const l=Qn(n.parentId,n.fileKey);if(l===void 0){return{kind:"skipped",reason:s.codexParentUnmatched}}e.learned.set(n.childId,{parent:n.parentId,
skip:l});return{kind:"skipped",reason:an[l]}}const Me=e=>e.kind==="skipped"&&[s.turnedOff,s.erased,s.deletedHere,s.deletedCopy].some(n=>n===e.reason);function qt(e,n){
const t=at(e)??0;if(t<=n)return false;try{return Bn(lt(e),n,t).kind!=="wait"}catch{return true}}function rn(e,n){const t=e.codexIndex();const o=t?.get(n.childId);
const r=t?.get(n.parentId);return o!==void 0&&r!==void 0&&o.cwd!==r.cwd}async function dn(e){const{home:n,env:t}=e.ctx;const o=new Map;const r=new Set;for(const i of e.
children){if(e.closed.has(i.parentId)||r.has(i.parentId))continue;if(ee(n,i.parentId,i.fileKey)>i.sentBefore||rn(e,i))continue;const d=e.codexIndex()?.get(i.parentId);
if(d===void 0)continue;r.add(i.parentId);const l=i.refusal(d.rollout)??e.children.flatMap(c=>c.parentId===i.parentId?c.refusal()??[]:[]).find(Me);if(l!==void 0){
o.set(i.parentId,l);continue}await j(n,async()=>{const c=le(n,t,d.rollout);const w=new Set(e.children.filter(f=>f.parentId===i.parentId).map(f=>f.fileKey));if(c.
listFailed||!c.found.some(f=>w.has(f.fileKey)))return;o.set(i.parentId,await i.closeParent(d.rollout))})}return o}const an={late:s.codexParentSealed,idle:s.codexSessionIdle,
folder:s.codexOtherFolder};function ln(e){const{ctx:n}=e;return{home:n.home,env:n.env,nodeVersion:n.nodeVersion,identity:Ct(n.home,{url:e.url,env:n.env}),url:e.
url}}function un(e){return e.kind==="fatal"&&e.why==="rejected"?{kind:"rejected"}:{kind:"failed",reason:s.replayStopped}}async function fn(e,n){const t=await e.
close(n);return t.kind==="refused"?e.close(n):t}const cn=e=>{try{const n=ve(e,{throwIfNoEntry:false});return n?.isFile()===true?n.mtimeMs:n===void 0?Le(e)?.mtimeMs??
null:null}catch{return null}};function pn(e,n){const t=ye(n);if(t===null)return{kind:"skipped",reason:s.fileGone};if(t.packed!==void 0)return{kind:"failed",reason:s.
couldntBeRead};return Se(e,t)?{kind:"skipped",reason:s.overSize}:t}const hn=e=>"kind"in e;function mn({ctx:e},n){const t=cn(n.path);if(t===null)return{kind:"ski\
pped",reason:s.fileGone};if(!Re(e.home,e.env,n.path)){return{kind:"skipped",reason:s.outsideAgentFolder}}if(n.sessionId===null)return{kind:"failed",reason:s.unrecognisedFileName};
if(_e(e.home,n.sessionId))return{kind:"skipped",reason:s.erased};if(Z(e.home,n.sessionId))return{kind:"skipped",reason:s.deletedHere};if(n.firstReflogSec!==void 0&&
ke(t,n.firstReflogSec))return{kind:"skipped",reason:s.olderThanClone};const o=X(()=>ae(n.clone,true));if(o==="silent")return{kind:"failed",reason:s.gitSilent};if(o===
null)return{kind:"failed",reason:s.noRepoIdentity};if(!Ne(e.home,o,()=>n.slug))return{kind:"skipped",reason:s.turnedOff};return{keys:o,sessionId:n.sessionId}}function Vt(e,n){
const t=mn(e,n);if(hn(t))return t;const o=pn(e.ctx.home,n.path);if("kind"in o)return o;if(De(e.ctx.home,e.ctx.env,t.sessionId,n.path))return{kind:"skipped",reason:s.
deletedCopy};if(n.byCommit!==true&&(n.agent==="claude-code"||n.agent==="pi")){const r=e.readCwd(n.path);if(r.kind==="unreadable")return{kind:"skipped",reason:s.
couldntBeRead};if(r.kind==="none")return{kind:"skipped",reason:s.folderNotRecorded};const i=Wt(r.cwd,n.commonDir);if(i==="silent")return{kind:"failed",reason:s.
gitSilent};if(!i)return{kind:"skipped",reason:s.folderDiffers}}return{kind:"admitted",found:o,...t}}const kn=(e,n)=>j(e.ctx.home,()=>Xt(e,n));async function Xt(e,n){
const{ctx:t}=e;const o=Vt(e,n);if(o.kind!=="admitted")return o;const{found:r,keys:i,sessionId:d}=o;if(n.agent==="codex-cli"){const c=on(e,n.path,(w,f)=>kn(e,{...n,
path:w,sessionId:f}),(w,f)=>{const a=mn(e,{...n,path:w,sessionId:f});return hn(a)?a:null});if(c!==null)return c}e.closed.add(d);const l=[];try{const c=await We(
{home:t.home,env:t.env,nowMs:t.now().getTime(),turnEndCwd:n.dir},d,n.path,{keys:i,slugOf:Hn(i.worktree)},l,{replay:ln(e)});if(c.kind==="busy")return{kind:"skipp\
ed",reason:s.parentBusy};if(c.kind==="replay-stopped")return un(c.step);const w=c.heartbeat;const f=c.targets.find(I=>I.kind==="repo"&&(I.worktrees.includes(i.worktree)||
I.ledgerKey===i.worktree||I.commonDir===i.consent));if(f===void 0)return{kind:"failed",reason:s.noRepoIdentity};const a=je(f,c.scan,c);const{seal:u,open:k}=en(t,
r,n.path,d,[a.projectKey]);const T=await fn(e,{home:t.home,env:t.env,nodeVersion:t.nodeVersion,agentId:n.agent,cwd:n.dir,url:e.url,credential:e.credential,projectKey:a.
projectKey,redactionRoots:a.redactionRoots,repoSlug:a.repoSlug,sessionId:d,transcriptPath:n.path,eof:r.size,seal:u,allowNeverCaptured:true,...e.requestTimeoutMs===
void 0?{}:{requestTimeoutMs:e.requestTimeoutMs},worktrees:a.worktrees,...a.isolation===void 0?{}:{isolation:a.isolation},heartbeat:w});return be(T,k?d:void 0)}finally{
for(const c of l){try{c()}catch{}}}}const gn=(e,n)=>j(e.ctx.home,()=>Jt(e,n));function wn({ctx:e},n){if(cn(n.path)===null)return{kind:"skipped",reason:s.fileGone};
if(_e(e.home,n.sessionId))return{kind:"skipped",reason:s.erased};if(Z(e.home,n.sessionId))return{kind:"skipped",reason:s.deletedHere};if(!Re(e.home,e.env,n.path))
return{kind:"skipped",reason:s.outsideAgentFolder};return Ee(e.home)?null:{kind:"skipped",reason:s.turnedOff}}function Yt(e,n){try{if(Object.keys(n.roots).length>
0&&n.launchFolder!==null&&de(e,re(n.launchFolder))==="granted")return s.parentOtherRepository}catch{}return s.parentTouchedNothing}async function Jt(e,n){const{
ctx:t}=e;const o=wn(e,n);if(o!==null)return o;const r=pn(t.home,n.path);if("kind"in r)return r;if(De(t.home,t.env,n.sessionId,n.path))return{kind:"skipped",reason:s.
deletedCopy};if(n.agent==="codex-cli"){const d=on(e,n.path,(l,c)=>gn(e,{...n,path:l,sessionId:c}),(l,c)=>wn(e,{...n,path:l,sessionId:c}));if(d!==null)return d}if(ot(
n.dir,new Map)!==null)return{kind:"failed",reason:s.gitSilent};e.closed.add(n.sessionId);const i=[];try{const d=Rt(t.home,t.env,n.path);const l=await We({home:t.
home,env:t.env,nowMs:t.now().getTime(),turnEndCwd:null},n.sessionId,n.path,null,i,{replay:ln(e)});if(l.kind==="busy")return{kind:"skipped",reason:s.parentBusy};
if(l.kind==="replay-stopped")return un(l.step);const c=l.heartbeat;if(l.targets.length===0){const u=Tt(t.home,t.env,n.path,null);return u===null?{kind:"skipped",
reason:Yt(t.home,l.record)}:nn(u.path)}const{seal:w,open:f}=en(t,r,n.path,n.sessionId,l.targets.map(u=>u.ledgerKey));const a=[];for(const u of l.targets){const k=je(
u,l.scan,l);const T=k.sizeCap===void 0?r.size:Math.min(r.size,k.sizeCap.main??0);const I=J(t.home,{repoKey:k.projectKey,sessionId:n.sessionId});const p=le(t.home,
t.env,n.path);if(!p.listFailed&&I.endHold===null&&Je(I,T,p.found,k.sizeCap)&&(fe(I)||!w)){a.push({kind:"uploaded"});continue}const S=await fn(e,{home:t.home,env:t.
env,nodeVersion:t.nodeVersion,agentId:n.agent,cwd:n.dir,url:e.url,credential:e.credential,projectKey:k.projectKey,redactionRoots:k.redactionRoots,repoSlug:k.repoSlug,
sessionId:n.sessionId,transcriptPath:n.path,eof:k.sizeCap===void 0?r.size:Math.min(r.size,k.sizeCap.main??0),seal:w,allowNeverCaptured:true,...e.requestTimeoutMs===
void 0?{}:{requestTimeoutMs:e.requestTimeoutMs},worktrees:k.worktrees,subagentsAtStart:d,...k.sizeCap===void 0?{}:{sizeCap:k.sizeCap},...k.isolation===void 0?{}:
{isolation:k.isolation},heartbeat:c});if(S.kind==="lock-lost"){a.push(be(S));break}if("delivery"in S&&S.delivery.kind==="attempted"&&S.delivery.detail?.code===Ae){
if(c())tt(t.home,n.sessionId,u,Ae,Date.now());a.push({kind:"skipped",reason:s.parentFolderRefused});continue}const P=be(S,f?n.sessionId:void 0);a.push(P)}return a.
find(u=>u.kind==="rejected")??a.find(u=>u.kind==="stopped")??a.find(u=>u.kind==="held")??a.find(u=>u.kind==="failed")??a.find(u=>u.kind==="skipped"&&u.reason===
s.parentBusy)??a.find(u=>u.kind==="uploaded"&&u.open!==void 0)??a.find(u=>u.kind==="uploaded")??a[0]}finally{for(const d of i){try{d()}catch{}}}}const yn=()=>({
uploaded:0,held:0,stopped:false,unreachable:false,rejected:false,skipped:new Map,failed:new Map});const ne=(e,n)=>void e.set(n,(e.get(n)??0)+1);function Sn(e){const n=[];
if(e.uploaded>0)n.push(s.uploaded(e.uploaded));for(const[t,o]of e.skipped)n.push(s.skipped(o,t));if(e.held>0)n.push(s.held(e.held));for(const[t,o]of e.failed)n.
push(s.failed(o,t));if(e.stopped)n.push(s.stopped);return n.join(" \xB7 ")}const te=e=>[...e.values()].reduce((n,t)=>n+t,0);function Zt(e){if(e.signal!==void 0)
return{signal:e.signal,dispose:()=>void 0};const n=new AbortController;const t=()=>{if(n.signal.aborted)process.exit(L.ok);n.abort()};process.on("SIGINT",t);return{
signal:n.signal,dispose:()=>void process.off("SIGINT",t)}}async function bn(e,n={}){const t=(f,a,u=0)=>({exit:f,end:a,uploaded:u});const o=$n({env:e.env,home:e.
home});if(o.kind==="absent"){M(e.stderr,Q({kind:"bad",code:"NO_CREDENTIAL",what:s.notConnectedWhat,why:[s.notConnectedWhy],fixLabel:s.notConnectedFixLabel,fixes:[
Be(e.env,e.selfPath)]},e.colour));return t(L.notConnected,"refused")}if(o.kind!=="ok"){M(e.stderr,vt(o,e.colour,Ke(e.env,e.selfPath)));return t(L.notConnected,"\
refused")}const r=Wn(e.env);if(r===null){M(e.stderr,Et(e));return t(L.failure,"refused")}if(Fn(e.home)){M(e.stderr,Q({kind:"bad",code:"GRANTS_UNREADABLE",what:s.
grantsUnreadableWhat,why:[s.grantsUnreadableWhy],fixLabel:s.grantsUnreadableFixLabel,fixes:[D(e.env,e.selfPath,$.backfill)]},e.colour));return t(L.failure,"refu\
sed")}await Mt(e);const i=Ft(e,n.scanMachine??Ge);const d=i.gitSilent??0;const l=i.recordUnreadable??0;if(l>0)M(e.stdout,["",...v(s.recordUnreadableNote(l),2)]);
if(d>0)M(e.stdout,["",...v(s.gitSilentNote(d,D(e.env,e.selfPath,$.backfill)),2)]);if(i.total===0){const f=d+l+(i.notInAccount?.length??0)===0;const a=t(f?L.empty:
L.ok,d>0?"stopped":"nothing");if(n.fromConnect===true)return a;const u=xe(i,e.colour,e.home);if(f)M(e.stdout,["",...v(s.nothingToUpload,2)]);if(u.length>0)M(e.stdout,
["",...u]);return a}M(e.stdout,Bt(i,{colour:e.colour,home:e.home,nowMs:e.now().getTime(),standalone:n.fromConnect!==true}));const{signal:c,dispose:w}=Zt(n);try{
if(!St(e)){const a=await Mn(e,i,{url:r,credential:o.credential},n,c);if(a.uploaded>0)M(e.stdout,["",...v(s.toErase(D(e.env,e.selfPath,$.eraseShape)),2)]);return a}
let f;try{const a=n.fromConnect===true?s.questionOptional(i.total):s.question(i.total);f=await e.ask(`  ${N(e.colour,"text",a)}`)}catch{M(e.stdout,["",...v(s.interrupted(
D(e.env,e.selfPath,$.backfill)),2)]);return t(L.ok,"interrupted")}if(!/^\s*y(es)?\s*$/i.test(f)){const a=D(e.env,e.selfPath,$.backfill);const u=n.fromConnect===
true?s.declinedOptional(a):s.declined(a);M(e.stdout,["",...v(u,2)]);return t(L.ok,"declined")}return await Mn(e,i,{url:r,credential:o.credential},n,c)}finally{w()}}
async function Mn(e,n,t,o,r){const i=Qt(e,t,o);try{return await xt(e,n,i,o,r)}finally{Oe(e.home,i.learned)}}function Qt(e,n,t={}){xn();return{ctx:e,...n.requestTimeoutMs===
void 0?{}:{requestTimeoutMs:n.requestTimeoutMs},url:n.url,credential:n.credential,close:t.closeSession??Ot,readCwd:t.readCwd??jt,codexIndex:(()=>{let o;return()=>o===
void 0?o=On(e.home,e.env):o})(),children:[],closed:new Set,learned:new Map}}async function Xo(e){const n=await dn(e);const t=[];for(const o of e.children)t.push(
await j(e.ctx.home,()=>sn(e,o,n.get(o.parentId))));Oe(e.ctx.home,e.learned);return t}async function xt(e,n,t,o,r){const i=n.parent??[];const d=[...n.repos.flatMap(
h=>h.candidates),...i].some(h=>h.agent==="codex-cli");const l=[...n.repos.map(h=>h.slug),...i.length>0?[s.parentLabel]:[],...d?[s.codexSubagentsLabel]:[]];const c=R+
Math.min(qe,Math.max(...l.map(h=>h.length)))+B;const w=(h,g)=>`${" ".repeat(R)}${Ue(h,c-R-B).padEnd(c-R)}${g}`;const f=[...n.repos.map(h=>({name:h.slug,slug:h.slug,
items:h.candidates})),...i.length>0?[{name:s.parentLabel,slug:null,items:i}]:[]];M(e.stdout,[...v(s.runHeading(n.total),2)]);let a=0;let u=0;let k=0;let T=0;const I=[];
const p=new Set;const S=()=>{const h=D(e.env,e.selfPath,$.backfill);for(const g of[...p].slice(0,ge))M(e.stdout,v(s.subagentUnreadableNote(he(W(g,e.home)),h),4));
if(p.size>ge)M(e.stdout,v(s.subagentUnreadableMore(p.size-ge),4));if(I.length>0)M(e.stdout,v(s.lastTurnOpenNote(I.length,h),4));for(const g of I)M(e.stdout,[`  \
    ${D(e.env,e.selfPath,Ln.commandSession(he(g)))}`])};for(const h of f){const g=yn();let F=false;const b=setTimeout(()=>{F=true;e.stdout.write(`${N(e.colour,"\
muted",w(h.name,"\u2026"))}`)},o.slowAfterMs??Pt);let _=false;try{for(const z of h.items){if(r.aborted)break;const E=_&&h.slug!==null?{kind:"held"}:"clone"in z?
await kn(t,z):await gn(t,z);if(E.kind==="deferred")continue;if(E.kind==="uploaded"){g.uploaded+=1;if(E.open!==void 0)I.push(E.open);o.onUploaded?.({agent:z.agent,
where:"clone"in z?z.slug:W(z.dir,e.home),atMs:z.mtimeMs})}else if(E.kind==="skipped")ne(g.skipped,E.reason);else if(E.kind==="failed"){ne(g.failed,E.reason);if(E.
unread!==void 0)p.add(E.unread)}else if(E.kind==="held"){g.held+=1;if(h.slug!==null)_=true}else{g.stopped=true;g.rejected=E.kind==="rejected";g.unreachable=E.kind===
"stopped"&&E.unreachable;break}}}finally{clearTimeout(b)}if(r.aborted&&!g.stopped){if(F)e.stdout.write("\n");S();M(e.stdout,["",...v(s.interrupted(D(e.env,e.selfPath,
$.backfill)),2)]);return{exit:L.ok,end:"interrupted",uploaded:a+g.uploaded}}a+=g.uploaded;u+=te(g.skipped);k+=g.held;T+=te(g.failed);const G=g.held>0||g.stopped?
"warn":"text";const q=N(e.colour,G,w(h.name,Sn(g)));e.stdout.write(F&&e.colour?`\r${q}
`:`${F?"\n":""}${q}
`);if(g.stopped){S();return eo(e,n,a,g,o.fromConnect===true)}}if(t.children.length>0){const h=yn();const g=await dn(t);for(const F of t.children){const b=await j(
e.home,()=>sn(t,F,g.get(F.parentId)));if(b.kind==="uploaded")h.uploaded+=1;else if(b.kind==="skipped")ne(h.skipped,b.reason);else if(b.kind==="failed"){ne(h.failed,
b.reason);if(b.unread!==void 0)p.add(b.unread)}else if(b.kind==="held")h.held+=1}a+=h.uploaded;u+=te(h.skipped);k+=h.held;T+=te(h.failed);M(e.stdout,[N(e.colour,
"text",w(s.codexSubagentsLabel,Sn(h)))])}const P=k===0&&T===0;const y=s.summary(a,n.total,u,k,T);const O=P?"ok":"warn";M(e.stdout,["",`  ${N(e.colour,O,yt(e.colour,
O))} ${y}`]);S();if(k>0){M(e.stdout,[...v(s.holdNote,4).map(h=>N(e.colour,"muted",h)),`      ${N(e.colour,"accent",D(e.env,e.selfPath,$.backfill))}`])}return{exit:L.
ok,end:"uploaded",uploaded:a}}function eo(e,n,t,o,r){const i=n.total-t;const d=o.rejected?Q({kind:"bad",code:"CREDENTIAL_REJECTED",what:s.credentialStoppedWhat,
why:[s.credentialStoppedWhy],..._n(e.env)!==null?{fixLabel:Pn.fixLabelEnv,fixes:[$.unsetToken]}:{fixLabel:s.credentialStoppedFixLabel,fixes:[r?Be(e.env,e.selfPath):
Ke(e.env,e.selfPath),D(e.env,e.selfPath,$.backfill)]}},e.colour):Q({kind:"warn",what:s.stopWhat(t,n.total),why:[o.unreachable?s.stopWhyUnreachable(i):s.stopWhy(
i)],fixLabel:s.stopFixLabel,fixes:[D(e.env,e.selfPath,$.backfill)]},e.colour);M(e.stdout,["",...d]);return{exit:L.failure,end:"stopped",uploaded:t}}const no={noRemote:[],
ambiguousSessions:0,missingFolderSessions:0,nonRepoSessions:0,gitSilentSessions:0,pathReusedSessions:0,noReflogClones:[],unindexedSessions:0,unreadableAgents:[]};
async function Yo(e,n,t=[],o={}){const r=await bn(e,{...o,fromConnect:true,scanMachine:()=>({repos:n,folders:t,notListed:no})});switch(r.end){case"declined":case"\
nothing":case"refused":return{kind:"declined"};case"stopped":return{kind:"stopped",uploaded:r.uploaded};default:return{kind:"ran",uploaded:r.uploaded}}}async function Jo(e,n=[],t={}){
if(n.includes("--help")||n.includes("-h")){const d="backfill";M(e.stdout,Nt(d));return L.ok}if(pe(e.home)==="local")return await(await import("./read_old_sessions.js")).
backfillHere(e);const o=[];const r=await bn(e,{onUploaded:d=>void o.push(d),...t});if(["uploaded","nothing","declined"].includes(r.end))dt(e.home);if(r.end==="u\
ploaded"||r.end==="interrupted"){M(e.stdout,["",`  ${N(e.colour,"accent",r.uploaded>0?ie.conversations:ie.dashboard)}`])}else if(r.end==="declined"){M(e.stdout,
["",`  ${N(e.colour,"accent",ie.dashboard)}`])}if(r.exit!==L.ok)return r.exit;const i=bt(e,o,"all",()=>An(e.env,t.ancestry??Yn));if(i!==null)M(e.stdout,["",...v(
i,2)]);return r.exit}export{Vt as admitSession,Jo as backfill,Yo as backfillForConnect,Xo as finishCodexChildren,jt as firstRecordedCwd,Ft as planBackfill,Bt as renderOffer,bn as runBackfill,
Qt as startRun,kn as uploadOne,gn as uploadParent};
