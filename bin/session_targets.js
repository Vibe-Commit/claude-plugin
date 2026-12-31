import{createHash as Gt}from"node:crypto";import{closeSync as sn,constants as Bn,existsSync as _e,fstatSync as xn,lstatSync as Yt,mkdirSync as Ut,openSync as on,
readdirSync as Ee,readFileSync as Fe,readSync as Pn,statSync as rn}from"node:fs";import{dirname as jn,isAbsolute as ln,join as de}from"node:path";import{antigravityChildren as Xt}from"./agents/antigravity.js";
import{findCodexChildren as $t}from"./agents/codex_children.js";import{codexThreadIdOf as Jt}from"./agents/codex_cli.js";import{admitsTranscript as Vt,agentForTranscript as qt,
DIALECTS as dn,dialectFor as Qt,transcriptRoots as Zt}from"./agents/registry.js";import{CALL_LOG_BUDGET_BYTES as Te,DIR_OVERHEAD_BYTES as es,boundedId as me,bytesOf as ns,
storedBytes as Wn}from"./bounded_id.js";import{nearestExistingPhysical as ts,pathTooLong as Hn,physicalPath as ss}from"./physical_path.js";import{commandPlace as os}from"./command_folder.js";
import{invokesGitCommit as Gn}from"./commit_command.js";import{workTreeRootOf as $}from"./work_tree.js";import{commitsOfOff as Yn,offParts as rs}from"./off_parts.js";
import{carriedOver as is,heldAfter as Un}from"./resume/carried_over.js";import{backgroundRefs as ls,callReachesConversationFolder as ds,callSkipKeys as us,inputNamesConversationFolder as fs,
startedBackgroundTask as cs}from"./conversation_files.js";import{ALL_UNKNOWN as un,CodexTracker as Xn,CONVERSATION_FILE as as,endsCommit as ps,COMMIT_IN as fn,COMMIT_UNREAD as cn,
DROPPED_CALL as $n,IdMap as Jn,fileChangePaths as We,settledCommit as hs,UNJUDGED_FILE as Ce,boundedIdEntries as He,carriesNames as ms,poisonRepeated as an,folderFromValue as ys,
lookupIn as Ge,placesIn as gs,ownFoldersOf as Vn,recordFolders as pn}from"./codex_folders.js";import{writeFileAtomic as ws}from"./atomic_write.js";import{captureStanding as Ye,
normalizeSlug as Ne}from"./consent.js";import{folderStandingOf as qn}from"./folder_grants.js";import{strictRepoSlug as Qn,unlessSilent as ks}from"./git.js";import{
identityOfEnv as vs}from"./line_keys.js";import{announcedSubagentFileKey as Ss,isInside as Zn,isInsideAny as bs,planFolders as Os,repoKeyDigest as hn,sessionFileStem as As,
sessionsRoot as Is,sessionStatePath as Ms,sessionTargetsPath as et,subagentFileKey as _s,subagentsDir as nt,targetsDir as ye}from"./paths.js";import{onDisk as mn}from"./packed_sessions.js";
import{confinementRoots as Es,resolveProjectKeys as tt}from"./project.js";import{redactSpan as Fs,rulesFor as Ts,rulesForTranscript as st,WRITES as Cs}from"./redact.js";
import{outsideCommits as Ns}from"./outside_commits.js";import{insertSpool as Ls,readPending as ot,readSpool as rt}from"./spool.js";import{changedFiles as Ks}from"./hooks/post_commit.js";
import{linesFrom as Rs}from"./session_lines.js";import{resolveCaps as Ds}from"./policy.js";import{modeAt as zs}from"./mode.js";import{fileState as yn,loadSessionState as Ue}from"./state.js";
import{MIN_SPAWN_TIMEOUT_MS as Bs,spawnTimeoutMs as xs}from"./spawn_budget.js";const it=64*1024;const lt=8*1024*1024;const Ps=8*1024*1024;const js=5e4;const Er={
cwdKeys:[{path:["cwd"]}],pathKeys:new Set,nestedJsonKeys:new Set};function dt(e,t,n,s,o={}){const r=o.maxLineBytes??Ps;const l=Math.max(o.maxReadBytes??lt,r+it);
let g;try{g=on(mn(e),Bn.O_RDONLY|Bn.O_NONBLOCK)}catch{return{kind:"unreadable"}}try{const v=xn(g);if(!v.isFile())return{kind:"unreadable"};const w=o.maxEnd===void 0?
v.size:Math.min(v.size,Math.max(0,o.maxEnd));const h=o.held??null;const k={held:h,retold:false,...o.until===void 0?{}:{until:o.until},...o.off===void 0?{}:{off:o.
off}};let c=Un(k,t);const a=T=>{if(c!==null&&T>=c.to)c=Un(k,T);return c!==null&&T>=c.from?Math.max(T,Math.min(c.to,w)):T};const O=a(t);const E=h!==null&&n>h.from&&
t<h.to?n+(h.to-Math.max(t,h.from)):n;const A=ut(s,o.first===true);const b=new Set;const C=[];const R=o.maxDistinctHits??js;let d=false;const I=T=>{const j=`${T.
kind}\0${T.value}`;if(b.has(j))return;if(b.size>=R){d=true;return}b.add(j);C.push(T)};const f=[];const u=[];const m={overflow:false};const p=s.codexFolders===true?
{tracker:new Xn({turn:o.codex?.turn??null,sessions:o.codex?.sessions??[],cells:o.codex?.cells??[],openCalls:o.codex?.openCalls??[]},o.codex?.calls??(()=>void 0),
pt,o.codex?.seen,s.shell),changes:[],ended:[],skipped:void 0}:void 0;let S=0;let M=O;let _=[];let L=0;let B=o.continueSkipping===true;let K=false;let z=0;let N=false;
const U=T=>{if(!B){const j=(_.length===1?_[0]:Buffer.concat(_)).toString("utf8");const Y=s.trackCalls===true&&o.first!==true?{at:M,opens:f,closes:u,state:m,...p===
void 0?{}:{codex:p}}:void 0;if(Ws(j,s,A,o.first===true,I,Y))d=true}_=[];L=0;B=false;M=a(T);if(M>=E||o.first===true&&C.length>0)K=true};const H=Buffer.alloc(it);
let W=O;while(!K&&W<w&&(M<E||B)){if(z>=l)break;const T=Pn(g,H,0,Math.min(H.length,w-W),W);if(T<=0)break;z+=T;let j=0;while(j<T&&!K){const Y=H.subarray(0,T).indexOf(
10,j);const V=Y===-1?T:Y;const X=V-j;if(!B){if(L+X>r){B=true;S+=1;_=[];L=0;if(p!==void 0){if(p.tracker.turn!==null)p.changes.push({at:M,dir:null});p.tracker.turn=
null;p.skipped=p.skipped??M}}else if(X>0){_.push(Buffer.from(H.subarray(j,V)));L+=X}}if(Y===-1){j=T}else{const J=W+Y+1;U(J);j=Y+1;if(M!==J){W=M-T;break}}}W+=T;if(B&&
!K)M=W}if(!K&&o.includeUnterminatedTail===true&&W>=w&&!B&&L>0){const T=(_.length===1?_[0]:Buffer.concat(_)).toString("utf8");let j=true;try{JSON.parse(T)}catch{
j=false}if(j)U(w);else N=w===v.size}return{kind:"ok",hits:C,scannedTo:M,oversizeLines:S,capped:d,skipping:B,torn:N,size:w,calls:{opens:f,closes:u,overflow:m.overflow},
folders:{changes:p?.changes??[],sessions:p===void 0?[]:[...p.tracker.sessions],cells:p===void 0?[]:[...p.tracker.cells],ended:p?.ended??[],...p?.skipped===void 0?
{}:{skipped:p.skipped}}}}catch{return{kind:"unreadable"}}finally{try{sn(g)}catch{}}}function ut(e,t){const n=new Set;for(const s of e.cwdKeys){const o=s.path[s.
path.length-1];if(o!==void 0)n.add(o)}if(!t)for(const s of e.pathKeys)n.add(s);if(!t)for(const s of e.nestedJsonKeys)n.add(s);if(!t&&e.trackCalls===true)for(const s of[
"tool_use","tool_result","\\u"])n.add(s);if(!t&&e.places!==void 0)for(const s of["toolCall","bashExecution"])n.add(s);return[...n]}function gn(e,t){const n=[];for(const s of t){
if(s.types!==void 0&&!(typeof e.type==="string"&&s.types.includes(e.type)))continue;let o=e;for(const r of s.path){if(o===null||typeof o!=="object"||Array.isArray(
o)){o=void 0;break}o=o[r]}if(typeof o==="string"&&o!==""){const r=o.startsWith("file://")?ys(o):o;if(r!==null&&r!==""&&!Hn(r))n.push(r)}}return n}function Ws(e,t,n,s,o,r){
if(t.codexFolders!==true&&!n.some(w=>e.includes(w)))return false;let l;try{l=JSON.parse(e)}catch{return false}if(l===null||typeof l!=="object"||Array.isArray(l))
return false;const g=l;for(const w of t.codexFolders===true?Vn(g):gn(g,t.cwdKeys))o({kind:"cwd",value:w});if(s)return false;for(const w of t.places?.(g)??[])o({
kind:"path",value:w});const v=r!==void 0?at(g,t,r,false,o):false;return ge(g,t,o,0)||v}const Hs=24;function ge(e,t,n,s){if(e===null||typeof e!=="object")return false;
if(s>Hs)return true;let o=false;if(Array.isArray(e)){for(const r of e)if(ge(r,t,n,s+1))o=true;return o}for(const[r,l]of Object.entries(e)){if(typeof l==="string"){
if(t.pathKeys.has(r)&&l!=="")n({kind:"path",value:l});else if(t.nestedJsonKeys.has(r)&&Gs(l,t,n,s+1))o=true}else if(ge(l,t,n,s+1)){o=true}}return o}function Gs(e,t,n,s){
try{return ge(JSON.parse(e),t,n,s)}catch{return false}}function Ys(e,t,n){const s=t.codex;if(s===void 0)return false;if(ps(e))s.ended.push(t.at);const o=s.tracker.
turn;const r=s.tracker.step(e,t.at);if(r.turnChange!==void 0&&r.turnChange!==o)s.changes.push({at:t.at,dir:r.turnChange});if(r.open!==void 0){t.opens.push({id:r.
open.id,at:t.at,paths:r.open.paths,tool:r.open.tool,...r.open.files===void 0?{}:{files:r.open.files},...ms(r.open)?{named:true}:{},...r.open.commit===true?{commit:true}:
{}});if(n!==void 0)for(const l of[...r.open.paths,...r.open.evidence??[]])n({kind:"path",value:l})}if(n!==void 0)for(const l of We(e)??[])n({kind:"path",value:l});
if(r.close!==void 0)t.closes.push({id:r.close,at:t.at});return r.open?.overflow===true||r.collapsed===true}const Us=new Set;const Le=e=>e!==null&&typeof e==="ob\
ject"&&!Array.isArray(e);function Xs(e,t,n){const s=Le(e.input)?e.input.command:null;if(n.shell===void 0||e.name!=="Bash"||typeof s!=="string"||typeof t!=="stri\
ng"||!Gn(s))return null;const o=n.shell(s,t);return typeof o==="object"&&$(o.folder,new Map)===null?null:o}const ft=(e,t)=>{const{unread:n,...s}=e;return n!==true||
t?s:{...s,incomplete:true,commit:true}};const ct=e=>e.length>0&&e.every(t=>Le(t)&&t.type==="tool_use"&&typeof t.name==="string"&&Cs.has(t.name));function at(e,t,n,s=false,o){
if(t.codexFolders===true)return Ys(e,n,o);const r=e.message;if(r===null||typeof r!=="object")return false;const l=r.content;if(!Array.isArray(l))return false;const g=e.
type!=="assistant";const v=!g&&ct(l);for(const w of l){if(w===null||typeof w!=="object")continue;const h=w;if(h.type==="tool_use"&&typeof h.id==="string"){const k=new Set;
let c=false;const a=ge(h.input,t,d=>{if(d.kind!=="path")return;if(Hn(d.value))c=true;else k.add(d.value)},0);const O=ns([...k])>Te;if(O)k.clear();const E=us(t.contentKeys??
Us);const A=fs(h.input,E,t.nestedJsonKeys,void 0,typeof h.name==="string"?h.name:null)||ds(h.input,typeof e.cwd==="string"?e.cwd:null,typeof h.name==="string"?h.
name:null);const b=ls(h.input,E);const C=g?null:Xs(h,e.cwd,t);if(C!==null&&typeof C==="object")k.add(C.folder);const R=a||c||O||A||C==="elsewhere";if(k.size>0||
R||s||C!==null||b.length>0){n.opens.push({id:me(h.id),at:n.at,paths:[...k],...R?{incomplete:true}:{},...A?{conversation:true}:{},...v&&!R?{edit:true}:{},...g?{copy:true}:
{},...C===null?{}:C==="unread"?{unread:true}:{commit:true},...b.length>0?{refs:b}:{}})}}else if(h.type==="tool_result"&&typeof h.tool_use_id==="string"){const k=cs(
e);n.closes.push({id:me(h.tool_use_id),at:n.at,...k===null?{}:{background:k}})}}return false}const $s=3;const Js=5;const Vs=8;const qs=8;function Qs(e){const t=e?.
changes;return t===void 0||t.length===0?null:t[t.length-1].dir}const wn=256;const re=4096;const kn=4096;const pt={open:wn,closed:kn,dropped:re};const Zs=4096;function eo(e){
let t=Math.max(0,e.length-Zs);let n=0;const s=o=>es+Buffer.byteLength(o.dir??"","utf8");for(let o=t;o<e.length;o+=1)n+=s(e[o]);while(n>Te&&t<e.length-1){n-=s(e[t]);
t+=1}return e.slice(t).map(o=>({at:o.at,dir:o.dir}))}const no=256;function Xe(e){return{v:1,sessionId:e,launchFolder:null,scan:{},calls:{},folders:{},oversize:false,
failures:{},roots:{},unresolved:[],ledgerOnly:[],targets:[],undecided:[],stopped:{},settled:false,transcriptPath:null,firedAt:0,updatedAt:0}}function $e(e,t){let n;
try{n=Fe(et(e,t),"utf8")}catch{return null}try{const s=JSON.parse(n);if(s===null||typeof s!=="object"||s.v!==1||s.sessionId!==t)return null;return{...Xe(t),...s}}catch{
return null}}function Fr(e){const[t,...n]=e===null?[]:[...new Set([...Object.keys(e.roots),...e.unresolved])].map(s=>e.roots[s]);return t?.state==="repo"&&n.length===
0?t.toplevel:null}function ht(e,t){try{const n=et(e,t.sessionId);Ut(jn(n),{recursive:true,mode:448});ws(n,`${JSON.stringify(t)}
`,384);return true}catch{return false}}function Tr(e,t=ye(e)){let n;try{n=Ee(t)}catch{return[]}const s=[];for(const o of n){if(!o.endsWith(".targets"))continue;
const r=de(t,o);try{const l=JSON.parse(Fe(r,"utf8"));if(l===null||typeof l!=="object"||l.v!==1||typeof l.sessionId!=="string")continue;s.push({path:r,mtimeMs:rn(
r).mtimeMs,record:{...Xe(l.sessionId),...l}})}catch{continue}}return s}function Cr(e,t){let n;try{n=Ee(ye(e))}catch{return[]}const s=new Map;for(const o of n){if(!o.
endsWith(".targets"))continue;let r;try{r=JSON.parse(Fe(de(ye(e),o),"utf8"))}catch{continue}for(const l of r.undecided??[]){if(typeof l?.name!=="string"||typeof l.
at!=="number"||l.at<t)continue;const g=`${l.kind}\0${l.name}`;const v=s.get(g);if(v===void 0||l.at>v.at)s.set(g,l)}}return[...s.values()].sort((o,r)=>o.name<r.name?
-1:1)}function Nr(e,t){let n;try{n=Ee(ye(e))}catch{return[]}const s=new Map;for(const o of n){if(!o.endsWith(".targets"))continue;let r;try{r=JSON.parse(Fe(de(ye(
e),o),"utf8"))}catch{continue}const l=r.stopped;if(l===null||typeof l!=="object")continue;for(const g of r.targets??[]){if(g?.kind!=="folder"||typeof g.folder!==
"string"||typeof g.slug!=="string")continue;const v=l[Qe(g)];if(v===void 0||typeof v.at!=="number"||typeof v.code!=="string"||v.at<t)continue;const w=s.get(g.folder);
if(w===void 0||v.at>w.at)s.set(g.folder,{folder:g.folder,slug:g.slug,at:v.at,code:v.code})}}return[...s.values()].sort((o,r)=>o.folder<r.folder?-1:1)}const we="\
folder:";function to(e){return`${we}${e}`}const vn=new Map;function so(e,t,n){if(!vn.has(n)){const r=ks(()=>tt(n,true));let l=null;if(r!=="silent")vn.set(n,r===
null?null:{keys:r,slugOf:()=>l??=Qn(r.worktree)})}const s=vn.get(n)??null;if(s!==null)return s;const o=$e(e,t)?.targets.find(r=>r.ledgerKey===n||r.worktrees.includes(
n));return o===void 0||o.commonDir===null?null:{keys:{worktree:n,consent:o.commonDir},slugOf:()=>o.slug}}function Lr(e,t,n,s){if(n.startsWith(we))return qn(e,n.
slice(we.length));const o=so(e,t,n);if(o===null)return"undecided";return Ye(e,o.keys,s)==="denied"?"denied":Ye(e,o.keys,()=>o.slugOf()??s)}function oo(e){return`\
local:folder:${Gt("sha256").update(e).digest("hex").slice(0,12)}`}class ce extends Error{constructor(){super("the session writer lock is no longer ours");this.name=
"LockLostError"}}class ro extends ce{constructor(){super();this.name="CommitListBusyError"}}function io(e,t,n,s){const o=($e(e,n)?.targets??[]).map(g=>{const v=Ue(
e,{repoKey:g.ledgerKey,sessionId:n});const w=yn(v,s.fileKey);const h=yn(v,"main");return{ownStarted:w.sentOffset>0||w.backlog.length>0,mainSent:h.sentOffset,mainLastSentAt:h.
lastSentAt,finalizedAt:v.finalized?.at??null}});const r=uo(o,s.createdSec,Date.now(),Ds(t).ageMs);const l=`${n}\0${s.fileKey}`;ke.delete(l);if(r!=="fold"){if(ke.
size>=lo)ke.clear();ke.set(l,r)}return r==="fold"}const ke=new Map;const lo=4096;function Kr(e,t){return ke.get(`${e}\0${t}`)}function Rr(){ke.clear()}function uo(e,t,n,s){
if(e.length===0)return"fold";let o=false;for(const r of e){if(r.ownStarted||r.mainSent===0)return"fold";if(t!==null&&r.mainLastSentAt>0&&(t+1)*1e3>r.mainLastSentAt)
return"fold";if(r.finalizedAt===null){if(n-r.mainLastSentAt<=s)return"fold";o=true}else if(t===null||(t+1)*1e3>r.finalizedAt)return"fold"}return o?"idle":"late"}
function Dr(e,t,n,s="deliver"){return mt(e,t,n,s).found}function mt(e,t,n,s="deliver"){const o=Qt(qt(e,t,n));const r=o.delegatedTranscripts;if(r==="parent-link"){
if(s==="evidence"||s==="plan")return{found:[],listFailed:false};const h=$t(e,t,n,s==="firing-cap"?"candidates":"children");const k=Jt(n);const c=s==="firing-cap"?
h.found:k===null?[]:h.found.filter(a=>io(e,t,k,a));return{found:c.map(({path:a,fileKey:O,size:E,mtimeMs:A})=>({path:a,fileKey:O,size:E,mtimeMs:A})),listFailed:h.
listFailed}}if(o.id==="antigravity"&&(s==="deliver"||s==="sizes")){const h=Xt(n);if(h===null)return{found:[],listFailed:true};const k=h.flatMap(({path:c})=>{const a=Ss(
c);const O=Vt(e,t,c)?rn(c,{throwIfNoEntry:false}):void 0;return a===null||O===void 0||O.size===0&&s!=="sizes"?[]:[{path:c,fileKey:a,size:O.size,mtimeMs:O.mtimeMs}]});
return{found:k.sort((c,a)=>c.mtimeMs-a.mtimeMs),listFailed:false}}if(r!=="discover")return{found:[],listFailed:false};const l=nt(n);if(l===null)return{found:[],
listFailed:false};const g=Zt(e,t);let v;try{v=Ee(l)}catch(h){return{found:[],listFailed:h.code!=="ENOENT"}}const w=[];for(const h of v){const k=_s(h);if(k===null)
continue;const c=de(l,h);if(!bs(g,c))continue;try{const a=rn(c);if(!a.isFile()||a.size===0&&s!=="sizes")continue;w.push({path:c,fileKey:k,size:a.size,mtimeMs:a.
mtimeMs})}catch{}}return{found:w.sort((h,k)=>h.mtimeMs-k.mtimeMs),listFailed:false}}function fo(e,t){const n=nt(e);try{return n!==null&&Yt(de(n,`${t}.jsonl`),{throwIfNoEntry:false})===
void 0}catch{return false}}function co(e,t,n){const s=dn.filter(o=>{const r=o.transcriptRoot(e,t);return Zn(r,n)||n.startsWith(`${r}/`)});return s.length===1&&s[0].
isolatesContentRecords}function ao(e,t,n){const s=dn.filter(r=>Zn(r.transcriptRoot(e,t),n));const o=s.length===1&&s[0].redaction!=="pi"?Ts(s[0].redaction):st(e,
t,n);return{cwdKeys:s.length===1?s[0].cwdKeys:dn.flatMap(r=>r.cwdKeys),pathKeys:o.pathKeys,nestedJsonKeys:o.nestedJsonKeys,contentKeys:o.contentKeys,...s.length===
1&&s[0].redaction==="claude-code"?{trackCalls:true,shell:Sn(e)}:{},...s.length===1&&s[0].redaction==="codex-cli"?{trackCalls:true,codexFolders:true,shell:Sn(e)}:
{},...s.length===1&&s[0].redaction==="antigravity"?{shell:Sn(e)}:{},...o.pi===void 0?{}:{places:o.pi.places}}}const Sn=e=>{const t=new Map;const n=s=>$(s,t);return(s,o)=>{
const r=os(s,o,e,n);return typeof r==="object"&&n(r.folder)===null&&n(o)!==null?"elsewhere":r}};function ve(e){return ts(e)}function Ke(e,t){const n=t?.get(e);if(n!==
void 0)return n;const s=ln(e)&&ve(e)===null;t?.set(e,s);return s}const yt=new WeakMap;function po(e){if(e===void 0)return void 0;let t=yt.get(e);if(t===void 0){
t={sessions:new Map(e.sessions??[]),cells:new Map(e.cells??[])};yt.set(e,t)}return t}function gt(e,t){const n=[];for(const[s,o]of e??[]){const r=o.dirs.filter(g=>g.
at<t);const l=o.unknownAt!==void 0&&o.unknownAt<t?o.unknownAt:void 0;if(t>0&&l===void 0&&(o.tomb===true||s===un)){n.push([s,{dirs:[],unknownAt:t-1,...o.tomb===true?
{tomb:true}:{},...o.files===void 0?{}:{files:o.files},...o.evidence===void 0?{}:{evidence:o.evidence}}]);continue}if(r.length===0&&l===void 0)continue;n.push([s,
{dirs:r,...l===void 0?{}:{unknownAt:l},...o.tomb===true&&l!==void 0?{tomb:true}:{},...o.files===void 0?{}:{files:o.files},...o.evidence===void 0?{}:{evidence:o.
evidence}}])}return n}function wt(e,t){const n=e.tool==="exec_command"&&e.at<(t.commitsFrom??Number.POSITIVE_INFINITY)?[...e.files??[],cn]:e.files;return{tool:e.
tool??"",paths:e.paths,...n===void 0?{}:{files:n},...e.named===true?{named:true}:{}}}function kt(e,t){const n=[];if(e===void 0)return n;for(const s of e.entries){
if(s.at<t&&(s.closedAt===null||s.closedAt>=t)){n.push([s.id,wt(s,e)])}}return n}function Re(e,t,n,s){const o=Je(e,t);if(e!==void 0&&o!==void 0&&(s?o.at<=n:o.at<
n))return wt(o,e);return mo(e,t)}const vt=new WeakMap;function Je(e,t){if(e===void 0)return void 0;let n=vt.get(e);if(n===void 0){n=new Map(e.entries.map(s=>[s.
id,s]));vt.set(e,n)}return n.get(t)}const St=new WeakMap;function bn(e,t,n){if(e===void 0)return false;if(n===0)return false;let s=St.get(e);if(s===void 0){s={entries:new Map(
e.entries.map(r=>[r.id,r.at])),gone:new Set([...e.droppedIds??[],...e.droppedNamed??[],...e.prunedIds??[]])};St.set(e,s)}const o=s.entries.get(t);if(o!==void 0&&
(n===void 0||o<n))return true;return s.gone.has(t)}function ho(e,t,n){const s=Je(e,t.id);return s!==void 0?s.copy!==true&&s.at!==t.at:t.at>=n&&bn(e,t.id)}function mo(e,t){
if(e===void 0)return void 0;if(e.droppedNamedAll===true)return $n;if(e.droppedNamed===void 0)return void 0;let n=bt.get(e);if(n===void 0){n=new Set(e.droppedNamed);
bt.set(e,n)}return n.has(t)?$n:void 0}const bt=new WeakMap;function yo(e,t,n,s){return Re(e.calls===void 0||e.calls===null?void 0:e.calls[t],n,s,false)}function Ot(e,t,n,s){
const o=e.folders?.[t]?.skipped;if(o!==void 0&&o<n&&s>o)return true;if(e.calls===void 0||e.calls===null)return false;const r=e.calls[t];if(r===void 0)return s>0;
return n<=r.horizon&&s>0}function On(e,t,n,s){const o=e.folders?.[t];const r=po(o);return{...s===void 0?{}:{shell:s},turnFolder:()=>An(o?.changes,n),callFolders:l=>{
const g=e.calls===void 0||e.calls===null?void 0:e.calls[t];return Re(g,l,n,false)?.paths},callFiles:l=>{const g=e.calls===void 0||e.calls===null?void 0:e.calls[t];
return Re(g,l,n,false)?.files??[]},ownCall:l=>{const g=e.calls===void 0||e.calls===null?void 0:e.calls[t];return Re(g,l,n,true)},session:l=>Ge(r?.sessions,l,n),
cell:l=>Ge(r?.cells,l,n),sessionPlaces:()=>gs(r?.sessions,n),callsLost:()=>Ot(e,t,n,Number.POSITIVE_INFINITY)}}function An(e,t){if(e===void 0||e.length===0)return null;
let n=0;let s=e.length-1;let o=-1;while(n<=s){const r=n+s>>1;if(e[r].at<=t){o=r;n=r+1}else{s=r-1}}return o===-1?null:e[o].dir}const go=64*1024*1024;const wo=4*1024*
1024;const At=150;const ko=4*1024*1024;const vo=256*1024;function zr(e,t,n={}){const s=n.maxGapBytes??go;const o=n.chunkBytes??wo;const r=n.nowMs??Date.now;const l=n.
maxGapLineBytes??ko;const g=new Map;const v=new Map;const w=new Set(e.ownRoots.map(u=>ve(u)??u));const h=new Map;const k=u=>{const m=h.get(u);if(m!==void 0)return m;
const p=$(u,g);const S=p!==null&&!w.has(p)||Ke(u,v);h.set(u,S);return S};const c=new Map;const a=(u,m,p)=>yo(e,u,m,p);const O=new Map;const E=u=>{let m=O.get(u);
if(m===void 0){m=ut(u,false);O.set(u,m)}return m};let A=null;const b=(u,m)=>{if(A===null||A.fileKey===u&&m<A.at)A={fileKey:u,at:m}};const C=()=>A===null&&e.multi!==
true&&e.above!==true;const R=(u,m,p)=>{const S=c.get(u);const M=S?.tracker;if(S===void 0||M===void 0||m<S.start)return On(e,u,m,p);return{...p===void 0?{}:{shell:p},
turnFolder:()=>M.turn,callFolders:_=>M.callInfo(_)?.paths,callFiles:_=>M.callInfo(_)?.files??[],ownCall:_=>M.callInfo(_),session:_=>Ge(M.sessions,_,m),cell:_=>Ge(
M.cells,_,m),callsLost:()=>Ot(e,u,m,S.start)}};const d=(u,m,p)=>{const S=c.get(u);if(S===void 0||p<S.start)return;const M=S.spec;if(A===null&&e.kind!=="folder"){
let _=(M.codexFolders===true?Vn(m):gn(m,M.cwdKeys)).some(k);const L=!_&&ge(m,M,B=>void(_=_||B.kind==="path"&&k(B.value)),0);if(_||L)b(u,p)}if(M.codexFolders===true){
const _=S.tracker?.step(m,p);if(_?.open!==void 0)S.tracker?.settleCommit(_.open.id,C());if(_?.collapsed===true&&A===null&&e.kind!=="folder")b(u,p);if(A===null&&
e.kind!=="folder"){const L=pn(m,R(u,p,S.spec.shell));if(("dirs"in L?L.dirs:L.evidence??[]).some(k)||"unknown"in L&&L.overflow===true)b(u,p)}}else if(M.trackCalls===
true){const _={at:p,opens:[],closes:[],state:{overflow:false}};at(m,M,_,true);const L=e.calls?.[u];const B=K=>S.held.has(K)||L?.held?.includes(K)===true;for(const K of _.
opens){const z=ft(K,C());const N=S.calls.get(z.id);if(N!==void 0&&(z.copy===true||N.at===z.at))continue;const U=z.copy===true?Je(L,z.id):void 0;if(U!==void 0&&U.
copy!==true)continue;const H=N?.copy===true?void 0:N;const W=z.copy!==true&&(H!==void 0||ho(L,z,t[u]??0));const T=H?.conversation===true||z.conversation===true||
(z.refs??[]).some(B);const j=W||z.incomplete===true||T;S.calls.set(z.id,{at:H?.at??z.at,paths:z.paths,...j?{incomplete:true}:{},...T?{conversation:true}:{},...z.
edit===true&&!j?{edit:true}:{},...z.commit===true||H?.commit===true?{commit:true}:{},...z.copy===true?{copy:true}:{}})}for(const K of _.closes){if(K.background===
void 0)continue;const z=S.calls.get(K.id);const N=z!==void 0?z.conversation===true:L?.entries.some(U=>U.id===K.id&&U.conversation===true)===true;if(N)S.held.add(
K.background)}}};const I=(u,m)=>{u.snap={at:m,...u.tracker===void 0?{}:{tracker:u.tracker.clone()},calls:new Map(u.calls),unreliable:u.unreliable,held:new Set(u.
held)}};const f=(u,m,p)=>{u.unreliable=true;b(m,Math.min(p,u.coveredTo));u.coveredTo=p};return{cursors:t,facts:c,observe:d,multi(u,m){return A!==null&&(A.fileKey!==
u||m>=A.at)},codexEnv:R,begin(u,m,p,S,M,_=null){if(e.calls===void 0||e.calls===null)return false;const L=t[p]??0;const B=e.calls[p];const K=B===void 0||B.overflowed?
L:B.horizon;const z=u.trackCalls===true&&(S<=K||S<(B?.commitsFrom??L));let N=c.get(p);if(M<=L&&!z&&N===void 0)return false;if(N===void 0){const W=z?Math.min(S,L):
L;const T=e.folders?.[p];const j=u.codexFolders===true?new Xn({turn:An(T?.changes,W),sessions:gt(T?.sessions,W),cells:gt(T?.cells,W),openCalls:kt(e.calls?.[p],W)},
Y=>a(p,Y,W),pt,Y=>bn(e.calls===void 0||e.calls===null?void 0:e.calls[p],Y,W),u.shell):void 0;N={start:W,spec:u,coveredTo:W,calls:new Map,unreliable:false,held:new Set,
...j===void 0?{}:{tracker:j}};c.set(p,N)}const U=Math.max(S,N.start);const H=N.snap;if(H!==void 0&&H.at===U){if(H.tracker!==void 0)N.tracker=H.tracker.clone();N.
calls=new Map(H.calls);N.unreliable=H.unreliable;N.held=new Set(H.held);N.coveredTo=U;return true}if(U<N.coveredTo){f(N,p,U);return true}if(U>N.coveredTo){if(U-
N.coveredTo>s){f(N,p,U);I(N,U);return true}const W=E(u);let T=false;const j=(V,X)=>{if(_!==null&&X>=_.from&&X<_.to)return;if(V.length>l){T=true;return}if(V.length>
vo&&n.deadlineAtMs!==void 0&&r()+At>n.deadlineAtMs){T=true;return}const J=V.toString("utf8");if(u.codexFolders!==true&&!W.some(Q=>J.includes(Q)))return;try{const Q=JSON.
parse(J);if(Q!==null&&typeof Q==="object"&&!Array.isArray(Q))d(p,Q,X)}catch{}};let Y;try{Y=on(mn(m),"r");let V=N.coveredTo;let X=Buffer.alloc(0);let J=V;let Q=false;
while(V<S&&!T){if(n.deadlineAtMs!==void 0&&r()+At>n.deadlineAtMs){Q=true;break}const te=Buffer.alloc(Math.min(o,S-V));const he=Pn(Y,te,0,te.length,V);if(he<=0)throw new Error(
"short read");const se=X.length===0?te.subarray(0,he):Buffer.concat([X,te.subarray(0,he)]);V+=he;let ne=0;for(let ue=se.indexOf(10,ne);ue!==-1&&!T;ue=se.indexOf(
10,ne)){j(se.subarray(ne,ue),J+ne);if(!T)ne=ue+1}if(T)break;X=se.subarray(ne);J+=ne;N.coveredTo=J;if(X.length>l)T=true}if(Q||T)f(N,p,S);else{if(X.length>0)j(X,J);
if(T)f(N,p,S);else N.coveredTo=S}}catch{f(N,p,S)}finally{if(Y!==void 0){try{sn(Y)}catch{}}}}I(N,U);return true},end(u,m){const p=c.get(u);if(p!==void 0&&m>p.coveredTo)
p.coveredTo=m}}}function So(e,t){const n=e.kind==="folder"?{kind:"folder",ownRoots:[]}:{kind:"repo",ownRoots:e.redactionRoots};if(t===void 0)return n;if(t===null)
return{...n,multi:true,calls:null};const s=t.launchFolder===null?null:$(t.launchFolder,new Map);const o=s===null||!e.redactionRoots.some(r=>(ve(r)??r)===s);return{
...n,copy:{sessionId:t.sessionId,repoKey:e.ledgerKey,repoSlug:e.slug},multi:e.multi===true,above:o,calls:t.calls,folders:t.folders}}function bo(e,t,n){const s=new Map;
const o=new Map;let r=0;const l=n!==void 0?e.past:void 0;const g=()=>n===void 0?void 0:l?.facts.get(n.fileKey);const v=()=>{if(n===void 0||e.calls===null)return void 0;
const f=e.calls?.[n.fileKey];return f??(l!==void 0&&(l.cursors[n.fileKey]??0)===0?Mt:void 0)};const w=n!==void 0&&n.codex===true;const h=n!==void 0&&n.trackCalls&&
!w&&e.calls!==void 0?{calls:f=>{const u=me(f);const m=Go(v(),u,r);if(typeof m!=="string"||m==="conversation")return m;const p=g();if(p===void 0)return m;const S=p.
calls.get(u);if(S!==void 0&&S.at<r)return S.conversation===true?"conversation":S.incomplete===true?"unknown":S.paths.length===0?"none":S.paths;if(r<p.start)return m;
if(p.unreliable)return"unknown";return p.start===0?"none":m}}:{};const k=f=>typeof f==="string"?g()?.calls.get(me(f))??Je(v(),me(f)):void 0;const c=f=>{if(typeof f!==
"string"||!("calls"in h))return null;const u=k(f);return u?.edit===true&&u.paths.length>0&&u.paths.every(m=>ln(m)&&_e(jn(m))&&$(m,s)!==null)?u.paths:null};const a=f=>(f.
type==="assistant"||f.type==="user")&&Le(f.message)&&Array.isArray(f.message.content)?f.message.content:[];const O=(f,u)=>{const m=a(f).filter(Le);return m.some(
p=>{const S=p.type==="tool_result";const M=k(S?p.tool_use_id:p.type==="tool_use"?p.id:null);const _=M!==void 0&&(M.paths.length>0||M.copy!==true&&(g()?.calls.has(
me(String(S?p.tool_use_id:p.id)))===true||M.at>=(v()?.commitsFrom??Number.POSITIVE_INFINITY)));if(_)return M.commit===true&&(M.incomplete===true||M.paths.some(u));
return S&&"calls"in h&&v()?.commitsFrom!==0&&(g()?.start??1)!==0&&(A.multi===true||e.above===true)})};const E=f=>{const u=a(f);const m=ct(u)?u.map(S=>S.id):u.every(
S=>Le(S)&&S.type==="tool_result")?u.map(S=>S.tool_use_id):[];const p=m.map(c);return p.length===0||p.includes(null)?null:p.flatMap(S=>S??[])};const A={...n!==void 0&&
(e.calls!==void 0||l!==void 0)?{at:f=>void(r=f)}:{},...h};if(l!==void 0&&n!==void 0)A.observe=f=>l.observe(n.fileKey,f,r);if(e.multi!==void 0){const f=e.multi;Object.
defineProperty(A,"multi",{enumerable:true,get:()=>{if(f)return true;return n!==void 0&&l!==void 0&&l.multi(n.fileKey,r)}})}const b=new Set(e.ownRoots.map(f=>ve(
f)??f));const C=new Map;const R=f=>{const u=C.get(f);if(u!==void 0)return u;const m=$(f,s);const p=m!==null&&!b.has(m);C.set(f,p);return p};const d=()=>l!==void 0&&
n!==void 0?l.codexEnv(n.fileKey,r,n.shell):On(e,n?.fileKey??"",r,n?.shell);const I=w&&n!==void 0?{placed:f=>We(f)?.every(u=>!u.includes("\0")&&!Ke(u,o))===true,
namedFiles:f=>{const u=We(f);if(u!==void 0&&u!==null)return u.map(S=>ve(S)??S);const m=g();if(m!==void 0&&m.unreliable&&r>=m.start)return e.kind==="folder"?[Ce]:
[];const p=pn(f,d());return[...p.files??[],...p.inputFiles??[]].flatMap(S=>{if(S===Ce)return[S];if(S===cn)return A.multi===true||e.above===true?[Ce]:[];if(S.startsWith(
fn))return R(S.slice(fn.length))?[Ce]:[];return[ve(S)??S]})}}:{};if(e.kind==="folder"){return Object.defineProperties({hole:f=>$(f,s)!==null,foreignRecord:f=>O(
f,R),...I},Object.getOwnPropertyDescriptors(A))}if(w&&n!==void 0){const f=n.fileKey;const u=()=>e.multi===true||l!==void 0&&l.multi(f,r);const m=p=>{const S=We(
p);if(S!==void 0&&S!==null&&!S.some(B=>Ke(B,o)))return S.some(R);const M=g();if(M!==void 0&&M.unreliable&&r>=M.start)return u();const _=pn(p,l!==void 0?l.codexEnv(
f,r,n.shell):On(e,f,r,n.shell));if(!("dirs"in _))return u();const L=new Set;for(const B of _.dirs){if(Ke(B,o))return u();const K=$(B,s);if(K!==null)L.add(K)}if(L.
size===0)return false;if(L.size>1)return true;return!b.has([...L][0])};return Object.defineProperties({foreignRecord:m,...I},Object.getOwnPropertyDescriptors(A))}
return Object.defineProperties({foreignRecord:f=>(E(f)??gn(f,t)).some(R)||O(f,R),...n?.shell===void 0||n.trackCalls?{}:{commitElsewhere:(f,u)=>{const m=Gn(f)?n.
shell(f,u??e.ownRoots[0]??"/"):null;return m==="elsewhere"||m==="unread"&&A.multi===true||m!==null&&typeof m==="object"&&R(m.folder)}},ownEdit:f=>E(f)?.every(u=>b.
has($(u,s)??""))===true},Object.getOwnPropertyDescriptors(A))}function Oo(e,t){const n=Is(e);const s=As(t);const o=[".spool.jsonl",".pending.jsonl",".rewrites.j\
sonl",".inferred.jsonl"];let r;try{r=Ee(n)}catch(k){return{listFailed:k.code!=="ENOENT",spoolKeys:[],ledgerKeys:[],unmappedSpool:false,ledgerDigests:[]}}const l=k=>{
try{const c=Fe(de(ye(e),`${k}.repo`),"utf8").trim();const a=c.startsWith(we)?c.slice(we.length):c;return ln(a)&&hn(c)===k?c:null}catch{return null}};const g=[];
const v=[];const w=[];let h=false;for(const k of r){const c=o.some(A=>_e(de(n,k,`${s}${A}`)));const a=_e(de(n,k,`${s}.json`));if(!c&&!a)continue;const O=l(k);const E=O!==
null&&O.startsWith(we);if(a){w.push(k);if(O!==null&&!E)v.push(O)}if(c){if(O===null)h=true;else if(!E)g.push(O)}}return{listFailed:false,spoolKeys:g,ledgerKeys:v,
unmappedSpool:h,ledgerDigests:w}}function Ao(){return xs(Bs)!==null}function It(e,t){const n=t.seams?.spawnOk??Ao;const s=t.known!==void 0&&(e===t.known.keys.worktree||
Ze(t.known.keys.worktree)===e)?t.known:null;if(s===null&&!n())return null;const o=s!==null?s.keys:(t.seams?.resolveKeys??tt)(e);if(!n())return null;if(o===null)
return"unnamed";const r=s!==null?s.slugOf():(t.seams?.slugOf??Qn)(o.worktree);if(!n())return null;if(r===null)return"unnamed";const l=(t.seams?.rootsOf??Es)(o);
if(!n())return null;return{state:"repo",toplevel:o.worktree,commonDir:o.consent,slug:r,roots:[...l]}}function ae(e){return e.slug.startsWith("local:")?`common:${e.
commonDir}`:Ne(e.slug)}function Io(e,t,n){const s=Ms(e,{repoKey:t,sessionId:n});return s!==null&&_e(s)}function Mo(e,t,n){const s=n.filter(l=>Io(e,l,t));if(s.length===
0)return{ledgerKey:n[0],setAside:[],adopted:false};let o=s[0];let r=[-1,-1];for(const l of s){const g=Ue(e,{repoKey:l,sessionId:t});const v=Math.max(0,...Object.
values(g.files).map(h=>h.lastSentAt));const w=[v,g.seq];if(w[0]>r[0]||w[0]===r[0]&&w[1]>r[1]){o=l;r=w}}return{ledgerKey:o,setAside:s.filter(l=>l!==o),adopted:true}}
const Mt={entries:[],horizon:0,overflowed:false,commitsFrom:0};class In{ids;all;constructor(t,n){this.ids=new Set(t??[]);this.all=n===true}note(t){if(t.named!==
true&&(t.files?.length??0)===0)return void 0;this.ids.delete(t.id);this.ids.add(t.id);if(this.ids.size>re){const n=this.ids.values().next().value;this.ids.delete(
n);this.all=true;return{evicted:n}}return{}}fields(){return{...this.ids.size>0?{droppedNamed:[...this.ids]}:{},...this.all?{droppedNamedAll:true}:{}}}}function Mn(e,t){
e.delete(t);e.add(t);if(e.size>re){const n=e.values().next().value;e.delete(n);return n}return void 0}function _t(e,t,n,s,o){let r=e.entries;let l=e.horizon;let g=e.
overflowed;const v=[...e.droppedIds??[]];let w=0;const h=new In(e.droppedNamed,e.droppedNamedAll);const k=new Set(e.prunedIds??[]);const c=new Set;let a=0;const O=Math.
max(0,r.length-o);for(let A=0;A<O;A+=1){const b=r[A];if(a>=t)break;if(qe(b)===0&&!n)continue;c.add(b.id);a+=s==="text"?qe(b):Tt(b);const C=pe(b.id);if(b.closedAt===
null){v.push(b.id);if(s==="full")a-=C;if(v.length-w>re){if(s==="full")a+=pe(v[w]);w+=1;g=true;h.all=true}}else{l=Math.max(l,b.closedAt);const d=Mn(k,b.id);if(s===
"full")a-=C-(d===void 0?0:pe(d))}const R=h.note(b);if(s==="full"&&R!==void 0)a-=C-(R.evicted===void 0?0:pe(R.evicted))}if(c.size===0&&v.length-w<=re)return{log:e,
freed:0};if(c.size>0)r=r.filter(A=>!c.has(A.id));if(v.length-w>re){const A=v.length-w-re;if(s==="full")for(let b=0;b<A;b+=1)a+=pe(v[w+b]);w+=A;g=true;h.all=true}
const E=w>0?v.slice(w):v;return{log:{entries:r,horizon:l,overflowed:g,...e.commitsFrom===void 0?{}:{commitsFrom:e.commitsFrom},...E.length>0?{droppedIds:E}:{},...h.
fields(),...k.size>0?{prunedIds:[...k]}:{},...e.held===void 0?{}:{held:e.held}},freed:a}}function _o(e,t,n=false,s="full",o=0){return _t(e,t,n,s,o).log}const Eo=6*
1024*1024;const Fo=64;const Et=512;const To=64*1024;const Co=160;const No=20;const Ft=10;const Lo=160;const Ko=64;const Ro=64;const Se=e=>Buffer.byteLength(JSON.
stringify(e),"utf8");const pe=e=>Se(e)+1;const ie=e=>{let t=0;for(const n of e??[])t+=pe(n);return t};function Tt(e){const t=(e.conversation===true?No:0)+(e.refs===
void 0?0:Ft+ie(e.refs));return Co+Se(e.id)+(e.tool===void 0?0:Se(e.tool))+ie(e.paths)+ie(e.files)+t}function be(e,t){let n=Lo+Se(e);for(const s of t.dirs)n+=Se(
s.dir)+Ko;return n+ie(t.files)+ie(t.evidence)}const Ct=e=>Ro+(e.dir===null?0:Se(e.dir));function Nt(e,t){let n=0;for(const s of e?.entries??[])n+=Tt(s);n+=ie(e?.
droppedIds)+ie(e?.droppedNamed)+ie(e?.prunedIds);if(e?.held!==void 0)n+=Ft+ie(e.held);for(const[s,o]of t?.sessions??[])n+=be(s,o);for(const[s,o]of t?.cells??[])
n+=be(s,o);for(const s of t?.changes??[])n+=Ct(s);return n}function Br(e,t){let n=0;for(const s of new Set([...Object.keys(e),...Object.keys(t)]))n+=Et+Nt(e[s],
t[s]);return n}class Do{items=[];push(t,n){this.items.push([t,n]);let s=this.items.length-1;while(s>0){const o=s-1>>1;if(this.items[o][0]>=this.items[s][0])break;
[this.items[o],this.items[s]]=[this.items[s],this.items[o]];s=o}}pop(){const t=this.items[0];const n=this.items.pop();if(t===void 0||n===void 0)return void 0;if(this.
items.length>0){this.items[0]=n;let s=0;for(;;){const o=2*s+1;const r=o+1;let l=s;if(o<this.items.length&&this.items[o][0]>this.items[l][0])l=o;if(r<this.items.
length&&this.items[r][0]>this.items[l][0])l=r;if(l===s)break;[this.items[l],this.items[s]]=[this.items[s],this.items[l]];s=l}}return t}takeTop(t){for(;;){const n=this.
pop();if(n===void 0)return void 0;if(!t(n[0],n[1]))continue;while(this.items.length>0&&!t(this.items[0][0],this.items[0][1]))this.pop();return{size:n[0],key:n[1],
next:this.items.length>0?this.items[0][0]:0}}}}const Ve={freed:0,changed:false};function zo(e,t,n=Eo){const s=[...new Set([...Object.keys(e),...Object.keys(t)])];
const o=new Map;let r=0;for(const k of s){const c=Et+Nt(e[k],t[k]);o.set(k,c);r+=c}if(r<=n)return false;let l=false;const g=(k,c,a)=>({freed:a,changed:k!==c||a!==
0});const v=[(k,c)=>Lt(e,k,c,Fo),(k,c)=>{let a=0;let O=false;for(const E of["prunedIds","droppedNamed","droppedIds"]){const A=e[k];if(A===void 0||a>=c)break;const b=Bo(
A,E,c-a);e[k]=b.log;a+=b.freed;O||=b.log!==A}return{freed:a,changed:O}},(k,c)=>{let a=0;let O=false;for(const E of["sessions","cells"]){const A=t[k];if(A===void 0||
a>=c)break;const b=xo(A[E],c-a);if(b.lost)l=true;if(b.lost)t[k]={...A,[E]:b.entries};a+=b.freed;O||=b.lost}return{freed:a,changed:O}},(k,c)=>{let a=0;let O=false;
for(const E of["sessions","cells"]){const A=t[k];if(A===void 0||a>=c)break;const b=Po(A[E],c-a);if(b.collapsed)l=true;if(b.collapsed)t[k]={...A,[E]:b.entries};a+=
b.freed;O||=b.collapsed}return{freed:a,changed:O}},(k,c)=>{const a=t[k];if(a===void 0)return Ve;const O=jo(a.changes,c);if(O.changes===a.changes)return Ve;t[k]=
{...a,changes:O.changes};return g(a.changes,O.changes,O.freed)}];const w=[(k,c)=>Lt(e,k,c,0)];const h=(k,c)=>{const a=new Do;const O=new Set;for(const b of s)a.
push(o.get(b),b);let E=s.length;const A=(b,C)=>!O.has(C)&&o.get(C)===b;while(r>n){const b=a.takeTop(A);if(b===void 0)return;const C=r-n;const R=Math.min(C,Math.
max(b.size-b.next,Math.ceil(C/Math.max(1,E)),c));let d=0;let I=false;for(const f of k){if(d>=R)break;const u=f(b.key,R-d);d+=u.freed;I||=u.changed}if(!I){O.add(
b.key);E-=1;continue}r-=d;o.set(b.key,b.size-d);a.push(b.size-d,b.key)}};h(v,To);if(r>n)h(w,0);return l}function Lt(e,t,n,s){const o=e[t];if(o===void 0)return Ve;
const r=_t(o,n,true,"full",s);if(r.log===o)return Ve;e[t]=r.log;return{freed:r.freed,changed:true}}function Bo(e,t,n){const s=e[t]??[];let o=0;let r=0;while(o<s.
length&&r<n){r+=pe(s[o]);o+=1}if(o===0)return{log:e,freed:0};const l=s.slice(o);const{[t]:g,...v}=e;void g;const w={...v,...l.length>0?{[t]:l}:{}};if(t==="dropp\
edIds")return{log:{...w,overflowed:true,droppedNamedAll:true},freed:r};if(t==="droppedNamed")return{log:{...w,droppedNamedAll:true},freed:r};return{log:w,freed:r}}
function xo(e,t){const n=new Jn(e??[]);const s=n.has(un);const o=s?0:be(un,{dirs:[],unknownAt:0});let r=0;let l=false;while(r<t+o){const g=n.evictOldestTomb(0);
if(g===void 0)break;r+=be(g[0],g[1]);l=true}if(l)r-=o;return{entries:He(l?[...n]:e??[]),lost:l,freed:r}}function Po(e,t){const n=new Jn(e??[]);let s=0;for(;;){if(s>=
t)break;const o=n.oldestText();if(o===void 0)break;const r=n.get(o);n.collapse(o,0);s+=be(o,r)-be(o,n.get(o))}return{entries:He([...n]),collapsed:n.takeCollapsed(),
freed:s}}function jo(e,t){let n=0;let s=0;while(n<e.length-1&&s<t){s+=Ct(e[n]);n+=1}return{changes:n===0?e:e.slice(n),freed:s}}function qe(e){return Wn(e.paths)+
Wn(e.files??[])}function Wo(e,t,n){const s=[...e.entries];const o=new Map(s.map((d,I)=>[d.id,I]));const r=new Set([...e.droppedIds??[],...e.droppedNamed??[],...e.
prunedIds??[]]);const l=new Set(e.held??[]);const g=d=>d!==void 0&&d.some(I=>l.has(I));for(const d of t.opens){const I=o.get(d.id);if(I!==void 0&&(d.copy===true||
s[I].copy!==true)){if(d.tool!==void 0)s[I]={...an(s[I],d),closedAt:null};else if(d.copy!==true&&s[I].at!==d.at){const{edit:S,...M}=s[I];s[I]={...M,incomplete:true,
closedAt:null,...d.commit===true?{commit:true}:{},...d.conversation===true||g(d.refs)?{conversation:true}:{}}}continue}if(I===void 0)o.set(d.id,s.length);const f=d.
tool===void 0&&d.copy!==true&&r.has(d.id);const u={id:d.id,at:d.at,paths:d.paths,closedAt:null,...d.incomplete===true||f?{incomplete:true}:{},...d.edit===true&&
!f?{edit:true}:{},...d.commit===true?{commit:true}:{},...d.unread===true?{unread:true}:{},...d.copy===true?{copy:true}:{},...d.tool===void 0?{}:{tool:d.tool},...d.
files===void 0?{}:{files:d.files},...d.named===true?{named:true}:{},...d.conversation===true||g(d.refs)?{conversation:true,incomplete:true}:{},...d.refs===void 0?
{}:{refs:d.refs}};const m=d.tool!==void 0&&r.has(d.id)?an(u):u;const p=qe(m)>Te?m.tool!==void 0?{...an({...m,files:[]},m),paths:[]}:{...m,paths:[],incomplete:true}:
m;if(I===void 0)s.push(p);else s[I]=p}let v=false;for(const d of t.closes){const I=o.get(d.id);if(I===void 0)continue;const f=s[I];if(f.closedAt===null)s[I]={...f,
closedAt:d.at};if(f.conversation===true&&d.background!==void 0&&!l.has(d.background)){l.add(d.background);v=true}}if(v){for(let d=0;d<s.length;d+=1)if(s[d].conversation!==
true&&g(s[d].refs))s[d]={...s[d],conversation:true,incomplete:true}}const w=[...l].slice(-no);let h=e.overflowed||n||t.overflow;let k=e.horizon;let c=s;let a=e.
droppedIds??[];const O=new In(e.droppedNamed,e.droppedNamedAll);const E=new Set(e.prunedIds??[]);const A=d=>void O.note(d);const b=c.filter(d=>d.closedAt===null);
if(b.length>wn){const d=b.slice(0,b.length-wn);const I=new Set(d.map(f=>f.id));c=c.filter(f=>!I.has(f.id));a=[...a,...d.map(f=>f.id)];for(const f of d)A(f);if(a.
length>re){a=a.slice(a.length-re);h=true;O.all=true}}let C=0;for(const d of c)C+=qe(d);if(C>Te){const d=_o({entries:c,horizon:k,overflowed:h,...a.length>0?{droppedIds:a}:
{},...O.fields(),...E.size>0?{prunedIds:[...E]}:{}},C-Te,false,"text");c=[...d.entries];k=d.horizon;h=d.overflowed;a=d.droppedIds??[];O.ids.clear();for(const I of d.
droppedNamed??[])O.ids.add(I);O.all=d.droppedNamedAll===true;E.clear();for(const I of d.prunedIds??[])E.add(I)}const R=c.filter(d=>d.closedAt!==null).sort((d,I)=>d.
closedAt-I.closedAt);if(R.length>kn){const d=R.slice(0,R.length-kn);const I=new Set(d.map(f=>f.id));k=Math.max(k,...d.map(f=>f.closedAt));c=c.filter(f=>!I.has(f.
id));for(const f of d){A(f);Mn(E,f.id)}}return{entries:c,horizon:k,overflowed:h,...e.commitsFrom===void 0?{}:{commitsFrom:e.commitsFrom},...a.length>0?{droppedIds:a}:
{},...O.fields(),...E.size>0?{prunedIds:[...E]}:{},...w.length>0?{held:w}:{}}}function Ho(e,t){let n=e.horizon;const s=[];const o=new In(e.droppedNamed,e.droppedNamedAll);
const r=new Set(e.prunedIds??[]);for(const l of e.entries){if(l.closedAt!==null&&l.closedAt<t&&l.conversation!==true&&l.files?.includes(as)!==true){Mn(r,l.id);n=
Math.max(n,l.closedAt);o.note(l);continue}s.push(l)}return s.length===e.entries.length&&n===e.horizon?e:{entries:s,horizon:n,overflowed:e.overflowed,...e.commitsFrom===
void 0?{}:{commitsFrom:e.commitsFrom},...e.droppedIds===void 0?{}:{droppedIds:e.droppedIds},...o.fields(),...r.size>0?{prunedIds:[...r]}:{},...e.held===void 0?{}:
{held:e.held}}}function Go(e,t,n){if(e===void 0)return"unknown";const s=e.entries.find(o=>o.id===t);if(s!==void 0)return s.conversation===true?"conversation":s.
incomplete===true?"unknown":s.paths;if(e.droppedIds?.includes(t)===true)return"unknown";return e.overflowed||n<=e.horizon?"unknown":"none"}const Kt=new Map;function xr(e){
const t=$e(e.home,e.sessionId);const n=t===null?Xe(e.sessionId):t.transcriptPath===null||$o(t.transcriptPath,e.transcriptPath)?t:{...Xe(e.sessionId),stopped:t.stopped};
const s=e.seams?.scanWindowBytes??lt;const o=ao(e.home,e.env,e.transcriptPath);const r=co(e.home,e.env,e.transcriptPath);const l=r?mt(e.home,e.env,e.transcriptPath,
"evidence"):{found:[],listFailed:false};const g=!r?[]:[{fileKey:"main",path:e.transcriptPath},...l.found.map(i=>({fileKey:i.fileKey,path:i.path}))];const v={...n.
scan};const w={...n.calls};const h={...n.folders};const k=e.mode==="end"||e.drain===true;let c=n.launchFolder;let a=n.oversize;let O=!l.listFailed;const E=[];const A=[];
if(e.turnEndCwd!==null)E.push(e.turnEndCwd);for(const i of g){if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;const y=v[i.fileKey];const F=y===void 0?0:y.offset;
const G=i.fileKey==="main"?e.scanLimit:void 0;if(G!==void 0&&y!==void 0&&y.offset>=G)continue;let Z;try{Z=is(e.home,i.path,F)}catch{O=false;continue}const x=dt(
i.path,F,F+s,o,{held:Z.held,...Z.until===void 0?{}:{until:Z.until},...G===void 0?{}:{maxEnd:G},includeUnterminatedTail:k,maxLineBytes:e.seams?.maxLineBytes,maxDistinctHits:e.
seams?.maxDistinctHits,maxReadBytes:s,continueSkipping:y?.skipping===true,...o.codexFolders===true?{codex:{turn:Qs(h[i.fileKey]),sessions:h[i.fileKey]?.sessions??
[],cells:h[i.fileKey]?.cells??[],openCalls:kt(w[i.fileKey],F),calls:D=>Re(w[i.fileKey],D,F,false),seen:D=>bn(w[i.fileKey],D)}}:{}});if(x.kind==="unreadable"){O=
false;continue}if(y!==void 0&&x.size<y.offset){O=false;delete v[i.fileKey];delete w[i.fileKey];delete h[i.fileKey];continue}const q=w[i.fileKey]??(y===void 0?Mt:
{entries:[],horizon:y.offset,overflowed:true});A.push(...Yo(i,q,x.calls,x.folders.ended));w[i.fileKey]=Wo(q.commitsFrom===void 0?{...q,commitsFrom:y?.offset??0}:
q,x.calls,x.oversizeLines>0);if(o.codexFolders===true){const D=[...h[i.fileKey]?.changes??[],...x.folders.changes];h[i.fileKey]={changes:eo(D),sessions:He(x.folders.
sessions),cells:He(x.folders.cells),...h[i.fileKey]?.skipped!==void 0||x.folders.skipped!==void 0?{skipped:h[i.fileKey]?.skipped??x.folders.skipped}:{}}}v[i.fileKey]=
{offset:x.scannedTo,size:x.size,...x.skipping?{skipping:true}:{}};const oe=!x.skipping&&x.scannedTo>=x.size||x.torn||x.skipping&&x.scannedTo>=x.size&&k;if(!oe)O=
false;if(x.oversizeLines>0||x.capped)a=true;for(const D of x.hits){if(D.kind==="cwd"&&c===null&&i.fileKey==="main")c=D.value;E.push(D.value)}}if(zo(w,h))a=true;
for(const i of g)if(v[i.fileKey]===void 0)O=false;const b=new Set(g.map(i=>i.fileKey));let C=false;for(const[i,y]of Object.entries(n.scan)){if(b.has(i)||y.offset>=
y.size&&y.skipping!==true)continue;if(fo(e.transcriptPath,i))C=true;else O=false}const R=new Map;const d=i=>{if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;
const y=n.roots[i]??It(i,e);R.set(i,y==="unnamed"?null:y);if(y===null||y==="unnamed")return null;return y.state==="repo"&&Ye(e.home,{worktree:y.toplevel,consent:y.
commonDir},y.slug)==="granted"};const{found:I,unanswered:f}=o.shell===void 0?{found:[],unanswered:false}:Ns({home:e.home,env:e.env,sessionId:e.sessionId,transcriptPath:e.
transcriptPath,codex:o.codexFolders===true,shell:o.shell,turnFolderAt:(i,y)=>An(h[i]?.changes,y),isChosen:d},A);const u=Oo(e.home,e.sessionId);if(u.listFailed)O=
false;const m=new Map;const p=new Map;const S=[];const M=new Set;const _=(i,y)=>{const F=$(i,m);if(F===null&&y&&Ke(i,p))a=true;if(F===null)return;if(y)M.add(F);
if(!S.includes(F))S.push(F)};for(const i of E)_(i,true);const L=new Set;if(r){for(const i of u.spoolKeys){_(i,true);const y=$(i,m);if(y!==null&&(n.failures[y]??
0)===0)L.add(y)}for(const i of u.ledgerKeys)_(i,false);for(const{root:i}of I)_(i,true)}for(const i of n.unresolved)if(!n.ledgerOnly.includes(i))M.add(i);const B=new Set(
n.ledgerOnly.filter(i=>!M.has(i)));for(const i of S)if(!M.has(i)&&n.roots[i]===void 0)B.add(i);const K={...n.roots};const z=[...n.unresolved];for(const i of S)if(!z.
includes(i)&&K[i]===void 0)z.push(i);const N=[...z.filter(i=>L.has(i)),...z.filter(i=>!L.has(i))];const U=e.seams?.maxNewRoots??Vs;const H=new Map;let W=e.seams?.
maxRootsWithCommits??qs;const T=[];const j=[];const Y={...n.failures};let V=0;for(const i of N){if(K[i]!==void 0)continue;const y=R.get(i);if(y!==void 0&&y!==null){
H.set(i,y);continue}if(L.has(i)&&W>0)W-=1;else if(V>=U){T.push(i);continue}else V+=1;if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;const F=It(i,e);if(F===
null){T.push(i);continue}if(F==="unnamed"){if(e.countedThisInvocation===void 0||!e.countedThisInvocation.has(i)){Y[i]=(Y[i]??0)+1;e.countedThisInvocation?.add(i)}
if((Y[i]??0)>=$s)H.set(i,{state:"nonrepo"});else j.push(i);continue}H.set(i,F)}const X={};for(const{ledgerKey:i}of zs(e.home)==="local"?n.targets:[]){for(const[
y,{sentOffset:F}]of Object.entries(Ue(e.home,{repoKey:i,sessionId:e.sessionId}).files))if(F>(X[y]??0))X[y]=F}for(const i of z)if(H.has(i))K[i]={...H.get(i),...Object.
keys(X).length>0?{from:X}:{}};const J=[...T,...j];const Q=O&&J.length===0;const te=Q&&!C;const he=te;const se=e.turnEndCwd===null?null:$(e.turnEndCwd,m);const ne=new Map;
for(const[i,y]of Object.entries(K)){if(y.state!=="repo")continue;const F=Ye(e.home,{worktree:y.toplevel,consent:y.commonDir},y.slug);const G=ae(y);const Z=ne.get(
G)??[];Z.push({root:i,info:y,standing:F,viaLedgerOnly:B.has(i)});ne.set(G,Z)}const ue=new Set(Object.values(K).flatMap(i=>i.state==="repo"?[hn(i.toplevel)]:[]));
const Rt=u.ledgerDigests.some(i=>!ue.has(i));const Dt=(i,{toplevel:y,slug:F})=>{let G;let Z;const x={sessionId:e.sessionId,repoKey:y,repoSlug:F};try{G=g.map(D=>({
...D,off:rs(e.home,e.env,x,D.path,D.fileKey)}));Z=Yn(e.home,e.env,x,e.transcriptPath)}catch{return false}if(G.every(({off:D})=>D.length===0))return true;const q=D=>D!==
null&&i.includes(D);const oe=u.spoolKeys.filter(D=>q($(D,m))).flatMap(D=>[rt,ot].flatMap(Ie=>Ie(e.home,{repoKey:D,sessionId:e.sessionId})));return[...oe,...I.filter(
({root:D})=>q(D)).map(en)].some(D=>!Z(D))||G.some(({path:D,fileKey:Ie,off:Me})=>{const P=v[Ie]?.offset??0;const ee=JSON.stringify([D,i,Me]);const je=dt(D,Math.min(
P,Kt.get(ee)??0),P,o,{off:Me,maxEnd:P,maxReadBytes:Infinity});if(je.kind!=="ok")return false;const zn=je.capped||je.hits.some(({value:Ht})=>q($(Ht,m)));if(!zn)Kt.
set(ee,je.scannedTo);return zn})};const en=({madeAt:i,fileKey:y,resultAt:F})=>({observedAt:i,...y==="main"?{observedPos:F}:{}});const Oe=[];const De=[];const ze=new Map(
n.targets.filter(i=>i.kind==="repo").map(i=>[i.groupKey??Ne(i.slug),i]));const fe=[];const _n=new Set;for(const[i,y]of ne){if(y.every(P=>P.viaLedgerOnly))continue;
const F=y.filter(P=>P.standing==="granted");if(F.length===0){if(y.every(ee=>ee.standing==="undecided")){const ee=y[0].info;De.push({kind:"repo",name:ee.slug.startsWith(
"local:")?ee.toplevel:ee.slug,at:e.nowMs})}const P=ze.get(i);if(P!==void 0)fe.push(P);continue}if(!r&&!F.some(P=>P.root===se)){const P=ze.get(i);if(P!==void 0)fe.
push(P);continue}if(r&&!ze.has(i)&&!Dt(F.map(({root:P})=>P),F[0].info))continue;const G=[...F].sort((P,ee)=>Number(ee.root===se)-Number(P.root===se));const Z=[...new Set(
G.map(P=>P.info.toplevel))];const x=[...new Set(G.flatMap(P=>P.info.roots))];const q=ze.get(i);let oe;if(q!==void 0){oe={ledgerKey:q.ledgerKey,setAside:[...q.setAsideLedgers]}}else{
const P=Mo(e.home,e.sessionId,Z);if(Rt&&!he)continue;oe=P;_n.add(i)}const D=G.find(P=>P.info.toplevel===oe.ledgerKey)??G[0];const Ie=a||J.length>0||Object.entries(
K).some(([P,ee])=>!B.has(P)&&(ee.state!=="repo"||ae(ee)!==i));const Me={...q?.multi===true||Ie?{multi:true}:{},kind:"repo",slug:q?.slug??D.info.slug,groupKey:i,
ledgerKey:oe.ledgerKey,redactionRoots:x,worktrees:Z,commonDir:q?.commonDir??D.info.commonDir,setAsideLedgers:oe.setAside};fe.push(Me);Oe.push(Me)}const En=c===null?
null:$(c,m);const Fn=En===null?void 0:K[En];const Tn=Fn?.state==="repo"&&!a&&J.length===0&&Object.entries(K).every(([i,y])=>B.has(i)||y.state==="repo"&&ae(y)===
ae(Fn));for(const[i,y]of Object.entries(w))if(y.entries.some(F=>F.unread===true||F.files?.includes(cn)===true))w[i]={...y,entries:y.entries.map(F=>hs(ft(F,Tn),Tn))};
const nn=new Map;for(const i of I){if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;const y=K[i.root];if(y?.state!=="repo")continue;const F={repoKey:y.toplevel,
sessionId:e.sessionId};try{if(Yn(e.home,e.env,{...F,repoSlug:y.slug},e.transcriptPath)(en(i)))continue}catch{}if([...rt(e.home,F),...ot(e.home,F)].some(({sha:G})=>G===
i.sha))continue;if(i.named&&!Uo(e,o,i,Oe.find(({groupKey:G})=>G===ae(y)),{...n,launchFolder:c,calls:w,folders:h,roots:K}))continue;nn.set(y.toplevel,[...nn.get(
y.toplevel)??[],{sha:i.sha,branch:null,at:new Date(i.madeAt).toISOString(),files:Ks(y.toplevel,e.home,i.sha),attribution:"commit_in_output",...en(i)}])}let Cn=true;
for(const[i,y]of nn){if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;const F=Ls(e.home,{repoKey:i,sessionId:e.sessionId},y);if(F==="busy")throw new ro;if(F===
"unwritten")Cn=false}const zt=Object.keys(K).length>0||J.length>0||u.spoolKeys.length>0||u.unmappedSpool;const Nn=e.seams?.folderStanding??(i=>qn(e.home,i));let Ae=null;
const le=n.targets.find(i=>i.kind==="folder")??null;const Bt=le===null?null:hn(le.ledgerKey);const xt=u.ledgerDigests.some(i=>i!==Bt&&!ue.has(i));const Ln=!zt&&
!xt;if(!r){}else if(le!==null){if(Q&&Ln&&Nn(le.folder??"")==="granted")Ae=le}else if(e.mode==="end"&&Q&&Ln&&c!==null){const i=Ze(c);if(i!==null){const y=Nn(i);if(y===
"granted"){Ae={kind:"folder",slug:oo(i),ledgerKey:to(i),redactionRoots:[i],worktrees:[],commonDir:null,folder:i,setAsideLedgers:[]}}else if(y==="undecided"){De.
push({kind:"folder",name:i,at:e.nowMs})}}}if(Ae!==null){fe.push(Ae);Oe.push(Ae)}else if(le!==null){fe.push(le)}const Kn=fe.filter(i=>n.stopped[Qe(i)]===void 0);
if(Kn.length>0){const i=Kn.map(y=>Ue(e.home,{repoKey:y.ledgerKey,sessionId:e.sessionId}));for(const[y,F]of Object.entries(w)){w[y]=Ho(F,Math.min(...i.map(G=>yn(
G,y).sentOffset)))}}const Rn=se===null?void 0:K[se];const Pt=Rn?.state==="repo"?Ne(Rn.slug):null;const Dn=e.drain===true?t?.owner:vs(e.home,e.env)??void 0;const Be={
v:1,sessionId:e.sessionId,launchFolder:c,scan:v,calls:w,folders:h,oversize:a,failures:Y,roots:K,unresolved:J,ledgerOnly:[...B],targets:fe,undecided:De,stopped:n.
stopped,settled:te,transcriptPath:e.transcriptPath,...Dn===void 0?{}:{owner:Dn},firedAt:e.drain===true?n.firedAt:e.nowMs,updatedAt:e.nowMs};if(e.heartbeat!==void 0&&
!e.heartbeat())throw new ce;const xe=Cn&&!f?0:(n.unlisted??0)+1;const Pe=xe>0&&xe<Js;const tn=ht(e.home,Pe?{...Be,scan:n.scan,calls:n.calls,folders:n.folders,settled:false,
unlisted:xe}:Be);const jt=(tn?Oe:Oe.filter(i=>i.kind==="repo"?!_n.has(i.groupKey??Ne(i.slug)):le!==null)).filter(i=>n.stopped[Qe(i)]===void 0);const Wt=tn&&!Pe&&
!te&&Object.entries(v).some(([i,{offset:y}])=>y>(n.scan[i]?.offset??0));return{targets:jt,undecided:De,settled:te&&!Pe,exhausted:te,gotFurther:Wt,persisted:tn,turnEndSlug:Pt,
record:Pe?{...Be,unlisted:xe}:Be}}function Yo({fileKey:e,path:t},n,{opens:s,closes:o},r){const l=new Map;for(const{id:v,at:w,commit:h,copy:k,incomplete:c,files:a}of[
...n.entries.filter(({closedAt:O})=>O===null),...s]){if(k===true)continue;const O=c!==true&&a?.includes(Ce)!==true&&(h===true||a?.some(E=>E.startsWith(fn))===true);
l.set(v,O&&!l.has(v)?w:null)}const g=r.map(v=>({fileKey:e,path:t,callAt:v,resultAt:v}));for(const{id:v,at:w}of o){const h=l.get(v)??null;if(h!==null)g.push({fileKey:e,
path:t,callAt:h,resultAt:w});l.set(v,null)}return g}function Uo(e,t,{shownBy:n,root:s,startedIn:o},r,l){const g=$(o,new Map);const[v,w]=[l.roots[s],g===null?void 0:
l.roots[g]];if(r===void 0||v?.state!=="repo"||!_e(o)||g!==null&&(w?.state!=="repo"||ae(w)===ae(v)))return false;const[h,k,c]=[So(r,l),st(e.home,e.env,n[0].path),
Os(e.home,e.env)];const a=({fileKey:O,path:E,callAt:A,resultAt:b})=>{const C=bo(h,t.cwdKeys,{fileKey:O,trackCalls:t.trackCalls===true,codex:t.codexFolders===true,
...t.shell===void 0?{}:{shell:t.shell}});const R=on(mn(E),"r");try{const{size:d}=xn(R);return[...new Set([A,b])].some(I=>{const[f]=Rs(R,I,d);return f!==void 0&&
Fs(f.bytes,r.redactionRoots,k,C,I,c).elsewhere.length>0})}finally{sn(R)}};try{return n.every(a)}catch{return false}}const Xo="unscanned";const Pr=(e,t)=>e[t]??e[Xo]??
0;function Qe(e){return e.kind==="repo"?e.groupKey??Ne(e.slug):e.slug}function jr(e,t,n,s,o){const r=$e(e,t);if(r===null)return false;const l=Qe(n);return ht(e,
{...r,stopped:{...r.stopped,[l]:{at:o,code:s}}})}function $o(e,t){if(e===t)return true;const n=Ze(e);const s=Ze(t);return n!==null&&s!==null&&n===s}function Ze(e){
return ss(e,"fail")}export{ro as CommitListBusyError,Ps as EVIDENCE_MAX_LINE_BYTES,lt as EVIDENCE_SCAN_WINDOW_BYTES,we as FOLDER_LEDGER_PREFIX,ce as LockLostError,kn as MAX_CLOSED_CALLS,
re as MAX_DROPPED_IDS,Zs as MAX_FOLDER_CHANGES,no as MAX_HELD,$s as MAX_NAMING_FAILURES,Vs as MAX_NEW_ROOTS_PER_FIRING,wn as MAX_OPEN_CALLS,qs as MAX_ROOTS_WITH_COMMITS_PER_FIRING,
Eo as SESSION_BUDGET_BYTES,Er as TOP_LEVEL_CWD_ONLY,Xo as UNSCANNED,Wo as applyCallEvents,eo as boundedChanges,Tt as callEntryBytes,Pr as capOf,so as cloneOfTarget,
uo as codexChildFoldVerdict,Kr as codexFoldSkipOf,gn as cwdsOfRecord,co as dialectIsolates,Xe as emptyTargetRecord,ao as evidenceSpecFor,Dr as findSubagentTranscripts,
mt as findSubagentTranscriptsChecked,to as folderLedgerKey,oo as folderSlug,Rr as forgetCodexFoldSkips,ae as groupKey,So as isolationOf,Tr as listTargetRecords,
$e as loadTargetRecord,Go as lookupCall,Fr as onlyWorkTree,zr as pastCursorOf,Ho as pruneCalls,Nr as readStoppedFolders,Cr as readUndecidedNames,bo as redactionScopeFor,
xr as resolveTargets,ht as saveTargetRecord,dt as scanTranscriptKeys,Br as sessionBytes,_o as shedCalls,zo as shedSession,Lr as standingNow,Qe as stopKeyOf,jr as stopTarget,
$ as workTreeRootOf};
