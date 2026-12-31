import{AGENT_NAMES as $}from"../copy/history_tools.js";import{AUTH as t,COMMANDS as A,DEVICE as m,PICKER as v,SIGNIN as U,URLS as _}from"../copy/index.js";import{
renderVerbHelp as H}from"../verb_help.js";import{authCommandFor as c,channelCommand as p}from"../install.js";import{writeLines as u}from"./context.js";import{refuseNamedDevice as V}from"./browser_credential.js";
import{EXIT as s}from"../exit.js";import{INGEST_TOKEN_PREFIX as M,IngestCredential as K}from"../credential.js";import{isCaptureAllowed as X,ownerOfSlug as Y,readGrants as j}from"../consent.js";
import{onceRepoSlug as z}from"../git.js";import{machineCapture as B,machineSummary as q,offersStillGranted as J}from"../machine_state.js";import{credentialsPath as Q}from"../paths.js";
import{setupState as Z}from"../setup_state.js";import{resolveProjectKeys as x}from"../project.js";import{paint as ee,renderErrorBlock as w,tildePath as ne,wrap as h}from"../term.js";
import{verbStartRetryRuns as re}from"../verb_start.js";import{bareTokens as te,flagValue as oe}from"../args.js";import{canAsk as C}from"../terminal.js";import{saveForAccount as ie}from"./finish_mint.js";
import{forgetOldAccount as ae}from"./account_switch.js";import{sameLogin as le}from"../github_login.js";import{recordedAccount as se}from"../upload_account.js";
import{printUnasked as F,startUnasked as W}from"./unasked.js";import{probeCredential as ue}from"./probe.js";const G="--stdin";const k="--paste";const y="--devic\
e";async function $e(e,n,r={}){const d=te("auth",n);if(d.length>0){u(e.stderr,w({kind:"bad",code:"CREDENTIAL_IN_ARGV",what:t.argvWhat,why:[t.argvWhy],fixLabel:t.
argvFix,fixes:[p(e.env,e.selfPath,A.authPaste),t.argvFixStdin(c(e.env,e.selfPath))]},e.colour));return s.usage}if(n.includes("--help")||n.includes("-h")){const l="\
auth";u(e.stdout,H(l));return s.ok}const i=!n.includes(G)&&!n.includes(y)&&!C(e)&&r.readPiped!==void 0?await r.readPiped():null;const f=i!==null&&i.trim()===""&&
!n.includes(k)&&r.browser!==void 0;const a=!f&&(n.includes(G)||!C(e));if(n.includes(y)&&(a||n.includes(k))){u(e.stderr,w(a?{kind:"bad",code:"SIGNIN_CODE_NEEDS_T\
TY",what:m.needsTerminalWhat,why:[m.needsTerminalWhy],fixLabel:m.needsTerminalFix,fixes:[m.needsTerminalCommand(c(e.env,e.selfPath))]}:{kind:"bad",code:"AUTH_FL\
AGS_CONFLICT",what:m.conflictWhat,why:[m.conflictWhy],fixLabel:m.conflictFix,fixes:[c(e.env,e.selfPath),`${c(e.env,e.selfPath)} ${k}`]},e.colour));return s.usage}
const o=oe(n,"--github");if(n.includes(y)&&o!==null){const l=c(e.env,e.selfPath);return V(e,"AUTH_FLAGS_CONFLICT",[`${l} --github ${o}`,`${l} ${y}`])}const N=re(
"auth",n,e);const P=c(e.env,e.selfPath);const L=o!==null&&!a&&!n.includes(k)?{fixLabel:U.deniedFix,fixes:[`${P} --github ${o}`]}:{fixLabel:t.mintFix(_.settings),
fixes:t.mintCommands(P)};if(!a&&!n.includes(k)&&r.browser!==void 0){const l=await r.browser(e,"auth",{device:n.includes(y),...o===null?{}:{github:o}});if(l.kind===
"saved")return await R(e,r,a,l.notes,l.signedInAs??null);if(l.kind==="declined")return s.failure;if(l.kind==="waiting")F(e,{...W(),waiting:l.firstTime?"first":"\
renewal"},true);if(f||l.kind==="waiting")return s.failure;u(e.stdout,["",...h(t.pasteInsteadLabel,2),`  ${ee(e.colour,"accent",_.settings)}`,""])}const O=a?i??await(r.
readStdin??(()=>Promise.resolve("")))():await(r.readSecret??(()=>Promise.resolve("")))(t.prompt);const S=O.trim();if(S===""){u(e.stderr,w({kind:"bad",code:"CRED\
ENTIAL_EMPTY",what:t.emptyWhat,why:[N?t.emptyWhyAfterSignIn:t.emptyWhy],...L},e.colour));return s.failure}if(!S.startsWith(M)){u(e.stderr,w({kind:"bad",code:"CR\
EDENTIAL_NOT_INGEST",what:t.wrongClassWhat,why:[N?t.wrongClassWhyAfterSignIn:t.wrongClassWhy],...L},e.colour));return s.failure}const T=(await import("./browser_credential.js")).
stateDirPreflight(e.home);if(T.kind==="refused"){u(e.stderr,w(T.block,e.colour));return s.failure}const E=new K(S,"file");const b=r.account===void 0?null:await ue(
e,E,r.account.fetch,{record:false});const g=se(e.home);ie(e,E,b?.kind==="ok"?b.account:null,null);const I=b?.kind==="ok"?b.account:null;if(g!==null&&I!==null&&!le(
g,I))ae(e.home);return await R(e,r,a)}function fe(e,n,r){if(e.kind==="checked"&&e.noAgentHooks)return h(t.setupNoAgentHooks(r),2);if(e.kind==="checked"&&e.onlyAbsent!==
null)return h(t.setupAgentNotSetUp(n,$[e.onlyAbsent],r),2);if(e.kind==="checked"&&e.repair)return h(t.setupRepairs(n,r),2);return h(v.authStays(n),2)}function de(e,n){
const r=x(e.cwd);const d=r!==null&&X(e.home,r,z(r.worktree));const i=Z({home:e.home,env:e.env,selfPath:e.selfPath,grantsOn:true,toplevels:r!==null&&d?[r.worktree]:
[],syncUnauthorized:false});return fe(i,n,p(e.env,e.selfPath,A.connect))}function me(e,n){if(n.kind==="on")return de(e,q(n));return h(t.setupNoAgentHooks(p(e.env,
e.selfPath,A.connect)),2)}function he(e){const n=J(e.home);const r=n.filter(o=>o.kind==="owner").map(o=>o.value);const d=new Set(r);const i=n.filter(o=>o.kind===
"repo"&&!d.has(Y(o.value))).length;const f=n.filter(o=>o.kind==="folder").length;if(r.length+i+f===0)return null;const a=v.summary(r.length,i,f);return h(t.earlierNotOffered(
a,p(e.env,e.selfPath,A.backfill)),2)}async function R(e,n,r,d=[],i=null){const f=r?null:B(e.home);const a=f===null?[]:["",...me(e,f)];const o=r||i!==null&&!C(e)?
null:he(e);if(i!==null){u(e.stdout,[...a,...o===null?[]:["",...o]]);if(!C(e))F(e,{...W(),signedInAs:i},true);await D(e,n);return s.ok}u(e.stdout,[...w({kind:"ok",
what:t.savedWhat,why:[t.savedWhy(ne(Q(e.home),e.home)),...d],...r?{fixLabel:t.nextLabel,fixes:[p(e.env,e.selfPath,t.nextCommand)]}:{}},e.colour),...a,...o===null?
[]:["",...o]]);if(!r)await D(e,n);return s.ok}async function D(e,n){if(n.account===void 0)return;const r=j(e.home);if(r.kind!=="ok"||r.grants.synced_at===null)return;
await(await import("../grants_verb.js")).syncForVerb(e,false,n.account)}export{$e as auth,fe as setupStayLines};
