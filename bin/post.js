import{createHash as _e}from"node:crypto";import{agentForTranscript as ve,dialectFor as Ke}from"./agents/registry.js";import{earlyCarry as Te,lastRecordTimeMs as Oe,
splitConsume as Le}from"./commit_carry.js";import{COMMITS_POS_HEADER as ae,commitPositionSlots as Ce}from"./commit_pos.js";import{UNKNOWN_AGENT_ID as Ne}from"./agents/types.js";
import{noteGrantEpoch as De,recordRefused as Pe}from"./consent.js";import{isHeld as Fe,noteRefusal as He,noteTaken as qe,REPOSITORY_NOT_GRANTED as fe}from"./holds.js";
import{loadCredential as Ue}from"./credential.js";import{isErased as ue}from"./erased_list.js";import{headerSafe as me,sessionIdSafe as Ge}from"./header_safety.js";
import{modeAt as Be}from"./mode.js";import{waitsForLocal as je}from"./locals_first.js";import{standingNow as ze}from"./session_targets.js";import{isRecordedCredential as Xe}from"./upload_account.js";
import{recordInferredSkipped as Ve}from"./inferred_tally.js";import{COMMIT_FILES_HEADER as ce,planTrailer as We}from"./commit_files.js";import{BACKOFF_MAX_MS as Ye,
REFUSAL_TRIES as pe,REPOSITORY_EXCLUDED as $e,backoffMs as Je,classify as Qe,deltaLimits as Ze,heldPast as xe,isUnprovenRefusal as en,markDelivered as nn,markHeld as B,
markSkipped as he,nextRefusal as rn,nextSpan as tn,planChunk as on,refusalOf as sn,refusalWaitMs as dn,resolveCaps as ye,splitPoint as ke}from"./policy.js";import{
carriedOver as ln,heldAfter as ge}from"./resume/carried_over.js";import{claimPiFile as an}from"./agents/pi_held.js";import{readPiSession as fn}from"./agents/pi_file.js";
import{piSessionOf as un}from"./paths.js";import{deltaOf as mn,ELSEWHERE_HEADER as cn,elsewhereLengthOf as pn}from"./elsewhere_line.js";import{scaledMs as hn}from"./timer_scale.js";
import{fileState as j,isStopped as yn,loadSessionState as X,saveSessionState as D,withFileState as O}from"./state.js";import{INFERRED_SET_ASIDE_AFTER as kn,dropInferredGroups as gn,
dropRewrites as wn,settleSpooledLines as Sn,dropSpooled as bn,isFullSha as An,recordInferredAttempt as Rn,setAsideInferredGroup as In,settleSpooled as En}from"./spool.js";
import{holdsSecret as Mn}from"./secrets/overwrite.js";import{CLIENT_VERSION as _n,CLIENT_VERSION_HEADER as vn}from"./version.js";import{isAllowedIngestUrl as we}from"./allowed_url.js";
const Kn="https://api.vibecommit.ai/ingest/v1/session";function Lr(e){const n=e.VIBECOMMIT_INGEST_URL;if(n===void 0||n.trim()==="")return Kn;const r=n.trim();return we(
r)?r:null}const Tn=255;const Se="x-session-folder";const On=5464;const be="x-commits-at";function Ln(e,n){const r=e.observedAts;if(r===void 0||r.length!==e.shas.
length)return null;if(n==="cursor")return null;const i=r.map(s=>typeof s==="number"&&Number.isFinite(s)&&s>0?String(Math.floor(s)):"");return i.some(s=>s!=="")?
i.join(","):null}function Cn(e,n){const r={authorization:`Bearer ${e.expose()}`,"content-type":"application/x-ndjson","content-encoding":"zstd","x-session-id":n.
sessionId,"x-seq":String(n.seq),"x-byte-offset":String(n.byteOffset),"x-file":n.fileKey,"x-repo-slug":n.repoSlug,[vn.toLowerCase()]:_n};if(n.agent!==Ne)r["x-age\
nt"]=n.agent;if(n.final===true)r["x-session-final"]="1";if(n.elsewhereLength!==void 0)r[cn]=String(n.elsewhereLength);if(n.checkoutKey!==void 0)r["x-checkout-ke\
y"]=n.checkoutKey;const i=Buffer.from(n.sessionFolder??"","utf8").toString("base64url");if(i!==""&&i.length<=On)r[Se]=i;if(n.head!=null){r["x-head-sha"]=n.head.
sha;const t=n.head.branch;if(t!==null&&t.length<=Tn&&me(t)&&!Mn(t)){r["x-head-branch"]=t}}const s=n.commits;if(s!==void 0&&s.shas.length>0){if(s.shas.length===s.
attributions.length){r["x-commits"]=s.shas.join(",");r["x-commit-attributions"]=s.attributions.join(",");const t=Ln(s,n.agent);if(t!==null)r[be]=t;if(n.commitsPos!==
void 0&&n.commitsPos.split(",").length===s.shas.length)r[ae]=n.commitsPos}}if(r["x-commits"]!==void 0&&n.commitFilesLength!==void 0&&n.commitFilesLength>0){r[ce]=
String(n.commitFilesLength)}if(n.rewrites!==void 0&&n.rewrites.length>0){r["x-rewrites"]=n.rewrites.join(",")}if(n.inferredRewrites!==void 0&&n.inferredRewrites.
length>0){r["x-rewrites-inferred"]=n.inferredRewrites.join(",")}return r}const Nn=new Set(["x-head-branch","x-commits","x-commit-attributions",be,ae,ce,"x-rewri\
tes","x-rewrites-inferred",Se]);function Dn(e){const n={};for(const[r,i]of Object.entries(e)){if(!Nn.has(r))n[r]=i}return n}function Pn(e){for(const[n,r]of Object.
entries(e)){if(!me(r))return n}return null}function Fn(e){try{new Headers(e);return true}catch{return false}}const Z="capture_not_approved";const Cr=e=>e.kind===
"attempted"&&e.disposition==="later"&&(e.held===true||e.detail?.code===Z);function Nr(e){return e!==null&&e.kind==="attempted"&&e.detail?.code===Z}const Hn=64*1024;
async function qn(e,n){if(e.ok)return null;const r=await x(e,n);if(r===null||r===void 0||typeof r!=="object"||Array.isArray(r))return null;const{error:i}=r;if(typeof i!==
"string"||i==="")return null;return{code:i}}async function x(e,n,r=Hn){if(e.body===null)return void 0;const i=Number(e.headers.get("content-length"));if(Number.
isFinite(i)&&i>r)return void 0;const s=e.body.getReader();let t;const l=new Promise((a,h)=>{t=()=>h(new Error("aborted"));if(n.aborted)t();else n.addEventListener(
"abort",t,{once:true})});l.catch(()=>void 0);try{const a=[];let h=0;for(;;){const{done:c,value:y}=await Promise.race([s.read(),l]);if(c)break;h+=y.byteLength;if(h>
r){s.cancel().catch(()=>void 0);return void 0}a.push(y)}return JSON.parse(Buffer.concat(a).toString("utf8"))}catch{s.cancel().catch(()=>void 0);return void 0}finally{
if(t!==void 0)n.removeEventListener("abort",t)}}const Ae=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;async function Un(e,n){if(!e.ok)return void 0;
const r=await x(e,n);if(r===null||r===void 0||typeof r!=="object"||Array.isArray(r))return void 0;const i=r.conversation_id;return typeof i==="string"&&Ae.test(
i)?i.toLowerCase():void 0}async function Gn(e,n){if(!e.ok)return void 0;const{byte_offset:r,last_seq:i,conversation_id:s}=await x(e,n)??{};return Number.isSafeInteger(
r)&&Number.isSafeInteger(i)?{offset:r,seq:i,...typeof s==="string"&&Ae.test(s)?{conversation:s.toLowerCase()}:{}}:void 0}function Bn(e){if(e===null)return null;
return e.split(",").map(n=>n.trim().toLowerCase()).filter(n=>An(n))}function jn(e){if(e===null)return null;const n=e.trim();if(!/^\d{1,15}$/.test(n))return null;
return Number(n)}function zn(e){if(e===null)return null;const n=e.trim();if(!/^\d{4}-\d{2}-\d{2}T/.test(n))return null;return Number.isFinite(Date.parse(n))?n:null}
function Xn(e){if(e===null)return null;const n=e.trim();if(!/^\d{1,9}$/.test(n))return null;return Math.min(Number(n),86400)*1e3}function Vn(e){if(e===null)return null;
const n=Number(e.trim());return Number.isInteger(n)&&n>=0?n:null}async function Wn(e,n,r,i,s={}){const t=new AbortController;const l=setTimeout(()=>t.abort(),i);
try{const a=await fetch(e,{method:"POST",headers:n,body:r,signal:t.signal,redirect:"error"});const h=s.readConversationId===true?await Un(a,t.signal):void 0;const c=s.
readPlace===true?await Gn(a,t.signal):void 0;return{kind:"response",status:a.status,detail:await qn(a,t.signal),...c===void 0?{}:{place:c},...h===void 0?{}:{conversationId:h},
captureId:a.headers.get("x-capture-id"),commitsRetry:Bn(a.headers.get("x-commits-retry")),finalAck:$n(a.headers.get("x-session-final")),inferredStored:Vn(a.headers.
get("x-rewrites-inferred-stored")),credentialExpires:zn(a.headers.get("x-credential-expires")),grantEpoch:jn(a.headers.get("x-grant-epoch")),retryAfterMs:Xn(a.headers.
get("retry-after"))}}catch{return{kind:"unreachable"}}finally{clearTimeout(l)}}function V(e){return _e("sha256").update(e.expose()).digest("hex").slice(0,16)}function Yn(e,n,r){
const i=Ue({env:e.env,home:e.home});if(i.kind==="ok"&&V(i.credential)!==V(e.credential))return;He(e.home,n,r)}function $n(e){const n=e?.trim().toLowerCase();return n===
"sealed"||n==="already"||n==="refused"?n:null}const Re=400;const Jn=50;const Qn=.6;async function ee(e,n,r,i,s,t,l=true,a,h=false,c){const y=We({granted:e.commitFiles===
true,isLast:c!==void 0,lean:t,frameBytes:a,commits:c},s);const R=y===null?s:y.body;const K=y===null?void 0:y.length;const S=Cn(e.credential,{sessionId:e.sessionId,
seq:r,byteOffset:i.from,fileKey:e.fileKey,repoSlug:e.repoSlug,agent:n,final:e.final===true&&l,head:l?e.head:void 0,commits:c,commitsPos:c!==void 0?Ce(c,n,i,h,e.
transcriptPath)??void 0:void 0,rewrites:l?e.rewrites:void 0,inferredRewrites:l?e.inferredRewrites:void 0,commitFilesLength:K,elsewhereLength:pn(s),...n==="pi"?{
sessionFolder:fn(e.transcriptPath)?.cwd}:{},...e.checkoutKey===void 0?{}:{checkoutKey:e.checkoutKey}});const C=t?Dn(S):S;const P=Pn(C);if(P!==null)return{kind:"\
unsafe",header:P};if(!Fn(C))return{kind:"unsafe",header:""};return{kind:"sent",outcome:await Wn(e.url,C,R,e.timeoutMs,{readConversationId:e.readConversationId===
true})}}function q(e,n,r,i,s,t,l,a){if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};const h=l==="fatal"?{...O(r,e.
fileKey,{...B(i,s,e.nowMs,t),lean:a}),stop:{at:new Date(e.nowMs).toISOString(),fingerprint:V(e.credential)}}:O(r,e.fileKey,{...he(i,s.from,s.to),lean:a});D(e.home,
n,h);return{kind:"attempted",disposition:l,detail:null,finalAck:null,inferredStored:null,inferredSetAsidePairs:0}}function Zn(e,n,r,i,s,t){if(e.beforeRequest!==
void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};const l=O(r,e.fileKey,{...B(i,s,e.nowMs,t),lean:true});D(e.home,n,l);return{kind:"atte\
mpted",disposition:"later",detail:null,finalAck:null,inferredStored:null,inferredSetAsidePairs:0}}async function Ie(e,n,r,i,s,t){const l={repoKey:e.repoKey,sessionId:e.
sessionId};if(l.repoKey==="")return{kind:"no-repo"};if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};const a=X(e.home,
l);if(yn(a,V(e.credential)))return{kind:"stopped"};const h=j(a,e.fileKey);const c=h.sentOffset>n;const y=c?0:h.sentOffset;const R=ge(s,y);const K=R!==null&&y>=R.
from&&y<R.to;const S=K?ge(s,R.to):R;const{resumeDamaged:C,resumeRetold:P,...F}=h;const f={...F,...K?{sentOffset:Math.min(R.to,n),backlog:[]}:{},...S?.damaged===
true?{resumeDamaged:true}:{},...s.retold?{resumeRetold:true}:{}};let o=tn(f,n);const p=S!==null&&o!==null&&o.from<S.from&&o.to>S.from;if(p)o={from:o.from,to:S.from};
if(o===null&&e.final===true){const u=Math.min(f.sentOffset,n);o={from:u,to:u}}if(S?.damaged===true||o===null&&K){if(e.maySend!==void 0&&!e.maySend())return{kind:"\
nothing-to-send",why:"declined"};return D(e.home,l,O(a,e.fileKey,f))?{kind:"nothing-to-send"}:{kind:"nothing-to-send",why:"unwritable"}}if(o===null)return{kind:"\
nothing-to-send"};const I=sn(f,o);if(I!==null){const u=dn(I,t());if(u>0){const m={detail:null,finalAck:null,inferredStored:null,inferredSetAsidePairs:0};return I.
tries>=pe?{kind:"attempted",disposition:"never",...m}:{kind:"attempted",disposition:"later",...m,retryAfterMs:u,refusalHeld:true}}if(o.to>I.to){const m=i===void 0?
I.to:i.lastBoundary(o.from,I.to);if(m!==null&&m>o.from)o={from:o.from,to:m}}}if(Fe(e.home,e.repoSlug,t())){if(o.to>o.from&&!f.backlog.some(u=>u.pinned===true))D(
e.home,l,O(a,e.fileKey,B(f,o,t(),ye(e.env),true)));return{kind:"attempted",disposition:"later",detail:{code:fe},finalAck:null,inferredStored:null,inferredSetAsidePairs:0,
held:true}}const g=ye(e.env);const N=e.limits??Ze(Be(e.home)==="local");if(i!==void 0&&o.to>o.from){const u=on(i,o.from,o.to,N.rawBytes);const m=u.kind==="overs\
ize"&&u.to-o.from<=(N.recordBytes??0)?{kind:"span",to:u.to}:u;if(m.kind==="wait")return{kind:"nothing-to-send",why:"unterminated"};if(m.kind==="oversize")return Ee(
e,l,a,f,{from:o.from,to:m.to},g);o={from:o.from,to:m.to}}let E=r(o.from,o.to);if(E===null)return{kind:"nothing-to-send",why:"read-failed"};if(i!==void 0){while(E.
length>N.frameBytes){const u=ke(i,o.from,o.to);if(u===null)return Ee(e,l,a,f,o,g);o={from:o.from,to:u};E=r(o.from,o.to);if(E===null)return{kind:"nothing-to-send",
why:"read-failed"}}}let T=!p&&(i===void 0||o.to>=n||o.to===o.from);const H=a.seq+1;const W=ve(e.home,e.env,e.transcriptPath);const Me=e.oneDelta===true||e.reloadCommits!==
void 0;const te=(u,m,z)=>{if(m)return{carry:e.commits,early:null};const b=Me?Te(e.commits,u,c,()=>Oe(Ke(W),mn(z))):null;return{carry:b===null?void 0:b.commits,early:b}};
let U=te(o,T,E);if(!Ge(e.sessionId)){return q(e,l,a,f,o,g,"never",f.lean)}let k=f.lean;if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-s\
end",why:"lock-lost"};if(e.maySend!==void 0&&!e.maySend())return{kind:"nothing-to-send",why:"declined"};if(!D(e.home,l,{...a,seq:H}))return{kind:"nothing-to-sen\
d",why:"unwritable"};let M=await ee(re(e),W,H,o,E,k,T,N.frameBytes,c,U.carry);if(M.kind==="unsafe"){return q(e,l,a,f,o,g,M.header==="authorization"?"fatal":"nev\
er",k)}let d=M.outcome;if(d.kind==="response"&&d.status===431){if(k){return q(e,l,a,f,o,g,"never",true)}if(e.byHook){return Zn(e,l,a,f,o,g)}k=true;if(e.beforeRequest!==
void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};if(e.maySend!==void 0&&!e.maySend())return{kind:"nothing-to-send",why:"declined"};M=await ee(
re(e),W,H,o,E,k,T,void 0,c,U.carry);if(M.kind==="unsafe"){return q(e,l,a,f,o,g,M.header==="authorization"?"fatal":"never",k)}d=M.outcome;if(d.kind==="response"&&
d.status===431){return q(e,l,a,f,o,g,"never",true)}}let oe=false;while(i!==void 0&&d.kind==="response"&&d.status===413){const u=ke(i,o.from,o.to);if(u===null){oe=
true;break}if(ne(e)<Re)return xn(e,l,a,f,o,g,k);o={from:o.from,to:u};T=false;const m=r(o.from,o.to);if(m===null)return{kind:"nothing-to-send",why:"read-failed"};
U=te(o,false,m);if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};if(e.maySend!==void 0&&!e.maySend())return{kind:"\
nothing-to-send",why:"declined"};M=await ee(re(e),W,H,o,m,k,false,void 0,c,U.carry);if(M.kind==="unsafe"){return q(e,l,a,f,o,g,M.header==="authorization"?"fatal":
"never",k)}d=M.outcome}if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};const ie=t();const _=en(d)?rn(f,o,ie,u=>Math.
min(Ye,Math.max(hn(Je(u,()=>.5)),(d.kind==="response"?d.retryAfterMs:null)??0))):null;const A=_!==null&&_.tries>=pe?"never":Qe(d);const se=A==="never"&&o.to>o.from&&
(_!==null||I!==null&&d.kind==="response"&&d.status===400);const Y=d.kind==="response"&&_===null?d.detail:null;const Q=d.kind==="response"&&d.status===403&&Y?.code===
fe;let w=e.byHook?{...a,seq:H,liveAt:e.nowMs}:e.liveAtMs!==void 0?{...a,seq:H,liveAt:Math.max(a.liveAt??0,e.liveAtMs)}:{...a,seq:H};let de=0;switch(A){case"ok":
w=O(w,e.fileKey,{...nn(f,o.to,e.nowMs),lean:k});if(e.fileKey==="main"&&d.kind==="response"){w={...w,lastReceipt:{at:e.nowMs,sealed:d.captureId===null?null:d.captureId!==
"",everSealed:a.lastReceipt?.everSealed===true||d.captureId!==null&&d.captureId!==""},endedAt:e.keepEndMark===true||e.final===true&&d.finalAck!=="sealed"&&d.finalAck!==
"already"?a.endedAt:null};if(e.final===true&&(d.finalAck==="sealed"||d.finalAck==="already")){w={...w,finalized:{at:e.nowMs,ack:d.finalAck}}}}if(!k&&!T&&U.early!==
null){const u=U.early;const m=d.kind==="response"?d.commitsRetry:null;const z=d.kind==="response"&&d.captureId==="";const b=z&&u.commits.shas.length>0;if(m!==null||
!b){const v=e.spoolSources?.commits??[{repoKey:l.repoKey,count:e.commits?.count??0}];const G=m!==null?new Set(m):new Set;for(const{repoKey:L,local:J}of Le(v,u.consume))
Sn(e.home,{repoKey:L,sessionId:l.sessionId},J,G)}}if(!k&&T){const u=d.kind==="response"?d.commitsRetry:null;const m=d.kind==="response"&&d.captureId==="";const z=m&&
(e.commits?.shas.length??0)>0;if(e.commits!==void 0&&e.commits.count>0){const b=e.final===true&&!m&&d.kind==="response"&&d.finalAck==="sealed";const v=(u??[]).filter(
L=>!b||e.commits.attributions[e.commits.shas.indexOf(L)]!=="commit_in_output");const G=e.spoolSources?.commits??[{repoKey:l.repoKey,count:e.commits.count}];for(const L of G){
const J={repoKey:L.repoKey,sessionId:l.sessionId};if(u!==null){En(e.home,J,L.count,new Set(v))}else if(!z){bn(e.home,J,L.count)}}}if(e.rewrites!==void 0&&e.rewrites.
length>0){const b=e.spoolSources?.rewrites??[{repoKey:l.repoKey,count:e.rewrites.length}];for(const v of b)wn(e.home,{repoKey:v.repoKey,sessionId:l.sessionId},v.
count)}if(e.inferredRewrites!==void 0&&e.inferredRewrites.length>0&&e.inferredGroups!==void 0&&e.inferredGroups.length>0){const b=e.inferredGroups[0];const v={repoKey:e.
spoolSources?.inferred?.repoKey??l.repoKey,sessionId:l.sessionId};const G=d.kind==="response"?d.inferredStored:null;if(G===e.inferredRewrites.length){gn(e.home,
v,[b])}else if(G!==null){const L=Rn(e.home,v,b);if(L>=kn){In(e.home,v,b,"short_ack");Ve(e.home,v.repoKey,"set_aside",e.nowMs,e.inferredRewrites.length);de=e.inferredRewrites.
length}}}}break;case"later":w=O(w,e.fileKey,{...B(_===null?f:{...f,refused:_},o,e.nowMs,g,Y?.code===Z||Q),lean:k});break;case"never":w=O(w,e.fileKey,{...he(f,o.
from,o.to),...se?{backlog:xe(f,o.to)}:{},lean:k,..._!==null&&o.to===o.from?{refused:_}:{}});break;case"fatal":w={...O(w,e.fileKey,{...B(f,o,e.nowMs,g),lean:k}),
stop:{at:new Date(e.nowMs).toISOString(),fingerprint:V(e.credential)}};break}const le=D(e.home,l,w);const $=le&&_!==null&&A==="later"&&j(w,e.fileKey).refused===
void 0;if(d.kind==="response")De(e.home,d.grantEpoch);if(Q)Yn(e,e.repoSlug,t());if(A==="ok")qe(e.home,e.repoSlug);if(A==="never"&&Y?.code===$e){Pe(e.home,e.repoSlug)}
return{kind:"attempted",disposition:$?"never":A,detail:Y,finalAck:d.kind==="response"?d.finalAck:null,inferredStored:d.kind==="response"?d.inferredStored:null,inferredSetAsidePairs:de,
credentialExpires:d.kind==="response"&&A==="ok"?d.credentialExpires??null:null,...d.kind==="response"&&A==="ok"&&d.conversationId!==void 0?{conversationId:d.conversationId}:
{},...d.kind==="unreachable"?{unreachable:true}:{},...Q?{held:true,asked:true}:{},..._!==null&&A==="later"&&!$?{retryAfterMs:_.retryAt-ie,refusalHeld:true}:d.kind===
"response"&&A==="later"&&!$&&typeof d.retryAfterMs==="number"?{retryAfterMs:d.retryAfterMs}:{},...se||$?{refusalGivenUp:true}:{},...A==="ok"&&!le?{stuck:"unwrit\
able"}:{},...oe&&A==="never"?{recordsTooLarge:1}:{}}}function Ee(e,n,r,i,s,t){const l=q(e,n,r,i,s,t,"never",i.lean);return l.kind==="attempted"?{...l,recordsTooLarge:1}:
l}function xn(e,n,r,i,s,t,l){if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};D(e.home,n,O(r,e.fileKey,{...B(i,s,e.
nowMs,t),lean:l}));return{kind:"attempted",disposition:"later",detail:null,finalAck:null,inferredStored:null,inferredSetAsidePairs:0}}function ne(e){return e.deadlineAtMs===
void 0?Infinity:e.deadlineAtMs-(e.clock??Date.now)()}function re(e){const n=ne(e);if(!Number.isFinite(n))return e;return{...e,timeoutMs:Math.max(Jn,Math.min(e.timeoutMs,
Math.floor(n*Qn)))}}function Dr(e){let n=false;return()=>{if(!n&&!e())n=true;return!n}}const er=({home:e,sessionId:n,repoKey:r,repoSlug:i,credential:s,unasked:t})=>()=>!ue(
e,n)&&Xe(e,s)&&(t===true||ze(e,n,r,i??"")==="granted");const nr=(e,{held:n,until:r},i)=>e.fileKey==="main"&&n!==null&&n.damaged!==true&&r===void 0&&n.to>=i&&(e.
commits?.count??0)+(e.rewrites?.length??0)+(e.inferredRewrites?.length??0)===0;async function rr(e,n,r,i){const s=await tr({...e,final:false},n,r,i);if(s.kind===
"attempted"?s.disposition!=="ok"||s.more===true||s.stuck!==void 0:s.kind!=="nothing-to-send"||s.why!==void 0)return s;if(e.beforeRequest!==void 0&&!e.beforeRequest())
return{kind:"nothing-to-send",why:"lock-lost"};const t={repoKey:e.repoKey,sessionId:e.sessionId};const l=X(e.home,t);if(j(l,e.fileKey).sentOffset<n)return s;if(!D(
e.home,t,{...l,finalized:{at:e.nowMs,ack:"already"}}))return{kind:"nothing-to-send",why:"unwritable"};if(s.kind==="attempted")return{...s,finalAck:"already"};return{
kind:"attempted",disposition:"ok",detail:null,finalAck:"already",inferredStored:null,inferredSetAsidePairs:0}}async function tr(e,n,r,i){const s=er(e);const t={
...e,maySend:()=>s()&&(e.maySend===void 0||e.maySend())};const l=t.clock??Date.now;const a=l();const h=()=>t.nowMs+l()-a;const c={repoKey:t.repoKey,sessionId:t.
sessionId};if(ue(t.home,t.sessionId))return{kind:"nothing-to-send",why:"declined"};if(je(t.home,c,t.fileKey,n))return{kind:"nothing-to-send",why:"declined"};let y;
try{if(un(t.transcriptPath)!==null&&!an(t.home,t.transcriptPath))return{kind:"nothing-to-send",why:"read-failed"};const{sentOffset:f,resumeRetold:o}=j(X(t.home,
c),t.fileKey);y=ln(t.home,t.transcriptPath,f,o===true&&f<=n)}catch{return{kind:"nothing-to-send",why:"read-failed"}}if(t.final===true&&nr(t,y,n))return rr(e,n,r,
i);if(i===void 0)return Ie(t,n,r,void 0,y,h);let R=t;let K;let S=0;let C=0;let P=null;const F=(f,o=false)=>f.kind!=="attempted"?f:{...f,...f.conversationId===void 0&&
K!==void 0?{conversationId:K}:{},...S>0?{recordsTooLarge:S}:{},...C>1?{deltas:C}:{},...o?{more:true}:{}};for(;;){const f=j(X(t.home,c),t.fileKey).sentOffset;const o=f>
n?0:f;let p;try{p=await Ie(R,n,r,i,y,h)}catch{p={kind:"nothing-to-send",why:"read-failed"}}if(p.kind!=="attempted"){if(P===null)return p;const E=p.kind==="nothi\
ng-to-send"?p.why:void 0;const T=F(P);return T.kind==="attempted"&&(E==="read-failed"||E==="unwritable")?{...T,stuck:E}:T}C+=1;S+=p.recordsTooLarge??0;K??=p.conversationId;
if(p.disposition!=="ok"&&p.recordsTooLarge===void 0&&p.refusalGivenUp!==true)return F(p);const I=j(X(t.home,c),t.fileKey).sentOffset;if(I<=o)return F(p);const g=(p.
recordsTooLarge!==void 0||p.refusalGivenUp===true)&&I>=n&&t.final===true;if(I>=n&&!g)return F(p);if(t.oneDelta===true||ne(t)<Re||t.mayContinue!==void 0&&!t.mayContinue())
return F(p,true);P=p;let N={};if(t.reloadCommits!==void 0){try{N=t.reloadCommits()??{commits:{shas:[],attributions:[],files:[],count:0}}}catch{N={commits:{shas:[],
attributions:[],files:[],count:0}}}}R={...t,...N,readConversationId:t.readConversationId===true&&K===void 0}}}export{Z as CAPTURE_NOT_APPROVED,be as COMMITS_AT_HEADER,Kn as DEFAULT_INGEST_URL,Nn as LEAN_OMIT_HEADERS,Hn as MAX_ERROR_BODY_BYTES,Ae as UUID_SHAPE,Cn as buildIngestHeaders,
Ln as commitTimeSlots,V as credentialFingerprint,tr as deliver,Lr as ingestUrl,we as isAllowedIngestUrl,Nr as isHeldDelivery,Cr as isWaiting,Yn as noteNotGranted,
zn as parseCredentialExpires,jn as parseGrantEpoch,Xn as parseRetryAfterMs,x as readCappedJson,Wn as send,Dr as stickyBudget};
