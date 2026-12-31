import{lstatSync as x}from"node:fs";import{hostname as ee}from"node:os";import{headlessReason as ne}from"../device_mode.js";import{authCommandFor as M,channelCommand as g,
connectCommandFor as re,resolveOnPath as te}from"../install.js";import{AUTH as f,COMMANDS as S,CREDENTIAL as a,DEVICE as C,SIGNIN as t}from"../copy/index.js";import{
LOCAL as ie}from"../copy/local.js";import{GITHUB_SIGNIN as v}from"../copy/sign_in.js";import{credentialFolderWritable as ae,loadCredential as ue}from"../credential.js";
import{EXIT as w}from"../exit.js";import{discover as oe,mcpUrl as G}from"../oauth/discovery.js";import{cliServerOf as de}from"../oauth/cli_signin.js";import{machineLabel as le}from"../oauth/mint.js";
import{loadSession as ce}from"../oauth/session.js";import{authorizedAccessToken as he,HTTP_TIMEOUT_MS as q,mintWithSession as fe,openBrowser as $,signIn as se}from"../oauth/signin.js";
import{credentialsPath as me}from"../paths.js";import{MAX_ROWS as V,recordGate as be,withRecordLock as ke}from"../pending_revoke.js";import{paint as we,renderErrorBlock as W,
truncatePath as O,wrap as y}from"../term.js";import{terminalSafe as T}from"../printable.js";import{credentialProblemBlock as Ne}from"./credential_problem.js";import{
writeLines as d}from"./context.js";import{deviceCredential as z}from"./device_credential.js";import{connectMintBlock as Ie,finishMint as Ee,mintCode as Se,savedChoicesLines as _,
withMintTail as We,withSignInTail as ye,writeAheadOf as Fe}from"./finish_mint.js";import{probeCredential as ve}from"./probe.js";import{canAsk as p}from"../terminal.js";
import{finishMint as sn}from"./finish_mint.js";function A(e){return{...e.scope===void 0?{}:{scope:e.scope},...e.hold===void 0?{}:{hold:e.hold}}}function H(e,n){
if(e.connectPath===void 0)return{};return{...e.connectPath.grantsWritten===true?{savedChoices:true}:{},connectHost:new URL(n).host,onConnectPath:true,typedFixes:j(
e.connectPath)}}function j(e){const n=e.deviceRerun??S.connectDevice;return n===e.rerun?[e.rerun]:[e.rerun,n]}function ge(e){return e.connectPath===void 0?{}:{rerun:e.
connectPath.rerun}}function D(e){return e.connectPath===void 0?{}:{connectPath:e.connectPath}}const K=-1;const P={kind:"failed"};async function Y(e,n){if(n.replace!==
true&&ce(e.home).kind==="ok"){const u=n.verify===true?await he({home:e.home,fetch:n.fetch??fetch,nowMs:()=>e.now().getTime()}):null;if(u===null||u.kind!=="expir\
ed"){d(e.stdout,y(n.forMint===true?t.reusedForMint:t.alreadySignedIn,2));return w.ok}}const i=G(e.env);if(i===null){d(e.stderr,L(e,n.retry,"SIGNIN_SERVICE_NOT_F\
OUND",t.noServerWhat,t.noServerRefusedWhy,void 0,n.savedChoices===true,null,n.onConnectPath===true,n.afterWrites??null,n.typedFixes??null));return w.failure}const r=await se(
{home:e.home,mcpEndpoint:i,fetch:n.fetch??fetch,nowMs:()=>e.now().getTime(),openBrowser:n.openBrowser??$,...n.orgId===void 0?{}:{orgId:n.orgId},...n.deadlineMs===
void 0?{}:{deadlineMs:n.deadlineMs},...n.fallbackToDevice===true?{fallbackOnNoBrowser:true}:{},onAuthorizeUrl:(u,l)=>{d(e.stdout,["",...y(l?t.opening:t.manualLabel,
2),`  ${we(e.colour,"accent",u)}`,...l?y(t.waiting,2):[]])},page:{done:t.browserDone,refused:t.browserRefused}});if(r.kind==="ok"){d(e.stdout,["",...y(t.done,2)]);
return w.ok}if(r.kind==="no-browser")return K;if(r.kind==="superseded"){d(e.stdout,["",...y(t.superseded,2)]);return w.ok}if(r.kind==="mode-changed"){d(e.stderr,
["",...y(ie.switchedMeanwhile,2)]);return w.failure}d(e.stderr,["",..._e(e,n.retry,r,n.savedChoices===true,n.connectHost??null,n.onConnectPath===true,n.afterWrites??
null,n.typedFixes??null)]);return w.failure}function _e(e,n,i,r,u,l,N,o){const c=(s,I,E,F)=>L(e,n,s,I,E,F,r,null,l,N,o);const b=s=>N!==null?`${s} ${t.signInNotSavedTail}`:
ye(s);const h=(s,I,E,F)=>u===null?c(s,I,E,F):L(e,n,s,I,E,f.unreachableFix,r,f.unreachableTried(u),l,N,o);switch(i.kind){case"no-server":if(i.detail==="unreachab\
le"){return h("SIGNIN_SERVICE_NOT_FOUND",t.noServerWhat,t.noServerUnreachableWhy,t.noServerFix)}return c("SIGNIN_SERVICE_NOT_FOUND",t.noServerWhat,t.noServerMalformedWhy,
t.noServerFix);case"denied":return c("SIGNIN_DENIED",t.deniedWhat,b(t.deniedWhy),t.deniedFix);case"timeout":return h("SIGNIN_TIMED_OUT",t.timeoutWhat,b(t.timeoutWhy),
t.timeoutFix);case"rejected":return c("SIGNIN_CLIENT_REFUSED",t.rejectedWhat,t.rejectedWhy,t.rejectedFix);case"unreachable":return h("SIGNIN_UNREACHABLE",t.unreachableWhat,
b(t.unreachableWhy),t.unreachableFix);case"malformed":return c("SIGNIN_ANSWER_UNUSABLE",t.malformedWhat,t.malformedWhy,t.malformedFix);case"busy":return c("SIGN\
IN_BUSY",t.busyWhat,t.busyWhy,t.busyFix)}}function L(e,n,i,r,u,l=t.noServerFix,N=false,o=null,c=false,b=null,h=null){return W({kind:"bad",code:i,what:r,why:[u,...o===
null?[]:[o],...b!==null?b():N?[f.savedChoicesWhy]:[]],fixLabel:l,fixes:[...h!==null?h.map(s=>g(e.env,e.selfPath,s)):[g(e.env,e.selfPath,n==="auth"?S.auth:n==="c\
onnect"?S.connect:S.signIn),...c&&n==="connect"?[g(e.env,e.selfPath,S.connectDevice)]:[]]]},e.colour)}async function dn(e,n,i={},r={}){const u=M(e.env,e.selfPath);
const l=r.connectPath?.rerun??(r.github===void 0?u:`${u} --github ${r.github}`);const N=X(e.home);if(N.kind==="refused"){d(e.stderr,["",...W(N.block,e.colour)]);
return{kind:"failed"}}const o=G(e.env);if(o===null){d(e.stderr,L(e,n,"SIGNIN_SERVICE_NOT_FOUND",t.noServerWhat,t.noServerRefusedWhy,void 0,r.connectPath?.grantsWritten===
true,null,r.connectPath!==void 0,null,r.connectPath!==void 0?j(r.connectPath):r.github===void 0?null:[l]));return{kind:"failed"}}const c=i.fetch??fetch;const b=ue(
{env:e.env,home:e.home});const h=b.kind==="ok"&&b.credential.source==="file"?{credential:b.credential,who:await ve(e,b.credential,c,{record:false})}:null;if(r.connectPath?.
writeAhead!==void 0||r.hold!==void 0){const m=J(e.home,{fixCommand:l,statusCommand:g(e.env,e.selfPath,S.status)});if(m.kind==="refused"){d(e.stderr,["",...W(m.block,
e.colour)]);return{kind:"failed"}}}const s=ne(e.env,i.platform??process.platform);const I=i.openBrowser??(m=>Ue(e.env,i.platform??process.platform)&&$(m));if(r.
device!==true){const m=await oe(o,{fetch:c,timeoutMs:q});const R=m.kind==="ok"?de(m.metadata):null;if(R!==null){const{signInThroughGithub:Z}=await import("./sign_in.js");
return await Z(e,{server:R,endpoint:o,prior:h,rerun:l,github:r.github,noticeShown:r.noticeShown,connectPath:r.connectPath,hold:r.hold,openBrowser:s===null?I:null},
i)}if(r.github!==void 0&&m.kind==="ok")return Pe(e,r.github,r);if(r.renewal===true&&r.github===void 0)return{kind:"unsupported"};if(!p(e)||r.github!==void 0)return Le(
e,m,o,r,l)}const E=s;if(r.device===true||E!==null){return await z(e,{endpoint:o,prior:h,openLink:E===null,...A(r),...D(r)},i)}const F=await Y(e,{...i,retry:n,forMint:true,
...h?.who.kind==="ok"?{orgId:h.who.orgId}:{},...H(r,o),fallbackToDevice:true,openBrowser:I});if(F===K){return await z(e,{endpoint:o,prior:h,openLink:false,...A(
r),...D(r)},i)}if(F!==w.ok){return P}const U=le((i.hostname??ee)());d(e.stdout,["",...y(f.minting(U),2)]);const B=()=>fe(o,U,{home:e.home,fetch:c,nowMs:()=>e.now().
getTime(),mint:{fetch:c,timeoutMs:q}});let k=await B();if(k.kind==="not-authorized"&&(k.authorized.kind==="expired"||k.authorized.kind==="no-session")){if(await Y(
e,{...i,retry:n,forMint:true,...H(r,o),replace:true})!==w.ok){return P}k=await B()}if(k.kind==="ok"){const m=await Ee(e,{minted:k.credential,facts:k.facts,prior:h,
endpoint:o,fetch:c,confirm:r.connectPath?.replacing===true?"always":"on-replace",...ge(r),...D(r),...Fe(r.connectPath),...A(r)});return m.kind==="failed"?P:m}const Q=r.
connectPath===void 0?null:Ie(k,r.connectPath,o,e.now(),f.mintFailedWhat);d(e.stderr,["",...W(Q??{kind:"bad",code:Se(k),what:f.mintFailedWhat,why:[We(Be(k)),..._(
r.connectPath)]},e.colour)]);return P}function ln(e,n,i){d(e.stderr,W({kind:"bad",code:n,what:C.githubConflictWhat,why:[C.githubConflictWhy],fixLabel:C.conflictFix,
fixes:i},e.colour));return w.usage}function Pe(e,n,i){const r=i.connectPath===void 0?M(e.env,e.selfPath):re(e.env,e.selfPath);const u=[v.noNamedAccountWhy,..._(
i.connectPath)];d(e.stderr,["",...W({kind:"bad",code:"SIGNIN_ACCOUNT_UNSUPPORTED",what:v.noNamedAccountWhat(n),why:u,fixLabel:v.noNamedAccountFix,fixes:[r]},e.colour)]);
return{kind:"failed"}}function Le(e,n,i,r,u){const l=n.kind==="ok"?{kind:"bad",code:"SIGNIN_CODE_NEEDS_TTY",what:v.needsNewerServer,why:[],fixLabel:v.needsNewerServerFix,
fixes:[u]}:{kind:"bad",code:"SIGNIN_SERVICE_NOT_FOUND",what:t.noServerWhat,why:n.kind==="unreachable"?[t.noServerUnreachableWhy,f.unreachableTried(new URL(i).host),
...p(e)?[]:[v.sandbox.network],..._(r.connectPath)]:[t.noServerMalformedWhy,..._(r.connectPath)],fixLabel:t.noServerFix,fixes:[u]};d(e.stderr,["",...W(l,e.colour)]);
return{kind:"failed"}}function cn(e,n){const i=X(e);if(i.kind==="refused"||!n.queue)return i;return J(e,n)}function X(e){const n=ae(e);if(n.kind!=="ok")return{kind:"\
refused",block:Ce(n)};const i=me(e);let r=true;try{r=x(i).isFile()}catch(u){r=u.code==="ENOENT"}if(!r)return{kind:"refused",block:Oe(i)};return{kind:"ok"}}function J(e,n){
const i=ke(e,()=>be(e));if(i===null)return{kind:"refused",block:Ae()};if(i.kind==="refused"){if(i.read.kind==="insecure-file")return{kind:"refused",block:Ne(i.read,
n.fixCommand)};return{kind:"refused",block:Te(i.path)}}if(i.rows.length>=V)return{kind:"refused",block:De(n.statusCommand)};return{kind:"ok"}}function Ce(e){const n=`${a.
insecureDirWhyLabel} ${O(T(e.path),60)}`;const i={kind:"bad",code:"CREDENTIAL_FOLDER_UNWRITABLE"};switch(e.kind){case"unwritable":return{...i,what:a.unwritableWhat,
why:[n,a.unwritableWhy],fixLabel:a.unwritableFix,fixes:[S.chmodDirectory]};case"uncreatable":return{...i,what:a.unwritableMissingWhat,why:[n,a.unwritableMissingWhy],
fixLabel:a.unwritableMissingFix};case"not-a-folder":return{...i,what:a.unwritableNotAFolderWhat,why:[a.unwritableNotAFolderWhy],fixLabel:a.notAFileFix}}}function Oe(e){
return{kind:"bad",code:"CREDENTIAL_FILE_UNREADABLE",what:a.notAFileWhat,why:[`${a.insecureFileWhyLabel} ${O(T(e),60)}`,a.notAFileWhy],fixLabel:a.notAFileFix}}function Te(e){
return{kind:"bad",code:"PENDING_REVOKE_UNREADABLE",what:a.queueUnreadableWhat,why:[`${a.insecureFileWhyLabel} ${O(T(e),60)}`,a.queueUnreadableWhy],fixLabel:a.queueUnreadableFix}}
function Ae(){return{kind:"bad",code:"PENDING_REVOKE_BUSY",what:a.queueBusyWhat,why:[a.queueBusyWhy],fixLabel:a.queueBusyFix}}function De(e){return{kind:"bad",code:"\
PENDING_REVOKE_FULL",what:a.queueFullWhat(V),why:[a.queueFullWhy],fixLabel:a.queueFullFix,fixes:[e]}}function Ue(e,n){return n!=="linux"||te(e,"xdg-open")!==null}
function Be(e){switch(e.kind){case"not-authorized":case"unauthorized":case"wrong-client":return f.mintSessionWhy;case"refused":if(e.error==="not_a_member")return f.
mintNotMemberWhy;if(e.error==="rate_limited")return f.mintRateLimitedWhy;return f.mintRefusedWhy;case"unreachable":return f.mintUnreachableWhy;case"malformed":return f.
mintMalformedWhy}}export{K as NO_BROWSER,dn as browserCredential,sn as finishMint,Be as mintWhy,J as queuePreflight,ln as refuseNamedDevice,Y as signInBeat,cn as signInPreflight,
X as stateDirPreflight};
