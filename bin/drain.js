import{randomBytes as qe}from"node:crypto";import{chmodSync as Ve,closeSync as ke,existsSync as Ge,fsyncSync as Se,mkdirSync as Ie,openSync as Me,readdirSync as Je,
readFileSync as Xe,realpathSync as ve,renameSync as Ye,rmSync as Qe,statSync as B,unlinkSync as Ae,utimesSync as Ze,writeSync as et}from"node:fs";import{basename as tt,
dirname as V,join as nt}from"node:path";import{admitsTranscript as st,agentForTranscript as se,canonicalHookEvent as be,dialectFor as G}from"./agents/registry.js";
import{loadCredential as it}from"./credential.js";import{forgetFirings as rt,readCursor as Oe,readFirings as ie,writtenSince as ot}from"./firing.js";import{HELD_ASK_MS as at,
isHeld as dt}from"./holds.js";import{isWaiting as lt}from"./post.js";import{DRAIN_EXAMINE_MAX as ut,DRAIN_FORGET_MS as ct,deliverFiring as ft,fileSize as mt,findSubagentFiles as re,
wait as _e,withEndHold as Ee,writeOffOwed as pt}from"./hooks/entry.js";import{claimPath as ht,claimSessionWriter as Ne}from"./hooks/fire_lock.js";import{DRAIN_IDLE_MS as P}from"./policy.js";
import{SESSION_END_EVENT as yt}from"./hooks/session_end.js";import{isErased as kt}from"./erased_list.js";import{isOlder as St}from"./locals_first.js";import{wasLocalOnce as It}from"./mode.js";
import{packedCopyOf as Mt,sessionFileStem as oe,sessionFiringsPath as vt,uploaderDrainHourPath as At}from"./paths.js";import{REQUEST_TIMEOUT_MS as Te,SESSION_BEAT_MS as bt,
SESSION_LOCK_STALE_MS as we,closeForSeal as Ot,refusalHoldOf as _t,refusalHolds as Et,sealGuardAllows as xe,sealOutcome as Nt,servesThisAccount as Tt}from"./replay.js";
import{dialectIsolates as wt,findSubagentTranscriptsChecked as xt,listTargetRecords as Kt,loadTargetRecord as Ct,resolveTargets as Dt,stopKeyOf as Ft,LockLostError as Ht}from"./session_targets.js";
import{scaledMs as Bt}from"./timer_scale.js";import{fileState as R,gapsOf as Pt,loadSessionState as ae,pruneDeliveredEndHold as Rt,sealIsCurrent as gt,trimEndHold as zt}from"./state.js";
import{isOwnRest as Lt,timesOf as Ut}from"./typed_prompts.js";import{hadOneAccount as Wt}from"./upload_account.js";const Ke=64*1024*1024;const C=256*1024*1024;const $t=36e5;
const de=6e4;const jt=5e3;const qt=1e3;function Vt(e){Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,e)}function Gt(e,n){const t=`${e}.${process.pid}\
.${qe(4).toString("hex")}.tmp`;try{const s=Me(t,"wx",384);try{et(s,n);Se(s)}finally{ke(s)}Ve(t,384);Ye(t,e)}catch(s){try{Ae(t)}catch{}throw s}try{const s=Me(V(e),
"r");try{Se(s)}finally{ke(s)}}catch{}}const Jt=6e4;function Xt(e,n){try{const t=V(e);const s=`${tt(e)}.`;for(const i of Je(t)){if(!i.startsWith(s)||!i.endsWith(
".tmp"))continue;const c=nt(t,i);if(n-B(c).mtimeMs>Jt)Ae(c)}}catch{}}function Ce(e,n){let t;try{t=Xe(e,"utf8")}catch(m){return m.code==="ENOENT"?{kind:"ok",buckets:{},
clamped:false}:{kind:"spent",mine:false}}let s;try{s=JSON.parse(t)}catch{return{kind:"spent",mine:true}}if(s===null||typeof s!=="object")return{kind:"spent",mine:true};
if(typeof s.v==="number"&&s.v>1)return{kind:"spent",mine:false};if(s.v!==1||typeof s.buckets!=="object"||s.buckets===null||Array.isArray(s.buckets))return{kind:"\
spent",mine:true};const i=Math.floor(n/de);const c=Math.floor((n-$t)/de);const l={};let d=false;for(const[m,h]of Object.entries(s.buckets)){const E=Number(m);if(!Number.
isSafeInteger(E)||typeof h!=="number"||!Number.isFinite(h)||h<0)return{kind:"spent",mine:true};if(E>i){l[String(i)]=(l[String(i)]??0)+h;d=true}else if(E>c&&h>0){
l[m]=(l[m]??0)+h}}return{kind:"ok",buckets:l,clamped:d}}function De(e,n,t,s){const i=At(e,n);const c=String(Math.floor(s/de));const l=m=>{try{Ie(V(i),{recursive:true,
mode:448});Gt(i,`${JSON.stringify({v:1,buckets:m})}
`)}catch{}};let d=null;for(const m=Date.now()+qt;d===null;Vt(5)){try{Ie(V(i),{recursive:true,mode:448});d=ht(`${i}.lock`,jt)}catch{d=null}if(d===null&&Date.now()>=
m)break}if(d===null){if(t>0&&Ce(i,s).kind!=="spent")l({[c]:C});return C}try{const m=Ce(i,s);if(m.kind==="spent"){if(m.mine)l({[c]:C+Math.max(0,t)});return C}const h=m.
buckets;if(t>0)h[c]=(h[c]??0)+t;if(t>0||m.clamped){l(h);Xt(i,Date.now())}return Object.values(h).reduce((E,g)=>E+g,0)}finally{d.release()}}function Fe(e,n,t){return De(
e,n,0,t)}function Yt(e,n,t,s){if(t>0)De(e,n,t,s)}function J(e,n,t,s){let i=0;for(const c of n){const l=ae(e.home,{repoKey:c.ledgerKey,sessionId:t});i+=R(l,"main").
sentOffset;for(const d of s)i+=R(l,d.fileKey).sentOffset}return i}const Qt=250;function Zt(e,n){try{return ot(B(e).mtimeMs,n)}catch{return false}}function He(e,n){
const t=oe(n);return ie(e.home,t,Oe(e.home,t).offset).firings.length>0}function en(e,{sessionId:n,owner:t}){const s=oe(n);const i=ie(e.home,s,0).firings.at(-1)?.
firing;if(i!==void 0)return i.id===e.identity;const c=e.env.VIBECOMMIT_TOKEN?.trim()??"";return c===""&&(t===void 0?Wt(e.home):t===e.identity)}function Be(e,n,t){
const s=oe(n.sessionId);const i=Oe(e.home,s).offset;try{B(vt(e.home,s))}catch(d){return d.code==="ENOENT"?{kind:"legacy"}:{kind:"defer"}}const c=ie(e.home,s,0).
firings;if(c.length===0)return{kind:"defer"};const l=c.filter(d=>d.end<=i).at(-1)?.firing;if(l===void 0||l.id!==e.identity||!tn(l.transcript,t))return{kind:"def\
er"};return{kind:"capped",last:l,eof:l.eof,sub:l.sub,at:l.at,prior:l.prior}}function Pe(e,n,t,s){return i=>xe(e,n,t,Math.min(i,s))}function tn(e,n){if(e===n)return true;
try{return ve(e)===ve(n)}catch{return false}}function nn(e,n,t){const s=new Map(n.filter(i=>t-i.mtimeMs>=P).map(i=>[i.fileKey,i.size]));try{const i=B(e);if(t-i.
mtimeMs>=P)s.set("main",i.size)}catch{}return s}function sn(e,n,t){if(e.kind!=="capped"||e.sub===void 0)return t.size;return Math.min(t.size,Ee(n,t.fileKey,e.sub[t.
fileKey]??0))}function rn(e,n,t){if(G(se(e.home,e.env,n)).eventNames.SessionEnd!==null)return false;const{found:s,listFailed:i}=xt(e.home,e.env,n,"sizes");return!i&&
s.every(c=>t-c.mtimeMs>=P)}const Re=(e,n,t)=>gt(ae(e.home,{repoKey:n.ledgerKey,sessionId:t}));function le(e,n,t,s,i,c,l){if(l.kind!=="capped")return null;const d=l.
last;if(be(G(d.agent),d.event)!==yt&&!rn(e,t,c))return null;let m;try{m=B(t).mtimeMs}catch{return null}if(c-m<P)return null;if(i.every(h=>Re(e,h,n.sessionId)))return null;
if(!xe(e,t,d.eof,s))return null;if(St(e.home,d.at)&&!Lt(t,d.eof,s,d.at,Ut(e.home,e.env,t)))return null;return{at:d.at,agent:d.agent}}async function Tn(e,n,t=Date.
now){if(n.bytes>=Ke)return{kind:"idle"};if(Fe(e.home,e.identity,t())>=C)return{kind:"idle"};const s=()=>({order:Kt(e.home).sort((o,M)=>o.mtimeMs-M.mtimeMs).map(
({path:o,record:M})=>({path:o,sessionId:M.sessionId})),examined:new Set,sentBack:new Set});n.pass??=s();const i=n.refusedUntil??=new Map;for(const[o,M]of i)if(M<=
t())i.delete(o);const c=()=>n.pass.order.filter(o=>!n.pass.examined.has(o.path)&&!i.has(o.path));let l=c();if(l.length>0&&l.every(o=>n.pass.sentBack.has(o.path))){
n.pass=s();l=c()}const d=n.pass;const m=l.slice(0,ut);const h=o=>{d.examined.delete(o);d.sentBack.add(o);const M=d.order.findIndex(r=>r.path===o);if(M!==-1)d.order.
push(...d.order.splice(M,1))};const E=(o,M)=>{i.set(o,t()+M);h(o)};const g=o=>{n.bytes+=o;Yt(e.home,e.identity,o,t())};const ge=t();const D=n.searching??=new Set;
for(const{path:o,sessionId:M}of m){if(t()-ge>=Qt)return{kind:"scanned"};d.examined.add(o);const r=Ct(e.home,M);if(r===null)continue;const O=t();if(O-r.firedAt<P)
continue;if(He(e,r.sessionId)||kt(e.home,r.sessionId))continue;const y=()=>{try{Ze(o,new Date,new Date)}catch{}};const z=()=>{if(O-r.firedAt>ct){try{Qe(o);rt(e.
home,r.sessionId)}catch{}}else{y()}};if(r.transcriptPath===null){y();continue}const f=r.transcriptPath;if(!en(e,r)){y();continue}const F=!wt(e.home,e.env,f);if(F&&
G(se(e.home,e.env,f)).eventNames.SessionEnd!==null){z();continue}if(Ge(f)&&!st(e.home,e.env,f)){y();continue}const L={env:e.env,home:e.home,nodeVersion:e.nodeVersion,
...e.selfPath===void 0?{}:{selfPath:e.selfPath},agentId:"claude-code",readStdin:()=>Promise.resolve("")};const I=mt(f);if(I===null&&Mt(f)!==null){z();continue}if(I===
null){const S=await Ne(e.home,r.sessionId,{staleAfterMs:we,deadlineAtMs:0,wait:_e});if(S===null){y();continue}try{pt(e.home,r,O)}finally{S.release()}z();continue}
const X=r.targets.filter(S=>r.stopped[Ft(S)]===void 0);const U=!D.has(o)&&Zt(o,O-Bt(at))?X.filter(S=>!dt(e.home,S.slug,O)):X;const Y=U.length<X.length;const ze=re(
L,f);const N=Be(e,r,f);if(N.kind==="defer"){y();continue}const ue=S=>{const v=ae(e.home,{repoKey:S.ledgerKey,sessionId:r.sessionId});return v.endHold!==null||R(
v,"main").sentOffset<(N.kind==="capped"?Math.min(I,Ee(v,"main",N.eof,Pe(e,f,N.eof,I))):I)||ze.some(u=>R(v,u.fileKey).sentOffset<sn(N,v,u)||u.size<R(v,u.fileKey).
sentOffset)};const Le=U.some(ue);const Q=le(e,r,f,I,U,O,N);if(F&&Q===null){if(!Y)z();continue}if(!Le&&(r.settled||Y)&&Q===null){if(!Y)y();continue}const T=await Ne(
e.home,r.sessionId,{staleAfterMs:we,deadlineAtMs:0,wait:_e});if(T===null){y();continue}let p=N;let _=Q;if(He(e,r.sessionId)){T.release();y();continue}p=Be(e,r,f);
if(p.kind==="defer"){T.release();y();continue}_=le(e,r,f,I,U,O,p);if(F&&_===null){T.release();y();continue}const Ue=p.kind==="capped"?Math.min(I,p.eof):I;const b=t();
const ce=setInterval(()=>T.refresh(),bt);ce.unref();try{const S=it({env:e.env,home:e.home});if(S.kind!=="ok"||!Tt(e,S.credential))return{kind:"fatal",elapsedMs:0};
const v=()=>T.refresh();let u;try{u=Dt({home:e.home,env:e.env,sessionId:r.sessionId,transcriptPath:f,turnEndCwd:F&&p.kind==="capped"?p.last.cwd:null,mode:"turn",
nowMs:t(),drain:true,heartbeat:v})}catch(a){if(a instanceof Ht)continue;throw a}if(u.gotFurther&&u.targets.length>0)D.add(o);else D.delete(o);if(u.targets.length===
0){y();continue}if(_!==null)_=le(e,r,f,I,u.targets,O,p);if(F&&_===null){y();continue}const We={sessionId:r.sessionId,transcriptPath:f,cwd:"",eventName:"Stop"};const W=re(
L,f);const $e=u.targets;const fe=()=>$e.reduce((a,k)=>a+Pt(e.home,{repoKey:k.ledgerKey,sessionId:r.sessionId}),0);const je=fe();const $=a=>({kind:"delivered",bytes:a,
elapsedMs:t()-b,...fe()>je?{wroteOff:true}:{}});if(v()){const a=nn(f,re(L,f,"sizes"),O);for(const k of u.targets)zt(e.home,{repoKey:k.ledgerKey,sessionId:r.sessionId},
a)}const Z=J(e,u.targets,r.sessionId,W);const me=()=>{const a=Math.max(0,J(e,u.targets,r.sessionId,W)-Z);return n.bytes+a<Ke&&Fe(e.home,e.identity,t())+a<C};let j=null;
if(It(e.home)){const a=p.kind==="capped"?{at:p.at,event:be(G(p.last.agent),p.last.event),main:p.eof,rest:_===null?p.eof:I,sub:p.sub}:null;const{localPartFirst:k}=await import("./history_first.js");
const A=await k({home:e.home,env:e.env,url:e.url,credential:S.credential,sessionId:r.sessionId,transcript:f,targets:u.targets,agent:se(e.home,e.env,f),timeoutMs:e.
requestTimeoutMs??Te,heartbeat:v,hook:a});if(A?.kind==="some"){u={...u,targets:u.targets.filter(({ledgerKey:w})=>!A.waits.has(w)&&!A.held.has(w))};j=A.only?.sub??
null;if(u.targets.length===0){y();continue}}if(A?.kind==="lost")continue;if(A?.kind==="later"){y();if(A.held===true)continue;h(o);return{kind:"later",session:r.
sessionId,elapsedMs:t()-b,...A.retryAfterMs===void 0?{}:{retryAfterMs:A.retryAfterMs}}}}if(_!==null){let a=false;let k=false;let A=false;let w;for(const ne of u.
targets){if(Re(e,ne,r.sessionId)&&!ue(ne))continue;const q=await Ot({cfg:e,target:ne,resolution:u,sessionId:r.sessionId,transcript:f,size:I,at:_.at,cwd:"",agent:_.
agent,credential:S.credential,allowNeverCaptured:true,heartbeat:v,mayContinue:me});if(q.kind==="paused"){A=true;break}if(q.kind==="unacknowledged"){a=true;k=true;
continue}const ye=_t(q);if(ye!==null){w=Math.min(w??Infinity,ye);continue}const x=Nt(q);if(x===null)continue;if(x.kind==="sealed"){k=true;continue}if(x.kind==="\
fatal")return{kind:"fatal",elapsedMs:t()-b};if(x.kind==="lost")break;y();h(o);return{kind:"later",session:r.sessionId,elapsedMs:t()-b,...x.kind==="later"&&x.retryAfterMs!==
void 0?{retryAfterMs:x.retryAfterMs}:{}}}const K=Math.max(0,J(e,u.targets,r.sessionId,W)-Z);g(K);y();if(A)return K>0?$(K):{kind:"idle"};if(w!==void 0){E(o,w);return K>
0?$(K):{kind:"refused",session:r.sessionId,elapsedMs:t()-b}}if(a){h(o);return{kind:"held",session:r.sessionId,elapsedMs:t()-b}}if(k)return $(K);continue}const ee=await ft(
{ctx:L,input:We,url:e.url,credential:S.credential,resolution:u,eof:Ue,event:null,isSessionEnd:false,pace:{kind:"unbounded",timeoutMs:e.requestTimeoutMs??Te},keepEndMark:true,
...p.kind==="capped"?{eofIsCeiling:true,pin:{at:p.at,prior:p.prior},holdAllows:j!==null?()=>false:Pe(e,f,p.eof,I),...j!==null?{subCap:j}:p.sub===void 0?{}:{subCap:p.
sub}}:{},heartbeat:v,mayContinue:me});const pe=ee.some(a=>a.reason.kind==="lock-lost");if(!pe)for(const a of u.targets)Rt(e.home,{repoKey:a.ledgerKey,sessionId:r.
sessionId});const te=Math.max(0,J(e,u.targets,r.sessionId,W)-Z);g(te);if(pe)continue;const H=ee.flatMap(a=>[a.delivery,...a.subagents.deliveries]);if(ee.some(a=>a.
reason.kind==="fatal")||H.some(a=>a.kind==="attempted"&&a.disposition==="fatal")){return{kind:"fatal",elapsedMs:t()-b}}const he=Et(H);if(H.some(a=>a.kind==="att\
empted"&&a.disposition==="later"&&a.refusalHeld!==true&&!lt(a))){y();h(o);const a=H.flatMap(k=>k.kind==="attempted"&&k.disposition==="later"&&k.refusalHeld!==true&&
k.retryAfterMs!==void 0?[k.retryAfterMs]:[]);return{kind:"later",session:r.sessionId,elapsedMs:t()-b,...a.length===0?{}:{retryAfterMs:Math.max(...a)}}}if(te>0){
d.examined.delete(o);return $(te)}if(he!==null){y();E(o,he);return{kind:"refused",session:r.sessionId,elapsedMs:t()-b}}y();if(H.some(a=>a.kind==="attempted"&&a.
held!==true)){h(o);return{kind:"held",session:r.sessionId,elapsedMs:t()-b}}}finally{clearInterval(ce);T.release();if(D.has(o))d.examined.delete(o)}}if(l.length>
m.length||m.some(({path:o})=>D.has(o)))return{kind:"scanned"};n.pass=void 0;return i.size===0?{kind:"idle"}:{kind:"idle",waitMs:Math.max(0,Math.min(...i.values())-
t())}}export{Ke as DRAIN_CAP_BYTES,C as DRAIN_HOUR_CAP_BYTES,Fe as drainHourBytes,Tn as drainIdleStep,Be as openCap,Yt as recordDrainBytes};
