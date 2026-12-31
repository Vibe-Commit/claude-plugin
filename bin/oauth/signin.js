import{spawn as x}from"node:child_process";import{discover as I}from"./discovery.js";import{listenForCallback as S}from"./loopback.js";import{authorizedAccessToken as w,
rotateUnderLock as g}from"./authorized.js";import{generatePkce as v,generateState as y}from"./pkce.js";import{mintUrl as M,requestMint as b}from"./mint.js";import{
scrubbedArguments as _}from"../mcp/scrub_call.js";import{callTool as z}from"./read.js";import{beginSignIn as U,saveSignIn as T}from"./session.js";import{endSession as A}from"./end_session.js";
import{buildAuthorizeUrl as N,exchangeCode as B}from"./token.js";import{authorizedAccessToken as ee}from"./authorized.js";const C=5*6e4;const D=1e4;function Q(e){
const t=process.platform==="darwin"?"open":process.platform==="win32"?"start":"xdg-open";try{const n=x(t,[e],{detached:true,stdio:"ignore"});n.on("error",()=>{});
n.unref();return true}catch{return false}}function E(e){return{kind:"no-server",detail:e.kind==="unreachable"?"unreachable":e.detail}}function L(e){if(e.kind===
"denied")return{kind:"rejected",error:e.error};return e.kind==="unreachable"?{kind:"unreachable"}:{kind:"malformed"}}async function R(e){const t=e.timeoutMs??D;
const n=await I(e.mcpEndpoint,{fetch:e.fetch,timeoutMs:t});if(n.kind!=="ok")return E(n);const{issuer:o,authorization_endpoint:i,token_endpoint:r,vibecommit_cli:a}=n.
metadata;const c=await U(e.home);if(c.kind==="busy")return{kind:"busy"};const d=v();const h=y();const u=await S({expectedState:h,expectedIssuer:o,deadlineMs:e.deadlineMs??
C,page:e.page});let s;try{const l=N(i,{challenge:d.challenge,state:h,redirectUri:u.redirectUri,...e.orgId===void 0?{}:{orgId:e.orgId}});const p=e.openBrowser(l);
if(!p&&e.fallbackOnNoBrowser===true)return{kind:"no-browser"};e.onAuthorizeUrl(l,p);s=await u.result}finally{u.close()}if(s.kind==="timeout")return{kind:"timeou\
t"};if(s.kind==="denied")return{kind:"denied",error:s.error};const f=await B(r,{code:s.code,codeVerifier:d.verifier,redirectUri:u.redirectUri},{fetch:e.fetch,timeoutMs:t,
nowMs:e.nowMs()});if(f.kind!=="ok")return L(f);const k={tokens:f.tokens,issuer:o,tokenEndpoint:r,attempt:c.attempt};const m=await T(e.home,k);if(m.kind==="saved")
return{kind:"ok",session:k};if(a!==void 0){await A(a.revocation_endpoint,k.tokens.refresh,{fetch:e.fetch,timeoutMs:t})}return m.kind==="refused"?{kind:"busy"}:m}
async function X(e,t,n,o){const i={...o,endpoint:e};const r=await w(i);if(r.kind!=="ok")return{kind:"not-authorized",authorized:r};const a=_(t,n);const c=await z(
e,r.access,t,a,i.read);if(c.kind!=="unauthorized")return c;const d=await g(i,r.refresh);if(d.kind!=="ok")return{kind:"not-authorized",authorized:d};return await z(
e,d.access,t,a,i.read)}async function Y(e,t,n){const o={...n,endpoint:e};const i=M(e);const r=await w(o);if(r.kind!=="ok")return{kind:"not-authorized",authorized:r};
const a=await b(i,r.access,t,o.mint);if(a.kind!=="unauthorized"&&a.kind!=="wrong-client")return a;const c=await g(o,r.refresh);if(c.kind!=="ok")return{kind:"not\
-authorized",authorized:c};return await b(i,c.access,t,o.mint)}export{D as HTTP_TIMEOUT_MS,C as SIGNIN_DEADLINE_MS,ee as authorizedAccessToken,Y as mintWithSession,Q as openBrowser,X as readWithSession,R as signIn};
