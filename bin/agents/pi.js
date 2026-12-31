import{readFileSync as E}from"node:fs";import{basename as I,join as P}from"node:path";import{isPiTranscript as T,piAddonPath as h,piAgentDir as M,piFlatSessions as u,
piFolder as y,piSessionOf as f,piTranscriptRoot as a}from"../paths.js";import{envValue as S}from"./evidence.js";import{PI_ADDON_WAIT_MS as F}from"./pi_addon.js";
import{readPiSession as O}from"./pi_file.js";import{goesUnrecorded as A,recordedPiFile as N}from"./pi_held.js";import{readEntries as R,sessionFile as b,subdirectories as m}from"./session_listing.js";
import{SEAL_GROWTH_MAX_BYTES as C,topLevelTimestampMs as D}from"./types.js";const c={registeredTimeoutMs:F,clientBudgetMs:2200};const k=new Set(["session_info",
"label","usage","model_change","thinking_level_change","custom"]);function w(e){if(e.length===0)return true;if(e.length>C||e.at(-1)!==10)return false;try{return e.
toString("utf8",0,e.length-1).split("\n").every(t=>k.has(JSON.parse(t)?.type))}catch{return false}}function x(e){return e.replace(/^\//,"").replace(/[/\\:]/g,"-")}
function p(e){return(R(e)??[]).flatMap(t=>{const n=f(t.name)===null?null:b(`${e}/${t.name}`);return n===null?[]:[n]})}const g=/^--.*--$/;function G(e,t){try{const n=u(
e,t);if(n!==null){const l=p(n).flatMap(s=>{const r=O(s.path);return r===null?[]:[{cwd:r.cwd,origin:null,session:{...s,startedMs:r.startedMs}}]});return{kind:"ro\
ws",rows:l,unindexed:0}}const i=m(a(e,t)).flatMap(({name:l,path:s})=>{const r=g.test(l)?p(s):[];return r.length===0?[]:[{name:l.slice(2,-2),sessions:r}]});return{
kind:"folders",folders:i,encode:x,isHashed:()=>false,recorded:[]}}catch{return{kind:"unreadable",reason:"unreadable"}}}const d=e=>{try{return e()}catch{return[]}};
function j(e,t,n){const i=a(e,t);const l=u(e,t)===null?d(()=>m(i)).flatMap(({name:o,path:_})=>g.test(o)?[_]:[]):[i];const s=l.flatMap(o=>d(()=>p(o))).filter(o=>f(
o.path)===n);const r=s.length>1?d(()=>s.filter(o=>I(o.path)===N(e,n)))[0]:s[0];return r?.path??null}function V(e,t){if(u(e,t)!==null)return null;try{const{sessionDir:n}=JSON.
parse(E(P(M(e,t),"settings.json"),"utf8"));return typeof n==="string"&&n!==""&&y(e,n)!==a(e,t)?n:null}catch{return null}}const X={id:"pi",transport:"ndjson",transcriptRoot:a,
admitsFile:T,eventNames:{Stop:null,PreCompact:null,SessionEnd:"SessionEnd",SessionStart:"SessionStart"},hookConfig:{path:h,shape:"pi"},events:{Stop:c,PreCompact:c,
SessionEnd:c,SessionStart:c},delegatedTranscripts:"announce",redaction:"pi",cwdKeys:[{path:["cwd"],types:["session"]}],isolatesContentRecords:true,growthAllowsSeal:w,
replyRunning:({type:e,message:t})=>{const{role:n,stopReason:i}=e==="message"&&typeof t==="object"&&t!==null?t:{};return n==="assistant"?i==="toolUse":n==="user"||
n==="toolResult"?true:null},recordTimeMs:D,sessionIdFromEnv:e=>S(e,"PI_SESSION_ID"),markedInEnv:e=>e.PI_CODING_AGENT==="true",commitNeedsId:true,refusesCommits:(e,t,n)=>A(
e,n,S(t,"PI_SESSION_FILE")??j(e,t,n)),claimsProcess:e=>e==="pi"||e==="pi-rpc",sessionSource:G};export{X as PI,x as encodePiFolder,j as findPiSession,V as piSessionsElsewhere};
