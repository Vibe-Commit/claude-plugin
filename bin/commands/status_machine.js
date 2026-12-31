import{EXIT as L}from"../exit.js";import{COMMANDS as _,PICKER as Q,STATUS as s,URLS as H,relativeAge as Y}from"../copy/index.js";import{LOCAL as I}from"../copy/local.js";
import{emitJson as Z}from"../json.js";import{terminalSafe as x}from"../printable.js";import{credentialProblemBlock as ee}from"./credential_problem.js";import{authCommandFor as ne,
channelCommand as R}from"../install.js";import{loadCredential as oe}from"../credential.js";import{machineCapture as D,machineSummary as se,refusedFoldersNow as J,
undecidedNow as V}from"../machine_state.js";import{normalizeSlug as q}from"../consent.js";import{lastSendOnMachine as te,writtenOffOnMachine as ie}from"../state.js";
import{uploaderJson as re,uploaderRows as le,uploaderView as ae}from"../uploader_view.js";import{LABEL_GUTTER as c,WRAP_COLUMNS as ue,glyph as de,labelled as C,
paint as S,tildePath as O,truncatePath as T,wrap as g}from"../term.js";import{writeFailure as pe,writeLines as fe}from"./context.js";import{waitingLines as he,waitingNames as me}from"./held.js";
import{readAccountView as z}from"../grants_verb.js";import{revokeThisMachine as ce}from"./status_account.js";import{heldSessionLines as ge,heldSessions as we,wasOffLines as ke}from"../held_sessions.js";
import{oldSignInLines as be}from"../old_sign_in.js";import{setupState as Le}from"../setup_state.js";import{agentConfigWarnLines as _e,agentOwnWayLines as Re,hookStateLines as Ce,
setupUnfinished as Se,setupUnfinishedJson as Oe,setupUnfinishedLines as Te}from"./status_hooks.js";const d=4;function w(e,o){if(o.length===0)return[];const t=[];
let i="";const p=()=>{t.push(t.length===0?C(d,e,i):`${" ".repeat(d+c)}${i}`);i=""};for(const[u,n]of o.entries()){const m=u===0||i===""?n:`, ${n}`;if(i!==""&&d+c+
i.length+m.length>ue){p();i=n}else i+=m}p();return t}function B(e,o){const t=d+c;const i=g(o,t);return i.map((p,u)=>u===0?C(d,e,p.slice(t)):p)}function Pe(e,o){
if(e.state==="slug"&&e.slug!==null)return e.slug;const t=T(O(e.path??e.key,o),56);return e.state==="missing"?s.missingClone(t):s.noRemoteClone(t)}function G(e){
const o=V(e.home,e.now().getTime()-P);if(o.length===0)return[];const t=o.map(i=>i.kind==="folder"||i.name.startsWith("/")?T(O(i.name,e.home),56):i.name);return[
...w(s.undecidedLabel,t),...g(s.undecidedHint(R(e.env,e.selfPath,_.connect)),d+c)]}function je(e){const o=J(e.home,e.now().getTime()-P);if(o.length===0)return[];
return[...w(s.refusedFolderLabel,o.map(t=>s.refusedFolder(T(O(t.folder,e.home),56)))),...g(s.refusedFolderWhy,d+c)]}const P=30*24*60*60*1e3;function $(e,o){const t=[];
if(o.notHere.length>0){t.push(...w(s.accountLabel,o.notHere.map(p=>x(p))));t.push(...g(s.accountNotHere(R(e.env,e.selfPath,_.connect)),d+c))}const i=o.pending-o.
pendingRejected;if(o.pendingRejected>0)t.push(...B(s.pendingRefusedLabel,s.pendingRejectedValue(o.pendingRejected)));if(i>0)t.push(...B(o.pendingRejected>0?"":s.
pendingLabel,s.pendingValue(i)));return t}function Qe(e,o){const t=D(e.home);if(t.kind==="unreadable")return[];const i=z(e.home,t.kind==="on"?t.perClone.flatMap(
p=>p.slug===null?[]:[q(p.slug)]):[],o);return i===null?[]:$(e,i)}function Ye(e,o,t={kind:"skipped"},i,p=[],u=null){const n=D(e.home);const m=Le({home:e.home,env:e.
env,selfPath:e.selfPath,grantsOn:n.kind==="on",toplevels:[],syncUnauthorized:false},i);const j=Se(m);const l=n.kind==="unreadable"?null:z(e.home,n.kind==="on"?n.
perClone.flatMap(a=>a.slug===null?[]:[q(a.slug)]):[],t);const E=o.includes("--json")?V(e.home,e.now().getTime()-P):[];const F=o.includes("--json")?J(e.home,e.now().
getTime()-P):[];const k=oe({env:e.env,home:e.home});const b=te(e.home);const M=e.now().getTime();const W=ae(e.home,e.env,M);const v=o.includes("--json")?we(e.home,
e.env,e.now().getTime()):0;const h=ie(e.home);const N=me(e.home);if(o.includes("--json")){if(k.kind!=="ok"&&k.kind!=="absent"){pe(e,ee(k,ne(e.env,e.selfPath)),"\
status");return L.failure}const a=n.kind==="on";Z(e.stdout,"status",a?"on":"off",{scope:"machine",owners:a?n.grants.owners:[],repos:a?n.grants.repos:[],excluded:a?
n.grants.excluded:[],per_clone:a?n.perClone.length:0,...a&&n.folders.length>0?{folders:n.folders}:{},...E.length>0?{undecided:E}:{},...F.length>0?{refused_folders:F.
map(f=>({folder:f.folder,at_ms:f.at}))}:{},org_pending:[],grants_unreadable:n.kind==="unreadable",uploader:re(W),...v>0?{held_since_local_mode:v}:{},...N.length>
0?{not_in_account:N}:{},account:l===null||l.account===null?null:{owners:l.account.owners,repos:l.account.repos,excluded:l.account.excluded,epoch:l.account.epoch,
synced_at:l.account.synced_at},account_not_here:l===null?[]:l.notHere,pending:l===null?0:l.pending,pending_rejected:l===null?0:l.pendingRejected,last_send:b===null?
null:{at_ms:b.at,seq:b.seq},written_off:{bytes:h.bytes,gaps:h.gaps,sessions:h.sessions},...u===null?{dashboard:H.dashboard}:{local:u.json},credential:k.kind==="\
ok"?k.credential.source:null,...Oe(e,m)});return a?L.ok:L.notConnected}const y=n.kind==="on"&&!j&&h.gaps===0&&u?.fault==null?"ok":"warn";const K=u?.fault==="del\
eting"?I.deleteHeading:j?s.setupUnfinishedHeading:n.kind==="on"?Q.onFor(se(n)):s.offMachine;const r=[`  ${S(e.colour,y,de(e.colour,y))} ${S(e.colour,"strong",K)}`];
r.push(...j?Te(e):[]);if(n.kind==="unreadable"){r.push("",...g(s.grantsUnreadable(R(e.env,e.selfPath,_.connect)),2))}else if(n.kind==="on"){const{grants:a}=n;for(const[
f,U]of a.owners.entries()){r.push(C(d,f===0?s.ownersLabel:"",`${U}/  ${s.ownerTail}`))}r.push(...w(s.reposLabel,n.repoEntries.map(f=>Pe(f,e.home))));r.push(...w(
s.foldersLabel,n.folders.map(f=>T(O(f,e.home),60))));r.push(...je(e));r.push(...w(s.offLabel,a.excluded));r.push(...G(e));if(l!==null)r.push(...$(e,l));r.push(...he(
e,N,d))}if(n.kind==="none")r.push(...G(e));if(n.kind==="none"&&l!==null)r.push(...$(e,l));r.push(...Ce(e,m,n.kind==="on"));r.push(..._e(e));if(b!==null)r.push(C(
d,u===null?s.lastSuccessLabel:I.savedLabel,Y(b.at,M)));r.push(...le(W,M,d,u!==null));r.push(...u===null?[C(d,s.dashboardLabel,S(e.colour,"accent",H.dashboard))]:
[...u.rows,...u.problem]);if(h.gaps>0)r.push("",...g(s.writtenOff(h.bytes,h.sessions),2));if(n.kind==="on")r.push(...Re(e));r.push(...p,...ge(e),...ke(e,null),...be(
e));const A=[[s.changeLabel,R(e.env,e.selfPath,_.connect)],...n.kind==="on"?[[s.turnOffInside,R(e.env,e.selfPath,_.off)]]:[],...u===null?[ce(e)]:[]];const X=Math.
max(...A.map(([a])=>a.length));r.push("",...A.map(([a,f])=>{const U=f.startsWith("https://")?S(e.colour,"accent",f):f;return`  ${`${a}:`.padEnd(X+2)}${U}`}));fe(
e.stdout,r);return n.kind==="on"?L.ok:L.notConnected}export{Qe as accountRowsFor,Ye as machineStatus};
