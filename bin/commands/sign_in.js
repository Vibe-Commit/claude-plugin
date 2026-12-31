import{hostname as te}from"node:os";import{isAffirmative as re}from"../consent.js";import{AUTH as D,COMMANDS as v,CONNECT as R,SIGNIN as a}from"../copy/index.js";
import{LOCAL as oe}from"../copy/local.js";import{GITHUB_SIGNIN as t,NOTICE as H}from"../copy/sign_in.js";import{envTokenSet as ae,loadCredential as T}from"../credential.js";
import{loadedFingerprints as se,metaFor as ce,recordCredentialMeta as de}from"../credential_meta.js";import{gitRemoteUrl as ue}from"../git.js";import{findGithubAccount as le,
sshHostOf as me}from"../github_account.js";import{isGithubLogin as K,sameLogin as b}from"../github_login.js";import{channelCommand as fe,signInAsCommandFor as p}from"../install.js";
import{approveInBrowser as he,approveWithKey as we}from"../oauth/cli_signin.js";import{endSession as Y}from"../oauth/end_session.js";import{renderPage as ke,showPage as Ie}from"../oauth/local_page.js";
import{machineLabel as ge,mintUrl as ye,requestMint as Ne}from"../oauth/mint.js";import{retireCredential as Ae,selfRevokeOutcome as Se}from"../oauth/retire.js";
import{beginSignIn as _e,loadSession as $,saveSignIn as V}from"../oauth/session.js";import{HTTP_TIMEOUT_MS as ve,SIGNIN_DEADLINE_MS as We}from"../oauth/signin.js";
import{credentialFingerprint as M}from"../post.js";import{noticeLines as Ee}from"./notice.js";import{paint as q,renderErrorBlock as L,wrap as f}from"../term.js";
import{canAsk as _}from"../terminal.js";import{recordedAccount as Fe,recordedSince as Te}from"../upload_account.js";import{CLIENT_VERSION as pe}from"../version.js";
import{forgetOldAccount as Me,printSwitch as Le}from"./account_switch.js";import{mintWhy as Ce}from"./browser_credential.js";import{writeLines as u}from"./context.js";
import{connectMintBlock as Ge,mintCode as Pe,saveForAccount as Be,savedChoicesLines as Oe,withMintTail as z}from"./finish_mint.js";const J={asked:6e4,unasked:3e4};
function Q(e){const n=Fe(e);if(n!==null)return n;const i=$(e);if(i.kind==="ok"&&i.session.account!==void 0)return i.session.account;const o=T({env:{},home:e});const r=o.
kind==="ok"?ce(e,M(o.credential))?.account??null:null;return r!==null&&K(r)?r:null}const W={kind:"failed"};const C={kind:"declined"};const G=(e,n)=>({fetch:n.fetch??
fetch,timeoutMs:ve,nowMs:()=>e.now().getTime()});function N(e,n,i){u(e.stderr,["",...L({kind:"bad",...i,why:[...i.why,...Oe(n)]},e.colour)]);return W}async function X(e,n){
try{return await e.ask(n)}catch{return null}}const Z=async(e,n)=>re(await X(e,`  ${n} ${q(e.colour,"muted",R.consentAnswers)} `)??"");async function Ue(e,n){for(let i=0;i<
3;i+=1){const o=await X(e,`  ${t.accountPrompt(n)}`);if(o===null)return void 0;const r=o.trim().replace(/^@/,"");if(r==="")return n;if(K(r))return r;u(e.stdout,
f(t.notALogin,2))}return void 0}async function wn(e,n,i){const o=_(e);const r=$(e.home);const d=r.kind!=="ok"||r.session.machineId===void 0;if(o&&d&&n.noticeShown!==
true){u(e.stdout,["",...Ee(e.colour),""]);if(!await Z(e,R.consentPrompt)){u(e.stdout,["",...f(t.notAgreed,2)]);return C}}const s=await le({named:n.github??null,
signedIn:Q(e.home),cwd:e.cwd,env:e.env});let l=s?.login??null;let m=s?.source==="flag"||s?.source==="signed-in";if(o&&!m){const c=await Ue(e,l);if(c===void 0){u(
e.stdout,["",...f(t.notAgreed,2)]);return C}m=c!==null&&c!==l;l=c}const I=await _e(e.home);if(I.kind==="busy")return N(e,n.connectPath,{code:"SIGNIN_BUSY",what:a.
busyWhat,why:[a.busyWhy],fixLabel:a.busyFix,fixes:[n.rerun]});const w={label:ge((i.hostname??te)()),cliVersion:pe,hadTerminal:o};const A=c=>({server:n.server,endpoint:n.
endpoint,attempt:I.attempt,machine:w,account:l,mustMatch:m,keyFingerprint:c,firstTime:d,rerun:n.rerun,endsAtMs:e.now().getTime()+(i.deadlineMs??We)});let y=null;
if(l!==null){const c=l;const g=me(ue(e.cwd)??"");const k=await we(n.server,{login:c,machine:w,home:e.home,env:e.env,sshHosts:[...new Set(["github.com",...g===null?
[]:[g]])],canAsk:o,keyWaitMs:i.keyWaitMs??(o?J.asked:J.unasked),onSigning:()=>u(e.stdout,["",...f(t.withKey(c),2),...o?f(t.unlockKey,2):[]])},G(e,i));if(k.kind===
"approved")return await ee(e,A(null),k.approved,null,n,i);if(k.kind==="account-disabled")return j(e,n.connectPath);y=k.keyFingerprint??null;const S={"no-account":t.
noAccount(c),"no-key":t.noKey(c),"not-signed":t.notSigned,server:t.keyFailed}[k.why];u(e.stdout,["",...f(y===null?S:t.machineRevoked,2)]);if(k.why==="no-account"&&
!m)l=null}if(n.openBrowser===null)return P(e,n,l);if(!o){const{signInInBackground:c}=await import("./background_sign_in.js");return await c(e,A(y),i)}return await De(
e,A(y),n,i,c=>{u(e.stdout,["",...f(t.opening,2),`  ${q(e.colour,"accent",c)}`,...f(t.waiting,2)])})}function j(e,n){return N(e,n,{code:"SIGNIN_ACCOUNT_DISABLED",
what:t.disabledWhat,why:[t.disabledWhy]})}function P(e,n,i){const o=i===null;return N(e,n.connectPath,{code:"SIGNIN_NO_WAY_IN",what:t.noWayInWhat,why:o?[t.noAccountFound]:
[t.noWayInForwardFix],fixLabel:o?t.nameAccountFix:t.noWayInKeyFix,fixes:[o?p(e.env,e.selfPath,v.accountShape):n.rerun]})}const E={title:t.pageFailedTitle,lines:[
t.pageFailed],links:[]};const x=(e,n,i)=>({title:t.pageTitle(n.account),lines:[i,...e.firstTime?H.lines:[]],links:e.firstTime?H.links:[]});async function De(e,n,i,o,r){
const d=i.openBrowser;if(d===null)return P(e,{connectPath:i.connectPath,rerun:n.rerun},n.account);const s=await he(n.server,{login:n.account,machine:n.machine,keyFingerprint:n.
keyFingerprint,deadlineMs:Math.max(1,n.endsAtMs-e.now().getTime()),openBrowser:d,onUrl:r,failed:E,notOurs:a.browserRefused},G(e,o));if(s.kind==="approved")return await ee(
e,n,s.approved,s.show,i,o);return Re(e,n,s,i.connectPath)}function Re(e,n,i,o){const r=(d,s,l,m)=>N(e,o,{code:d,what:s,why:[z(l)],fixLabel:m,fixes:[n.rerun]});switch(i.
kind){case"no-browser":return P(e,{connectPath:o,rerun:n.rerun},n.account);case"timeout":return r("SIGNIN_TIMED_OUT",a.timeoutWhat,a.timeoutWhy,a.timeoutFix);case"\
denied":if(i.error==="account_disabled")return j(e,o);if(i.error==="access_denied")return r("SIGNIN_DENIED",a.deniedWhat,t.deniedWhy,a.deniedFix);return r("SIGN\
IN_UNREACHABLE",a.unreachableWhat,t.serverErrorWhy,a.deniedFix);case"rejected":return r("SIGNIN_CLIENT_REFUSED",a.rejectedWhat,a.rejectedWhy,a.deniedFix);case"u\
nreachable":return r("SIGNIN_UNREACHABLE",a.unreachableWhat,a.unreachableWhy,a.unreachableFix);case"malformed":return r("SIGNIN_ANSWER_UNUSABLE",a.malformedWhat,
a.malformedWhy,a.deniedFix)}}async function ee(e,n,i,o,r,d){const s=G(e,d);const l=h=>fe(e.env,e.selfPath,h);const m=()=>Y(n.server.endpoints.revocation_endpoint,
i.tokens.refresh,s);if(n.mustMatch&&n.account!==null&&!b(i.account,n.account)){await m();await o?.({...E,lines:[t.wrongAccountWhat(i.account,n.account),t.pageFailed]});
return N(e,r.connectPath,{code:"SIGNIN_WRONG_ACCOUNT",what:t.wrongAccountWhat(i.account,n.account),why:[t.wrongAccountWhy],fixLabel:t.wrongAccountFix,fixes:[n.rerun,
p(e.env,e.selfPath,i.account)]})}if(_(e)){await o?.(x(n,i,t.pageBackToTerminal));if(r.hold===void 0){u(e.stdout,[""]);if(!await Z(e,t.confirm(i.account))){u(e.stdout,
["",...f(await m()?t.declined:t.declinedNotEnded(l(v.machines)),2)]);return C}}}const I=await Ne(ye(n.endpoint),i.tokens.access,n.machine.label,s);if(I.kind!=="\
ok"){await m();if(!_(e))await o?.(E);const h=r.connectPath===void 0?null:Ge(I,r.connectPath,n.endpoint,e.now(),D.mintFailedWhatDevice);if(h===null)return N(e,r.
connectPath,{code:Pe(I),what:D.mintFailedWhatDevice,why:[z(Ce(I))],fixLabel:a.deniedFix,fixes:[n.rerun]});u(e.stderr,["",...L(h,e.colour)]);return W}const{credential:w,
facts:A}=I;const y={tokens:i.tokens,issuer:n.server.issuer,tokenEndpoint:n.server.tokenEndpoint,attempt:n.attempt,account:i.account,machineId:i.machineId,uploadCredential:M(
w),signedInAtMs:s.nowMs()};const c=()=>void de(e.home,M(w),{expires_at:A.expiresAt,credential_id:A.credentialId,org_id:null,account:i.account,seen_at:e.now().toISOString()},
se(e.home,e.env));if(r.hold!==void 0){if(!r.hold.record(w,n.endpoint))return{kind:"unrecorded",revoked:await m()};c();u(e.stdout,["",...f(t.held(i.account),2)]);
const h=async ie=>{const U=await V(e.home,y,ie);if(U.kind!=="saved")return"not-saved";await ne(n,{session:U.replaced,credential:null},w,false,s);return"saved"};
return{kind:"held",credential:w,signIn:{save:h,end:m}}}const g={account:Q(e.home),sinceMs:Te(e.home)};const k={credential:null};const S=await V(e.home,y,()=>{const h=T(
{env:{},home:e.home});k.credential=h.kind==="ok"?h.credential:null;Be(e,w,i.account,r.prior);return true});if(S.kind!=="saved"){await m();if(!_(e))await o?.(E);
if(S.kind==="busy")return N(e,r.connectPath,{code:"SIGNIN_BUSY",what:a.busyWhat,why:[a.busyWhy],fixLabel:a.busyFix,fixes:[n.rerun]});if(S.kind==="mode-changed"){
u(e.stderr,["",...f(oe.switchedMeanwhile,2)]);return W}u(e.stdout,["",...f(a.superseded,2)]);const h=T({env:{},home:e.home});return h.kind==="ok"?{kind:"saved",
credential:h.credential}:W}c();const F=g.account!==null&&!b(g.account,i.account);if(F)Me(e.home);const B=await ne(n,{session:S.replaced,credential:k.credential},
w,F,s);u(e.stdout,["",...L({kind:"ok",what:t.signedIn(i.account),why:[...i.newAccount?[t.newAccount]:[],...B==="ended"?[]:[B==="other-server"?t.otherServer:t.earlierNotEnded(
l(v.machines))],...ae(e.env)?[t.envTokenUploads]:[]]},e.colour),..._(e)?[]:f(t.otherAccount(p(e.env,e.selfPath,v.accountShape)),4)]);if(F&&g.account!==null)Le(e,
{was:g.account,now:i.account,sinceMs:g.sinceMs});const O=x(n,i,t.pageSignedIn);if(o!==null){if(!_(e))await o(O)}else if(n.firstTime&&r.openBrowser!==null){await Ie(
ke(O),r.openBrowser)}return{kind:"saved",credential:w,signedInAs:{account:i.account,machineId:i.machineId}}}async function ne(e,n,i,o,r){if(n.session!==null&&n.
session.issuer!==e.server.issuer)return"other-server";let d=n.credential===null;if(n.credential!==null){d=!o&&(await Ae(e.endpoint,i,n.credential,r)).kind==="re\
tired";if(!d)d=["retired","gone"].includes((await Se(e.endpoint,n.credential,r)).kind)}if(n.session===null)return d?"ended":"not-ended";const s=await Y(e.server.
endpoints.revocation_endpoint,n.session.tokens.refresh,r);return s&&(d||n.session.machineId!==void 0)?"ended":"not-ended"}export{De as signInInBrowser,wn as signInThroughGithub,Q as signedInAccount};
