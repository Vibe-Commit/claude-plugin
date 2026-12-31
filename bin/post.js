import{createHash as He}from"node:crypto";import{zstdCompressSync as Ge}from"node:zlib";import{agentForTranscript as Ue,dialectFor as Be}from"./agents/registry.js";
import{earlyCarry as ze,lastRecordTimeMs as je,splitConsume as Xe}from"./commit_carry.js";import{COMMITS_POS_HEADER as pe,commitPositionSlots as Ve}from"./commit_pos.js";
import{UNKNOWN_AGENT_ID as We}from"./agents/types.js";import{noteGrantEpoch as Ye}from"./consent.js";import{isHeld as $e,noteNo as Je,noteRefusal as Qe,noteTaken as Ze,
REPOSITORY_NOT_GRANTED as ye}from"./holds.js";import{loadCredential as xe}from"./credential.js";import{isErased as ke}from"./erased_list.js";import{headerSafe as ge,
sessionIdSafe as we}from"./header_safety.js";import{modeAt as Se}from"./mode.js";import{waitsForLocal as en}from"./locals_first.js";import{standingNow as nn}from"./session_targets.js";
import{isRecordedCredential as rn}from"./upload_account.js";import{recordInferredSkipped as tn}from"./inferred_tally.js";import{COMMIT_FILES_HEADER as be,planTrailer as on}from"./commit_files.js";
import{BACKOFF_MAX_MS as sn,REFUSAL_TRIES as Ae,REPOSITORY_EXCLUDED as dn,backoffMs as fn,classify as an,deltaLimits as ln,heldPast as un,isUnprovenRefusal as mn,
markDelivered as Ie,markHeld as X,markSkipped as Re,nextRefusal as cn,nextSpan as hn,planChunk as pn,refusalOf as yn,refusalWaitMs as kn,resolveCaps as Me,splitPoint as Ee}from"./policy.js";
import{offParts as gn}from"./off_parts.js";import{carriedOver as wn,heldAfter as _e}from"./resume/carried_over.js";import{claimPiFile as Sn}from"./agents/pi_held.js";
import{readPiSession as bn}from"./agents/pi_file.js";import{piSessionOf as An}from"./paths.js";import{deltaOf as In,ELSEWHERE_HEADER as Rn,elsewhereLengthOf as Mn}from"./elsewhere_line.js";
import{scaledMs as En}from"./timer_scale.js";import{fileState as V,isStopped as _n,loadSessionState as $,sealIsCurrent as vn,saveSessionState as N,withFileState as O}from"./state.js";
import{INFERRED_SET_ASIDE_AFTER as Kn,MAX_CLOSING_SHAS as Tn,dropInferredGroups as On,dropRewrites as Cn,settleSpooledLines as Ln,dropSpooled as Pn,isFullSha as Nn,
recordInferredAttempt as Dn,setAsideInferredGroup as qn,settleSpooled as Fn}from"./spool.js";import{holdsSecret as Hn}from"./secrets/overwrite.js";import{CLIENT_VERSION as Gn,
CLIENT_VERSION_HEADER as Un}from"./version.js";import{isAllowedIngestUrl as ve}from"./allowed_url.js";const Bn="https://api.vibecommit.ai/ingest/v1/session";function jr(e){
const n=e.VIBECOMMIT_INGEST_URL;if(n===void 0||n.trim()==="")return Bn;const t=n.trim();return ve(t)?t:null}const zn=255;const Ke="x-session-folder";const jn=5464;
const Te="x-commits-at";function Xn(e,n){const t=e.observedAts;if(t===void 0||t.length!==e.shas.length)return null;if(n==="cursor")return null;const s=t.map(i=>typeof i===
"number"&&Number.isFinite(i)&&i>0?String(Math.floor(i)):"");return s.some(i=>i!=="")?s.join(","):null}function Oe(e,n){const t={authorization:`Bearer ${e.expose()}`,
"content-type":"application/x-ndjson","content-encoding":"zstd","x-session-id":n.sessionId,"x-seq":String(n.seq),"x-byte-offset":String(n.byteOffset),"x-file":n.
fileKey,"x-repo-slug":n.repoSlug,[Un.toLowerCase()]:Gn};if(n.agent!==We)t["x-agent"]=n.agent;if(n.final===true)t["x-session-final"]="1";if(n.elsewhereLength!==void 0)
t[Rn]=String(n.elsewhereLength);if(n.checkoutKey!==void 0)t["x-checkout-key"]=n.checkoutKey;const s=Buffer.from(n.sessionFolder??"","utf8").toString("base64url");
if(s!==""&&s.length<=jn)t[Ke]=s;if(n.head!=null){t["x-head-sha"]=n.head.sha;const r=n.head.branch;if(r!==null&&r.length<=zn&&ge(r)&&!Hn(r)){t["x-head-branch"]=r}}
const i=n.commits;if(i!==void 0&&i.shas.length>0){if(i.shas.length===i.attributions.length){t["x-commits"]=i.shas.join(",");t["x-commit-attributions"]=i.attributions.
join(",");const r=Xn(i,n.agent);if(r!==null)t[Te]=r;if(n.commitsPos!==void 0&&n.commitsPos.split(",").length===i.shas.length)t[pe]=n.commitsPos}}if(t["x-commits"]!==
void 0&&n.commitFilesLength!==void 0&&n.commitFilesLength>0){t[be]=String(n.commitFilesLength)}if(n.rewrites!==void 0&&n.rewrites.length>0){t["x-rewrites"]=n.rewrites.
join(",")}if(n.inferredRewrites!==void 0&&n.inferredRewrites.length>0){t["x-rewrites-inferred"]=n.inferredRewrites.join(",")}return t}const Vn=new Set(["x-head-\
branch","x-commits","x-commit-attributions",Te,pe,be,"x-rewrites","x-rewrites-inferred",Ke]);function Wn(e){const n={};for(const[t,s]of Object.entries(e)){if(!Vn.
has(t))n[t]=s}return n}function Ce(e){for(const[n,t]of Object.entries(e)){if(!ge(t))return n}return null}function Le(e){try{new Headers(e);return true}catch{return false}}
const te="capture_not_approved";const Xr=e=>e.kind==="attempted"&&e.disposition==="later"&&(e.held===true||e.detail?.code===te);function Vr(e){return e!==null&&
e.kind==="attempted"&&e.detail?.code===te}const Yn=64*1024;async function $n(e,n){if(e.ok)return null;const t=await oe(e,n);if(t===null||t===void 0||typeof t!==
"object"||Array.isArray(t))return null;const{error:s}=t;if(typeof s!=="string"||s==="")return null;return{code:s}}async function oe(e,n,t=Yn){if(e.body===null)return void 0;
const s=Number(e.headers.get("content-length"));if(Number.isFinite(s)&&s>t)return void 0;const i=e.body.getReader();let r;const d=new Promise((a,u)=>{r=()=>u(new Error(
"aborted"));if(n.aborted)r();else n.addEventListener("abort",r,{once:true})});d.catch(()=>void 0);try{const a=[];let u=0;for(;;){const{done:y,value:p}=await Promise.
race([i.read(),d]);if(y)break;u+=p.byteLength;if(u>t){i.cancel().catch(()=>void 0);return void 0}a.push(p)}return JSON.parse(Buffer.concat(a).toString("utf8"))}catch{
i.cancel().catch(()=>void 0);return void 0}finally{if(r!==void 0)n.removeEventListener("abort",r)}}const Pe=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function Jn(e,n){if(!e.ok)return void 0;const t=await oe(e,n);if(t===null||t===void 0||typeof t!=="object"||Array.isArray(t))return void 0;const s=t.conversation_id;
return typeof s==="string"&&Pe.test(s)?s.toLowerCase():void 0}async function Qn(e,n){if(!e.ok)return void 0;const{byte_offset:t,last_seq:s,conversation_id:i}=await oe(
e,n)??{};return Number.isSafeInteger(t)&&Number.isSafeInteger(s)?{offset:t,seq:s,...typeof i==="string"&&Pe.test(i)?{conversation:i.toLowerCase()}:{}}:void 0}function Zn(e){
if(e===null)return null;return e.split(",").map(n=>n.trim().toLowerCase()).filter(n=>Nn(n))}function xn(e){if(e===null)return null;const n=e.trim();if(!/^\d{1,15}$/.
test(n))return null;return Number(n)}function er(e){if(e===null)return null;const n=e.trim();if(!/^\d{4}-\d{2}-\d{2}T/.test(n))return null;return Number.isFinite(
Date.parse(n))?n:null}function nr(e){if(e===null)return null;const n=e.trim();if(!/^\d{1,9}$/.test(n))return null;return Math.min(Number(n),86400)*1e3}function rr(e){
if(e===null)return null;const n=Number(e.trim());return Number.isInteger(n)&&n>=0?n:null}async function Ne(e,n,t,s,i={}){const r=new AbortController;const d=setTimeout(
()=>r.abort(),s);try{const a=await fetch(e,{method:"POST",headers:n,body:t,signal:r.signal,redirect:"error"});const u=i.readConversationId===true?await Jn(a,r.signal):
void 0;const y=i.readPlace===true?await Qn(a,r.signal):void 0;return{kind:"response",status:a.status,detail:await $n(a,r.signal),...y===void 0?{}:{place:y},...u===
void 0?{}:{conversationId:u},captureId:a.headers.get("x-capture-id"),commitsRetry:Zn(a.headers.get("x-commits-retry")),finalAck:or(a.headers.get("x-session-fina\
l")),inferredStored:rr(a.headers.get("x-rewrites-inferred-stored")),credentialExpires:er(a.headers.get("x-credential-expires")),grantEpoch:xn(a.headers.get("x-g\
rant-epoch")),retryAfterMs:nr(a.headers.get("retry-after"))}}catch{return{kind:"unreachable"}}finally{clearTimeout(d)}}function J(e){return He("sha256").update(
e.expose()).digest("hex").slice(0,16)}function tr(e,n,t){const s=xe({env:e.env,home:e.home});if(s.kind==="ok"&&J(s.credential)!==J(e.credential))return;Qe(e.home,
n,t)}function or(e){const n=e?.trim().toLowerCase();return n==="sealed"||n==="already"||n==="refused"?n:null}const De=400;const ir=50;const sr=.6;async function ie(e,n,t,s,i,r,d=true,a,u=false,y){
const p=on({granted:e.commitFiles===true,isLast:y!==void 0,lean:r,frameBytes:a,commits:y},i);const g=p===null?i:p.body;const L=p===null?void 0:p.length;const M=Oe(
e.credential,{sessionId:e.sessionId,seq:t,byteOffset:s.from,fileKey:e.fileKey,repoSlug:e.repoSlug,agent:n,final:e.final===true&&d,head:d?e.head:void 0,commits:y,
commitsPos:y!==void 0?Ve(y,n,s,u,e.transcriptPath)??void 0:void 0,rewrites:d?e.rewrites:void 0,inferredRewrites:d?e.inferredRewrites:void 0,commitFilesLength:L,
elsewhereLength:Mn(i),...n==="pi"?{sessionFolder:bn(e.transcriptPath)?.cwd}:{},...e.checkoutKey===void 0?{}:{checkoutKey:e.checkoutKey}});const k=r?Wn(M):M;const C=Ce(
k);if(C!==null)return{kind:"unsafe",header:C};if(!Le(k))return{kind:"unsafe",header:""};return{kind:"sent",outcome:await Ne(e.url,k,g,e.timeoutMs,{readConversationId:e.
readConversationId===true})}}async function dr(e,n){const{credential:t,sessionId:s,repoSlug:i,fileKey:r}=e;const d=Oe(t,{sessionId:s,repoSlug:i,agent:n,fileKey:r,
seq:2,byteOffset:1});const a={offset:0,seq:0};if(Ce(d)!==null||!Le(d))return a;const u=await Ne(e.url,d,Ge(Buffer.alloc(0)),e.timeoutMs,{readPlace:true});if(u.kind===
"response"&&u.status<500&&u.status!==429)return u.place??a;const y=u.kind==="unreachable"?{unreachable:true}:u.retryAfterMs===null?{}:{retryAfterMs:u.retryAfterMs};
return{kind:"attempted",disposition:"later",detail:null,finalAck:null,inferredStored:null,inferredSetAsidePairs:0,...y}}function U(e,n,t,s,i,r,d,a){if(e.beforeRequest!==
void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};const u=d==="fatal"?{...O(t,e.fileKey,{...X(s,i,e.nowMs,r),lean:a}),stop:{at:new Date(
e.nowMs).toISOString(),fingerprint:J(e.credential)}}:O(t,e.fileKey,{...Re(s,i.from,i.to),lean:a});N(e.home,n,u);return{kind:"attempted",disposition:d,detail:null,
finalAck:null,inferredStored:null,inferredSetAsidePairs:0}}function fr(e,n,t,s,i,r){if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-send",
why:"lock-lost"};const d=O(t,e.fileKey,{...X(s,i,e.nowMs,r),lean:true});N(e.home,n,d);return{kind:"attempted",disposition:"later",detail:null,finalAck:null,inferredStored:null,
inferredSetAsidePairs:0}}async function se(e,n,t,s,i,r){const d={repoKey:e.repoKey,sessionId:e.sessionId};if(d.repoKey==="")return{kind:"no-repo"};if(e.beforeRequest!==
void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};const a=$(e.home,d);if(_n(a,J(e.credential)))return{kind:"stopped"};const u=V(a,e.fileKey);
const y=u.sentOffset>n;const p=y?0:u.sentOffset;const g=_e(i,p);const L=g!==null&&p>=g.from&&p<g.to;const M=L&&(i.off??[]).some(l=>l.from<g.to&&l.to>p);const k=M&&
p>0&&e.fileKey==="main"&&u.offPart?.from!==g.from&&!vn(a);if(k&&e.reloadCommits!==void 0)e={...e,...e.reloadCommits(Tn)};const C=L&&!k;const I=C?_e(i,g.to):g;const{
resumeDamaged:E,resumeRetold:B,...h}=u;const F=M?{offPart:{from:g.from,at:u.offPart?.from===g.from?u.offPart.at:p}}:{};const c={...h,...C?{sentOffset:Math.min(g.
to,n),backlog:[],...F}:{},...I?.damaged===true?{resumeDamaged:true}:{},...i.retold?{resumeRetold:true}:{}};let o=k?{from:p,to:p}:hn(c,n);const z=!k&&I!==null&&o!==
null&&o.from<I.from&&o.to>I.from;if(z)o={from:o.from,to:I.from};if(o===null&&e.final===true&&!M){const l=Math.min(c.sentOffset,n);o={from:l,to:l}}if(I?.damaged===
true||o===null&&C){if(e.maySend!==void 0&&!e.maySend())return{kind:"nothing-to-send",why:"declined"};const l=M&&e.final===true&&e.fileKey==="main";const m=O(a,e.
fileKey,c);if(!N(e.home,d,l?{...m,finalized:{at:e.nowMs,ack:"already"}}:m))return{kind:"nothing-to-send",why:"unwritable"};return l?{kind:"attempted",disposition:"\
ok",detail:null,finalAck:"already",inferredStored:null,inferredSetAsidePairs:0}:{kind:"nothing-to-send"}}if(o===null)return{kind:"nothing-to-send"};const _=yn(c,
o);if(_!==null){const l=kn(_,r());if(l>0){const m={detail:null,finalAck:null,inferredStored:null,inferredSetAsidePairs:0};return _.tries>=Ae?{kind:"attempted",disposition:"\
never",...m}:{kind:"attempted",disposition:"later",...m,retryAfterMs:l,refusalHeld:true}}if(o.to>_.to){const m=s===void 0?_.to:s.lastBoundary(o.from,_.to);if(m!==
null&&m>o.from)o={from:o.from,to:m}}}if($e(e.home,e.repoSlug,r())){if(o.to>o.from&&!c.backlog.some(l=>l.pinned===true))N(e.home,d,O(a,e.fileKey,X(c,o,r(),Me(e.env),
true)));return{kind:"attempted",disposition:"later",detail:{code:ye},finalAck:null,inferredStored:null,inferredSetAsidePairs:0,held:true}}const R=Me(e.env);const Q=e.
limits??ln(Se(e.home)==="local");if(s!==void 0&&o.to>o.from){const l=pn(s,o.from,o.to,Q.rawBytes);const m=l.kind==="oversize"&&l.to-o.from<=(Q.recordBytes??0)?{
kind:"span",to:l.to}:l;if(m.kind==="wait")return{kind:"nothing-to-send",why:"unterminated"};if(m.kind==="oversize")return qe(e,d,a,c,{from:o.from,to:m.to},R);o=
{from:o.from,to:m.to}}let H=t(o.from,o.to);if(H===null)return{kind:"nothing-to-send",why:"read-failed"};if(s!==void 0){while(H.length>Q.frameBytes){const l=Ee(s,
o.from,o.to);if(l===null)return qe(e,d,a,c,o,R);o={from:o.from,to:l};H=t(o.from,o.to);if(H===null)return{kind:"nothing-to-send",why:"read-failed"}}}let G=!k&&!z&&
(s===void 0||o.to>=n||o.to===o.from);let D=a.seq+1;const W=Ue(e.home,e.env,e.transcriptPath);if(u.sentOffset===0&&u.lastSentAt===0&&(!G||(i.off??[]).some(({from:l})=>l<
o.from))&&Se(e.home)!=="local"&&we(e.sessionId)){if(e.maySend!==void 0&&!e.maySend())return{kind:"nothing-to-send",why:"declined"};const l=await dr(e,W);if("kin\
d"in l)return l;if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};if(l.offset>1&&l.offset<=n&&s?.lastBoundary(l.offset-
1,l.offset)===l.offset){const m=O(a,e.fileKey,Ie(u,l.offset,e.nowMs));if(!N(e.home,d,{...m,seq:Math.max(a.seq,l.seq)}))return{kind:"nothing-to-send",why:"unwrit\
able"};return await se(e,n,t,s,i,r)}if(l.offset<=1)D=Math.max(a.seq,l.seq)+1}const Fe=e.oneDelta===true||e.reloadCommits!==void 0;const ae=(l,m,Y)=>{if(m)return{
carry:e.commits,early:null};const T=()=>k?(i.off??[]).find(q=>q.to>p)?.began??null:je(Be(W),In(Y));const S=Fe?ze(e.commits,l,y,T):null;return{carry:S===null?void 0:
S.commits,early:S}};let j=ae(o,G,H);const ne=k?{...e,final:true,head:void 0,rewrites:void 0,inferredRewrites:void 0}:e;if(!we(e.sessionId)){return U(e,d,a,c,o,R,
"never",c.lean)}let w=c.lean;if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};if(e.maySend!==void 0&&!e.maySend())
return{kind:"nothing-to-send",why:"declined"};if(!N(e.home,d,{...a,seq:D}))return{kind:"nothing-to-send",why:"unwritable"};let v=await ie(fe(ne),W,D,o,H,w,G||k,
Q.frameBytes,y,j.carry);if(v.kind==="unsafe"){return U(e,d,a,c,o,R,v.header==="authorization"?"fatal":"never",w)}let f=v.outcome;if(f.kind==="response"&&f.status===
431){if(w){return U(e,d,a,c,o,R,"never",true)}if(e.byHook){return fr(e,d,a,c,o,R)}w=true;if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to\
-send",why:"lock-lost"};if(e.maySend!==void 0&&!e.maySend())return{kind:"nothing-to-send",why:"declined"};v=await ie(fe(ne),W,D,o,H,w,G||k,void 0,y,j.carry);if(v.
kind==="unsafe"){return U(e,d,a,c,o,R,v.header==="authorization"?"fatal":"never",w)}f=v.outcome;if(f.kind==="response"&&f.status===431){return U(e,d,a,c,o,R,"ne\
ver",true)}}let le=false;while(s!==void 0&&f.kind==="response"&&f.status===413){const l=Ee(s,o.from,o.to);if(l===null){le=true;break}if(de(e)<De)return ar(e,d,a,
c,o,R,w);o={from:o.from,to:l};G=false;const m=t(o.from,o.to);if(m===null)return{kind:"nothing-to-send",why:"read-failed"};j=ae(o,false,m);if(e.beforeRequest!==void 0&&
!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};if(e.maySend!==void 0&&!e.maySend())return{kind:"nothing-to-send",why:"declined"};v=await ie(fe(
e),W,D,o,m,w,false,void 0,y,j.carry);if(v.kind==="unsafe"){return U(e,d,a,c,o,R,v.header==="authorization"?"fatal":"never",w)}f=v.outcome}if(e.beforeRequest!==void 0&&
!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};const ue=r();const K=mn(f)?cn(c,o,ue,l=>Math.min(sn,Math.max(En(fn(l,()=>.5)),(f.kind==="respo\
nse"?f.retryAfterMs:null)??0))):null;const b=K!==null&&K.tries>=Ae?"never":an(f);const me=b==="never"&&o.to>o.from&&(K!==null||_!==null&&f.kind==="response"&&f.
status===400);const Z=f.kind==="response"&&K===null?f.detail:null;const re=f.kind==="response"&&f.status===403&&Z?.code===ye;let A=e.byHook?{...a,seq:D,liveAt:e.
nowMs}:e.liveAtMs!==void 0?{...a,seq:D,liveAt:Math.max(a.liveAt??0,e.liveAtMs)}:{...a,seq:D};let ce=0;switch(b){case"ok":A=O(A,e.fileKey,{...Ie(c,o.to,e.nowMs),
lean:w,...k?F:{}});if(e.fileKey==="main"&&f.kind==="response"){A={...A,lastReceipt:{at:e.nowMs,sealed:f.captureId===null?null:f.captureId!=="",everSealed:a.lastReceipt?.
everSealed===true||f.captureId!==null&&f.captureId!==""},endedAt:e.keepEndMark===true||k||e.final===true&&f.finalAck!=="sealed"&&f.finalAck!=="already"?a.endedAt:
null,...o.to>o.from&&a.finalized?.at===e.nowMs?{finalized:null}:{}};if(ne.final===true&&(f.finalAck==="sealed"||f.finalAck==="already")){A={...A,finalized:{at:e.
nowMs,ack:f.finalAck}}}}if(!w&&!G&&j.early!==null){const l=j.early;const m=f.kind==="response"?f.commitsRetry:null;const Y=f.kind==="response"&&f.captureId==="";
const T=Y&&l.commits.shas.length>0;if(m!==null||!T){const S=e.spoolSources?.commits??[{repoKey:d.repoKey,count:e.commits?.count??0}];const q=m!==null?new Set(m):
new Set;for(const{repoKey:P,local:ee}of Xe(S,l.consume))Ln(e.home,{repoKey:P,sessionId:d.sessionId},ee,q)}}if(!w&&G){const l=f.kind==="response"?f.commitsRetry:
null;const m=f.kind==="response"&&f.captureId==="";const Y=m&&(e.commits?.shas.length??0)>0;if(e.commits!==void 0&&e.commits.count>0){const T=e.final===true&&!m&&
f.kind==="response"&&f.finalAck==="sealed";const S=(l??[]).filter(P=>!T||e.commits.attributions[e.commits.shas.indexOf(P)]!=="commit_in_output");const q=e.spoolSources?.
commits??[{repoKey:d.repoKey,count:e.commits.count}];for(const P of q){const ee={repoKey:P.repoKey,sessionId:d.sessionId};if(l!==null){Fn(e.home,ee,P.count,new Set(
S))}else if(!Y){Pn(e.home,ee,P.count)}}}if(e.rewrites!==void 0&&e.rewrites.length>0){const T=e.spoolSources?.rewrites??[{repoKey:d.repoKey,count:e.rewrites.length}];
for(const S of T)Cn(e.home,{repoKey:S.repoKey,sessionId:d.sessionId},S.count)}if(e.inferredRewrites!==void 0&&e.inferredRewrites.length>0&&e.inferredGroups!==void 0&&
e.inferredGroups.length>0){const T=e.inferredGroups[0];const S={repoKey:e.spoolSources?.inferred?.repoKey??d.repoKey,sessionId:d.sessionId};const q=f.kind==="re\
sponse"?f.inferredStored:null;if(q===e.inferredRewrites.length){On(e.home,S,[T])}else if(q!==null){const P=Dn(e.home,S,T);if(P>=Kn){qn(e.home,S,T,"short_ack");tn(
e.home,S.repoKey,"set_aside",e.nowMs,e.inferredRewrites.length);ce=e.inferredRewrites.length}}}}break;case"later":A=O(A,e.fileKey,{...X(K===null?c:{...c,refused:K},
o,e.nowMs,R,Z?.code===te||re),lean:w});break;case"never":A=O(A,e.fileKey,{...Re(c,o.from,o.to),...me?{backlog:un(c,o.to)}:{},lean:w,...K!==null&&o.to===o.from?{
refused:K}:{},...k?F:{}});break;case"fatal":A={...O(A,e.fileKey,{...X(c,o,e.nowMs,R),lean:w}),stop:{at:new Date(e.nowMs).toISOString(),fingerprint:J(e.credential)}};
break}const he=N(e.home,d,A);const x=he&&K!==null&&b==="later"&&V(A,e.fileKey).refused===void 0;if(f.kind==="response")Ye(e.home,f.grantEpoch);if(re)tr(e,e.repoSlug,
r());if(b==="ok")Ze(e.home,e.repoSlug);if(b==="never"&&Z?.code===dn){Je(e.home,e.repoSlug,r())}return{kind:"attempted",disposition:x?"never":b,detail:Z,finalAck:f.
kind==="response"?f.finalAck:null,inferredStored:f.kind==="response"?f.inferredStored:null,inferredSetAsidePairs:ce,credentialExpires:f.kind==="response"&&b==="\
ok"?f.credentialExpires??null:null,...f.kind==="response"&&b==="ok"&&f.conversationId!==void 0?{conversationId:f.conversationId}:{},...f.kind==="unreachable"?{unreachable:true}:
{},...re?{held:true,asked:true}:{},...K!==null&&b==="later"&&!x?{retryAfterMs:K.retryAt-ue,refusalHeld:true}:f.kind==="response"&&b==="later"&&!x&&typeof f.retryAfterMs===
"number"?{retryAfterMs:f.retryAfterMs}:{},...me||x?{refusalGivenUp:true}:{},...k&&(b==="ok"||b==="never")?{closedFront:true}:{},...b==="ok"&&!he?{stuck:"unwrita\
ble"}:{},...le&&b==="never"?{recordsTooLarge:1}:{}}}function qe(e,n,t,s,i,r){const d=U(e,n,t,s,i,r,"never",s.lean);return d.kind==="attempted"?{...d,recordsTooLarge:1}:
d}function ar(e,n,t,s,i,r,d){if(e.beforeRequest!==void 0&&!e.beforeRequest())return{kind:"nothing-to-send",why:"lock-lost"};N(e.home,n,O(t,e.fileKey,{...X(s,i,e.
nowMs,r),lean:d}));return{kind:"attempted",disposition:"later",detail:null,finalAck:null,inferredStored:null,inferredSetAsidePairs:0}}function de(e){return e.deadlineAtMs===
void 0?Infinity:e.deadlineAtMs-(e.clock??Date.now)()}function fe(e){const n=de(e);if(!Number.isFinite(n))return e;return{...e,timeoutMs:Math.max(ir,Math.min(e.timeoutMs,
Math.floor(n*sr)))}}function Wr(e){let n=false;return()=>{if(!n&&!e())n=true;return!n}}const lr=({home:e,sessionId:n,repoKey:t,repoSlug:s,credential:i,unasked:r})=>()=>!ke(
e,n)&&rn(e,i)&&(r===true||nn(e,n,t,s??"")==="granted");const ur=(e,{held:n,until:t},s)=>e.fileKey==="main"&&n!==null&&n.damaged!==true&&t===void 0&&n.to>=s&&(e.
commits?.count??0)+(e.rewrites?.length??0)+(e.inferredRewrites?.length??0)===0;async function mr(e,n,t,s){const i=await cr({...e,final:false},n,t,s);if(i.kind===
"attempted"?i.disposition!=="ok"||i.more===true||i.stuck!==void 0:i.kind!=="nothing-to-send"||i.why!==void 0)return i;if(e.beforeRequest!==void 0&&!e.beforeRequest())
return{kind:"nothing-to-send",why:"lock-lost"};const r={repoKey:e.repoKey,sessionId:e.sessionId};const d=$(e.home,r);if(V(d,e.fileKey).sentOffset<n)return i;if(!N(
e.home,r,{...d,finalized:{at:e.nowMs,ack:"already"}}))return{kind:"nothing-to-send",why:"unwritable"};if(i.kind==="attempted")return{...i,finalAck:"already"};return{
kind:"attempted",disposition:"ok",detail:null,finalAck:"already",inferredStored:null,inferredSetAsidePairs:0}}async function cr(e,n,t,s){const i=lr(e);const r={
...e,maySend:()=>i()&&(e.maySend===void 0||e.maySend())};const d=r.clock??Date.now;const a=d();const u=()=>r.nowMs+d()-a;const y={repoKey:r.repoKey,sessionId:r.
sessionId};if(ke(r.home,r.sessionId))return{kind:"nothing-to-send",why:"declined"};if(en(r.home,y,r.fileKey,n))return{kind:"nothing-to-send",why:"declined"};let p;
try{if(An(r.transcriptPath)!==null&&!Sn(r.home,r.transcriptPath))return{kind:"nothing-to-send",why:"read-failed"};const{sentOffset:E,resumeRetold:B}=V($(r.home,
y),r.fileKey);p=wn(r.home,r.transcriptPath,E,B===true&&E<=n);const h=gn(r.home,r.env,r,r.transcriptPath,r.fileKey);if(h.length>0)p={...p,off:h}}catch{return{kind:"\
nothing-to-send",why:"read-failed"}}if(r.final===true&&ur(r,p,n))return mr(e,n,t,s);if(s===void 0)return se(r,n,t,void 0,p,u);let g=r;let L;let M=0;let k=0;let C=null;
const I=(E,B=false)=>E.kind!=="attempted"?E:{...E,...E.conversationId===void 0&&L!==void 0?{conversationId:L}:{},...M>0?{recordsTooLarge:M}:{},...k>1?{deltas:k}:
{},...B?{more:true}:{}};for(;;){const E=V($(r.home,y),r.fileKey).sentOffset;const B=E>n?0:E;let h;try{h=await se(g,n,t,s,p,u)}catch{h={kind:"nothing-to-send",why:"\
read-failed"}}if(h.kind!=="attempted"){if(C===null)return h;const z=h.kind==="nothing-to-send"?h.why:void 0;const _=I(C);return _.kind==="attempted"&&(z==="read\
-failed"||z==="unwritable")?{..._,stuck:z}:_}k+=1;M+=h.recordsTooLarge??0;L??=h.conversationId;if(h.disposition!=="ok"&&h.recordsTooLarge===void 0&&h.refusalGivenUp!==
true&&h.closedFront!==true)return I(h);const F=V($(r.home,y),r.fileKey).sentOffset;if(F<=B&&h.closedFront!==true)return I(h);const c=(h.recordsTooLarge!==void 0||
h.refusalGivenUp===true)&&F>=n&&r.final===true;if(F>=n&&!c)return I(h);if(r.oneDelta===true||de(r)<De||r.mayContinue!==void 0&&!r.mayContinue())return I(h,true);
C=h;let o={};if(r.reloadCommits!==void 0){try{o=r.reloadCommits()??{commits:{shas:[],attributions:[],files:[],count:0}}}catch{o={commits:{shas:[],attributions:[],
files:[],count:0}}}}g={...r,...o,readConversationId:r.readConversationId===true&&L===void 0}}}export{te as CAPTURE_NOT_APPROVED,Te as COMMITS_AT_HEADER,Bn as DEFAULT_INGEST_URL,Vn as LEAN_OMIT_HEADERS,Yn as MAX_ERROR_BODY_BYTES,Pe as UUID_SHAPE,Oe as buildIngestHeaders,
Xn as commitTimeSlots,J as credentialFingerprint,cr as deliver,jr as ingestUrl,ve as isAllowedIngestUrl,Vr as isHeldDelivery,Xr as isWaiting,tr as noteNotGranted,
er as parseCredentialExpires,xn as parseGrantEpoch,nr as parseRetryAfterMs,oe as readCappedJson,Ne as send,Wr as stickyBudget};
