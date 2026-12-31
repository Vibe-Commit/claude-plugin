import{Buffer as h}from"node:buffer";import{NO_PI_FILE as be,piCalls as Ee,piMessage as J}from"./agents/pi_calls.js";import{DIALECTS as ke}from"./agents/registry.js";
import{REDACTION as _}from"./copy/index.js";import{isInside as Oe,isInsideAny as Ke,isPlanFile as Ae,piSessionOf as Te}from"./paths.js";import{codexCallNamesConversationFolder as je,
codexCallReadsConversation as Ie,codexEventNamesConversationFolder as ve,codexPollsOf as Ce,codexStartedBy as Ne,CONVERSATION_FILE as Re,folderFromValue as Le,outputIdOf as V}from"./codex_folders.js";
import{backgroundRefs as Ue,callReachesConversationFolder as Pe,callSkipKeys as X,inputNamesConversationFolder as Z,isToolNamed as Je,namesConversationFolder as Q,
startedBackgroundTask as We}from"./conversation_files.js";import{nearestExistingPhysical as Ye,physicalPath as Me}from"./physical_path.js";const Fe=new Set(["fi\
le_path","filePath","notebook_path","notebookPath"]);const De=new Set(["content","originalFile","oldString","newString","old_string","new_string","new_source","\
old_source","newSource","oldSource","plan"]);const $e="structuredPatch";const x="wireToolInputs";const qe=new Set(["last-prompt","queue-operation","api-request-\
blob","api-request","api-request-shape","file-history-snapshot","file-history-delta"]);function Be(e){if(e.isCompactSummary===true)return"strict";return typeof e.
type==="string"&&qe.has(e.type)?"values":null}const ee={mode:new Set(["type","mode","sessionId"]),"permission-mode":new Set(["type","permissionMode","sessionId"]),
"atis-latch":new Set(["type","atis","sessionId"]),"bridge-session":new Set(["type","bridgeSessionId","lastSequenceNum","ownerAccountUuid","ownerOrganizationUuid",
"sessionId"]),launched:new Set(["type"]),"tools-used":new Set(["type","tools","sessionId"]),"fork-context-ref":new Set(["type","agentId","contextLength","parent\
LastUuid","parentSessionId"]),"cost-state":new Set(["type","sessionId","startTime","hasUnknownModelCost","totalCostUSD","totalAPIDuration","totalAPIDurationWith\
outRetries","totalToolDuration","totalDuration","totalLinesAdded","totalLinesRemoved","modelUsage","modelUsage.<datakey>","modelUsage.<datakey>.inputTokens","mo\
delUsage.<datakey>.outputTokens","modelUsage.<datakey>.cacheReadInputTokens","modelUsage.<datakey>.cacheCreationInputTokens","modelUsage.<datakey>.cacheCreation\
Ephemeral5mInputTokens","modelUsage.<datakey>.cacheCreationEphemeral1hInputTokens","modelUsage.<datakey>.webSearchRequests","modelUsage.<datakey>.costUSD","mode\
lUsage.<datakey>.thinkingTokens"])};const He=new Set("hook_success total_tokens_reminder deferred_tools_record environment queued_command prompt_snapshot silent\
_turn_reminder date remote_session_change model session_context credential_org deferred_tools_delta mcp_instructions_delta instructions skill_listing auto_mode \
nested_memory edited_text_file structured_output agent_listing_delta file hook_additional_context compact_file_reference command_permissions read_truncation_not\
ice hook_non_blocking_error plan_mode plan_mode_exit peer_mention thinking_drop task_status invoked_skills hook_system_message plan_file_reference hook_cancelle\
d batching_reminder_sent auto_mode_exit task_reminder bash_output_audience_note ultra_effort_enter plan_mode_reentry skill_mention workflow_keyword_request ultr\
a_effort_exit already_read_file dynamic_skill".split(" "));const Ge=new Set("stop_hook_summary turn_duration away_summary informational local_command compact_bo\
undary bridge_status scheduled_task_fire agents_killed".split(" "));const ze=new Set(["prompt_snapshot"]);const Ve=new Set(["away_summary"]);function Xe(e){const t=typeof e.
type==="string"?e.type:"";const n=typeof e.cwd==="string"&&e.cwd!=="";if(!n){const s=Object.hasOwn(ee,t)?ee[t]:void 0;return s===void 0?{kind:"withhold"}:{kind:"\
keepKeys",paths:s}}if(t==="attachment"){const s=e.attachment;const o=s!==null&&typeof s==="object"?s.type:void 0;if(typeof o!=="string"||!He.has(o)||ze.has(o))return{
kind:"withhold"}}else if(t==="system"){const s=e.subtype;if(typeof s!=="string"||!Ge.has(s)||Ve.has(s))return{kind:"withhold"}}return null}const W=e=>d(e)&&d(e.
origin)?e.origin.kind:void 0;const te=new Set([void 0,"human","peer","coordinator","task-notification"]);function Ze({type:e,subtype:t,isMeta:n,message:s,attachment:o,
origin:i,consent:r}){if(e==="attachment")return d(o)&&o.type==="queued_command"&&te.has(W(o));if(e!=="user")return e==="assistant"||e==="system"&&t==="local_com\
mand";if(n===true)return["peer","coordinator"].includes(String(W({origin:i})))||d(s)&&/^\s*<(?:local-)?command-/.test(String(s.content));return te.has(W({origin:i}))||
d(i)&&i.asUser===true||d(r)&&r.isHonoured===true}const Qe=new Set("message agent_message user_message reasoning agent_reasoning agent_reasoning_raw_content func\
tion_call function_call_output custom_tool_call custom_tool_call_output local_shell_call web_search_call item_started item_completed exec_command_begin exec_com\
mand_end patch_apply_begin patch_apply_end mcp_tool_call_begin mcp_tool_call_end web_search_begin web_search_end exited_review_mode task_started task_complete t\
urn_aborted token_count".split(" "));const xe=({type:e,payload:t})=>e==="session_meta"||e==="turn_context"||d(t)&&Qe.has(t.type);const et=new Set(["session","se\
ssion_info","model_change","thinking_level_change","user","assistant","toolResult","bashExecution"]);const tt={pathKeys:Fe,contentKeys:De,nestedJsonKeys:new Set,
patchKeys:new Set([$e]),attachment:{pathKeys:new Set(["path","filename","planFilePath","targetFile"]),contentKeys:new Set(["content","rawContent","snippet","pla\
nContent","reason","summary","notes","gaps"])},alwaysWithheld:Be,aggregate:Xe,written:Ze};function nt(e){if(e.type==="world_state")return true;const t=e.payload;
if(t===null||typeof t!=="object")return false;const n=t;if(e.type==="response_item"){if(n.type==="message")return n.role==="user"||n.role==="developer";return n.
type==="additional_tools"}return e.type==="event_msg"&&n.type==="entered_review_mode"}const ne={pathKeys:new Set(["workdir","cwd","absolute_file_path"]),addresses:true,
contentKeys:new Set(["cmd"]),nestedJsonKeys:new Set(["arguments"]),patchKeys:new Set,alwaysWithheld:e=>nt(e)?"strict":null,withheldKeys:e=>e==="base_instruction\
s"||e.endsWith("developer_instructions"),written:xe};const st={pathKeys:new Set(["path","target_directory","working_directory"]),contentKeys:new Set(["contents",
"command"]),nestedJsonKeys:new Set,patchKeys:new Set,written:({role:e})=>e==="user"||e==="assistant"};const ot={pathKeys:new Set(["Path"]),contentKeys:new Set([
"Content","Target","Replacement"]),nestedJsonKeys:new Set,patchKeys:new Set,callsByPosition:true,written:({source:e,type:t,content:n})=>e==="USER_EXPLICIT"||e===
"MODEL"||t==="SYSTEM_MESSAGE"&&String(n).includes("[Message] ")};const se={pathKeys:new Set,contentKeys:new Set,nestedJsonKeys:new Set,patchKeys:new Set,pi:be,written:({
type:e,message:t})=>et.has(e==="message"&&d(t)?t.role:e)};const k={"claude-code":tt,"codex-cli":ne,cursor:st,antigravity:ot,pi:se};function Bt(e){return k[e]}const oe={
pathKeys:T(e=>e.pathKeys),contentKeys:T(e=>e.contentKeys),nestedJsonKeys:T(e=>e.nestedJsonKeys),patchKeys:T(e=>e.patchKeys),attachment:{pathKeys:T(e=>e.attachment?.
pathKeys??new Set),contentKeys:T(e=>e.attachment?.contentKeys??new Set)},alwaysWithheld:e=>{for(const t of Object.values(k)){const n=t.alwaysWithheld?.(e)??null;
if(n!==null)return n}return null},aggregate:e=>{for(const t of Object.values(k)){const n=t.aggregate?.(e)??null;if(n!==null)return n}return null},withheldKeys:e=>Object.
values(k).some(t=>t.withheldKeys?.(e)===true),written:e=>Object.values(k).some(t=>t.written(e)),callsByPosition:true};function T(e){return new Set(Object.values(
k).flatMap(t=>[...e(t)]))}function Ht(e,t,n){const s=ke.filter(o=>Oe(o.transcriptRoot(e,t),n));if(s.length===1?s[0].redaction==="pi":Te(n)!==null)return{...se,pi:Ee(
e,t,n)};return s.length===1?k[s[0].redaction]:oe}const ie=new Set(["type","subtype","role","uuid","parentUuid","logicalParentUuid","sessionId","session_id","tim\
estamp","version","userType","entrypoint","requestId","id","call_id","tool_use_id","toolUseID","name","model","status","stop_reason","stop_sequence","level","or\
iginator","media_type","cwd"]);function it(e,t,n,s=we(),o,i){const r={line:e,redacted:0,elsewhere:false};if(e==="")return r;let a;try{a=JSON.parse(e)}catch{if(i!==
void 0)i.waiting=null;return r}const l=d(a)?a:null;const u=w=>{const m=n.addresses===true&&w.startsWith("file://")?Le(w)??w:w;return!s(t,m)||o?.hole?.(m)===true};
if(l!==null){o?.observe?.(l);if(n.pi!==void 0)return mt(e,l,n.pi,{rules:n,scope:o,span:i,outside:u});if(i!==void 0){Pt(l,n,i);Kt(l,n,i,u,o?.commitElsewhere)}}const f=l===
null?[]:o?.namedFiles?.(l)??[];let c=true;let y={};try{c=ct(a,f,{rules:n,scope:o,span:i,outside:u});if(l!==null&&o?.placed?.(l)===true)y={placed:true}}catch{}const p={
rules:n,span:i,judging:false,outside:j,resultOutside:w=>{const m=o?.calls?.(w);return i?.ids.has(w)===true||m==="conversation"||Array.isArray(m)&&m.some(j)},redacted:0,
slots:null};const S=at(a,f,p);if(p.redacted===0&&!S)return{line:e,redacted:0,elsewhere:c,...y};const K=S||JSON.stringify(JSON.parse(e))!==e?null:JSON.stringify(
a);if(K===null||h.byteLength(K)!==h.byteLength(e))return{line:Y(e),redacted:1,elsewhere:c};return{line:K,redacted:p.redacted,elsewhere:c,...y}}const re=[["<task\
-notification>","</task-notification>",""],["<subagent_notification>","</subagent_notification>",""],["Message Type: ","","Payload:\n"],["[Message] ","</SYSTEM_\
MESSAGE>","content="]];function rt(e){if(!d(e))return[];const[t,n,s,o]=re;const[i,r,a,l]=[e.payload,e.message,e.attachment,e.origin].map(u=>d(u)?u:{});if(e.type===
"SYSTEM_MESSAGE")return[o];if(e.type==="queue-operation"||e.type==="attachment"&&a.type==="queued_command")return[t];if(e.type==="user")return l.kind==="task-no\
tification"||typeof r.content==="string"&&r.content.trimStart().startsWith(t[0])?[t]:[];if(e.type==="response_item"&&i.type==="agent_message")return[s];return e.
type==="response_item"&&i.type==="message"&&i.role==="user"?[n]:[]}function le(e,t,n,s=rt(e)){if(e===null||typeof e!=="object")return;const o=e;for(const[i,r]of Object.
entries(o)){if(typeof r==="string")o[i]=re.reduce((a,l)=>s.includes(l)||l[2]===""?lt(a,l,u=>t(u,!s.includes(l)),n):a,r);else le(r,t,n,s)}}function lt(e,[t,n,s],o,i){
const[r,...a]=e.split(t);return a.reduce((l,u)=>{const f=u.lastIndexOf(n);const c=f===-1?u:u.slice(0,f);const y=c.includes(s)?c.indexOf(s)+s.length:0;const p=o(
c)?O(c.slice(y)):null;if(p!==null)i.redacted+=1;return l+t+c.slice(0,y)+(p??c.slice(y))+u.slice(c.length)},r)}function at(e,t,n){if(d(e)){const s=n.rules.alwaysWithheld?.(
e)??null;if(s!==null||t.some(o=>o===Re||j(o))||Se(e,n.span)){if(s!=="values"&&s!=="program"&&B(e,s!==null))return true;const o=s==="program"?structuredClone(e.origin):
void 0;H(e,n,false);if(o!==void 0)e.origin=o;if(s==="program")ut(e,n);return false}}if(n.rules.tellsOfOff!==void 0)le(e,n.rules.tellsOfOff,n);fe(e,n);return false}
function ut(e,t){const n=(s,o)=>{for(const[i,r]of Object.entries(s)){if(r===null||typeof r!=="object"||o.includes(i))continue;s[i]="*".repeat(h.byteLength(JSON.
stringify(r))-2);t.redacted+=1}};n(e,["origin","message","attachment","payload"]);for(const s of[e.attachment,e.payload])if(d(s))n(s,[])}function ct(e,t,{rules:n,
scope:s,span:o,outside:i}){if(d(e)){if(s?.ownEdit?.(e)===true)return false;if(s?.foreignRecord?.(e)===true||t.some(i))return true;if(s?.placed?.(e)===true)return false;
const a=s?.multi===true?n.aggregate?.(e)??null:null;if(a!==null)return a.kind==="withhold"||D(e,a.paths);if(Se(e,o))return true;if(n.callsByPosition===true&&Array.
isArray(e.tool_calls))return false;if(n.callsByPosition===true&&ye(e))return he(e,o)?.elsewhere??true;if(ae(e).some(l=>l.type==="tool_use"&&typeof l.name==="str\
ing"&&ft.has(l.name)&&b(l.input,{rules:n,outside:i})))return true}const r={rules:n,span:o,judging:true,outside:i,resultOutside:a=>{if(o?.ids.has(a)===true)return true;
const l=s?.calls?.(a)??"none";return typeof l==="string"?l!=="none":l.some(i)},redacted:0,slots:null};fe(e,r);return r.redacted>0}const ft=new Set(["Edit","Writ\
e","MultiEdit","NotebookEdit"]);const dt=new Set(["compaction","branch_summary","custom","context_edit"]);const yt=["type","id","parentId","timestamp"];const ht=new Set(
["role","toolCallId","toolName","isError","durationMs","timestamp"]);const pt=new Set(["role","command","exitCode","cancelled","truncated","excludeFromContext",
"timestamp"]);function mt(e,t,n,{rules:s,scope:o,span:i,outside:r}){const a=n.answered(t,i?.at??0);const l=a!==null&&(a.unknown===true||a.unread===true&&o?.multi===
true);const u=a!==null&&(l||a.conversation===true||a.places.some(p=>gt(p,o,r)));const f=_t(e,t,a,(s.alwaysWithheld?.(t)??null)!==null);if(f!==null)return{line:f,
redacted:1,elsewhere:u};const c={rules:s,span:i,judging:false,outside:j,resultOutside:()=>false,redacted:0,slots:null};ce(t,c);bt(t,n,c);if(c.redacted===0)return{
line:e,redacted:0,elsewhere:u};const y=JSON.stringify(t);return{line:h.byteLength(y)===h.byteLength(e)?y:Y(e),redacted:c.redacted,elsewhere:u}}function gt(e,t,n){
const s=Ye(e);return s===null||n(s)||t?.foreignRecord?.({type:"session",cwd:s})===true}function _t(e,t,n,s){let o=null;const i=Object.fromEntries(yt.flatMap(l=>l in
t?[[l,t[l]]]:[]));if(dt.has(t.type)||J(t,"system")!==null||s)o=l=>({...i,_:l});else if(n?.conversation===true){const l=J(t,"bashExecution");const u=l===null?ht:
pt;const f=Object.fromEntries(Object.entries(t.message).filter(([c])=>u.has(c)));o=c=>({...i,message:{...f,...l===null?{content:[{type:"text",text:c}]}:{output:c}}})}
if(o===null)return null;const r=h.byteLength(e)-h.byteLength(JSON.stringify(o("")));const a=r<0?null:JSON.stringify(o(O("x".repeat(r))??""));return a!==null&&h.
byteLength(a)===h.byteLength(e)?a:Y(e)}const wt=/<file name="([^\x22\n]+)">/g;const St="</file>";function bt(e,t,n){const s=J(e,"user");if(s===null)return;const o=i=>{
const r=[...i.matchAll(wt)].find(f=>t.isConversation(f[1]));if(r===void 0)return i;const a=r.index+r[0].length;const l=i.lastIndexOf(St);const u=l<a?i.length:l;
n.redacted+=1;return`${i.slice(0,a)}${O(i.slice(a,u))??""}${i.slice(u)}`};if(typeof s.content==="string")s.content=o(s.content);else if(Array.isArray(s.content)){
for(const i of s.content)if(d(i)&&typeof i.text==="string")i.text=o(i.text)}}function ae(e){const t=d(e.message)?e.message.content:void 0;return Array.isArray(t)?
t.filter(d):[]}function Y(e){const t=h.byteLength(e);if(t>=8)return`{"_":"${"*".repeat(t-8)}"}`;if(t>=2)return`{}${" ".repeat(t-2)}`;return"*".repeat(t)}function ue(e){
if(d(e.metadata)&&e.metadata.compaction_output===true)return true;return e.type==="ai-title"||e.type==="summary"||e.type==="compacted"||e.type==="CHECKPOINT"||e.
type==="system"&&e.subtype==="away_summary"}function Et({type:e,customTitle:t,agentName:n,payload:s}){const o=d(s)&&s.type==="thread_goal_updated"&&d(s.goal)?s.
goal.objective:null;const i=e==="custom-title"?t:e==="agent-name"?n:o;return typeof i==="string"?i:null}function kt(e,t,n,s){const o=Et(e);return o!==null?t.isTyped(
o,n):t.isBehind(n)&&(ue(e)||!s.written(e))}const U="transcript_records";function M(e){const t=[e.input,e.args].filter(d).flatMap(n=>[n.toolName,n.ToolName,n.tool_name]);
return[e.name,e.tool,...t].some(n=>typeof n==="string"&&Je(n,"commit_conversation"))}function Ot(e){const t=d(e.payload)?e.payload:null;const n=d(t?.item)?t.item:
null;return[t,t?.invocation,n,n?.invocation].some(s=>{if(!d(s))return false;if(M(s))return JSON.stringify([s.input,s.arguments]).includes(U);return typeof s.input===
"string"&&s.input.includes("commit_conversation")&&s.input.includes(U)})}function ce(e,t){const n=d(e.message)?e.message.content:null;const s=new Set;for(const i of[
n,e.tool_calls].flatMap(r=>Array.isArray(r)?r:[])){if(!d(i)||!M(i))continue;s.add(i.id);for(const r of["input","args","arguments"])F(i,r,t)}const o=e[x];if(d(o))
for(const[i,r]of Object.entries(o))F(o,i,t,typeof r==="string"||s.has(i)||M({input:r}))}function F(e,t,n,s=true){const o=e[t];if(t===U||s&&typeof o==="string"&&
o.includes(U)){const i=h.byteLength(JSON.stringify(o))-2;if(i<1)return;e[t]=O("x".repeat(i));n.redacted+=1}else if(o!==null&&typeof o==="object")for(const i of Object.
keys(o))F(o,i,n,s)}function Gt(e,t,n,s,o=0,i=[],r=false,a){const l=we(n===oe||n===ne?[]:i);const u={...n,alwaysWithheld:m=>a!==void 0&&kt(m,a,f.at,n)?"program":
n.alwaysWithheld?.(m)??(Ot(m)||r&&ue(m)?"strict":null),...a===void 0?{}:{tellsOfOff:(m,A)=>a.isNotice(m,f.at,A)}};const f={at:o,ids:new Set,held:new Set,turn:null,
sessions:new Set,cells:new Set,kept:new Set,waiting:null};const c=10;const y=[];const p=[];const S=[];let K=0;for(let m=0,A=0;m<=e.length;A+=1){const I=e.indexOf(
c,m);const G=I===-1?e.length:I;const v=e.subarray(m,G);s?.at?.(o+m);f.at=o+m;const C=v.toString("utf8");if(h.byteLength(C)===v.length){const N=it(C,t,u,l,s,f);K+=
N.redacted;const z=C.includes("\uFFFD")&&!h.from(C).equals(v);if(N.elsewhere||z)p.push(A);if(N.placed===true&&!z)S.push(A);y.push(N.line===C?v:h.from(N.line,"ut\
f8"))}else{p.push(A);y.push(v)}if(I!==-1)y.push(e.subarray(I,I+1));m=G+1}const w=h.concat(y);if(w.length!==e.length)throw new Error("a redacted span changed its\
 length");return{bytes:w,redacted:K,elsewhere:p,placed:S}}function D(e,t,n=""){if(typeof e==="string")return e!==""&&!t.has(n);if(Array.isArray(e))return e.some(
s=>D(s,t,n));if(e===null||typeof e!=="object")return false;return Object.entries(e).some(([s,o])=>{const i=_e.test(s)?s:"<datakey>";return D(o,t,n===""?i:`${n}.${i}`)})}
function fe(e,t){L(e,t);if(!d(e))return;if(!t.judging)ce(e,t);const n=t.rules.callsByPosition===true?he(e,t.span):void 0;if(n?.conversation===true&&!t.judging)for(const r of[
"content","error"])g(e,r,t);const s=ae(e);const o=s.filter(r=>r.type==="tool_result");if(o.length===0)return;if(b(e.toolUseResult,t)||s.some(r=>r.type==="tool_u\
se"&&b(r.input,t))){for(const r of o)pe(r,t);de(e,t);return}let i=false;for(const r of o){if(typeof r.tool_use_id!=="string"||!t.resultOutside(r.tool_use_id))continue;
i=true;pe(r,t)}if(i)de(e,t)}function de(e,t){if(typeof e.toolUseResult==="string")g(e,"toolUseResult",t);else $(e.toolUseResult,t,t.rules.pathKeys)}function Kt(e,t,n,s,o){
if(t.callsByPosition!==true||typeof e.step_index!=="number"||!Array.isArray(e.tool_calls))return;const i=X(t.contentKeys);n.waiting={step:e.step_index,calls:e.tool_calls.
map(r=>{const a=b(r,{rules:t,outside:j})||Z(r,i,t.nestedJsonKeys);const l=d(r)&&r.name==="run_command"&&d(r.args)?r.args:{};const u=typeof l.CommandLine==="stri\
ng"&&o?.(l.CommandLine,typeof l.Cwd==="string"?l.Cwd:null)===true;return{conversation:a,elsewhere:a||u||b(r,{rules:t,outside:s})}})}}const ye=e=>e.type==="GENER\
IC"&&typeof e.step_index==="number";function he(e,t){if(!ye(e)||!t?.waiting)return void 0;return t.waiting.calls[e.step_index-t.waiting.step-1]}function $(e,t,n){
if(Array.isArray(e)){for(let o=0;o<e.length;o+=1){const i=e[o];if(typeof i==="string")g(e,o,t);else $(i,t,n)}return}if(e===null||typeof e!=="object")return;const s=e;
for(const o of Object.keys(s)){const i=s[o];if(typeof i==="string"){if(!q.has(o)&&!n.has(o))g(s,o,t)}else{$(i,t,n)}}}function g(e,t,n){const s=e[t];if(typeof s!==
"string")return;const o=O(s);if(o===null)return;if(n.judging){n.redacted+=1;return}e[t]=o;n.redacted+=1;n.slots?.push({record:e,key:String(t)})}const q=new Set(
["type","media_type"]);function pe(e,t){const n=e.content;if(typeof n==="string"){g(e,"content",t);return}R(n,t)}function R(e,t){if(Array.isArray(e)){for(let s=0;s<
e.length;s+=1){const o=e[s];if(typeof o==="string")g(e,s,t);else R(o,t)}return}if(e===null||typeof e!=="object")return;const n=e;for(const s of Object.keys(n)){
const o=n[s];if(typeof o==="string"){if(q.has(s))continue;g(n,s,t)}else{R(o,t)}}}function At(e,t,n){const s=e[t];if(typeof s==="string"){g(e,t,n);return}R(s,n)}
function L(e,t,n=false,s=false,o=false){if(Array.isArray(e)){for(const f of e)L(f,t,n,s,o);return}if(e===null||typeof e!=="object")return;const i=e;const r=s?t.
rules.attachment:void 0;const a=E(i,t.rules.pathKeys)??(r===void 0?null:E(i,r.pathKeys));const l=a===null?n:t.outside(a);for(const f of Object.keys(i)){const c=i[f];
if(t.judging&&s&&f==="skills"&&Array.isArray(c))jt(c,t);if(!o&&t.rules.withheldKeys?.(f)===true){if(!t.judging)At(i,f,t)}else if(l&&(t.rules.contentKeys.has(f)||
r?.contentKeys.has(f)===true)&&typeof c==="string"){Lt(i,f,c,t)}else if(r?.contentKeys.has(f)===true&&c!==null&&typeof c==="object"){P(c,t,l)}else if(l&&t.rules.
patchKeys.has(f)){Rt(c,t)}else if(f===x&&c!==null&&typeof c==="object"&&!Array.isArray(c)){const y=c;for(const p of Object.keys(y)){const S=y[p];if(typeof S==="\
string")me(y,p,S,t,l)}}else if(t.rules.nestedJsonKeys.has(f)&&typeof c==="string"){me(i,f,c,t,l)}}const u=!s&&t.rules.attachment!==void 0&&typeof i.attachment===
"object"&&i.attachment!==null?b(i.attachment,t,t.rules.attachment.pathKeys):false;for(const[f,c]of Object.entries(i)){if(f==="rendered"&&!s&&t.rules.attachment!==
void 0&&typeof i.attachment==="object"&&i.attachment!==null){It(i,f,t,u);L(i[f],t,l||u,true,o);continue}L(c,t,l,s||t.rules.attachment!==void 0&&f==="attachment",
o||Tt.has(f))}}const Tt=new Set(["input","arguments","invocation","action","output","result","toolUseResult","tool_use_result"]);function jt(e,t){const n=new Set(
[...t.rules.contentKeys,...t.rules.attachment?.contentKeys??[]]);for(const s of e){if(s===null||typeof s!=="object"||Array.isArray(s))continue;const o=s;if((E(o,
t.rules.pathKeys)??E(o,t.rules.attachment?.pathKeys??new Set))!==null)continue;for(const i of Object.keys(o)){if(!n.has(i))continue;const r=o[i];if(typeof r==="\
string")g(o,i,t);else R(r,t)}}}function It(e,t,n,s=true){if(typeof e[t]==="string"){if(s)g(e,t,n)}else{P(e[t],n,s)}}function vt(e,t){return!t.outside(e)}function P(e,t,n=true){
if(Array.isArray(e)){for(let a=0;a<e.length;a+=1){const l=e[a];if(typeof l==="string"){if(n)g(e,a,t)}else{P(l,t,n)}}return}if(e===null||typeof e!=="object")return;
const s=e;const o=E(s,t.rules.pathKeys)??E(s,t.rules.attachment?.pathKeys??new Set);const i=o===null?n:!vt(o,t);const r=t.rules.attachment?.pathKeys;for(const a of Object.
keys(s)){const l=s[a];if(typeof l==="string"){const u=o!==null&&(t.rules.pathKeys.has(a)||r?.has(a)===true);if(i&&!q.has(a)&&!u)g(s,a,t)}else{P(l,t,i)}}}function b(e,t,n){
if(Array.isArray(e))return e.some(i=>b(i,t,n));if(e===null||typeof e!=="object")return false;const s=e;const o=E(s,t.rules.pathKeys)??(n===void 0?null:E(s,n));if(o!==
null&&t.outside(o))return true;return Object.values(s).some(i=>b(i,t,n))}function me(e,t,n,s,o){let i;try{i=JSON.parse(n)}catch{return}if(i===null||typeof i!=="\
object")return;let r=true;try{r=JSON.stringify(i)===n}catch{r=false}const a=h.byteLength(JSON.stringify(n));const l=[];const u={...s,redacted:0,slots:l};L(i,u,o,
false,true);if(u.redacted===0)return;if(s.judging){s.redacted+=u.redacted;return}const f=r?Ct(i,l,a):null;if(f===null){g(e,t,s);return}e[t]=f;s.redacted+=u.redacted}
function Ct(e,t,n){let s;try{s=JSON.stringify(e)}catch{return null}const o=n-h.byteLength(JSON.stringify(s));if(o<0)return null;if(o>0){if(t.length===0)return null;
const i=t[t.length-1];i.record[i.key]=Nt(String(i.record[i.key]),o);try{s=JSON.stringify(e)}catch{return null}}return h.byteLength(JSON.stringify(s))===n?s:null}
function Nt(e,t){const n=_.fill.repeat(t);return e.endsWith(_.tail)?`${e.slice(0,-_.tail.length)}${n}${_.tail}`:`${e}${n}`}const ge=new Set(["input","arguments",
"toolUseResult","tool_use_result"]);const _e=/^[A-Za-z_][A-Za-z0-9_]{0,63}$/;function B(e,t=false){if(Array.isArray(e))return e.some(o=>B(o,t));if(e===null||typeof e!==
"object")return false;const n=e;const s=n.type==="tool_result";for(const o of Object.keys(n)){if(t&&!_e.test(o))return true;const i=t||ge.has(o)||s&&o==="conten\
t";if(B(n[o],i))return true}return false}function H(e,t,n,s=false){if(Array.isArray(e)){for(let r=0;r<e.length;r+=1){const a=e[r];if(typeof a==="string"){if(n&&
!s)continue;const l=O(a);if(l===null)continue;e[r]=l;t.redacted+=1}else{H(a,t,n,s)}}return}if(e===null||typeof e!=="object")return;const o=e;const i=o.type==="t\
ool_result";for(const r of Object.keys(o)){const a=o[r];const l=s||ge.has(r)||i&&r==="content";if(typeof a==="string"){if(s||!ie.has(r)){const u=O(a);if(u!==null){
o[r]=u;t.redacted+=1}}}else{H(a,t,!l&&ie.has(r),l)}}}const d=e=>e!==null&&typeof e==="object"&&!Array.isArray(e);function O(e){const t=Ut(e);if(t!==null)return t;
const n=h.byteLength(JSON.stringify(e))-2;return n>0?"*".repeat(n):null}function E(e,t){for(const n of Object.keys(e)){if(!t.has(n))continue;const s=e[n];if(typeof s===
"string"&&s!=="")return s}return null}function Rt(e,t){if(!Array.isArray(e))return;for(const n of e){if(n===null||typeof n!=="object"||Array.isArray(n))continue;
const s=n.lines;if(!Array.isArray(s))continue;for(let o=0;o<s.length;o+=1){if(typeof s[o]==="string")g(s,o,t)}}}function Lt(e,t,n,s){void n;g(e,t,s)}function Ut(e){
const t=h.byteLength(JSON.stringify(e))-2;if(t<0)return null;const n=_.head(h.byteLength(e));const s=t-n.length-_.tail.length;const o=s>=0?`${n}${_.fill.repeat(
s)}${_.tail}`:t>=_.short.length?_.short+_.fill.repeat(t-_.short.length):null;if(o===null)return null;return h.byteLength(JSON.stringify(o))===t+2?o:null}function we(e=[]){
const t=new Map;return(n,s)=>{const o=n.map(l=>`${l.length}\0${l}`).join("");const i=`${n.length}\0${o}${s}`;const r=t.get(i);if(r!==void 0)return r;const a=(Ke(
n,s)||Ae(e,s))&&!j(s);t.set(i,a);return a}}function j(e){if(Q(e))return true;const t=Me(e);return t!==null&&Q(t)}function Pt(e,t,n){const s=e.message;if(s!==null&&
typeof s==="object"){const u=s.content;if(Array.isArray(u)){for(const f of u){if(f===null||typeof f!=="object")continue;const c=f;if(c.type==="tool_result"&&typeof c.
tool_use_id==="string"&&n.ids.has(c.tool_use_id)){const p=We(e);if(p!==null)n.held.add(p);continue}if(c.type!=="tool_use"||typeof c.id!=="string")continue;const y=X(
t.contentKeys);if(Z(c.input,y,t.nestedJsonKeys,void 0,typeof c.name==="string"?c.name:null)||Pe(c.input,typeof e.cwd==="string"?e.cwd:null,typeof c.name==="stri\
ng"?c.name:null)||Ue(c.input,y).some(p=>n.held.has(p))){n.ids.add(c.id)}}}}const o=e.payload;if((e.type==="turn_context"||e.type==="session_meta")&&o!==null&&typeof o===
"object"){const u=o.cwd;if(typeof u==="string")n.turn=u}const i=V(e);if(i!==null&&n.ids.has(i)){const u=Ne(e);for(const f of u.sessions)n.sessions.add(f);for(const f of u.
cells)n.cells.add(f)}const r=Ce(e);const a=r!==null&&(r.sessions.some(u=>n.sessions.has(u))||r.cells.some(u=>n.cells.has(u))||r.anySession&&n.sessions.size+n.cells.
size>0);const l=Ie(e,n.turn,u=>n.kept.has(u));for(const u of l.keeps)n.kept.add(u);if(a||l.reads){const u=e.payload.call_id;if(typeof u==="string")n.ids.add(u)}}
function Se(e,t){if(je(e,t?.turn??null)||ve(e,t?.turn??null))return true;if(t===void 0||t.ids.size===0)return false;const n=e.payload;const s=V(e);if(s===null||
n===null||typeof n!=="object")return false;const o=n.call_id;return typeof o==="string"&&t.ids.has(o)}export{ft as WRITES,Ut as markerFor,it as redactLine,Gt as redactSpan,Bt as rulesFor,Ht as rulesForTranscript,Et as typedOnce};
