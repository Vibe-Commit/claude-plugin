import{closeSync as E,existsSync as R,fstatSync as w,openSync as O,readSync as k}from"node:fs";import{dirname as l,isAbsolute as S,join as h}from"node:path";import{
fileURLToPath as P}from"node:url";import{ANTIGRAVITY_APPS as b,antigravityConversationOf as _,antigravityHooksPath as x,antigravityRoot as p,antigravityTranscript as I,
isAntigravityTranscript as v}from"../paths.js";import{loadSqlite as C,readFailure as D}from"./codex_cli.js";import{envValue as T}from"./evidence.js";import{sessionFile as G}from"./session_listing.js";
const f={registeredTimeoutMs:3e3,clientBudgetMs:2200};const M="conversation_summaries.db";const V="SELECT conversation_id, workspace_uris, parent_conversation_i\
d FROM conversation_summaries";const F=1e3;const a=t=>typeof t==="string"?t:"";function Q(t){const n=a(t.conversationId);const e=a(t.transcriptPath).replace(/\/transcript\.jsonl$/,
"/transcript_full.jsonl");if(n===""||e===""||_(e)!==n)return null;const r=a(t.rootConversationId)||n;const s=r!==n;const i=(Array.isArray(t.workspacePaths)?t.workspacePaths:
[]).filter(u=>typeof u==="string"&&S(u));const o=S(a(t.cwd))?a(t.cwd):i[0];if(o===void 0)return null;const c=a(t.hookEventName);return{sessionId:r,transcriptPath:s?
e.replace(`/${n}/`,`/${r}/`):e,cwd:o,eventName:c==="Stop"&&t.fullyIdle===true&&!s?"SessionEnd":c,...s?{agentTranscriptPath:e}:{},...i.length===0?{}:{workspaceRoots:i}}}
function A(t){const n=h(t,M);if(!R(n))return null;let e=null;try{e=new(C()).DatabaseSync(n,{readOnly:true});e.exec(`PRAGMA busy_timeout = ${F}`);const r=e.prepare(
V).all();return r.map(s=>({id:a(s.conversation_id),parent:a(s.parent_conversation_id),folders:Y(a(s.workspace_uris))}))}catch(r){return/no such (?:table|column)/.
test(r instanceof Error?r.message:"")?"unrecognised index":D(r)}finally{e?.close()}}function Y(t){try{const n=JSON.parse(t);return(Array.isArray(n)?n:[]).filter(
e=>typeof e==="string"&&e.startsWith("file://")).map(e=>P(e))}catch{return[]}}function L(t){const n=[];let e=null;for(const r of b){const s=h(p(t),r);const i=A(
s);if(typeof i==="string")e=i;if(i===null||typeof i==="string")continue;for(const{id:o,parent:c,folders:u}of i){const m=u[0];const d=I(s,o);if(c!==""||m===void 0||
d===null||!v(p(t),d))continue;const g=G(d);if(g!==null)n.push({cwd:m,origin:null,session:g})}}return e!==null&&n.length===0?{kind:"unreadable",reason:e}:{kind:"\
rows",rows:n,unindexed:0}}function U(t){const n=_(t);if(n===null)return[];const e=l(l(l(l(l(t)))));const r=A(e);if(r===null)return[];if(typeof r==="string")return null;
const s=new Set([n]);for(let i=0;i!==s.size;){i=s.size;for(const{id:o,parent:c}of r)if(s.has(c))s.add(o)}s.delete(n);return[...s].flatMap(i=>{const o=I(e,i);return o===
null?[]:[{id:i,path:o}]})}const $=1024*1024;function j(t){let n=null;try{n=O(t,"r");const{size:e}=w(n);const r=Buffer.alloc(Math.min(e,$));return r.toString("ut\
f8",0,k(n,r,0,r.length,e-r.length))}catch{return""}finally{if(n!==null)E(n)}}function N(t){const n=[];for(const e of j(t).trimEnd().split("\n").reverse()){try{const r=JSON.
parse(e);n.unshift(r);if(r.type==="USER_INPUT")break}catch{break}}return n}function y(t){const n=t.at(-1);return n!==void 0&&n.type==="PLANNER_RESPONSE"&&n.status===
"DONE"&&(!Array.isArray(n.tool_calls)||n.tool_calls.length===0)}function Z(t){const n=U(t);if(n===null||n.length===0)return false;const e=N(t);const r=e.map(o=>a(
o.content)).join("\n");const s=n.filter(({id:o})=>r.includes(` sender=${o} `));const i=n.filter(({id:o})=>r.includes(`"conversationId": "${o}"`));return s.length>
0&&i.every(o=>s.includes(o))&&y(e)&&n.every(({path:o})=>y(N(o)))}function B(t){const n=Date.parse(a(t?.created_at));return Number.isFinite(n)?n:null}const tt={id:"\
antigravity",transport:"ndjson",transcriptRoot:p,admitsFile:v,eventNames:{Stop:"Stop",SessionStart:"SessionStart",PreCompact:null,SessionEnd:null},hookConfig:{path:x,
shape:"antigravity"},events:{Stop:f,PreCompact:f,SessionEnd:f,SessionStart:f},delegatedTranscripts:"announce",redaction:"antigravity",cwdKeys:[],isolatesContentRecords:false,
growthAllowsSeal:t=>t.length===0,replyRunning:t=>!y([t]),recordTimeMs:B,sessionIdFromEnv:t=>T(t,"ANTIGRAVITY_ROOT_CONVERSATION_ID")??T(t,"ANTIGRAVITY_CONVERSATI\
ON_ID"),markedInEnv:t=>t.ANTIGRAVITY_AGENT==="1",commitNeedsId:false,claimsProcess:t=>t==="agy",sessionSource:L};export{tt as ANTIGRAVITY,V as ANTIGRAVITY_INDEX_SQL,U as antigravityChildren,Z as antigravityFinished,Q as antigravityHookInput};
