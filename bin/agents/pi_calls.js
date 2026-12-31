import{closeSync as j,constants as w,openSync as P,readFileSync as H,statSync as J}from"node:fs";import{basename as U,isAbsolute as Y,join as W}from"node:path";
import{callReachesConversationFolder as F,callSkipKeys as q,inputNamesConversationFolder as G,isToolNamed as Q,namesConversationFolder as M,programNamesConversationFolder as V,
programReachesConversationFolder as X,programResumesSession as Z}from"../conversation_files.js";import{commandPlace as $,piPath as k}from"../command_folder.js";
import{piAgentDir as nn}from"../paths.js";import{linesWith as tn,linesWithBefore as en,parsedLine as v}from"../session_lines.js";import{workTreeRootOf as sn}from"../work_tree.js";
import{readPiSession as on}from"./pi_file.js";const C=new Set(["read","write","edit"]);const I=new Set(["ls","find","grep"]);const O=new Set(["bash","powershell"]);
const B="codemode";const rn=q(new Set(["content","edits","oldText","newText"]));const an=/pi-(?:mcp-[0-9a-f]{16}\.txt|bash-[0-9a-f]{16}\.log)/g;const N="mcp__vi\
becommit__";const ln=new Set(["commit_coverage","diff_conversation","commit_conversation","setup"].map(o=>N+o));const cn=o=>o.startsWith(N)&&!ln.has(o);const u=o=>typeof o===
"object"&&o!==null&&!Array.isArray(o);const D=o=>Array.isArray(o)?o.filter(u):[];const d=(o,p)=>o.type==="message"&&u(o.message)&&o.message.role===p?o.message:null;
function un(o,p,f){return[W(nn(o,p),"settings.json"),W(f,".pi","settings.json")].some(a=>{try{const m=H(a,"utf8");const g=JSON.parse(m.startsWith("\uFEFF")?m.slice(
1):m);return typeof g?.shellCommandPrefix==="string"&&g.shellCommandPrefix.trim()!==""}catch(m){return m.code!=="ENOENT"}})}const On={answered:o=>(d(o,"toolResu\
lt")??d(o,"bashExecution"))===null?null:{places:[],unknown:true},places:()=>[],isConversation:M};function yn(o,p,f){const a=on(f)?.cwd??null;const m=a!==null&&un(
o,p,a);const g=new Map;let _=null;const x=new Map;const y=new Set;const z=n=>{const t=x.get(n);if(t!==void 0)return t;if(y.has(n))return false;y.add(n);const s=P(
f,w.O_RDONLY|w.O_NONBLOCK);let e=false;try{const r=J(f).size;for(const l of tn(s,n,0,r,r)){const i=v(l.bytes);if(!u(i))continue;const c=d(i,"toolResult");const S=c===
null?d(i,"bashExecution")?.fullOutputPath:u(c.details)?c.details.fullOutputPath:null;if(typeof S!=="string"||U(S)!==n)continue;e=String(c?.toolName).startsWith(
N)||A(i,()=>T(l.start))?.conversation===true;if(e)break}}finally{j(s);y.delete(n)}x.set(n,e);return e};const R=n=>[...new Set(n.match(an)??[])].some(z);const b=n=>M(
n)||F({path:n},a,"read");const h=(n,t)=>{let s=null;let e=a===null;let r=false;if(a!==null){if(C.has(n))s=k(o,a,t.path);else if(I.has(n))s=k(o,a,t.path??".");else if(O.
has(n)&&typeof t.command==="string"){const c=$(t.command,a,o,S=>sn(S,g),m);r=c==="unread";s=c==="elsewhere"?null:c==="unread"?a:c.folder}e=s===null&&(C.has(n)||
I.has(n)||O.has(n)||n===B)}const l=n===B&&typeof t.code==="string"?t.code:"";const i=G(t,rn,void 0,void 0,n)||F(t,O.has(n)?s??a:a,n)||s!==null&&b(s)||l!==""&&(Z(
l)||V(l)||X(l,a))||R(JSON.stringify(t));return{places:s===null?[]:[s],...e?{unknown:true}:{},...r?{unread:true}:{},...i?{conversation:true}:{}}};const E=n=>D(d(
n,"assistant")?.content).flatMap(t=>t.type==="toolCall"?[{id:String(t.id),name:String(t.name),args:u(t.arguments)?t.arguments:{}}]:[]);const L=n=>{const t=new Map;
for(const{id:s,name:e,args:r}of E(n)){const[l,i]=[h(e,r),t.get(s)];t.set(s,i===void 0?l:{places:[],unknown:true,...l.conversation===true||i.conversation===true?
{conversation:true}:{}})}return t.size===0?null:t};const T=n=>{const t=P(f,w.O_RDONLY|w.O_NONBLOCK);try{for(const s of en(t,'"toolCall"',n)){const e=v(s.bytes);
const r=u(e)?L(e):null;if(r!==null)return r}return new Map}finally{j(t)}};const K=n=>{const t=u(n.details)?n.details:{};const s=[t.calls,u(n.nestedCalls)?n.nestedCalls.
calls:null].flatMap(D);return[n.toolName,t.tool].some(e=>typeof e==="string"&&Q(e,"resume_session"))||s.some(e=>{const r=typeof e.args==="string"?v(Buffer.from(
e.args)):e.arguments;return cn(String(e.name))||h(String(e.name),u(r)?r:{}).conversation===true})};const A=(n,t)=>{const s=d(n,"bashExecution");if(s!==null)return h(
"bash",{command:s.command});const e=d(n,"toolResult");if(e===null)return null;const r=t().get(String(e.toolCallId))??{places:[],unknown:true};return K(e)?{...r,
conversation:true}:r};return{answered(n,t){const s=L(n);if(s!==null)_=s;return A(n,()=>_??=T(t))},places(n){const t=d(n,"bashExecution");const s=t===null?E(n):[
{name:"bash",args:{command:t.command}}];return s.flatMap(e=>{const r=C.has(e.name)||O.has(e.name)?h(e.name,e.args):null;return r===null||r.conversation===true?[]:
r.places})},isConversation:n=>Y(n)&&b(n)||R(n)}}export{On as NO_PI_FILE,yn as piCalls,d as piMessage};
