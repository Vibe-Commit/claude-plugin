import{readFileSync as me,realpathSync as ue,statSync as fe}from"node:fs";import{dirname as S,join as O}from"node:path";import{isShellSafeToken as V}from"../args.js";
import{findOldCopies as he,lookForOldCopies as ce}from"../client_copies.js";import{purgeCloudQueue as pe}from"../commit_outbox.js";import{grantProject as ge,grantsUnreadable as we,
isCaptureAllowed as ke,isLocalSlug as ye,readAccountState as Y,readGrants as U,updateGrants as Q,EMPTY_GRANTS as Ce}from"../consent.js";import{COMMANDS as A,SCAN as q,
URLS as Se}from"../copy/index.js";import{HISTORY as Le}from"../copy/history.js";import{LOCAL as o}from"../copy/local.js";import{UNASKED as v}from"../copy/sign_in.js";
import{loadCredential as Oe}from"../credential.js";import{hasSaved as Ae}from"../delete_local.js";import{EXIT as w}from"../exit.js";import{firingSessions as ve,
readFirings as Ne}from"../firing.js";import{excludedFolders as Ee,grantedFolders as Te}from"../folder_grants.js";import{resolveRepoSlug as Pe}from"../git.js";import{
mergePending as We}from"../grants_sync.js";import{syncForVerb as be}from"../grants_verb.js";import{channelCommand as L,connectCommandFor as Ie,resolveOnPath as _e}from"../install.js";
import{endPackage as Fe,greetPackage as Me}from"../local_package.js";import{saveLocalSignIn as Ue}from"../local_sign_in.js";import{choiceSaved as $e,machineCapture as P,
machineSummary as Re,readPerClone as He}from"../machine_state.js";import{cloudFile as Be,deleteDue as $,enterMode as J,isFileAt as De,machineDir as Ge,modeAt as W,
modeNow as X,personsEnv as Ke,readMode as je,SIGN_IN_FILES as z,startNothingThatConnects as Ve}from"../mode.js";import{stayLocal as Ye,switchToCloud as Qe}from"../mode_switch.js";
import{switchToLocal as qe}from"../to_local.js";import{readingNow as Je}from"../old_sessions.js";import{copyToLocal as Xe,fireForWaitingCommits as ze,waitingCommits as Ze}from"../open_turns.js";
import{ingestUrl as xe}from"../post.js";import{buildModel as en,isNoChange as nn,NO_CHANGE as on}from"../picker.js";import{terminalSafe as b}from"../printable.js";
import{SESSION_LIVE_WINDOW_MS as rn}from"../spool.js";import{renderErrorBlock as I,tildePath as Z,truncatePath as tn,wrap as h}from"../term.js";import{canAsk as R}from"../terminal.js";
import{scaledMs as sn}from"../timer_scale.js";import{noteChoices as x}from"../off_times.js";import{uploadIdentity as ln}from"../upload_account.js";import{uploaderView as ee}from"../uploader_view.js";
import{applyTools as an,chooseTools as dn,toolsExit as mn,toolsLeftOut as un,unaskedToolsLines as fn}from"./agent_tools.js";import{agentHookBeat as hn,atHome as cn,
cancelled as ne,connect as pn,connectRerunOf as gn,grantsUnreadableBlock as wn,HERE as kn,installOneCommitHook as yn,readNames as Cn,setupBeatStart as Sn,toolsRun as Ln}from"./connect.js";
import{applyChange as On,choose as An,installCommitHooksForReport as vn,offAgainLines as Nn,onSlugs as En,pickFromNames as Tn,pickUnasked as Pn,turnedOnBy as oe}from"./connect_picker.js";
import{writeLines as m}from"./context.js";import{waitingLines as Wn}from"./off_local.js";import{leftToRead as bn,startAndSay as H}from"./read_old_sessions.js";import{
pickerNotListedLines as In,sawNoSession as _n,scanMachine as Fn}from"./scan.js";import{oldCopyBlock as re}from"./status_local.js";import{folderName as Mn,startUnasked as Un}from"./unasked.js";
import{offerHistory as $n}from"./upload_history.js";async function Qo(e,n,r){return n.mode==="cloud"?await Bn(e,n,r):await Qn(e,n,r)}const N=(e,n)=>L(e.env,e.selfPath,
n);function T(e,n,r,t,i){m(e.stderr,I({kind:"bad",code:n,what:r,why:[...t],fixLabel:o.fixLabel,fixes:i.map(l=>N(e,l))},e.colour));return w.failure}const Rn=2e4;
async function Hn(e){const{home:n,env:r}=e;const t=Date.now()+sn(Rn);const i=xe(r);if(i!==null&&$(n)===null){const{findTranscript:l}=await import("./finalize.js");
ze(n,{env:r,identity:ln(n,{url:i,env:r}),findTranscript:s=>l(n,r,s)})}for(;;){const{behind:l,commits:s}=ee(n,r,e.now().getTime());const d={sessions:l.sessions,commits:s.
waiting};const f=t-Date.now();if(W(n)!=="local"||$(n)!==null||d.sessions+d.commits===0||f<=0)return d;const{runUploadWorker:a}=await import("./upload_worker.js");
await a({home:n,env:r,nodeVersion:e.nodeVersion,selfPath:e.selfPath,totalMs:f}).catch(()=>void 0);await new Promise(c=>setTimeout(c,100))}}async function Bn(e,n,r){
const{mode:t,...i}=n;if(W(e.home)!=="cloud"){const s=he(e);if(s.length>0){m(e.stderr,re(e,s,o.notCloudWhat,o.notCloudWhy,o.toCloudCommand));return w.failure}const d=await Hn(
e);Fe(e.home);pe(e.home,e.now().getTime());try{Qe(e.home)}catch{return T(e,"STATE_FOLDER_UNWRITABLE",o.unwritableWhat,[o.unwritableWhy],[])}J(e.home,e.env);x(e.
home);m(e.stdout,h(Ae(e.home)?`${o.nowCloud} ${o.recordedStays}`:o.nowCloud,2));if(d.sessions+d.commits>0)m(e.stdout,["",...h(Le.notSaved(d.sessions,d.commits),
2)])}const l=await pn(e,i,r);if(Oe({env:e.env,home:e.home}).kind==="ok")await $n(e,n.uploadHistory??null,{fetch:globalThis.fetch});else m(e.stdout,["",...h(o.noSignInYet(
L(e.env,e.selfPath,A.connect),N(e,o.connectCommand)),2)]);return l}const B="@vibe-commit/local";const Dn=e=>{try{return e===null?null:ue(e)}catch{return null}};
function Gn(e){try{const{name:n,main:r}=JSON.parse(me(O(e,"package.json"),"utf8"));if(n!==B||typeof r!=="string")return null;const t=O(e,r);return fe(t).isFile()?
t:null}catch{return null}}function Kn(e){const n=[e.selfPath,_e(e.env,"vibecommit")].flatMap(l=>{const s=Dn(l);return s===null?[]:[O(S(S(S(s))),"local")]});const r=S(
S(process.execPath));const t=je(e.home);const i=t.kind==="ok"&&t.file.program!==void 0?[S(t.file.program)]:[];for(const l of[...n,O(r,"lib","node_modules",B),O(
S(process.execPath),"node_modules",B),...i]){const s=Gn(l);if(s!==null)return{program:s,node:process.execPath}}return null}function jn(e){const n=[...z,...z.map(
Be)].some(s=>De(O(Ge(e.home),s)));if(W(e.home)!=="cloud")return{signedIn:n,sessions:0,commits:0,running:0,recorded:[],byFolder:[]};const r=e.now().getTime();const t=ee(
e.home,e.env,r);const i=P(e.home);const l=ve(e.home).filter(s=>{const d=Ne(e.home,s,0).firings.at(-1)?.firing;return d!==void 0&&d.event.toLowerCase()!=="sessio\
nend"&&r-d.at<rn});return{signedIn:n,sessions:t.behind.sessions,commits:t.commits.waiting,running:l.length,recorded:i.kind==="on"?[...i.grants.owners.map(s=>`${s}\
/`),...i.repoEntries.flatMap(({slug:s})=>s??[])]:[],byFolder:i.kind==="on"?[...i.repoEntries.flatMap(({slug:s,path:d})=>s===null&&d!==null?[d]:[]),...i.folders].
map(s=>Z(s,e.home)):[]}}const D=10;function Vn(e,n,r){const t=P(e.home);const i=new Set(t.kind==="on"?[...t.grants.owners.map(a=>`${a}/`),...t.repoEntries.map(({
slug:a})=>a)]:[]);const l=a=>i.has(a)||i.has(`${a.split("/")[0]}/`);const s=n.recorded.filter(a=>!l(a));const d=[...s,...n.byFolder];const f=d.length>D?[...d.slice(
0,D),`and ${d.length-D} more`]:d;return I({kind:"ok",what:o.switchedWhat,why:[...r?n.signedIn?[o.signInDeleted(Se.settings)]:[]:[o.signInLeft],...n.sessions+n.commits>
0?[o.queueLeft(n.sessions,n.commits)]:[],...n.running>0?[o.running(n.running)]:[],...d.length>0?[o.noLonger(f.map(a=>b(a)).join(", "))]:[]],...s.length>0?{fixLabel:o.
recordThem,fixes:[L(e.env,e.selfPath,`${A.connect} ${s.filter(V).join(" ")}`)]}:{}},e.colour)}const Yn=e=>e.github!=null?"connect --github":e.device===true?"con\
nect --device":e.signIn===true?"connect --sign-in":null;async function Qn(e,n,r){const t=Yn(n);if(t!==null){m(e.stderr,h(o.noAccount(t,N(e,o.toCloudCommand)),2));
return w.usage}Ve();const i=await Cn(e,n.names??[],n);if(i.kind==="exit")return i.code;const l=Kn(e);if(l===null)return T(e,"LOCAL_PACKAGE_UNUSABLE",o.notInstalledWhat,
[o.notInstalledWhy],[o.updateCommand,o.connectCommand]);const s=await Me(e.home,{place:l});if(typeof s==="string")return T(e,"LOCAL_PACKAGE_UNUSABLE",o.notWorkingWhat,
[o.notWorkingWhy(s)],[o.updateCommand,o.connectCommand]);const d=$(e.home);if(d!==null){m(e.stderr,Wn(e,d));return w.failure}const f=()=>{m(e.stderr,["",...h(o.
changedMeanwhile,2)]);return w.failure};const a=W(e.home)==="local"?null:jn(e);if(a===null&&X(e.home)!=="local")return f();const c=a===null?[]:Ze(e.home);let u=true;
try{const g=a===null?Ye(e.home,l):await qe(e.home,l);if(g===null)return f();u=g;J(e.home,e.env);x(e.home);Ue(e.home)}catch{return T(e,"STATE_FOLDER_UNWRITABLE",
o.unwritableWhat,[o.unwritableWhy],[o.connectCommand])}const{code:k,scanned:p}=await zn(e,n,r,i);if(X(e.home)!=="local")return f();Xe(e.home,c);if(a===null&&!u)
m(e.stdout,["",...h(o.signInLeft,2)]);if(a!==null&&(a.signedIn||!u||a.sessions+a.commits+a.recorded.length+a.byFolder.length>0))m(e.stdout,["",...Vn(e,a,u)]);if(Ke(
e.env).VIBECOMMIT_TOKEN!==void 0)m(e.stdout,["",...h(o.tokenIgnored,2)]);const C=ce(e);if(C.length===0){if(p!==null)await qn(e,n,p,a!==null);return k}m(e.stdout,
["",...re(e,C,o.notLocalYetWhat,o.notLocalYetWhy)]);if(n.readOldSessions===true)m(e.stdout,h(o.oldLater(N(e,o.readOldOption)),2));return k===w.ok?w.notConnected:
k}async function qn(e,n,r,t){const i=n.readOldSessions===true;if(!i&&(n.noBackfill===true||n.mode!=="local"&&!t))return;const{count:l,outside:s,again:d,notes:f,
plan:a}=bn(e,()=>r);const c=o.oldFound(l-s,s);const u=C=>m(e.stdout,C.length===0?[]:["",...C.flatMap(g=>h(g,2))]);if(l===0){if(i&&d)H(e,0,a);else if(i)u([o.nothingOld]);
return u(f)}if(i||Je(e.home)?.running===true){H(e,l,a);return u(f)}const k=o.oldLeft(l,N(e,o.readOldOption));if(!R(e))return u([`${c} ${k}`,...f]);u([c,...f]);const p=await e.
ask(`  ${o.oldQuestion(l)}`).catch(()=>"n");if(/^\s*(y(es)?)?\s*$/i.test(p))H(e,l,a);else u([k])}function Jn(e,n,r){if(r.kind==="clone"||(n.names??[]).length>0||
r.keys===null||cn(e))return null;const t=Pe(r.keys.worktree);return ye(t)&&!ke(e.home,r.keys,()=>t)?r.keys:null}const Xn=5e3;function te(e,{excluded:n,pending:r}){
const t=r.filter(({op:i,kind:l})=>i==="exclude"&&l==="repo").map(({value:i})=>i);return[...new Set([...Y(e).account?.excluded??[],...t])].filter(i=>!n.includes(
i))}async function se(e,n=Xn){const r=()=>{const i=U(e.home);return i.kind==="ok"?te(e.home,i.grants):[]};const t=Date.now()+n;for(;;){if(r().length===0)return[];
Q(e.home,l=>({...l,pending:We(l.pending,te(e.home,l).map(s=>({op:"include",kind:"repo",value:s})),e.now())}));await be(e,false,{fetch:globalThis.fetch});const i=r();
if(i.length===0||Date.now()>=t)return i;await new Promise(l=>setTimeout(l,200))}}async function zn(e,n,r,t){const i=gn(e,n);if(we(e.home)){m(e.stderr,wn(e,i));return{
code:w.failure,scanned:null}}if(U(e.home).kind==="missing"&&(Y(e.home).account?.excluded??[]).length>0)Q(e.home,y=>y);await se(e,0);const l=$e(e.home);const s=Ln(
e,n,r);const d=R(e)?null:Un();const f=Jn(e,n,t);const a=t.kind==="clone"?t.keys:R(e)||!l?f:null;if(d!==null&&a===null&&f!==null)d.leftOut={name:Mn(f.worktree,e.
home),add:kn,turnedOff:false};const c=t.kind==="names"?t.here:null;m(e.stdout,["",`  ${q.beat}   ${q.beatDone}`]);const u=(r.scan??Fn)(e.home,e.env);const k=U(e.
home);const p=en({repos:u.repos,grants:k.kind==="ok"?k.grants:Ce,perClone:He(e.home),notListed:In(u.notListed,Ie(e.env,e.selfPath)),sawNothing:_n(u.notListed,e.
home),here:c,accountNotHere:[],folders:u.folders??[],grantedFolders:Te(e.home),excludedFolders:Ee(e.home),folderLabel:y=>tn(Z(y,e.home),46),tempRoots:e.tempRoots??
[]});const C=n.agents!=null&&(n.names??[]).length===0&&l;let g={kind:"none"};if(a!==null)ge(e.home,a.consent,e.now());else if(t.kind==="names"&&t.named.length>0)
g=Tn(e,p,t.named);else if(d!==null)g=Pn(e,p,c,t.kind==="names"?t.keys:null,d);else if(!C)g=await An(e,n,r,p,false,{header:false},true);if(g.kind==="cancel"){ne(
e);m(e.stdout,["",...ie(e)]);return{code:w.failure,scanned:null}}const E=g.kind==="change"?g.change:on;if(!nn(E))On(e,p,E,false);const le=oe(e,p,E);const _=await se(
e);if(s!==null&&!await dn(e,s,(n.names??[]).length>0&&l?"no":"yes"))return{code:ne(e),scanned:null};if(P(e.home).kind==="on"){const y=En(e,p,E);const j=[...new Set(
[...u.repos.filter(({slug:M})=>y(M.toLowerCase())).flatMap(M=>M.clones.map(({path:de})=>de)),...c?.kind==="repo"&&y(c.slug.toLowerCase())?[c.toplevel]:[]])];Sn(
e,true);hn(e,i,a!==null?yn(e,a.worktree):j.length>0?vn(e,j,i):null)}await an(e,s);if(_.length>0)return{code:T(e,"LOCAL_PACKAGE_UNUSABLE",o.stillOffWhat(b(_.join(
", "))),[o.stillOffWhy],[o.turnOnCommand(_.filter(V))]),scanned:null};const ae=oe(e,p,E);const F=le.filter(y=>!ae.includes(y));if(F.length>0)m(e.stderr,["",...Nn(
e,F)]);m(e.stdout,["",...ie(e)]);if(d!==null)m(e.stdout,[...Zn(e,d),...s===null?[]:fn(e,s)]);const K=s===null||d===null?null:un(e,s);if(K!==null)m(e.stdout,["",
...h(K,2)]);return{code:mn(F.length>0?w.failure:w.ok,s),scanned:u}}function ie(e){const n=P(e.home);if(n.kind!=="on")return I({kind:"ok",what:o.recordsNothingWhat,
why:[o.recordsNothing(L(e.env,e.selfPath,A.connect))]},e.colour);return[...I({kind:"ok",what:o.recordsWhat(Re(n)),why:[o.recordsWhy]},e.colour),...h(o.stop(L(e.
env,e.selfPath,A.off)),2),...h(o.nextStep(N(e,o.whyCommand)),2)]}const G=10;function Zn(e,n){const r=t=>L(e.env,e.selfPath,`${A.connect} ${t}`);if(n.leftOut!==null)
return["",...h((n.leftOut.turnedOff?v.staysOff:v.notAdded)(b(n.leftOut.name),r(n.leftOut.add)),2)];if(n.found.length===0)return[];return["",...h(v.found,2),...n.
found.slice(0,G).map(t=>`    ${b(t)}`),...n.found.length>G?h(v.more(n.found.length-G,L(e.env,e.selfPath,A.scan)),4):[],...h(v.add(r(v.repository)),2)]}export{Qo as connectInMode,Kn as findPlace};
