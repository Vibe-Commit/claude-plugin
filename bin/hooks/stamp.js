const f=["mcp__vibecommit__explain_code","mcp__vibecommit__find_conversations","mcp__vibecommit__resume_session","mcp__vibecommit__commit_conversation","mcp__pl\
ugin_vibecommit_vibecommit__explain_code","mcp__plugin_vibecommit_vibecommit__find_conversations","mcp__plugin_vibecommit_vibecommit__resume_session","mcp__plug\
in_vibecommit_vibecommit__commit_conversation"];const l=["explain_code","find_conversations","resume_session"];const A="commit_conversation";const p=new Set(f);
const S="caller_session";const c="PreToolUse";const b=5e3;const a=2e3;const m=1024*1024+64*1024;const E=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const O=["cursor_version","conversation_id","turn_id"];const T=["CURSOR_AGENT","CURSOR_INVOKED_AS","CURSOR_CONVERSATION_ID"];function u(t){return t!==null&&typeof t===
"object"&&!Array.isArray(t)}function v(t,n){if(t.length===0||Buffer.byteLength(t,"utf8")>m)return"";for(const s of T){if((n[s]??"")!=="")return""}let e;try{e=JSON.
parse(t)}catch{return""}if(!u(e))return"";if(O.some(s=>s in e))return"";if(e.hook_event_name!==c)return"";if(typeof e.tool_name!=="string"||!p.has(e.tool_name))
return"";const i=e.session_id;if(typeof i!=="string"||!E.test(i))return"";const _=e.tool_input;if(!u(_))return"";const o={..._,[S]:i};const r=JSON.stringify({hookSpecificOutput:{
hookEventName:c,updatedInput:o}});return Buffer.byteLength(r,"utf8")>m?"":r}function x(t){let n=false;const e=()=>{if(n)return;n=true;t.exit(0)};const i=t.setTimer??
((o,r)=>setTimeout(o,r).unref());i(e,t.budgetMs??a);const _=async()=>{const o=v(await t.readStdin(),t.env);if(n||o==="")e();else t.write(o,e)};_().catch(e)}export{S as CALLER_SESSION_ARG,A as SAVE_TOOL,l as SEARCH_TOOLS,E as SESSION_ID,f as STAMPED_TOOL_NAMES,a as STAMP_CLIENT_BUDGET_MS,c as STAMP_EVENT,m as STAMP_MAX_BYTES,
b as STAMP_REGISTERED_TIMEOUT_MS,x as runStamp,v as stampOutput};
