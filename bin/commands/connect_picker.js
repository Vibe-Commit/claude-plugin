import{realpathSync as Qe}from"node:fs";import{noteDisclosureShown as Xe}from"../commit_scope_notice.js";import{revokeRepoLocally as Zn}from"../grants_apply.js";
import{dialectFor as Ye}from"../agents/registry.js";import{AGENT_NAMES as xn}from"../copy/history_tools.js";import{AGENT_HOOKS as Je,COMMANDS as ln,COMMIT_HOOK as ne,
CONNECT as E,OFF as Ze,PICKER as c,SCAN as Tn,URLS as K}from"../copy/index.js";import{accountLacks as ee,EMPTY_GRANTS as nn,GrantsUnreadableError as oe,grantsUnreadable as xe,
isCaptureAllowed as no,isAffirmative as eo,normalizeOwner as sn,normalizeSlug as y,ownerOfSlug as U,readAccountState as oo,readGrants as W,readPendingOffer as dn,
revokeProject as to,slugGrantedHere as ro,updateGrants as te}from"../consent.js";import{isShellSafeToken as lo}from"../args.js";import{loadCredential as io}from"../credential.js";
import{credentialFingerprint as re}from"../post.js";import{excludeFolder as le,excludedFolders as so,folderStandingOf as ie,grantFolder as uo,grantedFolders as Un}from"../folder_grants.js";
import{EXIT as H}from"../exit.js";import{mergePending as se}from"../grants_sync.js";import{readAccountView as ao,syncForVerb as en}from"../grants_verb.js";import{
noteHookClones as co}from"../hook_clones.js";import{channelCommand as un,connectCommandFor as fo,installCaptureHooks as po,installChannel as mo}from"../install.js";
import{workingNames as ho}from"../setup_report.js";import{agentHookVerdicts as ko}from"../agent_install.js";import{commitFindingsFor as wo,setupState as go}from"../setup_state.js";
import{choiceSaved as yo,forgetOffer as de,machineCapture as I,machineSummary as an,readPerClone as ue}from"../machine_state.js";import{buildModel as Co,folderCaptureAgents as Oo,
grantQuestion as So,grantScopeLines as vo,hasAdditions as z,isNoChange as Ln,NO_CHANGE as j,notUnderstoodLines as Fo,parseTyped as Ro,preChange as No,renderGrantBlock as bo,
renderTyped as Ao}from"../picker.js";import{runChecklist as Po}from"../picker_checklist.js";import{isHeldDelivery as $o}from"../post.js";import{resolveProjectKeys as To}from"../project.js";
import{paint as q,renderErrorBlock as ae,tildePath as ce,truncatePath as fe,wrap as S}from"../term.js";import{terminalSafe as Mn}from"../printable.js";import{signInBeat as Uo}from"./browser_credential.js";
import{accountChange as Lo,accountNoteLines as pe,changeOps as me,commitG as Mo,joiningMachine as Eo,lastAccountState as he,mintForG as Ho,settleG as Io,splitAccountExclusions as Bo}from"./connect_account.js";
import{agentHookBeat as ke,atHome as Go,HERE as jo,printSetupReport as we,setupBeatStart as En,askOrCancel as ge,cancelledLines as qo,disclosure as _o,grantsUnreadableLines as Do,
holdLines as Ko,holdTail as Wo,obtainCredential as zo,pinTestTranscript as Vo,sendTestCapture as Qo,tail as Xo,connectRerunOf as cn,renewalWanted as ye,signInLeftBehind as Yo,
toolsRun as Jo}from"./connect.js";import{applyTools as Ce,chooseTools as Zo,nextStep as xo,toolsExit as nt,toolsToDo as et}from"./agent_tools.js";import{writeLines as R}from"./context.js";
import{waitingNames as Oe}from"./held.js";import{canAsk as ot}from"../terminal.js";import{endUnasked as tt,folderName as Se,noteSignIn as rt,nothingCaptured as lt,
startUnasked as it}from"./unasked.js";import{replaceableInline as st}from"./credential_problem.js";import{pickerNotListedLines as dt,sawNoSession as ut,scanMachine as at}from"./scan.js";
async function Cr(n,e,o,r,d=null,l=null){const s={credential:null,signIn:null,snapshot:null,origin:"",notes:[],committed:false,end:null};const i=ot(n)?null:it(e);
const u=Jo(n,e,o);try{const h={gone:()=>[]};const N=await ct(n,e,o,r,d,s,l,i,u,h);const g=i===null?nt(N,u):tt(n,i,true,N,u);const a=h.gone();if(a.length>0)R(n.stderr,
["",...Lt(n,a)]);return g===H.ok&&a.length>0?H.failure:g}finally{await Io(n,o,s,cn(n,e))}}function b(n){switch(n.kind){case"grantsUnreadable":return{stdout:[],stderr:Do(
n.colour,n.connectCommand),exit:H.failure};case"mintExit":return{stdout:[],stderr:[],exit:n.code};case"cancelled":return Q(true,n.holdsCredential);case"quit":{const e=n.
faultyFile?E.faultyFileQuit(n.connectCommand):n.setup==="unfinished"?c.quitUnfinished(n.connectCommand):n.setup==="repair"&&n.summary!==null?c.quitRepair(n.summary,
n.connectCommand):typeof n.setup==="object"&&n.setup!==null&&n.summary!==null?c.quitAgentNotSetUp(n.summary,xn[n.setup.absent],n.connectCommand):n.summary!==null?
c.noChanges(n.summary):c.noChangesPlain;return{...Q(false,n.holdsCredential),stdout:["",...S(e,2)]}}case"nothingChosen":return{...Q(false,n.holdsCredential),stdout:[
"",...S(n.summary!==null?c.noChanges(n.summary):c.nothingGranted(n.connectCommand),2)]};case"declined":return{...Q(false,n.holdsCredential),stdout:[...n.holdsCredential?
[]:["",...S(E.declined,2)],...n.setupUnfinished?["",...S(c.endingUnfinished(n.connectCommand),2)]:[]]};case"removalsOnly":return Fe(n);case"stoppedOnNo":return ve(
n);case"signInFailed":return{stdout:[],stderr:[],exit:n.code};case"notCommitted":return{stdout:[],stderr:[],settle:n.outcome,exit:H.failure};case"obtainFailed":
return{stdout:[],stderr:[],exit:n.code};case"held":return{stdout:Ko(n.colour),stderr:[],then:{tail:"holdTail",unconfirmed:n.unconfirmed}};case"done":return{stdout:[
"",...n.recap!=null?[`  ${q(n.colour,"text",n.recap)}`]:[],...n.note!=null?[`  ${q(n.colour,"muted",n.note)}`]:[],...n.next!=null?S(n.next,2):[],`  ${q(n.colour,
"accent",n.url)}`,...n.last!=null?["",...S(n.last,2)]:[]],stderr:[],then:{tail:"tail",unconfirmed:n.unconfirmed}}}}function Q(n,e){const o=n?H.failure:H.ok;if(e)
return{stdout:[],stderr:[],settle:n?"cancelled":"declined",exit:o};return{stdout:n?qo():[],stderr:[],exit:o}}function ve(n){return{...Q(false,n.holdsCredential),
stdout:["",...S(c.stoppedOnNo(n.names),2),...n.setupUnfinished?["",...S(c.endingUnfinished(n.connectCommand),2)]:[]]}}function Fe(n){const e=n.stoppedFolders?n.
stoppedRepos?c.stoppedMixed:c.stoppedFolders:c.stopped;return{...Q(false,n.holdsCredential),stdout:["",...S(e,2),...n.setupUnfinished?["",...S(c.endingUnfinished(
n.connectCommand),2)]:[]]}}async function ct(n,e,o,r,d,l,s,i,u,h){const N=t=>{R(n.stdout,t.stdout);R(n.stderr,t.stderr)};const g=t=>{if(t.settle!==void 0)l.end=
t.settle;return t.exit};const a=t=>{N(t);if(t.then!==void 0)return t.then.tail==="holdTail"?Wo(n,t.then.unconfirmed):Xo(n,t.then.unconfirmed);return g(t)};const w=cn(
n,e);if(xe(n.home))return a(b({kind:"grantsUnreadable",colour:n.colour,connectCommand:w}));const P=`  ${Tn.beat}`;if(n.colour)n.stdout.write(`
${P}`);const k=(o.scan??at)(n.home,n.env);const f=bt(n,o,k,r);n.stdout.write(n.colour?`\r${P}   ${Tn.beatDone}
`:`
${P}   ${Tn.beatDone}
`);const v=o.account??null;const B=io({env:n.env,home:n.home});const _=B.kind==="ok";const Gn=B.kind==="unreadable"?st(B):B.kind==="wrong-class"&&B.source==="fi\
le";let V=false;let jn=false;let kn=null;if(v!==null&&_){const t=await en(n,false,v,{unasked:i!==null});if(t.kind!=="ran"||t.result.kind!=="synced")kn=t;V=t.kind===
"ran"&&t.disclosed===true;jn=t.kind==="ran"&&t.result.kind==="unauthorized"}const L=At(n,o,f,jn);const on=_&&await ye(n,e,o);const wn=on&&s===null&&I(n.home).kind===
"on";const gn=Rt(L)||on||i!==null&&!_;const qn=W(n.home);const yn=qn.kind==="ok"?qn.grants:nn;const Cn=ue(n.home);const tn=v!==null&&_?ao(n.home,Cn.flatMap(t=>t.
slug===null?[]:[t.slug]),{kind:"skipped"}):null;const Me=tn===null?[]:Ct(n.home,yn,Cn);const C=Co({repos:k.repos,grants:{...yn,excluded:[...yn.excluded,...Me]},
perClone:Cn,notListed:dt(k.notListed,fo(n.env,n.selfPath)),sawNothing:ut(k.notListed,n.home),here:r,accountNotHere:tn===null?[]:tn.notHere,folders:k.folders??[],
grantedFolders:Un(n.home),excludedFolders:so(n.home),folderLabel:t=>fe(ce(t,n.home),46),tempRoots:n.tempRoots??[]});const Ee=v!==null&&B.kind==="absent"&&n.stdinIsTty&&
o.browser!==void 0;const _n={header:false};if(s===null&&i===null&&!wn){const t=Ne(n,e,C);if(t.kind==="typed"&&t.why!==null)R(n.stdout,ht(n,t.why,w))}const On=[];
let A=s!==null?St(n,C,s,On):i!==null?gt(n,C,r,d,i):wn?{kind:"none"}:await be(n,e,o,C,Ee,_n,gn);const Sn=Ae(On);let vn=[...Sn.addOwners.map(t=>`${t}/`),...Sn.turnOn];
let m=j;h.gone=()=>{const t=[...In(n,C,Sn),...In(n,C,m)];return vn.filter(p=>!t.includes(p))};const rn=On.filter(({kind:t,key:p})=>t!=="folder"&&(kn!==null||tn!==
null&&ee(n.home,t==="owner"?`${p}/`:p)));if(v!==null&&rn.length>0){Ot(n,Ae(rn));const t=Oe(n.home).length;const p=kn??await en(n,false,v,{quietFirst:true,unasked:i!==
null});const $=pe(n,p,w);const F=Oe(n.home).length<t?` ${c.waitedUploaded}`:"";R(n.stdout,$.length>0?$:S(`${c.onInAccountNow(rn.map(({token:O})=>O).join(", "),rn.
length)}${F}`,2))}let X=null;if(A.kind==="account"&&v!==null){const t=await Ho(n,e,o,v);if(t.kind==="exit")return a(b({kind:"mintExit",code:t.code}));l.credential=
t.credential;l.signIn=t.signIn;l.notes=t.notes;l.snapshot=t.snapshot;l.origin=t.origin;const p=t.snapshot===null?j:Lo(t.snapshot);if(Ln(p)){R(n.stdout,["",...S(
t.snapshot===null?c.gUnavailable(w):c.gEmpty,2),""]);A=await be(n,e,o,C,false,_n,gn)}else{const $=new Set(C.owners.flatMap(F=>F.repos.map(O=>O.slug)));X={noClone:new Set(
p.addRepos.filter(F=>!$.has(F)))};A={kind:"change",change:p,noClone:X.noClone}}}if(A.kind==="cancel"||A.kind==="account")return a(b({kind:"cancelled",holdsCredential:l.
credential!==null}));if(A.kind==="quit"){const t=I(n.home);return a(b({kind:"quit",summary:t.kind==="on"?an(t):null,holdsCredential:l.credential!==null,setup:pn(
L),connectCommand:w,faultyFile:Gn}))}const Fn=A.kind==="none"||Ln(A.change);const He=A.kind==="change"&&z(A.change);if(u!==null&&(u.setUp||He||i!==null)){const t=wn?
"unless-some-have":s!==null&&u.setUp?"no":"yes";if(!await Zo(n,u,t))return a(b({kind:"cancelled",holdsCredential:l.credential!==null}))}const Ie=vt(n,C,dn(n.home));
if(Fn&&!gn&&!et(n,u)&&(Ie.length===0||i!==null)&&!Ft(L,r)&&!Gn){if(h.gone().length>0)return H.ok;if(i!==null&&I(n.home).kind!=="on")return H.ok;const t=I(n.home);
return a(b({kind:"nothingChosen",summary:t.kind==="on"?an(t):null,connectCommand:w,holdsCredential:l.credential!==null}))}const Y=!Fn&&v!==null&&X===null;let M=null;
if(A.kind==="change"&&!Ln(A.change)){const t=v!==null&&X===null?he(n.home):null;const p=Bo(A.change,t===null?[]:t.excluded);m=p.change;const $={reposHere:yt(C),
noClone:A.noClone,accountOff:p.accountOff,folderLabels:mn(C)};M=i!==null?null:ft(n,e,d,r,m,l.snapshot?.excluded??[]);if(i!==null){const F=[...m.addOwners.map(O=>`${O}\
/`),...m.addRepos,...m.turnOn].map(O=>({name:O,off:O}));i.added.push(...F,...(m.addFolders??[]).map(O=>({name:Se(O,n.home),off:""})))}else{R(n.stdout,z(m)?["",..._o(
n,true)]:[""]);if(z(m))Xe();R(n.stdout,bo(m,$,n.colour,X===null?c.chose:c.accountGrants));const F=M?.pin.fresh&&M.pin.age!==null?{agent:M.pin.agent,activity:c.activeAgo(
M.pin.age)}:null;R(n.stdout,vo(m,F));const O=await ge(n,So(m,n.colour,E.consentAnswers,mn(C)));if(O===null)return a(b({kind:"cancelled",holdsCredential:l.credential!==
null}));if(!eo(O)){for(const T of m.addFolders??[])le(n.home,T,n.now());if(!$t(m)){return a(b({kind:"declined",holdsCredential:l.credential!==null,setupUnfinished:pn(
L)==="unfinished",connectCommand:w}))}try{Hn(n,C,Tt(m),Y)}catch(T){if(!(T instanceof oe))throw T;return a(b({kind:"grantsUnreadable",colour:n.colour,connectCommand:w}))}
const G=ve({kind:"stoppedOnNo",names:Ut(m,mn(C)),holdsCredential:l.credential!==null,setupUnfinished:pn(L)==="unfinished",connectCommand:w});N(G);if(Y&&_)await en(
n,false,v,{quietFirst:V});return g(G)}}try{Hn(n,C,m,Y)}catch(F){if(!(F instanceof oe))throw F;return a(b({kind:"grantsUnreadable",colour:n.colour,connectCommand:w}))}
vn=[...vn,...In(n,C,m)];if(!z(m)){const F=(m.stopFolders??[]).length>0;const O=m.stopOwners.length+m.stopRepos.length+m.stopClones.length>0;const G=Fe({kind:"re\
movalsOnly",stoppedFolders:F,stoppedRepos:O,holdsCredential:l.credential!==null,setupUnfinished:pn(L)==="unfinished",connectCommand:w});N(G);await Ce(n,u);if(Y&&
_)await en(n,false,v,{quietFirst:V});return g(G)}}const Dn=hn(n,C,m);const Be=k.repos.filter(t=>Dn(y(t.slug)));const J=[...new Set([...Be.flatMap(t=>t.clones.map(
p=>p.path)),...r!==null&&r.kind==="repo"&&Dn(y(r.slug))?[r.toplevel]:[]])];let Rn=[];if(Fn&&L.kind==="checked"){const t=mo(n.env,n.selfPath).kind==="plugin";const p=r!==
null&&r.kind==="repo"?r.toplevel:null;const $=L.commitHooks.filter(T=>T.writable&&(T.stale||T.state.kind==="off"&&(!t||T.toplevel===p)||!t&&T.state.kind==="fore\
ign")).map(T=>T.toplevel);const F=L.agents.length>0||L.noAgentHooks;const O=$.length>0||F;En(n,O);const G=$.length>0?Bn(n,$,w):null;if(F)Rn=ke(n,w,G,O);else we(
n,{work:O,commit:G,rows:[],agentBlocks:[]})}else{const t=J.length>0||ko(n.home,n.env,n.selfPath).length>0;En(n,t);const p=J.length>0?Bn(n,J,w):null;Rn=ke(n,w,p,
t)}await Ce(n,u);const Ge=on||e.signIn===true&&await ye(n,e,o);if(e.signIn===true&&!Ge&&i===null){const t=await Uo(n,{retry:"sign-in",typedFixes:[cn(n,e)],verify:true,
afterWrites:()=>Yo(n),...o.fetch===void 0?{}:{fetch:o.fetch}});if(t!==H.ok)return a(b({kind:"signInFailed",code:t}))}const Kn=l.credential===null?"committed":await Mo(
n,l);if(Kn!=="committed"){return a(b({kind:"notCommitted",outcome:Kn}))}const je=()=>{const{repos:t,folders:p}=$e(n,C,k,m,dn(n.home));return t.length+p.length>0};
if(i!==null&&(e.noBackfill===true||!je()))de(n.home);const D=await zo(n,o,e,"repos",{renew:on,noticeShown:z(m)});if(i!==null)rt(i,D);if(D.kind==="exit")return a(
b({kind:"obtainFailed",code:D.code}));const qe=!_;const _e=B.kind!=="ok"||re(D.credential)!==re(B.credential);let Z=[];let Nn=null;let Wn=false;if(v!==null){if(_e||
Y){const t=await en(n,false,v,{quietFirst:V,unasked:i!==null});Nn=t;if(t.kind==="ran"&&t.disclosed===true)V=true}if(qe&&l.credential===null&&i===null){const t=await Eo(
n,v,E.consentAnswers,V);Z=t.names;Wn=t.cancelled;if(t.sync!==null)Nn=t.sync}}const bn=Z.length===0?[]:[...new Set(k.repos.filter(t=>Pt(Z,t.slug)).flatMap(t=>t.clones.
map(p=>p.path)))].filter(t=>!J.includes(t));if(bn.length>0){En(n,true);we(n,{work:true,commit:Bn(n,bn,w),rows:[],agentBlocks:[]})}let x=null;if(M!==null){const t=M.
pin.fresh;const{delivery:p,withheld:$,skipped:F,partial:O}=M.pin.hasLocator&&t===null?{delivery:null,withheld:false,skipped:false,partial:false}:await Qo(n,M.keys,
D.credential,t);x={hasLocator:M.pin.hasLocator,found:t,delivery:p,withheld:$,skipped:F,partial:O===true};if(p?.kind==="attempted"&&p.conversationId!==void 0&&r!==
null){u?.uploaded.push({agent:Ye(n.agentId).id,where:r.slug,atMs:n.now().getTime()})}if($o(p)){return a(b({kind:"held",colour:n.colour,unconfirmed:D.unconfirmed}))}}
const An=pe(n,Nn,w);const De=h.gone();if(I(n.home).kind==="on"){const t=pt(n.home,r,k.repos,m,l.snapshot?.excluded??[]);Ht(n,C,m,J.length+bn.length===0,Z,An,Rn,
t,De)}else if(An.length>0){R(n.stdout,["",...An])}const zn=m.addFolders??[];if(zn.length>0){const t=mn(C);R(n.stdout,["",...S(c.onFolders(zn.map(p=>Mn(t.get(p)??
p)).join(", ")),2),...S(c.onFoldersProof(Oo()),2)])}let Pn=mt(x);const Ke=dn(n.home);if(i===null)de(n.home);const{repos:Vn,folders:Qn}=$e(n,C,k,m,[...Te(m),...Ue(
Z),...Ke]);const Xn=e.noBackfill===true;let Yn=0;if(i===null&&o.backfill!==void 0&&!Xn&&(Vn.length>0||Qn.length>0)&&!Wn){const t=await o.backfill(n,Vn,Qn,{onUploaded:p=>u?.
uploaded.push(p)});Yn=t.kind==="declined"?0:t.uploaded;if(t.kind!=="declined"&&t.uploaded>0)Pn=K.conversations}const $n=I(n.home);const We=$n.kind==="on"?E.recap(
an($n)):null;const ze=x?.withheld===true;const Jn=i===null?xo(n,u)??lt(n,null):null;const Ve=Jn===null&&Pn===K.dashboard&&Yn===0&&$n.kind==="on"?E.nextStep(un(n.
env,n.selfPath,ln.status)):null;return a(b({kind:"done",colour:n.colour,url:Pn,unconfirmed:D.unconfirmed,recap:We,note:ze?x?.partial===true?E.checkWithheldAfterSend:
E.checkWithheld:x?.skipped===true?E.checkSkipped:Xn?E.noBackfillRecap:null,next:Ve,last:Jn}))}function ft(n,e,o,r,d,l=[]){if(o===null||r===null||r.kind!=="repo"||
e.noBackfill===true)return null;const s=y(r.slug);return Re(s,d)&&!fn(n.home,s,d,l)?{keys:o,pin:Vo(n,o.worktree)}:null}function Re(n,e){return e.addRepos.some(o=>y(
o)===n)||e.turnOn.some(o=>y(o)===n)||e.addOwners.some(o=>sn(o)===U(n))}function pt(n,e,o,r,d){const l=s=>Re(s,r)&&fn(n,s,r,d);if(e!==null&&e.kind==="repo"&&l(y(
e.slug)))return true;return o.some(s=>s.clones.length>0&&l(y(s.slug)))}function fn(n,e,o,r){if(o.stopRepos.some(i=>y(i)===e)||o.stopClones.some(i=>y(i)===e)){return true}
if(o.turnOn.some(i=>y(i)===e))return false;const d=W(n);const l=d.kind==="ok"?d.grants:nn;const s=oo(n);return[l.excluded,l.refused,s.refused,s.account?.excluded??
[],r].some(i=>i.includes(e))}function mt(n){if(n===null)return K.dashboard;if(n.withheld||n.skipped)return K.dashboard;if(n.hasLocator&&n.found===null)return K.
dashboard;const e=n.delivery?.kind==="attempted"?n.delivery.conversationId:void 0;return e===void 0?K.commits:K.conversation(e)}function Ne(n,e,o){const r=n.stdout;
if(e.typed===true||!n.stdinIsTty||r.isTTY!==true)return{kind:"typed",why:null};const d=o.onNow.length+o.owners.length+o.account.length+o.turnedOff.length+o.folders.
length+o.temporaryFolders.length;if(d===0)return{kind:"typed",why:null};if(n.env.TERM==="dumb")return{kind:"typed",why:{kind:"dumb"}};if(r.columns!==void 0&&r.columns>
0&&r.columns<80)return{kind:"typed",why:{kind:"narrow",columns:r.columns}};return{kind:"checklist"}}function ht(n,e,o){const r=e.kind==="narrow"?e.columns:80;const d=e.
kind==="narrow"?c.narrowWindow(e.columns):c.noArrowKeys;const l=c.chooseTyped(o);return[...S(d,2,2,r),...S(l,2,2,r)].map(s=>q(n.colour,"muted",s))}async function be(n,e,o,r,d,l,s){
const i=n.now().getTime();if(Ne(n,e,r).kind==="checklist"){const u=await Po(r,{colour:n.colour,nowMs:i,typedCommand:cn(n,{...e,typed:true}),offerAccount:d,enterFinishesSetup:s,
headerPrinted:l.header,columns:()=>n.stdout.columns},{input:o.checklist?.input??process.stdin,output:n.stdout,...o.checklist});l.header=true;if(u.kind==="cancel")
return{kind:"cancel"};if(u.kind==="quit")return{kind:"quit"};if(u.kind==="account")return{kind:"account"};if(u.kind==="done")return{kind:"change",change:u.change,
noClone:new Set}}return await wt(n,r,i,d,l)}const kt=10;async function wt(n,e,o,r,d){const l=No(e);let s=false;for(;;){R(n.stdout,Ao(e,{colour:n.colour,nowMs:o,
showAll:s,offerAccount:r,headerPrinted:d.header}));d.header=true;let i=0;for(;;){const u=await ge(n,`  ${c.promptMark}`);if(u===null)return{kind:"cancel"};const h=Ro(
u,e,s,r);if(h.kind==="account")return{kind:"account"};if(h.kind==="more"){R(n.stdout,[""]);s=true;break}if(h.kind==="error"){R(n.stdout,Fo(h.tokens));i+=1;if(i>=
kt)return{kind:"cancel"};continue}if(h.kind==="empty"){return l===null?{kind:"none"}:{kind:"change",change:l,noClone:new Set}}return{kind:"change",change:h.change,
noClone:new Set(h.noClone)}}}}function gt(n,e,o,r,d){const{home:l}=n;const s=o!==null&&o.kind==="repo"?y(o.slug):null;if(yo(l)){if(s!==null&&!ro(l,s))d.leftOut=
{name:s,add:s,turnedOff:fn(l,s,j,[])};if(r===null&&!Go(n)){const i=Qe(n.cwd);const u=ie(l,i);if(u!=="granted")d.leftOut={name:Se(i,l),add:jo,turnedOff:u==="deni\
ed"}}return{kind:"none"}}if(s===null){d.found=e.owners.flatMap(i=>i.repos.map(u=>u.slug));return{kind:"none"}}if(fn(l,s,j,[])){d.leftOut={name:s,add:s,turnedOff:true};
return{kind:"none"}}return{kind:"change",change:{...j,addRepos:[s]},noClone:new Set}}function yt(n){return new Map(n.owners.map(e=>[sn(e.owner),e.repos.length]))}
function Ct(n,e,o){const r=new Set(o.flatMap(({slug:l})=>l===null?[]:[y(l)]));const d=he(n)?.excluded??[];return d.filter(l=>!e.excluded.includes(l)&&(e.repos.includes(
l)||r.has(l)||e.owners.includes(U(l))))}function Ae(n){const e=o=>n.filter(r=>r.kind===o).map(({key:r})=>r);return{...j,addOwners:e("owner"),turnOn:e("repo")}}function Ot(n,e){
if(e.addOwners.length+e.turnOn.length===0)return;const o=Pe(n.home,e);te(n.home,r=>({...r,pending:se(r.pending,me(e,d=>r.owners.includes(U(d))&&o(d)),n.now())}))}
function Pe(n,e){return o=>e.addOwners.includes(U(o))||!ee(n,`${U(o)}/`)}function St(n,e,o,r=[]){const d=W(n.home);const l=d.kind==="ok"?d.grants:nn;const s=new Set(
e.onNow.filter(f=>f.kind==="clone").map(f=>f.key));const i=new Set(e.turnedOff.map(f=>f.slug));const u=new Set(e.owners.map(f=>sn(f.owner)));const h=new Set(e.owners.
flatMap(f=>f.repos.map(v=>v.slug)));const N=new Set;const g=new Set;const a=new Set;const w=new Set;const P=new Set;for(const f of o){if(f.kind==="folder"){if(ie(
n.home,f.key)==="granted")r.push(f);else w.add(f.key)}else if(f.kind==="owner"){if(l.owners.includes(f.key)||e.onNow.some(v=>v.kind==="owner"&&v.key===f.key)){r.
push(f);continue}N.add(f.key);if(!u.has(f.key))P.add(`${f.key}/`)}else if(i.has(f.key)){a.add(f.key)}else if(l.repos.includes(f.key)||s.has(f.key)||l.owners.includes(
U(f.key))){r.push(f)}else{g.add(f.key);if(!h.has(f.key))P.add(f.key)}}if(r.length>0)R(n.stdout,r.map(({token:f})=>`  ${c.namedAlreadyOn(f)}`));const k={addOwners:[
...N],addRepos:[...g].filter(f=>![...N].includes(U(f))),turnOn:[...a],stopOwners:[],stopRepos:[],stopClones:[],...w.size>0?{addFolders:[...w]}:{}};if(!z(k))return{
kind:"none"};return{kind:"change",change:k,noClone:P}}function pn(n){if(n.kind!=="checked")return null;if(n.noCredential)return"unfinished";if(n.onlyAbsent!==null)
return{absent:n.onlyAbsent};return n.repair?"repair":null}function vt(n,e,o){if(o.length===0)return[];const r=W(n.home);const d=r.kind==="ok"?r.grants:nn;const l=hn(
n,e,j);const s=new Set(Un(n.home));return o.filter(i=>{if(i.kind==="folder")return s.has(i.value);if(i.kind==="owner")return d.owners.includes(i.value);return l(
y(i.value))})}function Ft(n,e){if(n.kind!=="checked"||e===null||e.kind!=="repo")return false;return n.commitHooks.some(o=>o.toplevel===e.toplevel&&o.writable&&o.
state.kind==="off")}function Rt(n){return n.kind==="unknown"||n.kind==="checked"&&(n.noCredential||n.repair)}function Nt(n,e,o){const r=I(n.home);const d=new Set(
r.kind==="on"?r.repoEntries.map(u=>u.key):[]);const l=u=>d.has(y(u));const s=r.kind==="on"?r.grants.owners:[];const i=(u,h)=>l(u)||s.includes(U(y(u)))&&no(n.home,
To(h),y(u));return[...new Set([...e.repos.flatMap(u=>u.clones.filter(h=>i(u.slug,h.path)).map(h=>h.path)),...o!==null&&o.kind==="repo"&&i(o.slug,o.toplevel)?[o.
toplevel]:[]])]}function bt(n,e,o,r){const d=Nt(n,o,r);return{toplevels:d,findings:wo(d,n.selfPath,e.setup)}}function At(n,e,o,r){const d=I(n.home);return go({home:n.
home,env:n.env,selfPath:n.selfPath,grantsOn:d.kind==="on",toplevels:o.toplevels,syncUnauthorized:r,commitHooks:o.findings},e.setup)}function $e(n,e,o,r,d){const l=hn(
n,e,r);const s=new Set(Un(n.home));const i=new Set(d.filter(u=>u.kind==="folder").map(u=>u.value));return{repos:o.repos.filter(u=>l(y(u.slug))&&d.some(h=>Le(h,u.
slug))),folders:(o.folders??[]).filter(({path:u})=>i.has(u)&&s.has(u))}}function Te(n){return[...n.addOwners.map(e=>({kind:"owner",value:e})),...n.addRepos.map(
e=>({kind:"repo",value:e})),...n.turnOn.map(e=>({kind:"repo",value:e})),...(n.addFolders??[]).map(e=>({kind:"folder",value:e}))]}function Ue(n){return n.map(e=>e.
endsWith("/")?{kind:"owner",value:e.slice(0,-1)}:{kind:"repo",value:e})}function Le(n,e){if(n.kind==="repo")return y(n.value)===y(e);if(n.kind==="owner")return U(
y(e))===sn(n.value);return false}function Pt(n,e){return Ue(n).some(o=>Le(o,e))}function Hn(n,e,o,r){const d=Te(o);const l=d.length>0?()=>({pending_offer:[...dn(
n.home),...d]}):void 0;const s=Pe(n.home,o);te(n.home,a=>{const w=[...new Set([...a.owners.filter(k=>!o.stopOwners.includes(k)),...o.addOwners])];const P=k=>w.includes(
U(k));return{disclosed_at:z(o)?n.now().toISOString():a.disclosed_at,owners:w,repos:[...a.repos.filter(k=>!o.stopRepos.includes(k)),...o.addRepos,...o.turnOn.filter(
k=>!P(k))],excluded:[...a.excluded.filter(k=>!o.turnOn.includes(k)),...o.stopRepos.filter(k=>P(k)&&!a.excluded.includes(k))],refused:a.refused,pending:r?se(a.pending,
me(o,k=>P(k)&&s(k)),n.now()):a.pending,synced_at:a.synced_at}},l);for(const a of o.stopClones){for(const w of e.onNow){if(w.kind!=="clone"||w.key!==a)continue;for(const P of w.
commonDirs)to(n.home,P)}}const i=W(n.home);const u=i.kind==="ok"?i.grants:null;const h=new Set(ue(n.home).flatMap(a=>a.slug===null?[]:[y(a.slug)]));const N=a=>h.
has(a)||u!==null&&(u.repos.includes(a)||u.owners.includes(U(a))&&!u.excluded.includes(a));const g=new Set([...u?.repos??[],...h]);for(const a of[...o.stopRepos,
...o.stopClones]){if(N(y(a)))continue;Zn(n.home,y(a))}for(const a of o.stopOwners){Zn(n.home,`${a}/`,g)}for(const a of o.addFolders??[])uo(n.home,a,n.now());for(const a of o.
stopFolders??[])le(n.home,a,n.now())}function Or(n,e,o){Hn(n,{onNow:[]},{...j,stopOwners:[e]},o)}function $t(n){return n.stopOwners.length+n.stopRepos.length+n.
stopClones.length+(n.stopFolders??[]).length>0}function Tt(n){return{...n,addOwners:[],addRepos:[],turnOn:[],addFolders:[]}}function Ut(n,e){return[...n.stopOwners.
map(o=>`${o}/`),...n.stopRepos,...n.stopClones,...(n.stopFolders??[]).map(o=>e.get(o)??o)].join(", ")}function mn(n){return new Map([...n.folders.map(e=>[e.path,
e.label]),...n.temporaryFolders.map(e=>[e.path,e.label]),...n.onNow.filter(e=>e.kind==="folder").map(e=>[e.key,e.label??e.key])])}function hn(n,e,o){const r=W(n.
home);const d=r.kind==="ok"?r.grants:nn;const l=new Set(e.onNow.filter(s=>s.kind==="clone"&&!o.stopClones.includes(s.key)).map(s=>s.key));return s=>!d.excluded.
includes(s)&&(d.owners.includes(U(s))||d.repos.includes(s)||l.has(s))}function In(n,e,o){const r=W(n.home);const d=hn(n,e,o);return[...o.addOwners.filter(l=>r.kind===
"ok"&&r.grants.owners.includes(l)).map(l=>`${l}/`),...[...o.addRepos,...o.turnOn].filter(l=>d(l))]}function Lt(n,e){return[...S(c.offAgain(e.map(o=>Mn(o)).join(
", "),e.length),2),...S(Ze.wayBack(un(n.env,n.selfPath,`${ln.connect} ${e.filter(lo).join(" ")}`)),2)]}function Mt(n,e,o){const r=80-4-3-o.length;return`    ${q(
n.colour,"muted",`${fe(Mn(ce(e,n.home)),r)}   ${o}`)}`}function Bn(n,e,o){let r=0;let d=0;const l=[];co(n.home,e);for(const s of e){const i=po(s,n.selfPath).commit;
if(i.kind==="hooks-path")l.push({path:s,reason:c.hooksPathReason,hooksPath:true});else if(i.kind==="failed")l.push({path:s,reason:c.hooksFailedReason,hooksPath:false});else{
r+=1;if(i.kind==="chained")d+=1}}return{report:{clones:r,chained:d},blocks:l.length===0?[]:[Et(n,l,o)],notes:[]}}function Et(n,e,o){const r=e.some(l=>l.hooksPath);
const d=e.some(l=>!l.hooksPath);return["",q(n.colour,"warn",`  ${c.hooksNotAdded(e.length)}`),...e.map(l=>Mt(n,l.path,l.reason)),...S(r?c.hooksStillCaptured:c.hooksStillCapturedOther,
2),...r?[ne.hooksPathFixUnset,ne.hooksPathFixManual(un(n.env,n.selfPath,ln.postCommit))].map(l=>`    ${q(n.colour,"accent",l)}`):[],...d?[...S(c.hooksFailedFixLabel,
2),`    ${q(n.colour,"accent",o)}`]:[]]}function Ht(n,e,o,r,d=[],l=[],s=[],i=false,u=[]){const h=an(I(n.home));if(r){const N=[...e.onNow.filter(g=>g.kind!=="fol\
der"&&!o.stopOwners.includes(g.key)&&!o.stopRepos.includes(g.key)&&!o.stopClones.includes(g.key)).map(g=>g.kind==="owner"?`${g.key}/`:g.key),...o.addOwners.map(
g=>`${g}/`),...o.addRepos,...o.turnOn,...d].filter(g=>!u.includes(g));R(n.stdout,["",...ae({kind:"ok",what:c.onNewLaptop(N.length>0&&N.length<=3?N.join(", "):h),
why:i?[]:[c.onNewLaptopProof]},n.colour),...l]);return}R(n.stdout,["",...ae({kind:"ok",what:c.onFor(h),why:It(s)},n.colour),...l,...S(`${c.stopOne} ${un(n.env,n.
selfPath,ln.off)}`,2)])}function It(n){if(n.length===0)return[];return[Je.proof(ho(n.map(e=>xn[e])))]}export{Hn as applyChange,be as choose,b as connectEnding,Cr as connectPicker,Bn as installCommitHooksForReport,Lt as offAgainLines,hn as onSlugs,St as pickFromNames,
gt as pickUnasked,Or as stopOwner,In as turnedOnBy};
