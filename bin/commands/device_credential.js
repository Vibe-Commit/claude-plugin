import{hostname as g}from"node:os";import{authDeviceCommandFor as F}from"../install.js";import{AUTH as f,DEVICE as r,SIGNIN as N}from"../copy/index.js";import{discover as U}from"../oauth/discovery.js";
import{DEFAULT_INTERVAL_S as M,pollDeviceToken as C,SLOW_DOWN_STEP_S as T,startDeviceAuthorization as O}from"../oauth/device.js";import{machineLabel as G,mintUrl as B,
requestMint as R}from"../oauth/mint.js";import{HTTP_TIMEOUT_MS as p,openBrowser as $}from"../oauth/signin.js";import{paint as _,renderErrorBlock as P,wrap as v}from"../term.js";
import{terminalSafe as H}from"../printable.js";import{connectMintBlock as V,finishMint as z,mintCode as X,savedChoicesLines as b,withMintTail as q,withSignInTail as j,
writeAheadOf as J}from"./finish_mint.js";import{writeLines as a}from"./context.js";const K=3;const Q=5;const Y=15;function D(e){const n=t=>String(t).padStart(2,
"0");return`${n(e.getHours())}:${n(e.getMinutes())}`}function Z(){let e=null;const n=new Promise(t=>{e=()=>t();process.once("SIGINT",e)});return{promise:n,dispose:()=>{
if(e!==null)process.removeListener("SIGINT",e)}}}const x=e=>new Promise(n=>setTimeout(n,e));function s(e,n,t,c,i,d,m){return P({kind:"bad",code:t,what:c,why:[i,
...b(n)],...d===void 0||m===void 0?{}:{fixLabel:d,fixes:m}},e.colour)}function y(e,n,t,c,i,d){if(n.connectPath===void 0)return s(e,void 0,c,i,d,r.retryFix,[t]);
return P({kind:"bad",code:c,what:i,why:[d,f.unreachableTried(H(new URL(n.endpoint).host)),...b(n.connectPath)],fixLabel:f.unreachableFix,fixes:[t]},e.colour)}function ee(e,n){
const t=new Date(e.now().getTime()+n.expiresInS*1e3);const c=i=>v(i,2).map(d=>_(e.colour,"muted",d));return["",...c(r.heading),"",`    ${_(e.colour,"accent",n.verificationUri)}`,
`    ${r.codeLabel}  ${_(e.colour,"strong",n.userCode)}`,"",...c(r.expires(D(t))),...c(r.shareWarning),"",_(e.colour,"muted",`  ${r.waiting}`)]}async function he(e,n,t={}){
const c=t.fetch??fetch;const i=n.connectPath?.rerun??F(e.env,e.selfPath);const d=I=>j(I);const m=await U(n.endpoint,{fetch:c,timeoutMs:p});if(m.kind!=="ok"){a(e.
stderr,["",...m.kind==="unreachable"?y(e,n,i,"SIGNIN_SERVICE_NOT_FOUND",N.noServerWhat,N.noServerUnreachableWhy):s(e,n.connectPath,"SIGNIN_SERVICE_NOT_FOUND",N.
noServerWhat,N.noServerMalformedWhy,r.retryFix,[i])]);return{kind:"failed"}}const{device_authorization_endpoint:k,token_endpoint:w}=m.metadata;if(k===void 0){a(
e.stderr,["",...s(e,n.connectPath,"SIGNIN_CODE_UNSUPPORTED",r.unsupportedWhat,r.unsupportedWhy)]);return{kind:"failed"}}const S=G((t.hostname??g)());const E={fetch:c,
timeoutMs:p};const u=await O(k,{machineLabel:S,...n.prior?.who.kind==="ok"?{orgId:n.prior.who.orgId}:{}},E);switch(u.kind){case"ok":break;case"rate-limited":a(e.
stderr,["",...A(e,n.connectPath,u.retryAfterS,i)]);return{kind:"declined"};case"refused":a(e.stderr,["",...s(e,n.connectPath,"SIGNIN_CODE_REFUSED",r.refusedWhat,
d(null),r.retryFix,[i])]);return{kind:"failed"};case"unreachable":a(e.stderr,["",...y(e,n,i,"SIGNIN_UNREACHABLE",r.unreachableWhat,d(r.unreachableWhy))]);return{
kind:"failed"};case"malformed":a(e.stderr,["",...s(e,n.connectPath,"SIGNIN_ANSWER_UNUSABLE",r.malformedWhat,d(r.malformedWhy),N.malformedFix,[i])]);return{kind:"\
failed"}}const h=u.grant;a(e.stdout,ee(e,h));if(n.openLink)(t.openBrowser??$)(h.verificationUriComplete);const l=await ne(e,h,w,E,t);if(l.kind!=="ticket"){switch(l.
kind){case"cancelled":a(e.stdout,["",...[d(r.cancelled),...b(n.connectPath)].map(I=>_(e.colour,"muted",`  ${I}`))]);return{kind:"declined"};case"denied":a(e.stderr,
["",...s(e,n.connectPath,"SIGNIN_DENIED",r.deniedWhat,d(null),r.deniedFix,[i])]);return{kind:"declined"};case"code-signin-off":a(e.stderr,["",...L(e,n.connectPath,
i)]);return{kind:"declined"};case"expired":a(e.stderr,["",...s(e,n.connectPath,"SIGNIN_TIMED_OUT",r.expiredWhat,r.expiredWhy,r.expiredFix,[i])]);return{kind:"de\
clined"};case"rate-limited":a(e.stderr,["",...A(e,n.connectPath,l.retryAfterS,i)]);return{kind:"declined"};case"invalid":a(e.stderr,["",...s(e,n.connectPath,"SI\
GNIN_CODE_INVALID",r.invalidWhat,d(r.invalidWhy),r.retryFix,[i])]);return{kind:"failed"};case"unreachable":a(e.stderr,["",...y(e,n,i,"SIGNIN_UNREACHABLE",r.unreachableWhat,
d(r.unreachableWhy))]);return{kind:"failed"};case"malformed":a(e.stderr,["",...s(e,n.connectPath,"SIGNIN_ANSWER_UNUSABLE",r.malformedWhat,d(r.malformedWhy),N.malformedFix,
[i])]);return{kind:"failed"}}}a(e.stdout,["",...v(f.minting(S),2)]);const o=await R(B(n.endpoint),l.ticket,S,{fetch:c,timeoutMs:p});if(o.kind==="refused"&&o.error===
"code_signin_off"){a(e.stderr,["",...L(e,n.connectPath,i)]);return{kind:"declined"}}if(o.kind!=="ok"){const I=n.connectPath===void 0?null:V(o,n.connectPath,n.endpoint,
e.now(),f.mintFailedWhatDevice);if(I!==null){a(e.stderr,["",...P(I,e.colour)]);return{kind:"failed"}}const W=o.kind==="refused"&&o.error==="not_a_member";a(e.stderr,
["",...s(e,n.connectPath,X(o),f.mintFailedWhatDevice,q(o.kind==="unreachable"?f.mintUnreachableWhy:o.kind==="refused"&&o.error==="rate_limited"?f.mintRateLimitedWhy:
W?f.mintNotMemberWhy:o.kind==="malformed"?f.mintMalformedWhy:r.redeemFailedWhy),W?void 0:r.retryFix,W?void 0:[i])]);return{kind:"failed"}}return await z(e,{minted:o.
credential,facts:o.facts,prior:n.prior,endpoint:n.endpoint,fetch:c,confirm:"always",ticket:{account:l.account,orgName:l.orgName},rerun:i,...n.connectPath===void 0?
{}:{connectPath:n.connectPath},...J(n.connectPath),...n.scope===void 0?{}:{scope:n.scope},...n.hold===void 0?{}:{hold:n.hold}})}function L(e,n,t){return s(e,n,"\
SIGNIN_CODE_DISABLED",r.gateOffWhat,r.gateOffWhyConnect,r.gateOffFix,[t])}function A(e,n,t,c){const i=t===null?r.rateLimitedFixUnknown:r.rateLimitedFix(D(new Date(
e.now().getTime()+t*1e3)));return s(e,n,"SIGNIN_RATE_LIMITED",r.rateLimitedWhat,r.rateLimitedWhy,i,[c])}async function ne(e,n,t,c,i){const d=i.sleep??x;const m=(i.
interrupt??Z)();const k=Symbol("cancel");const w=m.promise.then(()=>k);const S=e.now().getTime();const E=S+(n.expiresInS+Y)*1e3;let u=n.intervalS>0?n.intervalS:
M;let h=0;let l=0;try{for(;;){if(await Promise.race([d(u*1e3).then(()=>null),w])===k){return{kind:"cancelled"}}if(e.now().getTime()>E)return{kind:"expired"};const o=await Promise.
race([C(t,n.deviceCode,c),w]);if(o===k)return{kind:"cancelled"};switch(o.kind){case"ticket":return o;case"pending":h=0;l=0;break;case"slow-down":h=0;u+=T;break;case"\
denied":case"code-signin-off":case"expired":case"invalid":case"malformed":return o;case"rate-limited":l+=1;if(l>=Q)return o;u+=T;break;case"server-error":case"u\
nreachable":h+=1;if(h>=K)return{kind:"unreachable"};break}}}finally{m.dispose()}}export{D as clockTime,he as deviceCredential};
