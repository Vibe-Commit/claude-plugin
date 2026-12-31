import{ERRORS as u}from"./copy/index.js";const A=new Map([[400,"later"],[401,"fatal"],[403,"later"],[413,"never"],[429,"later"]]);const m="later";const E="later";
const b="later";function M(t){if(t>=200&&t<300)return"ok";const e=A.get(t);if(e!==void 0)return e;if(t>=500&&t<600)return m;return b}const O="repository_exclude\
d";const y="folder_repository_forbidden";const B="invalid_upload_headers";function R(t){if(t.kind==="unreachable")return E;if(t.status===403&&(t.detail?.code===
O||t.detail?.code===y)){return"never"}if(t.status===400&&t.detail?.code===B)return"never";return M(t.status)}const h=5e3;const g=5*6e4;function F(t,e){const n=Math.
min(g,h*2**Math.max(0,t-1));return Math.floor(n*(.75+e()*.5))}const _=8;const x=60*6e4;const k=t=>t.from===t.to;function U(t){return t.kind==="response"&&t.status===
400&&R(t)==="later"}function C(t,e){const n=t.refused;return n!==void 0&&n.from===e.from&&k(n)===k(e)?n:null}function N(t,e){const n=t.retryAt-e;return n>0&&n<=
Math.max(g,x)?n:0}function P(t,e,n,s){const r=C(t,e);const o=r!==null&&e.to<=r.to?Math.min(r.tries+1,_):1;const f=o>=_?x:s(o);return{from:e.from,to:e.to,tries:o,
retryAt:n+f}}function K(t){switch(t){case"later":return u.networkLater;case"never":return u.payloadNever;case"fatal":return u.authFatal}}const X={sentOffset:0,backlog:[],
gapBytes:0,gapCount:0,lastSentAt:0,lean:false};const c={bytes:8*1024*1024,ageMs:24*60*60*1e3,entries:512};function Y(t){return{bytes:d(t.VIBECOMMIT_BACKLOG_MAX_BYTES,
c.bytes),ageMs:d(t.VIBECOMMIT_BACKLOG_MAX_AGE_MS,c.ageMs),entries:d(t.VIBECOMMIT_BACKLOG_MAX_ENTRIES,c.entries)}}function d(t,e){if(t===void 0)return e;const n=Number(
t);return Number.isFinite(n)&&n>0?n:e}const p=8*1024*1024;const L=960*1024;const T={rawBytes:p,frameBytes:L};const I={rawBytes:p,frameBytes:72*1024*1024,recordBytes:64*
1024*1024};const w=t=>t?I:T;function G(t,e,n,s=p){if(n-e<=s)return{kind:"span",to:n};const r=t.lastBoundary(e,e+s);if(r!==null)return{kind:"span",to:r};const o=t.
firstBoundary(e);return o===null?{kind:"wait"}:{kind:"oversize",to:o}}function V(t,e,n){const s=e+Math.floor((n-e)/2);const r=t.lastBoundary(e,s);if(r!==null)return r;
const o=t.firstBoundary(e);return o!==null&&o<n?o:null}function W(t){if(t.backlog.length===0)return 0;return t.backlog[t.backlog.length-1].to-t.backlog[0].from}
function H(t,e,n){if(n<t)return{kind:"deliver",eof:n};if(e<=t)return{kind:"noop"};return{kind:"deliver",eof:Math.min(e,n)}}function j(t,e){const n=t.sentOffset>
e?0:t.sentOffset;return e>n?{from:n,to:e}:null}function q(t,e,n){const s=t.backlog.filter(l=>l.to>e).map(l=>{const a=l.from<e?{...l,from:e}:l;return a.pinned===
true?a:{...a,at:n}});const{refused:r,offPart:o,...f}=t;return{...f,sentOffset:e,backlog:s,lastSentAt:n,...o===void 0||e>t.sentOffset?{}:{offPart:o}}}function J(t,e,n){
const s=Math.max(0,n-e);return{lastSentAt:t.lastSentAt,sentOffset:n,backlog:[],gapBytes:t.gapBytes+s,gapCount:t.gapCount+(s>0?1:0),lean:t.lean,...t.resumeRetold===
true?{resumeRetold:true}:{}}}function Q(t,e){return t.backlog.filter(n=>n.to>e).map(n=>n.from<e?{...n,from:e}:n)}function Z(t,e,n){const s=Math.max(e,t.backlog.
at(-1)?.to??0);const r=s-Math.max(n,t.sentOffset);if(r<=0)return t;const o=t.backlog.filter(f=>f.from<n).map(f=>f.to>n?{...f,to:n}:f);return{...t,backlog:o,gapBytes:t.
gapBytes+r,gapCount:t.gapCount+1}}function $(t,e,n,s,r=false){const o=t.sentOffset===e.from?t:{...t,sentOffset:e.from,backlog:[]};const f=o.backlog[o.backlog.length-
1];const l=f?.to??o.sentOffset;const a=e.to>l?[...o.backlog,{from:l,to:e.to,at:n}]:o.backlog;const i=r&&a.length>0?[{from:a[0].from,to:a[a.length-1].to,at:a[0].
at,pinned:true}]:a;return D({...o,backlog:i},n,s)}function D(t,e,n){let s=t.sentOffset;let r=t.backlog;let o=t.gapBytes;let f=t.gapCount;while(r.length>0){const l=r[0];
if(l.pinned===true){if(r.length>n.entries&&r.length>1){r=[{from:l.from,to:r[1].to,at:l.at,pinned:true},...r.slice(2)];continue}break}const a=r[r.length-1].to-r[0].
from>n.bytes;const i=e-l.at>n.ageMs;const S=r.length>n.entries;if(!a&&!i&&!S)break;s=l.to;o+=l.to-l.from;f+=1;r=r.slice(1)}return{sentOffset:s,backlog:r,gapBytes:o,
gapCount:f,lastSentAt:t.lastSentAt,lean:t.lean,...t.resumeRetold===true?{resumeRetold:true}:{},...t.refused!==void 0&&t.refused.from===s?{refused:t.refused}:{}}}
const z=10*6e4;export{c as BACKLOG_CAPS,h as BACKOFF_FIRST_MS,g as BACKOFF_MAX_MS,b as DEFAULT_CLASS,z as DRAIN_IDLE_MS,X as EMPTY_FILE_STATE,y as FOLDER_REPOSITORY_FORBIDDEN,
B as INVALID_UPLOAD_HEADERS,L as MAX_DELTA_FRAME_BYTES,p as MAX_DELTA_RAW_BYTES,E as NETWORK_CLASS,_ as REFUSAL_TRIES,x as REFUSED_CLOSE_RETRY_MS,O as REPOSITORY_EXCLUDED,
m as SERVER_ERROR_CLASS,A as STATUS_CLASSES,F as backoffMs,R as classify,M as classifyStatus,w as deltaLimits,D as enforceCaps,K as failureCopy,Q as heldPast,U as isUnprovenRefusal,
q as markDelivered,$ as markHeld,J as markSkipped,Z as markUnreachable,P as nextRefusal,j as nextSpan,W as pendingBytes,G as planChunk,C as refusalOf,N as refusalWaitMs,
H as replayDecision,Y as resolveCaps,V as splitPoint};
