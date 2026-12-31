import{revokeRepoLocally as je}from"../grants_apply.js";import{realpathSync as Be}from"node:fs";import{ARGS as F,COMMANDS as E,FINALIZE as ze,OFF as s,STATUS as u,
URLS as ke,clockAt as Ve,relativeAge as $e}from"../copy/index.js";import{LOCAL as ne}from"../copy/local.js";import{renderVerbHelp as ge}from"../verb_help.js";import{
shownToken as we}from"../args.js";import{authCommandFor as Ze,channelCommand as S}from"../install.js";import{credentialFingerprint as Je,ingestUrl as Ke}from"../post.js";
import{GrantsUnreadableError as be,excludeSlug as ye,grantsUnreadable as Y,isCaptureAllowed as oe,isLocalSlug as Se,normalizeSlug as P,ownerOfSlug as Oe,readAccountState as ve,
slugGrantedHere as Ye,readAllowList as Le,readGrants as B,revokeProject as se,onHereOnly as qe}from"../consent.js";import{excludeFolder as Xe,isFolderGranted as Qe}from"../folder_grants.js";
import{mergePending as xe}from"../grants_sync.js";import{fetchCaptureRoute as en}from"../capture_route.js";import{endDateText as nn,endingSoon as on,metaFor as sn}from"../credential_meta.js";
import{loadCredential as I,savedCredentialExists as rn}from"../credential.js";import{EXIT as c}from"../exit.js";import{onceRepoSlug as Re,remoteSlugOfCommonDir as Ae,
resolveRepoSlug as U,strictRepoSlug as tn}from"../git.js";import{emitJson as ln}from"../json.js";import{DROP_REASONS as an,readDropped as dn}from"../dropped_tally.js";
import{readInferredSkipped as un}from"../inferred_tally.js";import{readPruneTally as fn}from"../pending_prune.js";import{resolveProjectKeys as re}from"../project.js";
import{uploaderJson as hn,uploaderRows as mn,uploaderView as pn}from"../uploader_view.js";import{commitsWaitingForRepo as cn,heldAtEndForRepo as kn,inferredUnacknowledgedForRepo as gn,
lastReceiptForRepo as wn,lastSendForRepo as bn,leanHeldForRepo as yn,leanSessionsForRepo as Sn,openTailForRepo as On,resumeDamagedForRepo as vn,stuckForRepo as Ln,
stoppedForRepo as Rn,stuckSpoolLinesForRepo as An,writtenOffForRepo as _n}from"../state.js";import{LABEL_GUTTER as _e,WRAP_COLUMNS as Ce,glyph as Cn,labelled as z,
paint as q,renderErrorBlock as M,tildePath as En,truncatePath as Ee,wrap as l}from"../term.js";import{credentialProblem as Tn,credentialProblemBlock as Fn,rejectedCredentialBlock as Un}from"./credential_problem.js";
import{captureBasis as Te,machineCapture as Fe}from"../machine_state.js";import{accountStatusLines as Nn,revokeThisMachine as Pn}from"./status_account.js";import{
accountRowsFor as Wn,machineStatus as Gn}from"./status_machine.js";import{heldSince as In}from"../holds.js";import{writeFailure as Mn,writeLines as k}from"./context.js";
import{turnOnThere as Dn}from"./held.js";import{historyView as Hn}from"../history_state.js";import{modeAt as D,readMode as jn}from"../mode.js";import{historyLines as Bn}from"./upload_history.js";
import{localView as zn}from"./status_local.js";import{stoppedSyncReason as Vn}from"./sync_reason.js";import{agentConfigWarnLines as $n,agentOwnWayLines as Zn,hookStateLines as Jn,
setupUnfinished as Kn,setupUnfinishedJson as Yn,setupUnfinishedLines as qn}from"./status_hooks.js";import{heldSessionLines as Xn,heldSessions as Qn}from"../held_sessions.js";
import{oldSignInLines as xn}from"../old_sign_in.js";import{setupState as eo}from"../setup_state.js";import{syncForVerb as te}from"../grants_verb.js";const A=4;async function xo(e,n,o){
if(n.includes("--help")||n.includes("-h"))return ie(e,n);const r=await te(e,n.includes("--json"),o);const a=n.includes("--json");if(D(e.home)==="local")return ie(
e,n,r,null,[],await zn(e));const[i,f]=a?[null,[]]:await Promise.all([no(e,o),Nn(e,o)]);const t=a||jn(e.home).kind!=="ok"?[]:await Bn(e,Hn(e.home));return ie(e,n,
r,i,[...f,...t])}async function no(e,n){try{const o=re(e.cwd);if(o===null)return null;if(!oe(e.home,o,Re(o.worktree)))return null;const r=I({env:e.env,home:e.home});
if(r.kind!=="ok")return null;const a=Ke(e.env);if(a===null)return null;const i=tn(o.worktree);if(i===null)return{kind:"unavailable"};return await en(a,r.credential,
i,{fetch:n.fetch,timeoutMs:n.timeoutMs})}catch{return{kind:"unavailable"}}}function ie(e,n=[],o={kind:"skipped"},r=null,a=[],i=null){if(n.includes("--help")||n.
includes("-h")){const C="status";k(e.stdout,ge(C));return c.ok}const f=re(e.cwd);if(f===null)return Gn(e,n,o,void 0,a,i);const t=f.worktree;const d=oe(e.home,f,
Re(t));const w=eo({home:e.home,env:e.env,selfPath:e.selfPath,grantsOn:d||Fe(e.home).kind==="on",toplevels:d?[t]:[],syncUnauthorized:false});const g=d&&Kn(w);const p=_n(
e.home,t);const v=kn(e.home,t);const O=On(e.home,t,e.now().getTime());const _=cn(e.home,t,e.now().getTime());const b=fn(e.home,t,e.now().getTime());const m=dn(e.
home,t,e.now().getTime());const L=un(e.home,t,e.now().getTime());const T=gn(e.home,t);const W=yn(e.home,t);const X=W.commits+W.rewrites+W.inferred;const H=e.now().
getTime();const R=Ln(e.home,t,H);const He=Sn(e.home,t);const Q=vn(e.home,t);const $=An(e.home,t,H);const x=wn(e.home,t);const y=I({env:e.env,home:e.home});const ee=d&&
i===null&&y.kind==="ok"&&qe(e.home,U(t));const G=y.kind==="ok"?Je(y.credential):null;const j=G===null?null:Rn(e.home,t,G);const Z=Ze(e.env,e.selfPath);const de=G===
null?null:on(sn(e.home,G),e.now().getTime());const J=de===null?null:nn(de);const ue=!g&&d&&!ee&&j===null&&J===null&&p.gaps===0&&v.bytes===0&&O.ids.length===0&&X===
0&&R.liveStuck.bytes===0&&R.heldIdle.bytes===0&&Q===0&&i?.fault==null?"ok":"warn";const fe=!d&&so(e.home,U(t));const h=[`  ${q(e.colour,ue,Cn(e.colour,ue))} ${q(
e.colour,"strong",i?.fault==="deleting"?ne.deleteHeading:g?u.setupUnfinishedHeading:d?u.onForRepo:u.offForRepo)}`,...g?qn(e):[],z(A,u.repoLabel,oo(e,t)),...d?[z(
A,u.basisLabel,ro(e,t))]:fe?[z(A,u.basisLabel,u.basisAccountOnly)]:[]];if(ee){const C=P(U(t));const ce=In(e.home,C,H);h.push(...l(u.onHereOnly(Dn(e,[C]),ce===null?
null:Ve(ce,H)),A))}else if(d&&r!==null&&r.kind!=="unauthorized"){h.push(...l(r.kind==="ok"?u.routeLine(r.reason,r.orgName,r.ownerName):u.routeUnavailable,A))}const N=bn(
e.home,t);if(N!==null){h.push(z(A,i===null?u.lastSuccessLabel:ne.savedLabel,u.lastSuccessValue($e(N.at,e.now().getTime()))))}const he=pn(e.home,e.env,e.now().getTime());
const me=n.includes("--json")?Qn(e.home,e.env,e.now().getTime()):0;h.push(...mn(he,e.now().getTime(),A,i!==null));h.push(...i===null?[z(A,u.dashboardLabel,q(e.colour,
"accent",ke.dashboard))]:i.rows);h.push(...Wn(e,o));if(n.includes("--json")){if(y.kind!=="ok"&&y.kind!=="absent"){Mn(e,Fn(y,Z),"status");return c.failure}ln(e.stdout,
"status",d?"on":"off",{scope:"repo",repo:U(t),toplevel:t,basis:d?to(e,t):fe?"account_not_here":null,org_pending:null,last_send:N===null?null:{at_ms:N.at,seq:N.seq},
uploader:hn(he),...me>0?{held_since_local_mode:me}:{},...ee?{not_in_account:true}:{},...i===null?{dashboard:ke.dashboard}:{local:i.json},credential:y.kind==="ok"?
y.credential.source:null,...Yn(e,w),written_off:{bytes:p.bytes,gaps:p.gaps,sessions:p.sessions},held_at_end:{bytes:v.bytes,sessions:v.sessions},last_receipt:x===
null?null:{at_ms:x.at,sealed:x.sealed},commits_waiting:_,discarded_stale:{lines:b?.lines??0,files:b?.files??0},dropped_commits:Object.fromEntries([["total",m?.total??
0],...an.map(C=>[C,m?.[C]??0])]),inferred_skipped:{oversize:L?.oversize??0,sha256:L?.sha256??0,set_aside:L?.set_aside??0,pruned:L?.pruned??0},inferred_unacknowledged:T,
lean_held:X,open_tail:{sessions:O.ids.length,ids:O.ids},live_stuck:{bytes:R.liveStuck.bytes,sessions:R.liveStuck.sessions},held_idle:{bytes:R.heldIdle.bytes,sessions:R.
heldIdle.sessions},lean_sessions:He,credential_stopped:j===null?null:{sessions:j.sessions,at_ms:j.atMs}});return d?c.ok:c.notConnected}h.push(...i?.problem??[]);
if(y.kind!=="ok"&&y.kind!=="absent"){k(e.stdout,h);k(e.stderr,Tn(y,e.colour,Z));return c.failure}const K=[];if(R.liveStuck.bytes>0){K.push("",...l(u.liveStuck(R.
liveStuck.bytes,R.liveStuck.sessions,$.liveCommits,R.liveStuck.ids),2))}if(R.heldIdle.bytes>0){K.push("",...l(u.heldIdle(R.heldIdle.bytes,R.heldIdle.sessions,$.
idleCommits,S(e.env,e.selfPath,ze.commandSessionBase),R.heldIdle.ids),2))}const pe=$.liveCommits+$.idleCommits;if(d&&N===null){h.push("",...l(u.neverSent,2));h.
push(...K)}if(p.gaps>0){h.push("",...l(u.writtenOff(p.bytes,p.sessions),2))}if(v.bytes>0){h.push("",...l(u.heldAtEnd(v.bytes,v.sessions),2))}if(Q>0)h.push("",...l(
u.resumeDamaged(Q),2));if(!(d&&N===null)){h.push(...K)}if(O.ids.length>0){h.push("",...l(u.openTail(O.ids.length,S(e.env,e.selfPath,E.finalize)),2))}else if(_-pe>
0){h.push("",...l(u.commitsWaiting(_-pe),2))}if(L!==null){h.push("",...l(u.inferredSkipped(L.oversize,L.sha256,L.set_aside,L.pruned),2))}if(T>0){h.push("",...l(
u.inferredUnacknowledged(T),2))}if(X>0){h.push("",...l(u.leanHeld(W.commits,W.rewrites,W.inferred),2))}if(b!==null&&b.lines>0){h.push("",...l(u.discardedStale(b.
lines),2))}if(m!==null&&m.total>0){h.push("",...l(u.droppedCommits(m.total,m.held_ambiguous),2))}if(y.kind==="ok"&&y.credential.source==="env"&&rn(e.home)){h.push(
"",...l(u.credentialShadowed,2))}if(J!==null){const C=y.kind==="ok"&&y.credential.source==="env";h.push("",...l(C?u.credentialEndingEnv(J):u.credentialEnding(J,
Z),2))}if(j!==null&&G!==null){h.push("",...Un({home:e.home,fingerprint:G,nowMs:H,authCommand:Z,source:y.kind==="ok"?y.credential.source:"file",colour:e.colour,standing:true}))}
if(Y(e.home)){h.push("",...l(u.grantsUnreadable(S(e.env,e.selfPath,E.connect)),2))}h.push(...Jn(e,w,d));h.push(...$n(e));if(d)h.push(...Zn(e));h.push(...a,...Xn(
e),...xn(e));h.push("",...io(e,d));k(e.stdout,h);return d?c.ok:c.notConnected}function oo(e,n){const o=U(n);const r=En(n,e.home);const a=A+_e+u.repoToplevel(o,"").
length;let i=Math.max(12,Ce-a);let f=u.repoToplevel(o,Ee(r,i));while(A+_e+Buffer.byteLength(f)>Ce&&i>12){i-=1;f=u.repoToplevel(o,Ee(r,i))}return f}function so(e,n){
if(Se(n))return false;const o=P(n);const r=ve(e).account;if(r===null)return false;const a=B(e);if(a.kind==="ok"&&a.grants.excluded.includes(o))return false;if(r.
excluded.includes(o))return false;return r.repos.includes(o)||r.owners.includes(Oe(o))}function ro(e,n){const o=Te(e.home,U(n));return o.kind==="owner"?u.basisOwner(
o.owner,o.turnedOff):o.kind==="repo"?u.basisRepo:u.basisClone}function to(e,n){const o=Te(e.home,U(n));return o.kind==="clone"?"per_clone":o.kind}function io(e,n){
const o=D(e.home)==="local"?[]:[Pn(e)];const r=n?[[u.turnOffLabel,S(e.env,e.selfPath,E.off)],...o]:[[u.fixCommandLabel,S(e.env,e.selfPath,D(e.home)==="local"?ne.
addHereCommand:E.connect)],...o];const a=Math.max(...r.map(([i])=>i.length));return r.map(([i,f])=>{const t=f.startsWith("https://")?q(e.colour,"accent",f):f;return`\
  ${`${i}:`.padEnd(a+2)}${t}`})}const Ue=["--no-color"];function Ne(e,n,o){if(n.includes("--help")||n.includes("-h")){const p="off";k(e.stdout,ge(p));return{kind:"\
exit",code:c.ok}}const r=n.filter(p=>!Ue.includes(p));if(r.some(p=>p.startsWith("-"))){k(e.stderr,M({kind:"bad",code:"UNRECOGNIZED_ARGUMENT",what:s.unrecognizedArgWhat,
why:[s.unrecognizedArgWhy,s.nothingChanged]},e.colour));return{kind:"exit",code:c.usage}}if(r.length>=2)return ao(e,r,o);if(r.length===1)return uo(e,r[0],o);const a=re(
e.cwd);const i=a===null?Be(e.cwd):null;if(i!==null&&Qe(e.home,i)){Xe(e.home,i,e.now());k(e.stdout,[...l(s.doneFolder,2),...l(s.note,2),...l(s.wayBackLocal(S(e.env,
e.selfPath,E.connectHere)),2)]);return{kind:"exit",code:c.ok}}if(a===null){k(e.stderr,M({kind:"bad",code:"OFF_NEEDS_REPO",what:s.outsideRepoWhat,why:[s.outsideRepoWhy(
S(e.env,e.selfPath,s.nameCommandPattern))],fixLabel:s.outsideRepoFixLabel,fixes:[S(e.env,e.selfPath,E.connect)]},e.colour));return{kind:"exit",code:c.usage}}const f=P(
U(a.worktree));const t=oe(e.home,a,f);let d=se(e.home,a.consent);if(Se(f)){k(e.stdout,[...l(d?s.done:s.alreadyOff,2),...l(s.note,2),...l(s.wayBackLocal(S(e.env,
e.selfPath,E.connectHere)),2)]);return{kind:"exit",code:c.ok}}for(const p of Object.keys(Le(e.home))){const v=Ae(p);if(v!==null&&P(v)===f){d=se(e.home,p)||d}}const w=We(
e,f);let g=false;if(t||w||Ie(e,f)||Y(e.home)){try{d=ye(e.home,f,Ge(e,f))||d;g=true}catch(p){if(!(p instanceof be))throw p;k(e.stderr,M({kind:"bad",code:"GRANTS_\
UNREADABLE",what:s.grantsUnreadableWhat,why:[s.grantsUnreadableWhy],fixLabel:s.grantsUnreadableFixLabel,fixes:[S(e.env,e.selfPath,E.off)]},e.colour));return{kind:"\
exit",code:c.failure}}}return{kind:"slug",slug:f,changed:d,recorded:g,accountWasOff:w,named:false}}function lo(e,n){return Object.keys(Le(e)).filter(o=>{const r=Ae(
o);return r!==null&&P(r)===n})}function Pe(e,n){k(e.stderr,M(n,e.colour));return{kind:"exit",code:c.usage}}function ao(e,n,o){const r=n.map(i=>o(i)).find(i=>i.ok&&
i.kind==="repo");const a=r?.ok===true?s.offCommand(r.key):F.helpCommand("off");return Pe(e,{kind:"bad",code:"UNRECOGNIZED_ARGUMENT",what:F.unrecognizedWhat(we(n[1]),
"off"),why:[s.unrecognizedArgWhy,s.nothingChanged],fixLabel:r?.ok===true?F.fixLabelCorrected:F.fixLabel,fixes:[S(e.env,e.selfPath,a)]})}function We(e,n){const o=ve(
e.home);return o.account?.excluded.includes(n)===true||o.refused.includes(n)}function Ge(e,n){if(I({env:e.env,home:e.home}).kind==="absent")return void 0;return o=>xe(
o,[{op:"exclude",kind:"repo",value:n}],e.now())}function Ie(e,n){const o=B(e.home);return o.kind==="ok"&&o.grants.excluded.includes(n)&&D(e.home)!=="local"&&I({
env:e.env,home:e.home}).kind!=="absent"}function uo(e,n,o){const r=o(n);if(!r.ok){return Pe(e,{kind:"bad",code:"UNRECOGNIZED_ARGUMENT",what:F.unrecognizedWhat(we(
n),"off"),why:[s.unrecognizedArgWhy,s.nothingChanged],fixLabel:r.target===null?F.fixLabel:F.fixLabelCorrected,fixes:[S(e.env,e.selfPath,r.target===null?F.helpCommand(
"off"):s.offCommand(r.target))]})}const a=r.key;const i=lo(e.home,a);const f=We(e,a);const t=i.length>0||Ye(e.home,a);if(!t&&!f&&!Ie(e,a)&&!Y(e.home)){k(e.stdout,
l(s.nameNotOn(a),2));return{kind:"exit",code:c.ok}}let d=false;for(const g of i)d=se(e.home,g)||d;let w=false;try{d=ye(e.home,a,Ge(e,a))||d;w=true}catch(g){if(!(g instanceof
be))throw g;k(e.stderr,M({kind:"bad",code:"GRANTS_UNREADABLE",what:s.grantsUnreadableWhat,why:[s.namedGrantsUnreadableWhy(i.length>0)],fixLabel:s.grantsUnreadableFixLabel,
fixes:[S(e.env,e.selfPath,s.offCommand(a))]},e.colour));return{kind:"exit",code:c.failure}}return{kind:"slug",slug:a,changed:d,recorded:w,accountWasOff:f,named:true}}
function V(e,n){return l(s.wayBack(S(e.env,e.selfPath,`${E.connect} ${n}`)),2)}function le(e){if(e.named&&e.accountWasOff)return s.nameAlreadyOffAccount(e.slug);
return e.changed?s.doneSlug(e.slug):s.alreadyOff}function es(e,n=[]){const o=Ne(e,n,()=>({ok:false,target:null}));if(o.kind==="exit")return o.code;ae(e,o.slug);
k(e.stdout,[...l(le(o),2),...l(s.note,2),...V(e,o.slug)]);return c.ok}function ae(e,n,o=new Set){je(e.home,n,o)}async function fo(e,n,o){const r=`${n}/`;if(Y(e.
home)){const m=[S(e.env,e.selfPath,s.offCommand(r))];k(e.stderr,M({kind:"bad",code:"GRANTS_UNREADABLE",what:s.grantsUnreadableWhat,why:[s.ownerGrantsUnreadableWhy],
fixLabel:s.grantsUnreadableFixLabel,fixes:m},e.colour));return c.failure}const a=B(e.home);const i=a.kind==="ok"&&a.grants.owners.includes(n);const f=I({env:e.env,
home:e.home}).kind!=="absent";if(i)(await import("./connect_picker.js")).stopOwner(e,n,f);const t=B(e.home);const d=t.kind==="ok"&&t.grants.pending.some(({kind:m,
value:L})=>m==="owner"&&L===n);const w=f?await te(e,false,o):null;const g=Me(e,r);if(g!==null)return g;const p=D(e.home)==="local";const v=w?.kind==="ran"&&w.result.
kind==="synced";const O=l(!i&&!d?s.nameNotOn(r):v&&!p?s.doneOwnerAccount(r):i?s.doneSlug(r):s.nameNotOn(r),2);if(!p&&w!==null&&!v&&d)O.push(...De(e,w,"owner"));
const _=Fe(e.home);const b=_.kind==="on"?_.repoEntries.flatMap(({slug:m})=>m!==null&&Oe(P(m))===n?[P(m)]:[]):[];ae(e,r,new Set(b));if(b.length>0)O.push(...l(s.stillOn(
b.join(", "),S(e.env,e.selfPath,s.offCommand(b[0]))),2));if(i)O.push(...l(s.note,2),...V(e,r));k(e.stdout,O);return c.ok}function Me(e,n){const o=B(e.home);if(o.
kind!=="ok"||(n.endsWith("/")?!o.grants.owners.includes(n.slice(0,-1)):o.grants.excluded.includes(n)))return null;k(e.stderr,[...l(s.onAgain(n),2),...l(s.offOnceMore(
S(e.env,e.selfPath,s.offCommand(n))),2)]);return c.failure}function De(e,n,o="repository"){const r=n.kind==="ran"&&["rejected","unauthorized","too-large","unrea\
dable"].includes(n.result.kind);const a={repository:r?s.notSentStopped:s.notSentYet,repeated:r?s.repeatNotSentStopped:s.repeatNotSentYet,owner:r?s.ownerNotSentStopped:
s.ownerNotSentYet}[o];return[...l(a,2),...r&&n.kind==="ran"?Vn(e,n.result)??[]:[]]}async function ns(e,n,o){const{checkName:r}=await import("../picker.js");const a=n.
filter(T=>!T.startsWith("-"));const i=a.length===1&&n.every(T=>a.includes(T)||Ue.includes(T))?r(a[0]):null;if(i?.ok===true&&i.kind==="owner")return await fo(e,i.
key,o);const f=Ne(e,n,r);if(f.kind==="exit")return f.code;const{slug:t,changed:d,recorded:w,accountWasOff:g,named:p}=f;ae(e,t);const v=I({env:e.env,home:e.home}).
kind!=="absent";if(!v){k(e.stdout,[...l(le(f),2),...l(s.note,2),...V(e,t)]);return c.ok}const O=await te(e,false,o);const _=w?Me(e,t):null;if(_!==null)return _;
if(D(e.home)==="local"){k(e.stdout,[...l(le(f),2),...l(s.note,2),...V(e,t)]);return c.ok}const b=O.kind==="ran"&&O.result.kind==="synced"?O.result:null;const m=[];
const L=w&&!d&&!g;if(p&&g){m.push(...l(s.nameAlreadyOffAccount(t),2))}else if(L){m.push(...l(b!==null?s.alreadyOffTold(t):s.alreadyOffHere(t),2))}else if(!d){m.
push(...l(s.alreadyOff,2))}else if(g){m.push(...l(s.alreadyOffAccount,2))}else{m.push(...l(b!==null?s.doneSlugAccount(t):s.doneSlug(t),2))}if(b!==null&&d&&!g&&b.
unsyncedMachines>0){m.push(...l(s.unsyncedOthers(b.unsyncedMachines),2))}if(b===null&&w)m.push(...De(e,O,L?"repeated":"repository"));m.push(...l(s.note,2));m.push(
...V(e,t));k(e.stdout,m);return c.ok}export{es as off,ns as offVerb,ie as status,xo as statusVerb};
