import{rerunLine as Ye}from"../args.js";import{existsSync as Ee,readdirSync as Ae,statSync as re}from"node:fs";import{join as X}from"node:path";import{findPiSession as Xe}from"../agents/pi.js";
import{AmbiguousCodexSession as Le,findCodexRollout as Qe}from"../agents/codex_cli.js";import{DEFAULT_AGENT_ID as qe,admitsTranscript as oe,agentForTranscript as ae,
dialectFor as xe,transcriptRoots as en}from"../agents/registry.js";import{BACKFILL as de,COMMANDS as se,CREDENTIAL as ue,ERRORS as Ie,FINALIZE as t,REJECTED as nn,
relativeAge as tn}from"../copy/index.js";import{renderVerbHelp as rn}from"../verb_help.js";import{grantsUnreadable as on,hasAnyConsent as sn,isCaptureAllowed as ln,
normalizeSlug as ve,unreadableGrantsDeny as an}from"../consent.js";import{authCommandFor as fe,channelCommand as R,connectCommandFor as Te}from"../install.js";import{
envCredentialToken as Ne,loadCredential as Fe,readSecretFile as dn}from"../credential.js";import{deletedPath as un,isErased as _e,readErased as fn}from"../erased_list.js";
import{EXIT as c}from"../exit.js";import{onceRepoSlug as cn,onceStrictRepoSlug as hn}from"../git.js";import{confinementRoots as mn,fileSize as ce,sendTimeoutMs as pn,
wait as kn}from"../hooks/entry.js";import{terminalSafe as ie}from"../printable.js";import{deletedAs as yn}from"../deleted_copies.js";import{isDeletedFromLocal as he,
isFromLocal as me,takeOffDeleted as wn}from"../locals_first.js";import{deleteDue as pe,switchesToCloud as gn,wasLocalOnce as Ce}from"../mode.js";import{promptsIn as Sn,
recordedTo as bn,timesOf as En,typedFrom as An}from"../typed_prompts.js";import{STALE_MARGIN_MS as Ln,claimSessionWriter as In}from"../hooks/fire_lock.js";import{
firingSessions as vn,readFirings as Tn}from"../firing.js";import{recordedAccount as Nn,uploadIdentity as Fn}from"../upload_account.js";import{REQUEST_TIMEOUT_MS as Re,
replayAllUnderLock as _n,waitsForAccount as De}from"../replay.js";import{FOLDER_REPOSITORY_FORBIDDEN as Oe}from"../policy.js";import{loadTargetRecord as Cn,LockLostError as Rn,
dialectIsolates as Dn,onlyWorkTree as Ue,resolveTargets as Me,stopKeyOf as On,stopTarget as Un}from"../session_targets.js";import{ANTIGRAVITY_APPS as Mn,antigravityRoot as Pn,
antigravityTranscript as Wn,credentialsPath as jn,repoSessionsDir as Pe,sessionStatePath as We}from"../paths.js";import{ingestUrl as je}from"../post.js";import{
resolveProjectKeys as zn}from"../project.js";import{loadSessionState as Bn,openTailForRepo as Zn,stuckForRepo as Gn}from"../state.js";import{renderErrorBlock as g,
tildePath as ze,wrap as U}from"../term.js";import{notAGitRepoBlock as Vn,writeFailure as Kn,writeLines as h}from"./context.js";import{askAboutHeld as Hn,turnOnThere as $n,
waitingNames as Jn}from"./held.js";import{credentialProblem as Be}from"./credential_problem.js";import{SEND_BUDGET_MS as Yn,closeSession as Xn,closeSpecOf as ke,
observedIsolation as Qn,subagentSizes as Ze}from"../close_session.js";const Ge=5e3;const qn=24*60*60*1e3;const ye=/^[A-Za-z0-9._-]{1,128}$/;function xn(e){let o=null;
let l=false;let a=false;for(let s=0;s<e.length;s+=1){const u=e[s];if(u==="--latest")l=true;else if(u==="--force")a=true;else if(u==="--session"){const i=e[s+1];
if(i===void 0)return null;o=i;s+=1}else if(u.startsWith("--session="))o=u.slice("--session=".length);else return null}if(o!==null&&l)return null;if(a&&o===null&&
!l)return null;return{session:o,latest:l,force:a}}const et=Re+3e4;const nt=15e3;function tt(){return 2*(pn(Yn,0)+Ln)}const rt=1e5;async function Ve(e,o,l,a){const s=await In(
e.home,o,{staleAfterMs:tt(),deadlineAtMs:Date.now()+et,wait:kn});if(s===null)return{kind:"busy"};const u=setInterval(()=>s.refresh(),nt);u.unref();l.push(()=>{clearInterval(
u);s.release()});if(a!==void 0){const i=await _n(a,o,s);if(i.kind==="stopped")return i.step.kind==="lost"?{kind:"busy"}:{kind:"replay-stopped",step:i.step}}return{
kind:"held",held:{refresh:()=>s.refresh()}}}async function Ke(e,o,l,a,s,u={}){let i=u.held;if(i===void 0){const k=await Ve(e,o,s,u.replay);if(k.kind!=="held")return k;
i=k.held}const f=i;const m=()=>f.refresh();const F={home:e.home,env:e.env,sessionId:o,transcriptPath:l,turnEndCwd:e.turnEndCwd,mode:"end",nowMs:e.nowMs,heartbeat:m,
...a===null?{}:{known:a}};const K=k=>JSON.stringify([k.record.scan,[...k.record.unresolved].sort(),Object.keys(k.record.roots),k.record.failures,k.record.oversize,
k.targets.length,k.record.unlisted]);const H=new Set;const $={...F,countedThisInvocation:H};let _;try{_=Me($);for(let k=1;k<rt&&!_.exhausted;k+=1){if(!m())return{
kind:"busy"};const W=Me($);const I=K(W)===K(_);_=W;if(I)break}}catch(k){if(k instanceof Rn)return{kind:"busy"};throw k}const j=_.record;const J=Dn(e.home,e.env,
l);const Y=_.targets.filter(k=>j.stopped[On(k)]===void 0);return{kind:"ok",targets:Y,unscannedSubagents:xe(ae(e.home,e.env,l)).delegatedTranscripts==="parent-li\
nk",scan:Object.fromEntries(Object.entries(j.scan).map(([k,W])=>[k,W.offset])),record:j,isolates:J,capRepos:J,heartbeat:m}}function ot(e){return e.cause==="fold\
er-closed"||e.cause==="folder-unchecked"||e.cause==="read-failed"&&e.code==="ENOTDIR"}function st(e){const o={kind:"bad",code:"CREDENTIAL_FOLDER_UNREADABLE",what:t.
stateFolderWhat};switch(e.cause){case"folder-closed":return{...o,why:[t.stateFolderClosedWhy],fixLabel:ue.folderClosedFix,fixes:[se.chmodDirectory]};case"folder\
-unchecked":return{...o,why:[t.stateFolderUncheckedWhy],fixLabel:ue.folderUncheckedFix};default:return{...o,why:[t.stateFolderNotAFolderWhy],fixLabel:ue.notAFileFix}}}
async function Jt(e,o,l){const a=[];try{return await it(e,o,a,l)}finally{for(const s of a){try{s()}catch{}}}}async function it(e,o,l,a){if(o.includes("--help")||
o.includes("-h")){const n="finalize";h(e.stdout,rn(n));return c.ok}const s=xn(o);if(s===null){h(e.stderr,g({kind:"bad",code:"FINALIZE_NEEDS_TARGET",what:t.needTarget,
why:[],fixLabel:t.needTargetFix,fixes:[t.commandSessionAny,se.finalizeLatest].map(n=>R(e.env,e.selfPath,n))},e.colour));return c.usage}const u=e.now().getTime();
const i=(n,r)=>{h(e.stderr,g({kind:"bad",code:"FINALIZE_AMBIGUOUS_SESSION",what:t.ambiguousSession(n,r),why:[t.ambiguousSessionWhy]},e.colour));return c.usage};
const f=n=>{h(e.stderr,g({kind:"bad",code:"FINALIZE_STILL_WRITING",what:t.stillWriting,why:[],fixLabel:t.stillWritingFix,fixes:[R(e.env,e.selfPath,t.commandSessionForce(
n))]},e.colour));return c.usage};let m;let F;const K=()=>{const n=je(e.env);if(n===null||Fe({env:e.env,home:e.home}).kind!=="ok")return void 0;return{home:e.home,
env:e.env,nodeVersion:e.nodeVersion,identity:Fn(e.home,{url:n,env:e.env}),url:n}};const H=async()=>{if(s.session===null||!ye.test(s.session))return{kind:"none"};
const n=s.session;if(!sn(e.home))return{kind:"none"};let r;try{r=Q(e.home,e.env,n)}catch(p){if(p instanceof Le)return{kind:"ambiguous",sessionId:n,count:p.count};
throw p}if(r===null)return{kind:"none"};try{if(!s.force&&e.now().getTime()-re(r).mtimeMs<Ge)return{kind:"still-writing",sessionId:n}}catch{return{kind:"none"}}const w=ce(
r);if(w===null)return{kind:"none"};const b=K();const y=b===void 0?null:De(b,n);if(y!==null)return{kind:"other-account",sessionId:n,account:y};const N=Ze(e.home,
e.env,r);const S=await Ke({home:e.home,env:e.env,nowMs:e.now().getTime(),turnEndCwd:null},n,r,null,l,{...b===void 0?{}:{replay:b},...F===void 0?{}:{held:F}});if(S.
kind==="busy")return{kind:"busy"};if(S.kind==="replay-stopped")return{kind:"replay-stopped",step:S.step};m=S.heartbeat;if(S.targets.length===0)return{kind:"none"};
return{kind:"ready",sessionId:n,transcriptPath:r,eof:w,subagentsAtStart:N,specs:S.targets.map(p=>ke(p,S.scan,S))}};const $=(n,r=null)=>{const w=r===null?[]:(Cn(
e.home,r)?.targets??[]).map(({slug:p})=>ve(p));const b=r===null?[]:Jn(e.home).filter(p=>w.includes(p));const[y,N,S]=b.length===0?[[],t.retryFix,R(e.env,e.selfPath,
n)]:[[t.notInAccount(b.map(p=>ie(p)).join(", "),b.length)],t.notInAccountFix(b.length),$n(e,b)];h(e.stderr,g({kind:"bad",code:"DELIVERY_FAILED",what:t.notDelivered,
why:y,...S===null?{}:{fixLabel:N},fixes:S===null?[]:[S]},e.colour));return c.failure};const _=(n=null)=>$(s.session===null?t.commandSessionAny:t.commandSession(
s.session),n);const j=()=>Ne(e.env)!==null?{fixLabel:nn.fixLabelEnv,fixes:[se.unsetToken]}:{fixLabel:t.credentialStoppedFix,fixes:[fe(e.env,e.selfPath)]};const J=(n,r)=>{
h(e.stderr,g({kind:"bad",code:"FINALIZE_OTHER_ACCOUNT",what:t.otherAccount(n,r),why:[t.otherAccountWhy(Nn(e.home))],fixLabel:t.otherAccountFix,fixes:[R(e.env,e.
selfPath,se.backfill)]},e.colour));return c.failure};const Y=(n,r=s.session)=>{if(n.kind==="fatal"&&(n.why==="rejected"||n.why==="account-changed")){h(e.stderr,
g({kind:"bad",code:n.why==="rejected"?"CREDENTIAL_REJECTED":"FINALIZE_OTHER_ACCOUNT",what:t.credentialStopped,why:[],...j()},e.colour));return c.failure}return _(
n.kind==="later"&&n.held!==void 0?r:null)};const k=n=>{if(n.kind==="still-writing")return f(n.sessionId);if(n.kind==="ambiguous")return i(n.sessionId,n.count);if(n.
kind==="busy")return _();if(n.kind==="replay-stopped")return Y(n.step);if(n.kind==="other-account")return J(n.sessionId,n.account);return null};const W=n=>{h(e.
stdout,U(t.erased(n),2));return c.ok};if(s.session!==null&&_e(e.home,s.session))return W(s.session);let I={kind:"none"};const M=zn(e.cwd);if(M===null){I=await H();
const n=k(I);if(n!==null)return n;if(I.kind!=="ready"){Kn(e,Vn(e));return c.failure}}const T=M===null?null:M.worktree;const z=T===null?null:cn(T);if(M!==null&&z!==
null&&!ln(e.home,M,z)){I=await H();const n=k(I);if(n!==null)return n;if(I.kind!=="ready"){const r=dn(e.home,jn(e.home));if(r.kind==="unreadable"&&ot(r)){h(e.stderr,
Ne(e.env)!==null?g(st(r),e.colour):Be(r,e.colour,fe(e.env,e.selfPath)));return c.notConnected}if(on(e.home)&&an(ve(z()))){const w="finalize";h(e.stderr,g({kind:"\
bad",code:"GRANTS_UNREADABLE",what:t.grantsUnreadableWhat,why:[t.grantsUnreadableWhy],fixLabel:de.grantsUnreadableFixLabel,fixes:[R(e.env,e.selfPath,Ye(w,o,t.commandSessionAny))]},
e.colour));return c.notConnected}h(e.stderr,g({kind:"bad",code:"NOT_CONNECTED",what:Ie.notConnected,why:[],fixLabel:Ie.notConnectedFix,fixes:[Te(e.env,e.selfPath)]},
e.colour));return c.notConnected}}const B=Fe({env:e.env,home:e.home});if(B.kind!=="ok"){h(e.stderr,B.kind==="absent"?g({kind:"bad",code:"NO_CREDENTIAL",what:de.
notConnectedWhat,why:[],fixLabel:de.notConnectedFixLabel,fixes:[Te(e.env,e.selfPath)]},e.colour):Be(B,e.colour,fe(e.env,e.selfPath)));return c.notConnected}const q=je(
e.env);if(q===null){h(e.stderr,lt(e));return c.failure}await Hn(e);let d;let Z=s.session!==null&&a===void 0;let D;let G;let x;let C;if(I.kind==="ready"){({sessionId:d,
transcriptPath:D,eof:G,subagentsAtStart:x,specs:C}=I)}else{if(M===null||T===null||z===null)return c.failure;if(s.session!==null){if(!ye.test(s.session)){h(e.stderr,
g({kind:"bad",code:"FINALIZE_BAD_SESSION_ID",what:t.badSessionId,why:[]},e.colour));return c.usage}d=s.session}else{const y=s.latest?$e(e.home,T,u):at(e.home,e.
env,T,u);if(y.length===0){h(e.stderr,g({kind:"bad",code:"FINALIZE_NO_RECENT_SESSION",what:t.noRecentSession,why:[],fixLabel:t.noRecentSessionFix,fixes:[R(e.env,
e.selfPath,t.commandSessionAny)]},e.colour));return c.usage}const N=!s.latest&&e.stdinIsTty&&e.stdout.isTTY!==true;const[S,p]=[T,z()];const{staysHere:V}=y.length>
1?await import("../history_first.js"):{staysHere:null};const P=y.filter(({id:L})=>{try{const A=V===null?null:Q(e.home,e.env,L);return A!==null&&V({home:e.home,env:e.
env,url:q,credential:B.credential,sessionId:L,transcript:A,agent:ae(e.home,e.env,A),targets:[{kind:"repo",ledgerKey:S,slug:p}]})}catch{return false}});const le=new Map(
P.map(L=>[L,ge(e,L.id)]));const[E,ee,ne]=["itself","copy","unknown"].map(L=>P.filter(A=>le.get(A)===L));const te=pe(e.home)!==null;const be=P.length-E.length-ee.
length-ne.length;if(y.length>1&&!s.latest&&e.stdinIsTty&&!N){const L=await ct(e,y,u,A=>ne.includes(A)?t.pickUnknown:E.includes(A)?t.pickDeleted(te):ee.includes(
A)?t.pickDeletedCopy(te):P.includes(A)?t.pickLocal:null);if(typeof L==="number")return L;d=L.id;Z=true}else if(y.length>1){const L=y.filter(A=>!P.includes(A));h(
e.stderr,g({kind:"bad",code:"FINALIZE_SEVERAL_RECENT",what:N?t.outputNotTerminalWhat:t.severalRecent,why:[...N?[t.outputNotTerminalWhy]:[],...L.map(A=>t.recentRow(
A.id,Math.round((u-A.at)/6e4))),...be>0?[t.severalStayLocal(be)]:[],...E.length>0?[t.severalDeleted(E.length,te)]:[],...ee.length>0?[t.severalDeletedCopies(ee.length,
te)]:[],...ne.length>0?[t.severalUnknown(ne.length)]:[]],...L.length===0?{}:{fixLabel:t.severalRecentFix},fixes:L.length===0?[]:s.latest?[R(e.env,e.selfPath,t.commandSessionAny)]:
L.map(A=>R(e.env,e.selfPath,t.commandSession(A.id)))},e.colour));return c.usage}else{d=y[0].id}}const n=K();if(_e(e.home,d))return W(d);const r=n===void 0?null:
De(n,d);if(r!==null)return J(d,r);const w=await Ve({home:e.home},d,l,n);if(w.kind==="busy")return _();if(w.kind==="replay-stopped")return Y(w.step,d);F=w.held;m=
F.refresh;const b=We(e.home,{repoKey:T,sessionId:d});if(b===null||!Ee(b)){I=await H();const y=k(I);if(y!==null)return y;if(I.kind!=="ready"){if(!Z&&(He(e,d)||ge(
e,d)!==null)){we(e,d);a?.staysLocal();return c.failure}h(e.stderr,g({kind:"bad",code:"FINALIZE_UNKNOWN_SESSION",what:t.unknownSession(d),why:[]},e.colour));return c.
usage}}if(I.kind==="ready"){({transcriptPath:D,eof:G,subagentsAtStart:x,specs:C}=I)}else{let y;try{y=Q(e.home,e.env,d)}catch(E){if(E instanceof Le)return i(d,E.
count);throw E}const N=E=>{h(e.stderr,g({kind:"bad",code:"FINALIZE_TRANSCRIPT_MISSING",what:E,why:[]},e.colour));return c.failure};if(y===null)return N(t.transcriptMissing(
d));D=y;try{if(!s.force&&e.now().getTime()-re(D).mtimeMs<Ge)return f(d)}catch{return c.failure}const S=ce(D);if(S===null)return c.failure;G=S;x=Ze(e.home,e.env,
D);const p=await Ke({home:e.home,env:e.env,nowMs:e.now().getTime(),turnEndCwd:null},d,D,{keys:M,slugOf:hn(M.worktree)},l,{held:F});if(p.kind==="busy")return _();
if(p.kind==="replay-stopped")return Y(p.step,d);m=p.heartbeat;if(!p.capRepos&&Ue(p.record)!==T)return N(t.lastTurnUnplaced(d));const V=p.targets.find(E=>E.worktrees.
includes(T)||E.ledgerKey===T);const P=mn(M);const le={projectKey:T,redactionRoots:P,repoSlug:z(),worktrees:[T],allowNeverCaptured:false,isolation:Qn({kind:"repo",
ownRoots:P,multi:Ue(p.record)!==T,calls:p.record.calls,folders:p.record.folders},p.scan,p),target:null};C=[V===void 0?le:ke(V,p.scan,p),...p.targets.filter(E=>E!==
V).map(E=>ke(E,p.scan,p))]}}const O=[];const Je=n=>{const r=Bn(e.home,{repoKey:n.projectKey,sessionId:d});return Math.max(0,...Object.values(r.files).map(w=>w.lastSentAt))};
C=C.map((n,r)=>({spec:n,index:r,at:Je(n)})).sort((n,r)=>n.at-r.at||n.index-r.index).map(n=>n.spec);let Se=null;if(!Z&&he(e.home,d)&&He(e,d)){we(e,d);a?.staysLocal();
return c.failure}if(Ce(e.home)){const{localPartFirst:n}=await import("../history_first.js");const r=await n({home:e.home,env:e.env,url:q,credential:B.credential,
sessionId:d,transcript:D,agent:ae(e.home,e.env,D),timeoutMs:Re,targets:C.flatMap(({projectKey:y,repoSlug:N,target:S})=>N===null?[]:[{kind:S?.kind??"repo",ledgerKey:y,
slug:N}]),heartbeat:m??(()=>true),hook:Z?"named":{at:Date.now(),event:"SessionEnd",main:G}});const{waits:w,held:b}=r?.kind==="some"?r:{waits:new Set,held:new Set};
if(r!==null&&(r.kind!=="some"||b.size>0))O.push(r.kind==="lost"?{kind:"lock-lost"}:{kind:"not-delivered",delivery:{kind:"nothing-to-send"}});if(r!==null)C=r.kind===
"some"?C.filter(({projectKey:y})=>!w.has(y)&&!b.has(y)):[];if(w.size>0){we(e,d);a?.staysLocal();if(C.length+O.length===0)return c.failure}}for(const n of C){const r=await Xn(
{subagentsAtStart:x,home:e.home,env:e.env,nodeVersion:e.nodeVersion,agentId:e.agentId??qe,cwd:e.cwd,url:q,credential:B.credential,projectKey:n.projectKey,redactionRoots:n.
redactionRoots,repoSlug:n.repoSlug,sessionId:d,transcriptPath:D,eof:n.sizeCap===void 0?G:Math.min(G,n.sizeCap.main??0),seal:true,allowNeverCaptured:n.allowNeverCaptured,
worktrees:n.worktrees,...n.sizeCap===void 0?{}:{sizeCap:n.sizeCap},...n.isolation===void 0?{}:{isolation:n.isolation},...m===void 0?{}:{heartbeat:m}});if(r.kind===
"subagents-held")Se??=Pe(e.home,n.projectKey);if(r.kind==="lock-lost"){O.push(r);break}if(n.target!==null&&"delivery"in r&&r.delivery.kind==="attempted"&&r.delivery.
detail?.code===Oe){if(m===void 0||m())Un(e.home,d,n.target,Oe,Date.now());continue}const w=r.kind==="subagents-held"&&(r.delivery.kind==="stopped"||r.delivery.kind===
"attempted"&&r.delivery.disposition==="fatal");O.push(w?{kind:"stopped"}:r);if(w||r.kind==="stopped")break}const v=O.find(n=>n.kind!=="sealed"&&n.kind!=="alread\
y")??(O.length===0?{kind:"never-captured"}:{...O.find(n=>n.kind==="sealed")??O[0],setAsidePairs:O.reduce((n,r)=>n+("setAsidePairs"in r?r.setAsidePairs:0),0)});if(v.
kind==="stopped"){h(e.stderr,g({kind:"bad",code:"CREDENTIAL_REJECTED",what:t.credentialStopped,why:[],...j()},e.colour));return c.failure}if(v.kind==="sealed"||
v.kind==="already"){if(O.every(n=>"keptOut"in n&&n.keptOut==="all")){const n=C.map(({repoSlug:r,target:w})=>ie(w?.folder===void 0?r??"":ze(w.folder,e.home)));h(
e.stdout,U(t.allWasOff(d,n.join(", "),n.length),2));return c.ok}if(Z)wn(e.home,d);h(e.stdout,U(v.kind==="sealed"?t.closed(d):t.alreadyClosed(d),2));if(v.setAsidePairs>
0)h(e.stderr,U(t.inferredSetAside(v.setAsidePairs),2));return c.ok}if(v.kind==="refused"){h(e.stderr,g({kind:"bad",code:"FINALIZE_REFUSED",what:t.refused,why:[],
fixLabel:t.retryFix,fixes:[R(e.env,e.selfPath,t.commandSession(d))]},e.colour));return c.failure}if(v.kind==="unacknowledged"){const n=Z&&he(e.home,d);const r=n?
{why:[t.notAcknowledgedDeleted(pe(e.home)!==null)],fixLabel:t.notAcknowledgedDeletedFix,fixes:[R(e.env,e.selfPath,t.commandSession(d))]}:{why:[]};h(e.stderr,g({
kind:"warn",what:t.notAcknowledged,...r},e.colour));return c.unacknowledged}if(v.kind==="subagents-held"){const{delivery:n}=v;const r=n.kind==="nothing-to-send"?
n.why:n.kind==="attempted"?n.stuck:void 0;const[w,b]=r==="read-failed"?[t.subagentUnreadable(d),t.subagentUnreadableFix]:r==="unwritable"?[t.subagentNotSaved(d),
t.subagentNotSavedFix(ie(ze(Se??"",e.home)))]:r==="subagents-left"?[t.subagentLeft(d),t.subagentLeftFix]:[t.subagentNotSent(d),t.subagentNotSentFix];h(e.stderr,
g({kind:"bad",code:"FINALIZE_SUBAGENT_HELD",what:w,why:[...v.path===void 0?[]:[ie(v.path)],t.subagentWhy],fixLabel:b,fixes:[R(e.env,e.selfPath,t.commandSession(
d))]},e.colour));return c.failure}return $(t.commandSession(d),"delivery"in v&&v.delivery.kind==="attempted"&&v.delivery.held===true?d:null)}function we(e,o){const l=ge(
e,o);const a=(l==="unknown"?t.staysUnknown:l==="itself"?t.staysDeleted:l==="copy"?t.staysDeletedCopy:t.staysLocal)(o,pe(e.home)!==null);h(e.stderr,g({kind:"bad",
code:"FINALIZE_LOCAL_SESSION",what:a,why:[]},e.colour))}function ge({home:e,env:o},l){if(he(e,l))return fn(e,un(e))==="unreadable"?"unknown":"itself";try{const a=Q(
e,o,l);return a===null?null:yn(e,o,l,a)}catch{return null}}function He({home:e,env:o},l){if(!Ce(e))return false;try{const a=Q(e,o,l);if(a===null)return me(e,l);
const s=ce(a)??0;const{typed:u,before:i}=Sn(a,0,s,An(e,a,gn(e).at(-1)??Infinity),En(e,o,a),bn(e,l,s),Date.now());return!u&&(i||me(e,l))}catch{return me(e,l)}}function lt(e){
return g({kind:"bad",code:"INGEST_URL_UNAVAILABLE",what:t.ingestUrlWhat,why:[t.ingestUrlWhy],fixLabel:t.ingestUrlFix,fixes:[t.ingestUrlCommand]},e.colour)}function at(e,o,l,a){
const s=new Map($e(e,l,a).map(i=>[i.id,i.at]));for(const i of[...Zn(e,l,a).ids,...Gn(e,l,a).heldIdle.ids]){if(!s.has(i))s.set(i,dt(e,l,i))}const u=o.CLAUDE_CODE_SESSION_ID;
return[...s].filter(([i])=>ye.test(i)&&i!==u).map(([i,f])=>({id:i,at:f})).sort((i,f)=>f.at-i.at||(i.id<f.id?-1:i.id>f.id?1:0))}function dt(e,o,l){const a=We(e,{
repoKey:o,sessionId:l});if(a===null)return 0;try{return re(a).mtimeMs}catch{return 0}}async function ut(e,o){try{return await e.ask(o)}catch{return null}}const ft=10;
async function ct(e,o,l,a){h(e.stdout,["",`  ${t.pickHeading}`,"",...o.map((u,i)=>`    ${[t.pickRow(i+1,u.id.slice(0,8),tn(u.at,l)),a(u)].filter(f=>f!==null).join(
"   ")}`),"",...U(t.pickWarning,2),...o.some(u=>a(u)!==null)?U(t.pickNote,2):[],"",`  ${t.pickPrompt}`]);let s=0;for(;;){const u=await ut(e,`  ${t.promptMark}`);
if(u===null){h(e.stdout,["",...U(t.cancelled,2)]);return c.failure}const i=u.trim();if(i===""){h(e.stdout,U(t.nothingClosed,2));return c.ok}const f=/^\d+$/.test(
i)?Number(i):NaN;if(Number.isInteger(f)&&f>=1&&f<=o.length){h(e.stdout,[""]);return{id:o[f-1].id}}h(e.stdout,U(t.notUnderstood(/^\d+$/.test(i)?t.noRow(i):i),2));
s+=1;if(s>=ft){h(e.stdout,["",...U(t.cancelled,2)]);return c.failure}}}function $e(e,o,l){const a=new Map;const s=(f,m)=>{if(l-m<=qn)a.set(f,Math.max(a.get(f)??
0,m))};const u=Pe(e,o);let i=[];try{if(u!==null)i=Ae(u)}catch{i=[]}for(const f of i){const m=f.endsWith(".json")?f.slice(0,-".json".length):f.endsWith(".live")?
f.slice(0,-".live".length):null;if(m===null||u===null)continue;try{s(m,re(X(u,f)).mtimeMs)}catch{}}for(const f of vn(e)){const m=Tn(e,f,0).firings.at(-1)?.firing;
if(m!==void 0&&m.keys?.worktree===o)s(m.sid,m.at)}return[...a].map(([f,m])=>({id:f,at:m})).sort((f,m)=>m.at-f.at)}function Q(e,o,l){for(const u of en(e,o)){let i;
try{i=Ae(u)}catch{continue}for(const f of i){const m=`${l}.jsonl`;for(const F of[X(u,f,m),X(u,f,"agent-transcripts",l,m),X(u,f,"agent-transcripts",m)]){if(Ee(F)&&
oe(e,o,F))return F}}}for(const u of Mn){const i=Wn(X(Pn(e),u),l);if(i!==null&&oe(e,o,i))return i}const a=Xe(e,o,l);if(a!==null&&oe(e,o,a))return a;const s=Qe(e,
o,l);return s!==null&&oe(e,o,s)?s:null}export{nt as LOCK_BEAT_MS,Ge as STILL_WRITING_MS,Jt as finalize,Q as findTranscript,ot as folderFault,lt as ingestUrlUnavailableBlock,Ke as resolveSessionTargets,
Ve as takeSessionLock};
