import{chmodSync as l,mkdirSync as s,readFileSync as g}from"node:fs";import{dirname as y}from"node:path";import{writeFileAtomic as a}from"../atomic_write.js";import{
isGithubLogin as h}from"../github_login.js";import{AccessToken as S,RefreshToken as b,isAccessTokenShape as x,isRefreshTokenShape as w,readSecretFile as A}from"../credential.js";
import{modeChanged as c}from"../mode.js";import{rootDir as d,sessionPath as p,signInAttemptPath as u,stateDir as v}from"../paths.js";import{withRefreshLock as m}from"./lock.js";
import{EXPIRY_SKEW_MS as I}from"./token.js";function L(n,e){return n.tokens.expiresAtMs-I>e}function f(n){const e=p(n);const r=A(n,e);if(r.kind!=="ok")return r;
let t;try{t=JSON.parse(r.raw)}catch{return{kind:"unreadable",path:e,cause:"form"}}const{refresh_token:i,access_token:o}=t;if(typeof i!=="string"||typeof o!=="st\
ring"){return{kind:"unreadable",path:e,cause:"form"}}if(!w(i)||!x(o)){return{kind:"wrong-class",path:e}}if(typeof t.expires_at_ms!=="number"||!Number.isFinite(t.
expires_at_ms)||typeof t.issuer!=="string"||t.issuer===""||typeof t.token_endpoint!=="string"||t.token_endpoint===""){return{kind:"unreadable",path:e,cause:"for\
m"}}return{kind:"ok",session:{tokens:{access:new S(o),refresh:new b(i),expiresAtMs:t.expires_at_ms,scope:typeof t.scope==="string"?t.scope:""},issuer:t.issuer,tokenEndpoint:t.
token_endpoint,...k(t.attempt)?{attempt:t.attempt}:{},...typeof t.account==="string"&&h(t.account)?{account:t.account}:{},...typeof t.machine_id==="string"&&t.machine_id!==
""?{machineId:t.machine_id}:{},...typeof t.upload_credential==="string"?{uploadCredential:t.upload_credential}:{},...typeof t.signed_in_at_ms==="number"&&Number.
isFinite(t.signed_in_at_ms)?{signedInAtMs:t.signed_in_at_ms}:{}}}}const k=n=>typeof n==="number"&&Number.isSafeInteger(n)&&n>0;function M(n,e){if(c(n))throw new Error(
"this computer was switched to another mode, so the sign-in was not saved");const r=p(n);s(y(r),{recursive:true,mode:448});l(d(n),448);const t={refresh_token:e.
tokens.refresh.expose(),access_token:e.tokens.access.expose(),expires_at_ms:e.tokens.expiresAtMs,scope:e.tokens.scope,issuer:e.issuer,token_endpoint:e.tokenEndpoint,
attempt:e.attempt,account:e.account,machine_id:e.machineId,upload_credential:e.uploadCredential,signed_in_at_ms:e.signedInAtMs};a(r,`${JSON.stringify(t,null,2)}\

`,384)}function N(n){try{const e=JSON.parse(g(u(n),"utf8")).attempt;return k(e)?e:0}catch{return 0}}function _(n){const e=f(n);return e.kind==="ok"?e.session.attempt??
0:0}async function $(n){s(d(n),{recursive:true,mode:448});const e=await m(n,async()=>{const r=Math.max(N(n),_(n))+1;s(v(n),{recursive:true,mode:448});a(u(n),`${JSON.
stringify({attempt:r})}
`,384);return r});return e.kind==="ok"?{kind:"ok",attempt:e.value}:{kind:"busy"}}async function G(n,e,r=()=>true){const t=await m(n,async()=>{if(c(n))return{kind:"\
mode-changed"};if(_(n)>e.attempt)return{kind:"superseded"};const i=f(n);if(!r())return{kind:"refused"};M(n,e);return{kind:"saved",replaced:i.kind==="ok"?i.session:
null}});return t.kind==="ok"?t.value:{kind:"busy"}}export{$ as beginSignIn,L as isFresh,f as loadSession,M as saveSession,G as saveSignIn};
