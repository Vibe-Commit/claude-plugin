import{closeSync as ae,existsSync as X,openSync as le,readdirSync as ue,statSync as fe}from"node:fs";import{join as V}from"node:path";import{headRef as Z}from"./git.js";
import{deliverSubagents as ce,readSpan as $,recordCutter as J,refusesTarget as ke,sendTimeoutMs as Q,wait as pe}from"./hooks/entry.js";import{UNSCANNED as me,capOf as he,
findSubagentTranscriptsChecked as R,isolationOf as Se,pastCursorOf as ge}from"./session_targets.js";import{onDisk as ye}from"./packed_sessions.js";import{sessionStatePath as we,
subagentFileKey as be,subagentsDir as Ae}from"./paths.js";import{deliver as Y,stickyBudget as Ie}from"./post.js";import{MAX_CLOSING_SHAS as Oe,MAX_SPOOLED_SHAS as ve,
deleteInferredSpool as Ce,inferredFullyResolved as Me}from"./spool.js";import{checkoutKeyHeaderFor as Ne}from"./line_keys.js";import{fileState as _,loadSessionState as K,
pruneDeliveredEndHold as De}from"./state.js";import{uploadIdentity as Re}from"./upload_account.js";import{readSpoolUnion as ee}from"./spool_union.js";const _e=6e4;
const Ke=8;const ne=[1e3,3e3];function en(e,n,t){return He(e,n,t)}function Ee(e,n,t){return t?.isolates===true?{...e,past:ge(e,n)}:e}function He(e,n,t){const l=Ee(
Se(e,t?.record),n,t);return{projectKey:e.ledgerKey,redactionRoots:e.redactionRoots,repoSlug:e.slug,worktrees:e.worktrees.length>0?e.worktrees:[e.ledgerKey],allowNeverCaptured:true,
...e.kind==="folder"?{sizeCap:n}:t?.capRepos===true?{sizeCap:t.unscannedSubagents===true?{...n,[me]:Infinity}:n}:{},isolation:l,target:e}}const Te=64;function xe(e){
if(e.kind==="stopped")return true;return e.kind==="attempted"&&(e.disposition==="later"||e.disposition==="fatal")}const te=e=>{if(e.kind==="attempted")return e.
stuck;return e.kind==="nothing-to-send"&&(e.why==="read-failed"||e.why==="unwritable")?e.why:void 0};function Fe(e,n,t,l,C=R(e,n,t)){const u=c=>{try{c();return false}catch(h){
return h.code!=="ENOENT"}};const{found:I,listFailed:O}=C;const d=Ae(t);if(O)return{path:d!==null&&X(d)?d:null};for(const{path:c,fileKey:h,size:S}of I){if(l!==null&&
_(l,h).sentOffset===S)continue;if(u(()=>ae(le(ye(c),"r"))))return{path:c}}let f=[];try{if(d!==null)f=ue(d)}catch{}const v=f.find(c=>be(c)!==null&&u(()=>fe(V(d,c))));
return v===void 0?null:{path:V(d,v)}}function ze(e,n,t){return new Map(R(e,n,t).found.map(l=>[l.fileKey,l.size]))}function Be(e){const n=t=>t.kind==="attempted"&&
t.refusalHeld===true?t.retryAfterMs??0:-1;return e.filter(xe).sort((t,l)=>n(t)-n(l))[0]}async function nn(e){const{home:n,env:t,url:l,credential:C,projectKey:u,
redactionRoots:I,repoSlug:O,sessionId:d,transcriptPath:f,eof:v}=e;const c={repoKey:u,sessionId:d};if(!e.allowNeverCaptured){const o=we(n,c);if(o===null||!X(o))return{
kind:"never-captured"}}const h=e.worktrees??[u];const S=e.isolation??{kind:"repo",ownRoots:I};const T=()=>{if(e.byWorker!==true)return{};const o=Ne(n,Re(n,{url:l,
env:t}),d,{kind:S.kind,slug:O,worktrees:h,...S.multi===true?{multi:true}:{}});return o===null?{}:{checkoutKey:o}};const x=()=>ee(n,d,u,h,e.asOfAt,e.seal?Oe:void 0);
const N=x();const F=N.commits;const z=F.count>ve;const re=z?{pairs:[]}:N.rewrites;const B=z?{pairs:[],groups:[]}:N.inferred;const oe={env:t,home:n,nodeVersion:e.
nodeVersion,agentId:e.agentId,readStdin:async()=>""};const ie={sessionId:d,transcriptPath:f,cwd:e.cwd,eventName:"Stop"};const E=e.sendBudgetMs??_e;const g=e.heartbeat;
const y=()=>g===void 0||g();const b=e.mayContinue===void 0?void 0:Ie(e.mayContinue);const G=()=>b===void 0||b();if(!y())return{kind:"lock-lost"};const D=e.byWorker===
true;const P=D||!e.seal?void 0:e.subagentsAtStart??ze(n,t,f);const U=(o=R(n,t,f))=>{const a=D?null:Fe(n,t,f,K(n,c),o);return a===null?null:{kind:"subagents-held",
delivery:{kind:"nothing-to-send",why:"read-failed"},...a.path===null?{}:{path:a.path}}};const W=U();if(W!==null)return W;const H=new Map;let q=false;for(let o=0,
a=Te;o<a;o+=1){if(!y())return{kind:"lock-lost"};if(o>0&&!G())return{kind:"paused"};const s=await ce({ctx:oe,input:ie,url:l,credential:C,projectKey:u,redactionRoots:I,
repoSlug:O,startedAt:Date.now(),sendBudget:E,byHook:false,...e.sizeCap===void 0?{}:{sizeCap:e.sizeCap},skip:H,isolation:S,...g===void 0?{}:{heartbeat:g},...b===
void 0?{}:{mayContinue:b}});if(!y())return{kind:"lock-lost"};const A=s.deliveries.find(ke);if(A!==void 0)return{kind:"not-delivered",delivery:A};const k=Be(s.deliveries)??
s.deliveries.find(i=>D?te(i)==="unwritable":te(i)!==void 0);if(k!==void 0)return{kind:"subagents-held",delivery:k,path:s.asked[s.deliveries.indexOf(k)].path};if(s.
deliveries.length===0){q=true;break}s.deliveries.forEach((i,m)=>{if(i.kind!=="attempted"||i.stuck!==void 0)H.set(s.asked[m].fileKey,s.asked[m].size)});if(o===0)
a+=s.files.length}const L=Date.now();if(!y())return{kind:"lock-lost"};if(!G())return{kind:"paused"};if(!D||!q){const o=R(n,t,f);const a=U(o);if(a!==null)return a;
const s=K(n,c);const A=o.found.find(({fileKey:k,size:i})=>{const{sentOffset:m}=_(s,k);if(P!==void 0&&m<i&&i!==P.get(k))return true;const p=e.sizeCap===void 0?i:
Math.min(i,he(e.sizeCap,k));return H.get(k)!==p&&(m<p||m>i&&p>0)});if(A!==void 0)return{kind:"subagents-held",delivery:{kind:"nothing-to-send",why:"subagents-le\
ft"},path:A.path}}const r=await Y({home:n,env:t,url:l,credential:C,repoKey:u,repoSlug:O,sessionId:d,fileKey:"main",transcriptPath:f,...T(),timeoutMs:e.requestTimeoutMs??
Q(E,Date.now()-L),nowMs:Date.now(),head:Z(u),commits:F,commitFiles:S.kind==="repo",rewrites:re.pairs,inferredRewrites:B.pairs,inferredGroups:B.groups,spoolSources:N.
sources,reloadCommits:()=>{const o=x();return{commits:o.commits,spoolSources:o.sources}},...e.seal?{final:true}:{},byHook:false,...g===void 0?{}:{beforeRequest:g},
...b===void 0?{}:{mayContinue:b}},v,(o,a)=>$(f,o,a,I,n,t,S),J(f));if(r.kind==="stopped")return{kind:"stopped"};if(!y()&&(r.kind==="nothing-to-send"||_(K(n,c),"m\
ain").sentOffset<v)){return{kind:"lock-lost"}}if(r.kind==="attempted"&&r.disposition==="ok"&&r.more===true&&b!==void 0)return{kind:"paused"};if(!e.seal){return r.
kind==="nothing-to-send"||r.kind==="attempted"&&r.disposition==="ok"?{kind:"delivered",delivery:r}:{kind:"not-delivered",delivery:r}}if(r.kind!=="attempted"||r.
disposition!=="ok")return{kind:"not-delivered",delivery:r};if(r.stuck!==void 0&&r.finalAck===null)return{kind:"not-delivered",delivery:{kind:"nothing-to-send",why:r.
stuck}};if(r.finalAck==="sealed"||r.finalAck==="already"){if(y())Ge(n,c);let o=r.inferredSetAsidePairs;let a=null;let s=0;const A=_(K(n,c),"main").lean;for(let k=0;!A&&
k<Ke;k+=1){if(!y())break;const i=ee(n,d,u,h,e.asOfAt);const m=i.rewrites;const p=i.inferred;if(m.pairs.length===0&&p.pairs.length===0)break;const M=p.groups.length>
0?`${p.groups[0].successor}:${p.groups[0].patchId}`:null;if(M!==null&&M===a&&s>=1&&s<=ne.length){await pe(ne[s-1])}const w=await Y({home:n,env:t,url:l,credential:C,
repoKey:u,repoSlug:O,sessionId:d,fileKey:"main",transcriptPath:f,...T(),timeoutMs:e.requestTimeoutMs??Q(E,Date.now()-L),nowMs:Date.now(),head:Z(u),rewrites:m.pairs,
inferredRewrites:p.pairs,inferredGroups:p.groups,spoolSources:i.sources,final:true,byHook:false,...g===void 0?{}:{beforeRequest:g}},v,(se,de)=>$(f,se,de,I,n,t,S),
J(f));if(w.kind!=="attempted"||w.disposition!=="ok")break;o+=w.inferredSetAsidePairs;if(w.finalAck!=="sealed"&&w.finalAck!=="already")break;if(p.pairs.length>0&&
w.inferredStored===null)break;const j=p.pairs.length;if(M!==null&&j>0&&w.inferredStored!==null&&w.inferredStored!==j){s=M===a?s+1:1;a=M}else{a=null;s=0}}for(const k of y()&&
e.byWorker!==true?[u,...h.filter(i=>i!==u)]:[]){const i={repoKey:k,sessionId:d};if(Me(n,i))Ce(n,i)}return{kind:r.finalAck,delivery:r,setAsidePairs:o}}if(r.finalAck===
"refused")return{kind:"refused",delivery:r};return{kind:"unacknowledged",delivery:r}}function Ge(e,n){De(e,n)}export{_e as SEND_BUDGET_MS,nn as closeSession,en as closeSpecOf,Ee as observedIsolation,ze as subagentSizes,Fe as unreadableSubagents};
