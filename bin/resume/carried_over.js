import{closeSync as F,constants as N,fstatSync as L,openSync as T}from"node:fs";import{piFactsOf as z,piHeld as I}from"../agents/pi_held.js";import{onDisk as R}from"../packed_sessions.js";
import{piSessionOf as U}from"../paths.js";import{linesFrom as C,linesWith as w,parsedLine as h}from"../session_lines.js";import{END_NEEDLE as O,readEnd as x,readStart as A,
START_NEEDLE as D}from"./marker.js";function J({held:t,until:n,off:l=[]},r){if(t?.damaged===true)return t;const s=[...t===null?[]:[t],...n===void 0?[]:[{from:n,
to:Number.MAX_SAFE_INTEGER}],...l].filter(e=>e.to>r).sort((e,i)=>e.from-i.from);return s.reduce((e,i)=>e===null?i:i.from<=e.to?{from:e.from,to:Math.max(e.to,i.to)}:
e,null)}const k=16;const v=["<local-command-","<command-name>","<command-message>","<command-args>"];const d=t=>typeof t==="object"&&t!==null&&!Array.isArray(t);
const E=(t,n)=>{if(typeof t==="string")return t;if(!Array.isArray(t))return null;const l=t.flatMap(r=>d(r)&&typeof r.text==="string"?[r.text]:[]);return l.length===
0?null:l.join(n)};const M=(t,n)=>{const l=t.indexOf(`<${n}>`);if(l===-1)return t;const r=t.lastIndexOf(`</${n}>`);return t.slice(l+n.length+2,r<l?t.length:r)};function H(t){
if(!d(t))return null;const n=d(t.payload)?t.payload:null;if(n!==null){if(t.type==="event_msg"&&n.type==="user_message"&&typeof n.message==="string")return{text:n.
message};const s=d(n.item)?n.item:null;if(t.type==="event_msg"&&n.type==="item_completed"&&s?.type==="UserMessage")return{text:E(s.content,"")??""};if(t.type===
"response_item"&&n.type==="message"&&n.role==="user")return{text:E(n.content,"")??"",injected:true};return null}if(t.type==="USER_INPUT"&&typeof t.content==="st\
ring")return{text:M(t.content,"USER_REQUEST")};const l=d(t.message)?t.message:null;if(t.type==="message")return l?.role==="user"?{text:E(l.content,"\n")??""}:null;
if(l===null||t.type!=="user"&&t.role!=="user")return null;if(t.isMeta===true||t.isCompactSummary===true)return null;const r=E(l.content,"\n");if(r===null||v.some(
s=>r.trimStart().startsWith(s)))return null;return{text:t.type==="user"?r:M(r,"user_query")}}function p(t,n){if(n!==void 0?!t.includes(n):!(t.includes("user")||
t.includes("User")||t.includes("USER")))return null;return H(h(t))}function P(t,n,l,r){let s=false;let e=null;let i=null;let a=0;for(const u of C(n,r,l)){if(e===
null){const m=p(u.bytes);if(m===null){if(!s&&u.bytes.includes("isCompactSummary"))s=h(u.bytes)?.isCompactSummary===true;continue}const f=A(t,m.text);if(f==="dam\
aged")return{held:{from:0,to:l,damaged:true},retold:true};if(f!==null)e={code:f.code,from:u.end};else if(m.injected!==true)break;continue}if(i===null&&u.start===
e.from&&G(t,u.bytes,e.code)){e={...e,from:u.end};continue}const o=p(u.bytes,O);if(o!==null&&x(t,o.text)===e.code){i=u.end;a=0}else if(i!==null){a+=1;if(a>k||p(u.
bytes)!==null)break}}if(e===null)return{held:null,retold:s};return{held:i===null?{from:0,to:l,damaged:true}:{from:e.from,to:i},retold:true}}function W(t,n,l,r,s){
let e=null;for(const i of w(n,O,l,r,s)){const a=p(i.bytes,O);if(a!==null&&x(t,a.text)!==null)e=i.end}return e}const G=(t,n,l)=>{const r=p(n,D);const s=r===null?
null:A(t,r.text);return s!==null&&s!=="damaged"&&s.code===l};const b={held:null,retold:false};const S=new Map;const K=32;const y=new Map;function V(t,n,l,r=false){
let s;try{s=T(R(n),N.O_RDONLY|N.O_NONBLOCK)}catch(e){if(e.code==="ENOENT")return b;throw e}try{const e=L(s);if(!e.isFile())return b;const i=[t,n,e.dev,e.ino].join(
"\0");const a=U(n)!==null;const u=[i,e.size,e.mtimeMs,a?z(t,n):""].join("\0");let o=S.get(u);if(o===void 0){const c=a?I(t,n,s,e.size):null;o={pi:c,start:P(t,s,e.
size,c?.recorded?.to??0),searchedFrom:e.size,lastEnd:null};if(S.size>=K)S.clear();S.set(u,o)}const m=o.pi===null||o.pi.until===null?{}:{until:o.pi.until};const f=o.
pi?.recorded??null;const _=c=>f===null||c?.damaged===true?c:{from:f.from,to:Math.max(f.to,c?.to??0)};if(o.start.held!==null)return{...o.start,...m,held:_(o.start.
held)};const g=l>e.size?0:l;if(g<o.searchedFrom){o.lastEnd??=W(t,s,g,o.searchedFrom,e.size);o.searchedFrom=g}if(e.size<(y.get(i)??0))y.delete(i);if(r||o.lastEnd!==
null||y.has(i))y.set(i,e.size);const j=_(o.lastEnd===null||o.lastEnd<=g?null:{from:0,to:o.lastEnd});return{held:j,retold:o.start.retold||y.has(i),...m}}finally{
F(s)}}export{V as carriedOver,J as heldAfter};
