import{lstatSync as Ce,realpathSync as re}from"node:fs";import{basename as In,isAbsolute as vn}from"node:path";import{classifyCodexRollout as Cn,codexThreadRows as On}from"../agents/codex_children.js";
import{codexThreadIdOf as Oe}from"../agents/codex_cli.js";import{isAnotherPiFile as Rn}from"../agents/pi_held.js";import{loadCodexThreadNotes as Tn,saveCodexThreadNotes as Re}from"../codex_children_state.js";
import{admitsTranscript as Te,agentIsolatesRecords as Nn,DIALECTS as En,runningAgent as An}from"../agents/registry.js";import{BACKFILL as r,COMMANDS as U,FINALIZE as Ln,
REJECTED as Pn,SCAN as Ne,URLS as ie,shortDate as zn}from"../copy/index.js";import{captureStanding as Fn,grantsUnreadable as Dn,hasAnyConsent as Ee,isCaptureAllowed as Ae}from"../consent.js";
import{folderStandingOf as de}from"../folder_grants.js";import{envCredentialToken as _n,loadCredential as Un}from"../credential.js";import{EXIT as L}from"../exit.js";
import{firstReflogSeconds as $n,onceStrictRepoSlug as Hn,strictProbe as Kn,unlessSilent as J}from"../git.js";import{FOLDER_REPOSITORY_FORBIDDEN as Le,planChunk as Bn}from"../policy.js";
import{CAPTURE_NOT_APPROVED as jn,ingestUrl as Wn}from"../post.js";import{offParts as Gn}from"../off_parts.js";import{areNotesUnreadable as qn}from"../off_times.js";
import{antigravityConversationOf as Vn,isCodexFoldId as Xn,packedCopyOf as Pe,piSessionOf as Yn,sessionFileStem as Jn}from"../paths.js";import{commandAncestry as Zn}from"../command_ancestry.js";
import{resolveProjectKeys as ae}from"../project.js";import{TOP_LEVEL_CWD_ONLY as Qn,capOf as xn,codexFoldSkipOf as et,findSubagentTranscriptsChecked as le,forgetCodexFoldSkips as nt,
groupKey as tt,loadTargetRecord as ze,scanTranscriptKeys as ot,stopKeyOf as ue,stopTarget as st,workTreeRootOf as rt}from"../session_targets.js";import{SESSION_LIVE_WINDOW_MS as Fe}from"../spool.js";
import{hookFired as it,repliesEnded as dt,runsThisCommand as at}from"../unhooked.js";import{forgetOffer as lt}from"../machine_state.js";import{fileSize as ut,recordCutter as ft}from"../hooks/entry.js";
import{fileState as j,loadSessionState as W,saveSessionState as ct,sealIsCurrent as fe,sentStreams as pt,withFileState as mt}from"../state.js";import{HISTORY as ce}from"../copy/history.js";
import{LOCAL as ht}from"../copy/local.js";import{isCopyOfDeleted as De}from"../deleted_copies.js";import{isAllInCloud as kt,isDeletedFromLocal as Z,isLocals as _e,
subagentsInLocal as gt}from"../locals_first.js";import{isSettled as wt,readDone as yt}from"../history_state.js";import{deletedPath as St,isErased as Ue,readErased as $e}from"../erased_list.js";
import{modeAt as pe,readMode as bt}from"../mode.js";import{onDisk as Mt,withUnpacked as G}from"../packed_sessions.js";import{terminalSafe as me}from"../printable.js";
import{glyph as It,paint as E,renderErrorBlock as Q,tildePath as q,truncateMiddle as He,truncatePath as he,wrap as v,WRAP_COLUMNS as Ke}from"../term.js";import{
canAsk as vt}from"../terminal.js";import{recallStep as Ct}from"./agent_tools.js";import{writeLines as M}from"./context.js";import{askAboutHeld as Ot,waitingNames as Rt}from"./held.js";
import{credentialProblem as Tt}from"./credential_problem.js";import{authCommandFor as Be,channelCommand as F,connectCommandFor as je}from"../install.js";import{
uploadIdentity as Nt}from"../upload_account.js";import{closeSession as Et,closeSpecOf as We,subagentSizes as At,unreadableSubagents as Lt}from"../close_session.js";
import{ingestUrlUnavailableBlock as Pt,resolveSessionTargets as Ge}from"./finalize.js";import{olderThanClone as ke,scanMachine as qe}from"./scan.js";import{renderVerbHelp as zt}from"../verb_help.js";
const Ft=50*1024*1024;const Dt=e=>pe(e)==="local"?Infinity:Ft;const _t=4e3;const ge=5;const Ut=4*1024*1024;const Ve=36;const R=4;const x=6;const B=3;const Xe=12;
function we(e,n){const t=In(n,".jsonl");if(e==="codex-cli"){return Oe(n)}if(e==="antigravity")return Vn(n);if(e==="pi")return Yn(n);return t===""?null:t}const $t=4;
function ye(e){try{const n=Ce(Mt(e));return n.isFile()?{size:n.size,mtimeMs:n.mtimeMs}:null}catch{const n=Pe(e);return n===null?null:{size:n.size*$t,mtimeMs:n.mtimeMs,
packed:n.size}}}const Se=(e,n)=>(n.packed??n.size)>Dt(e);function Ye(e,n,t){const{sentOffset:o}=j(e,n);return t.packed===void 0?o>=t.size:o>0&&fe(e)&&e.finalized.
at>=t.mtimeMs}function Ht(e,n=qe){const t=n(e.home,e.env);const o=new Map;const s=k=>{if(!o.has(k))o.set(k,J(()=>$n(k,Kn)));return o.get(k)??null};const i=new Map;
const d=k=>{if(!i.has(k))i.set(k,J(()=>ae(k,true)));return i.get(k)??null};let a=t.notListed.gitSilentSessions??0;let f=0;const g=k=>{try{return Rn(e.home,k)}catch{
f+=1;return true}};const m=[];const u=new Map;const l=Tn(e.home);let h=0;let T=0;let I=0;const c=pe(e.home)==="local";const S=bt(e.home).kind==="ok";const P=$e(
e.home);const y=new Set;const O=k=>!c&&S&&_e(e.home,k)&&y.add(k)!==void 0;const p=new Set;const w=k=>k!==null&&Z(e.home,k)&&p.add(k)!==void 0;const D=!c&&S?gt(e.
home):new Map;const b=k=>{const A=!c&&S?l.get(k)?.parent??D.get(k):void 0;return A!==void 0&&(Z(e.home,A)||_e(e.home,A)&&!kt(e.home,A))};const _=k=>P==="unreada\
ble"||k!==null&&(P.has(k)||O(k)||b(k));const V=[];const X=new Set(Rt(e.home));const z=[];for(const k of c?[...t.repos,...t.withoutRemote??[]]:t.repos){if(X.has(
k.slug)){z.push(k.slug);continue}const A=[];const oe=new Map;for(const C of k.members??[]){const K=d(C.clone);if(K===null||K==="silent"){a+=1;continue}if(!oe.has(
C.clone)){oe.set(C.clone,Ae(e.home,K,()=>k.slug))}if(oe.get(C.clone)!==true)continue;const $=ye(C.session.path);if($===null||g(C.session.path))continue;const H=we(
C.agent,C.session.path);if(_(H))continue;if(H===null?$.size===0:Ye(W(e.home,{repoKey:C.clone,sessionId:H}),"main",$)){const se=c&&C.agent!=="cursor"?s(C.clone):
null;if(typeof se==="number"&&!ke($.mtimeMs,se))V.push({...Qe(C,k.slug,H,$),firstReflogSec:se});continue}if(C.agent==="codex-cli"&&H!==null&&Je(e.home,l,H,$))continue;
if(C.agent==="cursor"){T+=1;continue}const Y=s(C.clone);if(Y==="silent"){a+=1;continue}if(Y===null){u.set(C.clone,(u.get(C.clone)??0)+1);continue}if(ke($.mtimeMs,
Y))continue;if(Se(e.home,$)){I+=1;continue}if(w(H))continue;A.push({...Qe(C,k.slug,H,$),firstReflogSec:Y})}if(A.length===0)continue;A.sort((C,K)=>C.mtimeMs-K.mtimeMs||
(C.path<K.path?-1:1));m.push({slug:k.slug,candidates:A});h+=A.length}const N=[];const ve=jt(e,t,l,g,_,w,N);h+=ve.length;return{repos:m,parent:ve,total:h,cursorSessions:T,
overSize:I,gitSilent:a,recordUnreadable:f,folderGone:Bt(e.home,t.withoutFolder??[],_),...c?{sent:V,outside:N}:{},...z.length===0?{}:{notInAccount:z},...y.size===
0?{}:{heldHere:{count:Kt(e.home,y),command:F(e.env,e.selfPath??"",ht.toCloudCommand)}},...p.size===0?{}:{deletedHere:p.size},noReflog:[...u.entries()].map(([k,A])=>({
path:k,sessions:A})).sort((k,A)=>k.path<A.path?-1:1)}}function Kt(e,n){const t=new Set(yt(e).flatMap(o=>wt(o)?[o.id]:[]));return[...n].filter(o=>!t.has(o)).length}
function Bt(e,n,t){if(n.length===0)return 0;const o=pt(e);return n.filter(({agent:s,session:i})=>{const d=we(s,i.path);return!t(d)&&(d===null||!(o.has(Jn(d))||o.
has(`agent-${d}`)))}).length}function jt(e,n,t,o,s,i,d){const a=(e.now??(()=>new Date))().getTime();if(!Ee(e.home))return[];const f=[];for(const g of n.folders??
[]){for(const m of g.members??[]){if(!Nn(m.agent))continue;const u=ye(m.session.path);if(u===null||Se(e.home,u)||o(m.session.path))continue;const l=we(m.agent,m.
session.path);if(l===null||s(l))continue;if(m.agent==="codex-cli"&&Je(e.home,t,l,u))continue;const h=Wt(e.home,e.env,l,m.session.path,u,a-u.mtimeMs>=Fe);if(!h&&
i(l))continue;(h?d:f).push({agent:m.agent,sessionId:l,path:m.session.path,dir:g.path,mtimeMs:u.mtimeMs,startedMs:m.session.startedMs??m.session.mtimeMs,size:u.size})}}
return f.sort((g,m)=>g.mtimeMs-m.mtimeMs||(g.path<m.path?-1:1))}function Je(e,n,t,o){const s=n.get(t);if(s===void 0)return false;if(s.parent===null||s.skip!==void 0)
return true;return on(e,s.parent).some(i=>Ye(i,`agent-${t}`,o))}function Ze(e,n,t,o){if(j(e,"main").sentOffset<n)return false;for(const s of t){const i=o===void 0?
s.size:Math.min(s.size,xn(o,s.fileKey));if(j(e,s.fileKey).sentOffset<i)return false}return true}function Wt(e,n,t,o,s,i){const d=ze(e,t);if(d===null||!d.settled)
return false;if(s.packed!==void 0&&d.updatedAt<s.mtimeMs)return false;const a=s.packed===void 0?s.size:d.scan.main?.size??-1;const f=le(e,n,o,"plan");if(f.listFailed)
return false;const g=f.found;let m=d.scan.main?.size===a;for(const c of g)if(d.scan[c.fileKey]?.size!==c.size)m=false;const u=d.targets.some(c=>c.kind==="folder"&&
d.stopped[ue(c)]!==void 0);if(!m&&!u)return false;const l=c=>{const S=W(e,{repoKey:c.ledgerKey,sessionId:t});return S.endHold===null&&Ze(S,a,g,void 0)&&(fe(S)||
!i)};const h=new Set;for(const c of Object.values(d.roots)){if(c.state!=="repo")continue;if(Fn(e,{worktree:c.toplevel,consent:c.commonDir},c.slug)!=="granted")continue;
h.add(tt(c))}for(const c of h){const S=d.targets.find(P=>P.kind==="repo"&&P.groupKey===c);if(S!==void 0&&d.stopped[ue(S)]!==void 0)continue;if(S===void 0||!l(S))
return false}const T=Object.keys(d.roots).length===0&&d.unresolved.length===0;const I=d.targets.find(c=>c.kind==="folder");if(I!==void 0){if(d.stopped[ue(I)]!==
void 0)return true;if(T&&de(e,I.folder??"")==="granted"){return d.scan.main?.offset===a&&l(I)}return true}if(T&&d.launchFolder!==null){try{if(de(e,re(d.launchFolder))===
"granted")return false}catch{}}return true}function Qe(e,n,t,o){return{agent:e.agent,slug:n,sessionId:t,path:e.session.path,dir:e.dir,clone:e.clone,commonDir:e.
commonDir,mtimeMs:o.mtimeMs,startedMs:e.session.startedMs??e.session.mtimeMs,size:o.size}}const xe=En.map(e=>e.id);function Gt(e){const n=new Map;for(const o of e.
candidates){const s=n.get(o.dir)??{"claude-code":0,"codex-cli":0,cursor:0,antigravity:0,pi:0};s[o.agent]+=1;n.set(o.dir,s)}const t=o=>xe.reduce((s,i)=>s+o[i],0);
return[...n.entries()].map(([o,s])=>({dir:o,counts:s})).sort((o,s)=>t(s.counts)-t(o.counts)||(o.dir<s.dir?-1:1))}function en(e,n,t){const o=[];if(e.cursorSessions>
0)o.push(...v(r.cursorNotUploaded(e.cursorSessions),R));if(e.overSize>0)o.push(...v(r.overSizeNote(e.overSize),R));for(const s of e.noReflog){o.push(...v(r.noReflogNote(
s.sessions,he(q(s.path,t),40)),R))}if(e.heldHere!==void 0&&e.heldHere.count>0)o.push(...v(ce.heldHere(e.heldHere.count,e.heldHere.command),R));if(e.deletedHere!==
void 0){const s=$e(t,St(t))==="unreadable"?ce.deletedListUnreadable:ce.deletedHere;o.push(...v(s(e.deletedHere),R))}if(e.notInAccount!==void 0)o.push(...v(r.notInAccount(
e.notInAccount.map(s=>me(s)).join(", "),e.notInAccount.length),R));if((e.folderGone??0)>0)o.push(...v(r.folderGoneNote(e.folderGone),R));return o.map(s=>E(n,"mu\
ted",s))}function qt(e,n){const{colour:t,home:o,nowMs:s}=n;const i=y=>`${r.notYetUploaded(y.candidates.length)} \xB7 ${Ne.since(zn(Math.min(...y.candidates.map(
O=>O.startedMs)),s))}`;const d=y=>xe.filter(O=>y[O]>0).map(O=>`${Ne.agent[O]} ${y[O]}`).join(" \xB7 ");const a=e.repos.map(y=>Gt(y));const f=Math.max(0,...e.repos.
map(i).map(y=>y.length),...a.flatMap(y=>y.map(O=>d(O.counts).length)));const g=Ke-f;const m=Math.max(8,Math.min(Ve,...[Math.max(0,...e.repos.map(y=>y.slug.length))],
g-R-B));const u=Math.max(Xe,g-x-2);const l=y=>he(q(y,o),u);const h=Math.max(0,...a.flatMap(y=>y.map(O=>l(O.dir).length)));const T=Math.max(R+m+B,x+h+2);const I=n.
standalone===false;const c=[""];if(e.repos.length>0){c.push(...I?[`  ${E(t,"strong",r.offerHeadingOptional)}`]:v(r.offerHeading(e.repos.length,true),2),"")}for(const[
y,O]of e.repos.entries()){c.push(`${" ".repeat(R)}${E(t,"text",`${He(O.slug,m).padEnd(T-R)}${i(O)}`)}`);for(const p of a[y]){c.push(`${" ".repeat(x)}${E(t,"mute\
d",`${l(p.dir).padEnd(T-x)}${d(p.counts)}`)}`)}}const S=e.parent??[];if(S.length>0){if(e.repos.length>0)c.push("");c.push(...v(r.parentHeading(S.length),2),"");
const y=new Map;for(const b of S)y.set(b.dir,(y.get(b.dir)??0)+1);const O=[...y.entries()].sort((b,_)=>_[1]-b[1]||(b[0]<_[0]?-1:1));const p=Math.max(Xe,Ke-R-B-r.
parentRowCounts(99999).length);const w=O.map(([b,_])=>({path:he(q(b,o),p),count:_}));const D=Math.max(...w.map(b=>b.path.length));for(const b of w){c.push(`${" ".
repeat(R)}${E(t,"text",`${b.path.padEnd(D+B)}${r.parentRowCounts(b.count)}`)}`)}c.push("",...v(r.parentNote,R).map(b=>E(t,"muted",b)))}const P=en(e,t,o);if(P.length>
0)c.push("",...P);c.push("",...(I?r.uploadNoteOptional:r.uploadNote).map(y=>`  ${y}`),"");return c}function Vt(e){const n=ot(e,0,Ut,Qn,{first:true,includeUnterminatedTail:true});
if(n.kind==="unreadable")return{kind:"unreadable"};const t=n.hits.find(o=>o.kind==="cwd");return t===void 0?{kind:"none"}:{kind:"found",cwd:t.value}}function Xt(e,n){
if(!vn(e))return false;try{const t=re(e);return J(()=>ae(t,true)?.consent===n)}catch{return false}}function nn(e,n,t,o,s){const i=e.now().getTime();const d=it(e.
home,o,s);const a=i-n.mtimeMs>=Fe||!d&&dt(e.home,e.env,t,n.size,i);const f=at(e.env,o);return{seal:a&&!f,open:!a&&!d&&!f}}const tn=e=>({kind:"failed",reason:r.subagentUnreadable,
...e===null?{}:{unread:e}});function be(e,n){const t=Yt(e,n);const o="keptOut"in e?e.keptOut:void 0;return t.kind==="uploaded"&&o!==void 0?{kind:"skipped",reason:r.
wasOff}:t}function Yt(e,n){if("delivery"in e){const{delivery:t}=e;const o=t.kind==="nothing-to-send"?t.why:t.kind==="attempted"?t.stuck:void 0;if(o==="read-fail\
ed"){return e.kind==="subagents-held"?tn(e.path??null):{kind:"failed",reason:r.couldntBeRead}}if(o==="unwritable")return{kind:"failed",reason:r.stateNotSaved};if(o===
"subagents-left")return{kind:"failed",reason:r.subagentLeft}}switch(e.kind){case"stopped":return{kind:"rejected"};case"delivered":return{kind:"uploaded",...n===
void 0?{}:{open:n}};case"sealed":case"already":case"refused":case"unacknowledged":return{kind:"uploaded"};case"never-captured":return{kind:"failed",reason:r.refusedByServer};case"\
paused":case"lock-lost":return{kind:"skipped",reason:r.parentBusy};case"not-delivered":case"subagents-held":{const t=e.delivery;if(t.kind==="stopped")return{kind:"\
rejected"};if(t.kind==="nothing-to-send")return{kind:"uploaded"};if(t.kind==="no-repo")return{kind:"failed",reason:r.noRepoIdentity};if(t.disposition==="ok")return{
kind:"uploaded"};if(t.disposition==="fatal")return{kind:"rejected"};if(t.disposition==="later"){if(t.detail?.code===jn)return{kind:"held"};if(t.held===true)return{
kind:"failed",reason:r.notOnThere};if(t.detail?.code==="repository_forbidden"){return{kind:"failed",reason:r.repositoryForbidden}}if(t.refusalHeld===true)return{
kind:"failed",reason:r.refusedByServer,refused:true};return{kind:"stopped",unreachable:t.unreachable===true}}return{kind:"failed",reason:r.refusedByServer,refused:true}}}}
function ee(e,n,t){return Math.max(0,...on(e,n).map(o=>j(o,t).sentOffset))}const on=(e,n)=>(ze(e,n)?.targets??[]).map(({ledgerKey:t})=>W(e,{repoKey:t,sessionId:n}));
const Jt={header:r.codexHeaderUnreadable,"no-parent":r.codexNoParent,"parent-unmatched":r.codexParentUnmatched};function sn(e,n,t,o){const s=Cn(n,e.codexIndex());
if(s.kind==="root")return null;if(s.kind==="skip"){const a=Oe(n);if(s.why==="no-parent"&&a!==null&&Xn(a))e.learned.set(a,{parent:null});return{kind:"skipped",reason:Jt[s.
why]}}const i=`agent-${s.childId}`;e.learned.set(s.childId,{parent:s.parentId});const d=s.parentId;e.children.push({parentId:d,childId:s.childId,fileKey:i,path:n,
sentBefore:ee(e.ctx.home,d,i),closeParent:a=>t(a,d),refusal:a=>a===void 0?o(n,s.childId):o(a,d)});return{kind:"deferred"}}function rn(e,n,t){const o=e.ctx.home;
if(t?.kind==="failed"||t?.kind==="held"||t!==void 0&&Me(t))return t;const s=ee(o,n.parentId,n.fileKey);const i=s>0?n.refusal():null;if(i!==null&&Me(i))return s>
n.sentBefore?{kind:"uploaded"}:i;const d=s>0&&Zt(n.path,s);if(!d&&s>n.sentBefore)return{kind:"uploaded"};if(!d&&s>0)return{kind:"skipped",reason:r.codexAlreadySent};
if(!d&&ee(o,n.parentId,"main")===0)return{kind:"skipped",reason:r.codexParentNotUploaded};if(dn(e,n)){e.learned.set(n.childId,{parent:n.parentId,skip:"folder"});
return{kind:"skipped",reason:ln.folder}}if(d)return{kind:"failed",reason:r.codexPartSent};const a=et(n.parentId,n.fileKey);if(a===void 0){return{kind:"skipped",
reason:r.codexParentUnmatched}}e.learned.set(n.childId,{parent:n.parentId,skip:a});return{kind:"skipped",reason:ln[a]}}const Me=e=>e.kind==="skipped"&&[r.turnedOff,
r.erased,r.deletedHere,r.deletedCopy].some(n=>n===e.reason);function Zt(e,n){const t=ut(e)??0;if(t<=n)return false;try{return Bn(ft(e),n,t).kind!=="wait"}catch{
return true}}function dn(e,n){const t=e.codexIndex();const o=t?.get(n.childId);const s=t?.get(n.parentId);return o!==void 0&&s!==void 0&&o.cwd!==s.cwd}async function an(e){
const{home:n,env:t}=e.ctx;const o=new Map;const s=new Set;for(const i of e.children){if(e.closed.has(i.parentId)||s.has(i.parentId))continue;if(ee(n,i.parentId,
i.fileKey)>i.sentBefore||dn(e,i))continue;const d=e.codexIndex()?.get(i.parentId);if(d===void 0)continue;s.add(i.parentId);const a=i.refusal(d.rollout)??e.children.
flatMap(f=>f.parentId===i.parentId?f.refusal()??[]:[]).find(Me);if(a!==void 0){o.set(i.parentId,a);continue}await G(n,async()=>{const f=le(n,t,d.rollout);const g=new Set(
e.children.filter(m=>m.parentId===i.parentId).map(m=>m.fileKey));if(f.listFailed||!f.found.some(m=>g.has(m.fileKey)))return;o.set(i.parentId,await i.closeParent(
d.rollout))})}return o}const ln={late:r.codexParentSealed,idle:r.codexSessionIdle,folder:r.codexOtherFolder};function un(e){const{ctx:n}=e;return{home:n.home,env:n.
env,nodeVersion:n.nodeVersion,identity:Nt(n.home,{url:e.url,env:n.env}),url:e.url}}function fn(e){return e.kind==="fatal"&&e.why==="rejected"?{kind:"rejected"}:
{kind:"failed",reason:r.replayStopped}}async function cn(e,n){const t=await e.close(n);return t.kind==="refused"?e.close(n):t}const pn=e=>{try{const n=Ce(e,{throwIfNoEntry:false});
return n?.isFile()===true?n.mtimeMs:n===void 0?Pe(e)?.mtimeMs??null:null}catch{return null}};function mn(e,n){const t=ye(n);if(t===null)return{kind:"skipped",reason:r.
fileGone};if(t.packed!==void 0)return{kind:"failed",reason:r.couldntBeRead};return Se(e,t)?{kind:"skipped",reason:r.overSize}:t}const hn=e=>"kind"in e;function kn({
ctx:e},n){const t=pn(n.path);if(t===null)return{kind:"skipped",reason:r.fileGone};if(!Te(e.home,e.env,n.path)){return{kind:"skipped",reason:r.outsideAgentFolder}}
if(n.sessionId===null)return{kind:"failed",reason:r.unrecognisedFileName};if(Ue(e.home,n.sessionId))return{kind:"skipped",reason:r.erased};if(Z(e.home,n.sessionId))
return{kind:"skipped",reason:r.deletedHere};if(n.firstReflogSec!==void 0&&ke(t,n.firstReflogSec))return{kind:"skipped",reason:r.olderThanClone};const o=J(()=>ae(
n.clone,true));if(o==="silent")return{kind:"failed",reason:r.gitSilent};if(o===null)return{kind:"failed",reason:r.noRepoIdentity};if(!Ae(e.home,o,()=>n.slug))return{
kind:"skipped",reason:r.turnedOff};return{keys:o,sessionId:n.sessionId}}function Qt(e,n){const t=kn(e,n);if(hn(t))return t;const o=mn(e.ctx.home,n.path);if("kin\
d"in o)return o;if(De(e.ctx.home,e.ctx.env,t.sessionId,n.path))return{kind:"skipped",reason:r.deletedCopy};if(n.byCommit!==true&&(n.agent==="claude-code"||n.agent===
"pi")){const s=e.readCwd(n.path);if(s.kind==="unreadable")return{kind:"skipped",reason:r.couldntBeRead};if(s.kind==="none")return{kind:"skipped",reason:r.folderNotRecorded};
const i=Xt(s.cwd,n.commonDir);if(i==="silent")return{kind:"failed",reason:r.gitSilent};if(!i)return{kind:"skipped",reason:r.folderDiffers}}return{kind:"admitted",
found:o,...t}}function xt({home:e,env:n},{path:t,slug:o},s,i){if(qn(e))return false;const[d]=Gn(e,n,{...s,repoSlug:o},t,"main");if(d===void 0||d.from>0||d.to<i)
return false;const a=W(e,s);return ct(e,s,mt(a,"main",{...j(a,"main"),sentOffset:i,offPart:{from:0,at:0}}))}const gn=(e,n)=>G(e.ctx.home,()=>eo(e,n));async function eo(e,n){
const{ctx:t}=e;const o=Qt(e,n);if(o.kind!=="admitted")return o;const{found:s,keys:i,sessionId:d}=o;if(n.agent==="codex-cli"){const f=sn(e,n.path,(g,m)=>gn(e,{...n,
path:g,sessionId:m}),(g,m)=>{const u=kn(e,{...n,path:g,sessionId:m});return hn(u)?u:null});if(f!==null)return f}e.closed.add(d);const a=[];try{const f=await Ge(
{home:t.home,env:t.env,nowMs:t.now().getTime(),turnEndCwd:n.dir},d,n.path,{keys:i,slugOf:Hn(i.worktree)},a,{replay:un(e)});if(f.kind==="busy")return{kind:"skipp\
ed",reason:r.parentBusy};if(f.kind==="replay-stopped")return fn(f.step);const g=f.heartbeat;const m=f.targets.find(I=>I.kind==="repo"&&(I.worktrees.includes(i.worktree)||
I.ledgerKey===i.worktree||I.commonDir===i.consent));if(m===void 0)return xt(t,n,{repoKey:i.worktree,sessionId:d},s.size)?{kind:"skipped",reason:r.wasOff}:{kind:"\
failed",reason:r.noRepoIdentity};const u=We(m,f.scan,f);const{seal:l,open:h}=nn(t,s,n.path,d,[u.projectKey]);const T=await cn(e,{home:t.home,env:t.env,nodeVersion:t.
nodeVersion,agentId:n.agent,cwd:n.dir,url:e.url,credential:e.credential,projectKey:u.projectKey,redactionRoots:u.redactionRoots,repoSlug:u.repoSlug,sessionId:d,
transcriptPath:n.path,eof:s.size,seal:l,allowNeverCaptured:true,...e.requestTimeoutMs===void 0?{}:{requestTimeoutMs:e.requestTimeoutMs},worktrees:u.worktrees,...u.
isolation===void 0?{}:{isolation:u.isolation},heartbeat:g});return be(T,h?d:void 0)}finally{for(const f of a){try{f()}catch{}}}}const wn=(e,n)=>G(e.ctx.home,()=>to(
e,n));function yn({ctx:e},n){if(pn(n.path)===null)return{kind:"skipped",reason:r.fileGone};if(Ue(e.home,n.sessionId))return{kind:"skipped",reason:r.erased};if(Z(
e.home,n.sessionId))return{kind:"skipped",reason:r.deletedHere};if(!Te(e.home,e.env,n.path))return{kind:"skipped",reason:r.outsideAgentFolder};return Ee(e.home)?
null:{kind:"skipped",reason:r.turnedOff}}function no(e,n){try{if(Object.keys(n.roots).length>0&&n.launchFolder!==null&&de(e,re(n.launchFolder))==="granted")return r.
parentOtherRepository}catch{}return r.parentTouchedNothing}async function to(e,n){const{ctx:t}=e;const o=yn(e,n);if(o!==null)return o;const s=mn(t.home,n.path);
if("kind"in s)return s;if(De(t.home,t.env,n.sessionId,n.path))return{kind:"skipped",reason:r.deletedCopy};if(n.agent==="codex-cli"){const d=sn(e,n.path,(a,f)=>wn(
e,{...n,path:a,sessionId:f}),(a,f)=>yn(e,{...n,path:a,sessionId:f}));if(d!==null)return d}if(rt(n.dir,new Map)!==null)return{kind:"failed",reason:r.gitSilent};e.
closed.add(n.sessionId);const i=[];try{const d=At(t.home,t.env,n.path);const a=await Ge({home:t.home,env:t.env,nowMs:t.now().getTime(),turnEndCwd:null},n.sessionId,
n.path,null,i,{replay:un(e)});if(a.kind==="busy")return{kind:"skipped",reason:r.parentBusy};if(a.kind==="replay-stopped")return fn(a.step);const f=a.heartbeat;if(a.
targets.length===0){const l=Lt(t.home,t.env,n.path,null);return l===null?{kind:"skipped",reason:no(t.home,a.record)}:tn(l.path)}const{seal:g,open:m}=nn(t,s,n.path,
n.sessionId,a.targets.map(l=>l.ledgerKey));const u=[];for(const l of a.targets){const h=We(l,a.scan,a);const T=h.sizeCap===void 0?s.size:Math.min(s.size,h.sizeCap.
main??0);const I=W(t.home,{repoKey:h.projectKey,sessionId:n.sessionId});const c=le(t.home,t.env,n.path);if(!c.listFailed&&I.endHold===null&&Ze(I,T,c.found,h.sizeCap)&&
(fe(I)||!g)){u.push({kind:"uploaded"});continue}const S=await cn(e,{home:t.home,env:t.env,nodeVersion:t.nodeVersion,agentId:n.agent,cwd:n.dir,url:e.url,credential:e.
credential,projectKey:h.projectKey,redactionRoots:h.redactionRoots,repoSlug:h.repoSlug,sessionId:n.sessionId,transcriptPath:n.path,eof:h.sizeCap===void 0?s.size:
Math.min(s.size,h.sizeCap.main??0),seal:g,allowNeverCaptured:true,...e.requestTimeoutMs===void 0?{}:{requestTimeoutMs:e.requestTimeoutMs},worktrees:h.worktrees,
subagentsAtStart:d,...h.sizeCap===void 0?{}:{sizeCap:h.sizeCap},...h.isolation===void 0?{}:{isolation:h.isolation},heartbeat:f});if(S.kind==="lock-lost"){u.push(
be(S));break}if("delivery"in S&&S.delivery.kind==="attempted"&&S.delivery.detail?.code===Le){if(f())st(t.home,n.sessionId,l,Le,Date.now());u.push({kind:"skipped",
reason:r.parentFolderRefused});continue}const P=be(S,m?n.sessionId:void 0);u.push(P)}return u.find(l=>l.kind==="rejected")??u.find(l=>l.kind==="stopped")??u.find(
l=>l.kind==="held")??u.find(l=>l.kind==="failed")??u.find(l=>l.kind==="skipped"&&l.reason===r.parentBusy)??u.find(l=>l.kind==="uploaded"&&l.open!==void 0)??u.find(
l=>l.kind==="uploaded")??u[0]}finally{for(const d of i){try{d()}catch{}}}}const Sn=()=>({uploaded:0,held:0,stopped:false,unreachable:false,rejected:false,skipped:new Map,
failed:new Map});const ne=(e,n)=>void e.set(n,(e.get(n)??0)+1);function bn(e){const n=[];if(e.uploaded>0)n.push(r.uploaded(e.uploaded));for(const[t,o]of e.skipped)
n.push(r.skipped(o,t));if(e.held>0)n.push(r.held(e.held));for(const[t,o]of e.failed)n.push(r.failed(o,t));if(e.stopped)n.push(r.stopped);return n.join(" \xB7 ")}
const te=e=>[...e.values()].reduce((n,t)=>n+t,0);function oo(e){if(e.signal!==void 0)return{signal:e.signal,dispose:()=>void 0};const n=new AbortController;const t=()=>{
if(n.signal.aborted)process.exit(L.ok);n.abort()};process.on("SIGINT",t);return{signal:n.signal,dispose:()=>void process.off("SIGINT",t)}}async function Mn(e,n={}){
const t=(u,l,h=0)=>({exit:u,end:l,uploaded:h});const o=Un({env:e.env,home:e.home});if(o.kind==="absent"){M(e.stderr,Q({kind:"bad",code:"NO_CREDENTIAL",what:r.notConnectedWhat,
why:[r.notConnectedWhy],fixLabel:r.notConnectedFixLabel,fixes:[je(e.env,e.selfPath)]},e.colour));return t(L.notConnected,"refused")}if(o.kind!=="ok"){M(e.stderr,
Tt(o,e.colour,Be(e.env,e.selfPath)));return t(L.notConnected,"refused")}const s=Wn(e.env);if(s===null){M(e.stderr,Pt(e));return t(L.failure,"refused")}if(Dn(e.home)){
M(e.stderr,Q({kind:"bad",code:"GRANTS_UNREADABLE",what:r.grantsUnreadableWhat,why:[r.grantsUnreadableWhy],fixLabel:r.grantsUnreadableFixLabel,fixes:[F(e.env,e.selfPath,
U.backfill)]},e.colour));return t(L.failure,"refused")}await Ot(e);const i=Ht(e,n.scanMachine??qe);const d=i.gitSilent??0;const a=i.recordUnreadable??0;if(a>0)M(
e.stdout,["",...v(r.recordUnreadableNote(a),2)]);if(d>0)M(e.stdout,["",...v(r.gitSilentNote(d,F(e.env,e.selfPath,U.backfill)),2)]);if(i.total===0){const u=d+a+(i.
notInAccount?.length??0)===0;const l=t(u?L.empty:L.ok,d>0?"stopped":"nothing");if(n.fromConnect===true)return l;const h=en(i,e.colour,e.home);if(u)M(e.stdout,["",
...v(r.nothingToUpload,2)]);if(h.length>0)M(e.stdout,["",...h]);return l}const f=n.isAsked===true;if(!f){M(e.stdout,qt(i,{colour:e.colour,home:e.home,nowMs:e.now().
getTime(),standalone:n.fromConnect!==true}))}const{signal:g,dispose:m}=oo(n);try{if(f)return await Ie(e,i,{url:s,credential:o.credential},n,g);if(!vt(e)){const l=await Ie(
e,i,{url:s,credential:o.credential},n,g);if(l.uploaded>0)M(e.stdout,["",...v(r.toErase(F(e.env,e.selfPath,U.eraseShape)),2)]);return l}let u;try{const l=n.fromConnect===
true?r.questionOptional(i.total):r.question(i.total);u=await e.ask(`  ${E(e.colour,"text",l)}`)}catch{M(e.stdout,["",...v(r.interrupted(F(e.env,e.selfPath,U.backfill)),
2)]);return t(L.ok,"interrupted")}if(!/^\s*y(es)?\s*$/i.test(u)){const l=F(e.env,e.selfPath,U.backfill);const h=n.fromConnect===true?r.declinedOptional(l):r.declined(
l);M(e.stdout,["",...v(h,2)]);return t(L.ok,"declined")}return await Ie(e,i,{url:s,credential:o.credential},n,g)}finally{m()}}async function Ie(e,n,t,o,s){const i=so(
e,t,o);try{return await ro(e,n,i,o,s)}finally{Re(e.home,i.learned)}}function so(e,n,t={}){nt();return{ctx:e,...n.requestTimeoutMs===void 0?{}:{requestTimeoutMs:n.
requestTimeoutMs},url:n.url,credential:n.credential,close:t.closeSession??Et,readCwd:t.readCwd??Vt,codexIndex:(()=>{let o;return()=>o===void 0?o=On(e.home,e.env):
o})(),children:[],closed:new Set,learned:new Map}}async function ts(e){const n=await an(e);const t=[];for(const o of e.children)t.push(await G(e.ctx.home,()=>rn(
e,o,n.get(o.parentId))));Re(e.ctx.home,e.learned);return t}async function ro(e,n,t,o,s){const i=n.parent??[];const d=[...n.repos.flatMap(p=>p.candidates),...i].
some(p=>p.agent==="codex-cli");const a=[...n.repos.map(p=>p.slug),...i.length>0?[r.parentLabel]:[],...d?[r.codexSubagentsLabel]:[]];const f=R+Math.min(Ve,Math.max(
...a.map(p=>p.length)))+B;const g=(p,w)=>`${" ".repeat(R)}${He(p,f-R-B).padEnd(f-R)}${w}`;const m=[...n.repos.map(p=>({name:p.slug,slug:p.slug,items:p.candidates})),
...i.length>0?[{name:r.parentLabel,slug:null,items:i}]:[]];M(e.stdout,[...v(r.runHeading(n.total),2)]);let u=0;let l=0;let h=0;let T=0;const I=[];const c=new Set;
const S=()=>{const p=F(e.env,e.selfPath,U.backfill);for(const w of[...c].slice(0,ge))M(e.stdout,v(r.subagentUnreadableNote(me(q(w,e.home)),p),4));if(c.size>ge)M(
e.stdout,v(r.subagentUnreadableMore(c.size-ge),4));if(I.length>0)M(e.stdout,v(r.lastTurnOpenNote(I.length,p),4));for(const w of I)M(e.stdout,[`      ${F(e.env,e.
selfPath,Ln.commandSession(me(w)))}`])};for(const p of m){const w=Sn();let D=false;const b=setTimeout(()=>{D=true;e.stdout.write(`${E(e.colour,"muted",g(p.name,
"\u2026"))}`)},o.slowAfterMs??_t);let _=false;try{for(const z of p.items){if(s.aborted)break;const N=_&&p.slug!==null?{kind:"held"}:"clone"in z?await gn(t,z):await wn(
t,z);if(N.kind==="deferred")continue;if(N.kind==="uploaded"){w.uploaded+=1;if(N.open!==void 0)I.push(N.open);o.onUploaded?.({agent:z.agent,where:"clone"in z?z.slug:
q(z.dir,e.home),atMs:z.mtimeMs})}else if(N.kind==="skipped")ne(w.skipped,N.reason);else if(N.kind==="failed"){ne(w.failed,N.reason);if(N.unread!==void 0)c.add(N.
unread)}else if(N.kind==="held"){w.held+=1;if(p.slug!==null)_=true}else{w.stopped=true;w.rejected=N.kind==="rejected";w.unreachable=N.kind==="stopped"&&N.unreachable;
break}}}finally{clearTimeout(b)}if(s.aborted&&!w.stopped){if(D)e.stdout.write("\n");S();M(e.stdout,["",...v(r.interrupted(F(e.env,e.selfPath,U.backfill)),2)]);return{
exit:L.ok,end:"interrupted",uploaded:u+w.uploaded}}u+=w.uploaded;l+=te(w.skipped);h+=w.held;T+=te(w.failed);const V=w.held>0||w.stopped?"warn":"text";const X=E(
e.colour,V,g(p.name,bn(w)));e.stdout.write(D&&e.colour?`\r${X}
`:`${D?"\n":""}${X}
`);if(w.stopped){S();return io(e,n,u,w,o.fromConnect===true)}}if(t.children.length>0){const p=Sn();const w=await an(t);for(const D of t.children){const b=await G(
e.home,()=>rn(t,D,w.get(D.parentId)));if(b.kind==="uploaded")p.uploaded+=1;else if(b.kind==="skipped")ne(p.skipped,b.reason);else if(b.kind==="failed"){ne(p.failed,
b.reason);if(b.unread!==void 0)c.add(b.unread)}else if(b.kind==="held")p.held+=1}u+=p.uploaded;l+=te(p.skipped);h+=p.held;T+=te(p.failed);M(e.stdout,[E(e.colour,
"text",g(r.codexSubagentsLabel,bn(p)))])}const P=h===0&&T===0;const y=r.summary(u,n.total,l,h,T);const O=P?"ok":"warn";M(e.stdout,["",`  ${E(e.colour,O,It(e.colour,
O))} ${y}`]);S();if(h>0){M(e.stdout,[...v(r.holdNote,4).map(p=>E(e.colour,"muted",p)),`      ${E(e.colour,"accent",F(e.env,e.selfPath,U.backfill))}`])}return{exit:L.
ok,end:"uploaded",uploaded:u}}function io(e,n,t,o,s){const i=n.total-t;const d=o.rejected?Q({kind:"bad",code:"CREDENTIAL_REJECTED",what:r.credentialStoppedWhat,
why:[r.credentialStoppedWhy],..._n(e.env)!==null?{fixLabel:Pn.fixLabelEnv,fixes:[U.unsetToken]}:{fixLabel:r.credentialStoppedFixLabel,fixes:[s?je(e.env,e.selfPath):
Be(e.env,e.selfPath),F(e.env,e.selfPath,U.backfill)]}},e.colour):Q({kind:"warn",what:r.stopWhat(t,n.total),why:[o.unreachable?r.stopWhyUnreachable(i):r.stopWhy(
i)],fixLabel:r.stopFixLabel,fixes:[F(e.env,e.selfPath,U.backfill)]},e.colour);M(e.stdout,["",...d]);return{exit:L.failure,end:"stopped",uploaded:t}}const ao={noRemote:[],
ambiguousSessions:0,missingFolderSessions:0,nonRepoSessions:0,gitSilentSessions:0,pathReusedSessions:0,noReflogClones:[],unindexedSessions:0,unreadableAgents:[]};
async function os(e,n,t=[],o={}){const s=await Mn(e,{...o,fromConnect:true,scanMachine:()=>({repos:n,folders:t,notListed:ao})});switch(s.end){case"declined":case"\
nothing":case"refused":return{kind:"declined"};case"stopped":return{kind:"stopped",uploaded:s.uploaded};default:return{kind:"ran",uploaded:s.uploaded}}}async function ss(e,n=[],t={}){
if(n.includes("--help")||n.includes("-h")){const d="backfill";M(e.stdout,zt(d));return L.ok}if(pe(e.home)==="local")return await(await import("./read_old_sessions.js")).
backfillHere(e);const o=[];const s=await Mn(e,{onUploaded:d=>void o.push(d),...t});if(["uploaded","nothing","declined"].includes(s.end))lt(e.home);if(s.end==="u\
ploaded"||s.end==="interrupted"){M(e.stdout,["",`  ${E(e.colour,"accent",s.uploaded>0?ie.conversations:ie.dashboard)}`])}else if(s.end==="declined"){M(e.stdout,
["",`  ${E(e.colour,"accent",ie.dashboard)}`])}if(s.exit!==L.ok)return s.exit;const i=Ct(e,o,"all",()=>An(e.env,t.ancestry??Zn));if(i!==null)M(e.stdout,["",...v(
i,2)]);return s.exit}export{Qt as admitSession,ss as backfill,os as backfillForConnect,ts as finishCodexChildren,Vt as firstRecordedCwd,Ht as planBackfill,qt as renderOffer,Mn as runBackfill,
we as sessionIdOf,so as startRun,gn as uploadOne,wn as uploadParent};
