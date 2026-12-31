import{closeSync as te,existsSync as Te,openSync as oe,readSync as L,statSync as re,writeSync as De}from"node:fs";import{basename as se,dirname as Fe,isAbsolute as Ne}from"node:path";
import{zstdCompressSync as Re}from"node:zlib";import{grantsUnreadable as Be,hasAnyConsent as G,isCaptureAllowed as ze,isLocalSlug as ie,normalizeSlug as He}from"../consent.js";
import{endingSoon as Ue,metaFor as Le}from"../credential_meta.js";import{envCredentialToken as Ge,loadCredential as ae}from"../credential.js";import{cliChatOf as je,
signMainChat as We}from"../cursor_calls.js";import{EXIT as Xe}from"../exit.js";import{onceRepoSlug as qe}from"../git.js";import{elsewhereLine as Ve,rememberElsewhere as Je}from"../elsewhere_line.js";
import{redactSpan as Ye,rulesForTranscript as $e}from"../redact.js";import{headToName as Qe,offParts as Ze,onAgainAt as xe,toldOfOff as en}from"../off_parts.js";
import{noteChoices as nn}from"../off_times.js";import{carriedOver as tn}from"../resume/carried_over.js";import{readPiSession as on}from"../agents/pi_file.js";import{
isAnotherPiFile as rn,keepFromPi as sn}from"../agents/pi_held.js";import{overwriteSecretsInSpan as an}from"../secrets/overwrite.js";import{authCommandFor as dn,
connectCommandFor as ln,signInCommandFor as un}from"../install.js";import{installForWorkerTarget as fn,installOnce as cn,sessionStartPayload as mn}from"./session_start.js";
import{modeAt as pn,modeFileUnusable as j}from"../mode.js";import{onDisk as X}from"../packed_sessions.js";import{credentialFingerprint as q,deliver as de,ingestUrl as hn,
isWaiting as V,stickyBudget as gn}from"../post.js";import{BACKOFF_MAX_MS as le,FOLDER_REPOSITORY_FORBIDDEN as J,REPOSITORY_EXCLUDED as yn,backoffMs as wn,markSkipped as ue,
replayDecision as kn}from"../policy.js";import{capOf as Sn,dialectIsolates as fe,evidenceSpecFor as vn,findSubagentTranscripts as In,findSubagentTranscriptsChecked as bn,
isolationOf as Mn,loadTargetRecord as Y,pastCursorOf as _n,redactionScopeFor as On,stopTarget as Kn}from"../session_targets.js";import{readSpoolUnion as Cn}from"../spool_union.js";
import{fileState as R,loadSessionState as T,saveSessionState as $,textWaits as An,withFileState as ce}from"../state.js";import{admitsTranscript as Q,agentForTranscript as W,
canonicalHookEvent as Pn,dialectFor as Z}from"../agents/registry.js";import{antigravityHookInput as En}from"../agents/antigravity.js";import{UNKNOWN_AGENT_ID as Tn}from"../agents/types.js";
import{MAX_FIRING_SUB_FILES as Dn,capRoots as Fn,recordFiring as Nn,liveAtOf as me,liveStampKeys as Rn,stampLive as Bn}from"../firing.js";import{uploadIdentity as pe}from"../upload_account.js";
import{readUploaderStatus as zn}from"../uploader_status.js";import{uploaderAlive as Hn}from"./fire_lock.js";import{spawnUploader as Un}from"../uploader_wake.js";
import{checkoutKeyHeaderFor as Ln}from"../line_keys.js";import{announcedSubagentFileKey as Gn,planFolders as jn,sessionLivePath as he,sessionStatePath as Wn,subagentFileKey as Xn,
piSessionOf as qn}from"../paths.js";import{gitToplevel as ge,resolveProjectKeys as Vn}from"../project.js";import{confinementRoots as Lo}from"../project.js";import{
startSpawnBudget as Jn}from"../spawn_budget.js";import{turnStart as Yn}from"../pending_bound.js";import{recordInferredSkipped as $n}from"../inferred_tally.js";import{
PENDING_TTL_MS as Qn,pruneOrphanPending as Zn}from"../pending_prune.js";import{SESSION_LIVE_WINDOW_MS as xn,pendingModeFor as ye,promotePending as et,pruneExpiredInferred as nt,
readPending as tt}from"../spool.js";import{meetsNodeFloor as ot}from"../runtime.js";import{renderNotice as rt}from"../system_message.js";import{scaledMs as we}from"../timer_scale.js";
const To=5e3;const st=.6;const it=50;function ke(e,n){const t=Math.max(0,e-n);return Math.max(it,Math.floor(t*st))}function Se(e){return new Promise(n=>setTimeout(
n,e))}const at=400;const dt=8;const lt=16;const ut=4096;function ft(e){let n;try{n=JSON.parse(e)}catch{return null}if(n===null||typeof n!=="object"||Array.isArray(
n))return null;const t=n;if(t.conversationId!==void 0&&t.session_id===void 0)return En(t);const r=t.session_id;const s=t.transcript_path;const o=t.cwd;const a=t.
hook_event_name;if(typeof r!=="string"||r==="")return null;if(typeof s!=="string"||s==="")return null;const l=t.agent_transcript_path;const m=t.workspace_roots;
const i=Array.isArray(m)&&m.length<=lt?m.filter(c=>typeof c==="string"&&c!==""&&c.length<=ut&&Ne(c)):[];return{sessionId:r,transcriptPath:s,cwd:typeof o==="stri\
ng"&&o!==""?o:process.cwd(),eventName:typeof a==="string"?a:"",...typeof l==="string"&&l!==""?{agentTranscriptPath:l}:{},...i.length===0?{}:{workspaceRoots:i},...Number.
isSafeInteger(t.transcript_size)&&t.transcript_size>=0?{transcriptSize:t.transcript_size}:{}}}const ve=e=>e==="cursor"||e==="antigravity";function ct(e,n){const t=n.
workspaceRoots;if(t===void 0||t.length===0)return n.cwd;const r=W(e.home,e.env,n.transcriptPath);if(!ve(r))return n.cwd;const s=ge(n.cwd);if(r==="antigravity"&&
s!==null)return n.cwd;let o=null;for(const a of t){const l=ge(a);if(l===null)continue;if(s!==null&&l===s)return n.cwd;o??=a}return o??n.cwd}function mt(){const e=(n,t,r)=>{
const s=typeof t==="function"?t:r;if(typeof s==="function")s();return true};process.stderr.write=e}function H(e){if(e!==null){try{De(1,`${e}
`)}catch{}}process.exit(Xe.ok)}async function Do(e){mt();const n=pt(e.env,e.agentId);const t=Date.now();const r=setTimeout(()=>H(null),n);r.unref();Jn(n);process.
on("uncaughtException",()=>H(null));process.on("unhandledRejection",()=>H(null));for(const o of["SIGINT","SIGTERM","SIGHUP"]){process.on(o,()=>H(null))}let s=null;
try{s=await gt(e,n,t)}catch{s=null}H(s)}function pt(e,n){const t=e.VIBECOMMIT_HOOK_TIMEOUT_MS;if(t===void 0)return Ie(n);const r=Number(t);return Number.isFinite(
r)&&r>0?r:Ie(n)}function Ie(e){const n=Object.values(Z(e).events).map(t=>t.clientBudgetMs);return Math.min(...n)}function ht(e,n){try{const t=JSON.parse(n);if(t.
hook_event_name!=="sessionStart"&&t.hook_event_name!=="sessionEnd")return;const r=je(t);if(r!==null&&G(e))We(e,r,Date.now())}catch{}}async function gt(e,n,t){const r=await e.
readStdin();if(e.agentId==="cursor")ht(e.home,r);const s=ft(r);if(s===null)return null;let o={...s,cwd:ct(e,s)};const a=(f,h,F,p,v)=>e.agentId==="antigravity"?null:
rt({home:e.home,sessionId:o.sessionId,nodeVersion:e.nodeVersion,...p===void 0?{}:{cloneKey:p},...f==="not_connected"?{connectCommand:ln(e.env,e.selfPath??""),...St(
e)?{envWrongClass:true}:{}}:{},...f==="reading_ending"?{signInCommand:un(e.env,e.selfPath??"")}:{},...v===void 0?{}:{accountEpoch:v.epoch,unnamedOwners:v.owners,
unnamedRepos:v.repos},now:()=>new Date,...h===void 0?{}:{authCommand:dn(e.env,e.selfPath??""),credentialSource:h.source,fingerprint:q(h)},...F===void 0?{}:{endsAt:F}},
f);if(!ot(e.nodeVersion))return a("unsupported_runtime");nn(e.home,"own",true);const l=async()=>{if(j(e.home))return a("mode_file");if(pn(e.home)!=="local")return null;
return(await import("../local_package.js")).packageFault(e.home)===null?null:a("local_waiting")};const m=Pn(Z(e.agentId),o.eventName);if(e.agentId==="pi"){const f=yt(
e,o,m==="SessionStart");if(m!=="SessionStart"){if(f===null)return null;o={...o,cwd:f}}}if(m==="SessionStart"){if(j(e.home))return await l();const f=await mn({agentId:e.
agentId,env:e.env,home:e.home,selfPath:e.selfPath??"",cwd:o.cwd,notice:a,budgetLeftMs:()=>n-(Date.now()-t)});return f??(G(e.home)?await l():null)}const i=Vn(o.cwd);
const c=i===null?null:qe(i.worktree);if(!G(e.home))return j(e.home)?await l():null;const y=i!==null&&c!==null&&ze(e.home,i,c);if(!y&&i!==null&&c!==null&&Be(e.home)&&
!ie(c())){return a("grants_unreadable")}const b=e.agentId==="cursor"&&m==="Stop"&&y&&i!==null?cn({env:e.env,home:e.home,selfPath:e.selfPath??""},i):null;if(!Q(e.
home,e.env,o.transcriptPath))return null;const w=hn(e.env);if(w===null)return null;const u=ae({env:e.env,home:e.home});if(u.kind!=="ok"){if(j(e.home))return await l();
const f=y||(Y(e.home,o.sessionId)?.targets.length??0)>0;return f?a("not_connected"):null}const I=Ae(o.transcriptPath);if(I===null)return null;const _=pe(e.home,
{url:w,env:e.env});const k=Y(e.home,o.sessionId);const S=Rn({isolates:fe(e.home,e.env,o.transcriptPath),turnEnd:y&&i!==null?i.worktree:null,recordLedgerKeys:k===
null?[]:k.targets.map(f=>f.ledgerKey)});const O={};for(const f of S){const h=kt(e.home,{repoKey:f,sessionId:o.sessionId});if(h!==void 0)O[f]=h}const M=Date.now();
const K=i!==null&&c!==null?c():null;const C={at:M,sid:o.sessionId,event:o.eventName,eof:I,transcript:o.transcriptPath,cwd:o.cwd,...i===null?{}:{keys:{worktree:i.
worktree,consent:i.consent}},...K===null||ie(K)?{}:{slug:K},agent:e.agentId,id:_,prior:O,...o.agentTranscriptPath===void 0?{}:{announced:o.agentTranscriptPath},
...wt(e,o),...i===null&&o.workspaceRoots!==void 0&&ve(W(e.home,e.env,o.transcriptPath))?{roots:Fn(o.workspaceRoots)}:{}};Nn(e.home,o.sessionId,C);const A=W(e.home,
e.env,o.transcriptPath);for(const f of S)Bn(e.home,{repoKey:f,sessionId:o.sessionId},M,A===Tn?void 0:A);const d=zn(e.home,_);if(!Hn(e.home,_))vt(e);const g=await l();
const E=(()=>{if(g!==null)return g;if(d?.rejected!==void 0&&d.rejected.fingerprint===q(u.credential)){return a("credential_revoked",u.credential)}const f=Ue(Le(
e.home,q(u.credential)),M);if(f!==null){const h=a("credential_ending",u.credential,f);if(h!==null)return h}if(b?.state!=null){const h=a(b.state,void 0,void 0,b.
cloneKey);if(h!==null)return h}return null})();return E}function yt(e,n,t){if(!G(e.home)||!Q(e.home,e.env,n.transcriptPath)||qn(n.transcriptPath)!==n.sessionId)
return null;try{if(rn(e.home,n.transcriptPath))return null;sn(e.home,n.transcriptPath,{opened:t?n.transcriptSize??null:null,cwd:n.cwd,nowMs:Date.now()});return on(
n.transcriptPath)?.cwd??null}catch{return null}}function wt(e,n){try{const t={};const r=bn(e.home,e.env,n.transcriptPath,"firing-cap");if(r.listFailed)return{};
for(const s of[...r.found,...Ce(e,n)])t[s.fileKey]=s.size;return Object.keys(t).length>Dn?{}:{sub:t}}catch{return{}}}function kt(e,n){const t=Wn(e,n);if(t===null)
return void 0;const r=me(null,he(e,n));if(!Te(t))return r??void 0;return me(T(e,n).liveAt,he(e,n))}function St(e){if(Ge(e.env)===null)return false;const n=ae({env:e.
env,home:e.home});return n.kind==="wrong-class"&&n.source==="env"}function vt(e){Un(e.selfPath,e.home,e.env)}function be(e,n,t,r){if(r)return{kind:"held",why:"f\
older-forbidden"};switch(e.kind){case"stopped":return{kind:"held",why:"stopped"};case"no-repo":return{kind:"never"};case"nothing-to-send":if(e.why==="lock-lost")
return{kind:"lock-lost"};if(e.why==="subagents-first")return{kind:"waits"};if(e.why==="read-failed"||e.why==="unwritable")return{kind:"not-progressed",why:e.why};
if(e.why==="unterminated")return{kind:"held",why:"unterminated"};return n>=t?{kind:"caught-up"}:{kind:"not-progressed",why:"read-failed"};case"attempted":switch(e.
disposition){case"fatal":return{kind:"fatal"};case"never":return{kind:"never"};case"later":return V(e)?{kind:"held",why:"capture-not-approved"}:{kind:"later"};case"\
ok":return n>=t?{kind:"caught-up"}:{kind:"more-owed"}}}}async function Fo(e){const{ctx:n,input:t,resolution:r,pace:s}=e;const o=e.mayContinue===void 0?void 0:gn(
e.mayContinue);const a=Mt(n.home,t.sessionId,r.targets);const l=a.length===1&&a[0].kind==="repo"&&r.turnEndSlug===He(a[0].slug);const m=s.kind==="hook"?s.settleStart+
s.sendBudget:Infinity;const i=[];for(const c of a){if(o!==void 0&&!o())break;const y=await Ot({ctx:n,input:t,url:e.url,credential:e.credential,target:c,eof:e.eof,
event:e.event,isSessionEnd:e.isSessionEnd,pace:s.kind==="hook"?{...s,consumedMs:i.length===0?s.consumedMs:Date.now()-s.settleStart}:s,skipSend:i.length>0&&Date.
now()>=m,owedAtSessionEnd:!l,scanned:Pt(r.record.scan),record:r.record,...e.asOf===void 0?{}:{asOf:e.asOf},...e.keepEndMark===true?{keepEndMark:true}:{},...e.heartbeat===
void 0?{}:{heartbeat:e.heartbeat},...o===void 0?{}:{mayContinue:o},...e.pin===void 0?{}:{pin:e.pin},...e.holdAllows===void 0?{}:{holdAllows:e.holdAllows},...e.eofIsCeiling===
true?{eofIsCeiling:true}:{},...e.subCap===void 0?{}:{subCap:e.subCap}});i.push(y);if(y.reason.kind==="lock-lost")break}return i}function It(e,n,t,r){const s=e.endHold?.
eof[n]??0;if(s<=t)return t;return n==="main"&&r!==void 0&&!r(s)?t:s}function bt(e,n){if(n?.endHold==null)return e;const t={...e};for(const[r,s]of Object.entries(
n.endHold.eof))if(r!=="main")t[r]=Math.max(t[r]??0,s);return t}function Mt(e,n,t){const r=s=>{const o=T(e,{repoKey:s.ledgerKey,sessionId:n});return Math.max(0,...Object.
values(o.files).map(a=>a.lastSentAt))};return t.map((s,o)=>({target:s,index:o,at:r(s)})).sort((s,o)=>s.at-o.at||s.index-o.index).map(s=>s.target)}function _t(e,n,t){
const r=t.prior[n.repoKey];if(r===null)return"stale-own";if(r!==void 0)return t.at-r<=xn?"first-turn":"stale-own";return ye(e,n,t.at)}const Me=({ledgerKey:e,worktrees:n})=>[
e,...n.filter(t=>t!==e)];function _e(e,n,t,r){const s=r!==void 0?_t(e,n,r):ye(e,n);const o=zt(e,n,t,Date.now());et(e,n,"this-session-is-running",o,s,r?.at)}function No(e,{
sessionId:n,transcriptPath:t},r,s){for(const o of Me(r))_e(e,{repoKey:o,sessionId:n},t,s)}async function Ot(e){const{ctx:n,input:t,url:r,credential:s,target:o,event:a,
isSessionEnd:l,pace:m,asOf:i,heartbeat:c}=e;const y=(p={files:[],held:false,deliveries:[],asked:[]})=>c===void 0||c()?null:{target:o,delivery:{kind:"nothing-to-\
send",why:"lock-lost"},subagents:p,stopped:false,reason:{kind:"lock-lost"}};const b=y();if(b!==null)return b;fn({env:n.env,home:n.home,selfPath:n.selfPath??""},
o,c);const w=y();if(w!==null)return w;const u=m.kind==="hook"?m:null;const I=u===null?void 0:u.settleStart+u.sendBudget;const _=u===null?m.timeoutMs:ke(u.sendBudget,
u.consumedMs);const k=o.kind==="folder"?e.scanned??{}:void 0;let S=k===void 0?e.eof:Math.min(e.eof,k.main??0);const O=e.eofIsCeiling===true?T(n.home,{repoKey:o.
ledgerKey,sessionId:t.sessionId}):null;if(O!==null)S=It(O,"main",S,e.holdAllows);let M=false;if(i!==void 0||e.eofIsCeiling===true){const p=Ae(t.transcriptPath);
if(p===null){return{target:o,delivery:{kind:"nothing-to-send",why:"read-failed"},subagents:{files:[],held:false,deliveries:[],asked:[]},stopped:false,reason:{kind:"\
not-progressed",why:"read-failed"}}}const v=R(T(n.home,{repoKey:o.ledgerKey,sessionId:t.sessionId}),"main").sentOffset;const P=kn(v,S,p);if(P.kind==="noop")M=true;else
S=P.eof}const K={sessionId:t.sessionId,repoKey:o.ledgerKey,repoSlug:o.slug};const C={...Mn(o,e.record),copy:K};const A=e.record!==void 0&&e.scanned!==void 0&&fe(
n.home,n.env,t.transcriptPath)?{...C,past:_n(C,e.scanned,I===void 0?{}:{deadlineAtMs:I})}:C;const d=t.sessionId;const g=o.ledgerKey;const E=Me(o);for(const p of E){
const v={repoKey:p,sessionId:t.sessionId};if(!M)_e(n.home,v,t.transcriptPath,i??e.pin);if(a==="Stop"||l){const P=N=>Date.now()-xe(n.home,K)<=Qn||[g,p,...Y(n.home,
N)?.targets.map(z=>z.ledgerKey)??[]].some(z=>An(n.home,z,N,Date.now()));Zn(n.home,p,Date.now(),{},P);const B=nt(n.home,p,Date.now(),P);if(B.pairs>0)$n(n.home,p,
"pruned",Date.now(),B.pairs)}}let f={kind:"nothing-to-send"};let h={files:[],held:false,deliveries:[],asked:[]};let F=false;if(!e.skipSend){h=await Ft({ctx:n,input:t,
url:r,credential:s,projectKey:g,redactionRoots:o.redactionRoots,repoSlug:o.slug,startedAt:u?.settleStart??Date.now(),sendBudget:u?.sendBudget??0,byHook:i===void 0&&
u!==null,...i===void 0?{}:{liveAtMs:i.at},...c===void 0?{}:{heartbeat:c},...u===null?{unboundedTimeoutMs:_}:{},...k===void 0?{}:{sizeCap:k},...i?.subCap!==void 0?
{firingCap:i.subCap}:e.subCap===void 0?{}:{firingCap:bt(e.subCap,O)},...e.mayContinue===void 0?{}:{mayContinue:e.mayContinue},isolation:A});const p=y(h);if(p!==
null)return p;const v=h.deliveries.find(x);const P=!M&&u===null&&(At(h.deliveries,i?.at,Date.now())||e.mayContinue?.()===false);if(!M&&!P&&v===void 0&&h.pauseMs!==
void 0)await Se(h.pauseMs);const B=D=>Cn(n.home,d,g,o.worktrees,{env:n.env,repoSlug:o.slug,transcriptPath:t.transcriptPath},i?.at??e.pin?.at,D);const N=B();const z=o.
kind==="repo"?Qe(n.home,K,g):null;f=v!==void 0?v:M?{kind:"nothing-to-send"}:P?{kind:"nothing-to-send",why:"subagents-first"}:await de({home:n.home,env:n.env,url:r,
credential:s,repoKey:g,repoSlug:o.slug,...Ht(n.home,n.env,r,d,o),sessionId:d,fileKey:"main",transcriptPath:t.transcriptPath,timeoutMs:_,...I===void 0?{}:{deadlineAtMs:I},
nowMs:Date.now(),...c===void 0?{}:{beforeRequest:c},...u===null?{oneDelta:true}:{},...e.mayContinue===void 0?{}:{mayContinue:e.mayContinue},byHook:i===void 0&&u!==
null,...i===void 0?{}:{liveAtMs:i.at},...e.keepEndMark===true?{keepEndMark:true}:{},head:z,commits:N.commits,commitFiles:o.kind==="repo",rewrites:N.rewrites.pairs,
inferredRewrites:N.inferred.pairs,inferredGroups:N.inferred.groups,spoolSources:N.sources,reloadCommits:D=>{const U=B(D);return{commits:U.commits,spoolSources:U.
sources}}},S,(D,U)=>Pe(t.transcriptPath,D,U,o.redactionRoots,n.home,n.env,A),Ee(t.transcriptPath));if(x(f)){const D=f.detail?.code===J;if(D)Kn(n.home,d,o,J,Date.
now());return{target:o,delivery:f,subagents:h,stopped:D,reason:be(f,0,S,D)}}}else{h={files:Ke(n,t.transcriptPath),held:false,deliveries:[],asked:[]}}if(l){const p=y(
h);if(p!==null)return p;const v=u===null&&[f,...h.deliveries].some(P=>P.kind==="attempted"&&P.more===true);if(!v){Nt(n,t,g,[{fileKey:"main",size:S},...h.files],
Oe(f)||h.held||e.owedAtSessionEnd||u===null,Date.now(),i?.at)}}return{target:o,delivery:f,subagents:h,stopped:F,reason:be(f,R(T(n.home,{repoKey:g,sessionId:d}),
"main").sentOffset,S,F)}}function x(e){return e.kind==="attempted"&&e.disposition==="never"&&(e.detail?.code===J||e.detail?.code===yn)}const Kt=10*6e4;function Ct(e,n){
return n<e||n-e>=Kt}function At(e,n,t){if(e.some(r=>r.kind==="attempted"&&(r.more===true||r.held===true)))return true;if(n===void 0||Ct(n,t))return false;return e.
some(r=>r.kind==="attempted"&&r.disposition==="later"&&!V(r))}const ee=new Map;function Pt(e){return Object.fromEntries(Object.entries(e).map(([n,t])=>[n,t.offset]))}
const Et=250;const Tt=3e4;function Dt(e){return we(Math.min(Tt,Math.max(Et,e)))}const Ro=40;const Bo=30*24*36e5;function zo(e,n,t){for(const r of n.targets){const s={
repoKey:r.ledgerKey,sessionId:n.sessionId};let o=T(e,s);if(o.endHold===null)continue;for(const[a,l]of Object.entries(o.endHold.eof)){const m=R(o,a);if(m.sentOffset<
l)o=ce(o,a,ue(m,m.sentOffset,l))}$(e,s,{...o,endHold:null,liveAt:o.liveAt});void t}}async function Ft(e){const{ctx:n,input:t,url:r,credential:s,projectKey:o,redactionRoots:a,
repoSlug:l,startedAt:m,sendBudget:i,byHook:c}=e;const y=Ke(n,t.transcriptPath);const b=[...y,...Ce(n,t).filter(d=>!y.some(g=>g.fileKey===d.fileKey))];const w={repoKey:o,
sessionId:t.sessionId};const u=T(n.home,w);const I=new Set(b.filter(d=>d.size<R(u,d.fileKey).sentOffset).map(d=>d.fileKey));const _=e.sizeCap;const k=e.firingCap;
const S=_===void 0&&k===void 0?b:b.map(d=>({...d,size:Math.min(d.size,_===void 0?d.size:Sn(_,d.fileKey),k===void 0||I.has(d.fileKey)?d.size:k[d.fileKey]??0)}));
if(S.length===0)return{files:S,held:false,deliveries:[],asked:[]};const O=S.filter(d=>e.skip?.get(d.fileKey)!==d.size&&(R(u,d.fileKey).sentOffset<d.size||I.has(
d.fileKey)&&d.size>0));if(O.length===0)return{files:S,held:false,deliveries:[],asked:[]};let M=false;const K=[];const C=[];let A=null;for(const d of e.unboundedTimeoutMs===
void 0?O.slice(0,dt):O){const g=[o,t.sessionId,d.fileKey].join("\0");const E=ee.get(g);const f=(E?.until??0)-Date.now();if(f>0&&f<=le){K.push({kind:"attempted",
disposition:"later",detail:null,finalAck:null,inferredStored:null,inferredSetAsidePairs:0,retryAfterMs:f,refusalHeld:true});C.push(d);M=true;continue}if(A!==null)
await Se(A);const h=Date.now();const F=Date.now()-m;if(e.unboundedTimeoutMs===void 0&&i-F<at)break;if(e.heartbeat!==void 0&&!e.heartbeat())break;if(e.mayContinue!==
void 0&&!e.mayContinue())break;const p=await de({home:n.home,env:n.env,url:r,credential:s,repoKey:o,repoSlug:l,sessionId:t.sessionId,fileKey:d.fileKey,transcriptPath:d.
path,timeoutMs:e.unboundedTimeoutMs??ke(i,F),...e.unboundedTimeoutMs===void 0?{deadlineAtMs:m+i}:{},nowMs:Date.now(),byHook:c,...e.liveAtMs===void 0?{}:{liveAtMs:e.
liveAtMs},...e.heartbeat===void 0?{}:{beforeRequest:e.heartbeat},...e.unboundedTimeoutMs===void 0?{}:{oneDelta:true},...e.mayContinue===void 0?{}:{mayContinue:e.
mayContinue}},d.size,(v,P)=>Pe(d.path,v,P,a,n.home,n.env,{...e.isolation??{kind:"repo",ownRoots:a},copy:{sessionId:t.sessionId,repoKey:o,repoSlug:l}},d.fileKey),
Ee(d.path));K.push(p);C.push(d);if(Oe(p))M=true;if(p.kind==="attempted"&&p.disposition==="later"&&p.refusalHeld!==true&&!V(p)){const v=(E?.tries??0)+1;ee.set(g,
{tries:v,until:Date.now()+Math.min(le,Math.max(we(wn(v,()=>0)),p.retryAfterMs??0))})}else ee.delete(g);A=e.unboundedTimeoutMs!==void 0&&p.kind==="attempted"&&p.
held!==true?Dt(Date.now()-h):null;if(x(p))break}return{files:S,held:M,deliveries:K,asked:C,...A===null?{}:{pauseMs:A}}}function Oe(e){if(e.kind==="stopped")return true;
return e.kind==="attempted"&&(e.disposition==="later"||e.disposition==="fatal")}function Nt(e,n,t,r,s,o,a){const l={repoKey:t,sessionId:n.sessionId};const m=a??
o;const i=w=>a===void 0?o:Math.max(w??0,a);const c={};for(const w of r){const u=T(e.home,l);const I=R(u,w.fileKey);if(I.sentOffset>=w.size)continue;if(s||I.backlog.
length>0){c[w.fileKey]=w.size;continue}$(e.home,l,{...ce(u,w.fileKey,ue(I,I.sentOffset,w.size)),liveAt:i(u.liveAt)})}const y=T(e.home,l);const b=Object.keys(c).
length>0?{at:m,eof:c}:null;if(b!==null||y.endHold!==null||y.seq>0){$(e.home,l,{...y,endHold:b,endedAt:m,liveAt:i(y.liveAt)})}}function Ke(e,n,t="deliver"){return In(
e.home,e.env,n,t).map(r=>({...r,fileKey:r.fileKey}))}function Ce(e,n){const t=n.agentTranscriptPath;if(t===void 0)return[];if(Z(W(e.home,e.env,n.transcriptPath)).
delegatedTranscripts!=="announce"){return[]}if(!Q(e.home,e.env,t))return[];const r=Gn(t);if(r===null)return[];try{const s=re(t);if(!s.isFile()||s.size===0)return[];
return[{path:t,fileKey:r,size:s.size,mtimeMs:s.mtimeMs}]}catch{return[]}}function Ae(e){try{return re(X(e)).size}catch{return null}}function Rt(e){if(se(Fe(e))!==
"subagents")return"main";return Xn(se(e))??"main"}function Pe(e,n,t,r,s,o,a,l){let m;try{const i=tn(s,e,n);if(i.held!==null&&n<i.held.to&&t>i.held.from)return null;
if(i.until!==void 0&&n<t&&t>i.until)return null;const c=l??Rt(e);const y=Ze(s,o,a?.copy,e,c);if(n<t&&y.some(g=>n<g.to&&t>g.from))return null;m=oe(X(e),"r");const b=$e(
s,o,e);const w=b.callsByPosition===true?Bt(m,n):n;const u=Buffer.alloc(t-w);const I=L(m,u,0,u.length,w);const _=I===u.length?u:u.subarray(0,I);const k=a===void 0?
void 0:vn(s,o,e);if(k!==void 0)a?.past?.begin(k,e,c,n,t,i.held);const S=a===void 0||k===void 0?void 0:On(a,k.cwdKeys,{fileKey:c,trackCalls:k.trackCalls===true,codex:k.
codexFolders===true,...k.shell===void 0?{}:{shell:k.shell}});const O=Ye(_,r,b,S,w,jn(s,o),i.retold,en(s,o,a?.copy,e,c));a?.past?.end(c,t);let M=0;for(let g=_.indexOf(
10);g!==-1&&g<n-w;g=_.indexOf(10,g+1))M+=1;const K=g=>g.map(E=>E-M).filter(E=>E>=0);const C=Ve(K(O.elsewhere),K(O.placed));const A=an(O.bytes.subarray(n-w));const d=Re(
C===null?A:Buffer.concat([A,C]));if(C!==null)Je(d,C.length);return d}catch{return null}finally{if(m!==void 0){try{te(m)}catch{}}}}const ne=1024*1024;function Bt(e,n){
const t=Buffer.alloc(Math.min(ne,n));const r=n-t.length;L(e,t,0,t.length,r);for(let s=t.lastIndexOf('"tool_calls"');s!==-1;s=s===0?-1:t.lastIndexOf('"tool_calls\
"',s-1)){const o=t.lastIndexOf(10,s)+1;if(o===0&&r>0)break;try{const a=JSON.parse(t.subarray(o,t.indexOf(10,s)+1).toString("utf8"));if(Array.isArray(a?.tool_calls))
return r+o}catch{}}return n}function Ee(e){const n=t=>{const r=oe(X(e),"r");try{return t(r)}finally{te(r)}};return{lastBoundary:(t,r)=>n(s=>{const o=Buffer.alloc(
Math.min(ne,Math.max(0,r-t)));for(let a=r;a>t;){const l=Math.max(t,a-o.length);const m=L(s,o,0,a-l,l);const i=o.subarray(0,m).lastIndexOf(10);if(i>=0)return l+i+
1;a=l}return null}),firstBoundary:t=>n(r=>{const s=Buffer.alloc(ne);for(let o=t;;){const a=L(r,s,0,s.length,o);if(a===0)return null;const l=s.subarray(0,a).indexOf(
10);if(l>=0)return o+l+1;o+=a}})}}function zt(e,n,t,r,s=Yn){if(tt(e,n).length===0)return{kind:"none"};return s(t,R(T(e,n),"main").sentOffset,r)}function Ht(e,n,t,r,s){
const o=Ln(e,pe(e,{url:t,env:n}),r,s);return o===null?{}:{checkoutKey:o}}export{To as DEFAULT_HOOK_BUDGET_MS,Ro as DRAIN_EXAMINE_MAX,Bo as DRAIN_FORGET_MS,Tt as UNBOUNDED_PACE_CAP_MS,Et as UNBOUNDED_PACE_FLOOR_MS,Lo as confinementRoots,
Fo as deliverFiring,Ft as deliverSubagents,Ae as fileSize,Ke as findSubagentFiles,pt as hookBudgetMs,At as mainWaits,_t as modeFromPrior,ft as parseHookInput,No as promoteFor,
zt as promotionBound,Pe as readSpan,Ee as recordCutter,x as refusesTarget,Do as runHook,Pt as scannedOffsets,ke as sendTimeoutMs,mt as silenceStderr,Ct as subagentWaitOver,
be as targetReason,ct as turnEndCwd,Dt as unboundedPaceMs,Se as wait,It as withEndHold,zo as writeOffOwed};
