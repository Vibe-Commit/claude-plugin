import{realpathSync as no}from"node:fs";import{noteDisclosureShown as eo}from"../commit_scope_notice.js";import{revokeRepoLocally as xn}from"../grants_apply.js";
import{dialectFor as oo}from"../agents/registry.js";import{AGENT_NAMES as ne}from"../copy/history_tools.js";import{AGENT_HOOKS as to,COMMANDS as X,COMMIT_HOOK as ee,
CONNECT as E,OFF as ro,PICKER as c,SCAN as Un,URLS as z,WAS_OFF as lo}from"../copy/index.js";import{accountLacks as oe,EMPTY_GRANTS as rn,GrantsUnreadableError as te,
grantsUnreadable as io,isCaptureAllowed as so,isAffirmative as ao,normalizeOwner as pn,normalizeSlug as O,ownerOfSlug as L,readAccountState as uo,readGrants as V,
readPendingOffer as mn,revokeProject as co,slugGrantedHere as fo,updateGrants as re}from"../consent.js";import{isShellSafeToken as le}from"../args.js";import{loadCredential as po}from"../credential.js";
import{credentialFingerprint as ie}from"../post.js";import{excludeFolder as se,excludedFolders as mo,folderStandingOf as de,grantFolder as ho,grantedFolders as Mn}from"../folder_grants.js";
import{EXIT as H}from"../exit.js";import{mergePending as ae}from"../grants_sync.js";import{readAccountView as ko,syncForVerb as ln}from"../grants_verb.js";import{
noteHookClones as wo}from"../hook_clones.js";import{channelCommand as Y,connectCommandFor as go,installCaptureHooks as yo,installChannel as Co}from"../install.js";
import{workingNames as Oo}from"../setup_report.js";import{agentHookVerdicts as So}from"../agent_install.js";import{commitFindingsFor as vo,setupState as Fo}from"../setup_state.js";
import{choiceSaved as Ro,forgetOffer as ue,machineCapture as I,machineSummary as hn,readPerClone as ce}from"../machine_state.js";import{buildModel as bo,folderCaptureAgents as No,
grantQuestion as Ao,grantScopeLines as Po,hasAdditions as G,isNoChange as En,NO_CHANGE as q,notUnderstoodLines as $o,parseTyped as To,preChange as Lo,renderGrantBlock as Uo,
renderTyped as Mo}from"../picker.js";import{runChecklist as Eo}from"../picker_checklist.js";import{isHeldDelivery as Ho}from"../post.js";import{resolveProjectKeys as Io}from"../project.js";
import{paint as _,renderErrorBlock as fe,tildePath as pe,truncatePath as me,wrap as S}from"../term.js";import{terminalSafe as Hn}from"../printable.js";import{signInBeat as Bo}from"./browser_credential.js";
import{accountChange as jo,accountNoteLines as he,changeOps as ke,commitG as Go,joiningMachine as qo,lastAccountState as we,mintForG as _o,settleG as Do,splitAccountExclusions as Wo}from"./connect_account.js";
import{agentHookBeat as ge,atHome as Ko,HERE as zo,printSetupReport as ye,setupBeatStart as In,askOrCancel as Ce,cancelledLines as Vo,disclosure as Qo,grantsUnreadableLines as Xo,
holdLines as Yo,holdTail as Jo,obtainCredential as Zo,pinTestTranscript as xo,sendTestCapture as nt,tail as et,connectRerunOf as kn,renewalWanted as Oe,signInLeftBehind as ot,
toolsRun as tt}from"./connect.js";import{applyTools as Se,chooseTools as rt,nextStep as lt,toolsExit as it,toolsToDo as st}from"./agent_tools.js";import{writeLines as R}from"./context.js";
import{waitingNames as ve}from"./held.js";import{canAsk as dt}from"../terminal.js";import{endUnasked as at,folderName as Fe,noteSignIn as ut,nothingCaptured as ct,
startUnasked as ft}from"./unasked.js";import{askAboutOff as pt,namedBy as mt}from"./was_off.js";import{replaceableInline as ht}from"./credential_problem.js";import{
pickerNotListedLines as kt,sawNoSession as wt,scanMachine as gt}from"./scan.js";async function Pr(n,e,o,r,d=null,l=null){const s={credential:null,signIn:null,snapshot:null,
origin:"",notes:[],committed:false,end:null};const i=dt(n)?null:ft(e);const a=tt(n,e,o);try{const h={gone:()=>[]};const A=await yt(n,e,o,r,d,s,l,i,a,h);const C=i===
null?it(A,a):at(n,i,true,A,a);const u=h.gone();if(u.length>0)R(n.stderr,["",...qt(n,u)]);return C===H.ok&&u.length>0?H.failure:C}finally{await Do(n,o,s,kn(n,e))}}
function N(n){switch(n.kind){case"grantsUnreadable":return{stdout:[],stderr:Xo(n.colour,n.connectCommand),exit:H.failure};case"mintExit":return{stdout:[],stderr:[],
exit:n.code};case"cancelled":return J(true,n.holdsCredential);case"quit":{const e=n.faultyFile?E.faultyFileQuit(n.connectCommand):n.setup==="unfinished"?c.quitUnfinished(
n.connectCommand):n.setup==="repair"&&n.summary!==null?c.quitRepair(n.summary,n.connectCommand):typeof n.setup==="object"&&n.setup!==null&&n.summary!==null?c.quitAgentNotSetUp(
n.summary,ne[n.setup.absent],n.connectCommand):n.summary!==null?c.noChanges(n.summary):c.noChangesPlain;return{...J(false,n.holdsCredential),stdout:["",...S(e,2)]}}case"\
nothingChosen":return{...J(false,n.holdsCredential),stdout:["",...S(n.summary!==null?c.noChanges(n.summary):c.nothingGranted(n.connectCommand),2)]};case"decline\
d":return{...J(false,n.holdsCredential),stdout:[...n.holdsCredential?[]:["",...S(E.declined,2)],...n.setupUnfinished?["",...S(c.endingUnfinished(n.connectCommand),
2)]:[]]};case"removalsOnly":return be(n);case"stoppedOnNo":return Re(n);case"signInFailed":return{stdout:[],stderr:[],exit:n.code};case"notCommitted":return{stdout:[],
stderr:[],settle:n.outcome,exit:H.failure};case"obtainFailed":return{stdout:[],stderr:[],exit:n.code};case"held":return{stdout:Yo(n.colour),stderr:[],then:{tail:"\
holdTail",unconfirmed:n.unconfirmed}};case"done":return{stdout:["",...n.recap!=null?[`  ${_(n.colour,"text",n.recap)}`]:[],...n.note!=null?[`  ${_(n.colour,"mut\
ed",n.note)}`]:[],...n.next!=null?S(n.next,2):[],`  ${_(n.colour,"accent",n.url)}`,...n.last!=null?["",...S(n.last,2)]:[]],stderr:[],then:{tail:"tail",unconfirmed:n.
unconfirmed}}}}function J(n,e){const o=n?H.failure:H.ok;if(e)return{stdout:[],stderr:[],settle:n?"cancelled":"declined",exit:o};return{stdout:n?Vo():[],stderr:[],
exit:o}}function Re(n){return{...J(false,n.holdsCredential),stdout:["",...S(c.stoppedOnNo(n.names),2),...n.setupUnfinished?["",...S(c.endingUnfinished(n.connectCommand),
2)]:[]]}}function be(n){const e=n.stoppedFolders?n.stoppedRepos?c.stoppedMixed:c.stoppedFolders:c.stopped;return{...J(false,n.holdsCredential),stdout:["",...S(e,
2),...n.setupUnfinished?["",...S(c.endingUnfinished(n.connectCommand),2)]:[]]}}async function yt(n,e,o,r,d,l,s,i,a,h){const A=t=>{R(n.stdout,t.stdout);R(n.stderr,
t.stderr)};const C=t=>{if(t.settle!==void 0)l.end=t.settle;return t.exit};const u=t=>{A(t);if(t.then!==void 0)return t.then.tail==="holdTail"?Jo(n,t.then.unconfirmed):
et(n,t.then.unconfirmed);return C(t)};const w=kn(n,e);if(io(n.home))return u(N({kind:"grantsUnreadable",colour:n.colour,connectCommand:w}));const $=`  ${Un.beat}`;
if(n.colour)n.stdout.write(`
${$}`);const k=(o.scan??gt)(n.home,n.env);const f=Et(n,o,k,r);n.stdout.write(n.colour?`\r${$}   ${Un.beatDone}
`:`
${$}   ${Un.beatDone}
`);const F=o.account??null;const B=po({env:n.env,home:n.home});const D=B.kind==="ok";const qn=B.kind==="unreadable"?ht(B):B.kind==="wrong-class"&&B.source==="fi\
le";let Q=false;let _n=false;let Cn=null;if(F!==null&&D){const t=await ln(n,false,F,{unasked:i!==null});if(t.kind!=="ran"||t.result.kind!=="synced")Cn=t;Q=t.kind===
"ran"&&t.disclosed===true;_n=t.kind==="ran"&&t.result.kind==="unauthorized"}const U=Ht(n,o,f,_n);const dn=D&&await Oe(n,e,o);const On=dn&&s===null&&I(n.home).kind===
"on";const Sn=Ut(U)||dn||i!==null&&!D;const Dn=V(n.home);const vn=Dn.kind==="ok"?Dn.grants:rn;const Fn=ce(n.home);const an=F!==null&&D?ko(n.home,Fn.flatMap(t=>t.
slug===null?[]:[t.slug]),{kind:"skipped"}):null;const He=an===null?[]:At(n.home,vn,Fn);const v=bo({repos:k.repos,grants:{...vn,excluded:[...vn.excluded,...He]},
perClone:Fn,notListed:kt(k.notListed,go(n.env,n.selfPath)),sawNothing:wt(k.notListed,n.home),here:r,accountNotHere:an===null?[]:an.notHere,folders:k.folders??[],
grantedFolders:Mn(n.home),excludedFolders:mo(n.home),folderLabel:t=>me(pe(t,n.home),46),tempRoots:n.tempRoots??[]});const Ie=F!==null&&B.kind==="absent"&&n.stdinIsTty&&
o.browser!==void 0;const Wn={header:false};if(s===null&&i===null&&!On){const t=Ae(n,e,v);if(t.kind==="typed"&&t.why!==null)R(n.stdout,vt(n,t.why,w))}const Z=[];
let P=s!==null?$t(n,v,s,Z):i!==null?bt(n,v,r,d,i):On?{kind:"none"}:await Pe(n,e,o,v,Ie,Wn,Sn);const un=$e(Z);let Rn=[...un.addOwners.map(t=>`${t}/`),...un.turnOn];
let m=q;h.gone=()=>{const t=[...jn(n,v,un),...jn(n,v,m)];return Rn.filter(p=>!t.includes(p))};const cn=Z.filter(({kind:t,key:p})=>t!=="folder"&&(Cn!==null||an!==
null&&oe(n.home,t==="owner"?`${p}/`:p)));if(F!==null&&cn.length>0){Pt(n,$e(cn));const t=ve(n.home).length;const p=Cn??await ln(n,false,F,{quietFirst:true,unasked:i!==
null});const b=he(n,p,w);const g=ve(n.home).length<t?` ${c.waitedUploaded}`:"";R(n.stdout,b.length>0?b:S(`${c.onInAccountNow(cn.map(({token:y})=>y).join(", "),cn.
length)}${g}`,2))}let W=null;const Kn=async(t,p)=>{const b=mt(n.home,k,t,y=>sn(n.home,y,t,l.snapshot?.excluded??[]));const g=await pt(n,b,p,i===null?y=>Y(n.env,
n.selfPath,`${X.connect} ${y.filter(le).join(" ")}`):null);if(g==="cancelled")return false;W=g===null?W:{repos:[...W?.repos??[],...g.repos],folders:[...W?.folders??
[],...g.folders]};return true};if(Z.length>0&&!await Kn({...un,addFolders:Z.filter(({kind:t})=>t==="folder").map(({key:t})=>t)},true))return u(N({kind:"cancelle\
d",holdsCredential:false}));let x=null;if(P.kind==="account"&&F!==null){const t=await _o(n,e,o,F);if(t.kind==="exit")return u(N({kind:"mintExit",code:t.code}));
l.credential=t.credential;l.signIn=t.signIn;l.notes=t.notes;l.snapshot=t.snapshot;l.origin=t.origin;const p=t.snapshot===null?q:jo(t.snapshot);if(En(p)){R(n.stdout,
["",...S(t.snapshot===null?c.gUnavailable(w):c.gEmpty,2),""]);P=await Pe(n,e,o,v,false,Wn,Sn)}else{const b=new Set(v.owners.flatMap(g=>g.repos.map(y=>y.slug)));
x={noClone:new Set(p.addRepos.filter(g=>!b.has(g)))};P={kind:"change",change:p,noClone:x.noClone}}}if(P.kind==="cancel"||P.kind==="account")return u(N({kind:"ca\
ncelled",holdsCredential:l.credential!==null}));if(P.kind==="quit"){const t=I(n.home);return u(N({kind:"quit",summary:t.kind==="on"?hn(t):null,holdsCredential:l.
credential!==null,setup:wn(U),connectCommand:w,faultyFile:qn}))}const bn=P.kind==="none"||En(P.change);const Be=P.kind==="change"&&G(P.change);if(a!==null&&(a.setUp||
Be||i!==null)){const t=On?"unless-some-have":s!==null&&a.setUp?"no":"yes";if(!await rt(n,a,t))return u(N({kind:"cancelled",holdsCredential:l.credential!==null}))}
const je=Tt(n,v,mn(n.home));if(bn&&!Sn&&W===null&&!st(n,a)&&(je.length===0||i!==null)&&!Lt(U,r)&&!qn){if(h.gone().length>0)return H.ok;if(i!==null&&I(n.home).kind!==
"on")return H.ok;const t=I(n.home);return u(N({kind:"nothingChosen",summary:t.kind==="on"?hn(t):null,connectCommand:w,holdsCredential:l.credential!==null}))}const nn=!bn&&
F!==null&&x===null;let M=null;if(P.kind==="change"&&!En(P.change)){const t=F!==null&&x===null?we(n.home):null;const p=Wo(P.change,t===null?[]:t.excluded);m=p.change;
const b={reposHere:Nt(v),noClone:P.noClone,accountOff:p.accountOff,folderLabels:gn(v)};M=i!==null?null:Ct(n,e,d,r,m,l.snapshot?.excluded??[]);if(i!==null){const g=[
...m.addOwners.map(y=>`${y}/`),...m.addRepos,...m.turnOn].map(y=>({name:y,off:y}));i.added.push(...g,...(m.addFolders??[]).map(y=>({name:Fe(y,n.home),off:""})))}else{
R(n.stdout,G(m)?["",...Qo(n,true)]:[""]);if(G(m))eo();R(n.stdout,Uo(m,b,n.colour,x===null?c.chose:c.accountGrants));const g=M?.pin.fresh&&M.pin.age!==null?{agent:M.
pin.agent,activity:c.activeAgo(M.pin.age)}:null;R(n.stdout,Po(m,g));const y=await Ce(n,Ao(m,n.colour,E.consentAnswers,gn(v)));if(y===null)return u(N({kind:"canc\
elled",holdsCredential:l.credential!==null}));if(!ao(y)){for(const T of m.addFolders??[])se(n.home,T,n.now());if(!Bt(m)){return u(N({kind:"declined",holdsCredential:l.
credential!==null,setupUnfinished:wn(U)==="unfinished",connectCommand:w}))}try{Bn(n,v,jt(m),nn)}catch(T){if(!(T instanceof te))throw T;return u(N({kind:"grantsU\
nreadable",colour:n.colour,connectCommand:w}))}const j=Re({kind:"stoppedOnNo",names:Gt(m,gn(v)),holdsCredential:l.credential!==null,setupUnfinished:wn(U)==="unf\
inished",connectCommand:w});A(j);if(nn&&D)await ln(n,false,F,{quietFirst:Q});return C(j)}}if(G(m)&&!await Kn(m,false))return u(N({kind:"cancelled",holdsCredential:l.
credential!==null}));try{Bn(n,v,m,nn)}catch(g){if(!(g instanceof te))throw g;return u(N({kind:"grantsUnreadable",colour:n.colour,connectCommand:w}))}Rn=[...Rn,...jn(
n,v,m)];if(!G(m)){const g=(m.stopFolders??[]).length>0;const y=m.stopOwners.length+m.stopRepos.length+m.stopClones.length>0;const j=be({kind:"removalsOnly",stoppedFolders:g,
stoppedRepos:y,holdsCredential:l.credential!==null,setupUnfinished:wn(U)==="unfinished",connectCommand:w});A(j);await Se(n,a);if(nn&&D)await ln(n,false,F,{quietFirst:Q});
return C(j)}}const zn=yn(n,v,m);const Ge=k.repos.filter(t=>zn(O(t.slug)));const en=[...new Set([...Ge.flatMap(t=>t.clones.map(p=>p.path)),...r!==null&&r.kind===
"repo"&&zn(O(r.slug))?[r.toplevel]:[]])];let Nn=[];if(bn&&U.kind==="checked"){const t=Co(n.env,n.selfPath).kind==="plugin";const p=r!==null&&r.kind==="repo"?r.toplevel:
null;const b=U.commitHooks.filter(T=>T.writable&&(T.stale||T.state.kind==="off"&&(!t||T.toplevel===p)||!t&&T.state.kind==="foreign")).map(T=>T.toplevel);const g=U.
agents.length>0||U.noAgentHooks;const y=b.length>0||g;In(n,y);const j=b.length>0?Gn(n,b,w):null;if(g)Nn=ge(n,w,j,y);else ye(n,{work:y,commit:j,rows:[],agentBlocks:[]})}else{
const t=en.length>0||So(n.home,n.env,n.selfPath).length>0;In(n,t);const p=en.length>0?Gn(n,en,w):null;Nn=ge(n,w,p,t)}await Se(n,a);const qe=dn||e.signIn===true&&
await Oe(n,e,o);if(e.signIn===true&&!qe&&i===null){const t=await Bo(n,{retry:"sign-in",typedFixes:[kn(n,e)],verify:true,afterWrites:()=>ot(n),...o.fetch===void 0?
{}:{fetch:o.fetch}});if(t!==H.ok)return u(N({kind:"signInFailed",code:t}))}const Vn=l.credential===null?"committed":await Go(n,l);if(Vn!=="committed"){return u(
N({kind:"notCommitted",outcome:Vn}))}const _e=()=>{const{repos:t,folders:p}=Le(n,v,k,m,mn(n.home));return t.length+p.length>0};if(i!==null&&(e.noBackfill===true||
!_e()))ue(n.home);const K=await Zo(n,o,e,"repos",{renew:dn,noticeShown:G(m)});if(i!==null)ut(i,K);if(K.kind==="exit")return u(N({kind:"obtainFailed",code:K.code}));
const De=!D;const We=B.kind!=="ok"||ie(K.credential)!==ie(B.credential);let on=[];let An=null;let Qn=false;if(F!==null){if(We||nn){const t=await ln(n,false,F,{quietFirst:Q,
unasked:i!==null});An=t;if(t.kind==="ran"&&t.disclosed===true)Q=true}if(De&&l.credential===null&&i===null){const t=await qo(n,F,E.consentAnswers,Q);on=t.names;Qn=
t.cancelled;if(t.sync!==null)An=t.sync}}const Pn=on.length===0?[]:[...new Set(k.repos.filter(t=>It(on,t.slug)).flatMap(t=>t.clones.map(p=>p.path)))].filter(t=>!en.
includes(t));if(Pn.length>0){In(n,true);ye(n,{work:true,commit:Gn(n,Pn,w),rows:[],agentBlocks:[]})}let tn=null;if(M!==null){const t=M.pin.fresh;const{delivery:p,
withheld:b,skipped:g,partial:y}=M.pin.hasLocator&&t===null?{delivery:null,withheld:false,skipped:false,partial:false}:await nt(n,M.keys,K.credential,t);tn={hasLocator:M.
pin.hasLocator,found:t,delivery:p,withheld:b,skipped:g,partial:y===true};if(p?.kind==="attempted"&&p.conversationId!==void 0&&r!==null){a?.uploaded.push({agent:oo(
n.agentId).id,where:r.slug,atMs:n.now().getTime()})}if(Ho(p)){return u(N({kind:"held",colour:n.colour,unconfirmed:K.unconfirmed}))}}const $n=he(n,An,w);const Ke=h.
gone();if(I(n.home).kind==="on"){const t=Ot(n.home,r,k.repos,m,l.snapshot?.excluded??[]);Wt(n,v,m,en.length+Pn.length===0,on,$n,Nn,t,Ke)}else if($n.length>0){R(
n.stdout,["",...$n])}const Xn=m.addFolders??[];if(Xn.length>0){const t=gn(v);R(n.stdout,["",...S(c.onFolders(Xn.map(p=>Hn(t.get(p)??p)).join(", ")),2),...S(c.onFoldersProof(
No()),2)])}let Tn=St(tn);const ze=mn(n.home);if(i===null)ue(n.home);const{repos:Ve,folders:Qe}=Le(n,v,k,m,[...Ue(m),...Me(on),...ze]);const fn=e.noBackfill===true;
let Yn=0;const Jn=async(t,p,b)=>{if(o.backfill===void 0||t.length+p.length===0)return;const g=await o.backfill(n,t,p,{onUploaded:y=>a?.uploaded.push(y),...b?{isAsked:b}:
{}});if(g.kind==="declined"||g.uploaded===0)return;Yn+=g.uploaded;Tn=z.conversations};const{repos:Xe,folders:Ye}=W??{repos:[],folders:[]};if(fn&&W!==null)R(n.stdout,
["",...S(lo.goesLater(Y(n.env,n.selfPath,X.backfill)),2)]);if(i===null&&!fn)await Jn(Xe,Ye,true);if(i===null&&!fn&&!Qn)await Jn(Ve,Qe,false);const Ln=I(n.home);
const Je=Ln.kind==="on"?E.recap(hn(Ln)):null;const Ze=tn?.withheld===true;const Zn=i===null?lt(n,a)??ct(n,null):null;const xe=Zn===null&&Tn===z.dashboard&&Yn===
0&&Ln.kind==="on"?E.nextStep(Y(n.env,n.selfPath,X.status)):null;return u(N({kind:"done",colour:n.colour,url:Tn,unconfirmed:K.unconfirmed,recap:Je,note:Ze?tn?.partial===
true?E.checkWithheldAfterSend:E.checkWithheld:tn?.skipped===true?E.checkSkipped:fn?E.noBackfillRecap:null,next:xe,last:Zn}))}function Ct(n,e,o,r,d,l=[]){if(o===
null||r===null||r.kind!=="repo"||e.noBackfill===true)return null;const s=O(r.slug);return Ne(s,d)&&!sn(n.home,s,d,l)?{keys:o,pin:xo(n,o.worktree)}:null}function Ne(n,e){
return e.addRepos.some(o=>O(o)===n)||e.turnOn.some(o=>O(o)===n)||e.addOwners.some(o=>pn(o)===L(n))}function Ot(n,e,o,r,d){const l=s=>Ne(s,r)&&sn(n,s,r,d);if(e!==
null&&e.kind==="repo"&&l(O(e.slug)))return true;return o.some(s=>s.clones.length>0&&l(O(s.slug)))}function sn(n,e,o,r){if(o.stopRepos.some(i=>O(i)===e)||o.stopClones.
some(i=>O(i)===e)){return true}if(o.turnOn.some(i=>O(i)===e))return false;const d=V(n);const l=d.kind==="ok"?d.grants:rn;const s=uo(n);return[l.excluded,l.refused,
s.refused,s.account?.excluded??[],r].some(i=>i.includes(e))}function St(n){if(n===null)return z.dashboard;if(n.withheld||n.skipped)return z.dashboard;if(n.hasLocator&&
n.found===null)return z.dashboard;const e=n.delivery?.kind==="attempted"?n.delivery.conversationId:void 0;return e===void 0?z.commits:z.conversation(e)}function Ae(n,e,o){
const r=n.stdout;if(e.typed===true||!n.stdinIsTty||r.isTTY!==true)return{kind:"typed",why:null};const d=o.onNow.length+o.owners.length+o.account.length+o.turnedOff.
length+o.folders.length+o.temporaryFolders.length;if(d===0)return{kind:"typed",why:null};if(n.env.TERM==="dumb")return{kind:"typed",why:{kind:"dumb"}};if(r.columns!==
void 0&&r.columns>0&&r.columns<80)return{kind:"typed",why:{kind:"narrow",columns:r.columns}};return{kind:"checklist"}}function vt(n,e,o){const r=e.kind==="narro\
w"?e.columns:80;const d=e.kind==="narrow"?c.narrowWindow(e.columns):c.noArrowKeys;const l=c.chooseTyped(o);return[...S(d,2,2,r),...S(l,2,2,r)].map(s=>_(n.colour,
"muted",s))}async function Pe(n,e,o,r,d,l,s){const i=n.now().getTime();if(Ae(n,e,r).kind==="checklist"){const a=await Eo(r,{colour:n.colour,nowMs:i,typedCommand:kn(
n,{...e,typed:true}),offerAccount:d,enterFinishesSetup:s,headerPrinted:l.header,columns:()=>n.stdout.columns},{input:o.checklist?.input??process.stdin,output:n.
stdout,...o.checklist});l.header=true;if(a.kind==="cancel")return{kind:"cancel"};if(a.kind==="quit")return{kind:"quit"};if(a.kind==="account")return{kind:"accou\
nt"};if(a.kind==="done")return{kind:"change",change:a.change,noClone:new Set}}return await Rt(n,r,i,d,l)}const Ft=10;async function Rt(n,e,o,r,d){const l=Lo(e);
let s=false;for(;;){R(n.stdout,Mo(e,{colour:n.colour,nowMs:o,showAll:s,offerAccount:r,headerPrinted:d.header}));d.header=true;let i=0;for(;;){const a=await Ce(n,
`  ${c.promptMark}`);if(a===null)return{kind:"cancel"};const h=To(a,e,s,r);if(h.kind==="account")return{kind:"account"};if(h.kind==="more"){R(n.stdout,[""]);s=true;
break}if(h.kind==="error"){R(n.stdout,$o(h.tokens));i+=1;if(i>=Ft)return{kind:"cancel"};continue}if(h.kind==="empty"){return l===null?{kind:"none"}:{kind:"chang\
e",change:l,noClone:new Set}}return{kind:"change",change:h.change,noClone:new Set(h.noClone)}}}}function bt(n,e,o,r,d){const{home:l}=n;const s=o!==null&&o.kind===
"repo"?O(o.slug):null;if(Ro(l)){if(s!==null&&!fo(l,s))d.leftOut={name:s,add:s,turnedOff:sn(l,s,q,[])};if(r===null&&!Ko(n)){const i=no(n.cwd);const a=de(l,i);if(a!==
"granted")d.leftOut={name:Fe(i,l),add:zo,turnedOff:a==="denied"}}return{kind:"none"}}if(s===null){d.found=e.owners.flatMap(i=>i.repos.map(a=>a.slug));return{kind:"\
none"}}if(sn(l,s,q,[])){d.leftOut={name:s,add:s,turnedOff:true};return{kind:"none"}}return{kind:"change",change:{...q,addRepos:[s]},noClone:new Set}}function Nt(n){
return new Map(n.owners.map(e=>[pn(e.owner),e.repos.length]))}function At(n,e,o){const r=new Set(o.flatMap(({slug:l})=>l===null?[]:[O(l)]));const d=we(n)?.excluded??
[];return d.filter(l=>!e.excluded.includes(l)&&(e.repos.includes(l)||r.has(l)||e.owners.includes(L(l))))}function $e(n){const e=o=>n.filter(r=>r.kind===o).map(({
key:r})=>r);return{...q,addOwners:e("owner"),turnOn:e("repo")}}function Pt(n,e){if(e.addOwners.length+e.turnOn.length===0)return;const o=Te(n.home,e);re(n.home,
r=>({...r,pending:ae(r.pending,ke(e,d=>r.owners.includes(L(d))&&o(d)),n.now())}))}function Te(n,e){return o=>e.addOwners.includes(L(o))||!oe(n,`${L(o)}/`)}function $t(n,e,o,r=[]){
const d=V(n.home);const l=d.kind==="ok"?d.grants:rn;const s=new Set(e.onNow.filter(f=>f.kind==="clone").map(f=>f.key));const i=new Set(e.turnedOff.map(f=>f.slug));
const a=new Set(e.owners.map(f=>pn(f.owner)));const h=new Set(e.owners.flatMap(f=>f.repos.map(F=>F.slug)));const A=new Set;const C=new Set;const u=new Set;const w=new Set;
const $=new Set;for(const f of o){if(f.kind==="folder"){if(de(n.home,f.key)==="granted")r.push(f);else w.add(f.key)}else if(f.kind==="owner"){if(l.owners.includes(
f.key)||e.onNow.some(F=>F.kind==="owner"&&F.key===f.key)){r.push(f);continue}A.add(f.key);if(!a.has(f.key))$.add(`${f.key}/`)}else if(i.has(f.key)){u.add(f.key)}else if(l.
repos.includes(f.key)||s.has(f.key)||l.owners.includes(L(f.key))){r.push(f)}else{C.add(f.key);if(!h.has(f.key))$.add(f.key)}}if(r.length>0)R(n.stdout,r.map(({token:f})=>`\
  ${c.namedAlreadyOn(f)}`));const k={addOwners:[...A],addRepos:[...C].filter(f=>![...A].includes(L(f))),turnOn:[...u],stopOwners:[],stopRepos:[],stopClones:[],...w.
size>0?{addFolders:[...w]}:{}};if(!G(k))return{kind:"none"};return{kind:"change",change:k,noClone:$}}function wn(n){if(n.kind!=="checked")return null;if(n.noCredential)
return"unfinished";if(n.onlyAbsent!==null)return{absent:n.onlyAbsent};return n.repair?"repair":null}function Tt(n,e,o){if(o.length===0)return[];const r=V(n.home);
const d=r.kind==="ok"?r.grants:rn;const l=yn(n,e,q);const s=new Set(Mn(n.home));return o.filter(i=>{if(i.kind==="folder")return s.has(i.value);if(i.kind==="owne\
r")return d.owners.includes(i.value);return l(O(i.value))})}function Lt(n,e){if(n.kind!=="checked"||e===null||e.kind!=="repo")return false;return n.commitHooks.
some(o=>o.toplevel===e.toplevel&&o.writable&&o.state.kind==="off")}function Ut(n){return n.kind==="unknown"||n.kind==="checked"&&(n.noCredential||n.repair)}function Mt(n,e,o){
const r=I(n.home);const d=new Set(r.kind==="on"?r.repoEntries.map(a=>a.key):[]);const l=a=>d.has(O(a));const s=r.kind==="on"?r.grants.owners:[];const i=(a,h)=>l(
a)||s.includes(L(O(a)))&&so(n.home,Io(h),O(a));return[...new Set([...e.repos.flatMap(a=>a.clones.filter(h=>i(a.slug,h.path)).map(h=>h.path)),...o!==null&&o.kind===
"repo"&&i(o.slug,o.toplevel)?[o.toplevel]:[]])]}function Et(n,e,o,r){const d=Mt(n,o,r);return{toplevels:d,findings:vo(d,n.selfPath,e.setup)}}function Ht(n,e,o,r){
const d=I(n.home);return Fo({home:n.home,env:n.env,selfPath:n.selfPath,grantsOn:d.kind==="on",toplevels:o.toplevels,syncUnauthorized:r,commitHooks:o.findings},e.
setup)}function Le(n,e,o,r,d){const l=yn(n,e,r);const s=new Set(Mn(n.home));const i=new Set(d.filter(a=>a.kind==="folder").map(a=>a.value));return{repos:o.repos.
filter(a=>l(O(a.slug))&&d.some(h=>Ee(h,a.slug))),folders:(o.folders??[]).filter(({path:a})=>i.has(a)&&s.has(a))}}function Ue(n){return[...n.addOwners.map(e=>({kind:"\
owner",value:e})),...n.addRepos.map(e=>({kind:"repo",value:e})),...n.turnOn.map(e=>({kind:"repo",value:e})),...(n.addFolders??[]).map(e=>({kind:"folder",value:e}))]}
function Me(n){return n.map(e=>e.endsWith("/")?{kind:"owner",value:e.slice(0,-1)}:{kind:"repo",value:e})}function Ee(n,e){if(n.kind==="repo")return O(n.value)===
O(e);if(n.kind==="owner")return L(O(e))===pn(n.value);return false}function It(n,e){return Me(n).some(o=>Ee(o,e))}function Bn(n,e,o,r){const d=Ue(o);const l=d.length>
0?()=>({pending_offer:[...mn(n.home),...d]}):void 0;const s=Te(n.home,o);re(n.home,u=>{const w=[...new Set([...u.owners.filter(k=>!o.stopOwners.includes(k)),...o.
addOwners])];const $=k=>w.includes(L(k));return{disclosed_at:G(o)?n.now().toISOString():u.disclosed_at,owners:w,repos:[...u.repos.filter(k=>!o.stopRepos.includes(
k)),...o.addRepos,...o.turnOn.filter(k=>!$(k))],excluded:[...u.excluded.filter(k=>!o.turnOn.includes(k)),...o.stopRepos.filter(k=>$(k)&&!u.excluded.includes(k))],
refused:u.refused,pending:r?ae(u.pending,ke(o,k=>$(k)&&s(k)),n.now()):u.pending,synced_at:u.synced_at}},l);for(const u of o.stopClones){for(const w of e.onNow){
if(w.kind!=="clone"||w.key!==u)continue;for(const $ of w.commonDirs)co(n.home,$)}}const i=V(n.home);const a=i.kind==="ok"?i.grants:null;const h=new Set(ce(n.home).
flatMap(u=>u.slug===null?[]:[O(u.slug)]));const A=u=>h.has(u)||a!==null&&(a.repos.includes(u)||a.owners.includes(L(u))&&!a.excluded.includes(u));const C=new Set(
[...a?.repos??[],...h]);for(const u of[...o.stopRepos,...o.stopClones]){if(A(O(u)))continue;xn(n.home,O(u))}for(const u of o.stopOwners){xn(n.home,`${u}/`,C)}for(const u of o.
addFolders??[])ho(n.home,u,n.now());for(const u of o.stopFolders??[])se(n.home,u,n.now())}function $r(n,e,o){Bn(n,{onNow:[]},{...q,stopOwners:[e]},o)}function Bt(n){
return n.stopOwners.length+n.stopRepos.length+n.stopClones.length+(n.stopFolders??[]).length>0}function jt(n){return{...n,addOwners:[],addRepos:[],turnOn:[],addFolders:[]}}
function Gt(n,e){return[...n.stopOwners.map(o=>`${o}/`),...n.stopRepos,...n.stopClones,...(n.stopFolders??[]).map(o=>e.get(o)??o)].join(", ")}function gn(n){return new Map(
[...n.folders.map(e=>[e.path,e.label]),...n.temporaryFolders.map(e=>[e.path,e.label]),...n.onNow.filter(e=>e.kind==="folder").map(e=>[e.key,e.label??e.key])])}function yn(n,e,o){
const r=V(n.home);const d=r.kind==="ok"?r.grants:rn;const l=new Set(e.onNow.filter(s=>s.kind==="clone"&&!o.stopClones.includes(s.key)).map(s=>s.key));return s=>!d.
excluded.includes(s)&&(d.owners.includes(L(s))||d.repos.includes(s)||l.has(s))}function jn(n,e,o){const r=V(n.home);const d=yn(n,e,o);return[...o.addOwners.filter(
l=>r.kind==="ok"&&r.grants.owners.includes(l)).map(l=>`${l}/`),...[...o.addRepos,...o.turnOn].filter(l=>d(l))]}function qt(n,e){return[...S(c.offAgain(e.map(o=>Hn(
o)).join(", "),e.length),2),...S(ro.wayBack(Y(n.env,n.selfPath,`${X.connect} ${e.filter(le).join(" ")}`)),2)]}function _t(n,e,o){const r=80-4-3-o.length;return`\
    ${_(n.colour,"muted",`${me(Hn(pe(e,n.home)),r)}   ${o}`)}`}function Gn(n,e,o){let r=0;let d=0;const l=[];wo(n.home,e);for(const s of e){const i=yo(s,n.selfPath).
commit;if(i.kind==="hooks-path")l.push({path:s,reason:c.hooksPathReason,hooksPath:true});else if(i.kind==="failed")l.push({path:s,reason:c.hooksFailedReason,hooksPath:false});else{
r+=1;if(i.kind==="chained")d+=1}}return{report:{clones:r,chained:d},blocks:l.length===0?[]:[Dt(n,l,o)],notes:[]}}function Dt(n,e,o){const r=e.some(l=>l.hooksPath);
const d=e.some(l=>!l.hooksPath);return["",_(n.colour,"warn",`  ${c.hooksNotAdded(e.length)}`),...e.map(l=>_t(n,l.path,l.reason)),...S(r?c.hooksStillCaptured:c.hooksStillCapturedOther,
2),...r?[ee.hooksPathFixUnset,ee.hooksPathFixManual(Y(n.env,n.selfPath,X.postCommit))].map(l=>`    ${_(n.colour,"accent",l)}`):[],...d?[...S(c.hooksFailedFixLabel,
2),`    ${_(n.colour,"accent",o)}`]:[]]}function Wt(n,e,o,r,d=[],l=[],s=[],i=false,a=[]){const h=hn(I(n.home));if(r){const A=[...e.onNow.filter(C=>C.kind!=="fol\
der"&&!o.stopOwners.includes(C.key)&&!o.stopRepos.includes(C.key)&&!o.stopClones.includes(C.key)).map(C=>C.kind==="owner"?`${C.key}/`:C.key),...o.addOwners.map(
C=>`${C}/`),...o.addRepos,...o.turnOn,...d].filter(C=>!a.includes(C));R(n.stdout,["",...fe({kind:"ok",what:c.onNewLaptop(A.length>0&&A.length<=3?A.join(", "):h),
why:i?[]:[c.onNewLaptopProof]},n.colour),...l]);return}R(n.stdout,["",...fe({kind:"ok",what:c.onFor(h),why:Kt(s)},n.colour),...l,...S(`${c.stopOne} ${Y(n.env,n.
selfPath,X.off)}`,2)])}function Kt(n){if(n.length===0)return[];return[to.proof(Oo(n.map(e=>ne[e])))]}export{Bn as applyChange,Pe as choose,N as connectEnding,Pr as connectPicker,Gn as installCommitHooksForReport,qt as offAgainLines,yn as onSlugs,$t as pickFromNames,
bt as pickUnasked,$r as stopOwner,jn as turnedOnBy};
