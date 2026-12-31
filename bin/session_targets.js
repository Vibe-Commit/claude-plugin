import{createHash as Nt}from"node:crypto";import{closeSync as Qe,constants as Kn,existsSync as Ie,fstatSync as xn,lstatSync as Lt,mkdirSync as Kt,openSync as Ze,
readdirSync as _e,readFileSync as Ee,readSync as Rn,statSync as en}from"node:fs";import{dirname as Dn,isAbsolute as nn,join as le}from"node:path";import{antigravityChildren as xt}from"./agents/antigravity.js";
import{findCodexChildren as Rt}from"./agents/codex_children.js";import{codexThreadIdOf as Dt}from"./agents/codex_cli.js";import{admitsTranscript as zt,agentForTranscript as Bt,
DIALECTS as tn,dialectFor as Pt,transcriptRoots as jt}from"./agents/registry.js";import{CALL_LOG_BUDGET_BYTES as Me,DIR_OVERHEAD_BYTES as Wt,boundedId as ye,bytesOf as Gt,
storedBytes as zn}from"./bounded_id.js";import{nearestExistingPhysical as Ht,pathTooLong as Bn,physicalPath as Yt}from"./physical_path.js";import{commandPlace as Ut}from"./command_folder.js";
import{invokesGitCommit as Pn}from"./commit_command.js";import{workTreeRootOf as $}from"./work_tree.js";import{carriedOver as Xt}from"./resume/carried_over.js";
import{backgroundRefs as $t,callReachesConversationFolder as Jt,callSkipKeys as Vt,inputNamesConversationFolder as qt,startedBackgroundTask as Qt}from"./conversation_files.js";
import{ALL_UNKNOWN as sn,CodexTracker as jn,CONVERSATION_FILE as Zt,endsCommit as es,COMMIT_IN as on,COMMIT_UNREAD as rn,DROPPED_CALL as Wn,IdMap as Gn,fileChangePaths as De,
settledCommit as ns,UNJUDGED_FILE as ze,boundedIdEntries as Be,carriesNames as ts,poisonRepeated as ln,folderFromValue as ss,lookupIn as Pe,placesIn as os,ownFoldersOf as Hn,
recordFolders as dn}from"./codex_folders.js";import{writeFileAtomic as rs}from"./atomic_write.js";import{captureStanding as je,normalizeSlug as Fe}from"./consent.js";
import{folderStandingOf as Yn}from"./folder_grants.js";import{strictRepoSlug as Un,unlessSilent as is}from"./git.js";import{identityOfEnv as ls}from"./line_keys.js";
import{announcedSubagentFileKey as ds,isInside as Xn,isInsideAny as us,planFolders as fs,repoKeyDigest as un,sessionFileStem as cs,sessionsRoot as as,sessionStatePath as ps,
sessionTargetsPath as $n,subagentFileKey as hs,subagentsDir as Jn,targetsDir as fe}from"./paths.js";import{onDisk as fn}from"./packed_sessions.js";import{confinementRoots as ms,
resolveProjectKeys as Vn}from"./project.js";import{redactSpan as ys,rulesFor as gs,rulesForTranscript as qn,WRITES as ws}from"./redact.js";import{outsideCommits as ks}from"./outside_commits.js";
import{insertSpool as vs,readPending as Ss,readSpool as bs}from"./spool.js";import{changedFiles as As}from"./hooks/post_commit.js";import{linesFrom as Os}from"./session_lines.js";
import{resolveCaps as Is}from"./policy.js";import{fileState as cn,loadSessionState as an}from"./state.js";import{MIN_SPAWN_TIMEOUT_MS as _s,spawnTimeoutMs as Es}from"./spawn_budget.js";
const Qn=64*1024;const Zn=8*1024*1024;const Ms=8*1024*1024;const Fs=5e4;const mr={cwdKeys:[{path:["cwd"]}],pathKeys:new Set,nestedJsonKeys:new Set};function Ts(e,t,n,s,o={}){
const r=o.maxLineBytes??Ms;const l=Math.max(o.maxReadBytes??Zn,r+Qn);let g;try{g=Ze(fn(e),Kn.O_RDONLY|Kn.O_NONBLOCK)}catch{return{kind:"unreadable"}}try{const v=xn(
g);if(!v.isFile())return{kind:"unreadable"};const h=o.maxEnd===void 0?v.size:Math.min(v.size,Math.max(0,o.maxEnd));const a=o.held??null;const w=F=>{const L=a!==
null&&F>=a.from&&F<a.to?Math.max(F,Math.min(a.to,h)):F;return o.until!==void 0&&L>=o.until?Math.max(L,h):L};const p=w(t);const c=a!==null&&n>a.from&&t<a.to?n+(a.
to-Math.max(t,a.from)):n;const A=et(s,o.first===true);const I=new Set;const O=[];const b=o.maxDistinctHits??Fs;let C=false;const x=F=>{const L=`${F.kind}\0${F.value}`;
if(I.has(L))return;if(I.size>=b){C=true;return}I.add(L);O.push(F)};const u=[];const _=[];const f={overflow:false};const d=s.codexFolders===true?{tracker:new jn(
{turn:o.codex?.turn??null,sessions:o.codex?.sessions??[],cells:o.codex?.cells??[],openCalls:o.codex?.openCalls??[]},o.codex?.calls??(()=>void 0),ot,o.codex?.seen,
s.shell),changes:[],ended:[],skipped:void 0}:void 0;let y=0;let k=p;let m=[];let M=0;let E=o.continueSkipping===true;let N=false;let j=0;let R=false;const D=F=>{
if(!E){const L=(m.length===1?m[0]:Buffer.concat(m)).toString("utf8");const z=s.trackCalls===true&&o.first!==true?{at:k,opens:u,closes:_,state:f,...d===void 0?{}:
{codex:d}}:void 0;if(Cs(L,s,A,o.first===true,x,z))C=true}m=[];M=0;E=false;k=w(F);if(k>=c||o.first===true&&O.length>0)N=true};const T=Buffer.alloc(Qn);let B=p;while(!N&&
B<h&&(k<c||E)){if(j>=l)break;const F=Rn(g,T,0,Math.min(T.length,h-B),B);if(F<=0)break;j+=F;let L=0;while(L<F&&!N){const z=T.subarray(0,F).indexOf(10,L);const J=z===
-1?F:z;const H=J-L;if(!E){if(M+H>r){E=true;y+=1;m=[];M=0;if(d!==void 0){if(d.tracker.turn!==null)d.changes.push({at:k,dir:null});d.tracker.turn=null;d.skipped=d.
skipped??k}}else if(H>0){m.push(Buffer.from(T.subarray(L,J)));M+=H}}if(z===-1){L=F}else{const U=B+z+1;D(U);L=z+1;if(k!==U){B=k-F;break}}}B+=F;if(E&&!N)k=B}if(!N&&
o.includeUnterminatedTail===true&&B>=h&&!E&&M>0){const F=(m.length===1?m[0]:Buffer.concat(m)).toString("utf8");let L=true;try{JSON.parse(F)}catch{L=false}if(L)D(
h);else R=h===v.size}return{kind:"ok",hits:O,scannedTo:k,oversizeLines:y,capped:C,skipping:E,torn:R,size:h,calls:{opens:u,closes:_,overflow:f.overflow},folders:{
changes:d?.changes??[],sessions:d===void 0?[]:[...d.tracker.sessions],cells:d===void 0?[]:[...d.tracker.cells],ended:d?.ended??[],...d?.skipped===void 0?{}:{skipped:d.
skipped}}}}catch{return{kind:"unreadable"}}finally{try{Qe(g)}catch{}}}function et(e,t){const n=new Set;for(const s of e.cwdKeys){const o=s.path[s.path.length-1];
if(o!==void 0)n.add(o)}if(!t)for(const s of e.pathKeys)n.add(s);if(!t)for(const s of e.nestedJsonKeys)n.add(s);if(!t&&e.trackCalls===true)for(const s of["tool_u\
se","tool_result","\\u"])n.add(s);if(!t&&e.places!==void 0)for(const s of["toolCall","bashExecution"])n.add(s);return[...n]}function pn(e,t){const n=[];for(const s of t){
if(s.types!==void 0&&!(typeof e.type==="string"&&s.types.includes(e.type)))continue;let o=e;for(const r of s.path){if(o===null||typeof o!=="object"||Array.isArray(
o)){o=void 0;break}o=o[r]}if(typeof o==="string"&&o!==""){const r=o.startsWith("file://")?ss(o):o;if(r!==null&&r!==""&&!Bn(r))n.push(r)}}return n}function Cs(e,t,n,s,o,r){
if(t.codexFolders!==true&&!n.some(h=>e.includes(h)))return false;let l;try{l=JSON.parse(e)}catch{return false}if(l===null||typeof l!=="object"||Array.isArray(l))
return false;const g=l;for(const h of t.codexFolders===true?Hn(g):pn(g,t.cwdKeys))o({kind:"cwd",value:h});if(s)return false;for(const h of t.places?.(g)??[])o({
kind:"path",value:h});const v=r!==void 0?st(g,t,r,false,o):false;return ge(g,t,o,0)||v}const Ns=24;function ge(e,t,n,s){if(e===null||typeof e!=="object")return false;
if(s>Ns)return true;let o=false;if(Array.isArray(e)){for(const r of e)if(ge(r,t,n,s+1))o=true;return o}for(const[r,l]of Object.entries(e)){if(typeof l==="string"){
if(t.pathKeys.has(r)&&l!=="")n({kind:"path",value:l});else if(t.nestedJsonKeys.has(r)&&Ls(l,t,n,s+1))o=true}else if(ge(l,t,n,s+1)){o=true}}return o}function Ls(e,t,n,s){
try{return ge(JSON.parse(e),t,n,s)}catch{return false}}function Ks(e,t,n){const s=t.codex;if(s===void 0)return false;if(es(e))s.ended.push(t.at);const o=s.tracker.
turn;const r=s.tracker.step(e,t.at);if(r.turnChange!==void 0&&r.turnChange!==o)s.changes.push({at:t.at,dir:r.turnChange});if(r.open!==void 0){t.opens.push({id:r.
open.id,at:t.at,paths:r.open.paths,tool:r.open.tool,...r.open.files===void 0?{}:{files:r.open.files},...ts(r.open)?{named:true}:{}});if(n!==void 0)for(const l of[
...r.open.paths,...r.open.evidence??[]])n({kind:"path",value:l})}if(n!==void 0)for(const l of De(e)??[])n({kind:"path",value:l});if(r.close!==void 0)t.closes.push(
{id:r.close,at:t.at});return r.open?.overflow===true||r.collapsed===true}const xs=new Set;const Te=e=>e!==null&&typeof e==="object"&&!Array.isArray(e);function Rs(e,t,n){
const s=Te(e.input)?e.input.command:null;if(n.shell===void 0||e.name!=="Bash"||typeof s!=="string"||typeof t!=="string"||!Pn(s))return null;const o=n.shell(s,t);
return typeof o==="object"&&$(o.folder,new Map)===null?null:o}const nt=(e,t)=>{const{unread:n,...s}=e;return n!==true||t?s:{...s,incomplete:true,commit:true}};const tt=e=>e.
length>0&&e.every(t=>Te(t)&&t.type==="tool_use"&&typeof t.name==="string"&&ws.has(t.name));function st(e,t,n,s=false,o){if(t.codexFolders===true)return Ks(e,n,o);
const r=e.message;if(r===null||typeof r!=="object")return false;const l=r.content;if(!Array.isArray(l))return false;const g=e.type!=="assistant";const v=!g&&tt(
l);for(const h of l){if(h===null||typeof h!=="object")continue;const a=h;if(a.type==="tool_use"&&typeof a.id==="string"){const w=new Set;let p=false;const c=ge(
a.input,t,u=>{if(u.kind!=="path")return;if(Bn(u.value))p=true;else w.add(u.value)},0);const A=Gt([...w])>Me;if(A)w.clear();const I=Vt(t.contentKeys??xs);const O=qt(
a.input,I,t.nestedJsonKeys,void 0,typeof a.name==="string"?a.name:null)||Jt(a.input,typeof e.cwd==="string"?e.cwd:null,typeof a.name==="string"?a.name:null);const b=$t(
a.input,I);const C=g?null:Rs(a,e.cwd,t);if(C!==null&&typeof C==="object")w.add(C.folder);const x=c||p||A||O||C==="elsewhere";if(w.size>0||x||s||C!==null||b.length>
0){n.opens.push({id:ye(a.id),at:n.at,paths:[...w],...x?{incomplete:true}:{},...O?{conversation:true}:{},...v&&!x?{edit:true}:{},...g?{copy:true}:{},...C===null?
{}:C==="unread"?{unread:true}:{commit:true},...b.length>0?{refs:b}:{}})}}else if(a.type==="tool_result"&&typeof a.tool_use_id==="string"){const w=Qt(e);n.closes.
push({id:ye(a.tool_use_id),at:n.at,...w===null?{}:{background:w}})}}return false}const Ds=3;const zs=5;const Bs=8;const Ps=8;function js(e){const t=e?.changes;return t===
void 0||t.length===0?null:t[t.length-1].dir}const hn=256;const se=4096;const mn=4096;const ot={open:hn,closed:mn,dropped:se};const Ws=4096;function Gs(e){let t=Math.
max(0,e.length-Ws);let n=0;const s=o=>Wt+Buffer.byteLength(o.dir??"","utf8");for(let o=t;o<e.length;o+=1)n+=s(e[o]);while(n>Me&&t<e.length-1){n-=s(e[t]);t+=1}return e.
slice(t).map(o=>({at:o.at,dir:o.dir}))}const Hs=256;function We(e){return{v:1,sessionId:e,launchFolder:null,scan:{},calls:{},folders:{},oversize:false,failures:{},
roots:{},unresolved:[],ledgerOnly:[],targets:[],undecided:[],stopped:{},settled:false,transcriptPath:null,firedAt:0,updatedAt:0}}function Ge(e,t){let n;try{n=Ee(
$n(e,t),"utf8")}catch{return null}try{const s=JSON.parse(n);if(s===null||typeof s!=="object"||s.v!==1||s.sessionId!==t)return null;return{...We(t),...s}}catch{return null}}
function yr(e){const[t,...n]=e===null?[]:[...new Set([...Object.keys(e.roots),...e.unresolved])].map(s=>e.roots[s]);return t?.state==="repo"&&n.length===0?t.toplevel:
null}function rt(e,t){try{const n=$n(e,t.sessionId);Kt(Dn(n),{recursive:true,mode:448});rs(n,`${JSON.stringify(t)}
`,384);return true}catch{return false}}function gr(e){let t;try{t=_e(fe(e))}catch{return[]}const n=[];for(const s of t){if(!s.endsWith(".targets"))continue;const o=le(
fe(e),s);try{const r=JSON.parse(Ee(o,"utf8"));if(r===null||typeof r!=="object"||r.v!==1||typeof r.sessionId!=="string")continue;n.push({path:o,mtimeMs:en(o).mtimeMs,
record:{...We(r.sessionId),...r}})}catch{continue}}return n}function wr(e,t){let n;try{n=_e(fe(e))}catch{return[]}const s=new Map;for(const o of n){if(!o.endsWith(
".targets"))continue;let r;try{r=JSON.parse(Ee(le(fe(e),o),"utf8"))}catch{continue}for(const l of r.undecided??[]){if(typeof l?.name!=="string"||typeof l.at!=="\
number"||l.at<t)continue;const g=`${l.kind}\0${l.name}`;const v=s.get(g);if(v===void 0||l.at>v.at)s.set(g,l)}}return[...s.values()].sort((o,r)=>o.name<r.name?-1:
1)}function kr(e,t){let n;try{n=_e(fe(e))}catch{return[]}const s=new Map;for(const o of n){if(!o.endsWith(".targets"))continue;let r;try{r=JSON.parse(Ee(le(fe(e),
o),"utf8"))}catch{continue}const l=r.stopped;if(l===null||typeof l!=="object")continue;for(const g of r.targets??[]){if(g?.kind!=="folder"||typeof g.folder!=="s\
tring"||typeof g.slug!=="string")continue;const v=l[Xe(g)];if(v===void 0||typeof v.at!=="number"||typeof v.code!=="string"||v.at<t)continue;const h=s.get(g.folder);
if(h===void 0||v.at>h.at)s.set(g.folder,{folder:g.folder,slug:g.slug,at:v.at,code:v.code})}}return[...s.values()].sort((o,r)=>o.folder<r.folder?-1:1)}const we="\
folder:";function Ys(e){return`${we}${e}`}const yn=new Map;function Us(e,t,n){if(!yn.has(n)){const r=is(()=>Vn(n,true));let l=null;if(r!=="silent")yn.set(n,r===
null?null:{keys:r,slugOf:()=>l??=Un(r.worktree)})}const s=yn.get(n)??null;if(s!==null)return s;const o=Ge(e,t)?.targets.find(r=>r.ledgerKey===n||r.worktrees.includes(
n));return o===void 0||o.commonDir===null?null:{keys:{worktree:n,consent:o.commonDir},slugOf:()=>o.slug}}function vr(e,t,n,s){if(n.startsWith(we))return Yn(e,n.
slice(we.length));const o=Us(e,t,n);if(o===null)return"undecided";return je(e,o.keys,s)==="denied"?"denied":je(e,o.keys,()=>o.slugOf()??s)}function Xs(e){return`\
local:folder:${Nt("sha256").update(e).digest("hex").slice(0,12)}`}class ce extends Error{constructor(){super("the session writer lock is no longer ours");this.name=
"LockLostError"}}class $s extends ce{constructor(){super();this.name="CommitListBusyError"}}function Js(e,t,n,s){const o=(Ge(e,n)?.targets??[]).map(g=>{const v=an(
e,{repoKey:g.ledgerKey,sessionId:n});const h=cn(v,s.fileKey);const a=cn(v,"main");return{ownStarted:h.sentOffset>0||h.backlog.length>0,mainSent:a.sentOffset,mainLastSentAt:a.
lastSentAt,finalizedAt:v.finalized?.at??null}});const r=qs(o,s.createdSec,Date.now(),Is(t).ageMs);const l=`${n}\0${s.fileKey}`;ke.delete(l);if(r!=="fold"){if(ke.
size>=Vs)ke.clear();ke.set(l,r)}return r==="fold"}const ke=new Map;const Vs=4096;function Sr(e,t){return ke.get(`${e}\0${t}`)}function br(){ke.clear()}function qs(e,t,n,s){
if(e.length===0)return"fold";let o=false;for(const r of e){if(r.ownStarted||r.mainSent===0)return"fold";if(t!==null&&r.mainLastSentAt>0&&(t+1)*1e3>r.mainLastSentAt)
return"fold";if(r.finalizedAt===null){if(n-r.mainLastSentAt<=s)return"fold";o=true}else if(t===null||(t+1)*1e3>r.finalizedAt)return"fold"}return o?"idle":"late"}
function Ar(e,t,n,s="deliver"){return it(e,t,n,s).found}function it(e,t,n,s="deliver"){const o=Pt(Bt(e,t,n));const r=o.delegatedTranscripts;if(r==="parent-link"){
if(s==="evidence"||s==="plan")return{found:[],listFailed:false};const a=Rt(e,t,n,s==="firing-cap"?"candidates":"children");const w=Dt(n);const p=s==="firing-cap"?
a.found:w===null?[]:a.found.filter(c=>Js(e,t,w,c));return{found:p.map(({path:c,fileKey:A,size:I,mtimeMs:O})=>({path:c,fileKey:A,size:I,mtimeMs:O})),listFailed:a.
listFailed}}if(o.id==="antigravity"&&(s==="deliver"||s==="sizes")){const a=xt(n);if(a===null)return{found:[],listFailed:true};const w=a.flatMap(({path:p})=>{const c=ds(
p);const A=zt(e,t,p)?en(p,{throwIfNoEntry:false}):void 0;return c===null||A===void 0||A.size===0&&s!=="sizes"?[]:[{path:p,fileKey:c,size:A.size,mtimeMs:A.mtimeMs}]});
return{found:w.sort((p,c)=>p.mtimeMs-c.mtimeMs),listFailed:false}}if(r!=="discover")return{found:[],listFailed:false};const l=Jn(n);if(l===null)return{found:[],
listFailed:false};const g=jt(e,t);let v;try{v=_e(l)}catch(a){return{found:[],listFailed:a.code!=="ENOENT"}}const h=[];for(const a of v){const w=hs(a);if(w===null)
continue;const p=le(l,a);if(!us(g,p))continue;try{const c=en(p);if(!c.isFile()||c.size===0&&s!=="sizes")continue;h.push({path:p,fileKey:w,size:c.size,mtimeMs:c.
mtimeMs})}catch{}}return{found:h.sort((a,w)=>a.mtimeMs-w.mtimeMs),listFailed:false}}function Qs(e,t){const n=Jn(e);try{return n!==null&&Lt(le(n,`${t}.jsonl`),{throwIfNoEntry:false})===
void 0}catch{return false}}function Zs(e,t,n){const s=tn.filter(o=>{const r=o.transcriptRoot(e,t);return Xn(r,n)||n.startsWith(`${r}/`)});return s.length===1&&s[0].
isolatesContentRecords}function eo(e,t,n){const s=tn.filter(r=>Xn(r.transcriptRoot(e,t),n));const o=s.length===1&&s[0].redaction!=="pi"?gs(s[0].redaction):qn(e,
t,n);return{cwdKeys:s.length===1?s[0].cwdKeys:tn.flatMap(r=>r.cwdKeys),pathKeys:o.pathKeys,nestedJsonKeys:o.nestedJsonKeys,contentKeys:o.contentKeys,...s.length===
1&&s[0].redaction==="claude-code"?{trackCalls:true,shell:gn(e)}:{},...s.length===1&&s[0].redaction==="codex-cli"?{trackCalls:true,codexFolders:true,shell:gn(e)}:
{},...s.length===1&&s[0].redaction==="antigravity"?{shell:gn(e)}:{},...o.pi===void 0?{}:{places:o.pi.places}}}const gn=e=>{const t=new Map;const n=s=>$(s,t);return(s,o)=>{
const r=Ut(s,o,e,n);return typeof r==="object"&&n(r.folder)===null&&n(o)!==null?"elsewhere":r}};function ve(e){return Ht(e)}function Ce(e,t){const n=t?.get(e);if(n!==
void 0)return n;const s=nn(e)&&ve(e)===null;t?.set(e,s);return s}const lt=new WeakMap;function no(e){if(e===void 0)return void 0;let t=lt.get(e);if(t===void 0){
t={sessions:new Map(e.sessions??[]),cells:new Map(e.cells??[])};lt.set(e,t)}return t}function dt(e,t){const n=[];for(const[s,o]of e??[]){const r=o.dirs.filter(g=>g.
at<t);const l=o.unknownAt!==void 0&&o.unknownAt<t?o.unknownAt:void 0;if(t>0&&l===void 0&&(o.tomb===true||s===sn)){n.push([s,{dirs:[],unknownAt:t-1,...o.tomb===true?
{tomb:true}:{},...o.files===void 0?{}:{files:o.files},...o.evidence===void 0?{}:{evidence:o.evidence}}]);continue}if(r.length===0&&l===void 0)continue;n.push([s,
{dirs:r,...l===void 0?{}:{unknownAt:l},...o.tomb===true&&l!==void 0?{tomb:true}:{},...o.files===void 0?{}:{files:o.files},...o.evidence===void 0?{}:{evidence:o.
evidence}}])}return n}function ut(e,t){const n=e.tool==="exec_command"&&e.at<(t.commitsFrom??Number.POSITIVE_INFINITY)?[...e.files??[],rn]:e.files;return{tool:e.
tool??"",paths:e.paths,...n===void 0?{}:{files:n},...e.named===true?{named:true}:{}}}function ft(e,t){const n=[];if(e===void 0)return n;for(const s of e.entries){
if(s.at<t&&(s.closedAt===null||s.closedAt>=t)){n.push([s.id,ut(s,e)])}}return n}function Ne(e,t,n,s){const o=He(e,t);if(e!==void 0&&o!==void 0&&(s?o.at<=n:o.at<
n))return ut(o,e);return so(e,t)}const ct=new WeakMap;function He(e,t){if(e===void 0)return void 0;let n=ct.get(e);if(n===void 0){n=new Map(e.entries.map(s=>[s.
id,s]));ct.set(e,n)}return n.get(t)}const at=new WeakMap;function wn(e,t,n){if(e===void 0)return false;if(n===0)return false;let s=at.get(e);if(s===void 0){s={entries:new Map(
e.entries.map(r=>[r.id,r.at])),gone:new Set([...e.droppedIds??[],...e.droppedNamed??[],...e.prunedIds??[]])};at.set(e,s)}const o=s.entries.get(t);if(o!==void 0&&
(n===void 0||o<n))return true;return s.gone.has(t)}function to(e,t,n){const s=He(e,t.id);return s!==void 0?s.copy!==true&&s.at!==t.at:t.at>=n&&wn(e,t.id)}function so(e,t){
if(e===void 0)return void 0;if(e.droppedNamedAll===true)return Wn;if(e.droppedNamed===void 0)return void 0;let n=pt.get(e);if(n===void 0){n=new Set(e.droppedNamed);
pt.set(e,n)}return n.has(t)?Wn:void 0}const pt=new WeakMap;function oo(e,t,n,s){return Ne(e.calls===void 0||e.calls===null?void 0:e.calls[t],n,s,false)}function ht(e,t,n,s){
const o=e.folders?.[t]?.skipped;if(o!==void 0&&o<n&&s>o)return true;if(e.calls===void 0||e.calls===null)return false;const r=e.calls[t];if(r===void 0)return s>0;
return n<=r.horizon&&s>0}function kn(e,t,n,s){const o=e.folders?.[t];const r=no(o);return{...s===void 0?{}:{shell:s},turnFolder:()=>vn(o?.changes,n),callFolders:l=>{
const g=e.calls===void 0||e.calls===null?void 0:e.calls[t];return Ne(g,l,n,false)?.paths},callFiles:l=>{const g=e.calls===void 0||e.calls===null?void 0:e.calls[t];
return Ne(g,l,n,false)?.files??[]},ownCall:l=>{const g=e.calls===void 0||e.calls===null?void 0:e.calls[t];return Ne(g,l,n,true)},session:l=>Pe(r?.sessions,l,n),
cell:l=>Pe(r?.cells,l,n),sessionPlaces:()=>os(r?.sessions,n),callsLost:()=>ht(e,t,n,Number.POSITIVE_INFINITY)}}function vn(e,t){if(e===void 0||e.length===0)return null;
let n=0;let s=e.length-1;let o=-1;while(n<=s){const r=n+s>>1;if(e[r].at<=t){o=r;n=r+1}else{s=r-1}}return o===-1?null:e[o].dir}const ro=64*1024*1024;const io=4*1024*
1024;const mt=150;const lo=4*1024*1024;const uo=256*1024;function Or(e,t,n={}){const s=n.maxGapBytes??ro;const o=n.chunkBytes??io;const r=n.nowMs??Date.now;const l=n.
maxGapLineBytes??lo;const g=new Map;const v=new Map;const h=new Set(e.ownRoots.map(d=>ve(d)??d));const a=new Map;const w=d=>{const y=a.get(d);if(y!==void 0)return y;
const k=$(d,g);const m=k!==null&&!h.has(k)||Ce(d,v);a.set(d,m);return m};const p=new Map;const c=(d,y,k)=>oo(e,d,y,k);const A=new Map;const I=d=>{let y=A.get(d);
if(y===void 0){y=et(d,false);A.set(d,y)}return y};let O=null;const b=(d,y)=>{if(O===null||O.fileKey===d&&y<O.at)O={fileKey:d,at:y}};const C=()=>O===null&&e.multi!==
true&&e.above!==true;const x=(d,y,k)=>{const m=p.get(d);const M=m?.tracker;if(m===void 0||M===void 0||y<m.start)return kn(e,d,y,k);return{...k===void 0?{}:{shell:k},
turnFolder:()=>M.turn,callFolders:E=>M.callInfo(E)?.paths,callFiles:E=>M.callInfo(E)?.files??[],ownCall:E=>M.callInfo(E),session:E=>Pe(M.sessions,E,y),cell:E=>Pe(
M.cells,E,y),callsLost:()=>ht(e,d,y,m.start)}};const u=(d,y,k)=>{const m=p.get(d);if(m===void 0||k<m.start)return;const M=m.spec;if(O===null&&e.kind!=="folder"){
let E=(M.codexFolders===true?Hn(y):pn(y,M.cwdKeys)).some(w);const N=!E&&ge(y,M,j=>void(E=E||j.kind==="path"&&w(j.value)),0);if(E||N)b(d,k)}if(M.codexFolders===true){
const E=m.tracker?.step(y,k);if(E?.open!==void 0)m.tracker?.settleCommit(E.open.id,C());if(E?.collapsed===true&&O===null&&e.kind!=="folder")b(d,k);if(O===null&&
e.kind!=="folder"){const N=dn(y,x(d,k,m.spec.shell));if(("dirs"in N?N.dirs:N.evidence??[]).some(w)||"unknown"in N&&N.overflow===true)b(d,k)}}else if(M.trackCalls===
true){const E={at:k,opens:[],closes:[],state:{overflow:false}};st(y,M,E,true);const N=e.calls?.[d];const j=R=>m.held.has(R)||N?.held?.includes(R)===true;for(const R of E.
opens){const D=nt(R,C());const T=m.calls.get(D.id);if(T!==void 0&&(D.copy===true||T.at===D.at))continue;const B=D.copy===true?He(N,D.id):void 0;if(B!==void 0&&B.
copy!==true)continue;const F=T?.copy===true?void 0:T;const L=D.copy!==true&&(F!==void 0||to(N,D,t[d]??0));const z=F?.conversation===true||D.conversation===true||
(D.refs??[]).some(j);const J=L||D.incomplete===true||z;m.calls.set(D.id,{at:F?.at??D.at,paths:D.paths,...J?{incomplete:true}:{},...z?{conversation:true}:{},...D.
edit===true&&!J?{edit:true}:{},...D.commit===true||F?.commit===true?{commit:true}:{},...D.copy===true?{copy:true}:{}})}for(const R of E.closes){if(R.background===
void 0)continue;const D=m.calls.get(R.id);const T=D!==void 0?D.conversation===true:N?.entries.some(B=>B.id===R.id&&B.conversation===true)===true;if(T)m.held.add(
R.background)}}};const _=(d,y)=>{d.snap={at:y,...d.tracker===void 0?{}:{tracker:d.tracker.clone()},calls:new Map(d.calls),unreliable:d.unreliable,held:new Set(d.
held)}};const f=(d,y,k)=>{d.unreliable=true;b(y,Math.min(k,d.coveredTo));d.coveredTo=k};return{cursors:t,facts:p,observe:u,multi(d,y){return O!==null&&(O.fileKey!==
d||y>=O.at)},codexEnv:x,begin(d,y,k,m,M,E=null){if(e.calls===void 0||e.calls===null)return false;const N=t[k]??0;const j=e.calls[k];const R=j===void 0||j.overflowed?
N:j.horizon;const D=d.trackCalls===true&&(m<=R||m<(j?.commitsFrom??N));let T=p.get(k);if(M<=N&&!D&&T===void 0)return false;if(T===void 0){const L=D?Math.min(m,N):
N;const z=e.folders?.[k];const J=d.codexFolders===true?new jn({turn:vn(z?.changes,L),sessions:dt(z?.sessions,L),cells:dt(z?.cells,L),openCalls:ft(e.calls?.[k],L)},
H=>c(k,H,L),ot,H=>wn(e.calls===void 0||e.calls===null?void 0:e.calls[k],H,L),d.shell):void 0;T={start:L,spec:d,coveredTo:L,calls:new Map,unreliable:false,held:new Set,
...J===void 0?{}:{tracker:J}};p.set(k,T)}const B=Math.max(m,T.start);const F=T.snap;if(F!==void 0&&F.at===B){if(F.tracker!==void 0)T.tracker=F.tracker.clone();T.
calls=new Map(F.calls);T.unreliable=F.unreliable;T.held=new Set(F.held);T.coveredTo=B;return true}if(B<T.coveredTo){f(T,k,B);return true}if(B>T.coveredTo){if(B-
T.coveredTo>s){f(T,k,B);_(T,B);return true}const L=I(d);let z=false;const J=(U,Y)=>{if(E!==null&&Y>=E.from&&Y<E.to)return;if(U.length>l){z=true;return}if(U.length>
uo&&n.deadlineAtMs!==void 0&&r()+mt>n.deadlineAtMs){z=true;return}const q=U.toString("utf8");if(d.codexFolders!==true&&!L.some(X=>q.includes(X)))return;try{const X=JSON.
parse(q);if(X!==null&&typeof X==="object"&&!Array.isArray(X))u(k,X,Y)}catch{}};let H;try{H=Ze(fn(y),"r");let U=T.coveredTo;let Y=Buffer.alloc(0);let q=U;let X=false;
while(U<m&&!z){if(n.deadlineAtMs!==void 0&&r()+mt>n.deadlineAtMs){X=true;break}const he=Buffer.alloc(Math.min(o,m-U));const Z=Rn(H,he,0,he.length,U);if(Z<=0)throw new Error(
"short read");const re=Y.length===0?he.subarray(0,Z):Buffer.concat([Y,he.subarray(0,Z)]);U+=Z;let ee=0;for(let me=re.indexOf(10,ee);me!==-1&&!z;me=re.indexOf(10,
ee)){J(re.subarray(ee,me),q+ee);if(!z)ee=me+1}if(z)break;Y=re.subarray(ee);q+=ee;T.coveredTo=q;if(Y.length>l)z=true}if(X||z)f(T,k,m);else{if(Y.length>0)J(Y,q);if(z)
f(T,k,m);else T.coveredTo=m}}catch{f(T,k,m)}finally{if(H!==void 0){try{Qe(H)}catch{}}}}_(T,B);return true},end(d,y){const k=p.get(d);if(k!==void 0&&y>k.coveredTo)
k.coveredTo=y}}}function fo(e,t){const n=e.kind==="folder"?{kind:"folder",ownRoots:[]}:{kind:"repo",ownRoots:e.redactionRoots};if(t===void 0)return n;if(t===null)
return{...n,multi:true,calls:null};const s=t.launchFolder===null?null:$(t.launchFolder,new Map);const o=s===null||!e.redactionRoots.some(r=>(ve(r)??r)===s);return{
...n,multi:e.multi===true,above:o,calls:t.calls,folders:t.folders}}function co(e,t,n){const s=new Map;const o=new Map;let r=0;const l=n!==void 0?e.past:void 0;const g=()=>n===
void 0?void 0:l?.facts.get(n.fileKey);const v=()=>{if(n===void 0||e.calls===null)return void 0;const f=e.calls?.[n.fileKey];return f??(l!==void 0&&(l.cursors[n.
fileKey]??0)===0?gt:void 0)};const h=n!==void 0&&n.codex===true;const a=n!==void 0&&n.trackCalls&&!h&&e.calls!==void 0?{calls:f=>{const d=ye(f);const y=Lo(v(),d,
r);if(typeof y!=="string"||y==="conversation")return y;const k=g();if(k===void 0)return y;const m=k.calls.get(d);if(m!==void 0&&m.at<r)return m.conversation===true?
"conversation":m.incomplete===true?"unknown":m.paths.length===0?"none":m.paths;if(r<k.start)return y;if(k.unreliable)return"unknown";return k.start===0?"none":y}}:
{};const w=f=>typeof f==="string"?g()?.calls.get(ye(f))??He(v(),ye(f)):void 0;const p=f=>{if(typeof f!=="string"||!("calls"in a))return null;const d=w(f);return d?.
edit===true&&d.paths.length>0&&d.paths.every(y=>nn(y)&&Ie(Dn(y))&&$(y,s)!==null)?d.paths:null};const c=f=>(f.type==="assistant"||f.type==="user")&&Te(f.message)&&
Array.isArray(f.message.content)?f.message.content:[];const A=(f,d)=>{const y=c(f).filter(Te);return y.some(k=>{const m=k.type==="tool_result";const M=w(m?k.tool_use_id:
k.type==="tool_use"?k.id:null);const E=M!==void 0&&(M.paths.length>0||M.copy!==true&&(g()?.calls.has(ye(String(m?k.tool_use_id:k.id)))===true||M.at>=(v()?.commitsFrom??
Number.POSITIVE_INFINITY)));if(E)return M.commit===true&&(M.incomplete===true||M.paths.some(d));return m&&"calls"in a&&v()?.commitsFrom!==0&&(g()?.start??1)!==0&&
(O.multi===true||e.above===true)})};const I=f=>{const d=c(f);const y=tt(d)?d.map(m=>m.id):d.every(m=>Te(m)&&m.type==="tool_result")?d.map(m=>m.tool_use_id):[];const k=y.
map(p);return k.length===0||k.includes(null)?null:k.flatMap(m=>m??[])};const O={...n!==void 0&&(e.calls!==void 0||l!==void 0)?{at:f=>void(r=f)}:{},...a};if(l!==
void 0&&n!==void 0)O.observe=f=>l.observe(n.fileKey,f,r);if(e.multi!==void 0){const f=e.multi;Object.defineProperty(O,"multi",{enumerable:true,get:()=>{if(f)return true;
return n!==void 0&&l!==void 0&&l.multi(n.fileKey,r)}})}const b=new Set(e.ownRoots.map(f=>ve(f)??f));const C=new Map;const x=f=>{const d=C.get(f);if(d!==void 0)return d;
const y=$(f,s);const k=y!==null&&!b.has(y);C.set(f,k);return k};const u=()=>l!==void 0&&n!==void 0?l.codexEnv(n.fileKey,r,n.shell):kn(e,n?.fileKey??"",r,n?.shell);
const _=h&&n!==void 0?{placed:f=>De(f)?.every(d=>!d.includes("\0")&&!Ce(d,o))===true,namedFiles:f=>{const d=De(f);if(d!==void 0&&d!==null)return d.map(m=>ve(m)??
m);const y=g();if(y!==void 0&&y.unreliable&&r>=y.start)return e.kind==="folder"?[ze]:[];const k=dn(f,u());return[...k.files??[],...k.inputFiles??[]].flatMap(m=>{
if(m===ze)return[m];if(m===rn)return O.multi===true||e.above===true?[ze]:[];if(m.startsWith(on))return x(m.slice(on.length))?[ze]:[];return[ve(m)??m]})}}:{};if(e.
kind==="folder"){return Object.defineProperties({hole:f=>$(f,s)!==null,foreignRecord:f=>A(f,x),..._},Object.getOwnPropertyDescriptors(O))}if(h&&n!==void 0){const f=n.
fileKey;const d=()=>e.multi===true||l!==void 0&&l.multi(f,r);const y=k=>{const m=De(k);if(m!==void 0&&m!==null&&!m.some(j=>Ce(j,o)))return m.some(x);const M=g();
if(M!==void 0&&M.unreliable&&r>=M.start)return d();const E=dn(k,l!==void 0?l.codexEnv(f,r,n.shell):kn(e,f,r,n.shell));if(!("dirs"in E))return d();const N=new Set;
for(const j of E.dirs){if(Ce(j,o))return d();const R=$(j,s);if(R!==null)N.add(R)}if(N.size===0)return false;if(N.size>1)return true;return!b.has([...N][0])};return Object.
defineProperties({foreignRecord:y,..._},Object.getOwnPropertyDescriptors(O))}return Object.defineProperties({foreignRecord:f=>(I(f)??pn(f,t)).some(x)||A(f,x),...n?.
shell===void 0||n.trackCalls?{}:{commitElsewhere:(f,d)=>{const y=Pn(f)?n.shell(f,d??e.ownRoots[0]??"/"):null;return y==="elsewhere"||y==="unread"&&O.multi===true||
y!==null&&typeof y==="object"&&x(y.folder)}},ownEdit:f=>I(f)?.every(d=>b.has($(d,s)??""))===true},Object.getOwnPropertyDescriptors(O))}function ao(e,t){const n=as(
e);const s=cs(t);const o=[".spool.jsonl",".pending.jsonl",".rewrites.jsonl",".inferred.jsonl"];let r;try{r=_e(n)}catch(w){return{listFailed:w.code!=="ENOENT",spoolKeys:[],
ledgerKeys:[],unmappedSpool:false,ledgerDigests:[]}}const l=w=>{try{const p=Ee(le(fe(e),`${w}.repo`),"utf8").trim();const c=p.startsWith(we)?p.slice(we.length):
p;return nn(c)&&un(p)===w?p:null}catch{return null}};const g=[];const v=[];const h=[];let a=false;for(const w of r){const p=o.some(O=>Ie(le(n,w,`${s}${O}`)));const c=Ie(
le(n,w,`${s}.json`));if(!p&&!c)continue;const A=l(w);const I=A!==null&&A.startsWith(we);if(c){h.push(w);if(A!==null&&!I)v.push(A)}if(p){if(A===null)a=true;else if(!I)
g.push(A)}}return{listFailed:false,spoolKeys:g,ledgerKeys:v,unmappedSpool:a,ledgerDigests:h}}function po(){return Es(_s)!==null}function yt(e,t){const n=t.seams?.
spawnOk??po;const s=t.known!==void 0&&(e===t.known.keys.worktree||$e(t.known.keys.worktree)===e)?t.known:null;if(s===null&&!n())return null;const o=s!==null?s.keys:
(t.seams?.resolveKeys??Vn)(e);if(!n())return null;if(o===null)return"unnamed";const r=s!==null?s.slugOf():(t.seams?.slugOf??Un)(o.worktree);if(!n())return null;
if(r===null)return"unnamed";const l=(t.seams?.rootsOf??ms)(o);if(!n())return null;return{state:"repo",toplevel:o.worktree,commonDir:o.consent,slug:r,roots:[...l]}}
function ae(e){return e.slug.startsWith("local:")?`common:${e.commonDir}`:Fe(e.slug)}function ho(e,t,n){const s=ps(e,{repoKey:t,sessionId:n});return s!==null&&Ie(
s)}function mo(e,t,n){const s=n.filter(l=>ho(e,l,t));if(s.length===0)return{ledgerKey:n[0],setAside:[],adopted:false};let o=s[0];let r=[-1,-1];for(const l of s){
const g=an(e,{repoKey:l,sessionId:t});const v=Math.max(0,...Object.values(g.files).map(a=>a.lastSentAt));const h=[v,g.seq];if(h[0]>r[0]||h[0]===r[0]&&h[1]>r[1]){
o=l;r=h}}return{ledgerKey:o,setAside:s.filter(l=>l!==o),adopted:true}}const gt={entries:[],horizon:0,overflowed:false,commitsFrom:0};class Sn{ids;all;constructor(t,n){
this.ids=new Set(t??[]);this.all=n===true}note(t){if(t.named!==true&&(t.files?.length??0)===0)return void 0;this.ids.delete(t.id);this.ids.add(t.id);if(this.ids.
size>se){const n=this.ids.values().next().value;this.ids.delete(n);this.all=true;return{evicted:n}}return{}}fields(){return{...this.ids.size>0?{droppedNamed:[...this.
ids]}:{},...this.all?{droppedNamedAll:true}:{}}}}function bn(e,t){e.delete(t);e.add(t);if(e.size>se){const n=e.values().next().value;e.delete(n);return n}return void 0}
function wt(e,t,n,s,o){let r=e.entries;let l=e.horizon;let g=e.overflowed;const v=[...e.droppedIds??[]];let h=0;const a=new Sn(e.droppedNamed,e.droppedNamedAll);
const w=new Set(e.prunedIds??[]);const p=new Set;let c=0;const A=Math.max(0,r.length-o);for(let O=0;O<A;O+=1){const b=r[O];if(c>=t)break;if(Ue(b)===0&&!n)continue;
p.add(b.id);c+=s==="text"?Ue(b):St(b);const C=pe(b.id);if(b.closedAt===null){v.push(b.id);if(s==="full")c-=C;if(v.length-h>se){if(s==="full")c+=pe(v[h]);h+=1;g=
true;a.all=true}}else{l=Math.max(l,b.closedAt);const u=bn(w,b.id);if(s==="full")c-=C-(u===void 0?0:pe(u))}const x=a.note(b);if(s==="full"&&x!==void 0)c-=C-(x.evicted===
void 0?0:pe(x.evicted))}if(p.size===0&&v.length-h<=se)return{log:e,freed:0};if(p.size>0)r=r.filter(O=>!p.has(O.id));if(v.length-h>se){const O=v.length-h-se;if(s===
"full")for(let b=0;b<O;b+=1)c+=pe(v[h+b]);h+=O;g=true;a.all=true}const I=h>0?v.slice(h):v;return{log:{entries:r,horizon:l,overflowed:g,...e.commitsFrom===void 0?
{}:{commitsFrom:e.commitsFrom},...I.length>0?{droppedIds:I}:{},...a.fields(),...w.size>0?{prunedIds:[...w]}:{},...e.held===void 0?{}:{held:e.held}},freed:c}}function yo(e,t,n=false,s="\
full",o=0){return wt(e,t,n,s,o).log}const go=6*1024*1024;const wo=64;const kt=512;const ko=64*1024;const vo=160;const So=20;const vt=10;const bo=160;const Ao=64;
const Oo=64;const Se=e=>Buffer.byteLength(JSON.stringify(e),"utf8");const pe=e=>Se(e)+1;const oe=e=>{let t=0;for(const n of e??[])t+=pe(n);return t};function St(e){
const t=(e.conversation===true?So:0)+(e.refs===void 0?0:vt+oe(e.refs));return vo+Se(e.id)+(e.tool===void 0?0:Se(e.tool))+oe(e.paths)+oe(e.files)+t}function be(e,t){
let n=bo+Se(e);for(const s of t.dirs)n+=Se(s.dir)+Ao;return n+oe(t.files)+oe(t.evidence)}const bt=e=>Oo+(e.dir===null?0:Se(e.dir));function At(e,t){let n=0;for(const s of e?.
entries??[])n+=St(s);n+=oe(e?.droppedIds)+oe(e?.droppedNamed)+oe(e?.prunedIds);if(e?.held!==void 0)n+=vt+oe(e.held);for(const[s,o]of t?.sessions??[])n+=be(s,o);
for(const[s,o]of t?.cells??[])n+=be(s,o);for(const s of t?.changes??[])n+=bt(s);return n}function Ir(e,t){let n=0;for(const s of new Set([...Object.keys(e),...Object.
keys(t)]))n+=kt+At(e[s],t[s]);return n}class Io{items=[];push(t,n){this.items.push([t,n]);let s=this.items.length-1;while(s>0){const o=s-1>>1;if(this.items[o][0]>=
this.items[s][0])break;[this.items[o],this.items[s]]=[this.items[s],this.items[o]];s=o}}pop(){const t=this.items[0];const n=this.items.pop();if(t===void 0||n===
void 0)return void 0;if(this.items.length>0){this.items[0]=n;let s=0;for(;;){const o=2*s+1;const r=o+1;let l=s;if(o<this.items.length&&this.items[o][0]>this.items[l][0])
l=o;if(r<this.items.length&&this.items[r][0]>this.items[l][0])l=r;if(l===s)break;[this.items[l],this.items[s]]=[this.items[s],this.items[l]];s=l}}return t}takeTop(t){
for(;;){const n=this.pop();if(n===void 0)return void 0;if(!t(n[0],n[1]))continue;while(this.items.length>0&&!t(this.items[0][0],this.items[0][1]))this.pop();return{
size:n[0],key:n[1],next:this.items.length>0?this.items[0][0]:0}}}}const Ye={freed:0,changed:false};function _o(e,t,n=go){const s=[...new Set([...Object.keys(e),
...Object.keys(t)])];const o=new Map;let r=0;for(const w of s){const p=kt+At(e[w],t[w]);o.set(w,p);r+=p}if(r<=n)return false;let l=false;const g=(w,p,c)=>({freed:c,
changed:w!==p||c!==0});const v=[(w,p)=>Ot(e,w,p,wo),(w,p)=>{let c=0;let A=false;for(const I of["prunedIds","droppedNamed","droppedIds"]){const O=e[w];if(O===void 0||
c>=p)break;const b=Eo(O,I,p-c);e[w]=b.log;c+=b.freed;A||=b.log!==O}return{freed:c,changed:A}},(w,p)=>{let c=0;let A=false;for(const I of["sessions","cells"]){const O=t[w];
if(O===void 0||c>=p)break;const b=Mo(O[I],p-c);if(b.lost)l=true;if(b.lost)t[w]={...O,[I]:b.entries};c+=b.freed;A||=b.lost}return{freed:c,changed:A}},(w,p)=>{let c=0;
let A=false;for(const I of["sessions","cells"]){const O=t[w];if(O===void 0||c>=p)break;const b=Fo(O[I],p-c);if(b.collapsed)l=true;if(b.collapsed)t[w]={...O,[I]:b.
entries};c+=b.freed;A||=b.collapsed}return{freed:c,changed:A}},(w,p)=>{const c=t[w];if(c===void 0)return Ye;const A=To(c.changes,p);if(A.changes===c.changes)return Ye;
t[w]={...c,changes:A.changes};return g(c.changes,A.changes,A.freed)}];const h=[(w,p)=>Ot(e,w,p,0)];const a=(w,p)=>{const c=new Io;const A=new Set;for(const b of s)
c.push(o.get(b),b);let I=s.length;const O=(b,C)=>!A.has(C)&&o.get(C)===b;while(r>n){const b=c.takeTop(O);if(b===void 0)return;const C=r-n;const x=Math.min(C,Math.
max(b.size-b.next,Math.ceil(C/Math.max(1,I)),p));let u=0;let _=false;for(const f of w){if(u>=x)break;const d=f(b.key,x-u);u+=d.freed;_||=d.changed}if(!_){A.add(
b.key);I-=1;continue}r-=u;o.set(b.key,b.size-u);c.push(b.size-u,b.key)}};a(v,ko);if(r>n)a(h,0);return l}function Ot(e,t,n,s){const o=e[t];if(o===void 0)return Ye;
const r=wt(o,n,true,"full",s);if(r.log===o)return Ye;e[t]=r.log;return{freed:r.freed,changed:true}}function Eo(e,t,n){const s=e[t]??[];let o=0;let r=0;while(o<s.
length&&r<n){r+=pe(s[o]);o+=1}if(o===0)return{log:e,freed:0};const l=s.slice(o);const{[t]:g,...v}=e;void g;const h={...v,...l.length>0?{[t]:l}:{}};if(t==="dropp\
edIds")return{log:{...h,overflowed:true,droppedNamedAll:true},freed:r};if(t==="droppedNamed")return{log:{...h,droppedNamedAll:true},freed:r};return{log:h,freed:r}}
function Mo(e,t){const n=new Gn(e??[]);const s=n.has(sn);const o=s?0:be(sn,{dirs:[],unknownAt:0});let r=0;let l=false;while(r<t+o){const g=n.evictOldestTomb(0);
if(g===void 0)break;r+=be(g[0],g[1]);l=true}if(l)r-=o;return{entries:Be(l?[...n]:e??[]),lost:l,freed:r}}function Fo(e,t){const n=new Gn(e??[]);let s=0;for(;;){if(s>=
t)break;const o=n.oldestText();if(o===void 0)break;const r=n.get(o);n.collapse(o,0);s+=be(o,r)-be(o,n.get(o))}return{entries:Be([...n]),collapsed:n.takeCollapsed(),
freed:s}}function To(e,t){let n=0;let s=0;while(n<e.length-1&&s<t){s+=bt(e[n]);n+=1}return{changes:n===0?e:e.slice(n),freed:s}}function Ue(e){return zn(e.paths)+
zn(e.files??[])}function Co(e,t,n){const s=[...e.entries];const o=new Map(s.map((u,_)=>[u.id,_]));const r=new Set([...e.droppedIds??[],...e.droppedNamed??[],...e.
prunedIds??[]]);const l=new Set(e.held??[]);const g=u=>u!==void 0&&u.some(_=>l.has(_));for(const u of t.opens){const _=o.get(u.id);if(_!==void 0&&(u.copy===true||
s[_].copy!==true)){if(u.tool!==void 0)s[_]={...ln(s[_],u),closedAt:null};else if(u.copy!==true&&s[_].at!==u.at){const{edit:m,...M}=s[_];s[_]={...M,incomplete:true,
closedAt:null,...u.commit===true?{commit:true}:{},...u.conversation===true||g(u.refs)?{conversation:true}:{}}}continue}if(_===void 0)o.set(u.id,s.length);const f=u.
tool===void 0&&u.copy!==true&&r.has(u.id);const d={id:u.id,at:u.at,paths:u.paths,closedAt:null,...u.incomplete===true||f?{incomplete:true}:{},...u.edit===true&&
!f?{edit:true}:{},...u.commit===true?{commit:true}:{},...u.unread===true?{unread:true}:{},...u.copy===true?{copy:true}:{},...u.tool===void 0?{}:{tool:u.tool},...u.
files===void 0?{}:{files:u.files},...u.named===true?{named:true}:{},...u.conversation===true||g(u.refs)?{conversation:true,incomplete:true}:{},...u.refs===void 0?
{}:{refs:u.refs}};const y=u.tool!==void 0&&r.has(u.id)?ln(d):d;const k=Ue(y)>Me?y.tool!==void 0?{...ln({...y,files:[]},y),paths:[]}:{...y,paths:[],incomplete:true}:
y;if(_===void 0)s.push(k);else s[_]=k}let v=false;for(const u of t.closes){const _=o.get(u.id);if(_===void 0)continue;const f=s[_];if(f.closedAt===null)s[_]={...f,
closedAt:u.at};if(f.conversation===true&&u.background!==void 0&&!l.has(u.background)){l.add(u.background);v=true}}if(v){for(let u=0;u<s.length;u+=1)if(s[u].conversation!==
true&&g(s[u].refs))s[u]={...s[u],conversation:true,incomplete:true}}const h=[...l].slice(-Hs);let a=e.overflowed||n||t.overflow;let w=e.horizon;let p=s;let c=e.
droppedIds??[];const A=new Sn(e.droppedNamed,e.droppedNamedAll);const I=new Set(e.prunedIds??[]);const O=u=>void A.note(u);const b=p.filter(u=>u.closedAt===null);
if(b.length>hn){const u=b.slice(0,b.length-hn);const _=new Set(u.map(f=>f.id));p=p.filter(f=>!_.has(f.id));c=[...c,...u.map(f=>f.id)];for(const f of u)O(f);if(c.
length>se){c=c.slice(c.length-se);a=true;A.all=true}}let C=0;for(const u of p)C+=Ue(u);if(C>Me){const u=yo({entries:p,horizon:w,overflowed:a,...c.length>0?{droppedIds:c}:
{},...A.fields(),...I.size>0?{prunedIds:[...I]}:{}},C-Me,false,"text");p=[...u.entries];w=u.horizon;a=u.overflowed;c=u.droppedIds??[];A.ids.clear();for(const _ of u.
droppedNamed??[])A.ids.add(_);A.all=u.droppedNamedAll===true;I.clear();for(const _ of u.prunedIds??[])I.add(_)}const x=p.filter(u=>u.closedAt!==null).sort((u,_)=>u.
closedAt-_.closedAt);if(x.length>mn){const u=x.slice(0,x.length-mn);const _=new Set(u.map(f=>f.id));w=Math.max(w,...u.map(f=>f.closedAt));p=p.filter(f=>!_.has(f.
id));for(const f of u){O(f);bn(I,f.id)}}return{entries:p,horizon:w,overflowed:a,...e.commitsFrom===void 0?{}:{commitsFrom:e.commitsFrom},...c.length>0?{droppedIds:c}:
{},...A.fields(),...I.size>0?{prunedIds:[...I]}:{},...h.length>0?{held:h}:{}}}function No(e,t){let n=e.horizon;const s=[];const o=new Sn(e.droppedNamed,e.droppedNamedAll);
const r=new Set(e.prunedIds??[]);for(const l of e.entries){if(l.closedAt!==null&&l.closedAt<t&&l.conversation!==true&&l.files?.includes(Zt)!==true){bn(r,l.id);n=
Math.max(n,l.closedAt);o.note(l);continue}s.push(l)}return s.length===e.entries.length&&n===e.horizon?e:{entries:s,horizon:n,overflowed:e.overflowed,...e.commitsFrom===
void 0?{}:{commitsFrom:e.commitsFrom},...e.droppedIds===void 0?{}:{droppedIds:e.droppedIds},...o.fields(),...r.size>0?{prunedIds:[...r]}:{},...e.held===void 0?{}:
{held:e.held}}}function Lo(e,t,n){if(e===void 0)return"unknown";const s=e.entries.find(o=>o.id===t);if(s!==void 0)return s.conversation===true?"conversation":s.
incomplete===true?"unknown":s.paths;if(e.droppedIds?.includes(t)===true)return"unknown";return e.overflowed||n<=e.horizon?"unknown":"none"}function _r(e){const t=Ge(
e.home,e.sessionId);const n=t===null?We(e.sessionId):t.transcriptPath===null||Do(t.transcriptPath,e.transcriptPath)?t:{...We(e.sessionId),stopped:t.stopped};const s=e.
seams?.scanWindowBytes??Zn;const o=eo(e.home,e.env,e.transcriptPath);const r=Zs(e.home,e.env,e.transcriptPath);const l=r?it(e.home,e.env,e.transcriptPath,"evide\
nce"):{found:[],listFailed:false};const g=!r?[]:[{fileKey:"main",path:e.transcriptPath},...l.found.map(i=>({fileKey:i.fileKey,path:i.path}))];const v={...n.scan};
const h={...n.calls};const a={...n.folders};const w=e.mode==="end"||e.drain===true;let p=n.launchFolder;let c=n.oversize;let A=!l.listFailed;const I=[];const O=[];
if(e.turnEndCwd!==null)I.push(e.turnEndCwd);for(const i of g){if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;const S=v[i.fileKey];const K=S===void 0?0:S.offset;
const G=i.fileKey==="main"?e.scanLimit:void 0;if(G!==void 0&&S!==void 0&&S.offset>=G)continue;let ne;try{ne=Xt(e.home,i.path,K)}catch{A=false;continue}const P=Ts(
i.path,K,K+s,o,{held:ne.held,...ne.until===void 0?{}:{until:ne.until},...G===void 0?{}:{maxEnd:G},includeUnterminatedTail:w,maxLineBytes:e.seams?.maxLineBytes,maxDistinctHits:e.
seams?.maxDistinctHits,maxReadBytes:s,continueSkipping:S?.skipping===true,...o.codexFolders===true?{codex:{turn:js(a[i.fileKey]),sessions:a[i.fileKey]?.sessions??
[],cells:a[i.fileKey]?.cells??[],openCalls:ft(h[i.fileKey],K),calls:V=>Ne(h[i.fileKey],V,K,false),seen:V=>wn(h[i.fileKey],V)}}:{}});if(P.kind==="unreadable"){A=
false;continue}if(S!==void 0&&P.size<S.offset){A=false;delete v[i.fileKey];delete h[i.fileKey];delete a[i.fileKey];continue}const Q=h[i.fileKey]??(S===void 0?gt:
{entries:[],horizon:S.offset,overflowed:true});O.push(...Ko(i,Q,P.calls,P.folders.ended));h[i.fileKey]=Co(Q.commitsFrom===void 0?{...Q,commitsFrom:S?.offset??0}:
Q,P.calls,P.oversizeLines>0);if(o.codexFolders===true){const V=[...a[i.fileKey]?.changes??[],...P.folders.changes];a[i.fileKey]={changes:Gs(V),sessions:Be(P.folders.
sessions),cells:Be(P.folders.cells),...a[i.fileKey]?.skipped!==void 0||P.folders.skipped!==void 0?{skipped:a[i.fileKey]?.skipped??P.folders.skipped}:{}}}v[i.fileKey]=
{offset:P.scannedTo,size:P.size,...P.skipping?{skipping:true}:{}};const ue=!P.skipping&&P.scannedTo>=P.size||P.torn||P.skipping&&P.scannedTo>=P.size&&w;if(!ue)A=
false;if(P.oversizeLines>0||P.capped)c=true;for(const V of P.hits){if(V.kind==="cwd"&&p===null&&i.fileKey==="main")p=V.value;I.push(V.value)}}if(_o(h,a))c=true;
for(const i of g)if(v[i.fileKey]===void 0)A=false;const b=new Set(g.map(i=>i.fileKey));let C=false;for(const[i,S]of Object.entries(n.scan)){if(b.has(i)||S.offset>=
S.size&&S.skipping!==true)continue;if(Qs(e.transcriptPath,i))C=true;else A=false}const x=new Map;const u=i=>{if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;
const S=n.roots[i]??yt(i,e);x.set(i,S==="unnamed"?null:S);if(S===null||S==="unnamed")return null;return S.state==="repo"&&je(e.home,{worktree:S.toplevel,consent:S.
commonDir},S.slug)==="granted"};const{found:_,unanswered:f}=o.shell===void 0?{found:[],unanswered:false}:ks({home:e.home,env:e.env,sessionId:e.sessionId,transcriptPath:e.
transcriptPath,codex:o.codexFolders===true,shell:o.shell,turnFolderAt:(i,S)=>vn(a[i]?.changes,S),isChosen:u},O);const d=ao(e.home,e.sessionId);if(d.listFailed)A=
false;const y=new Map;const k=new Map;const m=[];const M=new Set;const E=(i,S)=>{const K=$(i,y);if(K===null&&S&&Ce(i,k))c=true;if(K===null)return;if(S)M.add(K);
if(!m.includes(K))m.push(K)};for(const i of I)E(i,true);const N=new Set;if(r){for(const i of d.spoolKeys){E(i,true);const S=$(i,y);if(S!==null&&(n.failures[S]??
0)===0)N.add(S)}for(const i of d.ledgerKeys)E(i,false);for(const{root:i}of _)E(i,true)}for(const i of n.unresolved)if(!n.ledgerOnly.includes(i))M.add(i);const j=new Set(
n.ledgerOnly.filter(i=>!M.has(i)));for(const i of m)if(!M.has(i)&&n.roots[i]===void 0)j.add(i);const R={...n.roots};const D=[...n.unresolved];for(const i of m)if(!D.
includes(i)&&R[i]===void 0)D.push(i);const T=[...D.filter(i=>N.has(i)),...D.filter(i=>!N.has(i))];const B=e.seams?.maxNewRoots??Bs;const F=new Map;let L=e.seams?.
maxRootsWithCommits??Ps;const z=[];const J=[];const H={...n.failures};let U=0;for(const i of T){if(R[i]!==void 0)continue;const S=x.get(i);if(S!==void 0&&S!==null){
F.set(i,S);continue}if(N.has(i)&&L>0)L-=1;else if(U>=B){z.push(i);continue}else U+=1;if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;const K=yt(i,e);if(K===
null){z.push(i);continue}if(K==="unnamed"){if(e.countedThisInvocation===void 0||!e.countedThisInvocation.has(i)){H[i]=(H[i]??0)+1;e.countedThisInvocation?.add(i)}
if((H[i]??0)>=Ds)F.set(i,{state:"nonrepo"});else J.push(i);continue}F.set(i,K)}for(const i of D)if(F.has(i))R[i]=F.get(i);const Y=[...z,...J];const q=A&&Y.length===
0;const X=q&&!C;const he=X;const Z=e.turnEndCwd===null?null:$(e.turnEndCwd,y);const re=new Map;for(const[i,S]of Object.entries(R)){if(S.state!=="repo")continue;
const K=je(e.home,{worktree:S.toplevel,consent:S.commonDir},S.slug);const G=ae(S);const ne=re.get(G)??[];ne.push({root:i,info:S,standing:K,viaLedgerOnly:j.has(i)});
re.set(G,ne)}const ee=new Set(Object.values(R).flatMap(i=>i.state==="repo"?[un(i.toplevel)]:[]));const me=d.ledgerDigests.some(i=>!ee.has(i));const Ae=[];const Le=[];
const Je=new Map(n.targets.filter(i=>i.kind==="repo").map(i=>[i.groupKey??Fe(i.slug),i]));const de=[];const An=new Set;for(const[i,S]of re){if(S.every(W=>W.viaLedgerOnly))
continue;const K=S.filter(W=>W.standing==="granted");if(K.length===0){if(S.every(te=>te.standing==="undecided")){const te=S[0].info;Le.push({kind:"repo",name:te.
slug.startsWith("local:")?te.toplevel:te.slug,at:e.nowMs})}const W=Je.get(i);if(W!==void 0)de.push(W);continue}if(!r&&!K.some(W=>W.root===Z)){const W=Je.get(i);
if(W!==void 0)de.push(W);continue}const G=[...K].sort((W,te)=>Number(te.root===Z)-Number(W.root===Z));const ne=[...new Set(G.map(W=>W.info.toplevel))];const P=[
...new Set(G.flatMap(W=>W.info.roots))];const Q=Je.get(i);let ue;if(Q!==void 0){ue={ledgerKey:Q.ledgerKey,setAside:[...Q.setAsideLedgers]}}else{const W=mo(e.home,
e.sessionId,ne);if(me&&!he)continue;ue=W;An.add(i)}const V=G.find(W=>W.info.toplevel===ue.ledgerKey)??G[0];const Ct=c||Y.length>0||Object.entries(R).some(([W,te])=>!j.
has(W)&&(te.state!=="repo"||ae(te)!==i));const Ln={...Q?.multi===true||Ct?{multi:true}:{},kind:"repo",slug:Q?.slug??V.info.slug,groupKey:i,ledgerKey:ue.ledgerKey,
redactionRoots:P,worktrees:ne,commonDir:Q?.commonDir??V.info.commonDir,setAsideLedgers:ue.setAside};de.push(Ln);Ae.push(Ln)}const On=p===null?null:$(p,y);const In=On===
null?void 0:R[On];const _n=In?.state==="repo"&&!c&&Y.length===0&&Object.entries(R).every(([i,S])=>j.has(i)||S.state==="repo"&&ae(S)===ae(In));for(const[i,S]of Object.
entries(h))if(S.entries.some(K=>K.unread===true||K.files?.includes(rn)===true))h[i]={...S,entries:S.entries.map(K=>ns(nt(K,_n),_n))};const Ve=new Map;for(const i of _){
if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;const S=R[i.root];if(S?.state!=="repo")continue;const K={repoKey:S.toplevel,sessionId:e.sessionId};if([...bs(
e.home,K),...Ss(e.home,K)].some(({sha:G})=>G===i.sha))continue;if(i.named&&!xo(e,o,i,Ae.find(({groupKey:G})=>G===ae(S)),{...n,launchFolder:p,calls:h,folders:a,roots:R}))
continue;Ve.set(S.toplevel,[...Ve.get(S.toplevel)??[],{sha:i.sha,branch:null,at:new Date(i.madeAt).toISOString(),files:As(S.toplevel,e.home,i.sha),attribution:"\
commit_in_output",observedAt:i.madeAt,...i.fileKey==="main"?{observedPos:i.resultAt}:{}}])}let En=true;for(const[i,S]of Ve){if(e.heartbeat!==void 0&&!e.heartbeat())
throw new ce;const K=vs(e.home,{repoKey:i,sessionId:e.sessionId},S);if(K==="busy")throw new $s;if(K==="unwritten")En=false}const It=Object.keys(R).length>0||Y.length>
0||d.spoolKeys.length>0||d.unmappedSpool;const Mn=e.seams?.folderStanding??(i=>Yn(e.home,i));let Oe=null;const ie=n.targets.find(i=>i.kind==="folder")??null;const _t=ie===
null?null:un(ie.ledgerKey);const Et=d.ledgerDigests.some(i=>i!==_t&&!ee.has(i));const Fn=!It&&!Et;if(!r){}else if(ie!==null){if(q&&Fn&&Mn(ie.folder??"")==="gran\
ted")Oe=ie}else if(e.mode==="end"&&q&&Fn&&p!==null){const i=$e(p);if(i!==null){const S=Mn(i);if(S==="granted"){Oe={kind:"folder",slug:Xs(i),ledgerKey:Ys(i),redactionRoots:[
i],worktrees:[],commonDir:null,folder:i,setAsideLedgers:[]}}else if(S==="undecided"){Le.push({kind:"folder",name:i,at:e.nowMs})}}}if(Oe!==null){de.push(Oe);Ae.push(
Oe)}else if(ie!==null){de.push(ie)}const Tn=de.filter(i=>n.stopped[Xe(i)]===void 0);if(Tn.length>0){const i=Tn.map(S=>an(e.home,{repoKey:S.ledgerKey,sessionId:e.
sessionId}));for(const[S,K]of Object.entries(h)){h[S]=No(K,Math.min(...i.map(G=>cn(G,S).sentOffset)))}}const Cn=Z===null?void 0:R[Z];const Mt=Cn?.state==="repo"?
Fe(Cn.slug):null;const Nn=e.drain===true?t?.owner:ls(e.home,e.env)??void 0;const Ke={v:1,sessionId:e.sessionId,launchFolder:p,scan:v,calls:h,folders:a,oversize:c,
failures:H,roots:R,unresolved:Y,ledgerOnly:[...j],targets:de,undecided:Le,stopped:n.stopped,settled:X,transcriptPath:e.transcriptPath,...Nn===void 0?{}:{owner:Nn},
firedAt:e.drain===true?n.firedAt:e.nowMs,updatedAt:e.nowMs};if(e.heartbeat!==void 0&&!e.heartbeat())throw new ce;const xe=En&&!f?0:(n.unlisted??0)+1;const Re=xe>
0&&xe<zs;const qe=rt(e.home,Re?{...Ke,scan:n.scan,calls:n.calls,folders:n.folders,settled:false,unlisted:xe}:Ke);const Ft=(qe?Ae:Ae.filter(i=>i.kind==="repo"?!An.
has(i.groupKey??Fe(i.slug)):ie!==null)).filter(i=>n.stopped[Xe(i)]===void 0);const Tt=qe&&!Re&&!X&&Object.entries(v).some(([i,{offset:S}])=>S>(n.scan[i]?.offset??
0));return{targets:Ft,undecided:Le,settled:X&&!Re,exhausted:X,gotFurther:Tt,persisted:qe,turnEndSlug:Mt,record:Re?{...Ke,unlisted:xe}:Ke}}function Ko({fileKey:e,
path:t},n,{opens:s,closes:o},r){const l=new Map;for(const{id:v,at:h,commit:a,copy:w,incomplete:p,files:c}of[...n.entries.filter(({closedAt:A})=>A===null),...s]){
if(w===true)continue;const A=p!==true&&(a===true||c?.some(I=>I.startsWith(on))===true);l.set(v,A&&!l.has(v)?h:null)}const g=r.map(v=>({fileKey:e,path:t,callAt:v,
resultAt:v}));for(const{id:v,at:h}of o){const a=l.get(v)??null;if(a!==null)g.push({fileKey:e,path:t,callAt:a,resultAt:h});l.set(v,null)}return g}function xo(e,t,{
shownBy:n,root:s,startedIn:o},r,l){const g=$(o,new Map);const[v,h]=[l.roots[s],g===null?void 0:l.roots[g]];if(r===void 0||v?.state!=="repo"||!Ie(o)||g!==null&&(h?.
state!=="repo"||ae(h)===ae(v)))return false;const[a,w,p]=[fo(r,l),qn(e.home,e.env,n[0].path),fs(e.home,e.env)];const c=({fileKey:A,path:I,callAt:O,resultAt:b})=>{
const C=co(a,t.cwdKeys,{fileKey:A,trackCalls:t.trackCalls===true,codex:t.codexFolders===true,...t.shell===void 0?{}:{shell:t.shell}});const x=Ze(fn(I),"r");try{
const{size:u}=xn(x);return[...new Set([O,b])].some(_=>{const[f]=Os(x,_,u);return f!==void 0&&ys(f.bytes,r.redactionRoots,w,C,_,p).elsewhere.length>0})}finally{Qe(
x)}};try{return n.every(c)}catch{return false}}const Ro="unscanned";const Er=(e,t)=>e[t]??e[Ro]??0;function Xe(e){return e.kind==="repo"?e.groupKey??Fe(e.slug):
e.slug}function Mr(e,t,n,s,o){const r=Ge(e,t);if(r===null)return false;const l=Xe(n);return rt(e,{...r,stopped:{...r.stopped,[l]:{at:o,code:s}}})}function Do(e,t){
if(e===t)return true;const n=$e(e);const s=$e(t);return n!==null&&s!==null&&n===s}function $e(e){return Yt(e,"fail")}export{$s as CommitListBusyError,Ms as EVIDENCE_MAX_LINE_BYTES,Zn as EVIDENCE_SCAN_WINDOW_BYTES,we as FOLDER_LEDGER_PREFIX,ce as LockLostError,mn as MAX_CLOSED_CALLS,
se as MAX_DROPPED_IDS,Ws as MAX_FOLDER_CHANGES,Hs as MAX_HELD,Ds as MAX_NAMING_FAILURES,Bs as MAX_NEW_ROOTS_PER_FIRING,hn as MAX_OPEN_CALLS,Ps as MAX_ROOTS_WITH_COMMITS_PER_FIRING,
go as SESSION_BUDGET_BYTES,mr as TOP_LEVEL_CWD_ONLY,Ro as UNSCANNED,Co as applyCallEvents,Gs as boundedChanges,St as callEntryBytes,Er as capOf,Us as cloneOfTarget,
qs as codexChildFoldVerdict,Sr as codexFoldSkipOf,pn as cwdsOfRecord,Zs as dialectIsolates,We as emptyTargetRecord,eo as evidenceSpecFor,Ar as findSubagentTranscripts,
it as findSubagentTranscriptsChecked,Ys as folderLedgerKey,Xs as folderSlug,br as forgetCodexFoldSkips,ae as groupKey,fo as isolationOf,gr as listTargetRecords,
Ge as loadTargetRecord,Lo as lookupCall,yr as onlyWorkTree,Or as pastCursorOf,No as pruneCalls,kr as readStoppedFolders,wr as readUndecidedNames,co as redactionScopeFor,
_r as resolveTargets,rt as saveTargetRecord,Ts as scanTranscriptKeys,Ir as sessionBytes,yo as shedCalls,_o as shedSession,vr as standingNow,Xe as stopKeyOf,Mr as stopTarget,
$ as workTreeRootOf};
