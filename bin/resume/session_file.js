import{randomBytes as S,randomUUID as I}from"node:crypto";import{arr as w,int as b,obj as _,str as g}from"../commands/read.js";import{RESUME as m}from"../copy/resume.js";
import{isEarlierLink as E}from"./marker.js";const N=480*1024;const L=1024;const R="2.1.357";function C(a){const l=new Map;for(const n of a){const r=g(_(n.conversation).
conversation_id)??"";const i=l.get(r)??{conversation:r,continuedFrom:g(_(n.conversation).continued_from),turns:[]};l.set(r,i);for(const s of w(n.turns).map(_)){
const u=b(s.turn)??0;let e=i.turns.at(-1);if(e?.turn!==u)i.turns.push(e={turn:u,status:g(s.status)??"",reason:g(s.reason),items:[]});for(const c of w(s.items).map(
_)){const o=e.items.at(-1);if(c.continued!==true||o===void 0)e.items.push({...c});else for(const p of["user","agent","input","output"])if(typeof c[p]==="string")
o[p]=`${g(o[p])??""}${c[p]}`}}}return[...l.values()]}function O(a){const l=a.turns[0]?.items.find(n=>typeof n.user==="string");return a.turns.flatMap(({turn:n,status:r,
reason:i,items:s})=>{const u={of:a,turn:n};if(r!=="served")return[{...u,kind:"agent",text:m.turnNotHere(n,i??r)}];return s.flatMap(e=>{if(typeof e.user==="strin\
g"){if(e.user.trim()==="")return[];if(e===l&&E(e.user,m.openingRest))return[];return[{...u,kind:"user",text:e.from===void 0?e.user:`[Message from ${String(e.from)}\
]
${e.user}`}]}if(typeof e.agent==="string")return e.agent.trim()===""?[]:[{...u,kind:"agent",text:e.agent}];if(typeof e.omitted==="string")return[{...u,kind:"age\
nt",text:m.leftOut(e.omitted)}];if(typeof e.tool!=="string")return[];const c=g(e.input)??"";const o=g(e.outcome)??"";return[{...u,kind:"call",command:e.shell===
true&&c.trim()!==""?c:null,line:m.toolLine(e.tool,c,o),output:g(e.output)??"",outcome:o}]})})}const h=a=>Buffer.byteLength(a,"utf8");const j=a=>a.flatMap(O).reduce(
(l,n)=>l+(n.kind==="call"?0:h(n.text)),0);function T(a,l){const n=Buffer.from(a,"utf8");let r=n.length-l;while(r<n.length&&(n[r]&192)===128)r+=1;return n.subarray(
r).toString("utf8")}function z(a,l=[],n=N){const r=a.flatMap(O);let i=r.length;let s=-1;for(let t=r.length-1;t>=0;t-=1){const f=r[t];if(f.kind==="call")continue;
const d=h(f.text);if(d>n){if(n>=L){f.text=`${m.endOnly}
${T(f.text,n)}`;i=s=t;n=0}break}n-=d;i=t}if(r.slice(0,i).every(t=>t.kind==="call"))i=0;const u=r.slice(i);const e=new Map;for(const t of[...u].reverse()){if(t.kind!==
"call")continue;const f=h(t.command??t.line);const d=f+h(t.output);if(d<=n){n-=d;continue}e.set(t.of,(e.get(t.of)??0)+1);t.output=m.outputLeftOut;if(f+h(t.output)<=
n)n-=f+h(t.output);else t.dropped=true}const c=[...l];for(const t of a){const f=Math.max(0,...r.filter((d,$)=>($<i||$===s)&&d.of===t).map(d=>d.turn));if(f>0)c.push(
m.turnsNotLoaded(t.conversation,f));if(e.has(t))c.push(m.callsCut(t.conversation,e.get(t)))}const o=[];const p=(t,f)=>{const d=o.at(-1);if(t==="agent"&&d?.role===
"agent")o[o.length-1]={role:t,text:`${d.text}

${f}`};else o.push({role:t,text:f})};if(c.length>0)p("agent",m.topNote(c));for(const t of u){if(t.kind!=="call")p(t.kind,t.text);else if(t.dropped===true)continue;else if(t.
command===null)p("agent",t.output===""?t.line:`${t.line}
${t.output}`);else{const f=t.outcome==="exit 0";o.push({role:"shell",command:t.command,output:f?t.output:`[${t.outcome}]
${t.output}`.trimEnd(),failed:!f&&t.outcome.startsWith("exit ")})}}const y=a.at(-1);const x=new Set(u.filter(t=>t.of===y).map(t=>t.turn));const k=new Set(r.filter(
(t,f)=>(f<i||f===s)&&t.of===y).map(t=>t.turn));const M=y?.turns.length??0;return{messages:o,turnsLoaded:M-[...k].filter(t=>!x.has(t)).length,turnsTotal:M,turnCut:[
...k].some(t=>x.has(t)),whole:i===0&&s===-1&&e.size===0}}function J(a,l){const n=[];let r=null;const i=(s,u)=>{const e=I();const c=s==="user"?{role:s,content:u}:
{id:`msg_${S(10).toString("hex")}`,type:"message",role:s,model:"<synthetic>",content:u,stop_reason:"end_turn",stop_sequence:null,usage:{input_tokens:0,output_tokens:0}};
const o=new Date(l.atMs+n.length).toISOString();n.push(JSON.stringify({parentUuid:r,isSidechain:false,userType:"external",cwd:l.cwd,sessionId:l.sessionId,version:R,
type:s,message:c,uuid:e,timestamp:o}));r=e};i("user",a.start);for(const s of a.messages){if(s.role==="shell"){const u=`toolu_${S(12).toString("hex")}`;i("assist\
ant",[{type:"tool_use",id:u,name:"Bash",input:{command:s.command}}]);i("user",[{type:"tool_result",tool_use_id:u,content:s.output,...s.failed?{is_error:true}:{}}])}else if(s.
role==="user")i("user",s.text);else i("assistant",[{type:"text",text:s.text}])}i("user",a.end);return`${n.join("\n")}
`}const v=3;const B={input:0,output:0,cacheRead:0,cacheWrite:0,totalTokens:0,cost:{input:0,output:0,cacheRead:0,cacheWrite:0,total:0}};function W(a,l){const n=[
JSON.stringify({type:"session",version:v,id:l.sessionId,timestamp:new Date(l.atMs).toISOString(),cwd:l.cwd})];const r=new Set;let i=null;const s=o=>{let p="";do
p=S(4).toString("hex");while(r.has(p));r.add(p);const{type:y,...x}=o;n.push(JSON.stringify({type:y,id:p,parentId:i,timestamp:new Date(l.atMs+n.length).toISOString(),
...x}));i=p};const u=o=>s({type:"message",message:{...o,timestamp:l.atMs+n.length}});const e=(o,p)=>u({role:"assistant",content:o,api:"openai-completions",provider:"\
vibecommit",model:"continued",usage:B,stopReason:p});const c=o=>[{type:"text",text:o}];s({type:"session_info",name:l.title});u({role:"user",content:c(a.start)});
for(const o of a.messages){if(o.role==="shell"){const p=`call_${S(12).toString("hex")}`;e([{type:"toolCall",id:p,name:"bash",arguments:{command:o.command}}],"to\
olUse");u({role:"toolResult",toolCallId:p,toolName:"bash",content:c(o.output),isError:o.failed})}else if(o.role==="user")u({role:"user",content:c(o.text)});else
e(c(o.text),"stop")}u({role:"user",content:c(a.end)});return`${n.join("\n")}
`}export{N as MAX_LOADED_BYTES,J as claudeSessionFile,z as compose,j as messageBytes,W as piSessionFile,C as recordedFrom};
