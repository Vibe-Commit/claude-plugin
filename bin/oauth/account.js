import{UUID_SHAPE as y}from"../post.js";import{authorizedAccessToken as m,rotateUnderLock as _}from"./authorized.js";const l=t=>({kind:"not-authorized",authorized:{
kind:"expired",error:t,...t==="machine_revoked"?{machineRevoked:true}:{}}});async function b(t,e,n,r=[]){const u=await m(t);if(u.kind!=="ok")return{kind:"not-au\
thorized",authorized:u};const i=await f(t,e,n,u.access,r);if(i!=="unauthorized")return i;const s=await _(t,u.refresh);if(s.kind!=="ok")return{kind:"not-authoriz\
ed",authorized:s};const o=await f(t,e,n,s.access,r);return o==="unauthorized"?l("unauthorized"):o}async function f(t,e,n,r,u){let i;let s;try{i=await t.fetch(new URL(
e,t.endpoint),{method:n===void 0?"GET":"POST",headers:{authorization:`Bearer ${r.expose()}`,accept:"application/json",...n===void 0?{}:{"content-type":"applicat\
ion/json"}},...n===void 0?{}:{body:JSON.stringify(n)},signal:AbortSignal.timeout(t.timeoutMs),redirect:"error"})}catch{return{kind:"unreachable"}}try{const c=await i.
json();if(c===null||typeof c!=="object"||Array.isArray(c))return{kind:"failed"};s=c}catch{return i.status===404?{kind:"refused",error:"",doc:{}}:{kind:"failed"}}
if(i.status===200||i.status===201)return{kind:"ok",doc:s};const o=typeof s.error==="string"?s.error:"";if(i.status===401)return o==="machine_revoked"||o==="sign\
_in_again"?l(o):"unauthorized";return i.status===403||i.status===404||u.includes(i.status)?{kind:"refused",error:o,doc:s}:{kind:"failed"}}const p=t=>typeof t===
"string"&&y.test(t)?t:null;const g=/^[0-9a-f]{8}$/i;const a=t=>typeof t==="string"&&t!==""?t:null;const d=t=>typeof t==="string"&&Number.isFinite(Date.parse(t))?
Date.parse(t):null;const k=t=>typeof t==="number"&&t>0?t:0;const h=t=>Array.isArray(t)?t.filter(e=>e!==null&&typeof e==="object"):[];function x(t){return h(t).flatMap(
e=>{const n=p(e.id);if(n===null)return[];const r=a(e.short_id);return[{id:n,shortId:r!==null&&g.test(r)?r:n.slice(0,8),label:a(e.label)??"",atMs:d(e.created_at),
via:a(e.via),key:a(e.key),current:e.current===true,revoked:a(e.revoked_at)!==null,keyBlocked:e.key_blocked===true,canRead:e.can_read===true,canUpload:e.can_upload===
true,kind:a(e.kind)??"machine"}]})}function z(t){const e=p(t.conversation_id);const n=a(t.status);if(e===null||n===null)return null;const r=t.team_copy;return{conversation:e,
status:n,dueMs:d(t.due_at),atMs:d(t.date),agent:a(t.agent),repo:a(t.repo),firstPrompt:a(t.first_prompt),turns:k(t.turns),alsoIn:k(t.also_in_sessions),teamCopy:r!==
null&&typeof r==="object"?{name:a(r.org_name)}:null,session:a(t.session_id)}}const I=t=>h(t).flatMap(e=>z(e)??[]);export{b as askAccount,z as eraseIn,I as erasesIn,x as machinesIn};
