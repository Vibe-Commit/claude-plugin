import{closeSync as E,openSync as a,readSync as _}from"node:fs";import{onDisk as c}from"./packed_sessions.js";const x=64*1024;const S=8*1024*1024;const C=64;const p={
kind:"none"};function N(t){if(t.type==="USER_INPUT")return true;if(t.type==="message")return t.message?.role==="user";if(t.type==="queue-operation")return t.operation===
"enqueue";if(t.type!=="user"||t.isMeta===true)return false;const e=t.message;if(e===null||typeof e!=="object")return false;const r=e.content;return typeof r==="\
string"&&!g.test(r)}const g=/^\s*<(?:command-name>|local-command|bash-)/;const k=t=>g.test(t);function*y(t,e,r=S){const n=Buffer.alloc(x);let i=[];let o=e;let u=0;
while(u<r){const s=_(t,n,0,x,e+u);if(s<=0)return;let f=0;for(let l=n.indexOf(10,0);l!==-1&&l<s;l=n.indexOf(10,f)){const A=Buffer.concat([...i,n.subarray(f,l)]).
toString("utf8");i=[];f=l+1;yield{text:A,start:o};o=e+u+f}i.push(Buffer.from(n.subarray(f,s)));u+=s}}function I(t,e,r){if(!Number.isSafeInteger(e)||e<0)return p;
let n=null;try{n=a(c(t),"r");let i=0;for(const{text:o}of y(n,e)){const u=m(o);const s=R(u,r);if(s!==null)return s;if(O(u))i+=1;if(i>=C)return p}return p}catch{return p}finally{
d(n)}}function L(t,e,r){if(r<=e)return false;let n=null;try{n=a(c(t),"r");for(const{text:i,start:o}of y(n,e)){if(o>=r)return false;const u=m(i);if(u!==null&&N(u))
return true}return r-e>S}catch{return true}finally{d(n)}}function*B(t,e,r,n){if(r<=e)return;const i=a(c(t),"r");try{for(const{text:o,start:u}of y(i,e,Infinity)){
if(u>=r)return;const s=n?.test(o)===false?null:m(o);if(s!==null)yield{record:s,start:u}}}finally{d(i)}}function P(t,e,r,n,i){if(r<=e)return false;let o=null;try{
o=a(c(t),"r");for(const{text:u,start:s}of y(o,e,Infinity)){if(s>=r)return false;if((i(m(u))??0)>n)return true}return false}catch{return true}finally{d(o)}}function d(t){
if(t===null)return;try{E(t)}catch{}}function m(t){let e;try{e=JSON.parse(t)}catch{return null}return e===null||typeof e!=="object"||Array.isArray(e)?null:e}function O(t){
return t===null||t.type==="user"||t.type==="assistant"||t.type==="message"||t.type==="PLANNER_RESPONSE"||t.type==="GENERIC"}function R(t,e){if(t===null||!N(t))return null;
const r=t.type==="USER_INPUT"?t.created_at:t.timestamp;if(typeof r!=="string")return null;const n=Date.parse(r);if(!Number.isFinite(n))return null;return n>e?{kind:"\
future"}:{kind:"ts",ms:n}}function T(t,e,r){if(e.kind==="future")return true;if(e.kind==="none")return r==="first-turn";if(t.observedAt===void 0)return r==="fir\
st-turn";return t.observedAt>=e.ms}export{x as SCAN_CHUNK_BYTES,S as SCAN_MAX_BYTES,C as SCAN_MAX_RECORDS,O as countsTowardCap,k as isLocalCommand,N as isPromptLike,P as isWrittenAfter,T as keepsPendingLine,
L as promptBegins,B as recordsIn,I as turnStart};
