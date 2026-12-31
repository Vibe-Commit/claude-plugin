import{Buffer as d}from"node:buffer";import{NO_PI_FILE as pe,piCalls as me,piMessage as P}from"./agents/pi_calls.js";import{DIALECTS as ge}from"./agents/registry.js";
import{REDACTION as _}from"./copy/index.js";import{isInside as _e,isInsideAny as we,isPlanFile as Se,piSessionOf as be}from"./paths.js";import{codexCallNamesConversationFolder as ke,
codexCallReadsConversation as Ee,codexEventNamesConversationFolder as Ke,codexPollsOf as Ae,codexStartedBy as Oe,CONVERSATION_FILE as Te,folderFromValue as je,outputIdOf as G}from"./codex_folders.js";
import{backgroundRefs as ve,callReachesConversationFolder as Ie,callSkipKeys as z,inputNamesConversationFolder as V,isToolNamed as Ce,namesConversationFolder as Z,
startedBackgroundTask as Le}from"./conversation_files.js";import{nearestExistingPhysical as Re,physicalPath as Ne}from"./physical_path.js";const Ue=new Set(["fi\
le_path","filePath","notebook_path","notebookPath"]);const Pe=new Set(["content","originalFile","oldString","newString","old_string","new_string","new_source","\
old_source","newSource","oldSource","plan"]);const Je="structuredPatch";const X="wireToolInputs";const Ye=new Set(["last-prompt","queue-operation","api-request-\
blob","api-request","api-request-shape","file-history-snapshot","file-history-delta"]);function Fe(e){if(e.isCompactSummary===true)return"strict";return typeof e.
type==="string"&&Ye.has(e.type)?"values":null}const Q={mode:new Set(["type","mode","sessionId"]),"permission-mode":new Set(["type","permissionMode","sessionId"]),
"atis-latch":new Set(["type","atis","sessionId"]),"bridge-session":new Set(["type","bridgeSessionId","lastSequenceNum","ownerAccountUuid","ownerOrganizationUuid",
"sessionId"]),launched:new Set(["type"]),"tools-used":new Set(["type","tools","sessionId"]),"fork-context-ref":new Set(["type","agentId","contextLength","parent\
LastUuid","parentSessionId"]),"cost-state":new Set(["type","sessionId","startTime","hasUnknownModelCost","totalCostUSD","totalAPIDuration","totalAPIDurationWith\
outRetries","totalToolDuration","totalDuration","totalLinesAdded","totalLinesRemoved","modelUsage","modelUsage.<datakey>","modelUsage.<datakey>.inputTokens","mo\
delUsage.<datakey>.outputTokens","modelUsage.<datakey>.cacheReadInputTokens","modelUsage.<datakey>.cacheCreationInputTokens","modelUsage.<datakey>.cacheCreation\
Ephemeral5mInputTokens","modelUsage.<datakey>.cacheCreationEphemeral1hInputTokens","modelUsage.<datakey>.webSearchRequests","modelUsage.<datakey>.costUSD","mode\
lUsage.<datakey>.thinkingTokens"])};const We=new Set("hook_success total_tokens_reminder deferred_tools_record environment queued_command prompt_snapshot silent\
_turn_reminder date remote_session_change model session_context credential_org deferred_tools_delta mcp_instructions_delta instructions skill_listing auto_mode \
nested_memory edited_text_file structured_output agent_listing_delta file hook_additional_context compact_file_reference command_permissions read_truncation_not\
ice hook_non_blocking_error plan_mode plan_mode_exit peer_mention thinking_drop task_status invoked_skills hook_system_message plan_file_reference hook_cancelle\
d batching_reminder_sent auto_mode_exit task_reminder bash_output_audience_note ultra_effort_enter plan_mode_reentry skill_mention workflow_keyword_request ultr\
a_effort_exit already_read_file dynamic_skill".split(" "));const $e=new Set("stop_hook_summary turn_duration away_summary informational local_command compact_bo\
undary bridge_status scheduled_task_fire agents_killed".split(" "));const De=new Set(["prompt_snapshot"]);const Me=new Set(["away_summary"]);function Be(e){const t=typeof e.
type==="string"?e.type:"";const n=typeof e.cwd==="string"&&e.cwd!=="";if(!n){const s=Object.hasOwn(Q,t)?Q[t]:void 0;return s===void 0?{kind:"withhold"}:{kind:"k\
eepKeys",paths:s}}if(t==="attachment"){const s=e.attachment;const o=s!==null&&typeof s==="object"?s.type:void 0;if(typeof o!=="string"||!We.has(o)||De.has(o))return{
kind:"withhold"}}else if(t==="system"){const s=e.subtype;if(typeof s!=="string"||!$e.has(s)||Me.has(s))return{kind:"withhold"}}return null}const He={pathKeys:Ue,
contentKeys:Pe,nestedJsonKeys:new Set,patchKeys:new Set([Je]),attachment:{pathKeys:new Set(["path","filename","planFilePath","targetFile"]),contentKeys:new Set(
["content","rawContent","snippet","planContent","reason","summary","notes","gaps"])},alwaysWithheld:Fe,aggregate:Be};function qe(e){if(e.type==="world_state")return true;
const t=e.payload;if(t===null||typeof t!=="object")return false;const n=t;if(e.type==="response_item"){if(n.type==="message")return n.role==="user"||n.role==="d\
eveloper";return n.type==="additional_tools"}return e.type==="event_msg"&&n.type==="entered_review_mode"}const x={pathKeys:new Set(["workdir","cwd","absolute_fi\
le_path"]),addresses:true,contentKeys:new Set(["cmd"]),nestedJsonKeys:new Set(["arguments"]),patchKeys:new Set,alwaysWithheld:e=>qe(e)?"strict":null,withheldKeys:e=>e===
"base_instructions"||e.endsWith("developer_instructions")};const Ge={pathKeys:new Set(["path","target_directory","working_directory"]),contentKeys:new Set(["con\
tents","command"]),nestedJsonKeys:new Set,patchKeys:new Set};const ze={pathKeys:new Set(["Path"]),contentKeys:new Set(["Content","Target","Replacement"]),nestedJsonKeys:new Set,
patchKeys:new Set,callsByPosition:true};const ee={pathKeys:new Set,contentKeys:new Set,nestedJsonKeys:new Set,patchKeys:new Set,pi:pe};const K={"claude-code":He,
"codex-cli":x,cursor:Ge,antigravity:ze,pi:ee};function Ct(e){return K[e]}const te={pathKeys:A(e=>e.pathKeys),contentKeys:A(e=>e.contentKeys),nestedJsonKeys:A(e=>e.
nestedJsonKeys),patchKeys:A(e=>e.patchKeys),attachment:{pathKeys:A(e=>e.attachment?.pathKeys??new Set),contentKeys:A(e=>e.attachment?.contentKeys??new Set)},alwaysWithheld:e=>{
for(const t of Object.values(K)){const n=t.alwaysWithheld?.(e)??null;if(n!==null)return n}return null},aggregate:e=>{for(const t of Object.values(K)){const n=t.
aggregate?.(e)??null;if(n!==null)return n}return null},withheldKeys:e=>Object.values(K).some(t=>t.withheldKeys?.(e)===true),callsByPosition:true};function A(e){
return new Set(Object.values(K).flatMap(t=>[...e(t)]))}function Lt(e,t,n){const s=ge.filter(o=>_e(o.transcriptRoot(e,t),n));if(s.length===1?s[0].redaction==="pi":
be(n)!==null)return{...ee,pi:me(e,t,n)};return s.length===1?K[s[0].redaction]:te}const ne=new Set(["type","subtype","role","uuid","parentUuid","logicalParentUui\
d","sessionId","session_id","timestamp","version","userType","entrypoint","requestId","id","call_id","tool_use_id","toolUseID","name","model","status","stop_rea\
son","stop_sequence","level","originator","media_type","cwd"]);function Ve(e,t,n,s=ye(),o,r){const i={line:e,redacted:0,elsewhere:false};if(e==="")return i;let l;
try{l=JSON.parse(e)}catch{if(r!==void 0)r.waiting=null;return i}const u=m(l)?l:null;const a=y=>{const w=n.addresses===true&&y.startsWith("file://")?je(y)??y:y;return!s(
t,w)||o?.hole?.(w)===true};if(u!==null){o?.observe?.(u);if(n.pi!==void 0)return st(e,u,n.pi,{rules:n,scope:o,span:r,outside:a});if(r!==void 0){kt(u,n,r);ft(u,n,
r,a,o?.commitElsewhere)}}const c=u===null?[]:o?.namedFiles?.(u)??[];let f=true;let h={};try{f=Xe(l,c,{rules:n,scope:o,span:r,outside:a});if(u!==null&&o?.placed?.(
u)===true)h={placed:true}}catch{}const p={rules:n,span:r,judging:false,outside:T,resultOutside:y=>{const w=o?.calls?.(y);return r?.ids.has(y)===true||w==="conve\
rsation"||Array.isArray(w)&&w.some(T)},redacted:0,slots:null};const S=Ze(l,c,p);if(p.redacted===0&&!S)return{line:e,redacted:0,elsewhere:f,...h};const E=S||JSON.
stringify(JSON.parse(e))!==e?null:JSON.stringify(l);if(E===null||d.byteLength(E)!==d.byteLength(e))return{line:J(e),redacted:1,elsewhere:f};return{line:E,redacted:p.
redacted,elsewhere:f,...h}}function Ze(e,t,n){if(m(e)){const s=n.rules.alwaysWithheld?.(e)??null;if(s!==null||t.some(o=>o===Te||T(o))||he(e,n.span)){if(s!=="val\
ues"&&M(e,s==="strict"))return true;B(e,n,false);return false}}re(e,n);return false}function Xe(e,t,{rules:n,scope:s,span:o,outside:r}){if(m(e)){if(s?.ownEdit?.(
e)===true)return false;if(s?.foreignRecord?.(e)===true||t.some(r))return true;if(s?.placed?.(e)===true)return false;const l=s?.multi===true?n.aggregate?.(e)??null:
null;if(l!==null)return l.kind==="withhold"||W(e,l.paths);if(he(e,o))return true;if(n.callsByPosition===true&&Array.isArray(e.tool_calls))return false;if(n.callsByPosition===
true&&le(e))return ue(e,o)?.elsewhere??true;if(se(e).some(u=>u.type==="tool_use"&&typeof u.name==="string"&&Qe.has(u.name)&&b(u.input,{rules:n,outside:r})))return true}
const i={rules:n,span:o,judging:true,outside:r,resultOutside:l=>{if(o?.ids.has(l)===true)return true;const u=s?.calls?.(l)??"none";return typeof u==="string"?u!==
"none":u.some(r)},redacted:0,slots:null};re(e,i);return i.redacted>0}const Qe=new Set(["Edit","Write","MultiEdit","NotebookEdit"]);const xe=new Set(["compaction",
"branch_summary","custom","context_edit"]);const et=["type","id","parentId","timestamp"];const tt=new Set(["role","toolCallId","toolName","isError","durationMs",
"timestamp"]);const nt=new Set(["role","command","exitCode","cancelled","truncated","excludeFromContext","timestamp"]);function st(e,t,n,{rules:s,scope:o,span:r,
outside:i}){const l=n.answered(t,r?.at??0);const u=l!==null&&(l.unknown===true||l.unread===true&&o?.multi===true);const a=l!==null&&(u||l.conversation===true||l.
places.some(p=>ot(p,o,i)));const c=rt(e,t,l);if(c!==null)return{line:c,redacted:1,elsewhere:a};const f={rules:s,span:r,judging:false,outside:T,resultOutside:()=>false,
redacted:0,slots:null};oe(t,f);ut(t,n,f);if(f.redacted===0)return{line:e,redacted:0,elsewhere:a};const h=JSON.stringify(t);return{line:d.byteLength(h)===d.byteLength(
e)?h:J(e),redacted:f.redacted,elsewhere:a}}function ot(e,t,n){const s=Re(e);return s===null||n(s)||t?.foreignRecord?.({type:"session",cwd:s})===true}function rt(e,t,n){
let s=null;const o=Object.fromEntries(et.flatMap(l=>l in t?[[l,t[l]]]:[]));if(xe.has(t.type)||P(t,"system")!==null)s=l=>({...o,_:l});else if(n?.conversation===true){
const l=P(t,"bashExecution");const u=l===null?tt:nt;const a=Object.fromEntries(Object.entries(t.message).filter(([c])=>u.has(c)));s=c=>({...o,message:{...a,...l===
null?{content:[{type:"text",text:c}]}:{output:c}}})}if(s===null)return null;const r=d.byteLength(e)-d.byteLength(JSON.stringify(s("")));const i=r<0?null:JSON.stringify(
s(O("x".repeat(r))??""));return i!==null&&d.byteLength(i)===d.byteLength(e)?i:J(e)}const it=/<file name="([^\x22\n]+)">/g;const lt="</file>";function ut(e,t,n){
const s=P(e,"user");if(s===null)return;const o=r=>{const i=[...r.matchAll(it)].find(c=>t.isConversation(c[1]));if(i===void 0)return r;const l=i.index+i[0].length;
const u=r.lastIndexOf(lt);const a=u<l?r.length:u;n.redacted+=1;return`${r.slice(0,l)}${O(r.slice(l,a))??""}${r.slice(a)}`};if(typeof s.content==="string")s.content=
o(s.content);else if(Array.isArray(s.content)){for(const r of s.content)if(m(r)&&typeof r.text==="string")r.text=o(r.text)}}function se(e){const t=m(e.message)?
e.message.content:void 0;return Array.isArray(t)?t.filter(m):[]}function J(e){const t=d.byteLength(e);if(t>=8)return`{"_":"${"*".repeat(t-8)}"}`;if(t>=2)return`\
{}${" ".repeat(t-2)}`;return"*".repeat(t)}function at(e){return e.type==="ai-title"||e.type==="summary"||e.type==="compacted"||e.type==="system"&&e.subtype==="a\
way_summary"}const N="transcript_records";function Y(e){const t=[e.input,e.args].filter(m).flatMap(n=>[n.toolName,n.ToolName,n.tool_name]);return[e.name,e.tool,
...t].some(n=>typeof n==="string"&&Ce(n,"commit_conversation"))}function ct(e){const t=m(e.payload)?e.payload:null;const n=m(t?.item)?t.item:null;return[t,t?.invocation,
n,n?.invocation].some(s=>{if(!m(s))return false;if(Y(s))return JSON.stringify([s.input,s.arguments]).includes(N);return typeof s.input==="string"&&s.input.includes(
"commit_conversation")&&s.input.includes(N)})}function oe(e,t){const n=m(e.message)?e.message.content:null;const s=new Set;for(const r of[n,e.tool_calls].flatMap(
i=>Array.isArray(i)?i:[])){if(!m(r)||!Y(r))continue;s.add(r.id);for(const i of["input","args","arguments"])F(r,i,t)}const o=e[X];if(m(o))for(const[r,i]of Object.
entries(o))F(o,r,t,typeof i==="string"||s.has(r)||Y({input:i}))}function F(e,t,n,s=true){const o=e[t];if(t===N||s&&typeof o==="string"&&o.includes(N)){const r=d.
byteLength(JSON.stringify(o))-2;if(r<1)return;e[t]=O("x".repeat(r));n.redacted+=1}else if(o!==null&&typeof o==="object")for(const r of Object.keys(o))F(o,r,n,s)}
function Rt(e,t,n,s,o=0,r=[],i=false){const l=ye(n===te||n===x?[]:r);const u={...n,alwaysWithheld:y=>n.alwaysWithheld?.(y)??(ct(y)||i&&at(y)?"strict":null)};const a={
at:o,ids:new Set,held:new Set,turn:null,sessions:new Set,cells:new Set,kept:new Set,waiting:null};const c=10;const f=[];const h=[];const p=[];let S=0;for(let y=0,
w=0;y<=e.length;w+=1){const j=e.indexOf(c,y);const H=j===-1?e.length:j;const v=e.subarray(y,H);s?.at?.(o+y);a.at=o+y;const I=v.toString("utf8");if(d.byteLength(
I)===v.length){const C=Ve(I,t,u,l,s,a);S+=C.redacted;const q=I.includes("\uFFFD")&&!d.from(I).equals(v);if(C.elsewhere||q)h.push(w);if(C.placed===true&&!q)p.push(
w);f.push(C.line===I?v:d.from(C.line,"utf8"))}else{h.push(w);f.push(v)}if(j!==-1)f.push(e.subarray(j,j+1));y=H+1}const E=d.concat(f);if(E.length!==e.length)throw new Error(
"a redacted span changed its length");return{bytes:E,redacted:S,elsewhere:h,placed:p}}function W(e,t,n=""){if(typeof e==="string")return e!==""&&!t.has(n);if(Array.
isArray(e))return e.some(s=>W(s,t,n));if(e===null||typeof e!=="object")return false;return Object.entries(e).some(([s,o])=>{const r=de.test(s)?s:"<datakey>";return W(
o,t,n===""?r:`${n}.${r}`)})}function re(e,t){R(e,t);if(!m(e))return;if(!t.judging)oe(e,t);const n=t.rules.callsByPosition===true?ue(e,t.span):void 0;if(n?.conversation===
true&&!t.judging)for(const i of["content","error"])g(e,i,t);const s=se(e);const o=s.filter(i=>i.type==="tool_result");if(o.length===0)return;if(b(e.toolUseResult,
t)||s.some(i=>i.type==="tool_use"&&b(i.input,t))){for(const i of o)ae(i,t);ie(e,t);return}let r=false;for(const i of o){if(typeof i.tool_use_id!=="string"||!t.resultOutside(
i.tool_use_id))continue;r=true;ae(i,t)}if(r)ie(e,t)}function ie(e,t){if(typeof e.toolUseResult==="string")g(e,"toolUseResult",t);else $(e.toolUseResult,t,t.rules.
pathKeys)}function ft(e,t,n,s,o){if(t.callsByPosition!==true||typeof e.step_index!=="number"||!Array.isArray(e.tool_calls))return;const r=z(t.contentKeys);n.waiting=
{step:e.step_index,calls:e.tool_calls.map(i=>{const l=b(i,{rules:t,outside:T})||V(i,r,t.nestedJsonKeys);const u=m(i)&&i.name==="run_command"&&m(i.args)?i.args:{};
const a=typeof u.CommandLine==="string"&&o?.(u.CommandLine,typeof u.Cwd==="string"?u.Cwd:null)===true;return{conversation:l,elsewhere:l||a||b(i,{rules:t,outside:s})}})}}
const le=e=>e.type==="GENERIC"&&typeof e.step_index==="number";function ue(e,t){if(!le(e)||!t?.waiting)return void 0;return t.waiting.calls[e.step_index-t.waiting.
step-1]}function $(e,t,n){if(Array.isArray(e)){for(let o=0;o<e.length;o+=1){const r=e[o];if(typeof r==="string")g(e,o,t);else $(r,t,n)}return}if(e===null||typeof e!==
"object")return;const s=e;for(const o of Object.keys(s)){const r=s[o];if(typeof r==="string"){if(!D.has(o)&&!n.has(o))g(s,o,t)}else{$(r,t,n)}}}function g(e,t,n){
const s=e[t];if(typeof s!=="string")return;const o=O(s);if(o===null)return;if(n.judging){n.redacted+=1;return}e[t]=o;n.redacted+=1;n.slots?.push({record:e,key:String(
t)})}const D=new Set(["type","media_type"]);function ae(e,t){const n=e.content;if(typeof n==="string"){g(e,"content",t);return}L(n,t)}function L(e,t){if(Array.isArray(
e)){for(let s=0;s<e.length;s+=1){const o=e[s];if(typeof o==="string")g(e,s,t);else L(o,t)}return}if(e===null||typeof e!=="object")return;const n=e;for(const s of Object.
keys(n)){const o=n[s];if(typeof o==="string"){if(D.has(s))continue;g(n,s,t)}else{L(o,t)}}}function dt(e,t,n){const s=e[t];if(typeof s==="string"){g(e,t,n);return}
L(s,n)}function R(e,t,n=false,s=false,o=false){if(Array.isArray(e)){for(const c of e)R(c,t,n,s,o);return}if(e===null||typeof e!=="object")return;const r=e;const i=s?
t.rules.attachment:void 0;const l=k(r,t.rules.pathKeys)??(i===void 0?null:k(r,i.pathKeys));const u=l===null?n:t.outside(l);for(const c of Object.keys(r)){const f=r[c];
if(t.judging&&s&&c==="skills"&&Array.isArray(f))ht(f,t);if(!o&&t.rules.withheldKeys?.(c)===true){if(!t.judging)dt(r,c,t)}else if(u&&(t.rules.contentKeys.has(c)||
i?.contentKeys.has(c)===true)&&typeof f==="string"){St(r,c,f,t)}else if(i?.contentKeys.has(c)===true&&f!==null&&typeof f==="object"){U(f,t,u)}else if(u&&t.rules.
patchKeys.has(c)){wt(f,t)}else if(c===X&&f!==null&&typeof f==="object"&&!Array.isArray(f)){const h=f;for(const p of Object.keys(h)){const S=h[p];if(typeof S==="\
string")ce(h,p,S,t,u)}}else if(t.rules.nestedJsonKeys.has(c)&&typeof f==="string"){ce(r,c,f,t,u)}}const a=!s&&t.rules.attachment!==void 0&&typeof r.attachment===
"object"&&r.attachment!==null?b(r.attachment,t,t.rules.attachment.pathKeys):false;for(const[c,f]of Object.entries(r)){if(c==="rendered"&&!s&&t.rules.attachment!==
void 0&&typeof r.attachment==="object"&&r.attachment!==null){pt(r,c,t,a);R(r[c],t,u||a,true,o);continue}R(f,t,u,s||t.rules.attachment!==void 0&&c==="attachment",
o||yt.has(c))}}const yt=new Set(["input","arguments","invocation","action","output","result","toolUseResult","tool_use_result"]);function ht(e,t){const n=new Set(
[...t.rules.contentKeys,...t.rules.attachment?.contentKeys??[]]);for(const s of e){if(s===null||typeof s!=="object"||Array.isArray(s))continue;const o=s;if((k(o,
t.rules.pathKeys)??k(o,t.rules.attachment?.pathKeys??new Set))!==null)continue;for(const r of Object.keys(o)){if(!n.has(r))continue;const i=o[r];if(typeof i==="\
string")g(o,r,t);else L(i,t)}}}function pt(e,t,n,s=true){if(typeof e[t]==="string"){if(s)g(e,t,n)}else{U(e[t],n,s)}}function mt(e,t){return!t.outside(e)}function U(e,t,n=true){
if(Array.isArray(e)){for(let l=0;l<e.length;l+=1){const u=e[l];if(typeof u==="string"){if(n)g(e,l,t)}else{U(u,t,n)}}return}if(e===null||typeof e!=="object")return;
const s=e;const o=k(s,t.rules.pathKeys)??k(s,t.rules.attachment?.pathKeys??new Set);const r=o===null?n:!mt(o,t);const i=t.rules.attachment?.pathKeys;for(const l of Object.
keys(s)){const u=s[l];if(typeof u==="string"){const a=o!==null&&(t.rules.pathKeys.has(l)||i?.has(l)===true);if(r&&!D.has(l)&&!a)g(s,l,t)}else{U(u,t,r)}}}function b(e,t,n){
if(Array.isArray(e))return e.some(r=>b(r,t,n));if(e===null||typeof e!=="object")return false;const s=e;const o=k(s,t.rules.pathKeys)??(n===void 0?null:k(s,n));if(o!==
null&&t.outside(o))return true;return Object.values(s).some(r=>b(r,t,n))}function ce(e,t,n,s,o){let r;try{r=JSON.parse(n)}catch{return}if(r===null||typeof r!=="\
object")return;let i=true;try{i=JSON.stringify(r)===n}catch{i=false}const l=d.byteLength(JSON.stringify(n));const u=[];const a={...s,redacted:0,slots:u};R(r,a,o,
false,true);if(a.redacted===0)return;if(s.judging){s.redacted+=a.redacted;return}const c=i?gt(r,u,l):null;if(c===null){g(e,t,s);return}e[t]=c;s.redacted+=a.redacted}
function gt(e,t,n){let s;try{s=JSON.stringify(e)}catch{return null}const o=n-d.byteLength(JSON.stringify(s));if(o<0)return null;if(o>0){if(t.length===0)return null;
const r=t[t.length-1];r.record[r.key]=_t(String(r.record[r.key]),o);try{s=JSON.stringify(e)}catch{return null}}return d.byteLength(JSON.stringify(s))===n?s:null}
function _t(e,t){const n=_.fill.repeat(t);return e.endsWith(_.tail)?`${e.slice(0,-_.tail.length)}${n}${_.tail}`:`${e}${n}`}const fe=new Set(["input","arguments",
"toolUseResult","tool_use_result"]);const de=/^[A-Za-z_][A-Za-z0-9_]{0,63}$/;function M(e,t=false){if(Array.isArray(e))return e.some(o=>M(o,t));if(e===null||typeof e!==
"object")return false;const n=e;const s=n.type==="tool_result";for(const o of Object.keys(n)){if(t&&!de.test(o))return true;const r=t||fe.has(o)||s&&o==="conten\
t";if(M(n[o],r))return true}return false}function B(e,t,n,s=false){if(Array.isArray(e)){for(let i=0;i<e.length;i+=1){const l=e[i];if(typeof l==="string"){if(n&&
!s)continue;const u=O(l);if(u===null)continue;e[i]=u;t.redacted+=1}else{B(l,t,n,s)}}return}if(e===null||typeof e!=="object")return;const o=e;const r=o.type==="t\
ool_result";for(const i of Object.keys(o)){const l=o[i];const u=s||fe.has(i)||r&&i==="content";if(typeof l==="string"){if(s||!ne.has(i)){const a=O(l);if(a!==null){
o[i]=a;t.redacted+=1}}}else{B(l,t,!u&&ne.has(i),u)}}}const m=e=>e!==null&&typeof e==="object"&&!Array.isArray(e);function O(e){const t=bt(e);if(t!==null)return t;
const n=d.byteLength(JSON.stringify(e))-2;return n>0?"*".repeat(n):null}function k(e,t){for(const n of Object.keys(e)){if(!t.has(n))continue;const s=e[n];if(typeof s===
"string"&&s!=="")return s}return null}function wt(e,t){if(!Array.isArray(e))return;for(const n of e){if(n===null||typeof n!=="object"||Array.isArray(n))continue;
const s=n.lines;if(!Array.isArray(s))continue;for(let o=0;o<s.length;o+=1){if(typeof s[o]==="string")g(s,o,t)}}}function St(e,t,n,s){void n;g(e,t,s)}function bt(e){
const t=d.byteLength(JSON.stringify(e))-2;if(t<0)return null;const n=_.head(d.byteLength(e));const s=t-n.length-_.tail.length;const o=s>=0?`${n}${_.fill.repeat(
s)}${_.tail}`:t>=_.short.length?_.short+_.fill.repeat(t-_.short.length):null;if(o===null)return null;return d.byteLength(JSON.stringify(o))===t+2?o:null}function ye(e=[]){
const t=new Map;return(n,s)=>{const o=n.map(u=>`${u.length}\0${u}`).join("");const r=`${n.length}\0${o}${s}`;const i=t.get(r);if(i!==void 0)return i;const l=(we(
n,s)||Se(e,s))&&!T(s);t.set(r,l);return l}}function T(e){if(Z(e))return true;const t=Ne(e);return t!==null&&Z(t)}function kt(e,t,n){const s=e.message;if(s!==null&&
typeof s==="object"){const a=s.content;if(Array.isArray(a)){for(const c of a){if(c===null||typeof c!=="object")continue;const f=c;if(f.type==="tool_result"&&typeof f.
tool_use_id==="string"&&n.ids.has(f.tool_use_id)){const p=Le(e);if(p!==null)n.held.add(p);continue}if(f.type!=="tool_use"||typeof f.id!=="string")continue;const h=z(
t.contentKeys);if(V(f.input,h,t.nestedJsonKeys,void 0,typeof f.name==="string"?f.name:null)||Ie(f.input,typeof e.cwd==="string"?e.cwd:null,typeof f.name==="stri\
ng"?f.name:null)||ve(f.input,h).some(p=>n.held.has(p))){n.ids.add(f.id)}}}}const o=e.payload;if((e.type==="turn_context"||e.type==="session_meta")&&o!==null&&typeof o===
"object"){const a=o.cwd;if(typeof a==="string")n.turn=a}const r=G(e);if(r!==null&&n.ids.has(r)){const a=Oe(e);for(const c of a.sessions)n.sessions.add(c);for(const c of a.
cells)n.cells.add(c)}const i=Ae(e);const l=i!==null&&(i.sessions.some(a=>n.sessions.has(a))||i.cells.some(a=>n.cells.has(a))||i.anySession&&n.sessions.size+n.cells.
size>0);const u=Ee(e,n.turn,a=>n.kept.has(a));for(const a of u.keeps)n.kept.add(a);if(l||u.reads){const a=e.payload.call_id;if(typeof a==="string")n.ids.add(a)}}
function he(e,t){if(ke(e,t?.turn??null)||Ke(e,t?.turn??null))return true;if(t===void 0||t.ids.size===0)return false;const n=e.payload;const s=G(e);if(s===null||
n===null||typeof n!=="object")return false;const o=n.call_id;return typeof o==="string"&&t.ids.has(o)}export{Qe as WRITES,bt as markerFor,Ve as redactLine,Rt as redactSpan,Ct as rulesFor,Lt as rulesForTranscript};
