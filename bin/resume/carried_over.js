import{closeSync as T,constants as O,fstatSync as j,openSync as I}from"node:fs";import{piFactsOf as L,piHeld as R}from"../agents/pi_held.js";import{onDisk as z}from"../packed_sessions.js";
import{piSessionOf as U}from"../paths.js";import{linesFrom as C,linesWith as w,parsedLine as x}from"../session_lines.js";import{END_NEEDLE as _,readEnd as A,readStart as M,
START_NEEDLE as D}from"./marker.js";function J({held:t,until:e},s){if(e===void 0||t?.damaged===true)return t;if(t!==null&&t.to>=e)return{from:Math.min(t.from,e),
to:Number.MAX_SAFE_INTEGER};return t!==null&&s<t.to?t:{from:e,to:Number.MAX_SAFE_INTEGER}}const k=16;const v=["<local-command-","<command-name>","<command-messa\
ge>","<command-args>"];const d=t=>typeof t==="object"&&t!==null&&!Array.isArray(t);const E=(t,e)=>{if(typeof t==="string")return t;if(!Array.isArray(t))return null;
const s=t.flatMap(o=>d(o)&&typeof o.text==="string"?[o.text]:[]);return s.length===0?null:s.join(e)};const b=(t,e)=>{const s=t.indexOf(`<${e}>`);if(s===-1)return t;
const o=t.lastIndexOf(`</${e}>`);return t.slice(s+e.length+2,o<s?t.length:o)};function H(t){if(!d(t))return null;const e=d(t.payload)?t.payload:null;if(e!==null){
if(t.type==="event_msg"&&e.type==="user_message"&&typeof e.message==="string")return{text:e.message};const r=d(e.item)?e.item:null;if(t.type==="event_msg"&&e.type===
"item_completed"&&r?.type==="UserMessage")return{text:E(r.content,"")??""};if(t.type==="response_item"&&e.type==="message"&&e.role==="user")return{text:E(e.content,
"")??"",injected:true};return null}if(t.type==="USER_INPUT"&&typeof t.content==="string")return{text:b(t.content,"USER_REQUEST")};const s=d(t.message)?t.message:
null;if(t.type==="message")return s?.role==="user"?{text:E(s.content,"\n")??""}:null;if(s===null||t.type!=="user"&&t.role!=="user")return null;if(t.isMeta===true||
t.isCompactSummary===true)return null;const o=E(s.content,"\n");if(o===null||v.some(r=>o.trimStart().startsWith(r)))return null;return{text:t.type==="user"?o:b(
o,"user_query")}}function p(t,e){if(e!==void 0?!t.includes(e):!(t.includes("user")||t.includes("User")||t.includes("USER")))return null;return H(x(t))}function G(t,e,s,o){
let r=false;let n=null;let i=null;let a=0;for(const u of C(e,o,s)){if(n===null){const m=p(u.bytes);if(m===null){if(!r&&u.bytes.includes("isCompactSummary"))r=x(
u.bytes)?.isCompactSummary===true;continue}const f=M(t,m.text);if(f==="damaged")return{held:{from:0,to:s,damaged:true},retold:true};if(f!==null)n={code:f.code,from:u.
end};else if(m.injected!==true)break;continue}if(i===null&&u.start===n.from&&W(t,u.bytes,n.code)){n={...n,from:u.end};continue}const l=p(u.bytes,_);if(l!==null&&
A(t,l.text)===n.code){i=u.end;a=0}else if(i!==null){a+=1;if(a>k||p(u.bytes)!==null)break}}if(n===null)return{held:null,retold:r};return{held:i===null?{from:0,to:s,
damaged:true}:{from:n.from,to:i},retold:true}}function P(t,e,s,o,r){let n=null;for(const i of w(e,_,s,o,r)){const a=p(i.bytes,_);if(a!==null&&A(t,a.text)!==null)
n=i.end}return n}const W=(t,e,s)=>{const o=p(e,D);const r=o===null?null:M(t,o.text);return r!==null&&r!=="damaged"&&r.code===s};const h={held:null,retold:false};
const S=new Map;const X=32;const y=new Map;function V(t,e,s,o=false){let r;try{r=I(z(e),O.O_RDONLY|O.O_NONBLOCK)}catch(n){if(n.code==="ENOENT")return h;throw n}
try{const n=j(r);if(!n.isFile())return h;const i=[t,e,n.dev,n.ino].join("\0");const a=U(e)!==null;const u=[i,n.size,n.mtimeMs,a?L(t,e):""].join("\0");let l=S.get(
u);if(l===void 0){const c=a?R(t,e,r,n.size):null;l={pi:c,start:G(t,r,n.size,c?.recorded?.to??0),searchedFrom:n.size,lastEnd:null};if(S.size>=X)S.clear();S.set(u,
l)}const m=l.pi===null||l.pi.until===null?{}:{until:l.pi.until};const f=l.pi?.recorded??null;const N=c=>f===null||c?.damaged===true?c:{from:f.from,to:Math.max(f.
to,c?.to??0)};if(l.start.held!==null)return{...l.start,...m,held:N(l.start.held)};const g=s>n.size?0:s;if(g<l.searchedFrom){l.lastEnd??=P(t,r,g,l.searchedFrom,n.
size);l.searchedFrom=g}if(n.size<(y.get(i)??0))y.delete(i);if(o||l.lastEnd!==null||y.has(i))y.set(i,n.size);const F=N(l.lastEnd===null||l.lastEnd<=g?null:{from:0,
to:l.lastEnd});return{held:F,retold:l.start.retold||y.has(i),...m}}finally{T(r)}}export{V as carriedOver,J as heldAfter};
