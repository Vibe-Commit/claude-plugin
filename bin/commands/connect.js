import{noteDisclosureShown as Ze}from"../commit_scope_notice.js";import{setupState as Ie}from"../setup_state.js";import{choiceSaved as se,forgetOffer as Qe,machineCapture as ue}from"../machine_state.js";
import{ARGS as L,AUTH as G,CONNECT as d,PICKER as M,SETUP as Se,COMMANDS as S,AGENT_HOOKS as A,COMMIT_HOOK as P,HELP as xe,PATH_CLASH as E,REJECTED as Te,DEVICE as Pe,
RUNTIME as V,SIGNIN as en,URLS as U,relativeAge as nn}from"../copy/index.js";import{dialectFor as Le}from"../agents/registry.js";import{TEST_CAPTURE_RECENT_MS as rn}from"../agents/types.js";
import{grantProject as Ee,grantsUnreadable as tn,isAffirmative as on,isCaptureAllowed as R,isLocalSlug as de,normalizeSlug as an}from"../consent.js";import{envTokenSet as _,
loadCredential as fe}from"../credential.js";import{EXIT as c}from"../exit.js";import{onceRepoSlug as Ae,onceStrictRepoSlug as ln,resolveRepoSlug as j}from"../git.js";
import{shownToken as sn}from"../args.js";import{hookBudgetMs as un,readSpan as dn,recordCutter as fn,wait as hn,DEFAULT_HOOK_BUDGET_MS as cn}from"../hooks/entry.js";
import{claimSessionWriter as mn}from"../hooks/fire_lock.js";import{closeSpecOf as wn,unreadableSubagents as gn}from"../close_session.js";import{SESSION_BEAT_MS as kn,
SESSION_LOCK_STALE_MS as pn}from"../replay.js";import{dialectIsolates as vn,findSubagentTranscriptsChecked as Oe,loadTargetRecord as bn,resolveTargets as yn}from"../session_targets.js";
import{hookFired as Cn,repliesEnded as In,runsThisCommand as Sn}from"../unhooked.js";import{agentHookVerdicts as Tn,installAgentHooks as Pn}from"../agent_install.js";
import{staysPut as Ln}from"../history_tools.js";import{noteHookClones as En}from"../hook_clones.js";import{authCommandFor as Ne,channelCommand as C,classifyInstall as An,
connectCommandFor as We,installChannel as Re,installPostCommitHook as On}from"../install.js";import{clientAt as Nn}from"../client_copies.js";import{closeSync as Wn,
openSync as Rn,readSync as _n,realpathSync as Y,statSync as Fn}from"node:fs";import{replayDecision as Dn}from"../policy.js";import{readSpoolUnion as Mn}from"../spool_union.js";
import{fileState as _e,loadSessionState as Bn}from"../state.js";import{deliver as Hn,credentialFingerprint as Un,ingestUrl as $n,isHeldDelivery as zn}from"../post.js";
import{resolveProjectKeys as Fe}from"../project.js";import{modeAt as De}from"../mode.js";import{isStillLocals as Me}from"../typed_prompts.js";import{meetsNodeFloor as Kn,
NODE_FLOOR_TEXT as Gn}from"../runtime.js";import{credentialsPath as Vn}from"../paths.js";import{terminalSafe as O}from"../printable.js";import{paint as T,renderErrorBlock as b,
tildePath as jn,truncatePath as $,wrap as g}from"../term.js";import{isWorking as Yn,setupReportLines as qn}from"../setup_report.js";import{renderVerbHelp as Jn}from"../verb_help.js";
import{credentialProblem as Xn,credentialProblemBlock as Zn,rejectedCredentialBlock as Qn,replaceableInline as xn}from"./credential_problem.js";import{probeCredential as er}from"./probe.js";
import{canAsk as z}from"../terminal.js";import{GITHUB_SIGNIN as nr}from"../copy/sign_in.js";import{noticeLines as rr}from"./notice.js";import{applyTools as q,chooseTools as K,
nextStep as tr,startTools as or,toolsExit as ir}from"./agent_tools.js";import{endUnasked as ar,folderName as J,noteSignIn as X,nothingCaptured as lr,startUnasked as he}from"./unasked.js";
import{writeLines as h}from"./context.js";import{connectRetryCommand as Be}from"./connect_retry.js";import{refuseNamedDevice as sr,signInBeat as ur,signInPreflight as dr}from"./browser_credential.js";
async function At(e,n={},r={}){if(n.help===true){const i="connect";h(e.stdout,Jn(i));return c.ok}if(n.device===true&&!e.stdinIsTty){h(e.stderr,b({kind:"bad",code:"\
SIGNIN_CODE_NEEDS_TTY",what:Pe.needsTerminalWhat,why:[Pe.needsTerminalWhy],fixLabel:d.deviceNeedsTerminalFix,fixes:[C(e.env,e.selfPath,S.connectDevice)]},e.colour));
return c.usage}if(n.device===true&&n.github!=null){const i=u=>C(e.env,e.selfPath,u);return sr(e,"CONNECT_ARGS_CONFLICT",[i(S.connectGithub(n.github)),i(S.connectDevice)])}
if(!Kn(e.nodeVersion)){h(e.stderr,b({kind:"bad",code:"NODE_TOO_OLD",what:V.floorWhat,why:[`${V.floorWhyPrefix} ${Gn} ${V.floorWhyMiddle} ${e.nodeVersion}.`],fixLabel:V.
floorFix,fixes:[We(e.env,e.selfPath)]},e.colour));return c.failure}if(n.mode!==void 0||De(e.home)==="local")return await(await import("./connect_local.js")).connectInMode(
e,n,r);const t=Sr(e,n);if(t!==null){const i=!z(e)&&t.kind==="bad"&&t.code==="CREDENTIAL_FOLDER_UNWRITABLE";h(e.stderr,b(i?{...t,why:[...t.why,nr.sandbox.home]}:
t,e.colour));return c.notConnected}if(n.agents!=null&&(n.names??[]).length===0&&se(e.home))return await fr(e,n,r);if(n.names!==void 0&&n.names.length>0)return await mr(
e,n.names,n,r);const o=Fe(e.cwd);if(o===null||me(e)){let i=null;if(o!==null){const u=j(o.worktree);if(!de(u))i={slug:u,toplevel:o.worktree,kind:"folder"}}return await(await import("./connect_picker.js")).
connectPicker(e,n,r,i)}const l=Ae(o.worktree);if(de(l()))return await He(e,o,n,r,false);if(tn(e.home)){h(e.stderr,br(e,v(e,n)));return c.failure}if(R(e.home,o,l)){
h(e.stdout,g(d.alreadyConnected(l()),2));if(e.stdinIsTty&&e.stdout.isTTY===true){return await(await import("./connect_picker.js")).connectPicker(e,n,r,{slug:l(),
toplevel:o.worktree,kind:"repo"},o)}return await kr(e,o,r,n)}return await(await import("./connect_picker.js")).connectPicker(e,n,r,{slug:l(),toplevel:o.worktree,
kind:"repo"},o)}const ce=(e,n,r)=>or(e,r.tools,n.agents??null,n.agentFlag??null,se(e.home));async function fr(e,n,r){const t=z(e)?null:he(n);const o=ce(e,n,r);if(o!==
null)await K(e,o,"no");await q(e,o);cr(e,n);const l=await ee(e,r,n,void 0,{renew:await x(e,n,r)});if(t!==null)X(t,l);return B(e,l.kind==="exit"?l.code:c.ok,o,t,
n)}const hr=["cursor","pi"];function cr(e,n){const r=hr.filter(o=>n.agents?.includes(o)===true);if(r.length===0||ue(e.home).kind!=="on"||!Ln(e))return;const t=Tn(
e.home,e.env,e.selfPath).filter(o=>r.includes(o.agentId)&&(o.kind!=="readable"||o.ours!=="all"||o.stale)).map(({agentId:o})=>o);if(t.length===0)return;oe(e,true);
te(e,v(e,n),null,true,t)}function B(e,n,r,t,o){if(t!==null)return ar(e,t,false,n,r);if(o.noBackfill===true)Qe(e.home);const l=n===c.ok?tr(e,r)??lr(e,null):null;
if(l!==null)h(e.stdout,["",...g(l,2)]);return ir(n,r)}async function He(e,n,r,t,o){const l=z(e)?null:he(r);const i=ce(e,r,t);const u=o&&i?.setUp===true?"no":"ye\
s";if(R(e.home,n,Ae(n.worktree))){h(e.stdout,g(d.alreadyConnectedLocal,2));if(t.account!==void 0)await(await import("../grants_verb.js")).syncForVerb(e,false,t.
account);if(i!==null&&!await K(e,i,u))return Q(e);return B(e,await we(e,n,r,t,false,l===null?void 0:null,l,false,i),i,l,r)}if(l!==null){if(!o&&se(e.home)){l.leftOut=
{name:J(n.worktree,e.home),add:Z,turnedOff:false};const f=await ee(e,t,r,void 0,{renew:await x(e,r,t)});X(l,f);await q(e,i);return B(e,f.kind==="exit"?f.code:c.
ok,i,l,r)}Ee(e.home,n.consent,e.now());l.added.push({name:J(n.worktree,e.home),off:""});if(i!==null)await K(e,i,u);return B(e,await we(e,n,r,t,true,null,l,false,
i),i,l,r)}if(i!==null&&!await K(e,i,u))return Q(e);h(e.stdout,Cr(e,false));Ze();const a=r.noBackfill===true?null:Je(e,n.worktree);if(a?.fresh&&a.age!==null){h(e.
stdout,["",...g([M.grantScopeCheck(a.agent,M.activeAgo(a.age)),M.grantScopeEndChecked].join(" "),2),""])}const s=await pr(e,`  ${d.consentPrompt} ${T(e.colour,"\
muted",d.consentAnswers)} `);if(s===null)return Q(e);if(!on(s)){h(e.stdout,["",...g(d.declined,2)]);return c.ok}Ee(e.home,n.consent,e.now());return B(e,await we(
e,n,r,t,true,a,null,true,i),i,null,r)}async function mr(e,n,r,t){const o=await wr(e,n,r);if(o.kind==="exit")return o.code;if(o.kind==="clone")return await He(e,
o.keys,r,t,true);return await(await import("./connect_picker.js")).connectPicker(e,r,t,o.here,o.keys,o.named)}async function wr(e,n,r){const t=f=>({kind:"exit",
code:f});const{checkName:o,fixTarget:l}=await import("../picker.js");const i="connect";const u=[];for(const f of n){if(f===Z)continue;const w=o(f);if(!w.ok){const m=l(
f);const p=m===null?L.helpCommand("connect"):`vibecommit connect ${m}`;h(e.stderr,b({kind:"bad",code:"UNRECOGNIZED_ARGUMENT",what:L.unrecognizedWhat(sn(f),i),why:[
d.nameWhy,L.nothingRead],fixLabel:m===null?L.fixLabel:L.fixLabelCorrected,fixes:[C(e.env,e.selfPath,p)]},e.colour));return t(c.usage)}u.push({token:f,kind:w.kind,
key:w.key})}if(r.typed===true&&n.length>0){h(e.stderr,b({kind:"bad",code:"CONNECT_ARGS_CONFLICT",what:d.argsConflictWhat,why:[d.argsConflictWhy],fixLabel:d.argsConflictFix,
fixes:[gr(e,n,r)]},e.colour));return t(c.usage)}const a=Fe(e.cwd);let s=null;if(a!==null){const f=j(a.worktree);if(!de(f))s={slug:f,toplevel:a.worktree,kind:me(
e)?"folder":"repo"}}if(n.includes(Z)){if(s!==null)u.push({token:s.slug,kind:"repo",key:an(s.slug)});else if(me(e))return t(Ue(e,d.hereIsHome));else if(a===null)
u.push({token:J(Y(e.cwd),e.home),kind:"folder",key:Y(e.cwd)});else if(n.length>1)return t(Ue(e,d.hereGoesAlone));else return{kind:"clone",keys:a}}return{kind:"n\
ames",named:u,here:s,keys:a}}const Z=".";function Ue(e,n){const r="connect";h(e.stderr,b({kind:"bad",code:"UNRECOGNIZED_ARGUMENT",what:L.unrecognizedWhat(Z,r),why:[
n,L.nothingRead],fixLabel:L.fixLabel,fixes:[C(e.env,e.selfPath,L.helpCommand(r))]},e.colour));return c.usage}function gr(e,n,r){return Be(e.env,e.selfPath,n,r)}
async function kr(e,n,r,t){const o=v(e,t);let l=false;if(r.account!==void 0){const f=await(await import("../grants_verb.js")).syncForVerb(e,false,r.account);l=f.
kind==="ran"&&f.result.kind==="unauthorized"}const i=Ie({home:e.home,env:e.env,selfPath:e.selfPath,grantsOn:ue(e.home).kind==="on",toplevels:[n.worktree],syncUnauthorized:l},
r.setup);if(i.kind==="checked"){const f=Re(e.env,e.selfPath).kind==="plugin";const w=i.commitHooks.some(I=>I.writable&&(I.stale||I.state.kind==="off"||!f&&I.state.
kind==="foreign"));const m=i.agents.length>0||i.noAgentHooks;const p=w||m;oe(e,p);const D=w?pe(e,n.worktree):null;if(m)te(e,o,D,p);else Ye(e,{work:p,commit:D,rows:[],
agentBlocks:[]})}else if(i.kind==="unknown"){oe(e,true);te(e,o,pe(e,n.worktree),true)}const u=ce(e,t,r);if(u!==null&&!await K(e,u,"yes"))return Q(e);await q(e,u);
const a=he(t);const s=await ee(e,r,t,"repos",{renew:await x(e,t,r)});X(a,s);if(a.signedInAs!==null&&r.account!==void 0)await(await import("../grants_verb.js")).
syncForVerb(e,false,r.account,{unasked:true});return B(e,s.kind==="exit"?s.code:c.ok,u,z(e)?null:a,t)}function me(e){if(e.home==="")return false;try{return Y(e.
cwd)===Y(e.home)}catch{return false}}async function pr(e,n){try{return await e.ask(n)}catch{return null}}function Q(e){h(e.stdout,vr());return c.failure}function vr(){
return["","",...g(M.cancelled,2)]}function br(e,n){return yr(e.colour,n)}function yr(e,n){return b({kind:"bad",code:"GRANTS_UNREADABLE",what:d.grantsUnreadableWhat,
why:[d.grantsUnreadableWhy],fixLabel:d.grantsUnreadableFixLabel,fixes:[n]},e)}async function we(e,n,r,t,o,l,i=null,u=false,a=null){oe(e,true);te(e,v(e,r),pe(e,n.
worktree),true);await q(e,a);const s=await x(e,r,t);if(r.signIn===true&&!s){const w=await ur(e,{retry:"sign-in",typedFixes:[v(e,r)],verify:true,afterWrites:()=>Pr(
e),...t.fetch===void 0?{}:{fetch:t.fetch}});if(w!==c.ok){h(e.stdout,$e(e,v(e,r)));return w}}const f=await ee(e,t,r,void 0,{renew:s,noticeShown:u});if(i!==null)X(
i,f);if(f.kind==="exit"){h(e.stdout,$e(e,v(e,r)));return f.code}return await Wr(e,n,f.credential,f.unconfirmed,r,o,l,a)}function $e(e,n){if(!z(e))return[];const r=Ie(
{home:e.home,env:e.env,selfPath:e.selfPath,grantsOn:true,toplevels:[],syncUnauthorized:false});if(r.kind!=="checked"||!r.noCredential)return[];return["",...g(M.
endingUnfinished(n),2)]}function Cr(e,n){const r=Math.max(d.consentDocsLabel.length,d.consentBundleLabel.length)+4;return[...g(n?d.consentHeadingPicker:d.consentHeading,
2),...n?g(d.consentScope,2):[],"",...g(d.consentDetail,2),"",...g(d.consentScrubber,2),"",...g(d.consentCommits,2),"",`  ${d.consentDocsLabel.padEnd(r)}${T(e.colour,
"accent",xe.docsUrl)}`,`  ${d.consentBundleLabel.padEnd(r)}${T(e.colour,"accent",U.pluginBundle)}`,"",...rr(e.colour),""]}async function x(e,n,r){if(r.browser===
void 0||n.device===true||_(e.env))return false;const{renewalDue:t}=await import("./renewal.js");return await t(e,{github:n.github??null,asked:n.signIn===true,fetch:r.
fetch??fetch})}async function Ir(e,n){return n.github!=null&&(await import("./renewal.js")).namesAnother(e.home,n.github)}async function ee(e,n,r={},t,o={}){const l=fe(
{env:e.env,home:e.home});if(l.kind==="ok"){const i=await er(e,l.credential,n.fetch);if(i.kind==="unauthorized"){const f=Ke(n);if(!_(e.env)&&f!==null){h(e.stderr,
b({kind:"warn",what:d.noLongerAccepted,why:[]},e.colour));return await Ve(e,f,r,t,o)}h(e.stderr,Qn({home:e.home,fingerprint:Un(l.credential),nowMs:e.now().getTime(),
authCommand:_(e.env)?Ne(e.env,e.selfPath):v(e,r),source:l.credential.source,colour:e.colour,standing:false}));return{kind:"exit",code:c.notConnected}}const u={kind:"\
credential",credential:l.credential,unconfirmed:i.kind==="unavailable"};const a=!_(e.env)&&await Ir(e,r);if(o.renew!==true&&!a||n.browser===void 0)return u;const s=await n.
browser(e,"connect",{...t===void 0?{}:{scope:t},...ge(r,o),renewal:true,connectPath:{rerun:v(e,r),replacing:false,grantsWritten:false}});if(s.kind==="saved")return ke(
s);if(!a)return s.kind==="waiting"?{...u,waiting:"renewal"}:u;if(s.kind==="waiting")return{kind:"exit",code:c.notConnected,waiting:"renewal"};return{kind:"exit",
code:s.kind==="declined"?c.failure:c.notConnected}}if(l.kind==="absent"&&n.browser!==void 0){const i=await n.browser(e,"connect",{device:r.device===true,...t===
void 0?{}:{scope:t},...ge(r,o),connectPath:{rerun:v(e,r),deviceRerun:v(e,{...r,device:true}),replacing:false,grantsWritten:ne(e)}});if(i.kind==="saved"){if(i.signedInAs!==
void 0)return ke(i);je(e,i.notes??[]);return{kind:"credential",credential:i.credential,unconfirmed:false}}if(i.kind==="declined")return{kind:"exit",code:c.failure};
if(i.kind==="waiting")return ze(i);return{kind:"exit",code:c.notConnected}}if(l.kind!=="absent"){const i=Ke(n);if(_(e.env)||i===null||!xn(l)){h(e.stderr,Xn(l,e.
colour,_(e.env)?Ne(e.env,e.selfPath):v(e,r)));return{kind:"exit",code:c.notConnected}}const{fixLabel:u,fixes:a,...s}=Zn(l,Ge(e));h(e.stderr,b(s,e.colour));h(e.stderr,
g(d.replacingIt,2));return await Ve(e,i,r,t,o)}Tr(e,r);return{kind:"exit",code:c.notConnected}}function Sr(e,n){const r=fe({env:e.env,home:e.home});const t=!_(e.
env)&&(r.kind!=="ok"||n.signIn===true);const o=dr(e.home,{queue:t,fixCommand:Ge(e),statusCommand:C(e.env,e.selfPath,S.status)});return o.kind==="refused"?o.block:
null}function ge(e,n){return{...e.github==null?{}:{github:e.github},...n.noticeShown===true?{noticeShown:true}:{}}}function ke(e){return{kind:"credential",credential:e.
credential,unconfirmed:false,...e.signedInAs===void 0?{}:{signedInAs:e.signedInAs}}}const ze=({firstTime:e})=>({kind:"exit",code:c.notConnected,waiting:e?"first":
"renewal"});function Ke(e){return e.browser??null}function Ge(e){return C(e.env,e.selfPath,S.connect)}function v(e,n){return Be(e.env,e.selfPath,n.names??[],n)}
async function Ve(e,n,r,t,o){const{writeAheadHold:l,printUnrecorded:i}=await import("./connect_account.js");const u=l(e);const a=await n(e,"connect",{device:r.device===
true,...t===void 0?{}:{scope:t},...ge(r,o),connectPath:{rerun:v(e,r),deviceRerun:v(e,{...r,device:true}),replacing:true,grantsWritten:ne(e),writeAhead:u.hold}});
if(a.kind==="saved"){if(a.signedInAs!==void 0)return ke(a);je(e,a.notes??[]);return{kind:"credential",credential:a.credential,unconfirmed:false}}if(a.kind==="de\
clined")return{kind:"exit",code:c.failure};if(a.kind==="waiting")return ze(a);if(a.kind==="unrecorded"){i(e,u.refusal(),a.revoked,{rerun:v(e,r),which:"replace"});
return{kind:"exit",code:c.notConnected}}return{kind:"exit",code:c.notConnected}}function Tr(e,n){const r=v(e,n);const t=v(e,{...n,device:true});h(e.stderr,b({kind:"\
warn",what:d.credentialNeededWhat,why:[ne(e)?G.savedChoicesWhy:d.credentialNeededWhy],fixLabel:d.signInFailedFix,fixes:t===r?[r]:[r,t]},e.colour))}function ne(e){
return ue(e.home).kind==="on"}function Pr(e){if(!ne(e))return[];return fe({env:e.env,home:e.home}).kind==="ok"?[en.choicesSaved]:[G.savedChoicesWhy]}function je(e,n){
h(e.stdout,["",...b({kind:"ok",what:G.savedWhat,why:[G.savedWhy(jn(Vn(e.home),e.home)),...n]},e.colour)])}const Lr=3e3;async function Er(e,n,r,t){const o=ln(n.worktree);
const l=o();if(l===null)return null;const i=await mn(e.home,r.sessionId,{staleAfterMs:pn,deadlineAtMs:Math.min(Date.now()+Lr,t),wait:hn});if(i===null)return null;
const u=setInterval(()=>i.refresh(),kn);u.unref();const a=()=>{clearInterval(u);i.release()};try{const s=new Set;const f=()=>yn({home:e.home,env:e.env,sessionId:r.
sessionId,transcriptPath:r.path,turnEndCwd:null,mode:"turn",nowMs:e.now().getTime(),heartbeat:()=>i.refresh()&&Date.now()<t,countedThisInvocation:s,known:{keys:n,
slugOf:o}});const w=k=>JSON.stringify([k.record.scan,[...k.record.unresolved].sort(),Object.keys(k.record.roots),k.record.failures,k.record.oversize,k.targets.length,
k.record.unlisted]);let m=f();while(!m.exhausted&&Date.now()<t){const k=f();const H=w(k)===w(m);m=k;if(H)break}if(!m.settled||Date.now()>=t)return N(a);const p=m.
targets.find(k=>k.kind==="repo"&&(k.ledgerKey===n.worktree||k.worktrees.includes(n.worktree)));if(p===void 0||p.slug!==l)return N(a);const D=Object.fromEntries(
Object.entries(m.record.scan).map(([k,H])=>[k,H.offset]));const I=vn(e.home,e.env,r.path);const y=wn(p,D,{record:m.record,isolates:I,capRepos:I});const ie=Fn(r.
path).size;const ve=Bn(e.home,{repoKey:y.projectKey,sessionId:r.sessionId});const be=Oe(e.home,e.env,r.path,"sizes");if(be.listFailed||be.found.some(({fileKey:k,
size:H})=>H>_e(ve,k).sentOffset))return N(a);const W=_e(ve,"main").sentOffset;if(W>=r.size||W>ie)return N(a);if(W>0&&!Or(r.path,W))return N(a);const ae=Dn(W,r.size,
ie);if(ae.kind==="noop")return N(a);const Xe=Math.min(ae.eof,y.sizeCap?.main??ae.eof);const ye=W>ie?0:W;const Ce=fn(r.path);const le=Ce.lastBoundary(ye,Xe);if(le===
null||le<=ye)return N(a);return{isolation:y.isolation??{kind:"repo",ownRoots:y.redactionRoots,multi:true,calls:null},size:le,repoKey:y.projectKey,repoSlug:y.repoSlug,
roots:y.redactionRoots,waiting:()=>Mn(e.home,r.sessionId,y.projectKey,p.worktrees,r.pinnedAtMs),refresh:()=>i.refresh(),release:a,cutter:Ce}}catch{return N(a)}}
function Ar(e,n,r){if(Me(e.home,e.env,{sessionId:r.sessionId,repoKey:n.worktree,transcript:r.path,size:r.size}))return"skip";const t=[n.worktree,...(bn(e.home,r.
sessionId)?.targets??[]).map(l=>l.ledgerKey)];if(Cn(e.home,r.sessionId,t))return"send";const o=Oe(e.home,e.env,r.path,"sizes");if(o.listFailed||o.found.length>0||
gn(e.home,e.env,r.path,null)!==null)return"skip";if(Sn(e.env,r.sessionId))return"send";return In(e.home,e.env,r.path,r.size,e.now().getTime())?"close":"skip"}function Or(e,n){
if(n<=0)return true;let r;try{r=Rn(e,"r");const t=Buffer.alloc(1);return _n(r,t,0,1,n-1)===1&&t[0]===10}catch{return false}finally{if(r!==void 0)Wn(r)}}function N(e){
e();return null}async function Nr(e,n,r,t){const o=n.worktree;const l=$n(e.env);if(t!==null&&l!==null&&!R(e.home,n,()=>j(o)))return{delivery:null,withheld:true,
skipped:false};let i=null;if(t!==null&&l!==null){const u=Ar(e,n,t);if(u==="skip")return{delivery:null,withheld:false,skipped:true};const a=Date.now()+un(e.env,e.
agentId??"");const s=await Er(e,n,t,a);if(s===null)return R(e.home,n,()=>j(o))?{delivery:null,withheld:false,skipped:true}:{delivery:null,withheld:true,skipped:false};
let f=0;try{const w=s.waiting();if(!R(e.home,n,s.repoSlug))return{delivery:null,withheld:true,skipped:false};i=await Hn({home:e.home,env:e.env,url:l,credential:r,
repoKey:s.repoKey,repoSlug:s.repoSlug,sessionId:t.sessionId,fileKey:"main",transcriptPath:t.path,timeoutMs:cn,deadlineAtMs:a,commits:w.commits,commitFiles:true,
rewrites:w.rewrites.pairs,inferredRewrites:w.inferred.pairs,inferredGroups:w.inferred.groups,spoolSources:w.sources,reloadCommits:()=>{const m=s.waiting();return{
commits:m.commits,spoolSources:m.sources}},beforeRequest:s.refresh,maySend:()=>{const m=R(e.home,n,s.repoSlug);if(m)f+=1;return m},nowMs:e.now().getTime(),byHook:false,
readConversationId:true,...u==="close"&&s.size===t.size?{final:true}:{}},s.size,(m,p)=>dn(t.path,m,p,s.roots,e.home,e.env,s.isolation),s.cutter);if(!R(e.home,n,
s.repoSlug))return{delivery:i,withheld:true,skipped:false,partial:f>0};if(i.kind==="nothing-to-send"||i.kind==="stopped"||i.kind==="no-repo")return{delivery:null,
withheld:false,skipped:true}}finally{s.release()}}return{delivery:i,withheld:false,skipped:false}}function re(e,n,r=false){if(r)return["",`  ${T(e.colour,"accen\
t",U.dashboard)}`];return["",...g(d.capturedForRepoNothingSent($(O(n),52)),2),...g(d.nextStepHere(C(e.env,e.selfPath,S.status)),2),"",`  ${T(e.colour,"accent",U.
dashboard)}`,"",...g(`${d.stopLabel}: ${C(e.env,e.selfPath,S.off)}`,2)]}async function Wr(e,n,r,t,o,l,i,u=null){const a=n.worktree;const s=i!==void 0?i:o.noBackfill===
true?null:Je(e,a);const f=l?s?.fresh??null:null;if(s!==null&&s.hasLocator&&s.fresh===null){if(s.located!==null&&s.age!==null){h(e.stdout,["",...g(d.staleTranscript(
s.age),2).map(y=>T(e.colour,"muted",y))]);h(e.stdout,re(e,a));return F(e,t)}h(e.stdout,["",...b({kind:"warn",what:d.noTranscriptWhat,why:[d.noTranscriptWhy],fixLabel:d.
noTranscriptFix,fixes:[C(e.env,e.selfPath,S.status)]},e.colour)]);return F(e,t)}if(f===null){h(e.stdout,re(e,a));return F(e,t)}const{delivery:w,withheld:m,skipped:p,
partial:D}=await Nr(e,n,r,f);if(m){h(e.stdout,["",...g(D===true?d.checkWithheldAfterSend:d.checkWithheld,2).map(y=>T(e.colour,"muted",y))]);h(e.stdout,re(e,a,true));
return F(e,t)}if(p){h(e.stdout,["",...g(d.checkSkipped,2).map(y=>T(e.colour,"muted",y))]);h(e.stdout,re(e,a));return F(e,t)}if(zn(w)){Rr(e);return Fr(e,t)}const I=w?.
kind==="attempted"?w.conversationId:void 0;if(I!==void 0)u?.uploaded.push({agent:Le(e.agentId).id,where:J(a,e.home),atMs:e.now().getTime()});h(e.stdout,["",...g(
`${d.capturing} ${d.doneHeading}`,2),"",`  ${T(e.colour,"accent",I===void 0?U.commits:U.conversation(I))}`,"",...g(d.doneForRepo($(O(a),52)),2),...g(`${d.stopLabel}\
: ${C(e.env,e.selfPath,S.off)}`,2)]);return F(e,t)}function Rr(e){h(e.stdout,_r(e.colour))}function _r(e){return["",...b({kind:"warn",what:d.holdWhat,why:[d.holdBuffered]},
e)]}function F(e,n){if(n){h(e.stdout,["",`  ${T(e.colour,"muted",Te.unconfirmedWhat)}`,`  ${T(e.colour,"muted",Te.unconfirmedFix(C(e.env,e.selfPath,S.status)))}`])}
return Dr(e)}function Fr(e,n){F(e,n);return c.ok}function te(e,n,r=null,t=true,o){const l=Pn(e.home,e.env,e.selfPath,o);const i=[];const u=[];for(const a of l){
if(a.install===null)continue;const s=qe[a.agentId];const f=a.install;if(f.kind==="refused"||f.kind==="failed"){const w=f.kind==="refused";i.push({agentId:a.agentId,
label:s,path:a.path,outcome:w?"refused":"failed",changed:false});const m=$(O(a.path),56);const p=w?{label:A.refusedFixLabel,lines:[A.refusedFix(m,n)]}:{label:A.
refusedFixLabel,lines:[A.failedFix(n)]};u.push(["",...b({kind:"warn",what:w?A.refusedWhat(s):A.failedWhat(s),why:[w?A.refusedWhy(m,O(f.why)):A.failedWhy(m,O(f.why))],
fixLabel:p.label,fixes:p.lines},e.colour)]);continue}i.push({agentId:a.agentId,label:s,path:a.path,outcome:f.kind==="installed"?"added":"already",changed:f.changed})}
Ye(e,{work:t,commit:r,rows:i,agentBlocks:u});return i.filter(Yn).map(a=>a.agentId)}function oe(e,n){if(n&&e.colour)e.stdout.write(`
  ${Se.beat}`)}function Ye(e,n){if(!n.work)return;const r=`${`  ${Se.beat}`.padEnd(45)}   ${M.hooksDone}`;e.stdout.write(e.colour?`\r${r}
`:`
${r}
`);const t=qn(n.rows,e.colour,n.commit?.report??null);if(t.length>0)h(e.stdout,t);if((n.commit?.notes??[]).length>0)h(e.stdout,n.commit?.notes??[]);for(const o of[
...n.commit?.blocks??[],...n.agentBlocks])h(e.stdout,o)}const qe={"claude-code":"Claude Code","codex-cli":"Codex CLI",cursor:"Cursor",antigravity:"Antigravity",
pi:"Pi"};function Je(e,n){const r=Le(e.agentId);const t=qe[r.id];const o=r.locateCurrentTranscript;if(o===void 0)return{hasLocator:false,located:null,fresh:null,
agent:t,age:null};const l=e.now().getTime();const i=Date.now();const u=o(e.home,e.env,n,{now:l,maxAgeMs:Number.POSITIVE_INFINITY});if(u===null)return{hasLocator:true,
located:null,fresh:null,agent:t,age:null};if(Me(e.home,e.env,{sessionId:u.sessionId,repoKey:n,transcript:u.path,size:u.size}))return{hasLocator:false,located:null,
fresh:null,agent:t,age:null};const a=l-u.mtimeMs<=rn?{...u,pinnedAtMs:i}:null;return{hasLocator:true,located:u,fresh:a,agent:t,age:nn(u.mtimeMs,l)}}function pe(e,n){
const r=On(n,e.selfPath);En(e.home,[n]);if(r.kind==="hooks-path"||r.kind==="failed"){const o=$(n,52);void o;return{report:{clones:0,chained:0},notes:[],blocks:[
["",...b({kind:"warn",what:r.kind==="hooks-path"?P.hooksPathWhat:P.failedWhat,why:[r.kind==="hooks-path"?P.hooksPathWhy(O(r.configured)):P.failedWhy(O(r.why))],
fixLabel:P.hooksPathFixLabel,fixes:[P.hooksPathFixUnset,P.hooksPathFixManual(C(e.env,e.selfPath,S.postCommit))]},e.colour)]]}}const t=Re(e.env,e.selfPath).kind===
"plugin"?P.perClonePlugin(We(e.env,e.selfPath)):De(e.home)==="local"?P.perCloneLocal:P.perCloneNpm;return{report:{clones:1,chained:r.kind==="chained"?1:0},blocks:[],
notes:g(t,2)}}function Dr(e){const n=An(e.env,e.selfPath);if(n.kind==="ours"||n.kind==="foreign"&&Nn(n.resolved)!==null)return c.ok;h(e.stderr,b({kind:"bad",code:n.
kind==="foreign"?"PATH_COMMAND_FOREIGN":"PATH_COMMAND_ABSENT",what:n.kind==="foreign"?E.foreignWhat:E.absentWhat,why:[n.kind==="foreign"?E.foreignWhy($(O(n.resolved),
52)):E.absentWhy],fixLabel:E.fixLabel,fixes:[n.kind==="foreign"?E.fixReplace:E.fixInstall,E.fixDirectLabel,E.fixDirect]},e.colour));return c.failure}export{Z as HERE,te as agentHookBeat,pr as askOrCancel,me as atHome,Q as cancelled,vr as cancelledLines,At as connect,v as connectRerunOf,Cr as disclosure,br as grantsUnreadableBlock,
yr as grantsUnreadableLines,Rr as holdBeat,_r as holdLines,Fr as holdTail,pe as installOneCommitHook,ee as obtainCredential,Je as pinTestTranscript,Ye as printSetupReport,
wr as readNames,x as renewalWanted,je as savedBlock,Nr as sendTestCapture,oe as setupBeatStart,Pr as signInLeftBehind,F as tail,ce as toolsRun};
