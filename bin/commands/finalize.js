import{rerunLine as Je}from"../args.js";import{existsSync as Ee,readdirSync as Ae,statSync as re}from"node:fs";import{join as X}from"node:path";import{findPiSession as Ye}from"../agents/pi.js";
import{AmbiguousCodexSession as Le,findCodexRollout as Xe}from"../agents/codex_cli.js";import{DEFAULT_AGENT_ID as Qe,admitsTranscript as oe,agentForTranscript as le,
dialectFor as qe,transcriptRoots as xe}from"../agents/registry.js";import{BACKFILL as ae,COMMANDS as se,CREDENTIAL as de,ERRORS as Ie,FINALIZE as t,REJECTED as en,
relativeAge as nn}from"../copy/index.js";import{renderVerbHelp as tn}from"../verb_help.js";import{grantsUnreadable as rn,hasAnyConsent as on,isCaptureAllowed as sn,
normalizeSlug as Te,unreadableGrantsDeny as ln}from"../consent.js";import{authCommandFor as ue,channelCommand as C,connectCommandFor as ve}from"../install.js";import{
envCredentialToken as Ne,loadCredential as Fe,readSecretFile as an}from"../credential.js";import{deletedPath as dn,isErased as _e,readErased as un}from"../erased_list.js";
import{EXIT as c}from"../exit.js";import{onceRepoSlug as fn,onceStrictRepoSlug as cn}from"../git.js";import{confinementRoots as hn,fileSize as fe,sendTimeoutMs as mn,
wait as pn}from"../hooks/entry.js";import{terminalSafe as ce}from"../printable.js";import{deletedAs as kn}from"../deleted_copies.js";import{isDeletedFromLocal as he,
isFromLocal as me,takeOffDeleted as yn}from"../locals_first.js";import{deleteDue as pe,switchesToCloud as wn,wasLocalOnce as Ce}from"../mode.js";import{promptsIn as gn,
recordedTo as Sn,timesOf as bn,typedFrom as En}from"../typed_prompts.js";import{STALE_MARGIN_MS as An,claimSessionWriter as Ln}from"../hooks/fire_lock.js";import{
firingSessions as In,readFirings as Tn}from"../firing.js";import{recordedAccount as vn,uploadIdentity as Nn}from"../upload_account.js";import{REQUEST_TIMEOUT_MS as Re,
replayAllUnderLock as Fn,waitsForAccount as De}from"../replay.js";import{FOLDER_REPOSITORY_FORBIDDEN as Oe}from"../policy.js";import{loadTargetRecord as _n,LockLostError as Cn,
dialectIsolates as Rn,onlyWorkTree as Ue,resolveTargets as Me,stopKeyOf as Dn,stopTarget as On}from"../session_targets.js";import{ANTIGRAVITY_APPS as Un,antigravityRoot as Mn,
antigravityTranscript as Pn,credentialsPath as Wn,repoSessionsDir as Pe,sessionStatePath as We}from"../paths.js";import{ingestUrl as ze}from"../post.js";import{
resolveProjectKeys as zn}from"../project.js";import{loadSessionState as Bn,openTailForRepo as jn,stuckForRepo as Zn}from"../state.js";import{renderErrorBlock as g,
tildePath as Gn,wrap as M}from"../term.js";import{notAGitRepoBlock as Vn,writeFailure as Kn,writeLines as p}from"./context.js";import{askAboutHeld as Hn,turnOnThere as $n,
waitingNames as Jn}from"./held.js";import{credentialProblem as Be}from"./credential_problem.js";import{SEND_BUDGET_MS as Yn,closeSession as Xn,closeSpecOf as ke,
observedIsolation as Qn,subagentSizes as je}from"../close_session.js";const Ze=5e3;const qn=24*60*60*1e3;const ye=/^[A-Za-z0-9._-]{1,128}$/;function xn(e){let o=null;
let l=false;let a=false;for(let s=0;s<e.length;s+=1){const u=e[s];if(u==="--latest")l=true;else if(u==="--force")a=true;else if(u==="--session"){const i=e[s+1];
if(i===void 0)return null;o=i;s+=1}else if(u.startsWith("--session="))o=u.slice("--session=".length);else return null}if(o!==null&&l)return null;if(a&&o===null&&
!l)return null;return{session:o,latest:l,force:a}}const et=Re+3e4;const nt=15e3;function tt(){return 2*(mn(Yn,0)+An)}const rt=1e5;async function Ge(e,o,l,a){const s=await Ln(
e.home,o,{staleAfterMs:tt(),deadlineAtMs:Date.now()+et,wait:pn});if(s===null)return{kind:"busy"};const u=setInterval(()=>s.refresh(),nt);u.unref();l.push(()=>{clearInterval(
u);s.release()});if(a!==void 0){const i=await Fn(a,o,s);if(i.kind==="stopped")return i.step.kind==="lost"?{kind:"busy"}:{kind:"replay-stopped",step:i.step}}return{
kind:"held",held:{refresh:()=>s.refresh()}}}async function Ve(e,o,l,a,s,u={}){let i=u.held;if(i===void 0){const k=await Ge(e,o,s,u.replay);if(k.kind!=="held")return k;
i=k.held}const f=i;const h=()=>f.refresh();const F={home:e.home,env:e.env,sessionId:o,transcriptPath:l,turnEndCwd:e.turnEndCwd,mode:"end",nowMs:e.nowMs,heartbeat:h,
...a===null?{}:{known:a}};const K=k=>JSON.stringify([k.record.scan,[...k.record.unresolved].sort(),Object.keys(k.record.roots),k.record.failures,k.record.oversize,
k.targets.length,k.record.unlisted]);const H=new Set;const $={...F,countedThisInvocation:H};let _;try{_=Me($);for(let k=1;k<rt&&!_.exhausted;k+=1){if(!h())return{
kind:"busy"};const W=Me($);const I=K(W)===K(_);_=W;if(I)break}}catch(k){if(k instanceof Cn)return{kind:"busy"};throw k}const z=_.record;const J=Rn(e.home,e.env,
l);const Y=_.targets.filter(k=>z.stopped[Dn(k)]===void 0);return{kind:"ok",targets:Y,unscannedSubagents:qe(le(e.home,e.env,l)).delegatedTranscripts==="parent-li\
nk",scan:Object.fromEntries(Object.entries(z.scan).map(([k,W])=>[k,W.offset])),record:z,isolates:J,capRepos:J,heartbeat:h}}function ot(e){return e.cause==="fold\
er-closed"||e.cause==="folder-unchecked"||e.cause==="read-failed"&&e.code==="ENOTDIR"}function st(e){const o={kind:"bad",code:"CREDENTIAL_FOLDER_UNREADABLE",what:t.
stateFolderWhat};switch(e.cause){case"folder-closed":return{...o,why:[t.stateFolderClosedWhy],fixLabel:de.folderClosedFix,fixes:[se.chmodDirectory]};case"folder\
-unchecked":return{...o,why:[t.stateFolderUncheckedWhy],fixLabel:de.folderUncheckedFix};default:return{...o,why:[t.stateFolderNotAFolderWhy],fixLabel:de.notAFileFix}}}
async function Jt(e,o,l){const a=[];try{return await it(e,o,a,l)}finally{for(const s of a){try{s()}catch{}}}}async function it(e,o,l,a){if(o.includes("--help")||
o.includes("-h")){const n="finalize";p(e.stdout,tn(n));return c.ok}const s=xn(o);if(s===null){p(e.stderr,g({kind:"bad",code:"FINALIZE_NEEDS_TARGET",what:t.needTarget,
why:[],fixLabel:t.needTargetFix,fixes:[t.commandSessionAny,se.finalizeLatest].map(n=>C(e.env,e.selfPath,n))},e.colour));return c.usage}const u=e.now().getTime();
const i=(n,r)=>{p(e.stderr,g({kind:"bad",code:"FINALIZE_AMBIGUOUS_SESSION",what:t.ambiguousSession(n,r),why:[t.ambiguousSessionWhy]},e.colour));return c.usage};
const f=n=>{p(e.stderr,g({kind:"bad",code:"FINALIZE_STILL_WRITING",what:t.stillWriting,why:[],fixLabel:t.stillWritingFix,fixes:[C(e.env,e.selfPath,t.commandSessionForce(
n))]},e.colour));return c.usage};let h;let F;const K=()=>{const n=ze(e.env);if(n===null||Fe({env:e.env,home:e.home}).kind!=="ok")return void 0;return{home:e.home,
env:e.env,nodeVersion:e.nodeVersion,identity:Nn(e.home,{url:n,env:e.env}),url:n}};const H=async()=>{if(s.session===null||!ye.test(s.session))return{kind:"none"};
const n=s.session;if(!on(e.home))return{kind:"none"};let r;try{r=Q(e.home,e.env,n)}catch(m){if(m instanceof Le)return{kind:"ambiguous",sessionId:n,count:m.count};
throw m}if(r===null)return{kind:"none"};try{if(!s.force&&e.now().getTime()-re(r).mtimeMs<Ze)return{kind:"still-writing",sessionId:n}}catch{return{kind:"none"}}const w=fe(
r);if(w===null)return{kind:"none"};const S=K();const y=S===void 0?null:De(S,n);if(y!==null)return{kind:"other-account",sessionId:n,account:y};const N=je(e.home,
e.env,r);const b=await Ve({home:e.home,env:e.env,nowMs:e.now().getTime(),turnEndCwd:null},n,r,null,l,{...S===void 0?{}:{replay:S},...F===void 0?{}:{held:F}});if(b.
kind==="busy")return{kind:"busy"};if(b.kind==="replay-stopped")return{kind:"replay-stopped",step:b.step};h=b.heartbeat;if(b.targets.length===0)return{kind:"none"};
return{kind:"ready",sessionId:n,transcriptPath:r,eof:w,subagentsAtStart:N,specs:b.targets.map(m=>ke(m,b.scan,b))}};const $=(n,r=null)=>{const w=r===null?[]:(_n(
e.home,r)?.targets??[]).map(({slug:m})=>Te(m));const S=r===null?[]:Jn(e.home).filter(m=>w.includes(m));const[y,N,b]=S.length===0?[[],t.retryFix,[]]:[[t.notInAccount(
S.map(m=>ce(m)).join(", "),S.length)],t.notInAccountFix(S.length),[$n(e,S)]];p(e.stderr,g({kind:"bad",code:"DELIVERY_FAILED",what:t.notDelivered,why:y,fixLabel:N,
fixes:[...b,C(e.env,e.selfPath,n)]},e.colour));return c.failure};const _=(n=null)=>$(s.session===null?t.commandSessionAny:t.commandSession(s.session),n);const z=()=>Ne(
e.env)!==null?{fixLabel:en.fixLabelEnv,fixes:[se.unsetToken]}:{fixLabel:t.credentialStoppedFix,fixes:[ue(e.env,e.selfPath)]};const J=(n,r)=>{p(e.stderr,g({kind:"\
bad",code:"FINALIZE_OTHER_ACCOUNT",what:t.otherAccount(n,r),why:[t.otherAccountWhy(vn(e.home))],fixLabel:t.otherAccountFix,fixes:[C(e.env,e.selfPath,se.backfill)]},
e.colour));return c.failure};const Y=(n,r=s.session)=>{if(n.kind==="fatal"&&(n.why==="rejected"||n.why==="account-changed")){p(e.stderr,g({kind:"bad",code:n.why===
"rejected"?"CREDENTIAL_REJECTED":"FINALIZE_OTHER_ACCOUNT",what:t.credentialStopped,why:[],...z()},e.colour));return c.failure}return _(n.kind==="later"&&n.held!==
void 0?r:null)};const k=n=>{if(n.kind==="still-writing")return f(n.sessionId);if(n.kind==="ambiguous")return i(n.sessionId,n.count);if(n.kind==="busy")return _();
if(n.kind==="replay-stopped")return Y(n.step);if(n.kind==="other-account")return J(n.sessionId,n.account);return null};const W=n=>{p(e.stdout,M(t.erased(n),2));
return c.ok};if(s.session!==null&&_e(e.home,s.session))return W(s.session);let I={kind:"none"};const O=zn(e.cwd);if(O===null){I=await H();const n=k(I);if(n!==null)
return n;if(I.kind!=="ready"){Kn(e,Vn(e));return c.failure}}const v=O===null?null:O.worktree;const B=v===null?null:fn(v);if(O!==null&&B!==null&&!sn(e.home,O,B)){
I=await H();const n=k(I);if(n!==null)return n;if(I.kind!=="ready"){const r=an(e.home,Wn(e.home));if(r.kind==="unreadable"&&ot(r)){p(e.stderr,Ne(e.env)!==null?g(
st(r),e.colour):Be(r,e.colour,ue(e.env,e.selfPath)));return c.notConnected}if(rn(e.home)&&ln(Te(B()))){const w="finalize";p(e.stderr,g({kind:"bad",code:"GRANTS_\
UNREADABLE",what:t.grantsUnreadableWhat,why:[t.grantsUnreadableWhy],fixLabel:ae.grantsUnreadableFixLabel,fixes:[C(e.env,e.selfPath,Je(w,o,t.commandSessionAny))]},
e.colour));return c.notConnected}p(e.stderr,g({kind:"bad",code:"NOT_CONNECTED",what:Ie.notConnected,why:[],fixLabel:Ie.notConnectedFix,fixes:[ve(e.env,e.selfPath)]},
e.colour));return c.notConnected}}const j=Fe({env:e.env,home:e.home});if(j.kind!=="ok"){p(e.stderr,j.kind==="absent"?g({kind:"bad",code:"NO_CREDENTIAL",what:ae.
notConnectedWhat,why:[],fixLabel:ae.notConnectedFixLabel,fixes:[ve(e.env,e.selfPath)]},e.colour):Be(j,e.colour,ue(e.env,e.selfPath)));return c.notConnected}const q=ze(
e.env);if(q===null){p(e.stderr,lt(e));return c.failure}await Hn(e);let d;let Z=s.session!==null&&a===void 0;let R;let G;let x;let D;if(I.kind==="ready"){({sessionId:d,
transcriptPath:R,eof:G,subagentsAtStart:x,specs:D}=I)}else{if(O===null||v===null||B===null)return c.failure;if(s.session!==null){if(!ye.test(s.session)){p(e.stderr,
g({kind:"bad",code:"FINALIZE_BAD_SESSION_ID",what:t.badSessionId,why:[]},e.colour));return c.usage}d=s.session}else{const y=s.latest?He(e.home,v,u):at(e.home,e.
env,v,u);if(y.length===0){p(e.stderr,g({kind:"bad",code:"FINALIZE_NO_RECENT_SESSION",what:t.noRecentSession,why:[],fixLabel:t.noRecentSessionFix,fixes:[C(e.env,
e.selfPath,t.commandSessionAny)]},e.colour));return c.usage}const N=!s.latest&&e.stdinIsTty&&e.stdout.isTTY!==true;const[b,m]=[v,B()];const{staysHere:V}=y.length>
1?await import("../history_first.js"):{staysHere:null};const P=y.filter(({id:L})=>{try{const A=V===null?null:Q(e.home,e.env,L);return A!==null&&V({home:e.home,env:e.
env,url:q,credential:j.credential,sessionId:L,transcript:A,agent:le(e.home,e.env,A),targets:[{kind:"repo",ledgerKey:b,slug:m}]})}catch{return false}});const ie=new Map(
P.map(L=>[L,ge(e,L.id)]));const[E,ee,ne]=["itself","copy","unknown"].map(L=>P.filter(A=>ie.get(A)===L));const te=pe(e.home)!==null;const be=P.length-E.length-ee.
length-ne.length;if(y.length>1&&!s.latest&&e.stdinIsTty&&!N){const L=await ct(e,y,u,A=>ne.includes(A)?t.pickUnknown:E.includes(A)?t.pickDeleted(te):ee.includes(
A)?t.pickDeletedCopy(te):P.includes(A)?t.pickLocal:null);if(typeof L==="number")return L;d=L.id;Z=true}else if(y.length>1){const L=y.filter(A=>!P.includes(A));p(
e.stderr,g({kind:"bad",code:"FINALIZE_SEVERAL_RECENT",what:N?t.outputNotTerminalWhat:t.severalRecent,why:[...N?[t.outputNotTerminalWhy]:[],...L.map(A=>t.recentRow(
A.id,Math.round((u-A.at)/6e4))),...be>0?[t.severalStayLocal(be)]:[],...E.length>0?[t.severalDeleted(E.length,te)]:[],...ee.length>0?[t.severalDeletedCopies(ee.length,
te)]:[],...ne.length>0?[t.severalUnknown(ne.length)]:[]],...L.length===0?{}:{fixLabel:t.severalRecentFix},fixes:L.length===0?[]:s.latest?[C(e.env,e.selfPath,t.commandSessionAny)]:
L.map(A=>C(e.env,e.selfPath,t.commandSession(A.id)))},e.colour));return c.usage}else{d=y[0].id}}const n=K();if(_e(e.home,d))return W(d);const r=n===void 0?null:
De(n,d);if(r!==null)return J(d,r);const w=await Ge({home:e.home},d,l,n);if(w.kind==="busy")return _();if(w.kind==="replay-stopped")return Y(w.step,d);F=w.held;h=
F.refresh;const S=We(e.home,{repoKey:v,sessionId:d});if(S===null||!Ee(S)){I=await H();const y=k(I);if(y!==null)return y;if(I.kind!=="ready"){if(!Z&&(Ke(e,d)||ge(
e,d)!==null)){we(e,d);a?.staysLocal();return c.failure}p(e.stderr,g({kind:"bad",code:"FINALIZE_UNKNOWN_SESSION",what:t.unknownSession(d),why:[]},e.colour));return c.
usage}}if(I.kind==="ready"){({transcriptPath:R,eof:G,subagentsAtStart:x,specs:D}=I)}else{let y;try{y=Q(e.home,e.env,d)}catch(E){if(E instanceof Le)return i(d,E.
count);throw E}const N=E=>{p(e.stderr,g({kind:"bad",code:"FINALIZE_TRANSCRIPT_MISSING",what:E,why:[]},e.colour));return c.failure};if(y===null)return N(t.transcriptMissing(
d));R=y;try{if(!s.force&&e.now().getTime()-re(R).mtimeMs<Ze)return f(d)}catch{return c.failure}const b=fe(R);if(b===null)return c.failure;G=b;x=je(e.home,e.env,
R);const m=await Ve({home:e.home,env:e.env,nowMs:e.now().getTime(),turnEndCwd:null},d,R,{keys:O,slugOf:cn(O.worktree)},l,{held:F});if(m.kind==="busy")return _();
if(m.kind==="replay-stopped")return Y(m.step,d);h=m.heartbeat;if(!m.capRepos&&Ue(m.record)!==v)return N(t.lastTurnUnplaced(d));const V=m.targets.find(E=>E.worktrees.
includes(v)||E.ledgerKey===v);const P=hn(O);const ie={projectKey:v,redactionRoots:P,repoSlug:B(),worktrees:[v],allowNeverCaptured:false,isolation:Qn({kind:"repo",
ownRoots:P,multi:Ue(m.record)!==v,calls:m.record.calls,folders:m.record.folders},m.scan,m),target:null};D=[V===void 0?ie:ke(V,m.scan,m),...m.targets.filter(E=>E!==
V).map(E=>ke(E,m.scan,m))]}}const U=[];const $e=n=>{const r=Bn(e.home,{repoKey:n.projectKey,sessionId:d});return Math.max(0,...Object.values(r.files).map(w=>w.lastSentAt))};
D=D.map((n,r)=>({spec:n,index:r,at:$e(n)})).sort((n,r)=>n.at-r.at||n.index-r.index).map(n=>n.spec);let Se=null;if(!Z&&he(e.home,d)&&Ke(e,d)){we(e,d);a?.staysLocal();
return c.failure}if(Ce(e.home)){const{localPartFirst:n}=await import("../history_first.js");const r=await n({home:e.home,env:e.env,url:q,credential:j.credential,
sessionId:d,transcript:R,agent:le(e.home,e.env,R),timeoutMs:Re,targets:D.flatMap(({projectKey:y,repoSlug:N,target:b})=>N===null?[]:[{kind:b?.kind??"repo",ledgerKey:y,
slug:N}]),heartbeat:h??(()=>true),hook:Z?"named":{at:Date.now(),event:"SessionEnd",main:G}});const{waits:w,held:S}=r?.kind==="some"?r:{waits:new Set,held:new Set};
if(r!==null&&(r.kind!=="some"||S.size>0))U.push(r.kind==="lost"?{kind:"lock-lost"}:{kind:"not-delivered",delivery:{kind:"nothing-to-send"}});if(r!==null)D=r.kind===
"some"?D.filter(({projectKey:y})=>!w.has(y)&&!S.has(y)):[];if(w.size>0){we(e,d);a?.staysLocal();if(D.length+U.length===0)return c.failure}}for(const n of D){const r=await Xn(
{subagentsAtStart:x,home:e.home,env:e.env,nodeVersion:e.nodeVersion,agentId:e.agentId??Qe,cwd:e.cwd,url:q,credential:j.credential,projectKey:n.projectKey,redactionRoots:n.
redactionRoots,repoSlug:n.repoSlug,sessionId:d,transcriptPath:R,eof:n.sizeCap===void 0?G:Math.min(G,n.sizeCap.main??0),seal:true,allowNeverCaptured:n.allowNeverCaptured,
worktrees:n.worktrees,...n.sizeCap===void 0?{}:{sizeCap:n.sizeCap},...n.isolation===void 0?{}:{isolation:n.isolation},...h===void 0?{}:{heartbeat:h}});if(r.kind===
"subagents-held")Se??=Pe(e.home,n.projectKey);if(r.kind==="lock-lost"){U.push(r);break}if(n.target!==null&&"delivery"in r&&r.delivery.kind==="attempted"&&r.delivery.
detail?.code===Oe){if(h===void 0||h())On(e.home,d,n.target,Oe,Date.now());continue}const w=r.kind==="subagents-held"&&(r.delivery.kind==="stopped"||r.delivery.kind===
"attempted"&&r.delivery.disposition==="fatal");U.push(w?{kind:"stopped"}:r);if(w||r.kind==="stopped")break}const T=U.find(n=>n.kind!=="sealed"&&n.kind!=="alread\
y")??(U.length===0?{kind:"never-captured"}:{...U.find(n=>n.kind==="sealed")??U[0],setAsidePairs:U.reduce((n,r)=>n+("setAsidePairs"in r?r.setAsidePairs:0),0)});if(T.
kind==="stopped"){p(e.stderr,g({kind:"bad",code:"CREDENTIAL_REJECTED",what:t.credentialStopped,why:[],...z()},e.colour));return c.failure}if(T.kind==="sealed"||
T.kind==="already"){if(Z)yn(e.home,d);p(e.stdout,M(T.kind==="sealed"?t.closed(d):t.alreadyClosed(d),2));if(T.setAsidePairs>0)p(e.stderr,M(t.inferredSetAside(T.setAsidePairs),
2));return c.ok}if(T.kind==="refused"){p(e.stderr,g({kind:"bad",code:"FINALIZE_REFUSED",what:t.refused,why:[],fixLabel:t.retryFix,fixes:[C(e.env,e.selfPath,t.commandSession(
d))]},e.colour));return c.failure}if(T.kind==="unacknowledged"){const n=Z&&he(e.home,d);const r=n?{why:[t.notAcknowledgedDeleted(pe(e.home)!==null)],fixLabel:t.
notAcknowledgedDeletedFix,fixes:[C(e.env,e.selfPath,t.commandSession(d))]}:{why:[]};p(e.stderr,g({kind:"warn",what:t.notAcknowledged,...r},e.colour));return c.unacknowledged}
if(T.kind==="subagents-held"){const{delivery:n}=T;const r=n.kind==="nothing-to-send"?n.why:n.kind==="attempted"?n.stuck:void 0;const[w,S]=r==="read-failed"?[t.subagentUnreadable(
d),t.subagentUnreadableFix]:r==="unwritable"?[t.subagentNotSaved(d),t.subagentNotSavedFix(ce(Gn(Se??"",e.home)))]:r==="subagents-left"?[t.subagentLeft(d),t.subagentLeftFix]:
[t.subagentNotSent(d),t.subagentNotSentFix];p(e.stderr,g({kind:"bad",code:"FINALIZE_SUBAGENT_HELD",what:w,why:[...T.path===void 0?[]:[ce(T.path)],t.subagentWhy],
fixLabel:S,fixes:[C(e.env,e.selfPath,t.commandSession(d))]},e.colour));return c.failure}return $(t.commandSession(d),"delivery"in T&&T.delivery.kind==="attempte\
d"&&T.delivery.held===true?d:null)}function we(e,o){const l=ge(e,o);const a=(l==="unknown"?t.staysUnknown:l==="itself"?t.staysDeleted:l==="copy"?t.staysDeletedCopy:
t.staysLocal)(o,pe(e.home)!==null);p(e.stderr,g({kind:"bad",code:"FINALIZE_LOCAL_SESSION",what:a,why:[]},e.colour))}function ge({home:e,env:o},l){if(he(e,l))return un(
e,dn(e))==="unreadable"?"unknown":"itself";try{const a=Q(e,o,l);return a===null?null:kn(e,o,l,a)}catch{return null}}function Ke({home:e,env:o},l){if(!Ce(e))return false;
try{const a=Q(e,o,l);if(a===null)return me(e,l);const s=fe(a)??0;const{typed:u,before:i}=gn(a,0,s,En(e,a,wn(e).at(-1)??Infinity),bn(e,o,a),Sn(e,l,s),Date.now());
return!u&&(i||me(e,l))}catch{return me(e,l)}}function lt(e){return g({kind:"bad",code:"INGEST_URL_UNAVAILABLE",what:t.ingestUrlWhat,why:[t.ingestUrlWhy],fixLabel:t.
ingestUrlFix,fixes:[t.ingestUrlCommand]},e.colour)}function at(e,o,l,a){const s=new Map(He(e,l,a).map(i=>[i.id,i.at]));for(const i of[...jn(e,l,a).ids,...Zn(e,l,
a).heldIdle.ids]){if(!s.has(i))s.set(i,dt(e,l,i))}const u=o.CLAUDE_CODE_SESSION_ID;return[...s].filter(([i])=>ye.test(i)&&i!==u).map(([i,f])=>({id:i,at:f})).sort(
(i,f)=>f.at-i.at||(i.id<f.id?-1:i.id>f.id?1:0))}function dt(e,o,l){const a=We(e,{repoKey:o,sessionId:l});if(a===null)return 0;try{return re(a).mtimeMs}catch{return 0}}
async function ut(e,o){try{return await e.ask(o)}catch{return null}}const ft=10;async function ct(e,o,l,a){p(e.stdout,["",`  ${t.pickHeading}`,"",...o.map((u,i)=>`\
    ${[t.pickRow(i+1,u.id.slice(0,8),nn(u.at,l)),a(u)].filter(f=>f!==null).join("   ")}`),"",...M(t.pickWarning,2),...o.some(u=>a(u)!==null)?M(t.pickNote,2):[],
"",`  ${t.pickPrompt}`]);let s=0;for(;;){const u=await ut(e,`  ${t.promptMark}`);if(u===null){p(e.stdout,["",...M(t.cancelled,2)]);return c.failure}const i=u.trim();
if(i===""){p(e.stdout,M(t.nothingClosed,2));return c.ok}const f=/^\d+$/.test(i)?Number(i):NaN;if(Number.isInteger(f)&&f>=1&&f<=o.length){p(e.stdout,[""]);return{
id:o[f-1].id}}p(e.stdout,M(t.notUnderstood(/^\d+$/.test(i)?t.noRow(i):i),2));s+=1;if(s>=ft){p(e.stdout,["",...M(t.cancelled,2)]);return c.failure}}}function He(e,o,l){
const a=new Map;const s=(f,h)=>{if(l-h<=qn)a.set(f,Math.max(a.get(f)??0,h))};const u=Pe(e,o);let i=[];try{if(u!==null)i=Ae(u)}catch{i=[]}for(const f of i){const h=f.
endsWith(".json")?f.slice(0,-".json".length):f.endsWith(".live")?f.slice(0,-".live".length):null;if(h===null||u===null)continue;try{s(h,re(X(u,f)).mtimeMs)}catch{}}
for(const f of In(e)){const h=Tn(e,f,0).firings.at(-1)?.firing;if(h!==void 0&&h.keys?.worktree===o)s(h.sid,h.at)}return[...a].map(([f,h])=>({id:f,at:h})).sort((f,h)=>h.
at-f.at)}function Q(e,o,l){for(const u of xe(e,o)){let i;try{i=Ae(u)}catch{continue}for(const f of i){const h=`${l}.jsonl`;for(const F of[X(u,f,h),X(u,f,"agent-\
transcripts",l,h),X(u,f,"agent-transcripts",h)]){if(Ee(F)&&oe(e,o,F))return F}}}for(const u of Un){const i=Pn(X(Mn(e),u),l);if(i!==null&&oe(e,o,i))return i}const a=Ye(
e,o,l);if(a!==null&&oe(e,o,a))return a;const s=Xe(e,o,l);return s!==null&&oe(e,o,s)?s:null}export{nt as LOCK_BEAT_MS,Ze as STILL_WRITING_MS,Jt as finalize,Q as findTranscript,ot as folderFault,lt as ingestUrlUnavailableBlock,Ve as resolveSessionTargets,
Ge as takeSessionLock};
