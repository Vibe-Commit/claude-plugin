import{endSession as g}from"./end_session.js";import{renderPage as l}from"./local_page.js";import{listenForCallback as w}from"./loopback.js";import{generatePkce as f,
generateState as y}from"./pkce.js";import{signInWithKey as x}from"./ssh_signin.js";import{buildAuthorizeUrl as b,exchangeCode as v}from"./token.js";function F(r){
const{issuer:n,token_endpoint:i,vibecommit_cli:e}=r;return e===void 0?null:{issuer:n,tokenEndpoint:i,endpoints:e}}async function p(r,n,i){const e=await v(r.tokenEndpoint,
n,{fetch:i.fetch,timeoutMs:i.timeoutMs,nowMs:i.nowMs()});if(e.kind==="denied")return{kind:"rejected",error:e.error};if(e.kind!=="ok")return{kind:e.kind};if(e.signedInAs===
void 0){await g(r.endpoints.revocation_endpoint,e.tokens.refresh,i);return{kind:"malformed"}}return{kind:"approved",approved:{tokens:e.tokens,...e.signedInAs}}}
async function V(r,n,i){const e=f();const t=await x({...n,issuer:r.issuer,endpoints:r.endpoints,challenge:e.challenge,fetch:i.fetch,timeoutMs:i.timeoutMs});if(t.
kind!=="code")return t;const o=await p(r,{code:t.code,codeVerifier:e.verifier,redirectUri:t.redirectUri},i);return o.kind==="approved"?o:{kind:"browser",why:"se\
rver"}}async function z(r,n,i){const e=f();const t=y();const o=await w({expectedState:t,expectedIssuer:r.issuer,deadlineMs:n.deadlineMs,page:{done:"",refused:n.
notOurs},hold:true});let s=false;try{const{label:u,cliVersion:k,hadTerminal:m}=n.machine;const c=b(r.endpoints.authorization_endpoint,{challenge:e.challenge,state:t,
redirectUri:o.redirectUri,extra:{machine_label:u,cli_version:k,had_terminal:String(m),...n.login===null?{}:{login:n.login},...n.keyFingerprint===null?{}:{key_fingerprint:n.
keyFingerprint}}});if(!n.openBrowser(c))return{kind:"no-browser"};n.onUrl(c);const d=await o.result;if(d.kind==="timeout")return{kind:"timeout"};if(d.kind==="de\
nied")return d;const a=await p(r,{code:d.code,codeVerifier:e.verifier,redirectUri:o.redirectUri},i);if(a.kind!=="approved")return a;s=true;return{...a,show:h=>o.
answer(l(h))}}finally{if(!s)await o.answer(l(n.failed))}}export{z as approveInBrowser,V as approveWithKey,F as cliServerOf};
