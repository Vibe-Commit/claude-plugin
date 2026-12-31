import{readdirSync as T,realpathSync as x}from"node:fs";import{createRequire as b}from"node:module";import{basename as M,join as f}from"node:path";import{CODEX_INDEX_FILE as y,
codexHooksPath as R,codexIndexDir as N,codexTranscriptRoot as S,isInside as g,isTranscriptFile as C}from"../paths.js";import{envValue as m}from"./evidence.js";import{
readEntries as D,sessionFile as k,subdirectories as X}from"./session_listing.js";import{topLevelTimestampMs as w}from"./types.js";const A=3e3;const L=2200;const E=3e4;
const h=8e3;const F=E;const U=h;const I=["cwd","git_origin_url","rollout_path","created_at"];const $=`SELECT ${I.join(", ")} FROM threads`;const v=1e3;function W(){
const e=process.emitWarning;process.emitWarning=((t,...n)=>{const r=typeof t==="string"?n[0]:t.name;const a=typeof t==="string"?t:t.message;if(r==="Experimental\
Warning"&&a.startsWith("SQLite"))return;return e.call(process,t,...n)});try{return b(import.meta.url)("node:sqlite")}finally{process.emitWarning=e}}function P(e){
const t=new Set(e.prepare("PRAGMA table_info(threads)").all().map(n=>String(n.name)));return I.every(n=>t.has(n))}function j(e){return/locked|busy/i.test(e instanceof
Error?e.message:"")?"index locked":"unreadable"}function O(e,t){const n=new Set;for(const s of t){try{n.add(x(s))}catch{}}let r;try{r=x(e)}catch{return 0}let a=0;
const c=s=>{let o;try{o=D(s)}catch{return}for(const i of o??[]){const d=f(s,i.name);if(i.isDirectory())c(d);else if(i.isFile()&&i.name.endsWith(".jsonl")&&!n.has(
d))a+=1}};c(r);return a}function q(e,t){const n=B(e,t);if(n.kind==="unreadable")return n;const r=S(e,t);if(n.kind==="absent")return{kind:"rows",rows:[],unindexed:n.
countUnindexed?O(r,[]):0};const a=[];for(const{cwd:c,origin:s,rollout:o,createdSec:i}of n.rows){if(!g(r,o)||!C(r,o))continue;const d=k(o);if(d===null)continue;a.
push({cwd:c,origin:s,session:i===null?d:{...d,startedMs:i*1e3}})}return{kind:"rows",rows:a,unindexed:O(r,n.rows.map(c=>c.rollout))}}function B(e,t){const n=N(e,
t);const r=f(n,y);let a;try{a=T(n)}catch(o){const i=o.code;return i==="ENOENT"||i==="ENOTDIR"?{kind:"absent",countUnindexed:false}:{kind:"unreadable",reason:"un\
readable"}}if(!a.includes(y)){return a.some(o=>/^state_\d+\.sqlite$/.test(o))?{kind:"unreadable",reason:"unrecognised index"}:{kind:"absent",countUnindexed:true}}
let c;try{c=W()}catch{return{kind:"unreadable",reason:"unreadable"}}let s=null;try{s=new c.DatabaseSync(r,{readOnly:true});s.exec(`PRAGMA busy_timeout = ${v}`);
if(!P(s))return{kind:"unreadable",reason:"unrecognised index"};const o=[];for(const i of s.prepare($).all()){const{cwd:d,git_origin_url:u,rollout_path:l,created_at:p}=i;
if(typeof d!=="string"||typeof l!=="string")continue;o.push({cwd:d,origin:typeof u==="string"?u:null,rollout:l,createdSec:typeof p==="number"?p:null})}return{kind:"\
rows",rows:o}}catch(o){return{kind:"unreadable",reason:j(o)}}finally{try{s?.close()}catch{}}}const G=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;function H(e){
const t=/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(M(e,".jsonl"));return t===null?null:t[1]}class Q extends Error{sessionId;count;constructor(t,n){super(
`${n} Codex rollouts carry the thread id ${t}`);this.sessionId=t;this.count=n;this.name="AmbiguousCodexSession"}}function te(e,t,n,r={subdirectories:X,readEntries:D},a=false){
if(!G.test(n))return null;const c=S(e,t);const s=`-${n}.jsonl`;const o=[];try{for(const i of r.subdirectories(c)){for(const d of r.subdirectories(i.path)){for(const u of r.
subdirectories(d.path)){for(const l of r.readEntries(u.path)??[]){const p=a?l.name.replace(/\.zst$/,""):l.name;if(!l.isFile()||!p.startsWith("rollout-")||!p.endsWith(
s))continue;const _=f(u.path,p);if(H(_)===n&&g(c,f(u.path,l.name))&&!o.includes(_))o.push(_)}}}}}catch{return null}if(o.length>1)throw new Q(n,o.length);return o[0]??
null}const ne={id:"codex-cli",transport:"ndjson",transcriptRoot:S,admitsFile:C,eventNames:{Stop:"Stop",PreCompact:"PreCompact",SessionEnd:"SessionEnd",SessionStart:"\
SessionStart"},hookConfig:{path:R,shape:"claude"},events:{Stop:{registeredTimeoutMs:E,clientBudgetMs:h},PreCompact:{registeredTimeoutMs:E,clientBudgetMs:h},SessionEnd:{
registeredTimeoutMs:A,clientBudgetMs:L},SessionStart:{registeredTimeoutMs:F,clientBudgetMs:U}},delegatedTranscripts:"parent-link",redaction:"codex-cli",cwdKeys:[
{path:["payload","cwd"],types:["session_meta","turn_context"]},{path:["payload","item","cwd"],types:["event_msg"]}],isolatesContentRecords:true,growthAllowsSeal:e=>e.
length===0,replyRunning:e=>{const t=e.type==="event_msg"?e.payload?.type:void 0;return t==="task_started"?true:t==="task_complete"||t==="turn_aborted"?false:null},
recordTimeMs:w,sessionIdFromEnv:e=>m(e,"CODEX_SESSION_ID")??m(e,"CODEX_THREAD_ID"),markedInEnv:e=>m(e,"CODEX_VERSION")!==null||m(e,"CODEX_CI")!==null,commitNeedsId:false,
claimsProcess:e=>e==="codex",sessionSource:q};export{Q as AmbiguousCodexSession,ne as CODEX_CLI,I as CODEX_INDEX_COLUMNS,$ as CODEX_INDEX_SQL,G as CODEX_THREAD_ID,H as codexThreadIdOf,te as findCodexRollout,
W as loadSqlite,B as readCodexIndex,j as readFailure};
