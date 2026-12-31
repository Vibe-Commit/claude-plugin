import{readdirSync as O,realpathSync as h}from"node:fs";import{createRequire as T}from"node:module";import{basename as b,join as f}from"node:path";import{CODEX_INDEX_FILE as x,
codexHooksPath as M,codexIndexDir as R,codexTranscriptRoot as m,isInside as y,isTranscriptFile as g}from"../paths.js";import{envValue as p}from"./evidence.js";import{
readEntries as C,sessionFile as N,subdirectories as k}from"./session_listing.js";import{topLevelTimestampMs as X}from"./types.js";const w=3e3;const A=2200;const _=3e4;
const S=8e3;const L=_;const F=S;const D=["cwd","git_origin_url","rollout_path","created_at"];const U=`SELECT ${D.join(", ")} FROM threads`;const v=1e3;function W(){
const e=process.emitWarning;process.emitWarning=((t,...n)=>{const s=typeof t==="string"?n[0]:t.name;const i=typeof t==="string"?t:t.message;if(s==="Experimental\
Warning"&&i.startsWith("SQLite"))return;return e.call(process,t,...n)});try{return T(import.meta.url)("node:sqlite")}finally{process.emitWarning=e}}function $(e){
const t=new Set(e.prepare("PRAGMA table_info(threads)").all().map(n=>String(n.name)));return D.every(n=>t.has(n))}function P(e){return/locked|busy/i.test(e instanceof
Error?e.message:"")?"index locked":"unreadable"}function I(e,t){const n=new Set;for(const o of t){try{n.add(h(o))}catch{}}let s;try{s=h(e)}catch{return 0}let i=0;
const d=o=>{let r;try{r=C(o)}catch{return}for(const a of r??[]){const c=f(o,a.name);if(a.isDirectory())d(c);else if(a.isFile()&&a.name.endsWith(".jsonl")&&!n.has(
c))i+=1}};d(s);return i}function j(e,t){const n=q(e,t);if(n.kind==="unreadable")return n;const s=m(e,t);if(n.kind==="absent")return{kind:"rows",rows:[],unindexed:n.
countUnindexed?I(s,[]):0};const i=[];for(const{cwd:d,origin:o,rollout:r,createdSec:a}of n.rows){if(!y(s,r)||!g(s,r))continue;const c=N(r);if(c===null)continue;i.
push({cwd:d,origin:o,session:a===null?c:{...c,startedMs:a*1e3}})}return{kind:"rows",rows:i,unindexed:I(s,n.rows.map(d=>d.rollout))}}function q(e,t){const n=R(e,
t);const s=f(n,x);let i;try{i=O(n)}catch(r){const a=r.code;return a==="ENOENT"||a==="ENOTDIR"?{kind:"absent",countUnindexed:false}:{kind:"unreadable",reason:"un\
readable"}}if(!i.includes(x)){return i.some(r=>/^state_\d+\.sqlite$/.test(r))?{kind:"unreadable",reason:"unrecognised index"}:{kind:"absent",countUnindexed:true}}
let d;try{d=W()}catch{return{kind:"unreadable",reason:"unreadable"}}let o=null;try{o=new d.DatabaseSync(s,{readOnly:true});o.exec(`PRAGMA busy_timeout = ${v}`);
if(!$(o))return{kind:"unreadable",reason:"unrecognised index"};const r=[];for(const a of o.prepare(U).all()){const{cwd:c,git_origin_url:l,rollout_path:u,created_at:E}=a;
if(typeof c!=="string"||typeof u!=="string")continue;r.push({cwd:c,origin:typeof l==="string"?l:null,rollout:u,createdSec:typeof E==="number"?E:null})}return{kind:"\
rows",rows:r}}catch(r){return{kind:"unreadable",reason:P(r)}}finally{try{o?.close()}catch{}}}const B=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;function G(e){
const t=/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(b(e,".jsonl"));return t===null?null:t[1]}class H extends Error{sessionId;count;constructor(t,n){super(
`${n} Codex rollouts carry the thread id ${t}`);this.sessionId=t;this.count=n;this.name="AmbiguousCodexSession"}}function ee(e,t,n,s={subdirectories:k,readEntries:C}){
if(!B.test(n))return null;const i=m(e,t);const d=`-${n}.jsonl`;const o=[];try{for(const r of s.subdirectories(i)){for(const a of s.subdirectories(r.path)){for(const c of s.
subdirectories(a.path)){for(const l of s.readEntries(c.path)??[]){if(!l.isFile()||!l.name.startsWith("rollout-")||!l.name.endsWith(d))continue;const u=f(c.path,
l.name);if(G(u)===n&&y(i,u))o.push(u)}}}}}catch{return null}if(o.length>1)throw new H(n,o.length);return o[0]??null}const te={id:"codex-cli",transport:"ndjson",
transcriptRoot:m,admitsFile:g,eventNames:{Stop:"Stop",PreCompact:"PreCompact",SessionEnd:"SessionEnd",SessionStart:"SessionStart"},hookConfig:{path:M,shape:"cla\
ude"},events:{Stop:{registeredTimeoutMs:_,clientBudgetMs:S},PreCompact:{registeredTimeoutMs:_,clientBudgetMs:S},SessionEnd:{registeredTimeoutMs:w,clientBudgetMs:A},
SessionStart:{registeredTimeoutMs:L,clientBudgetMs:F}},delegatedTranscripts:"parent-link",redaction:"codex-cli",cwdKeys:[{path:["payload","cwd"],types:["session\
_meta","turn_context"]},{path:["payload","item","cwd"],types:["event_msg"]}],isolatesContentRecords:true,growthAllowsSeal:e=>e.length===0,replyRunning:e=>{const t=e.
type==="event_msg"?e.payload?.type:void 0;return t==="task_started"?true:t==="task_complete"||t==="turn_aborted"?false:null},recordTimeMs:X,sessionIdFromEnv:e=>p(
e,"CODEX_SESSION_ID")??p(e,"CODEX_THREAD_ID"),markedInEnv:e=>p(e,"CODEX_VERSION")!==null||p(e,"CODEX_CI")!==null,commitNeedsId:false,claimsProcess:e=>e==="codex",
sessionSource:j};export{H as AmbiguousCodexSession,te as CODEX_CLI,D as CODEX_INDEX_COLUMNS,U as CODEX_INDEX_SQL,B as CODEX_THREAD_ID,G as codexThreadIdOf,ee as findCodexRollout,
W as loadSqlite,q as readCodexIndex,P as readFailure};
