import{closeSession as Q,closeSpecOf as J}from"./close_session.js";import{loadCredential as Z}from"./credential.js";import{noteCredentialExpiry as ee}from"./credential_meta.js";
import{isErased as te}from"./erased_list.js";import{advanced as ne,readCursor as U,readFirings as C,shouldSkip as re,stampLive as ie,threw as L,writeCursor as E}from"./firing.js";
import{admitsTranscript as se,agentForTranscript as x,canonicalHookEvent as oe,dialectFor as _}from"./agents/registry.js";import{SEAL_GROWTH_MAX_BYTES as de,UNKNOWN_AGENT_ID as le}from"./agents/types.js";
import{DEFAULT_HOOK_BUDGET_MS as ae,deliverFiring as ue,fileSize as j,promoteFor as ce,scannedOffsets as fe,subagentWaitOver as pe,turnEndCwd as me,wait as z}from"./hooks/entry.js";
import{claimSessionWriter as he}from"./hooks/fire_lock.js";import{closeSync as ke,openSync as ye,readSync as we}from"node:fs";import{antigravityFinished as ve}from"./agents/antigravity.js";
import{SESSION_END_EVENT as W,settleDelayMs as Me,settledSize as Ae}from"./hooks/session_end.js";import{isOlder as ge}from"./locals_first.js";import{wasLocalOnce as be}from"./mode.js";
import{onDisk as Se}from"./packed_sessions.js";import{credentialFingerprint as Oe,isWaiting as N}from"./post.js";import{sessionFileStem as G}from"./paths.js";import{
promptBegins as Ee}from"./pending_bound.js";import{CommitListBusyError as xe,LockLostError as Ce,dialectIsolates as Ie,resolveTargets as Te}from"./session_targets.js";
import{fileState as _e,gapsOf as Ne,loadSessionState as He}from"./state.js";import{gitToplevel as Fe}from"./project.js";import{isOwnRest as Pe,timesOf as qe}from"./typed_prompts.js";
import{isRecordedCredential as Ke,otherAccountOf as Re,uploadIdentity as Be}from"./upload_account.js";const H=12e4;const V=15e3;const De=4*V;function Ue(e,t){return Be(
e.home,{url:e.url,env:e.env})===e.identity&&Ke(e.home,t)}function At(e,t){const i=C(e.home,G(t),0).firings.at(-1)?.firing;return i===void 0?null:Re(e.home,e,i.id)}
async function gt(e,t){const i=C(e.home,t,U(e.home,t).offset);if(i.firings.length===0)return i.blockedByNewer?{kind:"newer"}:{kind:"idle"};if(te(e.home,i.firings[0].
firing.sid))return{kind:"idle"};const u=await he(e.home,i.firings[0].firing.sid,{staleAfterMs:De,deadlineAtMs:0,wait:z});if(u===null)return{kind:"busy"};const o=setInterval(
()=>u.refresh(),V);o.unref();try{return await $(e,t,u,true)}finally{clearInterval(o);u.release()}}const I="cursor-unwritable";async function $(e,t,i,u){const o=Date.
now();const d=()=>Date.now()-o;const p=U(e.home,t);const r=C(e.home,t,p.offset);const k=r.firings[0];if(k===void 0)return r.blockedByNewer?{kind:"newer"}:{kind:"\
idle"};let a=p;const A=n=>Ne(e.home,{repoKey:n,sessionId:k.firing.sid});const M=n=>{const l=a.gaps??{};const h=n.filter(f=>l[f.ledgerKey]===void 0);if(h.length===
0)return"saved";const y={...a,gaps:{...l,...Object.fromEntries(h.map(f=>[f.ledgerKey,A(f.ledgerKey)]))}};if(!i.refresh())return"lock-lost";if(!E(e.home,t,y))return"\
unwritable";a=y;return"saved"};const g={ended:()=>a.closed??[],reopen:n=>{const l=a.closed??[];if(!l.some(h=>n.includes(h))||!i.refresh())return;a={...a,closed:l.
filter(h=>!n.includes(h))};E(e.home,t,a)},remember:n=>{if(n.length===0||!i.refresh())return;const l={...a,closed:[...new Set([...a.closed??[],...n])]};if(E(e.home,
t,l))a=l}};const v=(n,l={})=>{const h=l.refused===true||Object.entries(a.gaps??{}).some(([f,b])=>A(f)>b);const y=l.requested===true||h&&n==="delivered";if(!i.refresh())
return{kind:"lost"};return E(e.home,t,ne(a,k.end))?{kind:"done",class:h?"written-off":n,elapsedMs:d(),...y?{requested:true}:{},...l.roots===void 0?{}:{roots:l.roots}}:
{kind:"threw",class:I,elapsedMs:d()}};if(k.firing.id!==e.identity){return r.firings.some(n=>n.firing.id===e.identity)?v("skipped-other-identity"):{kind:"foreign"}}
if(re(p))return v("skipped-throws");let c;try{c=await Le(e,k,()=>i.refresh(),M,r.firings.length===1,u?t:null,g)}catch(n){if(n instanceof xe)return{kind:"later",
elapsedMs:d()};if(n instanceof Ce)return{kind:"lost"};if(!i.refresh())return{kind:"lost"};E(e.home,t,L(a));return{kind:"threw",class:n instanceof Error?n.name:"\
non-error",elapsedMs:d()}}e.beforeCursorWrite?.();switch(c.kind){case"done":return v(c.class,c);case"more":return{kind:"more",elapsedMs:d(),...c.skippedOnly===true?
{skippedOnly:true}:{},...c.held===true?{held:true}:{}};case"later":return{kind:"later",elapsedMs:d(),...c.retryAfterMs===void 0?{}:{retryAfterMs:c.retryAfterMs},
...c.refusalHeld===true?{refusalHeld:true}:{},...c.held===void 0?{}:{held:c.held},...c.requested===true?{requested:true}:{}};case"fatal":return{kind:"fatal",why:c.
why,elapsedMs:d(),...c.fingerprint===void 0?{}:{fingerprint:c.fingerprint}};case"lost":return{kind:"lost"};case"threw":if(c.class===I)return{kind:"threw",class:I,
elapsedMs:d()};if(!i.refresh())return{kind:"lost"};E(e.home,t,L(a));return{kind:"threw",class:c.class,elapsedMs:d()}}}async function Le(e,t,i,u,o,d,p){const r=t.
firing;if(!se(e.home,e.env,r.transcript))return{kind:"done",class:"unadmitted"};const k={env:e.env,home:e.home,nodeVersion:e.nodeVersion,...e.selfPath===void 0?
{}:{selfPath:e.selfPath},agentId:r.agent,readStdin:()=>Promise.resolve("")};const a=r.keys===void 0&&r.roots!==void 0?me({home:e.home,env:e.env},{cwd:r.cwd,transcriptPath:r.
transcript,workspaceRoots:r.roots}):r.cwd;const A={sessionId:r.sid,transcriptPath:r.transcript,cwd:a,eventName:r.event,...r.announced===void 0?{}:{agentTranscriptPath:r.
announced}};const M=oe(_(r.agent),r.event);const g=M==="Stop"&&o&&_(x(e.home,e.env,r.transcript)).id==="antigravity"&&ve(r.transcript);const v=g?W:M;const c=v===
W;const n=ge(e.home,r.at);let l=c&&o;let h=r.eof;if(l){const s=await Ae(()=>j(r.transcript),z,Me(e.env,ae));if(s===null)return{kind:"threw",class:"transcript-un\
readable"};if(Ee(r.transcript,r.eof,s)||n&&!Pe(r.transcript,r.eof,s,r.at,qe(e.home,e.env,r.transcript)))l=false;else h=Math.max(h,s)}const y=Z({env:e.env,home:e.
home});if(y.kind!=="ok")return{kind:"fatal",why:"no-credential"};if(!Ue(e,y.credential))return{kind:"fatal",why:"account-changed"};let f=Te({home:e.home,env:e.env,
sessionId:r.sid,transcriptPath:r.transcript,turnEndCwd:a,mode:c?"end":"turn",nowMs:Date.now(),heartbeat:i,...l?{}:{scanLimit:r.eof},...Xe(r)});const b=r.keys===
void 0&&r.roots!==void 0?a!==r.cwd&&f.targets.length>0?"recovered":"unresolved":void 0;if(f.targets.length===0){return{kind:"done",class:r.keys!==void 0&&r.slug===
void 0?"undeliverable":"nothing-granted",...b===void 0?{}:{roots:b}}}if(b==="recovered"){const s=Fe(a);if(s!==null&&f.targets.some(m=>m.kind==="repo"&&(m.ledgerKey===
s||m.worktrees.includes(s)))){const m=x(e.home,e.env,r.transcript);ie(e.home,{repoKey:s,sessionId:r.sid},r.at,m===le?void 0:m)}}const F=u(f.record.targets);if(F===
"lock-lost")return{kind:"lost"};if(F==="unwritable")return{kind:"threw",class:I};const P=s=>{if(!o)return{kind:"done",class:"held"};if(f.gotFurther)return{kind:"\
more",held:true};return f.record.unlisted===void 0?s:{...s,held:[]}};let T=null;if(be(e.home)){const{localPartFirst:s}=await import("./history_first.js");const m=await s(
{home:e.home,env:e.env,url:e.url,credential:y.credential,sessionId:r.sid,transcript:r.transcript,targets:f.targets,agent:x(e.home,e.env,r.transcript),timeoutMs:e.
requestTimeoutMs??H,heartbeat:i,hook:{at:r.at,event:M,main:r.eof,rest:h,sub:r.sub}});const B=m?.kind==="later"&&m.held===true;const D=({ledgerKey:S})=>B||m?.kind===
"some"&&(m.waits.has(S)||m.held.has(S));for(const S of f.targets)if(D(S))ce(e.home,A,S,{at:r.at,prior:r.prior});if(m?.kind==="some"){f={...f,targets:f.targets.filter(
S=>!D(S))};if(f.targets.length===0)return{kind:"done",class:"noop",...b===void 0?{}:{roots:b}};T=m.only?.sub??null}else if(B){return P({kind:"later",held:f.targets.
map(({slug:S})=>S)})}else if(m?.kind==="lost")return m;else if(m!==null)return{kind:"later",...m.retryAfterMs===void 0?{}:{retryAfterMs:m.retryAfterMs}}}const O=await ue(
{ctx:k,input:A,url:e.url,credential:y.credential,resolution:f,eof:h,event:v,isSessionEnd:c,pace:{kind:"unbounded",timeoutMs:e.requestTimeoutMs??H},asOf:{at:r.at,
prior:r.prior,...T!==null?{subCap:T}:l||r.sub===void 0?{}:{subCap:r.sub}},heartbeat:i});const q=Oe(y.credential);$e(e,q,O);p.reopen(O.filter(s=>s.delivery.kind===
"attempted").map(s=>s.target.ledgerKey));const w=Ye(O,!o&&pe(r.at,Date.now()));if(w.kind==="later"&&w.held!==void 0)return P(w);const K=O.flatMap(s=>[s.delivery,
...s.subagents.deliveries]).some(s=>s.kind==="attempted"&&s.disposition==="never");const R=s=>s.kind==="done"?{...s,...b===void 0?{}:{roots:b},...K?{refused:K}:
{}}:s;if(w.kind==="done"&&d!==null&&l&&(w.class==="delivered"||w.class==="noop")){const s=await Y({cfg:e,stem:d,read:t,results:O,resolution:f,credential:y.credential,
cwd:a,heartbeat:i,closes:p});if(s!==null)return R(s)}if(w.kind==="later"&&w.refusalHeld===true&&d!==null&&l){const s=await Y({cfg:e,stem:d,read:t,results:O,resolution:f,
credential:y.credential,cwd:a,heartbeat:i,closes:p,waiting:true});if(s!==null&&s.kind!=="done"&&!(s.kind==="later"&&s.refusalHeld===true))return s;if(s?.kind===
"later")return{...w,retryAfterMs:Math.min(w.retryAfterMs??0,s.retryAfterMs??0)}}return w.kind==="fatal"&&w.why==="rejected"?{...w,fingerprint:q}:R(w)}function je(e,t,i){
if(i<t)return null;if(i===t)return Buffer.alloc(0);const u=Math.min(i-t,de+1);let o=null;try{o=ye(Se(e),"r");const d=Buffer.alloc(u);let p=0;while(p<u){const r=we(
o,d,p,u-p,t+p);if(r<=0)break;p+=r}return p===u?d:null}catch{return null}finally{if(o!==null){try{ke(o)}catch{}}}}function X(e){const t=e.flatMap(i=>i.kind==="at\
tempted"&&i.refusalHeld===true?[i.retryAfterMs??0]:[]);return t.length===0?null:Math.min(...t)}function ze(e){return"delivery"in e?X([e.delivery]):null}function We(e){
switch(e.kind){case"sealed":case"already":case"unacknowledged":return{kind:"sealed"};case"lock-lost":return{kind:"lost"};case"paused":return null;case"refused":
return{kind:"later",...e.delivery.kind==="attempted"&&e.delivery.retryAfterMs!==void 0?{retryAfterMs:e.delivery.retryAfterMs}:{}};case"subagents-held":{const t=e.
delivery;if(t.kind==="stopped"||t.kind==="attempted"&&t.disposition==="fatal")return{kind:"fatal",why:"rejected"};if(N(t))return null;return{kind:"later",...t.kind===
"attempted"&&t.retryAfterMs!==void 0?{retryAfterMs:t.retryAfterMs}:{}}}case"not-delivered":{const t=e.delivery;if(t.kind==="attempted"){if(t.disposition==="late\
r")return N(t)?null:{kind:"later",...t.retryAfterMs===void 0?{}:{retryAfterMs:t.retryAfterMs}};if(t.disposition==="fatal")return{kind:"fatal",why:"rejected"};return null}
if(t.kind==="nothing-to-send"&&(t.why==="read-failed"||t.why==="unwritable"))return{kind:"threw",class:`seal:${t.why}`};if(t.kind==="nothing-to-send"&&t.why==="\
lock-lost")return{kind:"lost"};return null}default:return null}}function Ge(e,t,i,u){const o=je(t,i,u);return o!==null&&_(x(e.home,e.env,t)).growthAllowsSeal(o)}
async function Ve(e){const{cfg:t,target:i,resolution:u}=e;const o=fe(u.record.scan);const d=J(i,o,{record:u.record,isolates:Ie(t.home,t.env,e.transcript),capRepos:false});
const p=_e(He(t.home,{repoKey:i.ledgerKey,sessionId:e.sessionId}),"main").sentOffset;const r=d.sizeCap===void 0?e.size:Math.max(p,Math.min(e.size,d.sizeCap.main??
0));const k=x(t.home,t.env,e.transcript);return Q({home:t.home,env:t.env,nodeVersion:t.nodeVersion,agentId:k==="unknown"?e.agent:k,cwd:e.cwd,url:t.url,credential:e.
credential,projectKey:d.projectKey,redactionRoots:d.redactionRoots,repoSlug:d.repoSlug,sessionId:e.sessionId,transcriptPath:e.transcript,eof:r,seal:true,allowNeverCaptured:e.
allowNeverCaptured,worktrees:d.worktrees,...d.sizeCap===void 0?{}:{sizeCap:d.sizeCap},...d.isolation===void 0?{}:{isolation:d.isolation},asOfAt:e.at,requestTimeoutMs:t.
requestTimeoutMs??H,byWorker:true,heartbeat:e.heartbeat,...e.mayContinue===void 0?{}:{mayContinue:e.mayContinue}})}async function Y(e){const{cfg:t,stem:i,read:u,
results:o,resolution:d,credential:p,cwd:r,heartbeat:k}=e;const a=u.firing;const A=o.filter(l=>l.reason.kind==="caught-up");if(A.length===0)return null;const M=j(
a.transcript);if(M===null)return null;const g=C(t.home,i,u.end);if(g.firings.length>0||g.blockedByNewer)return null;if(!Ge(t,a.transcript,a.eof,M))return null;let v=false;
let c;const n=[];for(const{target:l}of A){if(e.closes.ended().includes(l.ledgerKey))continue;const h=await Ve({cfg:t,target:l,resolution:d,sessionId:a.sid,transcript:a.
transcript,size:M,at:a.at,cwd:r,agent:a.agent,credential:p,allowNeverCaptured:false,heartbeat:k});const y=ze(h);if(y!==null){c=Math.min(c??Infinity,y);continue}
const f=We(h);if(f!==null&&f.kind!=="sealed"){e.closes.remember(n);return f}n.push(l.ledgerKey);if(f!==null)v=true}if(c!==void 0||e.waiting===true)e.closes.remember(
n);if(c!==void 0)return{kind:"later",retryAfterMs:c,refusalHeld:true};return v?{kind:"done",class:"delivered",requested:true}:null}function $e(e,t,i){try{const u=[
...i.map(o=>o.delivery),...i.flatMap(o=>o.subagents.deliveries)].find(o=>o.kind==="attempted"&&o.disposition==="ok"&&o.credentialExpires!=null);if(u!==void 0&&u.
kind==="attempted"&&u.credentialExpires!=null){ee(e.home,e.env,t,u.credentialExpires,new Date)}}catch{}}function Xe(e){if(e.keys===void 0||e.slug===void 0)return{};
const t=e.slug;return{known:{keys:{worktree:e.keys.worktree,consent:e.keys.consent},slugOf:()=>t}}}function Ye(e,t=false){const i=e.map(n=>n.reason.kind);if(i.includes(
"lock-lost"))return{kind:"lost"};const u=t&&!i.includes("waits");const o=e.flatMap(n=>n.subagents.deliveries).filter(n=>!(u&&n.kind==="attempted"&&n.disposition===
"later"));if(o.some(n=>n.kind==="nothing-to-send"&&n.why==="lock-lost"))return{kind:"lost"};const d=o.some(n=>n.kind==="attempted"&&n.disposition==="fatal");if(i.
includes("fatal")||d)return{kind:"fatal",why:"rejected"};const p=[...e.map(n=>n.delivery),...o];if(e.length>0&&e.every(n=>[n.delivery,...n.subagents.deliveries].
some(l=>l.kind==="attempted"&&l.held===true))){return{kind:"later",held:e.map(n=>n.target.slug),...p.some(n=>n.kind==="attempted"&&n.asked===true)?{requested:true}:
{}}}const r=p.some(n=>n.kind==="attempted"&&n.disposition==="later"&&n.refusalHeld!==true&&!N(n));const k=X(p);const a=i.includes("more-owed")||p.some(n=>n.kind===
"attempted"&&n.more===true);const A=p.some(n=>n.kind==="attempted"&&n.disposition==="ok")?{kind:"more"}:{kind:"more",skippedOnly:true};if(!r&&k!==null)return a?
A:{kind:"later",retryAfterMs:k,refusalHeld:true};if(r){const n=p.flatMap(l=>l.kind==="attempted"&&l.disposition==="later"&&l.refusalHeld!==true&&l.retryAfterMs!==
void 0?[l.retryAfterMs]:[]);return n.length===0?{kind:"later"}:{kind:"later",retryAfterMs:Math.max(...n)}}const M=p.find(n=>n.kind==="attempted"&&n.stuck!==void 0);
if(M?.kind==="attempted")return{kind:"threw",class:`not-progressed:${M.stuck}`};if(a)return A;const g=e.find(n=>n.reason.kind==="not-progressed");if(g!==void 0)
return{kind:"threw",class:`not-progressed:${g.reason.why}`};const v=o.find(n=>n.kind==="nothing-to-send"&&(n.why==="read-failed"||n.why==="unwritable"));if(v!==
void 0&&v.kind==="nothing-to-send")return{kind:"threw",class:`not-progressed:sub-${v.why}`};const c=p.some(n=>n.kind==="attempted"&&n.held!==true);if(i.length>0&&
i.every(n=>n==="held"))return{kind:"done",class:"held",...c?{requested:true}:{}};if(!c)return{kind:"done",class:"noop"};return{kind:"done",class:"delivered"}}const Qe=1e5;
async function bt(e,t,i){const u=G(t);for(let o=0;o<Qe;o+=1){const d=await $(e,u,i,false);switch(d.kind){case"idle":case"foreign":return{kind:"clean",steps:o};case"\
done":case"more":continue;default:return{kind:"stopped",step:d}}}return{kind:"stopped",step:{kind:"threw",class:"replay-bound",elapsedMs:0}}}export{H as REQUEST_TIMEOUT_MS,V as SESSION_BEAT_MS,De as SESSION_LOCK_STALE_MS,Ve as closeForSeal,Ye as foldResults,ze as refusalHoldOf,X as refusalHolds,bt as replayAllUnderLock,
gt as replayStep,Ge as sealGuardAllows,We as sealOutcome,Ue as servesThisAccount,At as waitsForAccount};
