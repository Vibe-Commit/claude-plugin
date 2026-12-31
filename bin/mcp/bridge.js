import{MCP as o}from"../copy/mcp.js";import{setUpCommandFor as M}from"../install.js";import{authorizedAccessToken as Q,rotateUnderLock as W}from"../oauth/authorized.js";
import{CLIENT_VERSION as R}from"../version.js";import{agentKind as x}from"./agent_kind.js";import{CALLER_SESSION_ARG as X,SAVE_TOOL as Y}from"../hooks/stamp.js";
import{callerSession as Z}from"./caller_session.js";import{asksForSecretPath as tt,scrubbedArguments as et,scrubbedTool as nt}from"./scrub_call.js";import{askServer as j}from"./server_request.js";
import{PACKAGED_INSTRUCTIONS as rt,PACKAGED_TOOLS as U}from"./tool_list.js";const z=["2025-11-25","2025-06-18","2025-03-26","2024-11-05"];const ot=6e4;const st=3e3;
const y={parse:-32700,invalidRequest:-32600,methodNotFound:-32601,invalidParams:-32602,internal:-32603};const u=t=>typeof t==="object"&&t!==null&&!Array.isArray(
t);const F=t=>typeof t==="string"||typeof t==="number";const q=(t,c)=>typeof t==="string"&&t!==""?t:c;function it(t){const c=u(t)?t.sessionId??t["antigravity.go\
ogle/root_conversation_id"]:null;return typeof c==="string"?c:null}const at="resume_session";function J(t){const[c]=Array.isArray(t.content)?t.content:[];try{const d=u(
c)&&typeof c.text==="string"?JSON.parse(c.text):null;return u(d)&&u(d.conversation)?d.conversation:null}catch{return null}}const h=t=>({content:[{type:"text",text:t}],
isError:true});function V(t){const{resultType:c,_meta:d,...b}=t;return b}function wt(t){let c={kind:x(null,t.agentFlag),clientInfo:{name:"vibecommit",version:R}};
let d=false;const b=Z(t);const k=new Map;const S=new Set;const G={home:t.home,fetch:t.fetch,nowMs:t.nowMs};const v=e=>{S.add(e);void e.finally(()=>S.delete(e)).
catch(()=>void 0);return e};async function A(e,r,a){const s={...G,endpoint:e};const n=await v(Q(s));if(n.kind!=="ok")return{kind:"not-authorized",authorized:n};
const i=await j(e,n.access,c,r,{fetch:t.fetch,signal:a});if(i.kind!=="unauthorized")return i;const f=await v(W(s,n.refresh));if(f.kind!=="ok")return{kind:"not-a\
uthorized",authorized:f};return await j(e,f.access,c,r,{fetch:t.fetch,signal:a})}async function _(){if(t.endpoint===null)return null;const e=t.listTimeoutMs??st;
let r;const a=new Promise(n=>{r=setTimeout(()=>n(null),e)});const s=A(t.endpoint,{method:"tools/list"},AbortSignal.timeout(e)).then(n=>n.kind==="result"&&Array.
isArray(n.result.tools)?n.result.tools:null,()=>null);try{return await Promise.race([s,a])}finally{clearTimeout(r)}}async function D(){const e=await _();d=e===null;
return{tools:e??U}}async function K(){if(!d)return;d=false;const e=await _();if(e===null)d=true;else if(JSON.stringify(e)!==JSON.stringify(U))t.send({jsonrpc:"2\
.0",method:"notifications/tools/list_changed"})}function B(e){const r=M(t.env,t.selfPath);switch(e.kind){case"no-session":if(e.otherServer===true)return o.otherServer;
return e.load.kind==="absent"||e.load.kind==="ok"?o.notSignedIn(r):o.signInUnusable(e.load.path,r);case"expired":return e.machineRevoked===true?o.machineRevoked:
o.signInEnded(r);case"busy":return o.signInBusy;case"unreachable":return e.status===void 0?o.unreachable:o.serverError(e.status);case"malformed":return o.unreachable}}
async function $(e,r){const a=u(r)?r:{};const s=a.name;if(typeof s!=="string"||s===""){t.send({jsonrpc:"2.0",id:e,error:{code:y.invalidParams,message:"tools/cal\
l needs the name of a tool"}});return}const n=p=>t.send({jsonrpc:"2.0",id:e,result:p});if(t.endpoint===null)return n(h(o.badAddress));const i=it(a._meta);const f=new AbortController;
const O=t.callTimeoutMs??ot;const E=AbortSignal.timeout(O);k.set(e,f);try{const p=t.endpoint;const N=b(c,s,a.arguments??{});let m;try{if(tt(s,N))return n({content:[
{type:"text",text:o.secretPath}]});m=et(s,N)}catch{return n(h(s===Y?o.saveUnread:o.questionUnread))}const P=()=>A(p,{method:"tools/call",name:nt(s),arguments:m,
sessionId:i},AbortSignal.any([f.signal,E]));let l=await P();let w=null;const I=s===at&&l.kind==="result"&&u(m)&&m.cursor===void 0?J(l.result):void 0;const g=I?.
session_id;const L=typeof g==="string"&&g!==i&&u(m)&&g!==m[X];if(I?.closed===true&&L&&await t.keepsNewest?.(g)===true)w=o.lastTurnLocal;if(I?.closed===false&&l.
kind==="result"){const C=L&&await t.closeLastTurn(g);if(C!==false){const T=await P();if(T.kind==="result"&&T.result.isError!==true)l=T}if(J(l.result)?.closed===
false)w=C==="local"?o.lastTurnLocal:o.lastTurnMissing}if(f.signal.aborted)return;switch(l.kind){case"result":n(w===null?V(l.result):{...V(l.result),content:[...l.
result.content,{type:"text",text:w}]});await K();return;case"rpc-error":t.send({jsonrpc:"2.0",id:e,error:l.error});return;case"not-authorized":return n(h(await t.
localProblem?.(l.authorized.kind!=="no-session"?"there":l.authorized.load.kind==="absent"?"none":"unusable")??B(l.authorized)));case"unauthorized":return n(h(o.
signInEnded(M(t.env,t.selfPath))));case"http-error":return n(h(await t.localProblem?.("there")??o.serverError(l.status)));case"unreachable":return n(h(await t.localProblem?.(
"there")??(E.aborted?o.noAnswerInTime(O/1e3):o.unreachable)))}}finally{k.delete(e)}}async function H(e,r,a){const s=n=>t.send({jsonrpc:"2.0",id:e,result:n});switch(r){case"\
initialize":{const n=u(a)?a:{};const i=u(n.clientInfo)?n.clientInfo:{};c={kind:x(i.name,t.agentFlag),clientInfo:{name:q(i.name,"unknown"),version:q(i.version,"u\
nknown")}};const f=n.protocolVersion;return s({protocolVersion:typeof f==="string"&&z.includes(f)?f:z[0],capabilities:{tools:{listChanged:true}},serverInfo:{name:"\
vibecommit",version:R},instructions:rt})}case"ping":return s({});case"tools/list":return s(await D());case"tools/call":return await $(e,a);default:t.send({jsonrpc:"\
2.0",id:e,error:{code:y.methodNotFound,message:`Method not found: ${r}`}})}}return{receive(e){if(e.trim()==="")return;let r;try{r=JSON.parse(e)}catch{t.send({jsonrpc:"\
2.0",id:null,error:{code:y.parse,message:"Not JSON"}});return}if(!u(r)||typeof r.method!=="string"){if(u(r)&&("result"in r||"error"in r))return;t.send({jsonrpc:"\
2.0",id:null,error:{code:y.invalidRequest,message:"Not a JSON-RPC request"}});return}if(!F(r.id)){const i=r.params;if(r.method==="notifications/cancelled"&&u(i)&&
F(i.requestId))k.get(i.requestId)?.abort();return}const{id:a,method:s,params:n}=r;H(a,s,n).catch(i=>{t.send({jsonrpc:"2.0",id:a,error:{code:y.internal,message:i instanceof
Error?i.message:"Internal error"}})})},async signInSettled(){while(S.size>0)await Promise.allSettled([...S])}}}export{ot as CALL_TIMEOUT_MS,st as LIST_TIMEOUT_MS,wt as createBridge};
