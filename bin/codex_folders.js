import{isAbsolute as V}from"node:path";import{CALL_LOG_BUDGET_BYTES as le,DIR_OVERHEAD_BYTES as Be,boundedId as w,boundedName as Ke,bytesOf as oe,storedBytes as re}from"./bounded_id.js";
import{MAX_PATH_BYTES as ze,joinRaw as Ge,pathTooLong as F}from"./physical_path.js";import{callReachesConversationFolder as j,inputNamesConversationFolder as q,
programNamesConversationFolder as Je,programReachesConversationFolder as We,programResumesSession as Ve,programStrings as Ye}from"./conversation_files.js";import{
fileURLToPath as He}from"node:url";import{invokesGitCommit as ue}from"./commit_command.js";const Xe=3*ze+16;function I(e){if(typeof e!=="string"||e==="")return null;
if(e.startsWith("file://")){if(e.length>Xe)return null;try{const t=He(e);return F(t)?null:t}catch{return null}}return F(e)||!V(e)?null:e}const p=e=>e!==null&&typeof e===
"object"&&!Array.isArray(e);function $e(e){if(e.type!=="session_meta"&&e.type!=="turn_context")return void 0;if(!p(e.payload)||e.payload.cwd===void 0)return void 0;
return I(e.payload.cwd)}function fe(e){if(!p(e.payload))return[];const t=e.payload;return[t.cwd,p(t.item)?t.item.cwd:void 0,p(t.thread_settings)?t.thread_settings.
cwd:void 0]}function E(e){let t;for(const n of fe(e)){if(n===void 0)continue;const s=I(n);if(s===null)return null;t=t===void 0?s:t}return t}function Dt(e){const t=[];
for(const n of fe(e)){if(n===void 0)continue;const s=I(n);if(s!==null&&!t.includes(s))t.push(s)}return t}const de=new Set(["function_call","custom_tool_call","l\
ocal_shell_call"]);const Qe=new Set(["function_call_output","custom_tool_call_output","local_shell_call_output"]);function M(e){if(e.type!=="response_item"||!p(
e.payload))return null;const t=e.payload;return typeof t.type==="string"&&de.has(t.type)&&typeof t.call_id==="string"?w(t.call_id):null}function Y(e){if(e.type!==
"response_item"||!p(e.payload))return null;const t=e.payload;return typeof t.type==="string"&&Qe.has(t.type)&&typeof t.call_id==="string"?w(t.call_id):null}function Ze(e){
if(e.type!=="response_item"||!p(e.payload))return null;const t=e.payload;if(t.type==="local_shell_call")return"local_shell_call";return typeof t.name==="string"?
Ke(t.name):""}const O="*** Begin Patch";const et=/^(?:[^\S\n\r\u2028\u2029]|\u0085)*\*\*\* (?:Add|Update|Delete) File: ([^\n]+)$/gm;const tt=/^(?:[^\S\n\r\u2028\u2029]|\u0085)*\*\*\* Move to: ([^\n]+)$/gm;
function nt(e){return e!=="\uFEFF"&&(e==="\x85"||/\s/.test(e))}function ae(e){let t=e.length;while(t>0&&nt(e[t-1]))t-=1;return t===e.length?e:e.slice(0,t)}function ce(e){
const t=[];for(const n of e.matchAll(et))t.push(ae(n[1]));for(const n of e.matchAll(tt))t.push(ae(n[1]));return t}function k(e,t){if(F(e))return null;if(V(e))return e;
if(t===null)return null;const n=Ge(t,e);return F(n)?null:n}function H(e,t){const n=[];for(const s of ce(e)){const i=s===""?null:k(s,t);if(i===null)return null;n.
push(i)}return n}function B(e){const t=[];for(const n of Object.values(e)){if(typeof n==="string"&&n.includes(O))t.push(n);else if(Array.isArray(n)){for(const s of n)
if(typeof s==="string"&&s.includes(O))t.push(s)}}return t}function X(e){return B({command:e.command})}function K(e,t){const n=e[t];if(n!=='"'&&n!=="'")return null;
let s=t+1;while(s<e.length){const r=e[s];if(r==="\\"){if(n==="'")return null;s+=2;continue}if(r===n)break;if(r==="\n")return null;s+=1}if(s>=e.length)return null;
const i=e.slice(t,s+1);let l;if(n==='"'){try{l=JSON.parse(i)}catch{return null}}else{l=i.slice(1,-1)}let o=s+1;while(o<e.length&&(e[o]===" "||e[o]==="	"||e[o]===
"\n"||e[o]==="\r"))o+=1;if(e[o]!==","&&e[o]!=="}"&&e[o]!==")")return null;return{value:l,end:o}}function pe(e){const t=(e.match(/workdir/g)??[]).length;const n=[];
let s=0;for(const i of e.matchAll(/["']?workdir["']?\s*:\s*/g)){const l=K(e,(i.index??0)+i[0].length);if(l===null)return null;n.push(l.value);s+=1}return s===t?
n:null}function $(e){const t=(e.match(/session_id/g)??[]).length;const n=[];for(const s of e.matchAll(/["']?session_id["']?\s*:\s*(\d+)/g)){let i=(s.index??0)+s[0].
length;while(i<e.length&&(e[i]===" "||e[i]==="	"||e[i]==="\n"||e[i]==="\r"))i+=1;if(e[i]!==","&&e[i]!=="}"&&e[i]!==")")return null;n.push(w(s[1]))}return n.length===
t?n:null}function st(e){const t=[];for(const n of e.matchAll(/["']?workdir["']?\s*:\s*/g)){const s=K(e,(n.index??0)+n[0].length);if(s!==null)t.push(s.value)}return t}
function Ut(e){if(e.type!=="response_item"||!p(e.payload))return null;const t=e.payload;if(t.type==="custom_tool_call"&&t.name==="exec"&&typeof t.input==="strin\
g"){if(!t.input.includes("session_id"))return null;return{sessions:he(t.input),cells:[],anySession:$(t.input)===null}}if(t.type!=="function_call"||t.name!=="wri\
te_stdin"&&t.name!=="wait")return null;const n=W(t.arguments);if(!p(n))return{sessions:[],cells:[],anySession:true};const s=t.name==="write_stdin"?n.session_id:
n.cell_id;const i=typeof s==="number"||typeof s==="string"?[w(String(s))]:[];return t.name==="write_stdin"?{sessions:i,cells:[],anySession:i.length===0}:{sessions:[],
cells:i,anySession:i.length===0}}function jt(e){const t=we(e);return t===void 0?{sessions:[],cells:[]}:Ue(P("exec_command",t),P("exec",t))}function he(e){const t=[];
for(const n of e.matchAll(/["']?session_id["']?\s*:\s*(\d+)/g)){let s=(n.index??0)+n[0].length;while(s<e.length&&(e[s]===" "||e[s]==="	"||e[s]==="\n"||e[s]==="\r"))
s+=1;if(e[s]===","||e[s]==="}"||e[s]===")")t.push(w(n[1]))}return t}function it(e,t){const n=[];let s=false;for(const i of ce(e)){const l=i===""?null:k(i,t);if(l!==
null)n.push(l);else s=true}return{files:n,skipped:s}}function qt(e,t){if(e.length===0||t.length===0)return[];return[...new Set([...e,...t])]}const lt=new Set(["\
Reasoning","UserMessage","AgentMessage","EnteredReviewMode","ExitedReviewMode","Extension"]);const ot=new Set(["agent_message","user_message","token_count","tas\
k_started","task_complete","thread_settings_applied","exited_review_mode"]);function Q(e){const t=e.type;if(t===void 0)return typeof e.id==="string"&&typeof e.thread_name===
"string"&&typeof e.updated_at==="string";if(t==="token_usage_record"||t==="world_state")return true;if(!p(e.payload))return false;const n=e.payload;if(t==="resp\
onse_item")return n.type==="message"||n.type==="reasoning"||n.type==="additional_tools"||n.type==="configuration_update";if(t!=="event_msg")return false;if(typeof n.
type!=="string")return false;if(ot.has(n.type)||n.type==="entered_review_mode")return true;return n.type==="item_completed"&&p(n.item)&&typeof n.item.type==="st\
ring"&&lt.has(n.item.type)}function me(e,t){if(!p(e.payload))return[];const n=e.payload;const s=n.type==="exited_review_mode"||n.type==="item_completed"&&p(n.item)&&
n.item.type==="ExitedReviewMode";if(!s)return[];const i=new Set;let l=false;const o=(r,f)=>{if(l||r===null||typeof r!=="object")return;if(f>24){l=true;return}if(Array.
isArray(r)){for(const u of r)o(u,f+1);return}for(const[u,a]of Object.entries(r)){if(u==="absolute_file_path"&&typeof a==="string"&&a!==""){const h=k(a,t);if(h===
null){l=true;return}if(!i.has(h)&&i.size>=4096){l=true;return}i.add(h)}else{o(a,f+1)}}};o(n,0);return l?null:[...i]}const g="\0unplaced";const x="\0unjudged";const S=e=>e===
g||e===x;const ge="\0commit-in:";const L="\0commit-unread";const ye=e=>e===L||e.startsWith(ge);const v=(e,t=[],n=[])=>oe(e)+oe(t)>le?null:{paths:e,files:t,inputFiles:n};
const z=4096;function Z(e,t){if(e.type!=="response_item"||!p(e.payload))return null;const n=e.payload;const s=t.turn;if(n.type==="local_shell_call"){const o=p(n.
action)?n.action:null;const r=o===null?void 0:o.working_directory;let f=s;if(r!==void 0)f=typeof r==="string"?k(r,s):null;if(f===null)return null;const u=[];for(const h of o===
null?[]:X(o)){const _=H(h,f);if(_===null)return null;for(const y of _)u.push(y)}const a=[...new Set(u)];if(a.length>z)return null;return v([...new Set([f,...a])],
a,r!==void 0?[f]:[])}const i=typeof n.name==="string"?n.name:"";if(n.type==="custom_tool_call"){if(typeof n.input!=="string")return null;if(i==="apply_patch"){const o=H(
n.input,s);if(o===null)return null;const r=[...new Set(o)];if(r.length>z)return null;return r.length>0?v([...r],r):s===null?null:v([s])}if(i==="exec")return rt(
n.input,t);return null}if(n.type!=="function_call"||typeof n.arguments!=="string")return null;let l;try{l=JSON.parse(n.arguments)}catch{return null}if(!p(l))return null;
switch(i){case"exec_command":case"shell":case"apply_patch":{let o=s;if(l.workdir!==void 0){if(typeof l.workdir!=="string")return null;o=k(l.workdir,s)}if(o===null)
return null;const r=[];for(const u of B(l)){const a=H(u,o);if(a===null)return null;for(const h of a)r.push(h)}const f=[...new Set(r)];if(f.length>z)return null;
return v([...new Set([o,...f])],f,l.workdir!==void 0?[o]:[])}case"write_stdin":{const o=l.session_id;if(typeof o!=="number"&&typeof o!=="string")return null;const r=t.
session(w(String(o)));return r===void 0||r.unknown===true?null:v([...r.paths],[...r.files])}case"wait":{const o=l.cell_id;if(typeof o!=="number"&&typeof o!=="st\
ring")return null;const r=t.cell(w(String(o)));return r===void 0||r.unknown===true?null:v([...r.paths],[...r.files])}case"view_image":{if(typeof l.path!=="strin\
g")return null;const o=k(l.path,s);return o===null?null:v([o],[o])}case"update_plan":return s===null?null:v([s]);default:return null}}const C=64;function _e(e,t){
const n=new Set;const s=new Set;const i=new Set;let l=false;let o=false;const r=d=>{s.add(d);n.add(d)};const f=()=>{const d=n.size>C||s.size>C||i.size>C;const c=[
...[...s].filter(A=>!S(A)).slice(0,C),...[...s].filter(S)];if((d||l)&&!s.has(g))c.push(g);return{evidence:[...n].slice(0,C),files:c,inputFiles:[...i].slice(0,C),
...d||o?{overflow:true}:{}}};if(e.type!=="response_item"||!p(e.payload))return f();const u=e.payload;const a=t.turn;const h=typeof u.name==="string"?u.name:"";const _=d=>{
if(d===void 0)return a;if(typeof d!=="string"){o=true;return null}const c=k(d,a);if(c===null)l=true;return c};const y=(d,c)=>{for(const A of d){const ie=it(A,c);
for(const qe of ie.files)r(qe);if(ie.skipped)l=true}};const m=d=>{if(d===void 0)return;for(const c of d.paths)n.add(c);for(const c of d.evidence??[])n.add(c);for(const c of d.
files)s.add(c)};if(u.type==="local_shell_call"){const d=p(u.action)?u.action:null;const c=_(d===null?void 0:d.working_directory);if(c!==null)n.add(c);if(c!==null&&
d!==null&&d.working_directory!==void 0)i.add(c);y(d===null?[]:X(d),c)}else if(u.type==="custom_tool_call"&&typeof u.input==="string"){if(h==="apply_patch"){y([u.
input],a)}else if(h==="exec"){if(a!==null)n.add(a);if(u.input.includes(O))y([u.input],a);if(pe(u.input)===null)o=true;for(const d of st(u.input)){const c=k(d,a);
if(c!==null){n.add(c);i.add(c)}else{l=true}}for(const d of he(u.input))m(t.session(d));if($(u.input)===null){for(const d of t.allSessions?.()??[]){for(const c of d.
files)s.add(c);if(d.files.length>0&&(d.unknown===true||d.files.some(S)))l=true}}}}else if(u.type==="function_call"&&typeof u.arguments==="string"){let d;try{d=JSON.
parse(u.arguments)}catch{return f()}if(!p(d))return f();if(h==="exec_command"||h==="shell"||h==="apply_patch"){const c=_(d.workdir);if(c!==null)n.add(c);if(c!==
null&&d.workdir!==void 0)i.add(c);y(B(d),c)}else if(h==="view_image"&&typeof d.path==="string"){const c=k(d.path,a);if(c!==null)r(c);else l=true}else if(h==="wr\
ite_stdin"&&(typeof d.session_id==="number"||typeof d.session_id==="string")){m(t.session(w(String(d.session_id))))}else if(h==="wait"&&(typeof d.cell_id==="num\
ber"||typeof d.cell_id==="string")){m(t.cell(w(String(d.cell_id))))}}return f()}function Bt(e,t){return Z(e,t)?.paths??null}function rt(e,t){if(e.includes(O))return null;
if(t.turn===null)return null;const n=pe(e);if(n===null)return null;const s=new Set([t.turn]);const i=new Set;const l=new Set;for(const r of n){const f=k(r,t.turn);
if(f===null)return null;s.add(f);l.add(f)}const o=$(e);if(o===null)return null;for(const r of o){const f=t.session(r);if(f===void 0||f.unknown===true)return null;
for(const u of f.paths)s.add(u);for(const u of f.files)i.add(u)}if(new Set([...s,...i]).size>z)return null;return v([...s],[...i],[...l])}function we(e){if(!p(e.
payload))return void 0;const t=e.payload.output;if(typeof t==="string")return{header:ke(t),all:t};if(!Array.isArray(t)||t.length===0)return void 0;const n=[];for(const s of t)
if(p(s)&&typeof s.text==="string")n.push(s.text);if(n.length===0)return void 0;return{header:ke(n[0]),all:n.join("\n")}}const ut="\nOutput:\n";function ke(e){const t=e.
indexOf(ut);return t===-1?e:e.slice(0,t)}function P(e,t){const n=[];const s=[];if(e==="exec_command"||e==="write_stdin"){for(const i of t.header.matchAll(/^Process running with session ID (\d+)$/gm))
n.push(w(i[1]))}else if(e==="exec"||e==="wait"){for(const i of t.all.matchAll(/\\?"session_id\\?"\s*:\s*(\d+)/g))n.push(w(i[1]));if(e==="exec")for(const i of t.
header.matchAll(/^Script running with cell ID (\S+)$/gm))s.push(w(i[1]))}return{sessions:n,cells:s}}const xe=4096;const Se=le;const R=64;function D(e){let t=0;for(const n of e.
dirs)t+=Buffer.byteLength(n.dir,"utf8")+Be;return t+re(e.files??[])+re(e.evidence??[])}const ft=e=>e.tomb===true&&e.dirs.length===0&&e.evidence===void 0&&e.files?.
length===1&&S(e.files[0]);const Ae=4096;const b="\0all-unknown";class Oe extends Map{live=0;tombs=0;text=0;collapsed=false;liveOrder=new G;tombOrder=new G;liveTextOrder=new G;tombTextOrder=new G;constructor(t=[]){
super();for(const[n,s]of t)this.put(n,s)}delete(t){const n=this.get(t);if(n!==void 0)this.text-=D(n);this.liveOrder.delete(t);this.tombOrder.delete(t);this.liveTextOrder.
delete(t);this.tombTextOrder.delete(t);return super.delete(t)}put(t,n){const s=this.get(t);if(s!==void 0)this.text-=D(s);if(t!==b){if(s!==void 0){if(s.tomb===true)
this.tombs-=1;else this.live-=1}const i=n.tomb===true;(i?this.liveOrder:this.tombOrder).delete(t);(i?this.tombOrder:this.liveOrder).add(t);(i?this.liveTextOrder:
this.tombTextOrder).delete(t);const l=D(n)>0&&!ft(n);if(l)(i?this.tombTextOrder:this.liveTextOrder).add(t);else(i?this.tombTextOrder:this.liveTextOrder).delete(
t);if(i)this.tombs+=1;else this.live+=1}super.set(t,n);this.text+=D(n)}takeCollapsed(){const t=this.collapsed;this.collapsed=false;return t}fit(t){let n=false;while(this.
text>Se){const s=this.liveTextOrder.oldest()??this.tombTextOrder.oldest();if(s===void 0)break;this.collapse(s,t);n=true}if(n)this.bound(t)}oldestText(){return this.
liveTextOrder.oldest()??this.tombTextOrder.oldest()}collapse(t,n,s=this.get(t)){const i=s?.files?.includes(x)===true||s?.dirs.some(l=>l.dir===x)===true;this.put(
t,{dirs:[],unknownAt:n,tomb:true,files:[i?x:g]});this.collapsed=true}bound(t){while(this.live>xe){const n=this.liveOrder.oldest();if(n===void 0)break;const s=this.
get(n);this.delete(n);this.live-=1;const i=U(s?.files,s?.dirs.filter(l=>l.file===true).map(l=>l.dir));this.put(n,{dirs:[],unknownAt:t,tomb:true,...i===void 0?{}:
{files:i}})}while(this.tombs>Ae)if(this.evictOldestTomb(t)===void 0)break}evictOldestTomb(t){const n=this.tombOrder.oldest();if(n===void 0)return void 0;const s=this.
get(n);this.delete(n);this.tombs-=1;if(this.get(b)===void 0)super.set(b,{dirs:[],unknownAt:t});return[n,s]}}class G{seq=0;at=new Map;queue=[];head=0;add(t){if(this.
at.has(t))return;this.seq+=1;this.at.set(t,this.seq);this.queue.push([t,this.seq]);if(this.queue.length-this.head>4*this.at.size+1024)this.rebuild()}delete(t){this.
at.delete(t)}oldest(){while(this.head<this.queue.length){const[t,n]=this.queue[this.head];if(this.at.get(t)===n)return t;this.head+=1}if(this.queue.length>0){this.
queue=[];this.head=0}return void 0}rebuild(){this.queue=[...this.at].map(([t,n])=>[t,n]);this.head=0}}function Kt(e){const t=xe+Ae+1;if(e.length<=t)return e.map(
([s,i])=>[s,i]);const n=e.filter(([s])=>s!==b).slice(-(t-1));return[...n.map(([s,i])=>[s,i]),[b,{dirs:[],unknownAt:0}]]}function ve(e,t,n){if(e===void 0)return void 0;
const s=e.get(b);if(s?.unknownAt!==void 0&&(n===void 0||s.unknownAt<n))return{paths:[],files:[g],unknown:true};return be(e.get(t),n)}function dt(e,t){if(e===void 0)
return[];const n=e.get(b);if(n?.unknownAt!==void 0&&(t===void 0||n.unknownAt<t))return[{paths:[],files:[g],unknown:true}];const s=[];for(const[i,l]of e){if(i===
b)continue;const o=be(l,t);if(o!==void 0)s.push(o)}return s}function be(e,t){if(e===void 0)return void 0;const n=e.tomb===true||e.unknownAt!==void 0&&(t===void 0||
e.unknownAt<t);if(n){const i=[...new Set([...e.files??[],...e.dirs.filter(o=>o.file===true).map(o=>o.dir)])];const l=e.evidence??[];return i.length>0||l.length>
0?{paths:[],files:i,evidence:l,unknown:true}:void 0}const s=t===void 0?e.dirs:e.dirs.filter(i=>i.at<t);if(s.length===0)return void 0;return{paths:s.map(i=>i.dir).
filter(i=>!S(i)&&!ye(i)),files:s.filter(i=>i.file===true).map(i=>i.dir)}}function U(e,t){const n=[...new Set([...e??[],...t??[]])];if(n.length===0)return void 0;
if(n.length<=R)return n;return[...n.filter(s=>!S(s)).slice(0,R),...new Set([...n.filter(S),g])]}function ee(e,t,n,s){const i=e.get(t);if(i?.tomb===true){const a=U(
i.files,n.files);e.put(t,{...i,...a===void 0?{}:{files:a}});return}if(i!==void 0){e.delete(t);e.live-=1}const l=i===void 0?[]:[...i.dirs];let o=i?.unknownAt;let r=i?.
files;let f=i?.evidence;if(n.paths.length===0){o=o??s;r=U(r,n.files);f=U(f,n.evidence)}else{const a=new Map(l.map((m,d)=>[m.dir,d]));const h=new Set(n.files??[]);
const _=(m,d)=>{const c=a.get(m);if(c!==void 0){if(d&&l[c].file!==true)l[c]={...l[c],file:true};return true}if(l.length>R)return false;a.set(m,l.length);l.push(
d?{dir:m,at:s,file:true}:{dir:m,at:s});return true};const y=new Set(n.paths);for(const m of n.paths)if(!_(m,h.has(m)))break;for(const m of h)if(!y.has(m)&&!_(m,
true))break}if(l.length>R){l.length=R;o=o??s;r=U(r,[...(n.files??[]).filter(S),g])}const u={dirs:l,...o===void 0?{}:{unknownAt:o},...r===void 0?{}:{files:r},...f===
void 0?{}:{evidence:f}};if(D(u)>Se)e.collapse(t,s,u);else e.put(t,u);e.bound(s);e.fit(s)}const at=new Set(["zsh","bash","sh"]);function ct(e){if(!Array.isArray(
e)||e.length!==3)return null;const[t,n,s]=e;const i=typeof t==="string"&&at.has(t.slice(t.lastIndexOf("/")+1))&&(n==="-lc"||n==="-c");return i&&typeof s==="stri\
ng"&&s!==""?s:null}function Ne(e,t){const n=p(e.payload)?e.payload:{};let[s,i]=[null,t];if(e.type==="response_item"&&n.type==="function_call"&&n.name==="exec_co\
mmand"){const l=W(n.arguments);if(!p(l))return null;s=Array.isArray(l.cmd)?l.cmd.join(" "):l.cmd;if(l.workdir!==void 0)i=typeof l.workdir==="string"?k(l.workdir,
t):null}else if(e.type==="event_msg"&&n.type==="item_completed"&&p(n.item)&&n.item.type==="CommandExecution"){return{command:ct(n.item.command),cwd:E(e)??null}}
return typeof s==="string"?{command:s,cwd:i}:null}const zt=e=>M(e)===null&&ue(Ne(e,null)?.command??"");function te(e,t,n){const s=n===void 0?null:Ne(e,t);if(s===
null||M(e)!==null&&!ue(s.command??""))return[];if(s.command===null||s.cwd===null)return[g];const i=n(s.command,s.cwd);if(typeof i==="object")return i.folder===s.
cwd?[]:[ge+i.folder];return[i==="unread"?L:g]}const J={unknown:true};function N(e,t=[],n=[],s=false){if(e.length===0&&t.length===0&&n.length===0&&!s)return J;return{
unknown:true,...e.length>0?{files:e}:{},...t.length>0?{inputFiles:t}:{},...n.length>0?{evidence:n}:{},...s?{overflow:true}:{}}}function pt(e,t){const n=M(e);if(n!==
null)return[...Le(e,E(e)??t.turnFolder(),t.cell),...te(e,E(e)??t.turnFolder(),t.shell)];const s=Y(e);if(s!==null)return kt(s,t);return[...bt(e,E(e)??t.turnFolder()),
...te(e,null,t.shell)]}function ht(e,t){if(t.length===0)return e;return{...e,files:[...new Set([...e.files??[],...t])]}}function Te(e){if(e.type!=="event_msg"||
!p(e.payload)||e.payload.type!=="item_completed")return void 0;const{item:t}=e.payload;if(!p(t)||t.type!=="FileChange")return void 0;if(!p(t.changes))return null;
const n=Object.entries(t.changes).flatMap(([s,i])=>[s,...p(i)&&i.move_path!==void 0&&i.move_path!==null?[i.move_path]:[]]);return n.length>0&&n.every(s=>typeof s===
"string"&&V(s)&&!F(s))?n:null}function Gt(e,t){return ht(mt(e,t),pt(e,t))}function mt(e,t){const n=E(e);const s=M(e);if(s!==null){const f={turn:n===void 0?t.turnFolder():
n,session:t.session,cell:t.cell,...t.sessionPlaces===void 0?{}:{allSessions:t.sessionPlaces}};const u=n===null?null:Z(e,f);const a=u===null?_e(e,f):null;const h=t.
ownCall?.(s);if(h!==void 0){const y=(u??a)?.inputFiles??[];if(h.paths.length===0)return N([...new Set([...h.files??[],...a?.files??[]])],y,a?.evidence??[],a?.overflow===
true);const m=h.files??[];return{dirs:h.paths,...m.length>0?{files:m}:{},...y.length>0?{inputFiles:y}:{}}}if(u===null)return N(a?.files??[],a?.inputFiles??[],a?.
evidence??[],a?.overflow===true);const _=n===void 0||n===null?u.paths:[...new Set([...u.paths,n])];return{dirs:_,...u.files.length>0?{files:u.files}:{},...u.inputFiles.
length>0?{inputFiles:u.inputFiles}:{}}}if(e.type==="session_meta"||e.type==="turn_context")return n!==void 0&&n!==null?{dirs:[n]}:J;const i=Te(e);if(i!==void 0)
return i===null?J:{dirs:i,files:i};const l=Y(e);if(l!==null){const f=t.callFiles(l).filter(a=>!S(a)&&!ye(a));if(n===null)return N(f);if(n!==void 0){const a=[...new Set(
[n,...t.callFolders(l)??[],...f])];return f.length>0?{dirs:a,files:f}:{dirs:a}}const u=t.callFolders(l);if(u===void 0||u.length===0)return N(f);return f.length>
0?{dirs:u,files:f}:{dirs:u}}if(n===null){const f=me(e,null);return N(f===null?[g]:f)}if(n===void 0&&!Q(e))return J;const o=n??t.turnFolder();const r=me(e,o);if(r===
null)return o===null?N([g]):{dirs:[o],files:[g]};if(o===null)return N(r);return r.length>0?{dirs:[o,...r],files:r}:{dirs:[o]}}function Ee(e){let t=0;for(let n=e.
indexOf(O);n!==-1;n=e.indexOf(O,n+O.length))t+=1;return t}function gt(e){if(e.type==="local_shell_call")return p(e.action)?X(e.action):[];if(e.type==="custom_to\
ol_call")return e.name==="apply_patch"&&typeof e.input==="string"?[e.input]:[];if(e.type==="function_call"&&typeof e.arguments==="string"&&(e.name==="exec_comma\
nd"||e.name==="shell"||e.name==="apply_patch")){try{const t=JSON.parse(e.arguments);return p(t)?B(t):[]}catch{return[]}}return[]}function yt(e){if(e.type==="fun\
ction_call"){if(typeof e.arguments!=="string")return true;try{return!p(JSON.parse(e.arguments))}catch{return true}}if(e.type==="custom_tool_call")return typeof e.
input!=="string";if(e.type==="local_shell_call")return!p(e.action);return false}const ne="\0kept:";const Ce="\0kept";const Fe="\0kept?";function _t(e){const t=[];
for(const n of e.matchAll(/\bstore\s*\(\s*/g)){const s=K(e,n.index+n[0].length);t.push(s===null?Fe:ne+w(s.value))}return t.length===0?[]:[Ce,...new Set(t)]}function wt(e,t){
if(!e.includes("load")||!t(Ce))return false;if(t(Fe))return true;for(const n of e.matchAll(/\bload\s*\(\s*/g)){const s=K(e,n.index+n[0].length);if(s===null||t(ne+
w(s.value)))return true}return Ye(e,n=>t(ne+w(n)))}function Ie(e,t,n){const s=p(e.payload)?e.payload:{};const i=e.type==="response_item"&&s.type==="custom_tool_\
call"&&s.name==="exec"&&typeof s.input==="string"?s.input:null;const l=xt(e,t)||i!==null&&wt(i,n);return{reads:l,keeps:l&&i!==null?_t(i):[]}}const Me=e=>t=>e(t)?.
files.includes(x)===true;function Le(e,t,n){if(e.type!=="response_item"||!p(e.payload))return[];const s=e.payload;if(yt(s))return[g];if(Ie(e,t,Me(n)).reads)return[
x];if(s.type==="custom_tool_call"&&s.name==="exec"&&typeof s.input==="string"&&s.input.includes("apply_patch"))return[g];let i=s;if(s.type==="function_call"&&typeof s.
arguments==="string")i={...s,arguments:JSON.parse(s.arguments)};return Ee(JSON.stringify(i)??"")>Ee(gt(s).join("\n"))?[g]:[]}function kt(e,t){const n=[...t.callFiles(
e)];if(t.callFolders(e)===void 0&&t.callsLost?.()===true)n.push(g);return n}function xt(e,t=null){if(e.type!=="response_item"||!p(e.payload))return false;const n=e.
payload;if(typeof n.type!=="string"||!de.has(n.type))return false;const s=Pe.get(e);if(s!==void 0&&s.turn===t)return s.verdict;const i=St(n,t);Pe.set(e,{turn:t,
verdict:i});return i}const Pe=new WeakMap;function St(e,t){const n=o=>o.includes(O);const s=typeof e.name==="string"?e.name:null;if(e.type==="custom_tool_call"){
if(typeof e.input!=="string")return false;if(e.name==="exec")return Ve(e.input)||Je(e.input)||We(e.input,t);return q(e.input,T,T,n,s)}if(e.type==="local_shell_c\
all"){const o=p(e.action)?e.action:null;if(q(e.action,T,T,n,s))return true;if(o===null)return false;const r=typeof o.working_directory==="string"?k(o.working_directory,
t):t;return j({command:o.command},r)}const i=W(e.arguments);if(q(i===void 0?e.arguments:i,T,T,n,s))return true;if(!p(i))return false;const l=typeof i.workdir===
"string"?k(i.workdir,t):t;return j(i,l,s)}function At(e,t=null){if(e.type!=="event_msg"||!p(e.payload))return false;const n=Re.get(e);if(n!==void 0&&n.turn===t)
return n.verdict;const s=Ot(e.payload,t);Re.set(e,{turn:t,verdict:s});return s}const Re=new WeakMap;function Ot(e,t){const n=p(e.item)?e.item:null;const s=p(e.invocation)?
e.invocation:null;const i=p(n?.invocation)?n.invocation:null;const l={command:[e.command,n?.command],arguments:[n?.arguments,s?.arguments,i?.arguments],rest:[e.
invocation,n?.invocation],tool:n?.tool};if(q(l,T,vt))return true;const o=I(n?.cwd)??I(e.cwd);const r=o??t;const f=[];for(const u of[e.command,n?.command]){if(typeof u===
"string")f.push(u);else if(Array.isArray(u)){for(const a of u)if(typeof a==="string")f.push(a)}}if(f.length>0&&j({command:f},r))return true;for(const u of l.arguments){
const a=typeof u==="string"?W(u):u;if(p(a)&&j(a,r))return true}return false}const vt=new Set(["arguments"]);const T=new Set;function W(e){if(typeof e!=="string")
return void 0;try{return JSON.parse(e)}catch{return void 0}}function bt(e,t=null){if(At(e,t))return[x];if(e.type==="session_meta"||e.type==="turn_context"||Q(e)||
Array.isArray(Te(e)))return[];return(JSON.stringify(e)??"").includes(O)?[g]:[]}function Nt(e,t){if(e.files?.includes(L)!==true)return e;const{files:n,...s}=e;const i=[
...new Set(n.flatMap(l=>l!==L?[l]:t?[]:[g]))];return{...s,...i.length===0?{}:{files:i}}}const De={tool:"",paths:[]};const se={tool:"",paths:[],files:[g]};const Tt={
tool:"",paths:[],files:[x]};function Et(e,t){const n=t?.files?.includes(x)===true?[x]:[];return{...e,files:[...new Set([...e.files??[],...n,g])],named:true}}function Ct(e){
return(e.files?.length??0)>0||(e.evidence?.length??0)>0||e.named===true}function Ue(e,t){return{sessions:[...new Set([...e.sessions,...t.sessions])],cells:[...new Set(
[...e.cells,...t.cells])]}}class je{known;bounds;seen;shell;turn;sessions;cells;open=new Map;closed=new Map;dropped=new Set;droppedNamed=new Set;droppedNamedAll=false;constructor(t,n,s,i=()=>false,l){
this.known=n;this.bounds=s;this.seen=i;this.shell=l;this.turn=t.turn;this.sessions=new Oe(t.sessions);this.cells=new Oe(t.cells);for(const[o,r]of t.openCalls??[])
this.open.set(o,r)}clone(){const t=new je({turn:this.turn,sessions:this.sessions,cells:this.cells,openCalls:this.open},this.known,this.bounds,this.seen,this.shell);
for(const[n,s]of this.closed)t.closed.set(n,s);for(const n of this.dropped)t.dropped.add(n);for(const n of this.droppedNamed)t.droppedNamed.add(n);t.droppedNamedAll=
this.droppedNamedAll;return t}settleCommit(t,n){for(const s of[this.open,this.closed]){const i=s.get(t);if(i?.files?.includes(L)===true)s.set(t,Nt(i,n))}}callInfo(t){
if(this.droppedNamed.has(t)||this.droppedNamedAll&&this.dropped.has(t))return se;if(this.dropped.has(t))return void 0;const n=this.open.get(t)??this.closed.get(
t)??this.known(t);return n===void 0&&this.droppedNamedAll?se:n}evict(t,n){if(n!==void 0&&Ct(n)){this.droppedNamed.add(t);if(this.droppedNamed.size>this.bounds.dropped)
this.droppedNamed.delete(this.droppedNamed.values().next().value)}this.dropped.add(t);if(this.dropped.size>this.bounds.dropped){this.dropped.delete(this.dropped.
values().next().value);this.droppedNamedAll=true}}repeated(t){return this.open.has(t)||this.closed.has(t)||this.dropped.has(t)||this.droppedNamed.has(t)||this.seen(
t)}register(t,n){this.dropped.delete(t);this.droppedNamed.delete(t);this.closed.delete(t);this.open.delete(t);this.open.set(t,n);if(this.open.size>this.bounds.open){
const s=this.open.keys().next().value;const i=this.open.get(s);this.open.delete(s);this.evict(s,i)}}close(t){const n=this.callInfo(t);if(n===void 0)return void 0;
if(this.open.delete(t)){this.closed.set(t,n);if(this.closed.size>this.bounds.closed){const s=this.closed.keys().next().value;const i=this.closed.get(s);this.closed.
delete(s);this.evict(s,i)}}return n}step(t,n=0){const s=$e(t);if(s!==void 0){this.turn=s;return{turnChange:s,unknown:s===null}}const i=E(t);const l=M(t);if(l!==
null){const r={turn:i===void 0?this.turn:i,session:A=>ve(this.sessions,A),cell:A=>ve(this.cells,A),allSessions:()=>dt(this.sessions)};const f=i===null?null:Z(t,
r);const u=f===null?_e(t,r):null;const a=Ze(t)??"";const h=f===null?[]:i===void 0||i===null?f.paths:[...new Set([...f.paths,i])];const _=[...new Set([...f!==null?
f.files:u?.files??[],...Le(t,r.turn,r.cell),...te(t,r.turn,this.shell)])];const y=_.length>0?_:void 0;const m=u!==null&&u.evidence.length>0?u.evidence:void 0;const d={
tool:a,paths:h,...y===void 0?{}:{files:y},...m===void 0?{}:{evidence:m}};const c=this.repeated(l)?Et(d,this.callInfo(l)):d;this.register(l,c);for(const A of Ie(
t,r.turn,Me(r.cell)).keeps)ee(this.cells,A,Tt,n);return{open:{id:l,tool:a,paths:h,...c.files===void 0?{}:{files:[...c.files]},...m===void 0?{}:{evidence:m},...u?.
overflow===true?{overflow:true}:{}},unknown:f===null}}const o=Y(t);if(o!==null){const r=this.close(o);const f=r??De;const u=we(t);if(u!==void 0){const m=f===De||
f===se||(f.files??[]).some(S);const d=m?Ue(P("exec_command",u),P("exec",u)):P(f.tool,u);for(const c of d.sessions)ee(this.sessions,c,f,n);for(const c of d.cells)
ee(this.cells,c,f,n)}const a=this.sessions.takeCollapsed();const h=this.cells.takeCollapsed();const _=a||h;const y=_?{collapsed:true}:{};if(r===void 0)return{close:o,
unknown:true,...y};return{close:o,unknown:i===null?true:i!==void 0?false:f.paths.length===0,...y}}if(i===null||t.type==="session_meta"||t.type==="turn_context")
return{unknown:true};if(i!==void 0)return{unknown:false};return{unknown:this.turn===null||!Q(t)}}}export{b as ALL_UNKNOWN,ge as COMMIT_IN,L as COMMIT_UNREAD,x as CONVERSATION_FILE,je as CodexTracker,se as DROPPED_CALL,Se as ID_MAP_BUDGET_BYTES,Oe as IdMap,R as MAX_ID_FOLDERS,
xe as MAX_ID_MAP,Ae as MAX_ID_TOMBS,g as UNJUDGED_FILE,Kt as boundedIdEntries,Bt as callFolders,M as callIdOf,Ct as carriesNames,xt as codexCallNamesConversationFolder,
Ie as codexCallReadsConversation,At as codexEventNamesConversationFolder,Ut as codexPollsOf,jt as codexStartedBy,Ne as commandOf,zt as endsCommit,Te as fileChangePaths,
I as folderFromValue,P as learnFromOutput,be as lookupId,ve as lookupIn,Y as outputIdOf,we as outputTextOf,Dt as ownFoldersOf,Z as placeCall,dt as placesIn,Et as poisonRepeated,
_e as readableOf,Gt as recordFolders,Nt as settledCommit,Q as takesTurnFolder,qt as unionDirs};
