import{REFRESH_REQUEST_TIMEOUT_MS as d,withRefreshLock as h}from"./lock.js";import{isFresh as m,loadSession as t,saveSession as R}from"./session.js";import{refreshGrant as M}from"./token.js";
const k={kind:"no-session",load:{kind:"absent"},otherServer:true};function c(e,n){if(n===void 0)return true;return URL.canParse(e.issuer)&&new URL(e.issuer).origin===
new URL(n).origin}async function S(e){const n=t(e.home);if(n.kind!=="ok")return{kind:"no-session",load:n};if(!c(n.session,e.endpoint))return k;const{access:o,expiresAtMs:s,
refresh:r}=n.session.tokens;if(m(n.session,e.nowMs()))return{kind:"ok",access:o,expiresAtMs:s,refresh:r};return await x(e,r)}async function x(e,n){const o=await h(
e.home,async()=>{const s=t(e.home);if(s.kind!=="ok")return{kind:"no-session",load:s};if(!c(s.session,e.endpoint))return k;if(s.session.tokens.refresh.expose()!==
n.expose()){const{access:a,expiresAtMs:u,refresh:f}=s.session.tokens;return{kind:"ok",access:a,expiresAtMs:u,refresh:f}}const r=await M(s.session.tokenEndpoint,
s.session.tokens.refresh,{fetch:e.fetch,timeoutMs:e.timeoutMs??d,nowMs:e.nowMs()});if(r.kind==="denied"){return{kind:"expired",error:r.error,...r.machineRevoked===
true?{machineRevoked:true}:{}}}if(r.kind==="unreachable")return r;if(r.kind==="malformed")return{kind:"malformed"};const i={...s.session,tokens:r.tokens};R(e.home,
i);return{kind:"ok",access:i.tokens.access,expiresAtMs:i.tokens.expiresAtMs,refresh:i.tokens.refresh}});return o.kind==="ok"?o.value:{kind:"busy"}}export{S as authorizedAccessToken,x as rotateUnderLock};
