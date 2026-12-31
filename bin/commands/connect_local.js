import{readFileSync as de,realpathSync as ue,statSync as me}from"node:fs";import{dirname as L,join as O}from"node:path";import{isShellSafeToken as V}from"../args.js";
import{findOldCopies as fe,lookForOldCopies as he}from"../client_copies.js";import{purgeCloudQueue as ce}from"../commit_outbox.js";import{grantProject as pe,grantsUnreadable as ge,
isCaptureAllowed as ke,isLocalSlug as we,readAccountState as Y,readGrants as U,updateGrants as Q,EMPTY_GRANTS as ye}from"../consent.js";import{COMMANDS as A,SCAN as q,
URLS as Ce}from"../copy/index.js";import{HISTORY as Le}from"../copy/history.js";import{LOCAL as o}from"../copy/local.js";import{UNASKED as N}from"../copy/sign_in.js";
import{loadCredential as Se}from"../credential.js";import{EXIT as k}from"../exit.js";import{firingSessions as Oe,readFirings as Ae}from"../firing.js";import{excludedFolders as Ne,
grantedFolders as ve}from"../folder_grants.js";import{resolveRepoSlug as Ee}from"../git.js";import{mergePending as Te}from"../grants_sync.js";import{syncForVerb as Pe}from"../grants_verb.js";
import{channelCommand as S,connectCommandFor as We,resolveOnPath as be}from"../install.js";import{endPackage as Ie,greetPackage as _e}from"../local_package.js";
import{saveLocalSignIn as Fe}from"../local_sign_in.js";import{choiceSaved as Me,machineCapture as P,machineSummary as Ue,readPerClone as Re}from"../machine_state.js";
import{cloudFile as He,deleteDue as R,enterMode as J,isFileAt as $e,machineDir as Be,modeAt as W,modeNow as X,personsEnv as De,readMode as Ge,SIGN_IN_FILES as z,
startNothingThatConnects as Ke}from"../mode.js";import{stayLocal as je,switchToCloud as Ve}from"../mode_switch.js";import{switchToLocal as Ye}from"../to_local.js";
import{readingNow as Qe}from"../old_sessions.js";import{copyToLocal as qe,fireForWaitingCommits as Je,waitingCommits as Xe}from"../open_turns.js";import{ingestUrl as ze}from"../post.js";
import{buildModel as Ze,isNoChange as xe,NO_CHANGE as en}from"../picker.js";import{terminalSafe as b}from"../printable.js";import{SESSION_LIVE_WINDOW_MS as nn}from"../spool.js";
import{renderErrorBlock as I,tildePath as Z,truncatePath as on,wrap as h}from"../term.js";import{canAsk as H}from"../terminal.js";import{scaledMs as rn}from"../timer_scale.js";
import{uploadIdentity as tn}from"../upload_account.js";import{uploaderView as x}from"../uploader_view.js";import{applyTools as sn,chooseTools as ln,toolsExit as an,
toolsLeftOut as dn,unaskedToolsLines as un}from"./agent_tools.js";import{agentHookBeat as mn,atHome as fn,cancelled as ee,connect as hn,connectRerunOf as cn,grantsUnreadableBlock as pn,
HERE as gn,installOneCommitHook as kn,readNames as wn,setupBeatStart as yn,toolsRun as Cn}from"./connect.js";import{applyChange as Ln,choose as Sn,installCommitHooksForReport as On,
offAgainLines as An,onSlugs as Nn,pickFromNames as vn,pickUnasked as En,turnedOnBy as ne}from"./connect_picker.js";import{writeLines as u}from"./context.js";import{
waitingLines as Tn}from"./off_local.js";import{leftToRead as Pn,startAndSay as $}from"./read_old_sessions.js";import{pickerNotListedLines as Wn,sawNoSession as bn,
scanMachine as In}from"./scan.js";import{oldCopyBlock as oe}from"./status_local.js";import{folderName as _n,startUnasked as Fn}from"./unasked.js";import{offerHistory as Mn}from"./upload_history.js";
async function Ko(e,n,r){return n.mode==="cloud"?await Hn(e,n,r):await Vn(e,n,r)}const v=(e,n)=>S(e.env,e.selfPath,n);function T(e,n,r,t,i){u(e.stderr,I({kind:"\
bad",code:n,what:r,why:[...t],fixLabel:o.fixLabel,fixes:i.map(l=>v(e,l))},e.colour));return k.failure}const Un=2e4;async function Rn(e){const{home:n,env:r}=e;const t=Date.
now()+rn(Un);const i=ze(r);if(i!==null&&R(n)===null){const{findTranscript:l}=await import("./finalize.js");Je(n,{env:r,identity:tn(n,{url:i,env:r}),findTranscript:s=>l(
n,r,s)})}for(;;){const{behind:l,commits:s}=x(n,r,e.now().getTime());const d={sessions:l.sessions,commits:s.waiting};const f=t-Date.now();if(W(n)!=="local"||R(n)!==
null||d.sessions+d.commits===0||f<=0)return d;const{runUploadWorker:a}=await import("./upload_worker.js");await a({home:n,env:r,nodeVersion:e.nodeVersion,selfPath:e.
selfPath,totalMs:f}).catch(()=>void 0);await new Promise(c=>setTimeout(c,100))}}async function Hn(e,n,r){const{mode:t,...i}=n;if(W(e.home)!=="cloud"){const s=fe(
e);if(s.length>0){u(e.stderr,oe(e,s,o.notCloudWhat,o.notCloudWhy,o.toCloudCommand));return k.failure}const d=await Rn(e);Ie(e.home);ce(e.home,e.now().getTime());
try{Ve(e.home)}catch{return T(e,"STATE_FOLDER_UNWRITABLE",o.unwritableWhat,[o.unwritableWhy],[])}J(e.home,e.env);u(e.stdout,h(o.nowCloud,2));if(d.sessions+d.commits>
0)u(e.stdout,["",...h(Le.notSaved(d.sessions,d.commits),2)])}const l=await hn(e,i,r);if(Se({env:e.env,home:e.home}).kind==="ok")await Mn(e,n.uploadHistory??null,
{fetch:globalThis.fetch});else u(e.stdout,["",...h(o.noSignInYet(S(e.env,e.selfPath,A.connect),v(e,o.connectCommand)),2)]);return l}const B="@vibe-commit/local";
const $n=e=>{try{return e===null?null:ue(e)}catch{return null}};function Bn(e){try{const{name:n,main:r}=JSON.parse(de(O(e,"package.json"),"utf8"));if(n!==B||typeof r!==
"string")return null;const t=O(e,r);return me(t).isFile()?t:null}catch{return null}}function Dn(e){const n=[e.selfPath,be(e.env,"vibecommit")].flatMap(l=>{const s=$n(
l);return s===null?[]:[O(L(L(L(s))),"local")]});const r=L(L(process.execPath));const t=Ge(e.home);const i=t.kind==="ok"&&t.file.program!==void 0?[L(t.file.program)]:
[];for(const l of[...n,O(r,"lib","node_modules",B),O(L(process.execPath),"node_modules",B),...i]){const s=Bn(l);if(s!==null)return{program:s,node:process.execPath}}
return null}function Gn(e){const n=[...z,...z.map(He)].some(s=>$e(O(Be(e.home),s)));if(W(e.home)!=="cloud")return{signedIn:n,sessions:0,commits:0,running:0,recorded:[],
byFolder:[]};const r=e.now().getTime();const t=x(e.home,e.env,r);const i=P(e.home);const l=Oe(e.home).filter(s=>{const d=Ae(e.home,s,0).firings.at(-1)?.firing;return d!==
void 0&&d.event.toLowerCase()!=="sessionend"&&r-d.at<nn});return{signedIn:n,sessions:t.behind.sessions,commits:t.commits.waiting,running:l.length,recorded:i.kind===
"on"?[...i.grants.owners.map(s=>`${s}/`),...i.repoEntries.flatMap(({slug:s})=>s??[])]:[],byFolder:i.kind==="on"?[...i.repoEntries.flatMap(({slug:s,path:d})=>s===
null&&d!==null?[d]:[]),...i.folders].map(s=>Z(s,e.home)):[]}}const D=10;function Kn(e,n,r){const t=P(e.home);const i=new Set(t.kind==="on"?[...t.grants.owners.map(
a=>`${a}/`),...t.repoEntries.map(({slug:a})=>a)]:[]);const l=a=>i.has(a)||i.has(`${a.split("/")[0]}/`);const s=n.recorded.filter(a=>!l(a));const d=[...s,...n.byFolder];
const f=d.length>D?[...d.slice(0,D),`and ${d.length-D} more`]:d;return I({kind:"ok",what:o.switchedWhat,why:[...r?n.signedIn?[o.signInDeleted(Ce.settings)]:[]:[
o.signInLeft],...n.sessions+n.commits>0?[o.queueLeft(n.sessions,n.commits)]:[],...n.running>0?[o.running(n.running)]:[],...d.length>0?[o.noLonger(f.map(a=>b(a)).
join(", "))]:[]],...s.length>0?{fixLabel:o.recordThem,fixes:[S(e.env,e.selfPath,`${A.connect} ${s.filter(V).join(" ")}`)]}:{}},e.colour)}const jn=e=>e.github!=null?
"connect --github":e.device===true?"connect --device":e.signIn===true?"connect --sign-in":null;async function Vn(e,n,r){const t=jn(n);if(t!==null){u(e.stderr,h(
o.noAccount(t,v(e,o.toCloudCommand)),2));return k.usage}Ke();const i=await wn(e,n.names??[],n);if(i.kind==="exit")return i.code;const l=Dn(e);if(l===null)return T(
e,"LOCAL_PACKAGE_UNUSABLE",o.notInstalledWhat,[o.notInstalledWhy],[o.updateCommand,o.connectCommand]);const s=await _e(e.home,{place:l});if(typeof s==="string")
return T(e,"LOCAL_PACKAGE_UNUSABLE",o.notWorkingWhat,[o.notWorkingWhy(s)],[o.updateCommand,o.connectCommand]);const d=R(e.home);if(d!==null){u(e.stderr,Tn(e,d));
return k.failure}const f=()=>{u(e.stderr,["",...h(o.changedMeanwhile,2)]);return k.failure};const a=W(e.home)==="local"?null:Gn(e);if(a===null&&X(e.home)!=="loc\
al")return f();const c=a===null?[]:Xe(e.home);let m=true;try{const g=a===null?je(e.home,l):await Ye(e.home,l);if(g===null)return f();m=g;J(e.home,e.env);Fe(e.home)}catch{
return T(e,"STATE_FOLDER_UNWRITABLE",o.unwritableWhat,[o.unwritableWhy],[o.connectCommand])}const{code:w,scanned:p}=await Jn(e,n,r,i);if(X(e.home)!=="local")return f();
qe(e.home,c);if(a===null&&!m)u(e.stdout,["",...h(o.signInLeft,2)]);if(a!==null&&(a.signedIn||!m||a.sessions+a.commits+a.recorded.length+a.byFolder.length>0))u(e.
stdout,["",...Kn(e,a,m)]);if(De(e.env).VIBECOMMIT_TOKEN!==void 0)u(e.stdout,["",...h(o.tokenIgnored,2)]);const C=he(e);if(C.length===0){if(p!==null)await Yn(e,n,
p,a!==null);return w}u(e.stdout,["",...oe(e,C,o.notLocalYetWhat,o.notLocalYetWhy)]);if(n.readOldSessions===true)u(e.stdout,h(o.oldLater(v(e,o.readOldOption)),2));
return w===k.ok?k.notConnected:w}async function Yn(e,n,r,t){const i=n.readOldSessions===true;if(!i&&(n.noBackfill===true||n.mode!=="local"&&!t))return;const{count:l,
outside:s,again:d,notes:f,plan:a}=Pn(e,()=>r);const c=o.oldFound(l-s,s);const m=C=>u(e.stdout,C.length===0?[]:["",...C.flatMap(g=>h(g,2))]);if(l===0){if(i&&d)$(
e,0,a);else if(i)m([o.nothingOld]);return m(f)}if(i||Qe(e.home)?.running===true){$(e,l,a);return m(f)}const w=o.oldLeft(l,v(e,o.readOldOption));if(!H(e))return m(
[`${c} ${w}`,...f]);m([c,...f]);const p=await e.ask(`  ${o.oldQuestion(l)}`).catch(()=>"n");if(/^\s*(y(es)?)?\s*$/i.test(p))$(e,l,a);else m([w])}function Qn(e,n,r){
if(r.kind==="clone"||(n.names??[]).length>0||r.keys===null||fn(e))return null;const t=Ee(r.keys.worktree);return we(t)&&!ke(e.home,r.keys,()=>t)?r.keys:null}const qn=5e3;
function re(e,{excluded:n,pending:r}){const t=r.filter(({op:i,kind:l})=>i==="exclude"&&l==="repo").map(({value:i})=>i);return[...new Set([...Y(e).account?.excluded??
[],...t])].filter(i=>!n.includes(i))}async function te(e,n=qn){const r=()=>{const i=U(e.home);return i.kind==="ok"?re(e.home,i.grants):[]};const t=Date.now()+n;
for(;;){if(r().length===0)return[];Q(e.home,l=>({...l,pending:Te(l.pending,re(e.home,l).map(s=>({op:"include",kind:"repo",value:s})),e.now())}));await Pe(e,false,
{fetch:globalThis.fetch});const i=r();if(i.length===0||Date.now()>=t)return i;await new Promise(l=>setTimeout(l,200))}}async function Jn(e,n,r,t){const i=cn(e,n);
if(ge(e.home)){u(e.stderr,pn(e,i));return{code:k.failure,scanned:null}}if(U(e.home).kind==="missing"&&(Y(e.home).account?.excluded??[]).length>0)Q(e.home,y=>y);
await te(e,0);const l=Me(e.home);const s=Cn(e,n,r);const d=H(e)?null:Fn();const f=Qn(e,n,t);const a=t.kind==="clone"?t.keys:H(e)||!l?f:null;if(d!==null&&a===null&&
f!==null)d.leftOut={name:_n(f.worktree,e.home),add:gn,turnedOff:false};const c=t.kind==="names"?t.here:null;u(e.stdout,["",`  ${q.beat}   ${q.beatDone}`]);const m=(r.
scan??In)(e.home,e.env);const w=U(e.home);const p=Ze({repos:m.repos,grants:w.kind==="ok"?w.grants:ye,perClone:Re(e.home),notListed:Wn(m.notListed,We(e.env,e.selfPath)),
sawNothing:bn(m.notListed,e.home),here:c,accountNotHere:[],folders:m.folders??[],grantedFolders:ve(e.home),excludedFolders:Ne(e.home),folderLabel:y=>on(Z(y,e.home),
46),tempRoots:e.tempRoots??[]});const C=n.agents!=null&&(n.names??[]).length===0&&l;let g={kind:"none"};if(a!==null)pe(e.home,a.consent,e.now());else if(t.kind===
"names"&&t.named.length>0)g=vn(e,p,t.named);else if(d!==null)g=En(e,p,c,t.kind==="names"?t.keys:null,d);else if(!C)g=await Sn(e,n,r,p,false,{header:false},true);
if(g.kind==="cancel"){ee(e);u(e.stdout,["",...se(e)]);return{code:k.failure,scanned:null}}const E=g.kind==="change"?g.change:en;if(!xe(E))Ln(e,p,E,false);const ie=ne(
e,p,E);const _=await te(e);if(s!==null&&!await ln(e,s,(n.names??[]).length>0&&l?"no":"yes"))return{code:ee(e),scanned:null};if(P(e.home).kind==="on"){const y=Nn(
e,p,E);const j=[...new Set([...m.repos.filter(({slug:M})=>y(M.toLowerCase())).flatMap(M=>M.clones.map(({path:ae})=>ae)),...c?.kind==="repo"&&y(c.slug.toLowerCase())?
[c.toplevel]:[]])];yn(e,true);mn(e,i,a!==null?kn(e,a.worktree):j.length>0?On(e,j,i):null)}await sn(e,s);if(_.length>0)return{code:T(e,"LOCAL_PACKAGE_UNUSABLE",o.
stillOffWhat(b(_.join(", "))),[o.stillOffWhy],[o.turnOnCommand(_.filter(V))]),scanned:null};const le=ne(e,p,E);const F=ie.filter(y=>!le.includes(y));if(F.length>
0)u(e.stderr,["",...An(e,F)]);u(e.stdout,["",...se(e)]);if(d!==null)u(e.stdout,[...Xn(e,d),...s===null?[]:un(e,s)]);const K=s===null||d===null?null:dn(e,s);if(K!==
null)u(e.stdout,["",...h(K,2)]);return{code:an(F.length>0?k.failure:k.ok,s),scanned:m}}function se(e){const n=P(e.home);if(n.kind!=="on")return I({kind:"ok",what:o.
recordsNothingWhat,why:[o.recordsNothing(S(e.env,e.selfPath,A.connect))]},e.colour);return[...I({kind:"ok",what:o.recordsWhat(Ue(n)),why:[o.recordsWhy]},e.colour),
...h(o.stop(S(e.env,e.selfPath,A.off)),2),...h(o.nextStep(v(e,o.whyCommand)),2)]}const G=10;function Xn(e,n){const r=t=>S(e.env,e.selfPath,`${A.connect} ${t}`);
if(n.leftOut!==null)return["",...h((n.leftOut.turnedOff?N.staysOff:N.notAdded)(b(n.leftOut.name),r(n.leftOut.add)),2)];if(n.found.length===0)return[];return["",
...h(N.found,2),...n.found.slice(0,G).map(t=>`    ${b(t)}`),...n.found.length>G?h(N.more(n.found.length-G,S(e.env,e.selfPath,A.scan)),4):[],...h(N.add(r(N.repository)),
2)]}export{Ko as connectInMode,Dn as findPlace};
