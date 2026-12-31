import{noteDisclosureShown as xe}from"../commit_scope_notice.js";import{setupState as Ie}from"../setup_state.js";import{choiceSaved as ue,forgetOffer as en,machineCapture as de}from"../machine_state.js";
import{ARGS as P,AUTH as V,CONNECT as d,PICKER as M,SETUP as Te,COMMANDS as I,AGENT_HOOKS as A,COMMIT_HOOK as L,HELP as nn,PATH_CLASH as E,REJECTED as Le,DEVICE as Pe,
RUNTIME as j,SIGNIN as rn,URLS as H,WAS_OFF as $,relativeAge as on}from"../copy/index.js";import{dialectFor as Ee}from"../agents/registry.js";import{TEST_CAPTURE_RECENT_MS as tn}from"../agents/types.js";
import{grantProject as Ae,grantsUnreadable as an,isAffirmative as ln,isCaptureAllowed as _,isLocalSlug as fe,normalizeSlug as sn}from"../consent.js";import{envTokenSet as R,
loadCredential as he}from"../credential.js";import{EXIT as c}from"../exit.js";import{onceRepoSlug as Ne,onceStrictRepoSlug as un,resolveRepoSlug as Y}from"../git.js";
import{shownToken as dn}from"../args.js";import{hookBudgetMs as fn,readSpan as hn,recordCutter as cn,wait as mn,DEFAULT_HOOK_BUDGET_MS as wn}from"../hooks/entry.js";
import{claimSessionWriter as gn}from"../hooks/fire_lock.js";import{closeSpecOf as kn,unreadableSubagents as pn}from"../close_session.js";import{SESSION_BEAT_MS as vn,
SESSION_LOCK_STALE_MS as bn}from"../replay.js";import{dialectIsolates as yn,findSubagentTranscriptsChecked as Oe,loadTargetRecord as Cn,resolveTargets as Sn}from"../session_targets.js";
import{hookFired as In,repliesEnded as Tn,runsThisCommand as Ln}from"../unhooked.js";import{agentHookVerdicts as Pn,installAgentHooks as En}from"../agent_install.js";
import{staysPut as An}from"../history_tools.js";import{noteHookClones as Nn}from"../hook_clones.js";import{authCommandFor as We,channelCommand as C,classifyInstall as On,
connectCommandFor as _e,installChannel as Re,installPostCommitHook as Wn}from"../install.js";import{clientAt as _n}from"../client_copies.js";import{closeSync as Rn,
openSync as Fn,readSync as Dn,realpathSync as q,statSync as Mn}from"node:fs";import{replayDecision as Un}from"../policy.js";import{readSpoolUnion as Bn}from"../spool_union.js";
import{fileState as Fe,loadSessionState as Hn}from"../state.js";import{deliver as $n,credentialFingerprint as zn,ingestUrl as Kn,isHeldDelivery as Gn}from"../post.js";
import{resolveProjectKeys as De}from"../project.js";import{modeAt as Me}from"../mode.js";import{notesRepair as Vn}from"../held_sessions.js";import{canNote as jn}from"../off_times.js";
import{isStillLocals as Ue}from"../typed_prompts.js";import{meetsNodeFloor as Yn,NODE_FLOOR_TEXT as qn}from"../runtime.js";import{credentialsPath as Jn}from"../paths.js";
import{terminalSafe as N}from"../printable.js";import{paint as T,renderErrorBlock as b,tildePath as Xn,truncatePath as z,wrap as g}from"../term.js";import{isWorking as Zn,
setupReportLines as Qn}from"../setup_report.js";import{renderVerbHelp as xn}from"../verb_help.js";import{credentialProblem as er,credentialProblemBlock as nr,rejectedCredentialBlock as rr,
replaceableInline as or}from"./credential_problem.js";import{probeCredential as tr}from"./probe.js";import{canAsk as K}from"../terminal.js";import{GITHUB_SIGNIN as ir}from"../copy/sign_in.js";
import{noticeLines as ar}from"./notice.js";import{applyTools as J,chooseTools as G,nextStep as lr,startTools as sr,toolsExit as ur}from"./agent_tools.js";import{
endUnasked as dr,folderName as X,noteSignIn as Z,nothingCaptured as fr,startUnasked as ce}from"./unasked.js";import{writeLines as h}from"./context.js";import{connectRetryCommand as Be}from"./connect_retry.js";
import{refuseNamedDevice as hr,signInBeat as cr,signInPreflight as mr}from"./browser_credential.js";async function Do(e,n={},r={}){if(n.help===true){const s="co\
nnect";h(e.stdout,xn(s));return c.ok}if(n.device===true&&!e.stdinIsTty){h(e.stderr,b({kind:"bad",code:"SIGNIN_CODE_NEEDS_TTY",what:Pe.needsTerminalWhat,why:[Pe.
needsTerminalWhy],fixLabel:d.deviceNeedsTerminalFix,fixes:[C(e.env,e.selfPath,I.connectDevice)]},e.colour));return c.usage}if(n.device===true&&n.github!=null){const s=t=>C(
e.env,e.selfPath,t);return hr(e,"CONNECT_ARGS_CONFLICT",[s(I.connectGithub(n.github)),s(I.connectDevice)])}if(!Yn(e.nodeVersion)){h(e.stderr,b({kind:"bad",code:"\
NODE_TOO_OLD",what:j.floorWhat,why:[`${j.floorWhyPrefix} ${qn} ${j.floorWhyMiddle} ${e.nodeVersion}.`],fixLabel:j.floorFix,fixes:[_e(e.env,e.selfPath)]},e.colour));
return c.failure}if(n.mode!==void 0||Me(e.home)==="local")return He(e,n)??await(await import("./connect_local.js")).connectInMode(e,n,r);const o=Er(e,n);if(o!==
null){const s=!K(e)&&o.kind==="bad"&&o.code==="CREDENTIAL_FOLDER_UNWRITABLE";h(e.stderr,b(s?{...o,why:[...o.why,ir.sandbox.home]}:o,e.colour));return c.notConnected}
const a=He(e,n);if(a!==null)return a;if(n.agents!=null&&(n.names??[]).length===0&&ue(e.home))return await wr(e,n,r);if(n.names!==void 0&&n.names.length>0)return await pr(
e,n.names,n,r);const l=De(e.cwd);if(l===null||we(e)){let s=null;if(l!==null){const t=Y(l.worktree);if(!fe(t))s={slug:t,toplevel:l.worktree,kind:"folder"}}return await(await import("./connect_picker.js")).
connectPicker(e,n,r,s)}const i=Ne(l.worktree);if(fe(i()))return await $e(e,l,n,r,false);if(an(e.home)){h(e.stderr,Ir(e,v(e,n)));return c.failure}if(_(e.home,l,i)){
h(e.stdout,g(d.alreadyConnected(i()),2));if(e.stdinIsTty&&e.stdout.isTTY===true){return await(await import("./connect_picker.js")).connectPicker(e,n,r,{slug:i(),
toplevel:l.worktree,kind:"repo"},l)}return await yr(e,l,r,n)}return await(await import("./connect_picker.js")).connectPicker(e,n,r,{slug:i(),toplevel:l.worktree,
kind:"repo"},l)}function He(e,n){if(jn(e.home))return null;const{path:r,isLocals:o,isDamaged:a,why:l,fixLabel:i,fixes:s}=Vn(e);const t={what:o?`${$.localsUnreadable(
r)} ${$.nothingTurnedOn}`:$.cantNote(r),...a?{why:l,fixLabel:i}:{why:[$.notesUnreadableWhy],fixLabel:$.cantNoteFix},fixes:s.length===0?[]:[...s,v(e,n)]};h(e.stderr,
b({kind:"bad",code:"OFF_TIMES_UNUSABLE",...t},e.colour));return c.failure}const me=(e,n,r)=>sr(e,r.tools,n.agents??null,n.agentFlag??null,ue(e.home));async function wr(e,n,r){
const o=K(e)?null:ce(n);const a=me(e,n,r);if(a!==null)await G(e,a,"no");await J(e,a);kr(e,n);const l=await ne(e,r,n,void 0,{renew:await ee(e,n,r)});if(o!==null)
Z(o,l);return U(e,l.kind==="exit"?l.code:c.ok,a,o,n)}const gr=["cursor","pi"];function kr(e,n){const r=gr.filter(a=>n.agents?.includes(a)===true);if(r.length===
0||de(e.home).kind!=="on"||!An(e))return;const o=Pn(e.home,e.env,e.selfPath).filter(a=>r.includes(a.agentId)&&(a.kind!=="readable"||a.ours!=="all"||a.stale)).map(
({agentId:a})=>a);if(o.length===0)return;ie(e,true);te(e,v(e,n),null,true,o)}function U(e,n,r,o,a){if(o!==null)return dr(e,o,false,n,r);if(a.noBackfill===true)en(
e.home);const l=n===c.ok?lr(e,r)??fr(e,null):null;if(l!==null)h(e.stdout,["",...g(l,2)]);return ur(n,r)}async function $e(e,n,r,o,a){const l=K(e)?null:ce(r);const i=me(
e,r,o);const s=a&&i?.setUp===true?"no":"yes";if(_(e.home,n,Ne(n.worktree))){h(e.stdout,g(d.alreadyConnectedLocal,2));if(o.account!==void 0)await(await import("../grants_verb.js")).
syncForVerb(e,false,o.account);if(i!==null&&!await G(e,i,s))return x(e);return U(e,await ge(e,n,r,o,false,l===null?void 0:null,l,false,i),i,l,r)}if(l!==null){if(!a&&
ue(e.home)){l.leftOut={name:X(n.worktree,e.home),add:Q,turnedOff:false};const f=await ne(e,o,r,void 0,{renew:await ee(e,r,o)});Z(l,f);await J(e,i);return U(e,f.
kind==="exit"?f.code:c.ok,i,l,r)}Ae(e.home,n.consent,e.now());l.added.push({name:X(n.worktree,e.home),off:""});if(i!==null)await G(e,i,s);return U(e,await ge(e,
n,r,o,true,null,l,false,i),i,l,r)}if(i!==null&&!await G(e,i,s))return x(e);h(e.stdout,Lr(e,false));xe();const t=r.noBackfill===true?null:Ze(e,n.worktree);if(t?.
fresh&&t.age!==null){h(e.stdout,["",...g([M.grantScopeCheck(t.agent,M.activeAgo(t.age)),M.grantScopeEndChecked].join(" "),2),""])}const u=await Cr(e,`  ${d.consentPrompt}\
 ${T(e.colour,"muted",d.consentAnswers)} `);if(u===null)return x(e);if(!ln(u)){h(e.stdout,["",...g(d.declined,2)]);return c.ok}Ae(e.home,n.consent,e.now());return U(
e,await ge(e,n,r,o,true,t,null,true,i),i,null,r)}async function pr(e,n,r,o){const a=await vr(e,n,r);if(a.kind==="exit")return a.code;if(a.kind==="clone")return await $e(
e,a.keys,r,o,true);return await(await import("./connect_picker.js")).connectPicker(e,r,o,a.here,a.keys,a.named)}async function vr(e,n,r){const o=f=>({kind:"exit",
code:f});const{checkName:a,fixTarget:l}=await import("../picker.js");const i="connect";const s=[];for(const f of n){if(f===Q)continue;const m=a(f);if(!m.ok){const w=l(
f);const k=w===null?P.helpCommand("connect"):`vibecommit connect ${w}`;h(e.stderr,b({kind:"bad",code:"UNRECOGNIZED_ARGUMENT",what:P.unrecognizedWhat(dn(f),i),why:[
d.nameWhy,P.nothingRead],fixLabel:w===null?P.fixLabel:P.fixLabelCorrected,fixes:[C(e.env,e.selfPath,k)]},e.colour));return o(c.usage)}s.push({token:f,kind:m.kind,
key:m.key})}if(r.typed===true&&n.length>0){h(e.stderr,b({kind:"bad",code:"CONNECT_ARGS_CONFLICT",what:d.argsConflictWhat,why:[d.argsConflictWhy],fixLabel:d.argsConflictFix,
fixes:[br(e,n,r)]},e.colour));return o(c.usage)}const t=De(e.cwd);let u=null;if(t!==null){const f=Y(t.worktree);if(!fe(f))u={slug:f,toplevel:t.worktree,kind:we(
e)?"folder":"repo"}}if(n.includes(Q)){if(u!==null)s.push({token:u.slug,kind:"repo",key:sn(u.slug)});else if(we(e))return o(ze(e,d.hereIsHome));else if(t===null)
s.push({token:X(q(e.cwd),e.home),kind:"folder",key:q(e.cwd)});else if(n.length>1)return o(ze(e,d.hereGoesAlone));else return{kind:"clone",keys:t}}return{kind:"n\
ames",named:s,here:u,keys:t}}const Q=".";function ze(e,n){const r="connect";h(e.stderr,b({kind:"bad",code:"UNRECOGNIZED_ARGUMENT",what:P.unrecognizedWhat(Q,r),why:[
n,P.nothingRead],fixLabel:P.fixLabel,fixes:[C(e.env,e.selfPath,P.helpCommand(r))]},e.colour));return c.usage}function br(e,n,r){return Be(e.env,e.selfPath,n,r)}
async function yr(e,n,r,o){const a=v(e,o);let l=false;if(r.account!==void 0){const f=await(await import("../grants_verb.js")).syncForVerb(e,false,r.account);l=f.
kind==="ran"&&f.result.kind==="unauthorized"}const i=Ie({home:e.home,env:e.env,selfPath:e.selfPath,grantsOn:de(e.home).kind==="on",toplevels:[n.worktree],syncUnauthorized:l},
r.setup);if(i.kind==="checked"){const f=Re(e.env,e.selfPath).kind==="plugin";const m=i.commitHooks.some(S=>S.writable&&(S.stale||S.state.kind==="off"||!f&&S.state.
kind==="foreign"));const w=i.agents.length>0||i.noAgentHooks;const k=m||w;ie(e,k);const D=m?ve(e,n.worktree):null;if(w)te(e,a,D,k);else Je(e,{work:k,commit:D,rows:[],
agentBlocks:[]})}else if(i.kind==="unknown"){ie(e,true);te(e,a,ve(e,n.worktree),true)}const s=me(e,o,r);if(s!==null&&!await G(e,s,"yes"))return x(e);await J(e,s);
const t=ce(o);const u=await ne(e,r,o,"repos",{renew:await ee(e,o,r)});Z(t,u);if(t.signedInAs!==null&&r.account!==void 0)await(await import("../grants_verb.js")).
syncForVerb(e,false,r.account,{unasked:true});return U(e,u.kind==="exit"?u.code:c.ok,s,K(e)?null:t,o)}function we(e){if(e.home==="")return false;try{return q(e.
cwd)===q(e.home)}catch{return false}}async function Cr(e,n){try{return await e.ask(n)}catch{return null}}function x(e){h(e.stdout,Sr());return c.failure}function Sr(){
return["","",...g(M.cancelled,2)]}function Ir(e,n){return Tr(e.colour,n)}function Tr(e,n){return b({kind:"bad",code:"GRANTS_UNREADABLE",what:d.grantsUnreadableWhat,
why:[d.grantsUnreadableWhy],fixLabel:d.grantsUnreadableFixLabel,fixes:[n]},e)}async function ge(e,n,r,o,a,l,i=null,s=false,t=null){ie(e,true);te(e,v(e,r),ve(e,n.
worktree),true);await J(e,t);const u=await ee(e,r,o);if(r.signIn===true&&!u){const m=await cr(e,{retry:"sign-in",typedFixes:[v(e,r)],verify:true,afterWrites:()=>Nr(
e),...o.fetch===void 0?{}:{fetch:o.fetch}});if(m!==c.ok){h(e.stdout,Ke(e,v(e,r)));return m}}const f=await ne(e,o,r,void 0,{renew:u,noticeShown:s});if(i!==null)Z(
i,f);if(f.kind==="exit"){h(e.stdout,Ke(e,v(e,r)));return f.code}return await Dr(e,n,f.credential,f.unconfirmed,r,a,l,t)}function Ke(e,n){if(!K(e))return[];const r=Ie(
{home:e.home,env:e.env,selfPath:e.selfPath,grantsOn:true,toplevels:[],syncUnauthorized:false});if(r.kind!=="checked"||!r.noCredential)return[];return["",...g(M.
endingUnfinished(n),2)]}function Lr(e,n){const r=Math.max(d.consentDocsLabel.length,d.consentBundleLabel.length)+4;return[...g(n?d.consentHeadingPicker:d.consentHeading,
2),...n?g(d.consentScope,2):[],"",...g(d.consentDetail,2),"",...g(d.consentScrubber,2),"",...g(d.consentCommits,2),"",`  ${d.consentDocsLabel.padEnd(r)}${T(e.colour,
"accent",nn.docsUrl)}`,`  ${d.consentBundleLabel.padEnd(r)}${T(e.colour,"accent",H.pluginBundle)}`,"",...ar(e.colour),""]}async function ee(e,n,r){if(r.browser===
void 0||n.device===true||R(e.env))return false;const{renewalDue:o}=await import("./renewal.js");return await o(e,{github:n.github??null,asked:n.signIn===true,fetch:r.
fetch??fetch})}async function Pr(e,n){return n.github!=null&&(await import("./renewal.js")).namesAnother(e.home,n.github)}async function ne(e,n,r={},o,a={}){const l=he(
{env:e.env,home:e.home});if(l.kind==="ok"){const i=await tr(e,l.credential,n.fetch);if(i.kind==="unauthorized"){const f=Ve(n);if(!R(e.env)&&f!==null){h(e.stderr,
b({kind:"warn",what:d.noLongerAccepted,why:[]},e.colour));return await Ye(e,f,r,o,a)}h(e.stderr,rr({home:e.home,fingerprint:zn(l.credential),nowMs:e.now().getTime(),
authCommand:R(e.env)?We(e.env,e.selfPath):v(e,r),source:l.credential.source,colour:e.colour,standing:false}));return{kind:"exit",code:c.notConnected}}const s={kind:"\
credential",credential:l.credential,unconfirmed:i.kind==="unavailable"};const t=!R(e.env)&&await Pr(e,r);if(a.renew!==true&&!t||n.browser===void 0)return s;const u=await n.
browser(e,"connect",{...o===void 0?{}:{scope:o},...ke(r,a),renewal:true,connectPath:{rerun:v(e,r),replacing:false,grantsWritten:false}});if(u.kind==="saved")return pe(
u);if(!t)return u.kind==="waiting"?{...s,waiting:"renewal"}:s;if(u.kind==="waiting")return{kind:"exit",code:c.notConnected,waiting:"renewal"};return{kind:"exit",
code:u.kind==="declined"?c.failure:c.notConnected}}if(l.kind==="absent"&&n.browser!==void 0){const i=await n.browser(e,"connect",{device:r.device===true,...o===
void 0?{}:{scope:o},...ke(r,a),connectPath:{rerun:v(e,r),deviceRerun:v(e,{...r,device:true}),replacing:false,grantsWritten:re(e)}});if(i.kind==="saved"){if(i.signedInAs!==
void 0)return pe(i);qe(e,i.notes??[]);return{kind:"credential",credential:i.credential,unconfirmed:false}}if(i.kind==="declined")return{kind:"exit",code:c.failure};
if(i.kind==="waiting")return Ge(i);return{kind:"exit",code:c.notConnected}}if(l.kind!=="absent"){const i=Ve(n);if(R(e.env)||i===null||!or(l)){h(e.stderr,er(l,e.
colour,R(e.env)?We(e.env,e.selfPath):v(e,r)));return{kind:"exit",code:c.notConnected}}const{fixLabel:s,fixes:t,...u}=nr(l,je(e));h(e.stderr,b(u,e.colour));h(e.stderr,
g(d.replacingIt,2));return await Ye(e,i,r,o,a)}Ar(e,r);return{kind:"exit",code:c.notConnected}}function Er(e,n){const r=he({env:e.env,home:e.home});const o=!R(e.
env)&&(r.kind!=="ok"||n.signIn===true);const a=mr(e.home,{queue:o,fixCommand:je(e),statusCommand:C(e.env,e.selfPath,I.status)});return a.kind==="refused"?a.block:
null}function ke(e,n){return{...e.github==null?{}:{github:e.github},...n.noticeShown===true?{noticeShown:true}:{}}}function pe(e){return{kind:"credential",credential:e.
credential,unconfirmed:false,...e.signedInAs===void 0?{}:{signedInAs:e.signedInAs}}}const Ge=({firstTime:e})=>({kind:"exit",code:c.notConnected,waiting:e?"first":
"renewal"});function Ve(e){return e.browser??null}function je(e){return C(e.env,e.selfPath,I.connect)}function v(e,n){return Be(e.env,e.selfPath,n.names??[],n)}
async function Ye(e,n,r,o,a){const{writeAheadHold:l,printUnrecorded:i}=await import("./connect_account.js");const s=l(e);const t=await n(e,"connect",{device:r.device===
true,...o===void 0?{}:{scope:o},...ke(r,a),connectPath:{rerun:v(e,r),deviceRerun:v(e,{...r,device:true}),replacing:true,grantsWritten:re(e),writeAhead:s.hold}});
if(t.kind==="saved"){if(t.signedInAs!==void 0)return pe(t);qe(e,t.notes??[]);return{kind:"credential",credential:t.credential,unconfirmed:false}}if(t.kind==="de\
clined")return{kind:"exit",code:c.failure};if(t.kind==="waiting")return Ge(t);if(t.kind==="unrecorded"){i(e,s.refusal(),t.revoked,{rerun:v(e,r),which:"replace"});
return{kind:"exit",code:c.notConnected}}return{kind:"exit",code:c.notConnected}}function Ar(e,n){const r=v(e,n);const o=v(e,{...n,device:true});h(e.stderr,b({kind:"\
warn",what:d.credentialNeededWhat,why:[re(e)?V.savedChoicesWhy:d.credentialNeededWhy],fixLabel:d.signInFailedFix,fixes:o===r?[r]:[r,o]},e.colour))}function re(e){
return de(e.home).kind==="on"}function Nr(e){if(!re(e))return[];return he({env:e.env,home:e.home}).kind==="ok"?[rn.choicesSaved]:[V.savedChoicesWhy]}function qe(e,n){
h(e.stdout,["",...b({kind:"ok",what:V.savedWhat,why:[V.savedWhy(Xn(Jn(e.home),e.home)),...n]},e.colour)])}const Or=3e3;async function Wr(e,n,r,o){const a=un(n.worktree);
const l=a();if(l===null)return null;const i=await gn(e.home,r.sessionId,{staleAfterMs:bn,deadlineAtMs:Math.min(Date.now()+Or,o),wait:mn});if(i===null)return null;
const s=setInterval(()=>i.refresh(),vn);s.unref();const t=()=>{clearInterval(s);i.release()};try{const u=new Set;const f=()=>Sn({home:e.home,env:e.env,sessionId:r.
sessionId,transcriptPath:r.path,turnEndCwd:null,mode:"turn",nowMs:e.now().getTime(),heartbeat:()=>i.refresh()&&Date.now()<o,countedThisInvocation:u,known:{keys:n,
slugOf:a}});const m=p=>JSON.stringify([p.record.scan,[...p.record.unresolved].sort(),Object.keys(p.record.roots),p.record.failures,p.record.oversize,p.targets.length,
p.record.unlisted]);let w=f();while(!w.exhausted&&Date.now()<o){const p=f();const B=m(p)===m(w);w=p;if(B)break}if(!w.settled||Date.now()>=o)return O(t);const k=w.
targets.find(p=>p.kind==="repo"&&(p.ledgerKey===n.worktree||p.worktrees.includes(n.worktree)));if(k===void 0||k.slug!==l)return O(t);const D=Object.fromEntries(
Object.entries(w.record.scan).map(([p,B])=>[p,B.offset]));const S=yn(e.home,e.env,r.path);const y=kn(k,D,{record:w.record,isolates:S,capRepos:S});const ae=Mn(r.
path).size;const be=Hn(e.home,{repoKey:y.projectKey,sessionId:r.sessionId});const ye=Oe(e.home,e.env,r.path,"sizes");if(ye.listFailed||ye.found.some(({fileKey:p,
size:B})=>B>Fe(be,p).sentOffset))return O(t);const W=Fe(be,"main").sentOffset;if(W>=r.size||W>ae)return O(t);if(W>0&&!Rr(r.path,W))return O(t);const le=Un(W,r.size,
ae);if(le.kind==="noop")return O(t);const Qe=Math.min(le.eof,y.sizeCap?.main??le.eof);const Ce=W>ae?0:W;const Se=cn(r.path);const se=Se.lastBoundary(Ce,Qe);if(se===
null||se<=Ce)return O(t);return{isolation:y.isolation??{kind:"repo",ownRoots:y.redactionRoots,multi:true,calls:null},size:se,repoKey:y.projectKey,repoSlug:y.repoSlug,
roots:y.redactionRoots,waiting:p=>Bn(e.home,r.sessionId,y.projectKey,k.worktrees,{env:e.env,repoSlug:y.repoSlug,transcriptPath:r.path},r.pinnedAtMs,p),refresh:()=>i.
refresh(),release:t,cutter:Se}}catch{return O(t)}}function _r(e,n,r){if(Ue(e.home,e.env,{sessionId:r.sessionId,repoKey:n.worktree,transcript:r.path,size:r.size}))
return"skip";const o=[n.worktree,...(Cn(e.home,r.sessionId)?.targets??[]).map(l=>l.ledgerKey)];if(In(e.home,r.sessionId,o))return"send";const a=Oe(e.home,e.env,
r.path,"sizes");if(a.listFailed||a.found.length>0||pn(e.home,e.env,r.path,null)!==null)return"skip";if(Ln(e.env,r.sessionId))return"send";return Tn(e.home,e.env,
r.path,r.size,e.now().getTime())?"close":"skip"}function Rr(e,n){if(n<=0)return true;let r;try{r=Fn(e,"r");const o=Buffer.alloc(1);return Dn(r,o,0,1,n-1)===1&&o[0]===
10}catch{return false}finally{if(r!==void 0)Rn(r)}}function O(e){e();return null}async function Fr(e,n,r,o){const a=n.worktree;const l=Kn(e.env);if(o!==null&&l!==
null&&!_(e.home,n,()=>Y(a)))return{delivery:null,withheld:true,skipped:false};let i=null;if(o!==null&&l!==null){const s=_r(e,n,o);if(s==="skip")return{delivery:null,
withheld:false,skipped:true};const t=Date.now()+fn(e.env,e.agentId??"");const u=await Wr(e,n,o,t);if(u===null)return _(e.home,n,()=>Y(a))?{delivery:null,withheld:false,
skipped:true}:{delivery:null,withheld:true,skipped:false};let f=0;try{const m=u.waiting();if(!_(e.home,n,u.repoSlug))return{delivery:null,withheld:true,skipped:false};
i=await $n({home:e.home,env:e.env,url:l,credential:r,repoKey:u.repoKey,repoSlug:u.repoSlug,sessionId:o.sessionId,fileKey:"main",transcriptPath:o.path,timeoutMs:wn,
deadlineAtMs:t,commits:m.commits,commitFiles:true,rewrites:m.rewrites.pairs,inferredRewrites:m.inferred.pairs,inferredGroups:m.inferred.groups,spoolSources:m.sources,
reloadCommits:w=>{const k=u.waiting(w);return{commits:k.commits,spoolSources:k.sources}},beforeRequest:u.refresh,maySend:()=>{const w=_(e.home,n,u.repoSlug);if(w)
f+=1;return w},nowMs:e.now().getTime(),byHook:false,readConversationId:true,...s==="close"&&u.size===o.size?{final:true}:{}},u.size,(w,k)=>hn(o.path,w,k,u.roots,
e.home,e.env,{...u.isolation,copy:{sessionId:o.sessionId,repoKey:u.repoKey,repoSlug:u.repoSlug}}),u.cutter);if(!_(e.home,n,u.repoSlug))return{delivery:i,withheld:true,
skipped:false,partial:f>0};if(i.kind==="nothing-to-send"||i.kind==="stopped"||i.kind==="no-repo")return{delivery:null,withheld:false,skipped:true}}finally{u.release()}}
return{delivery:i,withheld:false,skipped:false}}function oe(e,n,r=false){if(r)return["",`  ${T(e.colour,"accent",H.dashboard)}`];return["",...g(d.capturedForRepoNothingSent(
z(N(n),52)),2),...g(d.nextStepHere(C(e.env,e.selfPath,I.status)),2),"",`  ${T(e.colour,"accent",H.dashboard)}`,"",...g(`${d.stopLabel}: ${C(e.env,e.selfPath,I.off)}`,
2)]}async function Dr(e,n,r,o,a,l,i,s=null){const t=n.worktree;const u=i!==void 0?i:a.noBackfill===true?null:Ze(e,t);const f=l?u?.fresh??null:null;if(u!==null&&
u.hasLocator&&u.fresh===null){if(u.located!==null&&u.age!==null){h(e.stdout,["",...g(d.staleTranscript(u.age),2).map(y=>T(e.colour,"muted",y))]);h(e.stdout,oe(e,
t));return F(e,o)}h(e.stdout,["",...b({kind:"warn",what:d.noTranscriptWhat,why:[d.noTranscriptWhy],fixLabel:d.noTranscriptFix,fixes:[C(e.env,e.selfPath,I.status)]},
e.colour)]);return F(e,o)}if(f===null){h(e.stdout,oe(e,t));return F(e,o)}const{delivery:m,withheld:w,skipped:k,partial:D}=await Fr(e,n,r,f);if(w){h(e.stdout,["",
...g(D===true?d.checkWithheldAfterSend:d.checkWithheld,2).map(y=>T(e.colour,"muted",y))]);h(e.stdout,oe(e,t,true));return F(e,o)}if(k){h(e.stdout,["",...g(d.checkSkipped,
2).map(y=>T(e.colour,"muted",y))]);h(e.stdout,oe(e,t));return F(e,o)}if(Gn(m)){Mr(e);return Br(e,o)}const S=m?.kind==="attempted"?m.conversationId:void 0;if(S!==
void 0)s?.uploaded.push({agent:Ee(e.agentId).id,where:X(t,e.home),atMs:e.now().getTime()});h(e.stdout,["",...g(`${d.capturing} ${d.doneHeading}`,2),"",`  ${T(e.
colour,"accent",S===void 0?H.commits:H.conversation(S))}`,"",...g(d.doneForRepo(z(N(t),52)),2),...g(`${d.stopLabel}: ${C(e.env,e.selfPath,I.off)}`,2)]);return F(
e,o)}function Mr(e){h(e.stdout,Ur(e.colour))}function Ur(e){return["",...b({kind:"warn",what:d.holdWhat,why:[d.holdBuffered]},e)]}function F(e,n){if(n){h(e.stdout,
["",`  ${T(e.colour,"muted",Le.unconfirmedWhat)}`,`  ${T(e.colour,"muted",Le.unconfirmedFix(C(e.env,e.selfPath,I.status)))}`])}return Hr(e)}function Br(e,n){F(e,
n);return c.ok}function te(e,n,r=null,o=true,a){const l=En(e.home,e.env,e.selfPath,a);const i=[];const s=[];for(const t of l){if(t.install===null)continue;const u=Xe[t.
agentId];const f=t.install;if(f.kind==="refused"||f.kind==="failed"){const m=f.kind==="refused";i.push({agentId:t.agentId,label:u,path:t.path,outcome:m?"refused":
"failed",changed:false});const w=z(N(t.path),56);const k=m?{label:A.refusedFixLabel,lines:[A.refusedFix(w,n)]}:{label:A.refusedFixLabel,lines:[A.failedFix(n)]};
s.push(["",...b({kind:"warn",what:m?A.refusedWhat(u):A.failedWhat(u),why:[m?A.refusedWhy(w,N(f.why)):A.failedWhy(w,N(f.why))],fixLabel:k.label,fixes:k.lines},e.
colour)]);continue}i.push({agentId:t.agentId,label:u,path:t.path,outcome:f.kind==="installed"?"added":"already",changed:f.changed})}Je(e,{work:o,commit:r,rows:i,
agentBlocks:s});return i.filter(Zn).map(t=>t.agentId)}function ie(e,n){if(n&&e.colour)e.stdout.write(`
  ${Te.beat}`)}function Je(e,n){if(!n.work)return;const r=`${`  ${Te.beat}`.padEnd(45)}   ${M.hooksDone}`;e.stdout.write(e.colour?`\r${r}
`:`
${r}
`);const o=Qn(n.rows,e.colour,n.commit?.report??null);if(o.length>0)h(e.stdout,o);if((n.commit?.notes??[]).length>0)h(e.stdout,n.commit?.notes??[]);for(const a of[
...n.commit?.blocks??[],...n.agentBlocks])h(e.stdout,a)}const Xe={"claude-code":"Claude Code","codex-cli":"Codex CLI",cursor:"Cursor",antigravity:"Antigravity",
pi:"Pi"};function Ze(e,n){const r=Ee(e.agentId);const o=Xe[r.id];const a=r.locateCurrentTranscript;if(a===void 0)return{hasLocator:false,located:null,fresh:null,
agent:o,age:null};const l=e.now().getTime();const i=Date.now();const s=a(e.home,e.env,n,{now:l,maxAgeMs:Number.POSITIVE_INFINITY});if(s===null)return{hasLocator:true,
located:null,fresh:null,agent:o,age:null};if(Ue(e.home,e.env,{sessionId:s.sessionId,repoKey:n,transcript:s.path,size:s.size}))return{hasLocator:false,located:null,
fresh:null,agent:o,age:null};const t=l-s.mtimeMs<=tn?{...s,pinnedAtMs:i}:null;return{hasLocator:true,located:s,fresh:t,agent:o,age:on(s.mtimeMs,l)}}function ve(e,n){
const r=Wn(n,e.selfPath);Nn(e.home,[n]);if(r.kind==="hooks-path"||r.kind==="failed"){const a=z(n,52);void a;return{report:{clones:0,chained:0},notes:[],blocks:[
["",...b({kind:"warn",what:r.kind==="hooks-path"?L.hooksPathWhat:L.failedWhat,why:[r.kind==="hooks-path"?L.hooksPathWhy(N(r.configured)):L.failedWhy(N(r.why))],
fixLabel:L.hooksPathFixLabel,fixes:[L.hooksPathFixUnset,L.hooksPathFixManual(C(e.env,e.selfPath,I.postCommit))]},e.colour)]]}}const o=Re(e.env,e.selfPath).kind===
"plugin"?L.perClonePlugin(_e(e.env,e.selfPath)):Me(e.home)==="local"?L.perCloneLocal:L.perCloneNpm;return{report:{clones:1,chained:r.kind==="chained"?1:0},blocks:[],
notes:g(o,2)}}function Hr(e){const n=On(e.env,e.selfPath);if(n.kind==="ours"||n.kind==="foreign"&&_n(n.resolved)!==null)return c.ok;h(e.stderr,b({kind:"bad",code:n.
kind==="foreign"?"PATH_COMMAND_FOREIGN":"PATH_COMMAND_ABSENT",what:n.kind==="foreign"?E.foreignWhat:E.absentWhat,why:[n.kind==="foreign"?E.foreignWhy(z(N(n.resolved),
52)):E.absentWhy],fixLabel:E.fixLabel,fixes:[n.kind==="foreign"?E.fixReplace:E.fixInstall,E.fixDirectLabel,E.fixDirect]},e.colour));return c.failure}export{Q as HERE,te as agentHookBeat,Cr as askOrCancel,we as atHome,x as cancelled,Sr as cancelledLines,Do as connect,v as connectRerunOf,Lr as disclosure,Ir as grantsUnreadableBlock,
Tr as grantsUnreadableLines,Mr as holdBeat,Ur as holdLines,Br as holdTail,ve as installOneCommitHook,ne as obtainCredential,Ze as pinTestTranscript,Je as printSetupReport,
vr as readNames,ee as renewalWanted,qe as savedBlock,Fr as sendTestCapture,ie as setupBeatStart,Nr as signInLeftBehind,F as tail,me as toolsRun};
