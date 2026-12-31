import{isAbsolute as V}from"node:path";import{CALL_LOG_BUDGET_BYTES as re,DIR_OVERHEAD_BYTES as Be,boundedId as w,boundedName as Ke,bytesOf as ue,storedBytes as fe}from"./bounded_id.js";
import{MAX_PATH_BYTES as ze,joinRaw as We,pathTooLong as I}from"./physical_path.js";import{callReachesConversationFolder as j,inputNamesConversationFolder as q,
programNamesConversationFolder as Ge,programReachesConversationFolder as Je,programResumesSession as Ve,programStrings as Ye}from"./conversation_files.js";import{
fileURLToPath as He}from"node:url";import{invokesGitCommit as Y}from"./commit_command.js";const Xe=3*ze+16;function M(e){if(typeof e!=="string"||e==="")return null;
if(e.startsWith("file://")){if(e.length>Xe)return null;try{const t=He(e);return I(t)?null:t}catch{return null}}return I(e)||!V(e)?null:e}const p=e=>e!==null&&typeof e===
"object"&&!Array.isArray(e);function $e(e){if(e.type!=="session_meta"&&e.type!=="turn_context")return void 0;if(!p(e.payload)||e.payload.cwd===void 0)return void 0;
return M(e.payload.cwd)}function de(e){if(!p(e.payload))return[];const t=e.payload;return[t.cwd,p(t.item)?t.item.cwd:void 0,p(t.thread_settings)?t.thread_settings.
cwd:void 0]}function E(e){let t;for(const n of de(e)){if(n===void 0)continue;const s=M(n);if(s===null)return null;t=t===void 0?s:t}return t}function Ut(e){const t=[];
for(const n of de(e)){if(n===void 0)continue;const s=M(n);if(s!==null&&!t.includes(s))t.push(s)}return t}const ae=new Set(["function_call","custom_tool_call","l\
ocal_shell_call"]);const Qe=new Set(["function_call_output","custom_tool_call_output","local_shell_call_output"]);function C(e){if(e.type!=="response_item"||!p(
e.payload))return null;const t=e.payload;return typeof t.type==="string"&&ae.has(t.type)&&typeof t.call_id==="string"?w(t.call_id):null}function H(e){if(e.type!==
"response_item"||!p(e.payload))return null;const t=e.payload;return typeof t.type==="string"&&Qe.has(t.type)&&typeof t.call_id==="string"?w(t.call_id):null}function Ze(e){
if(e.type!=="response_item"||!p(e.payload))return null;const t=e.payload;if(t.type==="local_shell_call")return"local_shell_call";return typeof t.name==="string"?
Ke(t.name):""}const O="*** Begin Patch";const et=/^(?:[^\S\n\r\u2028\u2029]|\u0085)*\*\*\* (?:Add|Update|Delete) File: ([^\n]+)$/gm;const tt=/^(?:[^\S\n\r\u2028\u2029]|\u0085)*\*\*\* Move to: ([^\n]+)$/gm;
function nt(e){return e!=="\uFEFF"&&(e==="\x85"||/\s/.test(e))}function ce(e){let t=e.length;while(t>0&&nt(e[t-1]))t-=1;return t===e.length?e:e.slice(0,t)}function pe(e){
const t=[];for(const n of e.matchAll(et))t.push(ce(n[1]));for(const n of e.matchAll(tt))t.push(ce(n[1]));return t}function k(e,t){if(I(e))return null;if(V(e))return e;
if(t===null)return null;const n=We(t,e);return I(n)?null:n}function X(e,t){const n=[];for(const s of pe(e)){const l=s===""?null:k(s,t);if(l===null)return null;n.
push(l)}return n}function B(e){const t=[];for(const n of Object.values(e)){if(typeof n==="string"&&n.includes(O))t.push(n);else if(Array.isArray(n)){for(const s of n)
if(typeof s==="string"&&s.includes(O))t.push(s)}}return t}function $(e){return B({command:e.command})}function K(e,t){const n=e[t];if(n!=='"'&&n!=="'")return null;
let s=t+1;while(s<e.length){const r=e[s];if(r==="\\"){if(n==="'")return null;s+=2;continue}if(r===n)break;if(r==="\n")return null;s+=1}if(s>=e.length)return null;
const l=e.slice(t,s+1);let i;if(n==='"'){try{i=JSON.parse(l)}catch{return null}}else{i=l.slice(1,-1)}let o=s+1;while(o<e.length&&(e[o]===" "||e[o]==="	"||e[o]===
"\n"||e[o]==="\r"))o+=1;if(e[o]!==","&&e[o]!=="}"&&e[o]!==")")return null;return{value:i,end:o}}function he(e){const t=(e.match(/workdir/g)??[]).length;const n=[];
let s=0;for(const l of e.matchAll(/["']?workdir["']?\s*:\s*/g)){const i=K(e,(l.index??0)+l[0].length);if(i===null)return null;n.push(i.value);s+=1}return s===t?
n:null}function Q(e){const t=(e.match(/session_id/g)??[]).length;const n=[];for(const s of e.matchAll(/["']?session_id["']?\s*:\s*(\d+)/g)){let l=(s.index??0)+s[0].
length;while(l<e.length&&(e[l]===" "||e[l]==="	"||e[l]==="\n"||e[l]==="\r"))l+=1;if(e[l]!==","&&e[l]!=="}"&&e[l]!==")")return null;n.push(w(s[1]))}return n.length===
t?n:null}function st(e){const t=[];for(const n of e.matchAll(/["']?workdir["']?\s*:\s*/g)){const s=K(e,(n.index??0)+n[0].length);if(s!==null)t.push(s.value)}return t}
function jt(e){if(e.type!=="response_item"||!p(e.payload))return null;const t=e.payload;if(t.type==="custom_tool_call"&&t.name==="exec"&&typeof t.input==="strin\
g"){if(!t.input.includes("session_id"))return null;return{sessions:me(t.input),cells:[],anySession:Q(t.input)===null}}if(t.type!=="function_call"||t.name!=="wri\
te_stdin"&&t.name!=="wait")return null;const n=J(t.arguments);if(!p(n))return{sessions:[],cells:[],anySession:true};const s=t.name==="write_stdin"?n.session_id:
n.cell_id;const l=typeof s==="number"||typeof s==="string"?[w(String(s))]:[];return t.name==="write_stdin"?{sessions:l,cells:[],anySession:l.length===0}:{sessions:[],
cells:l,anySession:l.length===0}}function qt(e){const t=ke(e);return t===void 0?{sessions:[],cells:[]}:Ue(P("exec_command",t),P("exec",t))}function me(e){const t=[];
for(const n of e.matchAll(/["']?session_id["']?\s*:\s*(\d+)/g)){let s=(n.index??0)+n[0].length;while(s<e.length&&(e[s]===" "||e[s]==="	"||e[s]==="\n"||e[s]==="\r"))
s+=1;if(e[s]===","||e[s]==="}"||e[s]===")")t.push(w(n[1]))}return t}function lt(e,t){const n=[];let s=false;for(const l of pe(e)){const i=l===""?null:k(l,t);if(i!==
null)n.push(i);else s=true}return{files:n,skipped:s}}function Bt(e,t){if(e.length===0||t.length===0)return[];return[...new Set([...e,...t])]}const it=new Set(["\
Reasoning","UserMessage","AgentMessage","EnteredReviewMode","ExitedReviewMode","Extension"]);const ot=new Set(["agent_message","user_message","token_count","tas\
k_started","task_complete","thread_settings_applied","exited_review_mode"]);function Z(e){const t=e.type;if(t===void 0)return typeof e.id==="string"&&typeof e.thread_name===
"string"&&typeof e.updated_at==="string";if(t==="token_usage_record"||t==="world_state")return true;if(!p(e.payload))return false;const n=e.payload;if(t==="resp\
onse_item")return n.type==="message"||n.type==="reasoning"||n.type==="additional_tools"||n.type==="configuration_update";if(t!=="event_msg")return false;if(typeof n.
type!=="string")return false;if(ot.has(n.type)||n.type==="entered_review_mode")return true;return n.type==="item_completed"&&p(n.item)&&typeof n.item.type==="st\
ring"&&it.has(n.item.type)}function ge(e,t){if(!p(e.payload))return[];const n=e.payload;const s=n.type==="exited_review_mode"||n.type==="item_completed"&&p(n.item)&&
n.item.type==="ExitedReviewMode";if(!s)return[];const l=new Set;let i=false;const o=(r,f)=>{if(i||r===null||typeof r!=="object")return;if(f>24){i=true;return}if(Array.
isArray(r)){for(const u of r)o(u,f+1);return}for(const[u,a]of Object.entries(r)){if(u==="absolute_file_path"&&typeof a==="string"&&a!==""){const h=k(a,t);if(h===
null){i=true;return}if(!l.has(h)&&l.size>=4096){i=true;return}l.add(h)}else{o(a,f+1)}}};o(n,0);return i?null:[...l]}const g="\0unplaced";const x="\0unjudged";const S=e=>e===
g||e===x;const ye="\0commit-in:";const L="\0commit-unread";const _e=e=>e===L||e.startsWith(ye);const v=(e,t=[],n=[])=>ue(e)+ue(t)>re?null:{paths:e,files:t,inputFiles:n};
const z=4096;function ee(e,t){if(e.type!=="response_item"||!p(e.payload))return null;const n=e.payload;const s=t.turn;if(n.type==="local_shell_call"){const o=p(
n.action)?n.action:null;const r=o===null?void 0:o.working_directory;let f=s;if(r!==void 0)f=typeof r==="string"?k(r,s):null;if(f===null)return null;const u=[];for(const h of o===
null?[]:$(o)){const _=X(h,f);if(_===null)return null;for(const y of _)u.push(y)}const a=[...new Set(u)];if(a.length>z)return null;return v([...new Set([f,...a])],
a,r!==void 0?[f]:[])}const l=typeof n.name==="string"?n.name:"";if(n.type==="custom_tool_call"){if(typeof n.input!=="string")return null;if(l==="apply_patch"){const o=X(
n.input,s);if(o===null)return null;const r=[...new Set(o)];if(r.length>z)return null;return r.length>0?v([...r],r):s===null?null:v([s])}if(l==="exec")return rt(
n.input,t);return null}if(n.type!=="function_call"||typeof n.arguments!=="string")return null;let i;try{i=JSON.parse(n.arguments)}catch{return null}if(!p(i))return null;
switch(l){case"exec_command":case"shell":case"apply_patch":{let o=s;if(i.workdir!==void 0){if(typeof i.workdir!=="string")return null;o=k(i.workdir,s)}if(o===null)
return null;const r=[];for(const u of B(i)){const a=X(u,o);if(a===null)return null;for(const h of a)r.push(h)}const f=[...new Set(r)];if(f.length>z)return null;
return v([...new Set([o,...f])],f,i.workdir!==void 0?[o]:[])}case"write_stdin":{const o=i.session_id;if(typeof o!=="number"&&typeof o!=="string")return null;const r=t.
session(w(String(o)));return r===void 0||r.unknown===true?null:v([...r.paths],[...r.files])}case"wait":{const o=i.cell_id;if(typeof o!=="number"&&typeof o!=="st\
ring")return null;const r=t.cell(w(String(o)));return r===void 0||r.unknown===true?null:v([...r.paths],[...r.files])}case"view_image":{if(typeof i.path!=="strin\
g")return null;const o=k(i.path,s);return o===null?null:v([o],[o])}case"update_plan":return s===null?null:v([s]);default:return null}}const F=64;function we(e,t){
const n=new Set;const s=new Set;const l=new Set;let i=false;let o=false;const r=d=>{s.add(d);n.add(d)};const f=()=>{const d=n.size>F||s.size>F||l.size>F;const c=[
...[...s].filter(A=>!S(A)).slice(0,F),...[...s].filter(S)];if((d||i)&&!s.has(g))c.push(g);return{evidence:[...n].slice(0,F),files:c,inputFiles:[...l].slice(0,F),
...d||o?{overflow:true}:{}}};if(e.type!=="response_item"||!p(e.payload))return f();const u=e.payload;const a=t.turn;const h=typeof u.name==="string"?u.name:"";const _=d=>{
if(d===void 0)return a;if(typeof d!=="string"){o=true;return null}const c=k(d,a);if(c===null)i=true;return c};const y=(d,c)=>{for(const A of d){const oe=lt(A,c);
for(const qe of oe.files)r(qe);if(oe.skipped)i=true}};const m=d=>{if(d===void 0)return;for(const c of d.paths)n.add(c);for(const c of d.evidence??[])n.add(c);for(const c of d.
files)s.add(c)};if(u.type==="local_shell_call"){const d=p(u.action)?u.action:null;const c=_(d===null?void 0:d.working_directory);if(c!==null)n.add(c);if(c!==null&&
d!==null&&d.working_directory!==void 0)l.add(c);y(d===null?[]:$(d),c)}else if(u.type==="custom_tool_call"&&typeof u.input==="string"){if(h==="apply_patch"){y([u.
input],a)}else if(h==="exec"){if(a!==null)n.add(a);if(u.input.includes(O))y([u.input],a);if(he(u.input)===null)o=true;for(const d of st(u.input)){const c=k(d,a);
if(c!==null){n.add(c);l.add(c)}else{i=true}}for(const d of me(u.input))m(t.session(d));if(Q(u.input)===null){for(const d of t.allSessions?.()??[]){for(const c of d.
files)s.add(c);if(d.files.length>0&&(d.unknown===true||d.files.some(S)))i=true}}}}else if(u.type==="function_call"&&typeof u.arguments==="string"){let d;try{d=JSON.
parse(u.arguments)}catch{return f()}if(!p(d))return f();if(h==="exec_command"||h==="shell"||h==="apply_patch"){const c=_(d.workdir);if(c!==null)n.add(c);if(c!==
null&&d.workdir!==void 0)l.add(c);y(B(d),c)}else if(h==="view_image"&&typeof d.path==="string"){const c=k(d.path,a);if(c!==null)r(c);else i=true}else if(h==="wr\
ite_stdin"&&(typeof d.session_id==="number"||typeof d.session_id==="string")){m(t.session(w(String(d.session_id))))}else if(h==="wait"&&(typeof d.cell_id==="num\
ber"||typeof d.cell_id==="string")){m(t.cell(w(String(d.cell_id))))}}return f()}function Kt(e,t){return ee(e,t)?.paths??null}function rt(e,t){if(e.includes(O))return null;
if(t.turn===null)return null;const n=he(e);if(n===null)return null;const s=new Set([t.turn]);const l=new Set;const i=new Set;for(const r of n){const f=k(r,t.turn);
if(f===null)return null;s.add(f);i.add(f)}const o=Q(e);if(o===null)return null;for(const r of o){const f=t.session(r);if(f===void 0||f.unknown===true)return null;
for(const u of f.paths)s.add(u);for(const u of f.files)l.add(u)}if(new Set([...s,...l]).size>z)return null;return v([...s],[...l],[...i])}function ke(e){if(!p(e.
payload))return void 0;const t=e.payload.output;if(typeof t==="string")return{header:xe(t),all:t};if(!Array.isArray(t)||t.length===0)return void 0;const n=[];for(const s of t)
if(p(s)&&typeof s.text==="string")n.push(s.text);if(n.length===0)return void 0;return{header:xe(n[0]),all:n.join("\n")}}const ut="\nOutput:\n";function xe(e){const t=e.
indexOf(ut);return t===-1?e:e.slice(0,t)}function P(e,t){const n=[];const s=[];if(e==="exec_command"||e==="write_stdin"){for(const l of t.header.matchAll(/^Process running with session ID (\d+)$/gm))
n.push(w(l[1]))}else if(e==="exec"||e==="wait"){for(const l of t.all.matchAll(/\\?"session_id\\?"\s*:\s*(\d+)/g))n.push(w(l[1]));if(e==="exec")for(const l of t.
header.matchAll(/^Script running with cell ID (\S+)$/gm))s.push(w(l[1]))}return{sessions:n,cells:s}}const Se=4096;const Ae=re;const R=64;function D(e){let t=0;for(const n of e.
dirs)t+=Buffer.byteLength(n.dir,"utf8")+Be;return t+fe(e.files??[])+fe(e.evidence??[])}const ft=e=>e.tomb===true&&e.dirs.length===0&&e.evidence===void 0&&e.files?.
length===1&&S(e.files[0]);const Oe=4096;const b="\0all-unknown";class ve extends Map{live=0;tombs=0;text=0;collapsed=false;liveOrder=new W;tombOrder=new W;liveTextOrder=new W;tombTextOrder=new W;constructor(t=[]){
super();for(const[n,s]of t)this.put(n,s)}delete(t){const n=this.get(t);if(n!==void 0)this.text-=D(n);this.liveOrder.delete(t);this.tombOrder.delete(t);this.liveTextOrder.
delete(t);this.tombTextOrder.delete(t);return super.delete(t)}put(t,n){const s=this.get(t);if(s!==void 0)this.text-=D(s);if(t!==b){if(s!==void 0){if(s.tomb===true)
this.tombs-=1;else this.live-=1}const l=n.tomb===true;(l?this.liveOrder:this.tombOrder).delete(t);(l?this.tombOrder:this.liveOrder).add(t);(l?this.liveTextOrder:
this.tombTextOrder).delete(t);const i=D(n)>0&&!ft(n);if(i)(l?this.tombTextOrder:this.liveTextOrder).add(t);else(l?this.tombTextOrder:this.liveTextOrder).delete(
t);if(l)this.tombs+=1;else this.live+=1}super.set(t,n);this.text+=D(n)}takeCollapsed(){const t=this.collapsed;this.collapsed=false;return t}fit(t){let n=false;while(this.
text>Ae){const s=this.liveTextOrder.oldest()??this.tombTextOrder.oldest();if(s===void 0)break;this.collapse(s,t);n=true}if(n)this.bound(t)}oldestText(){return this.
liveTextOrder.oldest()??this.tombTextOrder.oldest()}collapse(t,n,s=this.get(t)){const l=s?.files?.includes(x)===true||s?.dirs.some(i=>i.dir===x)===true;this.put(
t,{dirs:[],unknownAt:n,tomb:true,files:[l?x:g]});this.collapsed=true}bound(t){while(this.live>Se){const n=this.liveOrder.oldest();if(n===void 0)break;const s=this.
get(n);this.delete(n);this.live-=1;const l=U(s?.files,s?.dirs.filter(i=>i.file===true).map(i=>i.dir));this.put(n,{dirs:[],unknownAt:t,tomb:true,...l===void 0?{}:
{files:l}})}while(this.tombs>Oe)if(this.evictOldestTomb(t)===void 0)break}evictOldestTomb(t){const n=this.tombOrder.oldest();if(n===void 0)return void 0;const s=this.
get(n);this.delete(n);this.tombs-=1;if(this.get(b)===void 0)super.set(b,{dirs:[],unknownAt:t});return[n,s]}}class W{seq=0;at=new Map;queue=[];head=0;add(t){if(this.
at.has(t))return;this.seq+=1;this.at.set(t,this.seq);this.queue.push([t,this.seq]);if(this.queue.length-this.head>4*this.at.size+1024)this.rebuild()}delete(t){this.
at.delete(t)}oldest(){while(this.head<this.queue.length){const[t,n]=this.queue[this.head];if(this.at.get(t)===n)return t;this.head+=1}if(this.queue.length>0){this.
queue=[];this.head=0}return void 0}rebuild(){this.queue=[...this.at].map(([t,n])=>[t,n]);this.head=0}}function zt(e){const t=Se+Oe+1;if(e.length<=t)return e.map(
([s,l])=>[s,l]);const n=e.filter(([s])=>s!==b).slice(-(t-1));return[...n.map(([s,l])=>[s,l]),[b,{dirs:[],unknownAt:0}]]}function be(e,t,n){if(e===void 0)return void 0;
const s=e.get(b);if(s?.unknownAt!==void 0&&(n===void 0||s.unknownAt<n))return{paths:[],files:[g],unknown:true};return Ne(e.get(t),n)}function dt(e,t){if(e===void 0)
return[];const n=e.get(b);if(n?.unknownAt!==void 0&&(t===void 0||n.unknownAt<t))return[{paths:[],files:[g],unknown:true}];const s=[];for(const[l,i]of e){if(l===
b)continue;const o=Ne(i,t);if(o!==void 0)s.push(o)}return s}function Ne(e,t){if(e===void 0)return void 0;const n=e.tomb===true||e.unknownAt!==void 0&&(t===void 0||
e.unknownAt<t);if(n){const l=[...new Set([...e.files??[],...e.dirs.filter(o=>o.file===true).map(o=>o.dir)])];const i=e.evidence??[];return l.length>0||i.length>
0?{paths:[],files:l,evidence:i,unknown:true}:void 0}const s=t===void 0?e.dirs:e.dirs.filter(l=>l.at<t);if(s.length===0)return void 0;return{paths:s.map(l=>l.dir).
filter(l=>!S(l)&&!_e(l)),files:s.filter(l=>l.file===true).map(l=>l.dir)}}function U(e,t){const n=[...new Set([...e??[],...t??[]])];if(n.length===0)return void 0;
if(n.length<=R)return n;return[...n.filter(s=>!S(s)).slice(0,R),...new Set([...n.filter(S),g])]}function te(e,t,n,s){const l=e.get(t);if(l?.tomb===true){const a=U(
l.files,n.files);e.put(t,{...l,...a===void 0?{}:{files:a}});return}if(l!==void 0){e.delete(t);e.live-=1}const i=l===void 0?[]:[...l.dirs];let o=l?.unknownAt;let r=l?.
files;let f=l?.evidence;if(n.paths.length===0){o=o??s;r=U(r,n.files);f=U(f,n.evidence)}else{const a=new Map(i.map((m,d)=>[m.dir,d]));const h=new Set(n.files??[]);
const _=(m,d)=>{const c=a.get(m);if(c!==void 0){if(d&&i[c].file!==true)i[c]={...i[c],file:true};return true}if(i.length>R)return false;a.set(m,i.length);i.push(
d?{dir:m,at:s,file:true}:{dir:m,at:s});return true};const y=new Set(n.paths);for(const m of n.paths)if(!_(m,h.has(m)))break;for(const m of h)if(!y.has(m)&&!_(m,
true))break}if(i.length>R){i.length=R;o=o??s;r=U(r,[...(n.files??[]).filter(S),g])}const u={dirs:i,...o===void 0?{}:{unknownAt:o},...r===void 0?{}:{files:r},...f===
void 0?{}:{evidence:f}};if(D(u)>Ae)e.collapse(t,s,u);else e.put(t,u);e.bound(s);e.fit(s)}const at=new Set(["zsh","bash","sh"]);function ct(e){if(!Array.isArray(
e)||e.length!==3)return null;const[t,n,s]=e;const l=typeof t==="string"&&at.has(t.slice(t.lastIndexOf("/")+1))&&(n==="-lc"||n==="-c");return l&&typeof s==="stri\
ng"&&s!==""?s:null}function ne(e,t){const n=p(e.payload)?e.payload:{};let[s,l]=[null,t];if(e.type==="response_item"&&n.type==="function_call"&&n.name==="exec_co\
mmand"){const i=J(n.arguments);if(!p(i))return null;s=Array.isArray(i.cmd)?i.cmd.join(" "):i.cmd;if(i.workdir!==void 0)l=typeof i.workdir==="string"?k(i.workdir,
t):null}else if(e.type==="event_msg"&&n.type==="item_completed"&&p(n.item)&&n.item.type==="CommandExecution"){return{command:ct(n.item.command),cwd:E(e)??null}}
return typeof s==="string"?{command:s,cwd:l}:null}const Wt=e=>C(e)===null&&Y(ne(e,null)?.command??"");function pt(e,t,n){const s=n===void 0||C(e)===null?null:ne(
e,t);return s!==null&&s.command!==null&&s.cwd!==null&&Y(s.command)&&typeof n(s.command,s.cwd)==="object"}function se(e,t,n){const s=n===void 0?null:ne(e,t);if(s===
null||C(e)!==null&&!Y(s.command??""))return[];if(s.command===null||s.cwd===null)return[g];const l=n(s.command,s.cwd);if(typeof l==="object")return l.folder===s.
cwd?[]:[ye+l.folder];return[l==="unread"?L:g]}const G={unknown:true};function N(e,t=[],n=[],s=false){if(e.length===0&&t.length===0&&n.length===0&&!s)return G;return{
unknown:true,...e.length>0?{files:e}:{},...t.length>0?{inputFiles:t}:{},...n.length>0?{evidence:n}:{},...s?{overflow:true}:{}}}function ht(e,t){const n=C(e);if(n!==
null)return[...Le(e,E(e)??t.turnFolder(),t.cell),...se(e,E(e)??t.turnFolder(),t.shell)];const s=H(e);if(s!==null)return xt(s,t);return[...Nt(e,E(e)??t.turnFolder()),
...se(e,null,t.shell)]}function mt(e,t){if(t.length===0)return e;return{...e,files:[...new Set([...e.files??[],...t])]}}function Te(e){if(e.type!=="event_msg"||
!p(e.payload)||e.payload.type!=="item_completed")return void 0;const{item:t}=e.payload;if(!p(t)||t.type!=="FileChange")return void 0;if(!p(t.changes))return null;
const n=Object.entries(t.changes).flatMap(([s,l])=>[s,...p(l)&&l.move_path!==void 0&&l.move_path!==null?[l.move_path]:[]]);return n.length>0&&n.every(s=>typeof s===
"string"&&V(s)&&!I(s))?n:null}function Gt(e,t){return mt(gt(e,t),ht(e,t))}function gt(e,t){const n=E(e);const s=C(e);if(s!==null){const f={turn:n===void 0?t.turnFolder():
n,session:t.session,cell:t.cell,...t.sessionPlaces===void 0?{}:{allSessions:t.sessionPlaces}};const u=n===null?null:ee(e,f);const a=u===null?we(e,f):null;const h=t.
ownCall?.(s);if(h!==void 0){const y=(u??a)?.inputFiles??[];if(h.paths.length===0)return N([...new Set([...h.files??[],...a?.files??[]])],y,a?.evidence??[],a?.overflow===
true);const m=h.files??[];return{dirs:h.paths,...m.length>0?{files:m}:{},...y.length>0?{inputFiles:y}:{}}}if(u===null)return N(a?.files??[],a?.inputFiles??[],a?.
evidence??[],a?.overflow===true);const _=n===void 0||n===null?u.paths:[...new Set([...u.paths,n])];return{dirs:_,...u.files.length>0?{files:u.files}:{},...u.inputFiles.
length>0?{inputFiles:u.inputFiles}:{}}}if(e.type==="session_meta"||e.type==="turn_context")return n!==void 0&&n!==null?{dirs:[n]}:G;const l=Te(e);if(l!==void 0)
return l===null?G:{dirs:l,files:l};const i=H(e);if(i!==null){const f=t.callFiles(i).filter(a=>!S(a)&&!_e(a));if(n===null)return N(f);if(n!==void 0){const a=[...new Set(
[n,...t.callFolders(i)??[],...f])];return f.length>0?{dirs:a,files:f}:{dirs:a}}const u=t.callFolders(i);if(u===void 0||u.length===0)return N(f);return f.length>
0?{dirs:u,files:f}:{dirs:u}}if(n===null){const f=ge(e,null);return N(f===null?[g]:f)}if(n===void 0&&!Z(e))return G;const o=n??t.turnFolder();const r=ge(e,o);if(r===
null)return o===null?N([g]):{dirs:[o],files:[g]};if(o===null)return N(r);return r.length>0?{dirs:[o,...r],files:r}:{dirs:[o]}}function Ee(e){let t=0;for(let n=e.
indexOf(O);n!==-1;n=e.indexOf(O,n+O.length))t+=1;return t}function yt(e){if(e.type==="local_shell_call")return p(e.action)?$(e.action):[];if(e.type==="custom_to\
ol_call")return e.name==="apply_patch"&&typeof e.input==="string"?[e.input]:[];if(e.type==="function_call"&&typeof e.arguments==="string"&&(e.name==="exec_comma\
nd"||e.name==="shell"||e.name==="apply_patch")){try{const t=JSON.parse(e.arguments);return p(t)?B(t):[]}catch{return[]}}return[]}function _t(e){if(e.type==="fun\
ction_call"){if(typeof e.arguments!=="string")return true;try{return!p(JSON.parse(e.arguments))}catch{return true}}if(e.type==="custom_tool_call")return typeof e.
input!=="string";if(e.type==="local_shell_call")return!p(e.action);return false}const le="\0kept:";const Ce="\0kept";const Fe="\0kept?";function wt(e){const t=[];
for(const n of e.matchAll(/\bstore\s*\(\s*/g)){const s=K(e,n.index+n[0].length);t.push(s===null?Fe:le+w(s.value))}return t.length===0?[]:[Ce,...new Set(t)]}function kt(e,t){
if(!e.includes("load")||!t(Ce))return false;if(t(Fe))return true;for(const n of e.matchAll(/\bload\s*\(\s*/g)){const s=K(e,n.index+n[0].length);if(s===null||t(le+
w(s.value)))return true}return Ye(e,n=>t(le+w(n)))}function Ie(e,t,n){const s=p(e.payload)?e.payload:{};const l=e.type==="response_item"&&s.type==="custom_tool_\
call"&&s.name==="exec"&&typeof s.input==="string"?s.input:null;const i=St(e,t)||l!==null&&kt(l,n);return{reads:i,keeps:i&&l!==null?wt(l):[]}}const Me=e=>t=>e(t)?.
files.includes(x)===true;function Le(e,t,n){if(e.type!=="response_item"||!p(e.payload))return[];const s=e.payload;if(_t(s))return[g];if(Ie(e,t,Me(n)).reads)return[
x];if(s.type==="custom_tool_call"&&s.name==="exec"&&typeof s.input==="string"&&s.input.includes("apply_patch"))return[g];let l=s;if(s.type==="function_call"&&typeof s.
arguments==="string")l={...s,arguments:JSON.parse(s.arguments)};return Ee(JSON.stringify(l)??"")>Ee(yt(s).join("\n"))?[g]:[]}function xt(e,t){const n=[...t.callFiles(
e)];if(t.callFolders(e)===void 0&&t.callsLost?.()===true)n.push(g);return n}function St(e,t=null){if(e.type!=="response_item"||!p(e.payload))return false;const n=e.
payload;if(typeof n.type!=="string"||!ae.has(n.type))return false;const s=Pe.get(e);if(s!==void 0&&s.turn===t)return s.verdict;const l=At(n,t);Pe.set(e,{turn:t,
verdict:l});return l}const Pe=new WeakMap;function At(e,t){const n=o=>o.includes(O);const s=typeof e.name==="string"?e.name:null;if(e.type==="custom_tool_call"){
if(typeof e.input!=="string")return false;if(e.name==="exec")return Ve(e.input)||Ge(e.input)||Je(e.input,t);return q(e.input,T,T,n,s)}if(e.type==="local_shell_c\
all"){const o=p(e.action)?e.action:null;if(q(e.action,T,T,n,s))return true;if(o===null)return false;const r=typeof o.working_directory==="string"?k(o.working_directory,
t):t;return j({command:o.command},r)}const l=J(e.arguments);if(q(l===void 0?e.arguments:l,T,T,n,s))return true;if(!p(l))return false;const i=typeof l.workdir===
"string"?k(l.workdir,t):t;return j(l,i,s)}function Ot(e,t=null){if(e.type!=="event_msg"||!p(e.payload))return false;const n=Re.get(e);if(n!==void 0&&n.turn===t)
return n.verdict;const s=vt(e.payload,t);Re.set(e,{turn:t,verdict:s});return s}const Re=new WeakMap;function vt(e,t){const n=p(e.item)?e.item:null;const s=p(e.invocation)?
e.invocation:null;const l=p(n?.invocation)?n.invocation:null;const i={command:[e.command,n?.command],arguments:[n?.arguments,s?.arguments,l?.arguments],rest:[e.
invocation,n?.invocation],tool:n?.tool};if(q(i,T,bt))return true;const o=M(n?.cwd)??M(e.cwd);const r=o??t;const f=[];for(const u of[e.command,n?.command]){if(typeof u===
"string")f.push(u);else if(Array.isArray(u)){for(const a of u)if(typeof a==="string")f.push(a)}}if(f.length>0&&j({command:f},r))return true;for(const u of i.arguments){
const a=typeof u==="string"?J(u):u;if(p(a)&&j(a,r))return true}return false}const bt=new Set(["arguments"]);const T=new Set;function J(e){if(typeof e!=="string")
return void 0;try{return JSON.parse(e)}catch{return void 0}}function Nt(e,t=null){if(Ot(e,t))return[x];if(e.type==="session_meta"||e.type==="turn_context"||Z(e)||
Array.isArray(Te(e)))return[];return(JSON.stringify(e)??"").includes(O)?[g]:[]}function Tt(e,t){if(e.files?.includes(L)!==true)return e;const{files:n,...s}=e;const l=[
...new Set(n.flatMap(i=>i!==L?[i]:t?[]:[g]))];return{...s,...l.length===0?{}:{files:l}}}const De={tool:"",paths:[]};const ie={tool:"",paths:[],files:[g]};const Et={
tool:"",paths:[],files:[x]};function Ct(e,t){const n=t?.files?.includes(x)===true?[x]:[];return{...e,files:[...new Set([...e.files??[],...n,g])],named:true}}function Ft(e){
return(e.files?.length??0)>0||(e.evidence?.length??0)>0||e.named===true}function Ue(e,t){return{sessions:[...new Set([...e.sessions,...t.sessions])],cells:[...new Set(
[...e.cells,...t.cells])]}}class je{known;bounds;seen;shell;turn;sessions;cells;open=new Map;closed=new Map;dropped=new Set;droppedNamed=new Set;droppedNamedAll=false;constructor(t,n,s,l=()=>false,i){
this.known=n;this.bounds=s;this.seen=l;this.shell=i;this.turn=t.turn;this.sessions=new ve(t.sessions);this.cells=new ve(t.cells);for(const[o,r]of t.openCalls??[])
this.open.set(o,r)}clone(){const t=new je({turn:this.turn,sessions:this.sessions,cells:this.cells,openCalls:this.open},this.known,this.bounds,this.seen,this.shell);
for(const[n,s]of this.closed)t.closed.set(n,s);for(const n of this.dropped)t.dropped.add(n);for(const n of this.droppedNamed)t.droppedNamed.add(n);t.droppedNamedAll=
this.droppedNamedAll;return t}settleCommit(t,n){for(const s of[this.open,this.closed]){const l=s.get(t);if(l?.files?.includes(L)===true)s.set(t,Tt(l,n))}}callInfo(t){
if(this.droppedNamed.has(t)||this.droppedNamedAll&&this.dropped.has(t))return ie;if(this.dropped.has(t))return void 0;const n=this.open.get(t)??this.closed.get(
t)??this.known(t);return n===void 0&&this.droppedNamedAll?ie:n}evict(t,n){if(n!==void 0&&Ft(n)){this.droppedNamed.add(t);if(this.droppedNamed.size>this.bounds.dropped)
this.droppedNamed.delete(this.droppedNamed.values().next().value)}this.dropped.add(t);if(this.dropped.size>this.bounds.dropped){this.dropped.delete(this.dropped.
values().next().value);this.droppedNamedAll=true}}repeated(t){return this.open.has(t)||this.closed.has(t)||this.dropped.has(t)||this.droppedNamed.has(t)||this.seen(
t)}register(t,n){this.dropped.delete(t);this.droppedNamed.delete(t);this.closed.delete(t);this.open.delete(t);this.open.set(t,n);if(this.open.size>this.bounds.open){
const s=this.open.keys().next().value;const l=this.open.get(s);this.open.delete(s);this.evict(s,l)}}close(t){const n=this.callInfo(t);if(n===void 0)return void 0;
if(this.open.delete(t)){this.closed.set(t,n);if(this.closed.size>this.bounds.closed){const s=this.closed.keys().next().value;const l=this.closed.get(s);this.closed.
delete(s);this.evict(s,l)}}return n}step(t,n=0){const s=$e(t);if(s!==void 0){this.turn=s;return{turnChange:s,unknown:s===null}}const l=E(t);const i=C(t);if(i!==
null){const r={turn:l===void 0?this.turn:l,session:A=>be(this.sessions,A),cell:A=>be(this.cells,A),allSessions:()=>dt(this.sessions)};const f=l===null?null:ee(t,
r);const u=f===null?we(t,r):null;const a=Ze(t)??"";const h=f===null?[]:l===void 0||l===null?f.paths:[...new Set([...f.paths,l])];const _=[...new Set([...f!==null?
f.files:u?.files??[],...Le(t,r.turn,r.cell),...se(t,r.turn,this.shell)])];const y=_.length>0?_:void 0;const m=u!==null&&u.evidence.length>0?u.evidence:void 0;const d={
tool:a,paths:h,...y===void 0?{}:{files:y},...m===void 0?{}:{evidence:m}};const c=this.repeated(i)?Ct(d,this.callInfo(i)):d;this.register(i,c);for(const A of Ie(
t,r.turn,Me(r.cell)).keeps)te(this.cells,A,Et,n);return{open:{id:i,tool:a,paths:h,...c.files===void 0?{}:{files:[...c.files]},...m===void 0?{}:{evidence:m},...u?.
overflow===true?{overflow:true}:{},...pt(t,r.turn,this.shell)?{commit:true}:{}},unknown:f===null}}const o=H(t);if(o!==null){const r=this.close(o);const f=r??De;
const u=ke(t);if(u!==void 0){const m=f===De||f===ie||(f.files??[]).some(S);const d=m?Ue(P("exec_command",u),P("exec",u)):P(f.tool,u);for(const c of d.sessions)te(
this.sessions,c,f,n);for(const c of d.cells)te(this.cells,c,f,n)}const a=this.sessions.takeCollapsed();const h=this.cells.takeCollapsed();const _=a||h;const y=_?
{collapsed:true}:{};if(r===void 0)return{close:o,unknown:true,...y};return{close:o,unknown:l===null?true:l!==void 0?false:f.paths.length===0,...y}}if(l===null||
t.type==="session_meta"||t.type==="turn_context")return{unknown:true};if(l!==void 0)return{unknown:false};return{unknown:this.turn===null||!Z(t)}}}export{b as ALL_UNKNOWN,ye as COMMIT_IN,L as COMMIT_UNREAD,x as CONVERSATION_FILE,je as CodexTracker,ie as DROPPED_CALL,Ae as ID_MAP_BUDGET_BYTES,ve as IdMap,R as MAX_ID_FOLDERS,
Se as MAX_ID_MAP,Oe as MAX_ID_TOMBS,g as UNJUDGED_FILE,zt as boundedIdEntries,Kt as callFolders,C as callIdOf,Ft as carriesNames,St as codexCallNamesConversationFolder,
Ie as codexCallReadsConversation,Ot as codexEventNamesConversationFolder,jt as codexPollsOf,qt as codexStartedBy,ne as commandOf,Wt as endsCommit,Te as fileChangePaths,
M as folderFromValue,P as learnFromOutput,Ne as lookupId,be as lookupIn,H as outputIdOf,ke as outputTextOf,Ut as ownFoldersOf,ee as placeCall,dt as placesIn,Ct as poisonRepeated,
we as readableOf,Gt as recordFolders,Tt as settledCommit,Z as takesTurnFolder,Bt as unionDirs};
