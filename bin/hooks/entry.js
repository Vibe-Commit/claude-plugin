import{closeSync as x,existsSync as Ee,openSync as ee,readSync as z,statSync as ne,writeSync as Te}from"node:fs";import{basename as te,dirname as Fe,isAbsolute as De}from"node:path";
import{zstdCompressSync as Ne}from"node:zlib";import{grantsUnreadable as Re,hasAnyConsent as H,isCaptureAllowed as Be,isLocalSlug as re,normalizeSlug as ze}from"../consent.js";
import{endingSoon as He,metaFor as Ue}from"../credential_meta.js";import{envCredentialToken as Le,loadCredential as oe}from"../credential.js";import{cliChatOf as je,
signMainChat as Ge}from"../cursor_calls.js";import{EXIT as We}from"../exit.js";import{headRef as Xe,onceRepoSlug as qe}from"../git.js";import{elsewhereLine as Ve,
rememberElsewhere as Je}from"../elsewhere_line.js";import{redactSpan as Ye,rulesForTranscript as $e}from"../redact.js";import{carriedOver as Qe}from"../resume/carried_over.js";
import{readPiSession as Ze}from"../agents/pi_file.js";import{isAnotherPiFile as xe,keepFromPi as en}from"../agents/pi_held.js";import{overwriteSecretsInSpan as nn}from"../secrets/overwrite.js";
import{authCommandFor as tn,connectCommandFor as rn,signInCommandFor as on}from"../install.js";import{installForWorkerTarget as sn,installOnce as an,sessionStartPayload as dn}from"./session_start.js";
import{modeAt as ln,modeFileUnusable as U}from"../mode.js";import{onDisk as j}from"../packed_sessions.js";import{credentialFingerprint as G,deliver as ie,ingestUrl as un,
isWaiting as W,stickyBudget as fn}from"../post.js";import{BACKOFF_MAX_MS as se,FOLDER_REPOSITORY_FORBIDDEN as X,REPOSITORY_EXCLUDED as cn,backoffMs as mn,markSkipped as ae,
replayDecision as pn}from"../policy.js";import{capOf as hn,dialectIsolates as de,evidenceSpecFor as gn,findSubagentTranscripts as yn,findSubagentTranscriptsChecked as wn,
isolationOf as kn,loadTargetRecord as q,pastCursorOf as Sn,redactionScopeFor as vn,stopTarget as bn}from"../session_targets.js";import{readSpoolUnion as le}from"../spool_union.js";
import{fileState as N,loadSessionState as D,saveSessionState as V,textWaits as In,withFileState as ue}from"../state.js";import{admitsTranscript as J,agentForTranscript as L,
canonicalHookEvent as Mn,dialectFor as Y}from"../agents/registry.js";import{antigravityHookInput as _n}from"../agents/antigravity.js";import{UNKNOWN_AGENT_ID as On}from"../agents/types.js";
import{MAX_FIRING_SUB_FILES as Kn,capRoots as Cn,recordFiring as An,liveAtOf as fe,liveStampKeys as Pn,stampLive as En}from"../firing.js";import{uploadIdentity as ce}from"../upload_account.js";
import{readUploaderStatus as Tn}from"../uploader_status.js";import{uploaderAlive as Fn}from"./fire_lock.js";import{spawnUploader as Dn}from"../uploader_wake.js";
import{checkoutKeyHeaderFor as Nn}from"../line_keys.js";import{announcedSubagentFileKey as Rn,planFolders as Bn,sessionLivePath as me,sessionStatePath as zn,subagentFileKey as Hn,
piSessionOf as Un}from"../paths.js";import{gitToplevel as pe,resolveProjectKeys as Ln}from"../project.js";import{confinementRoots as Er}from"../project.js";import{
startSpawnBudget as jn}from"../spawn_budget.js";import{turnStart as Gn}from"../pending_bound.js";import{recordInferredSkipped as Wn}from"../inferred_tally.js";import{
pruneOrphanPending as Xn}from"../pending_prune.js";import{SESSION_LIVE_WINDOW_MS as qn,pendingModeFor as he,promotePending as Vn,pruneExpiredInferred as Jn,readPending as Yn}from"../spool.js";
import{meetsNodeFloor as $n}from"../runtime.js";import{renderNotice as Qn}from"../system_message.js";import{scaledMs as ge}from"../timer_scale.js";const br=5e3;
const Zn=.6;const xn=50;function ye(e,n){const t=Math.max(0,e-n);return Math.max(xn,Math.floor(t*Zn))}function we(e){return new Promise(n=>setTimeout(n,e))}const et=400;
const nt=8;const tt=16;const rt=4096;function ot(e){let n;try{n=JSON.parse(e)}catch{return null}if(n===null||typeof n!=="object"||Array.isArray(n))return null;const t=n;
if(t.conversationId!==void 0&&t.session_id===void 0)return _n(t);const o=t.session_id;const i=t.transcript_path;const r=t.cwd;const a=t.hook_event_name;if(typeof o!==
"string"||o==="")return null;if(typeof i!=="string"||i==="")return null;const u=t.agent_transcript_path;const f=t.workspace_roots;const s=Array.isArray(f)&&f.length<=
tt?f.filter(m=>typeof m==="string"&&m!==""&&m.length<=rt&&De(m)):[];return{sessionId:o,transcriptPath:i,cwd:typeof r==="string"&&r!==""?r:process.cwd(),eventName:typeof a===
"string"?a:"",...typeof u==="string"&&u!==""?{agentTranscriptPath:u}:{},...s.length===0?{}:{workspaceRoots:s},...Number.isSafeInteger(t.transcript_size)&&t.transcript_size>=
0?{transcriptSize:t.transcript_size}:{}}}const ke=e=>e==="cursor"||e==="antigravity";function it(e,n){const t=n.workspaceRoots;if(t===void 0||t.length===0)return n.
cwd;const o=L(e.home,e.env,n.transcriptPath);if(!ke(o))return n.cwd;const i=pe(n.cwd);if(o==="antigravity"&&i!==null)return n.cwd;let r=null;for(const a of t){const u=pe(
a);if(u===null)continue;if(i!==null&&u===i)return n.cwd;r??=a}return r??n.cwd}function st(){const e=(n,t,o)=>{const i=typeof t==="function"?t:o;if(typeof i==="f\
unction")i();return true};process.stderr.write=e}function R(e){if(e!==null){try{Te(1,`${e}
`)}catch{}}process.exit(We.ok)}async function Ir(e){st();const n=at(e.env,e.agentId);const t=Date.now();const o=setTimeout(()=>R(null),n);o.unref();jn(n);process.
on("uncaughtException",()=>R(null));process.on("unhandledRejection",()=>R(null));for(const r of["SIGINT","SIGTERM","SIGHUP"]){process.on(r,()=>R(null))}let i=null;
try{i=await lt(e,n,t)}catch{i=null}R(i)}function at(e,n){const t=e.VIBECOMMIT_HOOK_TIMEOUT_MS;if(t===void 0)return Se(n);const o=Number(t);return Number.isFinite(
o)&&o>0?o:Se(n)}function Se(e){const n=Object.values(Y(e).events).map(t=>t.clientBudgetMs);return Math.min(...n)}function dt(e,n){try{const t=JSON.parse(n);if(t.
hook_event_name!=="sessionStart"&&t.hook_event_name!=="sessionEnd")return;const o=je(t);if(o!==null&&H(e))Ge(e,o,Date.now())}catch{}}async function lt(e,n,t){const o=await e.
readStdin();if(e.agentId==="cursor")dt(e.home,o);const i=ot(o);if(i===null)return null;let r={...i,cwd:it(e,i)};const a=(l,I,y,g,k)=>e.agentId==="antigravity"?null:
Qn({home:e.home,sessionId:r.sessionId,nodeVersion:e.nodeVersion,...g===void 0?{}:{cloneKey:g},...l==="not_connected"?{connectCommand:rn(e.env,e.selfPath??""),...mt(
e)?{envWrongClass:true}:{}}:{},...l==="reading_ending"?{signInCommand:on(e.env,e.selfPath??"")}:{},...k===void 0?{}:{accountEpoch:k.epoch,unnamedOwners:k.owners,
unnamedRepos:k.repos},now:()=>new Date,...I===void 0?{}:{authCommand:tn(e.env,e.selfPath??""),credentialSource:I.source,fingerprint:G(I)},...y===void 0?{}:{endsAt:y}},
l);if(!$n(e.nodeVersion))return a("unsupported_runtime");const u=async()=>{if(U(e.home))return a("mode_file");if(ln(e.home)!=="local")return null;return(await import("../local_package.js")).
packageFault(e.home)===null?null:a("local_waiting")};const f=Mn(Y(e.agentId),r.eventName);if(e.agentId==="pi"){const l=ut(e,r,f==="SessionStart");if(f!=="Sessio\
nStart"){if(l===null)return null;r={...r,cwd:l}}}if(f==="SessionStart"){if(U(e.home))return await u();const l=await dn({agentId:e.agentId,env:e.env,home:e.home,
selfPath:e.selfPath??"",cwd:r.cwd,notice:a,budgetLeftMs:()=>n-(Date.now()-t)});return l??(H(e.home)?await u():null)}const s=Ln(r.cwd);const m=s===null?null:qe(s.
worktree);if(!H(e.home))return U(e.home)?await u():null;const p=s!==null&&m!==null&&Be(e.home,s,m);if(!p&&s!==null&&m!==null&&Re(e.home)&&!re(m())){return a("gr\
ants_unreadable")}const S=e.agentId==="cursor"&&f==="Stop"&&p&&s!==null?an({env:e.env,home:e.home,selfPath:e.selfPath??""},s):null;if(!J(e.home,e.env,r.transcriptPath))
return null;const v=un(e.env);if(v===null)return null;const c=oe({env:e.env,home:e.home});if(c.kind!=="ok"){if(U(e.home))return await u();const l=p||(q(e.home,r.
sessionId)?.targets.length??0)>0;return l?a("not_connected"):null}const h=Ke(r.transcriptPath);if(h===null)return null;const O=ce(e.home,{url:v,env:e.env});const A=q(
e.home,r.sessionId);const w=Pn({isolates:de(e.home,e.env,r.transcriptPath),turnEnd:p&&s!==null?s.worktree:null,recordLedgerKeys:A===null?[]:A.targets.map(l=>l.ledgerKey)});
const P={};for(const l of w){const I=ct(e.home,{repoKey:l,sessionId:r.sessionId});if(I!==void 0)P[l]=I}const M=Date.now();const _=s!==null&&m!==null?m():null;const T={
at:M,sid:r.sessionId,event:r.eventName,eof:h,transcript:r.transcriptPath,cwd:r.cwd,...s===null?{}:{keys:{worktree:s.worktree,consent:s.consent}},..._===null||re(
_)?{}:{slug:_},agent:e.agentId,id:O,prior:P,...r.agentTranscriptPath===void 0?{}:{announced:r.agentTranscriptPath},...ft(e,r),...s===null&&r.workspaceRoots!==void 0&&
ke(L(e.home,e.env,r.transcriptPath))?{roots:Cn(r.workspaceRoots)}:{}};An(e.home,r.sessionId,T);const b=L(e.home,e.env,r.transcriptPath);for(const l of w)En(e.home,
{repoKey:l,sessionId:r.sessionId},M,b===On?void 0:b);const d=Tn(e.home,O);if(!Fn(e.home,O))pt(e);const K=await u();const C=(()=>{if(K!==null)return K;if(d?.rejected!==
void 0&&d.rejected.fingerprint===G(c.credential)){return a("credential_revoked",c.credential)}const l=He(Ue(e.home,G(c.credential)),M);if(l!==null){const I=a("c\
redential_ending",c.credential,l);if(I!==null)return I}if(S?.state!=null){const I=a(S.state,void 0,void 0,S.cloneKey);if(I!==null)return I}return null})();return C}
function ut(e,n,t){if(!H(e.home)||!J(e.home,e.env,n.transcriptPath)||Un(n.transcriptPath)!==n.sessionId)return null;try{if(xe(e.home,n.transcriptPath))return null;
en(e.home,n.transcriptPath,{opened:t?n.transcriptSize??null:null,cwd:n.cwd,nowMs:Date.now()});return Ze(n.transcriptPath)?.cwd??null}catch{return null}}function ft(e,n){
try{const t={};const o=wn(e.home,e.env,n.transcriptPath,"firing-cap");if(o.listFailed)return{};for(const i of[...o.found,...Oe(e,n)])t[i.fileKey]=i.size;return Object.
keys(t).length>Kn?{}:{sub:t}}catch{return{}}}function ct(e,n){const t=zn(e,n);if(t===null)return void 0;const o=fe(null,me(e,n));if(!Ee(t))return o??void 0;return fe(
D(e,n).liveAt,me(e,n))}function mt(e){if(Le(e.env)===null)return false;const n=oe({env:e.env,home:e.home});return n.kind==="wrong-class"&&n.source==="env"}function pt(e){
Dn(e.selfPath,e.home,e.env)}function ve(e,n,t,o){if(o)return{kind:"held",why:"folder-forbidden"};switch(e.kind){case"stopped":return{kind:"held",why:"stopped"};case"\
no-repo":return{kind:"never"};case"nothing-to-send":if(e.why==="lock-lost")return{kind:"lock-lost"};if(e.why==="subagents-first")return{kind:"waits"};if(e.why===
"read-failed"||e.why==="unwritable")return{kind:"not-progressed",why:e.why};if(e.why==="unterminated")return{kind:"held",why:"unterminated"};return n>=t?{kind:"\
caught-up"}:{kind:"not-progressed",why:"read-failed"};case"attempted":switch(e.disposition){case"fatal":return{kind:"fatal"};case"never":return{kind:"never"};case"\
later":return W(e)?{kind:"held",why:"capture-not-approved"}:{kind:"later"};case"ok":return n>=t?{kind:"caught-up"}:{kind:"more-owed"}}}}async function Mr(e){const{
ctx:n,input:t,resolution:o,pace:i}=e;const r=e.mayContinue===void 0?void 0:fn(e.mayContinue);const a=yt(n.home,t.sessionId,o.targets);const u=a.length===1&&a[0].
kind==="repo"&&o.turnEndSlug===ze(a[0].slug);const f=i.kind==="hook"?i.settleStart+i.sendBudget:Infinity;const s=[];for(const m of a){if(r!==void 0&&!r())break;
const p=await kt({ctx:n,input:t,url:e.url,credential:e.credential,target:m,eof:e.eof,event:e.event,isSessionEnd:e.isSessionEnd,pace:i.kind==="hook"?{...i,consumedMs:s.
length===0?i.consumedMs:Date.now()-i.settleStart}:i,skipSend:s.length>0&&Date.now()>=f,owedAtSessionEnd:!u,scanned:It(o.record.scan),record:o.record,...e.asOf===
void 0?{}:{asOf:e.asOf},...e.keepEndMark===true?{keepEndMark:true}:{},...e.heartbeat===void 0?{}:{heartbeat:e.heartbeat},...r===void 0?{}:{mayContinue:r},...e.pin===
void 0?{}:{pin:e.pin},...e.holdAllows===void 0?{}:{holdAllows:e.holdAllows},...e.eofIsCeiling===true?{eofIsCeiling:true}:{},...e.subCap===void 0?{}:{subCap:e.subCap}});
s.push(p);if(p.reason.kind==="lock-lost")break}return s}function ht(e,n,t,o){const i=e.endHold?.eof[n]??0;if(i<=t)return t;return n==="main"&&o!==void 0&&!o(i)?
t:i}function gt(e,n){if(n?.endHold==null)return e;const t={...e};for(const[o,i]of Object.entries(n.endHold.eof))if(o!=="main")t[o]=Math.max(t[o]??0,i);return t}
function yt(e,n,t){const o=i=>{const r=D(e,{repoKey:i.ledgerKey,sessionId:n});return Math.max(0,...Object.values(r.files).map(a=>a.lastSentAt))};return t.map((i,r)=>({
target:i,index:r,at:o(i)})).sort((i,r)=>i.at-r.at||i.index-r.index).map(i=>i.target)}function wt(e,n,t){const o=t.prior[n.repoKey];if(o===null)return"stale-own";
if(o!==void 0)return t.at-o<=qn?"first-turn":"stale-own";return he(e,n,t.at)}const be=({ledgerKey:e,worktrees:n})=>[e,...n.filter(t=>t!==e)];function Ie(e,n,t,o){
const i=o!==void 0?wt(e,n,o):he(e,n);const r=Et(e,n,t,Date.now());Vn(e,n,"this-session-is-running",r,i,o?.at)}function _r(e,{sessionId:n,transcriptPath:t},o,i){
for(const r of be(o))Ie(e,{repoKey:r,sessionId:n},t,i)}async function kt(e){const{ctx:n,input:t,url:o,credential:i,target:r,event:a,isSessionEnd:u,pace:f,asOf:s,
heartbeat:m}=e;const p=(y={files:[],held:false,deliveries:[],asked:[]})=>m===void 0||m()?null:{target:r,delivery:{kind:"nothing-to-send",why:"lock-lost"},subagents:y,
stopped:false,reason:{kind:"lock-lost"}};const S=p();if(S!==null)return S;sn({env:n.env,home:n.home,selfPath:n.selfPath??""},r,m);const v=p();if(v!==null)return v;
const c=f.kind==="hook"?f:null;const h=c===null?void 0:c.settleStart+c.sendBudget;const O=c===null?f.timeoutMs:ye(c.sendBudget,c.consumedMs);const A=r.kind==="f\
older"?e.scanned??{}:void 0;let w=A===void 0?e.eof:Math.min(e.eof,A.main??0);const P=e.eofIsCeiling===true?D(n.home,{repoKey:r.ledgerKey,sessionId:t.sessionId}):
null;if(P!==null)w=ht(P,"main",w,e.holdAllows);let M=false;if(s!==void 0||e.eofIsCeiling===true){const y=Ke(t.transcriptPath);if(y===null){return{target:r,delivery:{
kind:"nothing-to-send",why:"read-failed"},subagents:{files:[],held:false,deliveries:[],asked:[]},stopped:false,reason:{kind:"not-progressed",why:"read-failed"}}}
const g=N(D(n.home,{repoKey:r.ledgerKey,sessionId:t.sessionId}),"main").sentOffset;const k=pn(g,w,y);if(k.kind==="noop")M=true;else w=k.eof}const _=kn(r,e.record);
const T=e.record!==void 0&&e.scanned!==void 0&&de(n.home,n.env,t.transcriptPath)?{..._,past:Sn(_,e.scanned,h===void 0?{}:{deadlineAtMs:h})}:_;const b=t.sessionId;
const d=r.ledgerKey;const K=be(r);for(const y of K){const g={repoKey:y,sessionId:t.sessionId};if(!M)Ie(n.home,g,t.transcriptPath,s??e.pin);if(a==="Stop"||u){const k=B=>[
d,y,...q(n.home,B)?.targets.map(E=>E.ledgerKey)??[]].some(E=>In(n.home,E,B,Date.now()));Xn(n.home,y,Date.now(),{},k);const F=Jn(n.home,y,Date.now(),k);if(F.pairs>
0)Wn(n.home,y,"pruned",Date.now(),F.pairs)}}let C={kind:"nothing-to-send"};let l={files:[],held:false,deliveries:[],asked:[]};let I=false;if(!e.skipSend){l=await Kt(
{ctx:n,input:t,url:o,credential:i,projectKey:d,redactionRoots:r.redactionRoots,repoSlug:r.slug,startedAt:c?.settleStart??Date.now(),sendBudget:c?.sendBudget??0,
byHook:s===void 0&&c!==null,...s===void 0?{}:{liveAtMs:s.at},...m===void 0?{}:{heartbeat:m},...c===null?{unboundedTimeoutMs:O}:{},...A===void 0?{}:{sizeCap:A},...s?.
subCap!==void 0?{firingCap:s.subCap}:e.subCap===void 0?{}:{firingCap:gt(e.subCap,P)},...e.mayContinue===void 0?{}:{mayContinue:e.mayContinue},isolation:T});const y=p(
l);if(y!==null)return y;const g=l.deliveries.find($);const k=!M&&c===null&&(bt(l.deliveries,s?.at,Date.now())||e.mayContinue?.()===false);if(!M&&!k&&g===void 0&&
l.pauseMs!==void 0)await we(l.pauseMs);const F=le(n.home,b,d,r.worktrees,s?.at??e.pin?.at);const B=r.kind==="repo"?Xe(d):null;C=g!==void 0?g:M?{kind:"nothing-to\
-send"}:k?{kind:"nothing-to-send",why:"subagents-first"}:await ie({home:n.home,env:n.env,url:o,credential:i,repoKey:d,repoSlug:r.slug,...Tt(n.home,n.env,o,b,r),
sessionId:b,fileKey:"main",transcriptPath:t.transcriptPath,timeoutMs:O,...h===void 0?{}:{deadlineAtMs:h},nowMs:Date.now(),...m===void 0?{}:{beforeRequest:m},...c===
null?{oneDelta:true}:{},...e.mayContinue===void 0?{}:{mayContinue:e.mayContinue},byHook:s===void 0&&c!==null,...s===void 0?{}:{liveAtMs:s.at},...e.keepEndMark===
true?{keepEndMark:true}:{},head:B,commits:F.commits,commitFiles:r.kind==="repo",rewrites:F.rewrites.pairs,inferredRewrites:F.inferred.pairs,inferredGroups:F.inferred.
groups,spoolSources:F.sources,reloadCommits:()=>{const E=le(n.home,b,d,r.worktrees,s?.at??e.pin?.at);return{commits:E.commits,spoolSources:E.sources}}},w,(E,Pe)=>Ce(
t.transcriptPath,E,Pe,r.redactionRoots,n.home,n.env,T),Ae(t.transcriptPath));if($(C)){const E=C.detail?.code===X;if(E)bn(n.home,b,r,X,Date.now());return{target:r,
delivery:C,subagents:l,stopped:E,reason:ve(C,0,w,E)}}}else{l={files:_e(n,t.transcriptPath),held:false,deliveries:[],asked:[]}}if(u){const y=p(l);if(y!==null)return y;
const g=c===null&&[C,...l.deliveries].some(k=>k.kind==="attempted"&&k.more===true);if(!g){Ct(n,t,d,[{fileKey:"main",size:w},...l.files],Me(C)||l.held||e.owedAtSessionEnd||
c===null,Date.now(),s?.at)}}return{target:r,delivery:C,subagents:l,stopped:I,reason:ve(C,N(D(n.home,{repoKey:d,sessionId:b}),"main").sentOffset,w,I)}}function $(e){
return e.kind==="attempted"&&e.disposition==="never"&&(e.detail?.code===X||e.detail?.code===cn)}const St=10*6e4;function vt(e,n){return n<e||n-e>=St}function bt(e,n,t){
if(e.some(o=>o.kind==="attempted"&&(o.more===true||o.held===true)))return true;if(n===void 0||vt(n,t))return false;return e.some(o=>o.kind==="attempted"&&o.disposition===
"later"&&!W(o))}const Q=new Map;function It(e){return Object.fromEntries(Object.entries(e).map(([n,t])=>[n,t.offset]))}const Mt=250;const _t=3e4;function Ot(e){
return ge(Math.min(_t,Math.max(Mt,e)))}const Or=40;const Kr=30*24*36e5;function Cr(e,n,t){for(const o of n.targets){const i={repoKey:o.ledgerKey,sessionId:n.sessionId};
let r=D(e,i);if(r.endHold===null)continue;for(const[a,u]of Object.entries(r.endHold.eof)){const f=N(r,a);if(f.sentOffset<u)r=ue(r,a,ae(f,f.sentOffset,u))}V(e,i,
{...r,endHold:null,liveAt:r.liveAt});void t}}async function Kt(e){const{ctx:n,input:t,url:o,credential:i,projectKey:r,redactionRoots:a,repoSlug:u,startedAt:f,sendBudget:s,
byHook:m}=e;const p=_e(n,t.transcriptPath);const S=[...p,...Oe(n,t).filter(d=>!p.some(K=>K.fileKey===d.fileKey))];const v={repoKey:r,sessionId:t.sessionId};const c=D(
n.home,v);const h=new Set(S.filter(d=>d.size<N(c,d.fileKey).sentOffset).map(d=>d.fileKey));const O=e.sizeCap;const A=e.firingCap;const w=O===void 0&&A===void 0?
S:S.map(d=>({...d,size:Math.min(d.size,O===void 0?d.size:hn(O,d.fileKey),A===void 0||h.has(d.fileKey)?d.size:A[d.fileKey]??0)}));if(w.length===0)return{files:w,
held:false,deliveries:[],asked:[]};const P=w.filter(d=>e.skip?.get(d.fileKey)!==d.size&&(N(c,d.fileKey).sentOffset<d.size||h.has(d.fileKey)&&d.size>0));if(P.length===
0)return{files:w,held:false,deliveries:[],asked:[]};let M=false;const _=[];const T=[];let b=null;for(const d of e.unboundedTimeoutMs===void 0?P.slice(0,nt):P){const K=[
r,t.sessionId,d.fileKey].join("\0");const C=Q.get(K);const l=(C?.until??0)-Date.now();if(l>0&&l<=se){_.push({kind:"attempted",disposition:"later",detail:null,finalAck:null,
inferredStored:null,inferredSetAsidePairs:0,retryAfterMs:l,refusalHeld:true});T.push(d);M=true;continue}if(b!==null)await we(b);const I=Date.now();const y=Date.
now()-f;if(e.unboundedTimeoutMs===void 0&&s-y<et)break;if(e.heartbeat!==void 0&&!e.heartbeat())break;if(e.mayContinue!==void 0&&!e.mayContinue())break;const g=await ie(
{home:n.home,env:n.env,url:o,credential:i,repoKey:r,repoSlug:u,sessionId:t.sessionId,fileKey:d.fileKey,transcriptPath:d.path,timeoutMs:e.unboundedTimeoutMs??ye(
s,y),...e.unboundedTimeoutMs===void 0?{deadlineAtMs:f+s}:{},nowMs:Date.now(),byHook:m,...e.liveAtMs===void 0?{}:{liveAtMs:e.liveAtMs},...e.heartbeat===void 0?{}:
{beforeRequest:e.heartbeat},...e.unboundedTimeoutMs===void 0?{}:{oneDelta:true},...e.mayContinue===void 0?{}:{mayContinue:e.mayContinue}},d.size,(k,F)=>Ce(d.path,
k,F,a,n.home,n.env,e.isolation??{kind:"repo",ownRoots:a},d.fileKey),Ae(d.path));_.push(g);T.push(d);if(Me(g))M=true;if(g.kind==="attempted"&&g.disposition==="la\
ter"&&g.refusalHeld!==true&&!W(g)){const k=(C?.tries??0)+1;Q.set(K,{tries:k,until:Date.now()+Math.min(se,Math.max(ge(mn(k,()=>0)),g.retryAfterMs??0))})}else Q.delete(
K);b=e.unboundedTimeoutMs!==void 0&&g.kind==="attempted"&&g.held!==true?Ot(Date.now()-I):null;if($(g))break}return{files:w,held:M,deliveries:_,asked:T,...b===null?
{}:{pauseMs:b}}}function Me(e){if(e.kind==="stopped")return true;return e.kind==="attempted"&&(e.disposition==="later"||e.disposition==="fatal")}function Ct(e,n,t,o,i,r,a){
const u={repoKey:t,sessionId:n.sessionId};const f=a??r;const s=v=>a===void 0?r:Math.max(v??0,a);const m={};for(const v of o){const c=D(e.home,u);const h=N(c,v.fileKey);
if(h.sentOffset>=v.size)continue;if(i||h.backlog.length>0){m[v.fileKey]=v.size;continue}V(e.home,u,{...ue(c,v.fileKey,ae(h,h.sentOffset,v.size)),liveAt:s(c.liveAt)})}
const p=D(e.home,u);const S=Object.keys(m).length>0?{at:f,eof:m}:null;if(S!==null||p.endHold!==null||p.seq>0){V(e.home,u,{...p,endHold:S,endedAt:f,liveAt:s(p.liveAt)})}}
function _e(e,n,t="deliver"){return yn(e.home,e.env,n,t).map(o=>({...o,fileKey:o.fileKey}))}function Oe(e,n){const t=n.agentTranscriptPath;if(t===void 0)return[];
if(Y(L(e.home,e.env,n.transcriptPath)).delegatedTranscripts!=="announce"){return[]}if(!J(e.home,e.env,t))return[];const o=Rn(t);if(o===null)return[];try{const i=ne(
t);if(!i.isFile()||i.size===0)return[];return[{path:t,fileKey:o,size:i.size,mtimeMs:i.mtimeMs}]}catch{return[]}}function Ke(e){try{return ne(j(e)).size}catch{return null}}
function At(e){if(te(Fe(e))!=="subagents")return"main";return Hn(te(e))??"main"}function Ce(e,n,t,o,i,r,a,u){let f;try{const s=Qe(i,e,n);if(s.held!==null&&n<s.held.
to&&t>s.held.from)return null;if(s.until!==void 0&&n<t&&t>s.until)return null;f=ee(j(e),"r");const m=$e(i,r,e);const p=m.callsByPosition===true?Pt(f,n):n;const S=Buffer.
alloc(t-p);const v=z(f,S,0,S.length,p);const c=v===S.length?S:S.subarray(0,v);const h=a===void 0?void 0:gn(i,r,e);const O=u??At(e);if(h!==void 0)a?.past?.begin(
h,e,O,n,t,s.held);const A=a===void 0||h===void 0?void 0:vn(a,h.cwdKeys,{fileKey:O,trackCalls:h.trackCalls===true,codex:h.codexFolders===true,...h.shell===void 0?
{}:{shell:h.shell}});const w=Ye(c,o,m,A,p,Bn(i,r),s.retold);a?.past?.end(O,t);let P=0;for(let d=c.indexOf(10);d!==-1&&d<n-p;d=c.indexOf(10,d+1))P+=1;const M=d=>d.
map(K=>K-P).filter(K=>K>=0);const _=Ve(M(w.elsewhere),M(w.placed));const T=nn(w.bytes.subarray(n-p));const b=Ne(_===null?T:Buffer.concat([T,_]));if(_!==null)Je(
b,_.length);return b}catch{return null}finally{if(f!==void 0){try{x(f)}catch{}}}}const Z=1024*1024;function Pt(e,n){const t=Buffer.alloc(Math.min(Z,n));const o=n-
t.length;z(e,t,0,t.length,o);for(let i=t.lastIndexOf('"tool_calls"');i!==-1;i=i===0?-1:t.lastIndexOf('"tool_calls"',i-1)){const r=t.lastIndexOf(10,i)+1;if(r===0&&
o>0)break;try{const a=JSON.parse(t.subarray(r,t.indexOf(10,i)+1).toString("utf8"));if(Array.isArray(a?.tool_calls))return o+r}catch{}}return n}function Ae(e){const n=t=>{
const o=ee(j(e),"r");try{return t(o)}finally{x(o)}};return{lastBoundary:(t,o)=>n(i=>{const r=Buffer.alloc(Math.min(Z,Math.max(0,o-t)));for(let a=o;a>t;){const u=Math.
max(t,a-r.length);const f=z(i,r,0,a-u,u);const s=r.subarray(0,f).lastIndexOf(10);if(s>=0)return u+s+1;a=u}return null}),firstBoundary:t=>n(o=>{const i=Buffer.alloc(
Z);for(let r=t;;){const a=z(o,i,0,i.length,r);if(a===0)return null;const u=i.subarray(0,a).indexOf(10);if(u>=0)return r+u+1;r+=a}})}}function Et(e,n,t,o,i=Gn){if(Yn(
e,n).length===0)return{kind:"none"};return i(t,N(D(e,n),"main").sentOffset,o)}function Tt(e,n,t,o,i){const r=Nn(e,ce(e,{url:t,env:n}),o,i);return r===null?{}:{checkoutKey:r}}export{br as DEFAULT_HOOK_BUDGET_MS,Or as DRAIN_EXAMINE_MAX,Kr as DRAIN_FORGET_MS,_t as UNBOUNDED_PACE_CAP_MS,Mt as UNBOUNDED_PACE_FLOOR_MS,Er as confinementRoots,
Mr as deliverFiring,Kt as deliverSubagents,Ke as fileSize,_e as findSubagentFiles,at as hookBudgetMs,bt as mainWaits,wt as modeFromPrior,ot as parseHookInput,_r as promoteFor,
Et as promotionBound,Ce as readSpan,Ae as recordCutter,$ as refusesTarget,Ir as runHook,It as scannedOffsets,ye as sendTimeoutMs,st as silenceStderr,vt as subagentWaitOver,
ve as targetReason,it as turnEndCwd,Ot as unboundedPaceMs,we as wait,ht as withEndHold,Cr as writeOffOwed};
