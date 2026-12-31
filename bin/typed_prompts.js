import{statSync as k}from"node:fs";import{agentForTranscript as w,dialectFor as q}from"./agents/registry.js";import{isCopyOfDeleted as M}from"./deleted_copies.js";
import{deletedPath as N,readErased as C}from"./erased_list.js";import{isFromLocal as S,localEnd as O,wasLocals as R}from"./locals_first.js";import{switchesToCloud as x,
wasLocalOnce as D}from"./mode.js";import{countsTowardCap as L,isWrittenAfter as P,isLocalCommand as U,promptBegins as v,recordsIn as T}from"./pending_bound.js";
import{fileState as F,loadSessionState as W}from"./state.js";function h(t,e,n){const{id:s,recordTimeMs:i}=q(w(t,e,n));return s==="cursor"?null:i}const X=/^\s*<task-notification/;
const j=/^\s*(?:<task-notification|\[Request interrupted by user|This session is being continued from a previous conversation)/;const B=/^\s*(?:<(?:environment_context|user_instructions|skill|turn_aborted)>|# AGENTS\.md instructions)/;
const l=t=>t!==null&&typeof t==="object"?t:{};function f(t){if(!Array.isArray(t))return typeof t==="string"?t:null;const e=t.map(l);if(e.length===0||e.some(({type:s})=>s===
"tool_result"))return null;const n=e.find(s=>typeof s.text==="string")?.text;return typeof n==="string"?n:""}function E(t){const e=l(t.payload);let n=null;let s=true;
if(t.type==="USER_INPUT"){n=f(t.content)??"";s=t.source===void 0||t.source==="USER_EXPLICIT"}else if(t.type==="queue-operation"&&t.operation==="enqueue"){n=f(t.
content)??"";s=false}else if(t.type==="user"){n=f(l(t.message).content);const{kind:i}=l(t.origin);s=t.isMeta!==true&&t.isCompactSummary!==true&&t.isSidechain!==
true&&(t.origin==null||i==="human")}else if(t.type==="message"||t.type===void 0&&t.role==="user"){n=(t.role??l(t.message).role)==="user"?f(l(t.message).content):
null}else if(t.type==="event_msg"&&e.type==="user_message"){n=f(e.message)??""}else if(t.type==="response_item"&&e.type==="message"&&e.role==="user"){n=f(e.content);
if(n!==null&&B.test(n))return null;s=n!==null&&!n.trimStart().startsWith("<")}if(n===null||U(n))return null;s&&=!j.test(n);return{isTyped:s,isTurn:t.type==="use\
r"&&(s||t.origin!=null||X.test(n))}}const G=1e3;const K=1e4;const I=1e3;class A{waiting=[];taken=[];last;note({operation:e,content:n},s){if(e==="enqueue")this.waiting.
push({at:s,text:f(n)});else if(e==="popAll")this.waiting=[];else{const i=this.waiting.length-1;const o=this.last==="enqueue"&&s-(this.waiting[i]?.at??0)<G;const u=n===
void 0?-1:this.waiting.findIndex(({text:a})=>a!==null&&a===f(n));const[r]=this.waiting.splice(u!==-1?u:e==="dequeue"&&!o?0:Math.max(0,i),1);if(e==="dequeue")this.
taken=[...this.last==="dequeue"?this.taken:[],...r===void 0?[]:[{typed:r.at,at:s}]]}this.last=e}typedAt(e){this.taken=this.taken.filter(s=>e-s.at<K);const n=this.
taken.shift()?.typed??e;return n>e+I?-Infinity:Math.min(e,n)}}const Q=t=>[...t.matchAll(/<(?:tool-use-id|task-id)>([^<]+)<|\bsender[=:] ?(\S+)/gi)].map(e=>e[1]??
e[2]);class lt{queue=new A;isAnswering=false;typedAt(e,n,s){if(e.type==="queue-operation")this.queue.note(e,n);if(Y(e))return n;const{role:i,stopReason:o}=l(e.message);
if(e.type==="message"&&i==="assistant")this.isAnswering=o==="toolUse";if(e.type==="custom_message"||e.type==="message"&&i==="bashExecution")return this.isAnswering?
null:n;const u=E(e);if(u===null)return null;const r=u.isTurn?this.queue.typedAt(n):n;const a=r===-Infinity?n:r;const y=f(l(e.message).content)??"";if(u.isTyped||
e.type==="USER_INPUT")return a;if(e.type!=="user"||e.isSidechain===true||e.isCompactSummary===true)return null;const{kind:p}=l(e.origin);if(p==="task-notificati\
on")return e.isMeta!==true&&!Q(y).some(s)?a:null;return p==="plugin"||p==="peer"&&e.isMeta===true?a:null}}const Y=({type:t,payload:e})=>t==="event_msg"&&l(l(e).
item).type==="EnteredReviewMode";function ot(t,e,n){const s=O(t,e)??0;return s<=n?s:0}function _(t,e,n,s,i,o=0,u=Infinity){let[r,a]=[false,false];const y=new A;
try{const p=i===null?k(t).birthtimeMs:null;for(const{record:m,start:b}of T(t,e,n,/"user|USER_INPUT|"queue-operation"/)){const d=E(m);const c=i===null?p:i(m);if(m.
type==="queue-operation")y.note(m,c??0);if(d===null)continue;const g=c!==null&&d.isTurn?y.typedAt(c):c;if(g===null||g<s||g>u+I||b<o)a=true;else if(d.isTyped)r=true;
if(r&&a)break}return{typed:r,before:a}}catch{return{typed:false,before:true}}}const z=2e3;function H(t){const[e]=T(t,0,1,/"forked_from_id"/);const{forked_from_id:n,
timestamp:s,forked_from_ordinal_exclusive:i}=l(e?.record.payload);return typeof n==="string"?{id:n,at:Date.parse(String(s)),isNamed:i!==void 0}:null}function J(t,e,n){
try{const s=H(e);if(s===null||!S(t,s.id))return n;return Number.isFinite(s.at)?Math.max(n,s.at+z):Infinity}catch{return n}}const V=5e3;function rt(t,e,n,s,i){if(n<=
e)return true;const o=u=>i?.(u)??(L(u)?Infinity:null);return i!==null&&!v(t,e,n)&&!_(t,e,n,-Infinity,i).typed&&!P(t,e,n,s+V,o)}function at(t,e,n,s){if(C(t,N(t))!==
"unreadable"||R(t,n))return false;const{typed:i,before:o}=_(s,0,Infinity,x(t).at(-1)??Infinity,h(t,e,s));return i&&!o}function ft(t,e,{sessionId:n,repoKey:s,transcript:i,
size:o}){if(!D(t))return false;if(S(t,n)||M(t,e,n,i))return true;const{typed:u,before:r}=_(i,F(W(t,{repoKey:s,sessionId:n}),"main").sentOffset,o,J(t,i,x(t).at(-1)??
Infinity),h(t,e,i));return r&&!u}export{z as COPIED_MS,lt as TurnStarts,Y as beginsReview,H as codexOriginalOf,at as isNewWithoutList,rt as isOwnRest,ft as isStillLocals,Q as jobsIn,_ as promptsIn,
ot as recordedTo,h as timesOf,J as typedFrom};
