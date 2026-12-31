import{join as c}from"node:path";import{cursorHooksPath as p,cursorTranscriptRoot as u,isCursorTranscript as S}from"../paths.js";import{envValue as f}from"./evidence.js";
import{readEntries as R,sessionFile as g,subdirectories as h}from"./session_listing.js";import{stripEnds as C}from"../text_tail.js";const o=3e3;const t=2200;const E=61;
function M(e){return C(e.replace(/[^A-Za-z0-9]+/g,"-"),"-")}function T(e){return e.length===E&&/-[0-9a-f]{7}$/.test(e)}const _="empty-window";function O(e){const m=u(
e);const a=[];try{for(const n of h(m)){if(n.name===_)continue;const r=c(n.path,"agent-transcripts");const i=[];for(const s of R(r)??[]){const d=s.isDirectory()?
c(r,s.name,`${s.name}.jsonl`):s.name.endsWith(".jsonl")?c(r,s.name):null;const l=d===null?null:g(d);if(l!==null)i.push(l)}if(i.length>0)a.push({name:n.name,sessions:i})}}catch{
return{kind:"unreadable",reason:"unreadable"}}return{kind:"folders",folders:a,encode:M,isHashed:T,recorded:[]}}const y={id:"cursor",transport:"ndjson",transcriptRoot:u,
admitsFile:S,eventNames:{Stop:"stop",PreCompact:"preCompact",SessionEnd:"sessionEnd",SessionStart:"sessionStart"},hookConfig:{path:e=>p(e),shape:"cursor"},events:{
Stop:{registeredTimeoutMs:o,clientBudgetMs:t},PreCompact:{registeredTimeoutMs:o,clientBudgetMs:t},SessionEnd:{registeredTimeoutMs:o,clientBudgetMs:t},SessionStart:{
registeredTimeoutMs:o,clientBudgetMs:t}},delegatedTranscripts:"announce",redaction:"cursor",cwdKeys:[],isolatesContentRecords:false,growthAllowsSeal:e=>e.length===
0,replyRunning:null,recordTimeMs:()=>null,sessionIdFromEnv:e=>f(e,"CURSOR_CONVERSATION_ID"),markedInEnv:e=>e.CURSOR_AGENT==="1",commitNeedsId:false,claimsProcess:e=>e===
"cursor-agent",sessionSource:e=>O(e)};export{y as CURSOR,E as CURSOR_NAME_LIMIT,M as encodeProjectPath,T as isHashedProjectName};
