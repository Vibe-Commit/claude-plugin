import{readdirSync as g,readFileSync as T,statSync as M}from"node:fs";import{basename as A,join as p}from"node:path";import{claudeConfigPath as C,claudeSettingsPath as R,
isInside as D,isTranscriptFile as I,transcriptRoot as m}from"../paths.js";import{isPromptLike as S}from"../pending_bound.js";import{readEntries as P,sessionFile as j,
subdirectories as L}from"./session_listing.js";import{SEAL_GROWTH_MAX_BYTES as N,TEST_CAPTURE_RECENT_MS as O,topLevelTimestampMs as U}from"./types.js";const l=5e3;
const b=15e3;const x=15e3;const w=1e4;const k=8e3;const v=200;function y(e){return e.replace(/[^A-Za-z0-9]/g,"-")}function h(e){return e.length>v}function F(e,s,n,t={}){
const r=t.now??Date.now();const o=t.maxAgeMs??O;const u=m(e,s);const c=y(n);if(h(c))return null;const E=p(u,c);let _;try{_=g(E)}catch{return null}let i=null;for(const d of _){
if(!d.endsWith(".jsonl"))continue;const f=p(E,d);if(!D(u,f))continue;let a;try{a=M(f)}catch{continue}if(!a.isFile()||a.size===0)continue;if(i===null||a.mtimeMs>
i.mtime){i={path:f,sessionId:A(d,".jsonl"),size:a.size,mtime:a.mtimeMs}}}if(i===null)return null;if(r-i.mtime>o)return null;return{path:i.path,sessionId:i.sessionId,
size:i.size,mtimeMs:i.mtime}}function G(e){const s=e.CLAUDE_CODE_SESSION_ID;if(s===void 0)return null;const n=s.trim();return n===""?null:n}function z(e,s){try{
const n=JSON.parse(T(C(e,s),"utf8"));const t=typeof n==="object"&&n!==null?n.projects:void 0;return typeof t==="object"&&t!==null?Object.keys(t):[]}catch{return[]}}
function B(e){if(e.length===0)return true;if(e.length>N)return false;const s=e.toString("utf8");if(!s.endsWith("\n"))return false;for(const n of s.slice(0,-1).split(
"\n")){let t;try{t=JSON.parse(n)}catch{return false}if(typeof t!=="object"||t===null||Array.isArray(t))return false;const r=t.type;if(typeof r!=="string"||r==="\
user"||r==="assistant"||S(t))return false}return true}const W=["[Request interrupted by user]","[Request interrupted by user for tool use]"];function q(e,s){if(e.
type==="queue-operation")return S(e)?true:null;if(e.isSidechain===true&&!s||e.type!=="user"&&e.type!=="assistant")return null;if(e.isMeta===true)return e.origin?.
kind==="peer"?true:null;const n=e.message;if(e.type==="assistant")return typeof n?.stop_reason==="string"?n.stop_reason==="tool_use":null;const t=n?.content;const r=typeof t===
"string"?[t]:Array.isArray(t)?t.map(o=>o?.text):[];if(r.some(o=>W.includes(o)))return false;return typeof t==="string"&&!S(e)?null:true}function H(e,s){const n=m(
e,s);const t=[];try{for(const r of L(n)){const o=[];for(const u of P(r.path)??[]){if(!u.name.endsWith(".jsonl")||u.name.startsWith("agent-"))continue;const c=j(
p(r.path,u.name));if(c!==null)o.push(c)}if(o.length>0)t.push({name:r.name,sessions:o})}}catch{return{kind:"unreadable",reason:"unreadable"}}return{kind:"folders",
folders:t,encode:y,isHashed:h,recorded:z(e,s)}}const V={id:"claude-code",transport:"ndjson",transcriptRoot:m,admitsFile:I,eventNames:{Stop:"Stop",PreCompact:"Pr\
eCompact",SessionEnd:"SessionEnd",SessionStart:"SessionStart"},hookConfig:{path:R,shape:"claude"},events:{Stop:{registeredTimeoutMs:b,clientBudgetMs:l},PreCompact:{
registeredTimeoutMs:x,clientBudgetMs:l},SessionEnd:{registeredTimeoutMs:w,clientBudgetMs:l},SessionStart:{registeredTimeoutMs:k,clientBudgetMs:l}},delegatedTranscripts:"\
discover",redaction:"claude-code",cwdKeys:[{path:["cwd"]}],isolatesContentRecords:true,growthAllowsSeal:B,replyRunning:q,recordTimeMs:U,sessionIdFromEnv:G,markedInEnv:e=>e.
CLAUDECODE==="1",commitNeedsId:false,claimsProcess:e=>e==="claude",sessionSource:H,locateCurrentTranscript:F};export{V as CLAUDE_CODE,v as CLAUDE_NAME_LIMIT,y as encodeProjectPath,h as isHashedProjectName};
