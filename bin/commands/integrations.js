import{relativeAge as bt,shortDate as K}from"../copy/index.js";import{INTEGRATIONS as t}from"../copy/integrations.js";import{URLS as F}from"../copy/strings.js";
import{EXIT as E}from"../exit.js";import{channelCommand as kt,readSignInCommandFor as yt}from"../install.js";import{terminalSafe as m}from"../printable.js";import{
paint as mt,wrap as x}from"../term.js";import{canAsk as gt}from"../terminal.js";import{renderVerbHelp as wt}from"../verb_help.js";import{shownToken as nt}from"../args.js";
import{accountOf as it,codeRabbit as q,codeRabbitBase as st,pickConnection as ot}from"../integrations/coderabbit.js";import{adminAccount as z,changeSkill as at,
copilotMcpConfiguration as ct,deleteSecret as rt,ghRunner as At,ghSupport as V,openSkillPullRequest as Nt,secretPresent as Y,SKILL_BRANCH as lt,setSecret as Ct,
skillInstalled as Rt}from"../integrations/gh.js";import{parseConnection as dt,parseConnections as _t,parseSetup as Z}from"../integrations/setup.js";import{failAccount as Et,
noAnswer as Wt,requestAccount as Ot,saysYes as xt}from"./account_request.js";import{writeLines as ut}from"./context.js";const Tt=[400,409,429,503];const It=/^vcrb_[A-Za-z0-9_-]{43}$/;
const Ft=/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;const ht=10;const Bt=new Set(["connect","check","disconnect","copilot","coderabbit","list"]);
const vt=/^--?[a-z][a-z-]{0,20}$/;const M=u=>u===401||u===403;function ft(u){return Bt.has(u)||vt.test(u)?m(nt(u)):null}function J(u){return u.split("/").length===
2?m(nt(u)):null}function Dt(u){const e=[];const n=[];let i=false;for(let r=0;r<u.length;r+=1){const l=u[r];if(l==="--renew")i=true;else if(l==="--repo")e.push(u[r+=
1]??"");else if(l.startsWith("--repo="))e.push(l.slice("--repo=".length));else if(!l.startsWith("-"))n.push(l)}const s=e.find(r=>!Ft.test(r));if(s!==void 0)return{
what:t.badRepoWhat(J(s)),why:null};const[c,a,...o]=n;if(o.length>0)return{what:t.usageWhat(ft(o[0])),why:t.usageWhy};if(c===void 0)return e.length>0||i?{what:t.
usageWhat(e[0]!==void 0?J(e[0]):"--renew"),why:t.usageWhy}:{verb:"list"};if(c!=="connect"&&c!=="check"&&c!=="disconnect")return{what:t.usageWhat(ft(c)),why:t.usageWhy};
if(a!=="copilot"&&a!=="coderabbit")return{what:t.needsBotWhat,why:null};if(i&&c!=="connect")return{what:t.flagNotHereWhat("--renew"),why:t.flagNotHereWhy("--ren\
ew","connect")};if(c==="check")return a!=="copilot"?{what:t.checkCopilotOnlyWhat,why:null}:e.length!==1?{what:t.needsRepoWhat,why:null}:{verb:c,repo:e[0]};if(c===
"connect"){if(e.length===0)return{what:t.needsRepoWhat,why:null};if(a==="copilot"&&e.length!==1)return{what:t.copilotOneRepoWhat,why:null};if(new Set(e).size>ht)
return{what:t.tooManyReposWhat(ht),why:null};return{verb:c,bot:a,repos:[...new Set(e)],renew:i}}if(a==="copilot"&&e.length!==1)return{what:t.needsRepoWhat,why:null};
if(e.length>1)return{what:t.usageWhat(J(e[1])),why:t.usageWhy};return{verb:c,bot:a,repo:e[0]??null}}async function Xt(u,e,n){if(e.includes("--help")||e.includes(
"-h")){const c="integrations";ut(u.stdout,wt(c));return E.ok}const i=Dt(e.filter(c=>c!=="--no-color"));if("what"in i)return T(u,E.usage,"UNRECOGNIZED_ARGUMENT",
i.what,i.why,t.usageFix,[t.helpCommand]);const s=new St(u,n);switch(i.verb){case"list":return await s.list();case"connect":return i.bot==="copilot"?await s.connectCopilot(
i.repos[0],i.renew):await s.connectCodeRabbit(i.repos,i.renew);case"check":return await s.check(i.repo);case"disconnect":return await s.disconnect(i.bot,i.repo)}}
function S(u,e,n,i){return Wt(u,e,n,i,yt(u.env,u.selfPath))}function T(u,e,n,i,s,c,a=[]){return Et(u,e,n,i,s,c,a)}const C=(u,e)=>ut(u.stdout,e);const A=u=>x(m(u),
2);class St{ctx;deps;constructor(e,n){this.ctx=e;this.deps=n}existing=false;failing(e,n,i,s,c=[]){return T(this.ctx,E.failure,e,n,i===null||!this.existing?i:i.replaceAll(
"Nothing was connected.","Nothing was changed."),s,c)}gh=()=>this.deps.gh??At(this.ctx.env);cmd=e=>kt(this.ctx.env,this.ctx.selfPath,e);request(e,n){return Ot(this.
ctx,this.deps,e,n,Tt)}refused(e,n,i=n){const{error:s,doc:c}=e;const a=typeof c.repository==="string"?m(c.repository):"";const o=typeof c.reason==="string"?c.reason:
"";switch(s){case"not_github_admin":return this.failing("INTEGRATION_NOT_ADMIN",t.notAdminWhat(a),t.notAdminWhy);case"repository_not_ready":return this.failing(
"INTEGRATION_REPO_NOT_READY",t.notReadyWhat(a),t.notReadyWhy[o]??null);case"repositories_in_different_accounts":return this.failing("INTEGRATION_ACCOUNTS_DIFFER",
t.differentAccountsWhat,t.notAdminWhy);case"rate_limited":return this.failing("RECORD_SERVICE_ERROR",t.rateLimitedWhat,t.rateLimitedWhy,t.againFix,[n]);case"git\
hub_unavailable":return this.failing("INTEGRATION_GITHUB_DOWN",t.githubUnavailableWhat,null,t.againFix,[n]);default:return S(this.ctx,{kind:"failed"},i,true)}}async connections(e,n=null){
const i=await this.request("/review-connections/list",n===null?{}:{repository:n});if(i.kind==="refused")return this.refused(i,e);if(i.kind!=="ok")return S(this.
ctx,i,e,false);const s=_t(i.doc);const c=Z(i.doc.setup);return s===null||c===null?S(this.ctx,{kind:"failed"},e,false):{conns:s,setup:c}}async list(){const e=await this.
connections(t.accountCommands.list);if(typeof e==="number")return e;if(e.conns.length===0){C(this.ctx,A(t.none));return E.ok}const n=this.ctx.now().getTime();for(const i of e.
conns)C(this.ctx,["",...this.describe(i,n)]);return E.ok}describe(e,n){const i=t.botName(e.bot);const s=[`  ${mt(this.ctx.colour,"strong",i)}  ${m(e.githubAccount)}`,
...x(t.repositoriesLine(e.repositories.map(c=>m(c.repository)).join(", "),e.hidden),4)];s.push(...this.stateText(e,n).flatMap(c=>x(c,4)));if(e.state!=="ended"&&
e.accessEndsAtMs!==null)s.push(...x(t.accessEnds(K(e.accessEndsAtMs,n)),4));return s}stateText(e,n){const i=a=>t.why[a]??t.whyFallback;const s=e.repositories.filter(
a=>a.access!=="ok");if(e.state==="stopped"){if(s.length>0)return s.map(a=>t.stopped(m(a.repository),i(a.access)));return[e.hidden>0?t.stoppedHidden(e.hidden):t.
stopped(m(e.repositories[0]?.repository??""),t.whyFallback)]}const c=e.state==="waiting"?t.waiting(e.createdAtMs===null?"":K(e.createdAtMs,n)):e.state==="workin\
g"?t.working(e.lastRead?.pullRequest!=null?t.readPullRequest(e.lastRead.pullRequest):t.readConversation,e.lastRead===null?"":bt(e.lastRead.atMs,n)):t.ended(e.endedAtMs===
null?"":K(e.endedAtMs,n));return[c,...s.map(a=>t.unreadable(m(a.repository),i(a.access)))]}async notice(e,n,i=[]){const s=n.join(", ");C(this.ctx,["",...A(e==="\
copilot"?t.noticeCopilot(s):t.noticeCodeRabbit(s)),...i.flatMap(c=>["",...A(c)])]);if(!gt(this.ctx))return true;if(await xt(this.ctx,t.question))return true;C(this.
ctx,["",...A(t.declined)]);return false}rerun(e,n,i){return this.cmd(t.accountCommands.connect(e,n,i?" --renew":""))}async connectCall(e,n,i){const s=this.rerun(
e,n,i);const c=this.rerun(e,n,true);const a=await this.request("/review-connections/connect",{bot:e,repositories:n,...e==="coderabbit"?{shared:true}:{},...i?{renew:true}:
{}});if(a.kind==="refused")return this.refused(a,s,c);if(a.kind!=="ok")return S(this.ctx,a,c,true);const o=dt(a.doc.connection);const r=Z(a.doc.setup);const l=a.
doc.status;const h=typeof a.doc.token==="string"&&It.test(a.doc.token)?a.doc.token:null;const b=l==="created"||l==="renewed";const p=b||l==="repository_added"||
l==="already_connected";if(o===null||o.bot!==e||r===null||typeof l!=="string"||!p||b&&h===null)return S(this.ctx,{kind:"failed"},c,true);const N=Array.isArray(a.
doc.added_repositories)?a.doc.added_repositories.filter(R=>typeof R==="string"):[];return{status:l,conn:o,token:h,added:N,setup:r}}async undo(e){const n=await this.
request("/review-connections/disconnect",{connection_id:e,reason:"setup_failed"});return n.kind==="ok"}undoCommands(e,n){const i=e.repositories.length>0?e.repositories.
map(s=>s.repository):n;return i.map(s=>this.cmd(t.accountCommands.disconnect("coderabbit",s)))}notOurs(e,n,i,s,c=[]){const a=e.elsewhere.map(h=>m(h)).join(", ");
const o=(...h)=>h.filter(b=>b!==null).join(" ");const r=a===""?null:t.coderabbitAlsoElsewhere(a);const l=(h,b,p)=>this.failing("CODERABBIT_FAILED",h,b,c.length>
0?t.endThenRunFix:p,[...c,i]);if(e.ambiguous)return l(t.coderabbitCannotReplaceWhat(n),o(t.coderabbitTwoWhy,s),t.coderabbitNotOursFix);if(e.unmarked)return l(t.
coderabbitNotOursWhat(n),o(t.coderabbitNotOursWhy,r,s),t.coderabbitNotOursFix);if(e.earlier.length>0)return l(t.coderabbitCannotReplaceWhat(n),o(t.coderabbitEarlierWhy(
e.earlier.join(", "),F.codeRabbitIntegration),r,s),t.coderabbitEarlierFix);return this.failing("CODERABBIT_FAILED",t.coderabbitNotOursElsewhereWhat(n,a),o(t.coderabbitNotOursElsewhereWhy,
s),c.length>0?t.endFix:void 0,c)}stepFailed(e,n,i,s,c=null,a=false,o=null,r=null){const l=typeof o==="string"?[o]:o??[];const h=n==="created"&&!i&&r===null&&l.length>
0;const b=n==="created"?i?t.stepFailedUndone:r!==null?t.stepFailedSecretLeft(r):h?t.notUndone:null:n==="renewed"?a?t.tokenPlaced:t.stepFailedRenew:null;return this.
failing("INTEGRATION_STEP_FAILED",t.stepFailedWhat(e),[b,c].filter(p=>p!==null).join(" ")||null,h?t.endThenRunFix:t.stepFailedFix,h?[...l,s]:[s])}async connectCopilot(e,n){
this.existing=n;const i=await this.connections(this.rerun("copilot",[e],n));if(typeof i==="number")return i;const s=this.gh();const c=await V(s);if(c.kind!=="ok"){
return c.kind==="missing"?this.failing("GH_UNAVAILABLE",t.ghMissingWhat,t.ghOldWhy,t.ghUpgradeFix,[this.rerun("copilot",[e],n)]):this.failing("GH_UNAVAILABLE",t.
ghOldWhat(c.version),t.ghOldWhy,t.ghUpgradeFix,[this.rerun("copilot",[e],n)])}const a=await z(s,e);if(a===null)return this.failing("GH_NO_ADMIN_ACCOUNT",t.ghNoAdminWhat(
e),t.ghNoAdminWhy,t.ghNoAdminFix,[this.rerun("copilot",[e],n)]);if(!await this.notice("copilot",[e]))return E.ok;let o=await this.connectCall("copilot",[e],n);if(typeof o===
"number")return o;let r=o.setup.copilot.secretName;let l=false;if(o.token===null){const R=await Y(s,a,e,r);if(R===false){const g=await this.connectCall("copilot",
[e],true);if(typeof g==="number")return g;o=g;r=o.setup.copilot.secretName}else if(R===null){return this.failing("INTEGRATION_STEP_FAILED",t.stepFailedWhat(t.stepCheckSecret),
t.checkSecretUnknown(r),t.stepFailedFix,[this.rerun("copilot",[e],n)])}else{C(this.ctx,A(t.secretPresent(r)))}}const h=this.rerun("copilot",[e],o.status==="rene\
wed");const b=o.token;if(b!==null){l=await Ct(s,a,e,r,`${o.setup.copilot.authorizationScheme} ${b}`);if(!l)return this.stepFailed(t.stepSecret,o.status,o.status===
"created"&&await this.undo(o.conn.id),h,null,false,this.cmd(t.accountCommands.disconnect("copilot",e)));C(this.ctx,A(t.secretSet(r)))}const p=await at(s,a,e,o.setup.
copilot.skill,"add");if(p.kind==="failed"||p.kind==="markers"||p.kind==="branch-busy"||p.kind==="open-other-way"){const R=p.kind==="markers"?t.skillMarkersWhy(o.
setup.copilot.skill.path):p.kind==="branch-busy"?t.skillBranchBusyWhy(lt):p.kind==="open-other-way"?t.skillOtherWayWhy(p.url):null;const g=o.status==="created"&&
await this.undo(o.conn.id);const f=g&&l&&!await rt(s,a,e,r)?r:null;const W=g&&f===null;const k=o.status==="renewed"&&l;return this.stepFailed(t.stepSkill,o.status,
W,k?this.rerun("copilot",[e],false):h,R,k,this.cmd(t.accountCommands.disconnect("copilot",e)),f)}C(this.ctx,A(p.kind==="opened"?t.skillOpened(p.url):p.kind==="o\
pen"?t.skillWaiting(p.url):t.skillPresent));const N=o.setup.copilot;C(this.ctx,["",...A(o.status==="created"?t.connected(t.botName("copilot"),e):o.status==="ren\
ewed"?t.renewed(t.botName("copilot")):t.alreadyConnected(t.botName("copilot"))),"",...x(t.blockLead(m(N.settingsPage)),2),...JSON.stringify(N.configBlock,null,2).
split("\n").map(R=>`    ${m(R)}`),...this.steps(N.stepsForPerson)]);return E.ok}async connectCodeRabbit(e,n){const i=this.ctx.env.CODERABBIT_API_KEY;const s=typeof i===
"string"&&i!=="";const c=st(this.ctx.env);const a=this.rerun("coderabbit",e,n);const o=e[0].split("/")[0].toLowerCase();const r=m(e[0].split("/")[0]);if(e.some(
w=>w.split("/")[0].toLowerCase()!==o))return this.failing("INTEGRATION_ACCOUNTS_DIFFER",t.differentAccountsWhat,t.notAdminWhy);const l=await this.connections(a);
if(typeof l==="number")return l;const h=l.conns.filter(w=>w.bot==="coderabbit"&&w.githubAccount.toLowerCase()===o);const b=h.find(w=>w.state!=="ended")??h[0];this.
existing=n||b!==void 0;const p=this.ctx.now().getTime()+14*24*60*60*1e3;const N=b===void 0||b.state==="ended"||n||b.accessEndsAtMs!==null&&b.accessEndsAtMs<=p;if(N&&
!s)return this.failing("CODERABBIT_KEY_NEEDED",t.keyNeededWhat,t.keyNeededWhy);let R={kind:"create"};let g=[];let f=false;let W=false;let k=null;if(s){const w=q(
this.deps.fetch,c,i,l.setup);const y=await w.me();const O=y.kind==="ok"?it(y.value):null;if(O!==o){if(N){const _=y.kind==="refused"&&M(y.status)?t.coderabbitDenied(
y.status,F.codeRabbitIntegration,true):`${O===null?t.keyAccountWhyUnknown:t.keyAccountWhyOther(m(O),r)} ${t.keyAccountHow}`;return this.failing("CODERABBIT_KEY_\
ACCOUNT",t.keyAccountWhat(r),_,t.keyAccountFix(r),[a])}}else{W=true;const _=await w.find();if(_.kind!=="ok")k=_;if(_.kind==="ok"){f=true;g=_.value;R=ot(_.value,
o,b?.id??null);if(R.kind==="blocked"&&N)return this.notOurs(R,r,a,null)}else if(N){const I=_.kind==="no-answer"?t.coderabbitBeforeNoAnswer:M(_.status)?t.coderabbitDenied(
_.status,F.codeRabbitIntegration,false):t.coderabbitBeforeRefused(_.status);return this.failing("CODERABBIT_FAILED",t.coderabbitFailedWhat,I,t.stepFailedFix,[a])}}}
const H=[...new Set([...b?.repositories.map(w=>w.repository)??[],...e])];if(!await this.notice("coderabbit",H,l.setup.coderabbit.sharedNotice))return E.ok;const d=await this.
connectCall("coderabbit",e,n);if(typeof d==="number")return d;const P=e.join(", ");const U=this.undoCommands(d.conn,e);const tt=f&&d.conn.githubAccount.toLowerCase()!==
o;const v=f?ot(g,o,d.conn.id):R;const pt=d.token!==null&&f&&v.kind==="blocked";const j=d.token!==null&&s&&!f;const et=d.token!==null&&(d.setup.coderabbit.serverName!==
l.setup.coderabbit.serverName||d.setup.mcpUrl!==l.setup.mcpUrl);if(tt||et||pt||j){const w=d.status==="created";const y=w?await this.undo(d.conn.id):false;const O=w&&
!y;const _=w?y?t.stepFailedUndone:t.notUndone:d.status==="renewed"?t.stepFailedRenew:null;const I=(...B)=>B.filter($=>$!==null).join(" ");const L=this.rerun("co\
derabbit",e,n||d.status==="renewed");if(tt){const B=m(d.conn.githubAccount.toLowerCase());return this.failing("CODERABBIT_KEY_ACCOUNT",t.keyAccountWhat(B),I(t.keyMovedWhy(
r,B),_),O?t.endFix:void 0,O?U:[])}const D=O?[...U,L]:[L];if(et)return this.failing("INTEGRATION_STEP_FAILED",t.stepFailedWhat(t.stepCodeRabbit),I(t.serverChangedWhy,
_),O?t.endThenRunFix:t.stepFailedFix,D);if(j&&k!==null){const B=k.kind==="no-answer"?t.coderabbitNoAnswerRenew:t.coderabbitRefusedWhy(k.status);const $=k.kind===
"refused"&&M(k.status)?t.coderabbitDeniedTodo(k.status,F.codeRabbitIntegration,false):null;return this.failing("CODERABBIT_FAILED",t.coderabbitFailedWhat,I(B,_,
$),O?t.endThenRunFix:t.stepFailedFix,D)}if(j)return this.failing("CODERABBIT_KEY_ACCOUNT",t.keyAccountWhat(r),I(t.keyAccountWhyUnknown,t.keyAccountHow,_),O?t.endThenRunFix:
t.keyAccountFix(r),D);return this.notOurs(v,r,L,_,O?U:[])}if(d.token!==null){if(!s)return this.stepFailed(t.stepCodeRabbit,d.status,d.status==="created"&&await this.
undo(d.conn.id),this.rerun("coderabbit",e,d.status==="renewed"),t.keyNeededHow,false,U);const w=q(this.deps.fetch,c,i,d.setup);const y=await w.save(d.token,v.kind===
"replace"?{id:v.id,updatedAt:v.updatedAt}:null,{account:o,connectionId:d.conn.id});if(y.kind!=="ok"){const O=d.status==="created";const _=O?await this.undo(d.conn.
id):false;const I=O&&!_;const L=[y.kind==="no-answer"?O?t.coderabbitNoAnswerNew:t.coderabbitNoAnswerRenew:t.coderabbitRefusedWhy(y.status),O?_?t.stepFailedUndone:
t.notUndone:d.status==="renewed"?t.stepFailedRenew:null,y.kind==="refused"&&M(y.status)?t.coderabbitDeniedTodo(y.status,F.codeRabbitIntegration,false):null];const D=this.
rerun("coderabbit",e,d.status==="renewed");return this.failing("CODERABBIT_FAILED",t.coderabbitFailedWhat,L.filter(B=>B!==null).join(" "),I?t.endThenRunFix:t.stepFailedFix,
I?[...U,D]:[D])}C(this.ctx,A(y.value==="created"?t.coderabbitCreated:t.coderabbitUpdated))}const G=t.botName("coderabbit");C(this.ctx,["",...A(d.status==="creat\
ed"?t.connected(G,P):d.status==="renewed"?t.renewed(G):d.status==="repository_added"?t.repositoryAdded(d.added.join(", ")):t.alreadyConnected(G)),...d.status===
"created"||d.status==="already_connected"?this.steps(d.setup.coderabbit.stepsForPerson):[],...d.status==="repository_added"||d.status==="renewed"?d.added.flatMap(
w=>["",...A(t.addedScopeStep(w))]):[]]);if((d.status==="already_connected"||d.status==="repository_added")&&d.token===null){const w=this.rerun("coderabbit",e,true);
if(!f){const y=W?t.coderabbitNotCheckedList:s?t.coderabbitNotCheckedKey(r):t.coderabbitNotChecked;C(this.ctx,["",...A(y),`    ${m(w)}`])}else if(!g.some(y=>y.mark!==
null&&y.mark.account===o&&y.mark.connectionId===d.conn.id.toLowerCase())){const y=v.kind==="blocked"?v:null;if(y?.unmarked)C(this.ctx,["",...A(t.coderabbitCannotTell)]);else if(y===
null)return this.failing("CODERABBIT_FAILED",t.coderabbitMissingWhat,d.status==="repository_added"?t.coderabbitMissingWhyAdded:t.coderabbitMissingWhy,t.stepFailedFix,
[w]);else if(y.earlier.length>0)return this.failing("CODERABBIT_FAILED",t.coderabbitMissingWhat,t.coderabbitEarlierWhy(y.earlier.join(", "),F.codeRabbitIntegration),
t.coderabbitEarlierFix,[w]);else C(this.ctx,["",...A(t.coderabbitNoneForOwner(r,y.elsewhere.map(O=>m(O)).join(", "),F.codeRabbitIntegration))])}}return E.ok}steps(e){
return e.length===0?[]:["",...x(t.stepsLead,2),...e.flatMap((n,i)=>x(t.step(i+1,m(n)),4))]}async check(e){const n=await this.connections(this.cmd(t.accountCommands.
check(e)),e);if(typeof n==="number")return n;const i=n.conns.find(g=>g.bot==="copilot"&&g.repositories.some(f=>f.repository.toLowerCase()===e.toLowerCase()));if(i===
void 0)return T(this.ctx,E.failure,"INTEGRATION_NOT_CONNECTED",t.notConnectedWhat(e),null,t.againFix,[this.rerun("copilot",[e],false)]);const s=this.gh();const c=await V(
s);if(c.kind!=="ok")return T(this.ctx,E.failure,"GH_UNAVAILABLE",c.kind==="missing"?t.ghMissingWhat:t.ghOldWhat(c.version),t.ghOldWhy,t.ghUpgradeFix,[this.cmd(t.
accountCommands.check(e))]);const a=await z(s,e);if(a===null)return T(this.ctx,E.failure,"GH_NO_ADMIN_ACCOUNT",t.ghNoAdminWhat(e),t.ghNoAdminWhy,t.ghNoAdminFix,
[this.cmd(t.accountCommands.check(e))]);const o=n.setup.copilot;const r=i.state==="waiting"||i.state==="working";if(!r)C(this.ctx,this.stateText(i,this.ctx.now().
getTime()).flatMap(A));const l=await ct(s,a,e);const h=l==="unknown"?null:l!==null&&Q(X(l,["mcpServers","vibecommit"]),X(o.configBlock,["mcpServers","vibecommit"]));
const b=await Y(s,a,e,o.secretName);const p=await Rt(s,a,e,o.skill);const N=[...A(h===null?t.checkBlockUnknown:h?t.checkFound:t.checkMissing),...A(b===true?t.secretPresent(
o.secretName):b===false?t.checkSecretMissing(o.secretName):t.checkSecretUnknown(o.secretName)),...A(p===null?t.checkSkillUnknown:p?t.skillPresent:t.skillMissing)];
C(this.ctx,N);const R=r&&h===true&&b===true&&p===true;if(h===false)C(this.ctx,["",...x(t.blockLead(m(o.settingsPage)),2),...JSON.stringify(o.configBlock,null,2).
split("\n").map(g=>`    ${m(g)}`)]);return R?E.ok:E.failure}lostChange(e,n){if(e.kind!=="unreachable"&&e.kind!=="failed")return S(this.ctx,e,n,true);return T(this.
ctx,E.failure,e.kind==="unreachable"?"RECORD_SERVICE_UNREACHABLE":"RECORD_SERVICE_ERROR",e.kind==="unreachable"?t.lostUnreachableWhat:t.lostFailedWhat,t.lostWhy,
t.seeWhatIsLeft,[this.cmd(t.accountCommands.list)])}async disconnect(e,n){const i=this.cmd(t.accountCommands.disconnect(e,n));const s=await this.connections(i);
if(typeof s==="number")return s;const c=s.conns.filter(f=>f.bot===e);const a=e==="coderabbit"?c:c.filter(f=>f.state!=="ended");const o=a.filter(f=>f.repositories.
some(W=>n!==null&&W.repository.toLowerCase()===n.toLowerCase()));if(e==="coderabbit"&&n!==null&&o.length>1){return T(this.ctx,E.failure,"INTEGRATION_NOT_CONNECT\
ED",t.severalWhat(n),t.severalWhy(o.map(f=>`${m(f.githubAccount)} (connection ${f.id})`).join(", "),F.codeRabbitIntegration))}const r=n===null?c.length===1?a[0]:
void 0:o[0];if(r===void 0){const f=e==="coderabbit"&&n!==null&&c.some(d=>d.state!=="ended"&&d.githubAccount.toLowerCase()===n.split("/")[0].toLowerCase());const W=e===
"copilot"?s.setup.copilot.leftByHand:f?s.setup.coderabbit.leftAfterDisconnect:s.setup.coderabbit.leftByHand;const k=n===null&&c.length>1;const H=k?T(this.ctx,E.
failure,"INTEGRATION_NOT_CONNECTED",t.moreThanOneWhat(c.map(d=>m(d.githubAccount)).join(", ")),t.moreThanOneWhy):T(this.ctx,E.failure,"INTEGRATION_NOT_CONNECTED",
n===null?t.noConnectionWhat:t.notConnectedWhat(n),null);if(W.length>0&&!k)C(this.ctx,["",...x(t.checkByHandLead,2),...W.flatMap((d,P)=>x(t.step(P+1,m(d)),4))]);
return H}const l=await this.request("/review-connections/disconnect",{connection_id:r.id,...n===null?{}:{repository:n}});if(l.kind==="refused"){return l.error===
"not_allowed"||l.error==="not_found"||l.error==="repository_not_on_connection"?T(this.ctx,E.failure,"INTEGRATION_NOT_CONNECTED",n===null?t.noConnectionWhat:t.notConnectedWhat(
n),l.error==="not_allowed"?t.notAllowedWhy:null):this.refused(l,i)}if(l.kind!=="ok")return this.lostChange(l,i);const h=l.doc.status;const b=dt(l.doc.connection);
const p=Z(l.doc.setup);if(b===null||p===null||h!=="disconnected"&&h!=="already_ended"&&h!=="repository_removed")return this.lostChange({kind:"failed"},i);const N=h===
"disconnected"||h==="already_ended";const R=t.botName(e);C(this.ctx,["",...A(h==="repository_removed"?t.repositoryRemoved(n??""):h==="already_ended"?t.alreadyEnded:
t.disconnected(R,[...r.repositories.map(f=>f.repository),...r.hidden===0?[]:[t.hiddenRepositories(r.hidden)]].join(", "))),...e==="coderabbit"?A(t.changedAccount(
m(r.githubAccount))):[]]);const g=[];if(e==="copilot"&&N){const f=r.repositories[0];const W=h==="disconnected"&&f!==void 0&&f.access!=="left_organization"&&f.access!==
"not_covered";g.push(...W?await this.cleanUpCopilot(f.repository,p):p.copilot.leftByHand)}if(e==="coderabbit"&&N)g.push(...await this.cleanUpCodeRabbit(p,r.githubAccount,
r.id));if(g.length>0)C(this.ctx,["",...x(t.leftLead,2),...g.flatMap((f,W)=>x(t.step(W+1,m(f)),4))]);return E.ok}async cleanUpCopilot(e,n){const i=this.gh();const s=(await V(
i)).kind==="ok"?await z(i,e):null;if(s===null)return[t.cleanUpByHand(n.copilot.secretName),t.cleanUpPastedBlockMaybe];const c=await ct(i,s,e);const a=c==="unkno\
wn"?[t.cleanUpPastedBlockMaybe]:c===null||X(c,["mcpServers","vibecommit"])===void 0?[]:[t.cleanUpPastedBlock];if(await rt(i,s,e,n.copilot.secretName))C(this.ctx,
A(t.secretDeleted(n.copilot.secretName)));else if(await Y(i,s,e,n.copilot.secretName)!==false)a.unshift(t.cleanUpSecretByHand(n.copilot.secretName));const o=await at(
i,s,e,n.copilot.skill,"remove");if(o.kind==="opened"){C(this.ctx,A(t.skillRemovalOpened(o.url)));a.unshift(t.cleanUpMergeRemoval(o.url))}else if(o.kind==="faile\
d"||o.kind==="markers"||o.kind==="branch-busy")a.unshift(o.kind==="markers"?t.skillMarkersWhy(n.copilot.skill.path):o.kind==="branch-busy"?t.skillBranchBusyAfterDisconnect(
lt):t.cleanUpSkillByHand);else if(o.kind==="open"||o.kind==="open-other-way")a.unshift(t.cleanUpOpenSkillPr(o.url));else{const r=await Nt(i,s,e);if(r!==null&&r!==
"unknown")a.unshift(t.cleanUpOpenSkillPr(r.url))}return a}async cleanUpCodeRabbit(e,n,i){const s=this.ctx.env.CODERABBIT_API_KEY;const c=st(this.ctx.env);const a=[
...e.coderabbit.leftAfterDisconnect];if(typeof s!=="string"||s==="")return[...e.coderabbit.leftByHand];const o=q(this.deps.fetch,c,s,e);const r=n.toLowerCase();
const l=await o.me();if((l.kind==="ok"?it(l.value):null)!==r)return[t.disconnectKeyAccount(m(n)),...e.coderabbit.leftByHand];const h=await o.find();if(h.kind!==
"ok")return[...e.coderabbit.leftByHand];if(h.value.length===0)return a;const b=h.value.filter(N=>N.mark!==null&&N.mark.account===r&&N.mark.connectionId===i.toLowerCase());
if(b.length===0){const N=h.value.flatMap(k=>k.mark===null?[]:[k.mark]);const R=[...new Set(N.filter(k=>k.account!==r).map(k=>k.account))].map(k=>m(k)).join(", ");
const g=[...new Set(N.filter(k=>k.account===r).map(k=>k.connectionId))].join(", ");const f=h.value.some(k=>k.mark===null);const W=R===""?[]:[t.disconnectMarkedElsewhere(
R)];if(g!=="")return[t.disconnectEarlier(g,F.codeRabbitIntegration),...W,...f?[t.disconnectNotMarkedAlso]:[]];if(f)return[...W,W.length>0?t.disconnectNotMarkedAlso:
t.disconnectNotMarked,...e.coderabbit.leftByHand];return[...W,...a]}const p=b.length===1?await o.remove(b[0].id):null;if(p?.kind==="ok"){C(this.ctx,A(t.coderabbitDeleted));
return a}return[...e.coderabbit.leftByHand]}}function X(u,e){let n=u;for(const i of e){if(n===null||typeof n!=="object")return void 0;n=n[i]}return n}function Q(u,e){
if(u===void 0||e===void 0)return false;if(Array.isArray(u)||Array.isArray(e))return Array.isArray(u)&&Array.isArray(e)&&u.length===e.length&&u.every((n,i)=>Q(n,
e[i]));if(u!==null&&e!==null&&typeof u==="object"&&typeof e==="object"){const[n,i]=[Object.keys(u),Object.keys(e)];return n.length===i.length&&n.every(s=>s in e&&
Q(u[s],e[s]))}return u===e}export{Xt as integrations};
