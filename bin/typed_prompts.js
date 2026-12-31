import{statSync as w}from"node:fs";import{agentForTranscript as b,dialectFor as k}from"./agents/registry.js";import{isCopyOfDeleted as A}from"./deleted_copies.js";
import{deletedPath as q,readErased as M}from"./erased_list.js";import{isFromLocal as _,localEnd as C,wasLocals as N}from"./locals_first.js";import{switchesToCloud as S,
wasLocalOnce as D}from"./mode.js";import{countsTowardCap as L,isWrittenAfter as O,isLocalCommand as P,promptBegins as F,recordsIn as T}from"./pending_bound.js";
import{fileState as R,loadSessionState as U}from"./state.js";function h(t,n,e){const{id:i,recordTimeMs:s}=k(b(t,n,e));return i==="cursor"?null:s}const W=/^\s*<task-notification/;
const X=/^\s*(?:<task-notification|\[Request interrupted by user|This session is being continued from a previous conversation)/;const B=/^\s*(?:<(?:environment_context|user_instructions|skill|turn_aborted)>|# AGENTS\.md instructions)/;
const a=t=>t!==null&&typeof t==="object"?t:{};function l(t){if(!Array.isArray(t))return typeof t==="string"?t:null;const n=t.map(a);if(n.length===0||n.some(({type:i})=>i===
"tool_result"))return null;const e=n.find(i=>typeof i.text==="string")?.text;return typeof e==="string"?e:""}function G(t){const n=a(t.payload);let e=null;let i=true;
if(t.type==="USER_INPUT"){e=l(t.content)??"";i=t.source===void 0||t.source==="USER_EXPLICIT"}else if(t.type==="queue-operation"&&t.operation==="enqueue"){e=l(t.
content)??"";i=false}else if(t.type==="user"){e=l(a(t.message).content);const{kind:s}=a(t.origin);i=t.isMeta!==true&&t.isCompactSummary!==true&&t.isSidechain!==
true&&(t.origin==null||s==="human")}else if(t.type==="message"||t.type===void 0&&t.role==="user"){e=(t.role??a(t.message).role)==="user"?l(a(t.message).content):
null}else if(t.type==="event_msg"&&n.type==="user_message"){e=l(n.message)??""}else if(t.type==="response_item"&&n.type==="message"&&n.role==="user"){e=l(n.content);
if(e!==null&&B.test(e))return null;i=e!==null&&!e.trimStart().startsWith("<")}if(e===null||P(e))return null;i&&=!X.test(e);return{isTyped:i,isTurn:t.type==="use\
r"&&(i||t.origin!=null||W.test(e))}}const j=1e3;const v=1e4;const x=1e3;class K{waiting=[];taken=[];last;note({operation:n,content:e},i){if(n==="enqueue")this.waiting.
push({at:i,text:l(e)});else if(n==="popAll")this.waiting=[];else{const s=this.waiting.length-1;const o=this.last==="enqueue"&&i-(this.waiting[s]?.at??0)<j;const u=e===
void 0?-1:this.waiting.findIndex(({text:f})=>f!==null&&f===l(e));const[r]=this.waiting.splice(u!==-1?u:n==="dequeue"&&!o?0:Math.max(0,s),1);if(n==="dequeue")this.
taken=[...this.last==="dequeue"?this.taken:[],...r===void 0?[]:[{typed:r.at,at:i}]]}this.last=n}typedAt(n){this.taken=this.taken.filter(i=>n-i.at<v);const e=this.
taken.shift()?.typed??n;return e>n+x?-Infinity:Math.min(n,e)}}function it(t,n,e){const i=C(t,n)??0;return i<=e?i:0}function d(t,n,e,i,s,o=0,u=Infinity){let[r,f]=[
false,false];const g=new K;try{const E=s===null?w(t).birthtimeMs:null;for(const{record:p,start:I}of T(t,n,e,/"user|USER_INPUT|"queue-operation"/)){const y=G(p);
const c=s===null?E:s(p);if(p.type==="queue-operation")g.note(p,c??0);if(y===null)continue;const m=c!==null&&y.isTurn?g.typedAt(c):c;if(m===null||m<i||m>u+x||I<o)
f=true;else if(y.isTyped)r=true;if(r&&f)break}return{typed:r,before:f}}catch{return{typed:false,before:true}}}const Q=2e3;function Y(t,n,e){try{const[i]=T(n,0,1,
/"forked_from_id"/);const{forked_from_id:s,timestamp:o}=a(i?.record.payload);if(typeof s!=="string"||!_(t,s))return e;const u=Date.parse(String(o));return Number.
isFinite(u)?Math.max(e,u+Q):Infinity}catch{return e}}const z=5e3;function st(t,n,e,i,s){if(e<=n)return true;const o=u=>s?.(u)??(L(u)?Infinity:null);return s!==null&&
!F(t,n,e)&&!d(t,n,e,-Infinity,s).typed&&!O(t,n,e,i+z,o)}function ut(t,n,e,i){if(M(t,q(t))!=="unreadable"||N(t,e))return false;const{typed:s,before:o}=d(i,0,Infinity,
S(t).at(-1)??Infinity,h(t,n,i));return s&&!o}function ot(t,n,{sessionId:e,repoKey:i,transcript:s,size:o}){if(!D(t))return false;if(_(t,e)||A(t,n,e,s))return true;
const{typed:u,before:r}=d(s,R(U(t,{repoKey:i,sessionId:e}),"main").sentOffset,o,Y(t,s,S(t).at(-1)??Infinity),h(t,n,s));return r&&!u}export{Q as COPIED_MS,ut as isNewWithoutList,st as isOwnRest,ot as isStillLocals,d as promptsIn,it as recordedTo,h as timesOf,Y as typedFrom};
