import{DeviceCode as k,MintTicket as g,isMintTicketShape as h}from"../credential.js";import{isAllowedIngestUrl as f}from"../post.js";import{CLIENT_ID as p}from"./token.js";
const w="urn:ietf:params:oauth:grant-type:device_code";const b=5;const E=5;const S="code sign-in is off for this account";const T=/^[A-Z0-9]{3,6}-[A-Z0-9]{3,6}$/;
async function m(n,r,i){const o=new AbortController;const t=setTimeout(()=>o.abort(),i.timeoutMs);try{const e=await i.fetch(n,{method:"POST",headers:{"content-t\
ype":r.contentType,accept:"application/json"},body:r.body,signal:o.signal,redirect:"error"});return{res:e}}catch{return null}finally{clearTimeout(t)}}async function y(n){
try{const r=await n.json();return r!==null&&typeof r==="object"&&!Array.isArray(r)?r:null}catch{return null}}function _(n,r){const i=r?.retry_after;if(typeof i===
"number"&&Number.isFinite(i)&&i>0)return Math.ceil(i);const o=n.headers.get("retry-after");if(o===null)return null;const t=Number(o);return Number.isFinite(t)&&
t>0?Math.ceil(t):null}function u(n){return typeof n==="number"&&Number.isFinite(n)&&n>0?Math.floor(n):null}async function I(n,r,i){const o=await m(n,{contentType:"\
application/json",body:JSON.stringify({client_id:p,machine_label:r.machineLabel,...r.orgId===void 0?{}:{org_id:r.orgId}})},i);if(o===null)return{kind:"unreachab\
le"};const{res:t}=o;const e=await y(t);if(t.status===429)return{kind:"rate-limited",retryAfterS:_(t,e)};if(t.status!==200){return{kind:"refused",status:t.status,
error:typeof e?.error==="string"?e.error:""}}if(e===null)return{kind:"malformed"};const{device_code:s,user_code:a,verification_uri:c,verification_uri_complete:d}=e;
const l=u(e.expires_in);if(typeof s!=="string"||s===""||typeof a!=="string"||!T.test(a.toUpperCase())||typeof c!=="string"||typeof d!=="string"||l===null){return{
kind:"malformed"}}if(!f(c)||!f(d)){return{kind:"malformed"}}return{kind:"ok",grant:{deviceCode:new k(s),userCode:a.toUpperCase(),verificationUri:c,verificationUriComplete:d,
expiresInS:l,intervalS:u(e.interval)??b}}}async function C(n,r,i){const o=await m(n,{contentType:"application/x-www-form-urlencoded",body:new URLSearchParams({grant_type:w,
device_code:r.expose(),client_id:p}).toString()},i);if(o===null)return{kind:"unreachable"};const{res:t}=o;const e=await y(t);if(t.status===429)return{kind:"rate\
-limited",retryAfterS:_(t,e)};if(t.status>=500)return{kind:"server-error"};if(t.status===200){if(e===null)return{kind:"malformed"};const s=e.access_token;if(typeof s!==
"string"||!h(s)||e.token_type!=="mint_ticket"){return{kind:"malformed"}}const a=c=>typeof c==="string"&&c!==""?c:null;return{kind:"ticket",ticket:new g(s),expiresInS:u(
e.expires_in),account:a(e.account),orgName:a(e.org_name)}}switch(typeof e?.error==="string"?e.error:""){case"authorization_pending":return{kind:"pending"};case"\
slow_down":return{kind:"slow-down"};case"access_denied":return e?.error_description===S?{kind:"code-signin-off"}:{kind:"denied"};case"expired_token":return{kind:"\
expired"};case"invalid_grant":return{kind:"invalid"};default:return{kind:"malformed"}}}export{b as DEFAULT_INTERVAL_S,w as DEVICE_GRANT_TYPE,S as GATE_OFF_DESCRIPTION,E as SLOW_DOWN_STEP_S,C as pollDeviceToken,I as startDeviceAuthorization};
