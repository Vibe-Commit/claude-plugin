import{revokeRepoLocally as ze}from"../grants_apply.js";import{realpathSync as Ve}from"node:fs";import{ARGS as N,COMMANDS as T,FINALIZE as $e,OFF as s,STATUS as u,
URLS as ke,clockAt as Ze,relativeAge as Je}from"../copy/index.js";import{LOCAL as ne}from"../copy/local.js";import{renderVerbHelp as ge}from"../verb_help.js";import{
shownToken as we}from"../args.js";import{authCommandFor as Ke,channelCommand as S}from"../install.js";import{credentialFingerprint as Ye,ingestUrl as qe}from"../post.js";
import{GrantsUnreadableError as be,excludeSlug as ye,grantsUnreadable as Y,isCaptureAllowed as oe,isLocalSlug as Se,normalizeSlug as U,ownerOfSlug as Oe,readAccountState as Le,
slugGrantedHere as Xe,readAllowList as ve,readGrants as B,revokeProject as se,onHereOnly as Qe}from"../consent.js";import{excludeFolder as xe,isFolderGranted as en}from"../folder_grants.js";
import{mergePending as nn}from"../grants_sync.js";import{fetchCaptureRoute as on}from"../capture_route.js";import{endDateText as sn,endingSoon as rn,metaFor as tn}from"../credential_meta.js";
import{loadCredential as I,savedCredentialExists as ln}from"../credential.js";import{EXIT as k}from"../exit.js";import{onceRepoSlug as Re,remoteSlugOfCommonDir as _e,
resolveRepoSlug as F,strictRepoSlug as an}from"../git.js";import{emitJson as dn}from"../json.js";import{DROP_REASONS as un,readDropped as fn}from"../dropped_tally.js";
import{readInferredSkipped as hn}from"../inferred_tally.js";import{readPruneTally as mn}from"../pending_prune.js";import{resolveProjectKeys as re}from"../project.js";
import{uploaderJson as pn,uploaderRows as cn,uploaderView as kn}from"../uploader_view.js";import{commitsWaitingForRepo as gn,endingWhileOff as Ae,heldAtEndForRepo as wn,
inferredUnacknowledgedForRepo as bn,lastReceiptForRepo as yn,lastSendForRepo as Sn,leanHeldForRepo as On,leanSessionsForRepo as Ln,openTailForRepo as vn,resumeDamagedForRepo as Rn,
stuckForRepo as _n,stoppedForRepo as An,stuckSpoolLinesForRepo as Cn,writtenOffForRepo as En}from"../state.js";import{LABEL_GUTTER as Ce,WRAP_COLUMNS as Ee,glyph as Tn,
labelled as z,paint as q,renderErrorBlock as M,tildePath as Fn,truncatePath as Te,wrap as l}from"../term.js";import{credentialProblem as Nn,credentialProblemBlock as Un,
rejectedCredentialBlock as Pn}from"./credential_problem.js";import{captureBasis as Fe,machineCapture as Ne}from"../machine_state.js";import{accountStatusLines as Wn,
revokeThisMachine as Gn}from"./status_account.js";import{accountRowsFor as In,machineStatus as Mn}from"./status_machine.js";import{heldSince as Dn}from"../holds.js";
import{writeFailure as Hn,writeLines as g}from"./context.js";import{turnOnThere as jn}from"./held.js";import{historyView as Bn}from"../history_state.js";import{
modeAt as D,readMode as zn}from"../mode.js";import{historyLines as Vn}from"./upload_history.js";import{localView as $n}from"./status_local.js";import{stoppedSyncReason as Zn}from"./sync_reason.js";
import{agentConfigWarnLines as Jn,agentOwnWayLines as Kn,hookStateLines as Yn,setupUnfinished as qn,setupUnfinishedJson as Xn,setupUnfinishedLines as Qn}from"./status_hooks.js";
import{heldSessionLines as xn,heldSessions as eo,notNotedLines as Ue,wasOffLines as no}from"../held_sessions.js";import{oldSignInLines as oo}from"../old_sign_in.js";
import{setupState as so}from"../setup_state.js";import{syncForVerb as te}from"../grants_verb.js";const C=4;async function os(e,n,o){if(n.includes("--help")||n.includes(
"-h"))return ie(e,n);const r=await te(e,n.includes("--json"),o);const a=n.includes("--json");if(D(e.home)==="local")return ie(e,n,r,null,[],await $n(e));const[i,
f]=a?[null,[]]:await Promise.all([ro(e,o),Wn(e,o)]);const t=a||zn(e.home).kind!=="ok"?[]:await Vn(e,Bn(e.home));return ie(e,n,r,i,[...f,...t])}async function ro(e,n){
try{const o=re(e.cwd);if(o===null)return null;if(!oe(e.home,o,Re(o.worktree)))return null;const r=I({env:e.env,home:e.home});if(r.kind!=="ok")return null;const a=qe(
e.env);if(a===null)return null;const i=an(o.worktree);if(i===null)return{kind:"unavailable"};return await on(a,r.credential,i,{fetch:n.fetch,timeoutMs:n.timeoutMs})}catch{
return{kind:"unavailable"}}}function ie(e,n=[],o={kind:"skipped"},r=null,a=[],i=null){if(n.includes("--help")||n.includes("-h")){const E="status";g(e.stdout,ge(
E));return k.ok}const f=re(e.cwd);if(f===null)return Mn(e,n,o,void 0,a,i);const t=f.worktree;const d=oe(e.home,f,Re(t));const b=so({home:e.home,env:e.env,selfPath:e.
selfPath,grantsOn:d||Ne(e.home).kind==="on",toplevels:d?[t]:[],syncUnauthorized:false});const w=d&&qn(b);const m=En(e.home,t);const O=wn(e.home,t);const _=vn(e.
home,t,e.now().getTime());const A=gn(e.home,t,e.now().getTime());const v=mn(e.home,t,e.now().getTime());const c=fn(e.home,t,e.now().getTime());const p=hn(e.home,
t,e.now().getTime());const W=bn(e.home,t);const R=On(e.home,t);const X=R.commits+R.rewrites+R.inferred;const H=e.now().getTime();const L=_n(e.home,t,H);const Be=Ln(
e.home,t);const Q=Rn(e.home,t);const $=Cn(e.home,t,H);const x=yn(e.home,t);const y=I({env:e.env,home:e.home});const ee=d&&i===null&&y.kind==="ok"&&Qe(e.home,F(t));
const G=y.kind==="ok"?Ye(y.credential):null;const j=G===null?null:An(e.home,t,G);const Z=Ke(e.env,e.selfPath);const de=G===null?null:rn(tn(e.home,G),e.now().getTime());
const J=de===null?null:sn(de);const ue=!w&&d&&!ee&&j===null&&J===null&&m.gaps===0&&O.bytes===0&&_.ids.length===0&&X===0&&L.liveStuck.bytes===0&&L.heldIdle.bytes===
0&&Q===0&&i?.fault==null?"ok":"warn";const fe=!d&&io(e.home,F(t));const h=[`  ${q(e.colour,ue,Tn(e.colour,ue))} ${q(e.colour,"strong",i?.fault==="deleting"?ne.deleteHeading:
w?u.setupUnfinishedHeading:d?u.onForRepo:u.offForRepo)}`,...w?Qn(e):[],z(C,u.repoLabel,to(e,t)),...d?[z(C,u.basisLabel,lo(e,t))]:fe?[z(C,u.basisLabel,u.basisAccountOnly)]:
[]];if(ee){const E=U(F(t));const ce=Dn(e.home,[f.consent],E,H);h.push(...l(u.onHereOnly(jn(e,[E]),ce===null?null:Ze(ce,H)),C))}else if(d&&r!==null&&r.kind!=="un\
authorized"){h.push(...l(r.kind==="ok"?u.routeLine(r.reason,r.orgName,r.ownerName):u.routeUnavailable,C))}const P=Sn(e.home,t);if(P!==null){h.push(z(C,i===null?
u.lastSuccessLabel:ne.savedLabel,u.lastSuccessValue(Je(P.at,e.now().getTime()))))}const he=kn(e.home,e.env,e.now().getTime());const me=n.includes("--json")?eo(e.
home,e.env,e.now().getTime()):0;h.push(...cn(he,e.now().getTime(),C,i!==null));h.push(...i===null?[z(C,u.dashboardLabel,q(e.colour,"accent",ke.dashboard))]:i.rows);
h.push(...In(e,o));if(n.includes("--json")){if(y.kind!=="ok"&&y.kind!=="absent"){Hn(e,Un(y,Z),"status");return k.failure}dn(e.stdout,"status",d?"on":"off",{scope:"\
repo",repo:F(t),toplevel:t,basis:d?ao(e,t):fe?"account_not_here":null,org_pending:null,last_send:P===null?null:{at_ms:P.at,seq:P.seq},uploader:pn(he),...me>0?{held_since_local_mode:me}:
{},...d&&Ae(e.home,t)>0?{written_while_off:Ae(e.home,t)}:{},...ee?{not_in_account:true}:{},...i===null?{dashboard:ke.dashboard}:{local:i.json},credential:y.kind===
"ok"?y.credential.source:null,...Xn(e,b),written_off:{bytes:m.bytes,gaps:m.gaps,sessions:m.sessions},held_at_end:{bytes:O.bytes,sessions:O.sessions},last_receipt:x===
null?null:{at_ms:x.at,sealed:x.sealed},commits_waiting:A,discarded_stale:{lines:v?.lines??0,files:v?.files??0},dropped_commits:Object.fromEntries([["total",c?.total??
0],...un.map(E=>[E,c?.[E]??0])]),inferred_skipped:{oversize:p?.oversize??0,sha256:p?.sha256??0,set_aside:p?.set_aside??0,pruned:p?.pruned??0},inferred_unacknowledged:W,
lean_held:X,open_tail:{sessions:_.ids.length,ids:_.ids},live_stuck:{bytes:L.liveStuck.bytes,sessions:L.liveStuck.sessions},held_idle:{bytes:L.heldIdle.bytes,sessions:L.
heldIdle.sessions},lean_sessions:Be,credential_stopped:j===null?null:{sessions:j.sessions,at_ms:j.atMs}});return d?k.ok:k.notConnected}h.push(...i?.problem??[]);
if(y.kind!=="ok"&&y.kind!=="absent"){g(e.stdout,h);g(e.stderr,Nn(y,e.colour,Z));return k.failure}const K=[];if(L.liveStuck.bytes>0){K.push("",...l(u.liveStuck(L.
liveStuck.bytes,L.liveStuck.sessions,$.liveCommits,L.liveStuck.ids),2))}if(L.heldIdle.bytes>0){K.push("",...l(u.heldIdle(L.heldIdle.bytes,L.heldIdle.sessions,$.
idleCommits,S(e.env,e.selfPath,$e.commandSessionBase),L.heldIdle.ids),2))}const pe=$.liveCommits+$.idleCommits;if(d&&P===null){h.push("",...l(u.neverSent,2));h.
push(...K)}if(m.gaps>0){h.push("",...l(u.writtenOff(m.bytes,m.sessions),2))}if(O.bytes>0){h.push("",...l(u.heldAtEnd(O.bytes,O.sessions),2))}if(Q>0)h.push("",...l(
u.resumeDamaged(Q),2));if(!(d&&P===null)){h.push(...K)}if(_.ids.length>0){h.push("",...l(u.openTail(_.ids.length,S(e.env,e.selfPath,T.finalize)),2))}else if(A-pe>
0){h.push("",...l(u.commitsWaiting(A-pe),2))}if(p!==null){h.push("",...l(u.inferredSkipped(p.oversize,p.sha256,p.set_aside,p.pruned),2))}if(W>0){h.push("",...l(
u.inferredUnacknowledged(W),2))}if(X>0){h.push("",...l(u.leanHeld(R.commits,R.rewrites,R.inferred),2))}if(v!==null&&v.lines>0){h.push("",...l(u.discardedStale(v.
lines),2))}if(c!==null&&c.total>0){h.push("",...l(u.droppedCommits(c.total,c.held_ambiguous),2))}if(y.kind==="ok"&&y.credential.source==="env"&&ln(e.home)){h.push(
"",...l(u.credentialShadowed,2))}if(J!==null){const E=y.kind==="ok"&&y.credential.source==="env";h.push("",...l(E?u.credentialEndingEnv(J):u.credentialEnding(J,
Z),2))}if(j!==null&&G!==null){h.push("",...Pn({home:e.home,fingerprint:G,nowMs:H,authCommand:Z,source:y.kind==="ok"?y.credential.source:"file",colour:e.colour,standing:true}))}
if(Y(e.home)){h.push("",...l(u.grantsUnreadable(S(e.env,e.selfPath,T.connect)),2))}h.push(...Yn(e,b,d));h.push(...Jn(e));if(d)h.push(...Kn(e));h.push(...a,...xn(
e),...no(e,d&&i===null?{key:t,name:U(F(t))}:null),...oo(e));h.push("",...uo(e,d));g(e.stdout,h);return d?k.ok:k.notConnected}function to(e,n){const o=F(n);const r=Fn(
n,e.home);const a=C+Ce+u.repoToplevel(o,"").length;let i=Math.max(12,Ee-a);let f=u.repoToplevel(o,Te(r,i));while(C+Ce+Buffer.byteLength(f)>Ee&&i>12){i-=1;f=u.repoToplevel(
o,Te(r,i))}return f}function io(e,n){if(Se(n))return false;const o=U(n);const r=Le(e).account;if(r===null)return false;const a=B(e);if(a.kind==="ok"&&a.grants.excluded.
includes(o))return false;if(r.excluded.includes(o))return false;return r.repos.includes(o)||r.owners.includes(Oe(o))}function lo(e,n){const o=Fe(e.home,F(n));return o.
kind==="owner"?u.basisOwner(o.owner,o.turnedOff):o.kind==="repo"?u.basisRepo:u.basisClone}function ao(e,n){const o=Fe(e.home,F(n));return o.kind==="clone"?"per_\
clone":o.kind}function uo(e,n){const o=D(e.home)==="local"?[]:[Gn(e)];const r=n?[[u.turnOffLabel,S(e.env,e.selfPath,T.off)],...o]:[[u.fixCommandLabel,S(e.env,e.
selfPath,D(e.home)==="local"?ne.addHereCommand:T.connect)],...o];const a=Math.max(...r.map(([i])=>i.length));return r.map(([i,f])=>{const t=f.startsWith("https:\
//")?q(e.colour,"accent",f):f;return`  ${`${i}:`.padEnd(a+2)}${t}`})}const Pe=["--no-color"];function We(e,n,o){if(n.includes("--help")||n.includes("-h")){const m="\
off";g(e.stdout,ge(m));return{kind:"exit",code:k.ok}}const r=n.filter(m=>!Pe.includes(m));if(r.some(m=>m.startsWith("-"))){g(e.stderr,M({kind:"bad",code:"UNRECO\
GNIZED_ARGUMENT",what:s.unrecognizedArgWhat,why:[s.unrecognizedArgWhy,s.nothingChanged]},e.colour));return{kind:"exit",code:k.usage}}if(r.length>=2)return ho(e,
r,o);if(r.length===1)return mo(e,r[0],o);const a=re(e.cwd);const i=a===null?Ve(e.cwd):null;if(i!==null&&en(e.home,i)){xe(e.home,i,e.now());g(e.stdout,[...l(s.doneFolder,
2),...l(s.note,2),...l(s.wayBackLocal(S(e.env,e.selfPath,T.connectHere)),2)]);return{kind:"exit",code:k.ok}}if(a===null){g(e.stderr,M({kind:"bad",code:"OFF_NEED\
S_REPO",what:s.outsideRepoWhat,why:[s.outsideRepoWhy(S(e.env,e.selfPath,s.nameCommandPattern))],fixLabel:s.outsideRepoFixLabel,fixes:[S(e.env,e.selfPath,T.connect)]},
e.colour));return{kind:"exit",code:k.usage}}const f=U(F(a.worktree));const t=oe(e.home,a,f);let d=se(e.home,a.consent);if(Se(f)){g(e.stdout,[...l(d?s.done:s.alreadyOff,
2),...l(s.note,2),...l(s.wayBackLocal(S(e.env,e.selfPath,T.connectHere)),2)]);return{kind:"exit",code:k.ok}}for(const m of Object.keys(ve(e.home))){const O=_e(m);
if(O!==null&&U(O)===f){d=se(e.home,m)||d}}const b=Ie(e,f);let w=false;if(t||b||De(e,f)||Y(e.home)){try{d=ye(e.home,f,Me(e,f))||d;w=true}catch(m){if(!(m instanceof
be))throw m;g(e.stderr,M({kind:"bad",code:"GRANTS_UNREADABLE",what:s.grantsUnreadableWhat,why:[s.grantsUnreadableWhy],fixLabel:s.grantsUnreadableFixLabel,fixes:[
S(e.env,e.selfPath,T.off)]},e.colour));return{kind:"exit",code:k.failure}}}return{kind:"slug",slug:f,changed:d,recorded:w,accountWasOff:b,named:false}}function fo(e,n){
return Object.keys(ve(e)).filter(o=>{const r=_e(o);return r!==null&&U(r)===n})}function Ge(e,n){g(e.stderr,M(n,e.colour));return{kind:"exit",code:k.usage}}function ho(e,n,o){
const r=n.map(i=>o(i)).find(i=>i.ok&&i.kind==="repo");const a=r?.ok===true?s.offCommand(r.key):N.helpCommand("off");return Ge(e,{kind:"bad",code:"UNRECOGNIZED_A\
RGUMENT",what:N.unrecognizedWhat(we(n[1]),"off"),why:[s.unrecognizedArgWhy,s.nothingChanged],fixLabel:r?.ok===true?N.fixLabelCorrected:N.fixLabel,fixes:[S(e.env,
e.selfPath,a)]})}function Ie(e,n){const o=Le(e.home);return o.account?.excluded.includes(n)===true||o.refused.includes(n)}function Me(e,n){if(I({env:e.env,home:e.
home}).kind==="absent")return void 0;return o=>nn(o,[{op:"exclude",kind:"repo",value:n}],e.now())}function De(e,n){const o=B(e.home);return o.kind==="ok"&&o.grants.
excluded.includes(n)&&D(e.home)!=="local"&&I({env:e.env,home:e.home}).kind!=="absent"}function mo(e,n,o){const r=o(n);if(!r.ok){return Ge(e,{kind:"bad",code:"UN\
RECOGNIZED_ARGUMENT",what:N.unrecognizedWhat(we(n),"off"),why:[s.unrecognizedArgWhy,s.nothingChanged],fixLabel:r.target===null?N.fixLabel:N.fixLabelCorrected,fixes:[
S(e.env,e.selfPath,r.target===null?N.helpCommand("off"):s.offCommand(r.target))]})}const a=r.key;const i=fo(e.home,a);const f=Ie(e,a);const t=i.length>0||Xe(e.home,
a);if(!t&&!f&&!De(e,a)&&!Y(e.home)){g(e.stdout,l(s.nameNotOn(a),2));return{kind:"exit",code:k.ok}}let d=false;for(const w of i)d=se(e.home,w)||d;let b=false;try{
d=ye(e.home,a,Me(e,a))||d;b=true}catch(w){if(!(w instanceof be))throw w;g(e.stderr,M({kind:"bad",code:"GRANTS_UNREADABLE",what:s.grantsUnreadableWhat,why:[s.namedGrantsUnreadableWhy(
i.length>0)],fixLabel:s.grantsUnreadableFixLabel,fixes:[S(e.env,e.selfPath,s.offCommand(a))]},e.colour));return{kind:"exit",code:k.failure}}return{kind:"slug",slug:a,
changed:d,recorded:b,accountWasOff:f,named:true}}function V(e,n){return l(s.wayBack(S(e.env,e.selfPath,`${T.connect} ${n}`)),2)}function le(e){if(e.named&&e.accountWasOff)
return s.nameAlreadyOffAccount(e.slug);return e.changed?s.doneSlug(e.slug):s.alreadyOff}function ss(e,n=[]){const o=We(e,n,()=>({ok:false,target:null}));if(o.kind===
"exit")return o.code;ae(e,o.slug);g(e.stdout,[...l(le(o),2),...l(s.note,2),...V(e,o.slug)]);return k.ok}function ae(e,n,o=new Set){ze(e.home,n,o)}async function po(e,n,o){
const r=`${n}/`;if(Y(e.home)){const c=[S(e.env,e.selfPath,s.offCommand(r))];g(e.stderr,M({kind:"bad",code:"GRANTS_UNREADABLE",what:s.grantsUnreadableWhat,why:[s.
ownerGrantsUnreadableWhy],fixLabel:s.grantsUnreadableFixLabel,fixes:c},e.colour));return k.failure}const a=B(e.home);const i=a.kind==="ok"&&a.grants.owners.includes(
n);const f=I({env:e.env,home:e.home}).kind!=="absent";if(i)(await import("./connect_picker.js")).stopOwner(e,n,f);const t=B(e.home);const d=t.kind==="ok"&&t.grants.
pending.some(({kind:c,value:p})=>c==="owner"&&p===n);const b=f?await te(e,false,o):null;const w=He(e,r);if(w!==null)return w;const m=D(e.home)==="local";const O=b?.
kind==="ran"&&b.result.kind==="synced";const _=l(!i&&!d?s.nameNotOn(r):O&&!m?s.doneOwnerAccount(r):i?s.doneSlug(r):s.nameNotOn(r),2);if(!m&&b!==null&&!O&&d)_.push(
...je(e,b,"owner"));const A=Ne(e.home);const v=A.kind==="on"?A.repoEntries.flatMap(({slug:c})=>c!==null&&Oe(U(c))===n?[U(c)]:[]):[];ae(e,r,new Set(v));if(v.length>
0)_.push(...l(s.stillOn(v.join(", "),S(e.env,e.selfPath,s.offCommand(v[0]))),2));if(i)_.push(...l(s.note,2),...V(e,r));g(e.stdout,_);if(i)g(e.stderr,Ue(e,r));return k.
ok}function He(e,n){const o=B(e.home);if(o.kind!=="ok"||(n.endsWith("/")?!o.grants.owners.includes(n.slice(0,-1)):o.grants.excluded.includes(n)))return null;g(e.
stderr,[...l(s.onAgain(n),2),...l(s.offOnceMore(S(e.env,e.selfPath,s.offCommand(n))),2)]);return k.failure}function je(e,n,o="repository"){const r=n.kind==="ran"&&
["rejected","unauthorized","too-large","unreadable"].includes(n.result.kind);const a={repository:r?s.notSentStopped:s.notSentYet,repeated:r?s.repeatNotSentStopped:
s.repeatNotSentYet,owner:r?s.ownerNotSentStopped:s.ownerNotSentYet}[o];return[...l(a,2),...r&&n.kind==="ran"?Zn(e,n.result)??[]:[]]}async function rs(e,n,o){const{
checkName:r}=await import("../picker.js");const a=n.filter(R=>!R.startsWith("-"));const i=a.length===1&&n.every(R=>a.includes(R)||Pe.includes(R))?r(a[0]):null;if(i?.
ok===true&&i.kind==="owner")return await po(e,i.key,o);const f=We(e,n,r);if(f.kind==="exit")return f.code;const{slug:t,changed:d,recorded:b,accountWasOff:w,named:m}=f;
ae(e,t);const O=R=>{g(e.stdout,R);g(e.stderr,Ue(e,t));return k.ok};const _=I({env:e.env,home:e.home}).kind!=="absent";if(!_){return O([...l(le(f),2),...l(s.note,
2),...V(e,t)])}const A=await te(e,false,o);const v=b?He(e,t):null;if(v!==null)return v;if(D(e.home)==="local"){return O([...l(le(f),2),...l(s.note,2),...V(e,t)])}
const c=A.kind==="ran"&&A.result.kind==="synced"?A.result:null;const p=[];const W=b&&!d&&!w;if(m&&w){p.push(...l(s.nameAlreadyOffAccount(t),2))}else if(W){p.push(
...l(c!==null?s.alreadyOffTold(t):s.alreadyOffHere(t),2))}else if(!d){p.push(...l(s.alreadyOff,2))}else if(w){p.push(...l(s.alreadyOffAccount,2))}else{p.push(...l(
c!==null?s.doneSlugAccount(t):s.doneSlug(t),2))}if(c!==null&&d&&!w&&c.unsyncedMachines>0){p.push(...l(s.unsyncedOthers(c.unsyncedMachines),2))}if(c===null&&b)p.
push(...je(e,A,W?"repeated":"repository"));p.push(...l(s.note,2));p.push(...V(e,t));return O(p)}export{ss as off,rs as offVerb,ie as status,os as statusVerb};
