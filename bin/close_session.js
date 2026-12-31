import{closeSync as le,existsSync as V,openSync as ue,readdirSync as fe,statSync as ce}from"node:fs";import{join as Z}from"node:path";import{deliverSubagents as ke,
readSpan as $,recordCutter as J,refusesTarget as pe,sendTimeoutMs as Q,wait as me}from"./hooks/entry.js";import{UNSCANNED as he,capOf as ye,findSubagentTranscriptsChecked as E,
isolationOf as Se,pastCursorOf as ge}from"./session_targets.js";import{headToName as Y}from"./off_parts.js";import{onDisk as we}from"./packed_sessions.js";import{
sessionStatePath as be,subagentFileKey as Ae,subagentsDir as Ie}from"./paths.js";import{deliver as ee,stickyBudget as Oe}from"./post.js";import{MAX_CLOSING_SHAS as ne,
MAX_SPOOLED_SHAS as ve,deleteInferredSpool as Ce,inferredFullyResolved as Ke}from"./spool.js";import{checkoutKeyHeaderFor as Me}from"./line_keys.js";import{fileState as N,
loadSessionState as D,pruneDeliveredEndHold as Ne}from"./state.js";import{uploadIdentity as De}from"./upload_account.js";import{readSpoolUnion as _e}from"./spool_union.js";
const Re=6e4;const Ee=8;const te=[1e3,3e3];function tn(e,n,t){return He(e,n,t)}function Te(e,n,t){return t?.isolates===true?{...e,past:ge(e,n)}:e}function He(e,n,t){
const s=Te(Se(e,t?.record),n,t);return{projectKey:e.ledgerKey,redactionRoots:e.redactionRoots,repoSlug:e.slug,worktrees:e.worktrees.length>0?e.worktrees:[e.ledgerKey],
allowNeverCaptured:true,...e.kind==="folder"?{sizeCap:n}:t?.capRepos===true?{sizeCap:t.unscannedSubagents===true?{...n,[he]:Infinity}:n}:{},isolation:s,target:e}}
const xe=64;function Fe(e){if(e.kind==="stopped")return true;return e.kind==="attempted"&&(e.disposition==="later"||e.disposition==="fatal")}const re=e=>{if(e.kind===
"attempted")return e.stuck;return e.kind==="nothing-to-send"&&(e.why==="read-failed"||e.why==="unwritable")?e.why:void 0};function ze(e,n,t,s,h=E(e,n,t)){const f=c=>{
try{c();return false}catch(b){return b.code!=="ENOENT"}};const{found:O,listFailed:y}=h;const l=Ie(t);if(y)return{path:l!==null&&V(l)?l:null};for(const{path:c,fileKey:b,
size:K}of O){if(s!==null&&N(s,b).sentOffset===K)continue;if(f(()=>le(ue(we(c),"r"))))return{path:c}}let u=[];try{if(l!==null)u=fe(l)}catch{}const v=u.find(c=>Ae(
c)!==null&&f(()=>ce(Z(l,c))));return v===void 0?null:{path:Z(l,v)}}function Be(e,n,t){return new Map(E(e,n,t).found.map(s=>[s.fileKey,s.size]))}function Ge(e){const n=t=>t.
kind==="attempted"&&t.refusalHeld===true?t.retryAfterMs??0:-1;return e.filter(Fe).sort((t,s)=>n(t)-n(s))[0]}async function rn(e){const n=()=>N(D(e.home,{repoKey:e.
projectKey,sessionId:e.sessionId}),"main");const{sentOffset:t}=n();const s=await Pe(e);if(s.kind!=="delivered"&&s.kind!=="sealed"&&s.kind!=="already")return s;const{
offPart:h}=n();return h?.at===0?{...s,keptOut:"all"}:h?.at===t?{...s,keptOut:"rest"}:s}async function Pe(e){const{home:n,env:t,url:s,credential:h,projectKey:f,redactionRoots:O,
repoSlug:y,sessionId:l,transcriptPath:u,eof:v}=e;const c={repoKey:f,sessionId:l};if(!e.allowNeverCaptured){const o=be(n,c);if(o===null||!V(o))return{kind:"never\
-captured"}}const b=e.worktrees??[f];const K={sessionId:l,repoKey:f,repoSlug:y};const C={...e.isolation??{kind:"repo",ownRoots:O},copy:K};const F=()=>{if(e.byWorker!==
true)return{};const o=Me(n,De(n,{url:s,env:t}),l,{kind:C.kind,slug:y,worktrees:b,...C.multi===true?{multi:true}:{}});return o===null?{}:{checkoutKey:o}};const T=o=>_e(
n,l,f,b,{env:t,repoSlug:y,transcriptPath:u},e.asOfAt,o);const _=T(e.seal?ne:void 0);const z=_.commits;const B=z.count>ve;const oe=B?{pairs:[]}:_.rewrites;const G=B?
{pairs:[],groups:[]}:_.inferred;const se={env:t,home:n,nodeVersion:e.nodeVersion,agentId:e.agentId,readStdin:async()=>""};const ie={sessionId:l,transcriptPath:u,
cwd:e.cwd,eventName:"Stop"};const H=e.sendBudgetMs??Re;const S=e.heartbeat;const g=()=>S===void 0||S();const A=e.mayContinue===void 0?void 0:Oe(e.mayContinue);const P=()=>A===
void 0||A();if(!g())return{kind:"lock-lost"};const R=e.byWorker===true;const U=R||!e.seal?void 0:e.subagentsAtStart??Be(n,t,u);const W=(o=E(n,t,u))=>{const d=R?
null:ze(n,t,u,D(n,c),o);return d===null?null:{kind:"subagents-held",delivery:{kind:"nothing-to-send",why:"read-failed"},...d.path===null?{}:{path:d.path}}};const j=W();
if(j!==null)return j;const x=new Map;let q=false;for(let o=0,d=xe;o<d;o+=1){if(!g())return{kind:"lock-lost"};if(o>0&&!P())return{kind:"paused"};const a=await ke(
{ctx:se,input:ie,url:s,credential:h,projectKey:f,redactionRoots:O,repoSlug:y,startedAt:Date.now(),sendBudget:H,byHook:false,...e.sizeCap===void 0?{}:{sizeCap:e.
sizeCap},skip:x,isolation:C,...S===void 0?{}:{heartbeat:S},...A===void 0?{}:{mayContinue:A}});if(!g())return{kind:"lock-lost"};const I=a.deliveries.find(pe);if(I!==
void 0)return{kind:"not-delivered",delivery:I};const k=Ge(a.deliveries)??a.deliveries.find(i=>R?re(i)==="unwritable":re(i)!==void 0);if(k!==void 0)return{kind:"\
subagents-held",delivery:k,path:a.asked[a.deliveries.indexOf(k)].path};if(a.deliveries.length===0){q=true;break}a.deliveries.forEach((i,m)=>{if(i.kind!=="attemp\
ted"||i.stuck!==void 0)x.set(a.asked[m].fileKey,a.asked[m].size)});if(o===0)d+=a.files.length}const L=Date.now();if(!g())return{kind:"lock-lost"};if(!P())return{
kind:"paused"};if(!R||!q){const o=E(n,t,u);const d=W(o);if(d!==null)return d;const a=D(n,c);const I=o.found.find(({fileKey:k,size:i})=>{const{sentOffset:m}=N(a,
k);if(U!==void 0&&m<i&&i!==U.get(k))return true;const p=e.sizeCap===void 0?i:Math.min(i,ye(e.sizeCap,k));return x.get(k)!==p&&(m<p||m>i&&p>0)});if(I!==void 0)return{
kind:"subagents-held",delivery:{kind:"nothing-to-send",why:"subagents-left"},path:I.path}}const r=await ee({home:n,env:t,url:s,credential:h,repoKey:f,repoSlug:y,
sessionId:l,fileKey:"main",transcriptPath:u,...F(),timeoutMs:e.requestTimeoutMs??Q(H,Date.now()-L),nowMs:Date.now(),head:Y(n,K,f),commits:z,commitFiles:C.kind===
"repo",rewrites:oe.pairs,inferredRewrites:G.pairs,inferredGroups:G.groups,spoolSources:_.sources,reloadCommits:o=>{const d=T(e.seal?ne:o);return{commits:d.commits,
spoolSources:d.sources}},...e.seal?{final:true}:{},byHook:false,...S===void 0?{}:{beforeRequest:S},...A===void 0?{}:{mayContinue:A}},v,(o,d)=>$(u,o,d,O,n,t,C),J(
u));if(r.kind==="stopped")return{kind:"stopped"};if(!g()&&(r.kind==="nothing-to-send"||N(D(n,c),"main").sentOffset<v)){return{kind:"lock-lost"}}if(r.kind==="att\
empted"&&r.disposition==="ok"&&r.more===true&&A!==void 0)return{kind:"paused"};if(!e.seal){return r.kind==="nothing-to-send"||r.kind==="attempted"&&r.disposition===
"ok"?{kind:"delivered",delivery:r}:{kind:"not-delivered",delivery:r}}if(r.kind!=="attempted"||r.disposition!=="ok")return{kind:"not-delivered",delivery:r};if(r.
stuck!==void 0&&r.finalAck===null)return{kind:"not-delivered",delivery:{kind:"nothing-to-send",why:r.stuck}};if(r.finalAck==="sealed"||r.finalAck==="already"){if(g())
Ue(n,c);let o=r.inferredSetAsidePairs;let d=null;let a=0;const I=N(D(n,c),"main").lean;for(let k=0;!I&&k<Ee;k+=1){if(!g())break;const i=T();const m=i.rewrites;const p=i.
inferred;if(m.pairs.length===0&&p.pairs.length===0)break;const M=p.groups.length>0?`${p.groups[0].successor}:${p.groups[0].patchId}`:null;if(M!==null&&M===d&&a>=
1&&a<=te.length){await me(te[a-1])}const w=await ee({home:n,env:t,url:s,credential:h,repoKey:f,repoSlug:y,sessionId:l,fileKey:"main",transcriptPath:u,...F(),timeoutMs:e.
requestTimeoutMs??Q(H,Date.now()-L),nowMs:Date.now(),head:Y(n,K,f),rewrites:m.pairs,inferredRewrites:p.pairs,inferredGroups:p.groups,spoolSources:i.sources,final:true,
byHook:false,...S===void 0?{}:{beforeRequest:S}},v,(de,ae)=>$(u,de,ae,O,n,t,C),J(u));if(w.kind!=="attempted"||w.disposition!=="ok")break;o+=w.inferredSetAsidePairs;
if(w.finalAck!=="sealed"&&w.finalAck!=="already")break;if(p.pairs.length>0&&w.inferredStored===null)break;const X=p.pairs.length;if(M!==null&&X>0&&w.inferredStored!==
null&&w.inferredStored!==X){a=M===d?a+1:1;d=M}else{d=null;a=0}}for(const k of g()&&e.byWorker!==true?[f,...b.filter(i=>i!==f)]:[]){const i={repoKey:k,sessionId:l};
if(Ke(n,i))Ce(n,i)}return{kind:r.finalAck,delivery:r,setAsidePairs:o}}if(r.finalAck==="refused")return{kind:"refused",delivery:r};return{kind:"unacknowledged",delivery:r}}
function Ue(e,n){Ne(e,n)}export{Re as SEND_BUDGET_MS,rn as closeSession,tn as closeSpecOf,Te as observedIsolation,Be as subagentSizes,ze as unreadableSubagents};
