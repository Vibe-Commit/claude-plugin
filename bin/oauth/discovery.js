import{isAllowedIngestUrl as s}from"../allowed_url.js";import{CHALLENGE_METHOD as h}from"./pkce.js";import{stripTrailing as k}from"../text_tail.js";const y="/.w\
ell-known/oauth-protected-resource";const g="/.well-known/oauth-authorization-server";const v="https://api.vibecommit.ai/mcp";function w(i){const e=i.VIBECOMMIT_MCP_URL;
if(e===void 0||e.trim()==="")return v;const t=e.trim();return s(t)?t:null}const E=["authorization_endpoint","ssh_challenge_endpoint","ssh_complete_endpoint","re\
vocation_endpoint"];async function m(i,e){const t=new AbortController;const l=setTimeout(()=>t.abort(),e.timeoutMs);try{const r=await e.fetch(i,{method:"GET",headers:{
accept:"application/json"},signal:t.signal,redirect:"error"});if(!r.ok)return{ok:false};return{ok:true,body:await r.json()}}catch{return{ok:false}}finally{clearTimeout(
l)}}function T(i){return new URL(i).origin}async function U(i,e){const t=`${T(i)}${y}`;const l=await m(t,e);if(!l.ok)return{kind:"unreachable",url:t};const r=l.
body.authorization_servers;const a=Array.isArray(r)&&typeof r[0]==="string"?r[0]:null;if(a===null||a===""){return{kind:"malformed",url:t,detail:"no_authorizatio\
n_server"}}if(!s(a)){return{kind:"malformed",url:t,detail:"insecure_endpoint"}}const o=`${k(a,"/")}${g}`;const _=await m(o,e);if(!_.ok)return{kind:"unreachable",
url:o};const n=_.body;if(n.issuer!==a)return{kind:"malformed",url:o,detail:"issuer_mismatch"};if(typeof n.authorization_endpoint!=="string"||n.authorization_endpoint===
""){return{kind:"malformed",url:o,detail:"no_authorize_endpoint"}}if(typeof n.token_endpoint!=="string"||n.token_endpoint===""){return{kind:"malformed",url:o,detail:"\
no_token_endpoint"}}for(const c of[n.authorization_endpoint,n.token_endpoint]){if(!s(c)){return{kind:"malformed",url:o,detail:"insecure_endpoint"}}}const d=n.device_authorization_endpoint;
if(d!==void 0&&(typeof d!=="string"||!s(d))){return{kind:"malformed",url:o,detail:"insecure_endpoint"}}const u=n.vibecommit_cli;if(u!==void 0){const c=u??{};if(!E.
every(f=>typeof c[f]==="string"&&s(c[f]))){return{kind:"malformed",url:o,detail:"insecure_endpoint"}}}const p=n.code_challenge_methods_supported;if(!Array.isArray(
p)||!p.includes(h)){return{kind:"malformed",url:o,detail:"no_s256"}}return{kind:"ok",metadata:{issuer:a,authorization_endpoint:n.authorization_endpoint,token_endpoint:n.
token_endpoint,...typeof d==="string"?{device_authorization_endpoint:d}:{},code_challenge_methods_supported:p,...u===void 0?{}:{vibecommit_cli:u}}}}export{g as AUTHORIZATION_SERVER_PATH,v as DEFAULT_MCP_URL,y as PROTECTED_RESOURCE_PATH,U as discover,w as mcpUrl};
