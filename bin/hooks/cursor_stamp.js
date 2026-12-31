import{cliChatOf as S,noteCall as a}from"../cursor_calls.js";import{readAncestors as p}from"../process_ancestry.js";import{SEARCH_TOOLS as u}from"./stamp.js";const m="\
beforeMCPExecution";const E=["^MCP:(explain_code|find_conversations)$","^MCP:resume_session$"];const M=/\smcp(?:\s--agent=\S+)?$/;const T=64*1024;const h=3e3;const l=1500;
const _=t=>typeof t==="object"&&t!==null&&!Array.isArray(t);function C(t,n,e,r){if(Buffer.byteLength(t,"utf8")>T)return;const o=JSON.parse(t);if(!_(o)||o.hook_event_name!==
m)return;const{tool_name:i,tool_input:s,command:c}=o;if(typeof i!=="string"||!u.includes(i)||typeof c!=="string"||!M.test(c))return;const f=typeof s==="string"?
JSON.parse(s):s;if(_(f))a(n,S(o),e(),i,f,r)}function x(t){let n=false;const e=()=>{if(n)return;n=true;try{t.write("{}")}catch{}t.exit(0)};setTimeout(e,l).unref();
t.readStdin().then(r=>{if(!n)C(r,t.home,()=>p()?.map(o=>o.pid)??null,t.nowMs())}).catch(()=>void 0).then(e)}export{l as CURSOR_STAMP_BUDGET_MS,m as CURSOR_STAMP_EVENT,E as CURSOR_STAMP_MATCHERS,h as CURSOR_STAMP_REGISTERED_TIMEOUT_MS,C as noteFrom,x as runCursorStamp};
