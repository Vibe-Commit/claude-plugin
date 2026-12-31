import{SIGNIN as m}from"../copy/index.js";import{ACCOUNT as n}from"../copy/account.js";import{isAffirmative as N}from"../consent.js";import{EXIT as o}from"../exit.js";
import{channelCommand as p,signInCommandFor as R}from"../install.js";import{askAccount as _}from"../oauth/account.js";import{mcpUrl as g}from"../oauth/discovery.js";
import{HTTP_TIMEOUT_MS as y}from"../oauth/signin.js";import{writeFailure as W,writeLines as k}from"./context.js";async function U(e,r,i,u,a){const t=g(e.env);if(t===
null)return{kind:"unreachable"};try{return await _({home:e.home,endpoint:t,fetch:r.fetch,nowMs:()=>e.now().getTime(),timeoutMs:r.timeoutMs??y},i,u,a)}catch{return{
kind:"failed"}}}function A(e,r,i,u,a,t,f=[]){const s=f.map(c=>p(e.env,e.selfPath,c));W(e,{kind:"bad",code:i,what:u,why:a===null?[]:[a],...t===void 0?{}:{fixLabel:t,
fixes:s}});return r}function x(e,r,i,u,a){const t=(d,l,h,E,I,C)=>A(e,d,l,h,E,I,C);const f=u?n.unreachableWhy:null;if(r.kind==="unreachable")return t(o.failure,"\
RECORD_SERVICE_UNREACHABLE",n.unreachableWhat,f,n.againFix,[i]);if(r.kind!=="not-authorized")return t(o.failure,"RECORD_SERVICE_ERROR",n.failedWhat,f,n.againFix,
[i]);const{authorized:s}=r;const c=a??R(e.env,e.selfPath);switch(s.kind){case"no-session":return t(o.notConnected,"NOT_SIGNED_IN",n.signedOutWhat,n.signedOutWhy,
n.signInFix,[c]);case"expired":if(s.machineRevoked===true)return t(o.notConnected,"MACHINE_REVOKED",n.revokedWhat,n.revokedWhy);if(s.error==="sign_in_again")return t(
o.notConnected,"SIGNIN_ENDED",n.olderWhat,n.olderWhy,n.signInFix,[c]);return t(o.notConnected,"SIGNIN_ENDED",n.endedWhat,n.endedWhy,n.signInFix,[c]);case"busy":
return t(o.failure,"SIGNIN_BUSY",m.busyWhat,null,m.busyFix,[i]);case"unreachable":case"malformed":return t(o.failure,"RECORD_SERVICE_UNREACHABLE",n.unreachableWhat,
null,n.againFix,[i])}}async function G(e,r){try{return N(await e.ask(`  ${r}`))}catch{k(e.stdout,[""]);return false}}export{A as failAccount,x as noAnswer,U as requestAccount,G as saysYes};
