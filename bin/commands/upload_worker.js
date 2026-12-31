import{existsSync as ge}from"node:fs";import{writeFileAtomic as _e}from"../atomic_write.js";import{outboxStamp as Se,purgeCloudQueue as xe,purgeExpired as ye,purgeObservedExpired as ve}from"../commit_outbox.js";
import{isErased as Te}from"../erased_list.js";import{loadCredential as Ae}from"../credential.js";import{isOffThere as Oe,refreshAccountGrants as Ee}from"../hooks/session_grants.js";
import{HELD_ASK_MS as Le,heldListIsDue as Fe,heldNames as ie,isHeld as se}from"../holds.js";import{normalizeSlug as Pe,readAccountState as N}from"../consent.js";
import{pruneWanted as Re,wantedNow as Ue}from"../line_keys.js";import{clearLeftUnpacked as Ce}from"../packed_sessions.js";import{commitUploadStep as De,sendableEntries as Ie}from"../commit_upload.js";
import{drainIdleStep as qe}from"../drain.js";import{firingLogSize as We,firingSessions as le,firingStamp as D,readCursor as je,readFirings as ze}from"../firing.js";
import{unboundedPaceMs as Be}from"../hooks/entry.js";import{claimUploader as Ke,UPLOADER_BEAT_MS as Ne}from"../hooks/fire_lock.js";import{uploadIdentity as $e}from"../upload_account.js";
import{rootDir as He,uploaderStatusPath as Ge}from"../paths.js";import{BACKOFF_FIRST_MS as Ve,BACKOFF_MAX_MS as $,backoffMs as H}from"../policy.js";import{isStoppedForDelete as Ye,
looksAtLocal as Qe,modeAt as I,modeChanged as Xe,readMode as Je}from"../mode.js";import{ingestUrl as Ze}from"../post.js";import{scaledMs as q,setTimerScaleFromEnv as er}from"../timer_scale.js";
import{moveOwedOutbox as rr}from"../to_local.js";import{replayStep as tr,REQUEST_TIMEOUT_MS as de}from"../replay.js";const ce=25;const nr=30*6e4;const or=60*6e4;
const ar=1e3;const ir=6e4;const ue=20;const sr=5*60*1e3;const lr=15e3;const dr=e=>new Promise(t=>{setTimeout(t,e)});function fe(e,t,s){return Math.min($,Math.max(
H(e,s),t??0))}function G(e,t,s){return Math.min($,Math.max(q(H(e,s)),t??0))}function O(e){return Be(e)}function cr(e){switch(e.kind){case"more":case"threw":return true;case"\
later":return e.held===void 0||e.requested===true;case"fatal":return e.why==="rejected";case"done":return e.class==="delivered"||(e.class==="held"||e.class==="w\
ritten-off")&&e.requested===true;default:return false}}function ur(e,t){return ze(e.home,t,je(e.home,t).offset).firings.some(s=>s.firing.id===e.identity&&!Te(e.
home,s.firing.sid))}async function fr(e){const t=e.now??Date.now;const s=e.sleep??dr;const S=e.random??Math.random;const me=e.noProgressMs??nr;const he=e.totalMs??
or;const E=Ze(e.env);if(E===null)return"no-url";const p=$e(e.home,{url:E,env:e.env});const W={home:e.home,env:e.env,nodeVersion:e.nodeVersion,identity:p,url:E,requestTimeoutMs:e.
requestTimeoutMs??de,...e.selfPath===void 0?{}:{selfPath:e.selfPath}};const k=t();rr(e.home);ye(e.home,k);ve(e.home,k);if(I(e.home)==="local"&&!Qe(e.home))xe(e.
home,k);Ce(e.home);let x=k;const u={};const y=[];let v;const h=new Map;const M=new Map;const pe={bytes:0};let b=0;let T=0;let V=null;let Y=true;let j=false;let Q=null;
let L=0;let F=[];const P=new Map;const X=()=>ie(e.home).filter(i=>se(e.home,i,t()));const J={home:e.home,env:e.env,identity:p,url:E,...e.requestTimeoutMs===void 0?
{}:{requestTimeoutMs:e.requestTimeoutMs},now:t};const A=new Map;const R=new Map;let g=null;const Z=()=>{const i=Se(e.home,p);const a=t();if(g!==null&&g.stamp===
i&&a-g.at<ir&&a>=g.at)return g.repos;const d=new Set(Ie(J).map(o=>o.repo));g={stamp:i,at:a,repos:d};return d};const Me=()=>Z().size>0;const ee=()=>{if(Me())return true;
const i=D(e.home);if(i!==null&&i===Q)return false;e.onWalk?.("owes");const a=le(e.home).some(d=>ur(W,d));Q=a?null:i;return a};const re=async i=>{const a=Ae({env:e.
env,home:e.home});if(a.kind!=="ok")return;const d={timeoutMs:Math.min(lr,e.requestTimeoutMs??de),held:i};await Ee({env:e.env,home:e.home,credential:a.credential,
patient:d,...e.fetch===void 0?{}:{fetch:e.fetch},now:()=>new Date(t())})};const m=(i,a)=>{const d={v:1,pid:process.pid,startedAt:k,heartbeatAt:t(),state:i,...a===
void 0?{}:{exit:a},counts:u,outcomes:y,...v===void 0?{}:{rejected:v}};try{_e(Ge(e.home,p),`${JSON.stringify(d)}
`,384)}catch{}};const l=(i,a,d)=>{u[a]=(u[a]??0)+1;y.push({at:t(),class:a,elapsedMs:d,session:i});if(y.length>ue)y.splice(0,y.length-ue)};for(;;){const i=Ke(e.home,
p);if(i===null)return"not-claimed";let a=false;const d=setInterval(()=>{if(!i.refresh())a=true},Ne);d.unref();let o=null;try{m("running");while(o===null){if(a){
o="lock-lost";break}if(Xe(e.home)||Ye(e.home)){o="mode-changed";break}if(h.size+A.size+b>0&&I(e.home)==="local"&&(await import("../local_package.js")).packageGone(
e.home)){o="no-progress";break}if(t()-k>=he){o="total";break}if(t()-x>=me){o="no-progress";break}if(Fe(N(e.home),t()))await re(true);const te=ie(e.home);const ne=X();
if(F.some(r=>!ne.includes(r))){for(const r of[h,M,A,R])r.clear();T=0}F=ne;let f=false;let c=te.length>0&&N(e.home).stale;let U=false;const z=D(e.home);const B=j&&
!Y&&z!==null&&z===V;j=false;if(!B)e.onWalk?.("firings");const we=D(e.home,true);const oe=B?[]:le(e.home);if(te.length>0)oe.reverse();for(const r of oe){const _=We(
e.home,r);if((M.get(r)??0)>t()&&(P.get(r)??_)===_){c=true;continue}P.delete(r);let n;try{n=await tr(W,r)}catch{l(r,"escaped",0);continue}switch(n.kind){case"idl\
e":case"foreign":continue;case"busy":c=true;continue;case"newer":U=true;continue;case"done":if(n.class==="delivered")v=void 0;l(r,`done:${n.class}`,n.elapsedMs);
if(n.roots!==void 0)u[n.roots==="recovered"?"recovered_from_roots":"roots_no_repo"]=(u[n.roots==="recovered"?"recovered_from_roots":"roots_no_repo"]??0)+1;h.delete(
r);M.delete(r);f=true;x=t();break;case"more":l(r,n.held===true?"held":n.skippedOnly===true?"more:written-off":"more",n.elapsedMs);h.delete(r);f=true;x=t();break;case"\
later":{if(n.refusalHeld===true){M.set(r,t()+(n.retryAfterMs??0));l(r,"later",n.elapsedMs);c=true;break}c=true;const w=(n.held??[]).map(Pe);const ke=w.length===
0?[]:X();if(w.length>0&&w.every(be=>ke.includes(be))){F=[...new Set([...F,...w])];P.set(r,_);M.set(r,t()+q(Le));l(r,"held",n.elapsedMs);break}const ae=(h.get(r)??
0)+1;h.set(r,ae);M.set(r,t()+G(ae,n.retryAfterMs,S));l(r,n.held===void 0?"later":"held",n.elapsedMs);break}case"threw":l(r,`threw:${n.class}`,n.elapsedMs);if(n.
class==="cursor-unwritable"){const w=(h.get(r)??0)+1;h.set(r,w);M.set(r,t()+q(fe(w,void 0,S)));c=true}else{f=true}break;case"fatal":if(n.why==="rejected"&&n.fingerprint!==
void 0)v={at:t(),fingerprint:n.fingerprint};l(r,`fatal:${n.why}`,n.elapsedMs);o="fatal";break;case"lost":l(r,"lock-lost",0);o="lock-lost";break}m("running");if(o!==
null)break;await s(cr(n)?O("elapsedMs"in n?n.elapsedMs:0):ce);if(a)break;if((P.has(r)||n.kind==="more"&&n.held===true)&&D(e.home,true)!==we){f=true;break}}if(o!==
null)break;if(L===0||t()-L>=sr||t()<L){L=t();try{Re(e.home,p);if(Ue(e.home,p).length>0||Oe(e.home,N(e.home)))await re(false)}catch{}}const K=new Set([...R].filter(
([,r])=>r>t()).map(([r])=>r));const C=Z();for(const r of C)if(se(e.home,r,t()))K.add(r);if(C.size>0&&[...C].every(r=>K.has(r))){c=true}else if(C.size>0){const r=await De(
{...J,holdRepos:K});switch(r.kind){case"idle":break;case"delivered":case"dropped":l("outbox",`outbox:${r.kind}`,r.elapsedMs);if(r.kind==="dropped")u.outbox_dropped=
(u.outbox_dropped??0)+r.count;if(r.kind==="delivered"){if(r.rejected>0)u.outbox_rejected=(u.outbox_rejected??0)+r.rejected;if(r.tagsDropped>0)u.outbox_tags_dropped=
(u.outbox_tags_dropped??0)+r.tagsDropped}A.delete(r.repo);R.delete(r.repo);f=true;x=t();m("running");await s(O(r.elapsedMs));break;case"later":if(r.repo!==void 0){
const _=(A.get(r.repo)??0)+1;A.set(r.repo,_);R.set(r.repo,t()+G(_,r.retryAfterMs,S))}l("outbox","outbox:later",r.elapsedMs);c=true;m("running");break;case"fatal":
if(r.why==="rejected"&&r.fingerprint!==void 0)v={at:t(),fingerprint:r.fingerprint};l("outbox",`fatal:${r.why}`,r.elapsedMs);o="fatal";break}if(o!==null)break}if(!B){
V=z;Y=c||U}if(U){o="newer-firing";break}if(!f&&!U){if(T>t()){c=true}else{const r=await qe(W,pe,t);switch(r.kind){case"delivered":l("drain",r.wroteOff===true?"dr\
ain:written-off":"drain:delivered",r.elapsedMs);b=0;f=true;x=t();m("running");await s(O(r.elapsedMs));break;case"later":b+=1;T=t()+G(b,r.retryAfterMs,S);l("drai\
n","drain:later",r.elapsedMs);c=true;m("running");break;case"held":b+=1;T=t()+q(fe(b,void 0,S));l("drain","drain:held",r.elapsedMs);c=true;m("running");await s(
O(r.elapsedMs));break;case"fatal":l("drain","drain:fatal",r.elapsedMs);o="fatal";break;case"scanned":f=true;j=true;await s(ce);break;case"refused":l("drain","dr\
ain:refused",r.elapsedMs);f=true;m("running");await s(O(r.elapsedMs));break;case"idle":if(r.waitMs!==void 0){T=t()+r.waitMs;c=true}break}if(o!==null)break}}if(!f){
if(!c&&!ee()){o="idle";break}await s(ar)}}m("exited",o??"idle");e.beforeRelease?.()}finally{clearInterval(d);i.release()}if(o==="idle"&&ee()){continue}return o??
"idle"}}async function Dr(e,t,s=process.argv[1]??""){if(I(t)==="local"&&!ge(He(t)))return 0;try{er(e);if(I(t)==="cloud"&&Je(t).kind==="ok")(await import("./upload_history.js")).
startMove({home:t,env:e,selfPath:s});await fr({home:t,env:e,nodeVersion:process.versions.node,selfPath:s})}catch{}return 0}export{Ve as BACKOFF_FIRST_MS,$ as BACKOFF_MAX_MS,ar as IDLE_POLL_MS,nr as NO_PROGRESS_MS,or as TOTAL_MS,ce as YIELD_MS,H as backoffMs,O as paceMs,fr as runUploadWorker,
Dr as runUploadWorkerMain,G as scaledWaitAfterLaterMs,fe as waitAfterLaterMs};
