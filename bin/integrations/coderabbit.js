const f=2e4;const p="https://api.coderabbit.ai";const k="Reads the conversations behind a pull request, from VibeCommit.";const b="[0-9a-f]{8}-[0-9a-f]{4}-[0-9a\
-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";const y=e=>e.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");const h=new RegExp(`^${y(k)} GitHub account ([a-z0-9][a-z0-9-]{0,38})\\. Conn\
ection (${b})\\.$`);const w=e=>`${k} GitHub account ${e.account.toLowerCase()}. Connection ${e.connectionId.toLowerCase()}.`;function v(e){if(typeof e!=="string")
return null;const c=h.exec(e);return c===null?null:{account:c[1],connectionId:c[2]}}function g(e){if(e.provider===null||e.provider.toLowerCase()!=="github")return null;
if(e.keyType!=="user")return null;return e.name!==null&&/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(e.name)?e.name.toLowerCase():null}function A(e,c,i){const o=c.
toLowerCase();const s=n=>i!==null&&n.account===o&&n.connectionId===i.toLowerCase();const l=e.filter(n=>n.mark!==null&&s(n.mark));if(l.length===1)return{kind:"re\
place",id:l[0].id,updatedAt:l[0].updatedAt};if(e.length===0)return{kind:"create"};const t=e.flatMap(n=>n.mark===null||s(n.mark)?[]:[n.mark]);return{kind:"blocke\
d",elsewhere:[...new Set(t.filter(n=>n.account!==o).map(n=>n.account))],earlier:[...new Set(t.filter(n=>n.account===o).map(n=>n.connectionId))],unmarked:e.some(
n=>n.mark===null),ambiguous:l.length>1}}const m=e=>{if(typeof e!=="string")return null;try{return new URL(e).origin}catch{return null}};const u=e=>e!==null&&typeof e===
"object"&&!Array.isArray(e)?e:{};function I(e){const c=e.CODERABBIT_API_URL;if(c===void 0||c==="")return p;try{const i=new URL(c);const o=i.hostname==="127.0.0.\
1"||i.hostname==="localhost"||i.hostname==="[::1]";return o&&(i.protocol==="http:"||i.protocol==="https:")?i.origin:p}catch{return p}}function C(e,c,i,o){const s=async(t,n,r)=>{
let a;try{a=await e(new URL(n,c),{method:t,headers:{"x-coderabbitai-api-key":i,accept:"application/json",...r===void 0?{}:{"content-type":"application/json"}},...r===
void 0?{}:{body:JSON.stringify(r)},signal:AbortSignal.timeout(f),redirect:"error"})}catch{return{kind:"no-answer"}}if(!a.ok)return{kind:"refused",status:a.status};
try{return{kind:"ok",value:await a.json()}}catch{return{kind:"ok",value:null}}};const l=(t,n,r)=>({mcpSettings:{userPrompt:o.coderabbit.usageGuidance},connection:{
sourceId:"custom",connectionName:o.coderabbit.serverName,description:w(r),fieldValues:{},apiKeys:[],authKind:"mcp",connectionPurpose:"runtime_access",policyMode:"\
read_only",mcp:{enabled:true,serverName:o.coderabbit.serverName,serverUrl:o.mcpUrl,transport:o.coderabbit.transport,authMethod:"api_keys",authHeaderName:o.coderabbit.
authHeaderName,authHeaderValue:`${o.coderabbit.authorizationScheme} ${t}`},...n===null?{}:{expectedUpdatedAt:n}}});return{async me(){const t=await s("GET","/v1/\
me");if(t.kind!=="ok")return t;const n=u(u(t.value).scope);const r=a=>typeof a==="string"&&a!==""?a:null;return{kind:"ok",value:{provider:r(n.provider),name:r(n.
name),keyType:r(u(u(t.value).principal).key_type)}}},async find(){const t=await s("GET","/v1/connections");if(t.kind!=="ok")return t;const n=u(t.value).connections;
if(!Array.isArray(n))return{kind:"no-answer"};const r=m(o.mcpUrl);const a=[];for(const d of n.map(u)){if(d.connectionName!==o.coderabbit.serverName||r===null||m(
u(d.mcp).serverOrigin)!==r||typeof d.integrationId!=="string")continue;a.push({id:d.integrationId,updatedAt:typeof d.updatedAt==="string"?d.updatedAt:null,mark:v(
d.description)})}return{kind:"ok",value:a}},async save(t,n,r){const a=n===null?await s("POST","/v1/connections",l(t,null,r)):await s("PUT",`/v1/connections/${encodeURIComponent(
n.id)}`,l(t,n.updatedAt,r));if(a.kind!=="ok")return a;return u(a.value).ok===true?{kind:"ok",value:n===null?"created":"updated"}:{kind:"no-answer"}},async remove(t){
const n=await s("DELETE",`/v1/connections/${encodeURIComponent(t)}`);if(n.kind!=="ok")return n;return u(n.value).ok===true?{kind:"ok",value:null}:{kind:"no-answ\
er"}}}}export{p as CODERABBIT_API,k as DESCRIPTION,g as accountOf,C as codeRabbit,I as codeRabbitBase,w as markText,v as parseMark,A as pickConnection};
