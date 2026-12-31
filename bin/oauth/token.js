import{AccessToken as h,RefreshToken as u,isAccessTokenShape as l,isRefreshTokenShape as _}from"../credential.js";import{isGithubLogin as p}from"../github_login.js";
import{CHALLENGE_METHOD as k}from"./pkce.js";const a="capture-cli";const d="mcp:tools";const A=6e4;const g="machine_revoked";async function f(t,r,e){const n=new AbortController;
const c=setTimeout(()=>n.abort(),e.timeoutMs);let o=0;let i;try{const s=await e.fetch(t,{method:"POST",headers:{"content-type":"application/x-www-form-urlencode\
d",accept:"application/json"},body:new URLSearchParams(r).toString(),signal:n.signal,redirect:"error"});o=s.status;if(o>=500||o===429){void s.body?.cancel().catch(
()=>{});return{kind:"unreachable",status:o}}i=await s.json()}catch{return o===0||n.signal.aborted?{kind:"unreachable"}:{kind:"malformed"}}finally{clearTimeout(c)}
if(o<200||o>299){const{error:s,error_description:m}=i??{};return{kind:"denied",error:typeof s==="string"?s:"invalid_request",...m===g?{machineRevoked:true}:{}}}
return y(i,e.nowMs)}function y(t,r){const e=t;if(typeof e.access_token!=="string"||!l(e.access_token)){return{kind:"malformed"}}if(typeof e.refresh_token!=="str\
ing"||!_(e.refresh_token)){return{kind:"malformed"}}if(typeof e.expires_in!=="number"||!Number.isFinite(e.expires_in)){return{kind:"malformed"}}return{kind:"ok",
tokens:{access:new h(e.access_token),refresh:new u(e.refresh_token),expiresAtMs:r+e.expires_in*1e3,scope:typeof e.scope==="string"?e.scope:d},...w(e.vibecommit)}}
function w(t){const{account:r,machine_id:e,new_account:n}=t??{};if(typeof r!=="string"||!p(r)||typeof e!=="string"||e==="")return{};return{signedInAs:{account:r,
machineId:e,newAccount:n===true}}}async function E(t,r,e){return await f(t,{grant_type:"authorization_code",client_id:a,code:r.code,code_verifier:r.codeVerifier,
redirect_uri:r.redirectUri},e)}async function T(t,r,e){return await f(t,{grant_type:"refresh_token",client_id:a,refresh_token:r.expose()},e)}function I(t,r){const e=new URL(
t);e.searchParams.set("response_type","code");e.searchParams.set("client_id",a);e.searchParams.set("redirect_uri",r.redirectUri);e.searchParams.set("scope",d);e.
searchParams.set("state",r.state);e.searchParams.set("code_challenge",r.challenge);e.searchParams.set("code_challenge_method",k);if(r.orgId!==void 0)e.searchParams.
set("org_id",r.orgId);for(const[n,c]of Object.entries(r.extra??{}))e.searchParams.set(n,c);return e.toString()}export{a as CLIENT_ID,A as EXPIRY_SKEW_MS,d as SCOPE,I as buildAuthorizeUrl,E as exchangeCode,y as parseTokenResponse,T as refreshGrant};
