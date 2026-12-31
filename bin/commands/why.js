import{readFileSync as Z,statSync as ee}from"node:fs";import{join as ne,resolve as te}from"node:path";import{DIALECTS as re}from"../agents/registry.js";import{envValue as L}from"../agents/evidence.js";
import{COMMANDS as F,SIGNIN as A,WHY as t}from"../copy/index.js";import{rerunLine as oe}from"../args.js";import{renderVerbHelp as ie}from"../verb_help.js";import{
EXIT as d}from"../exit.js";import{diffOfFile as se,gitProbe as j,isShallowClone as ue,resolveRepoSlug as ae}from"../git.js";import{emitJson as U}from"../json.js";
import{asksForSecretPath as le}from"../mcp/scrub_call.js";import{mcpUrl as de}from"../oauth/discovery.js";import{terminalSafe as h}from"../printable.js";import{
readWithSession as ce}from"../oauth/signin.js";import{resolveProjectKey as fe}from"../project.js";import{WRAP_COLUMNS as he,paint as M,wrap as E}from"../term.js";
import{notAGitRepoBlock as me,writeFailure as z,writeLines as P}from"./context.js";import{localAnswerLines as pe,tellAboutCommits as _e}from"./why_local.js";import{
channelCommand as ye,installChannel as be,readSignInCommandFor as x}from"../install.js";const Ee=15e3;const Se=7;const ge=1e3;const Ce=1e7;const S=2;const p=4;function Re(e){
const n=e.filter(u=>!u.startsWith("-"));if(n.length!==1)return null;const i=n[0];const r=i.lastIndexOf(":");if(r<=0||r===i.length-1)return null;const o=/^([0-9]{1,8})(?:-([0-9]{1,8}))?$/.
exec(i.slice(r+1));if(o===null)return null;const s=Number.parseInt(o[1],10);const a=o[2]===void 0?s:Number.parseInt(o[2],10);if(s<1||a<s||a>Ce)return null;return{
file:i.slice(0,r),start:s,end:a}}function Ae(e){const n=[];for(const i of e.split("\n")){const r=/^@@ -([0-9]+)(?:,([0-9]+))? \+([0-9]+)(?:,([0-9]+))? @@/.exec(
i);if(r===null)continue;n.push({oldStart:Number(r[1]),oldCount:r[2]===void 0?1:Number(r[2]),newStart:Number(r[3]),newCount:r[4]===void 0?1:Number(r[4])})}return n}
function Ie(e,n,i){let r=null;let o=null;for(let s=n;s<=i;s++){let a=0;let u=false;for(const l of e){if(l.newCount>0&&s>=l.newStart&&s<l.newStart+l.newCount){u=
true;break}const R=l.newCount===0?l.newStart<s:l.newStart+l.newCount-1<s;if(R)a+=l.oldCount-l.newCount}if(u)continue;const c=s+a;if(r===null)r=c;o=c}return r===
null||o===null?null:{start:r,end:o}}function Oe(e){if(e.length===0)return 0;let n=0;for(let i=e.indexOf("\n");i!==-1;i=e.indexOf("\n",i+1))n++;return e.endsWith(
"\n")?n:n+1}function Ne(e,n,i){if(ee(te(n,i.file),{throwIfNoEntry:false})?.isDirectory()===true)return{kind:"unreadable"};const r=j(n,["--literal-pathspecs","ls\
-files","-z","--full-name","--error-unmatch","--",i.file]);const o=r===null?[]:r.split("\0").filter(O=>O!=="");if(o.length!==1)return{kind:"unreadable"};const s=o[0];
const a=se(e,s);if(a===null)return{kind:"unreadable"};const u=Ae(a);let c="head";let l={start:i.start,end:i.end};if(u.length>0){let O;try{O=Z(ne(e,s),"utf8")}catch{
return{kind:"unreadable"}}if(i.end>Oe(O))return{kind:"unreadable"};const T=Ie(u,i.start,i.end);if(T===null)return{kind:"uncommitted",path:s};c="working_tree";l=
T}const R=j(e,["-c","log.showSignature=false","log","--no-color","--no-patch","--format=%H","-L",`${l.start},${l.end}:${s}`,"HEAD"]);if(R===null)return{kind:"un\
readable"};const D=R.split("\n").filter(O=>/^[0-9a-f]{40}$/.test(O));if(D.length===0)return{kind:"unreadable"};return{kind:"commits",path:s,side:c,head:l,commits:D}}
const ke=/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;const X=["CURSOR_AGENT","CURSOR_INVOKED_AS","CURSOR_CONVERSATION_ID"];const we=[
"CLAUDE_CODE_SESSION_ID","CODEX_SESSION_ID","CODEX_THREAD_ID",...X];function We(e,n,i){if(X.some(u=>L(e,u)!==null))return{};const r=L(e,"CLAUDE_CODE_SESSION_ID");
const o=L(e,"CODEX_SESSION_ID");if(r!==null&&o!==null)return{};const s=r??o;if(s!==null)return ke.test(s)?{caller_session:s}:{};const a=we.some(u=>L(e,u)!==null)||
re.some(u=>u.markedInEnv(e));return n&&i&&!a?{caller:"terminal"}:{}}function $(e){return e.history.length===0&&e.contributions.length===0&&e.contributionsMore===
0&&e.contributionsCut===0}const q=Object.freeze({skew:true});function De(e){return e===q}const b=e=>typeof e==="object"&&e!==null&&!Array.isArray(e);const g=e=>typeof e===
"number"&&Number.isInteger(e)&&e>=0;const f=e=>typeof e==="string";const I=e=>e===null?null:f(e)?e:void 0;const B=e=>Array.isArray(e)&&e.every(f)?e:null;class V{skew;constructor(n){
this.skew=n}}const m=()=>{throw new V(false)};const Te=()=>{throw new V(true)};const Le=new Set(["served","pending","erased","unavailable"]);function Fe(e){if(!b(
e)||!g(e.turn)||!f(e.status))return m();if(!Le.has(e.status))return Te();const n=I(e.text);if(n===void 0)return m();return{turn:e.turn,status:e.status,text:n,beforeCommitTurn:e.
before_commit_turn===true}}function Me(e){if(!b(e)||!f(e.sha)||!f(e.found_via)||!f(e.cite))return m();let n=null;if(e.pull_request!==void 0){const u=e.pull_request;
if(!b(u)||!g(u.number))return m();const c=I(u.title);const l=u.label===void 0?null:I(u.label);if(c===void 0||l===void 0)return m();n={number:u.number,title:c,label:l}}
const i=e.conversation;if(!b(i)||!f(i.agent))return m();const r=I(i.label);const o=I(i.captured_by);if(r===void 0||o===void 0)return m();const s=I(e.turns);if(s===
void 0)return m();if(e.commit_turn!==null&&!g(e.commit_turn))return m();if(typeof e.commit_turn_pending!=="boolean")return m();const a=B(e.later_changed_by);if(a===
null||!Array.isArray(e.asks))return m();return{sha:e.sha,foundVia:e.found_via,pullRequest:n,conversation:{label:r,capturedBy:o,agent:i.agent},turns:s,commitTurn:e.
commit_turn,commitTurnPending:e.commit_turn_pending,laterChangedBy:a,asks:e.asks.map(Fe),cite:e.cite}}function Pe(e){if(!b(e)||!f(e.sha)||!f(e.cite)||!b(e.conversation)||
!f(e.conversation.agent)||!b(e.contribution))return null;const n=e.contribution;if(!f(n.tier)||!f(n.role)||!f(n.evidence))return null;const i=I(e.conversation.captured_by);
if(i===void 0)return null;return{sha:e.sha,conversation:{capturedBy:i,agent:e.conversation.agent},cite:e.cite,tier:n.tier,role:n.role,evidence:n.evidence,hops:g(
n.hops)?n.hops:0,foundSha:f(n.found_sha)?n.found_sha:null}}function xe(e){if(!b(e)||!g(e.unprocessed))return m();const n=B(e.no_capture);const i=B(e.pull_requests);
const r=B(e.notes);if(n===null||i===null||r===null||!Array.isArray(e.unresolved))return m();const o=e.unresolved.map(l=>b(l)&&f(l.sha)&&f(l.from)?{sha:l.sha,from:l.
from}:m());const s=I(e.squash_hop);const a=I(e.recording_since);if(s===void 0||a===void 0)return m();if(e.no_capture_more!==void 0&&!g(e.no_capture_more))return m();
if(e.uncommitted!==void 0&&!f(e.uncommitted))return m();const u=e.your_sessions_excluded;if(!b(u)||!g(u.count)||!f(u.reason)||u.fix!==void 0&&!f(u.fix))return m();
const c=e.turns;if(!b(c)||!g(c.pending)||!g(c.erased)||!g(c.unavailable))return m();return{uncommitted:e.uncommitted??null,unprocessed:e.unprocessed,noCapture:n,
noCaptureMore:e.no_capture_more??0,unresolved:o,squashHop:s,recordingSince:a,pullRequests:i,excluded:{count:u.count,reason:u.reason,fix:u.fix??null},turns:{pending:c.
pending,erased:c.erased,unavailable:c.unavailable},notes:r}}function Be(e){if(!b(e)||!f(e.schema_version)||!f(e.state))return null;if(e.schema_version!=="1"||e.
state!=="history")return q;try{const n=I(e.read_id);if(n===void 0||!f(e.notice)||!Array.isArray(e.history))return m();const i=e.next;if(!b(i)||i.action!=="done"&&
i.action!=="continue"&&i.action!=="send_rest")return m();return{readId:n,notice:e.notice,history:e.history.map(Me),coverage:xe(e.coverage),more:i.action!=="done",
contributions:Array.isArray(e.contributions)?e.contributions.flatMap(r=>{const o=Pe(r);return o===null?[]:[o]}):[],contributionsMore:g(e.contributions_more)?e.contributions_more:
0,contributionsCut:g(e.contributions_cut)?e.contributions_cut:0}}catch(n){if(n instanceof V)return n.skew?q:null;throw n}}function He(e){if(!b(e)||!f(e.error))return null;
return{error:e.error,retryAfterSeconds:g(e.retry_after_seconds)?e.retry_after_seconds:null}}function _(e,n,i,r,o){return{code:e,what:n,why:[i],fixLabel:r,fixes:[
o]}}function y(e,n,i,r){z(e,{kind:"bad",...i,fixes:i.fixes.map(o=>ye(e.env,e.selfPath,o))},n?"why":null);return r}const k=e=>h(e).slice(0,Se);function C(e,n,i=n){
const r=he-Math.max(n,i);const o=e.split(/\s+/).flatMap(s=>{const a=[...s];if(a.length<=r)return[s];const u=[];for(let c=0;c<a.length;c+=r)u.push(a.slice(c,c+r).
join(""));return u});return E(o.join(" "),n,i)}function G(e,n,i,r){const o=i+[...e].length+2;const s=C(n,o,r);if(s.length>0)s[0]=`${" ".repeat(i)}${e}  ${s[0].slice(
o)}`;return s}function Ue(e,n){return`${e}:${n.start}${n.end===n.start?"":`-${n.end}`}`}function $e(e,n){const i=G(k(n.sha),h(n.foundVia),S,p);if(n.conversation.
label!==null){i.push(...C(h(n.conversation.label),p));if(n.commitTurnPending)i.push(...E(t.onlyTheTitle,p))}else i.push(...E(t.untitled,p));const r=[];if(n.conversation.
capturedBy!==null)r.push(h(n.conversation.capturedBy));r.push(h(n.conversation.agent));if(n.turns!==null)r.push(t.turns(h(n.turns)));if(n.commitTurnPending){if(n.
conversation.label===null)r.push(t.committingTurnPending)}else if(n.commitTurn!==null)r.push(t.committedIn(String(n.commitTurn)));i.push(...C(r.join(" \xB7 "),p));
if(n.pullRequest!==null){const o=[t.pullRequest(String(n.pullRequest.number))];if(n.pullRequest.title!==null)o[0]+=` ${h(n.pullRequest.title)}`;if(n.pullRequest.
label!==null)o.push(h(n.pullRequest.label));i.push(...C(o.join(" \xB7 "),p))}if(n.commitTurnPending&&n.asks.some(o=>o.beforeCommitTurn))i.push(...E(t.askedBefore,
p));for(const o of n.asks){const s=t.turnLabel(String(o.turn));const a=o.status==="served"&&o.text!==null?`> ${h(o.text)}`:o.status==="erased"?t.askErased:o.status===
"unavailable"?t.askUnavailable:t.askPending;i.push(...G(s,a,p,p+s.length+4).map(u=>M(e.colour,"muted",u)))}if(n.laterChangedBy.length>0)i.push(...E(t.laterChangedBy(
n.laterChangedBy.map(k).join(", ")),p));i.push(...C(`${t.citeLabel} ${h(n.cite)}`,p,p+2));return i}function qe(e){const n=h(t.contributionTier(e.role,e.tier,e.hops));
const i=G(k(e.sha),n,S,p);const r=[e.conversation.capturedBy===null?null:h(e.conversation.capturedBy),h(e.conversation.agent)].filter(o=>o!==null);i.push(...C(r.
join(" \xB7 "),p));if(e.foundSha!==null&&e.foundSha!==e.sha)i.push(...C(t.contributionFoundAt(k(e.foundSha)),p));i.push(...C(h(e.evidence),p));i.push(...C(`${t.
citeLabel} ${h(e.cite)}`,p,p+2));return i}function Ve(e,n,i){const r=[];const o=(s,a=false)=>{for(const u of C(s,p))r.push(a?M(e.colour,"muted",u):u)};if(n.noCapture.
length>0){const s=n.noCapture.map(k).join(", ");o(n.noCaptureMore>0?t.noCaptureMore(s,String(n.noCaptureMore)):t.noCapture(s))}for(const s of n.unresolved)o(t.unresolved(
k(s.sha),k(s.from)));if(n.turns.pending>0)o(t.turnsPending(n.turns.pending));if(n.turns.erased>0)o(t.turnsErased(n.turns.erased));if(n.turns.unavailable>0)o(t.turnsUnavailable(
n.turns.unavailable));if(n.unprocessed>0)o(t.unprocessed(n.unprocessed));for(const s of i)o(s);if(n.excluded.count>0){o(t.excluded(n.excluded.count,h(n.excluded.
reason)));if(n.excluded.fix!==null)o(h(n.excluded.fix),true)}for(const s of[n.uncommitted,n.squashHop,n.recordingSince,...n.pullRequests])if(s!==null)o(h(s));for(const s of n.
notes)o(h(s),true);return r.length===0?[]:["",...E(t.coverageHeading,S),...r]}function Ge(e,n,i,r){const o=[...C(h(n.notice),S).map(s=>M(e.colour,"muted",s)),""];
if(n.history.length===0)o.push(...E(t.noHistory,S));else{o.push(...C(i,S));for(const s of n.history)o.push("",...$e(e,s))}if(n.contributions.length>0||n.contributionsMore>
0||n.contributionsCut>0){o.push("",...C(t.contributionsHeading,S));for(const s of n.contributions)o.push("",...qe(s));if(n.contributionsMore>0)o.push("",...E(t.
contributionsMore(n.contributionsMore),S));if(n.contributionsCut>0)o.push("",...E(t.contributionsCut,S))}o.push(...Ve(e,n.coverage,r));if(n.more)o.push("",...E(
t.moreHistory,S));if(n.readId!==null)o.push("",M(e.colour,"muted",`  ${t.readMarker(h(n.readId))}`));P(e.stdout,o);return $(n)?d.empty:d.ok}function Ye(e,n,i,r){
switch(i.kind){case"no-session":return y(e,n,_("NOT_SIGNED_IN",t.signedOutWhat,t.signedOutWhy,t.signedOutFix,x(e.env,e.selfPath)),d.notConnected);case"expired":
return y(e,n,_("SIGNIN_ENDED",A.expiredWhat,A.expiredWhy,A.expiredFix,x(e.env,e.selfPath)),d.notConnected);case"busy":return y(e,n,_("SIGNIN_BUSY",A.busyWhat,A.
busyWhy,A.busyFix,r),d.failure);case"unreachable":return y(e,n,_("RECORD_SERVICE_UNREACHABLE",t.unreachableWhat,t.unreachableWhy,t.readFix,r),d.failure);case"ma\
lformed":case"ok":return y(e,n,_("RECORD_ANSWER_UNREADABLE",t.malformedWhat,t.malformedWhy,t.readFix,r),d.failure)}}function v(e,n){return y(e,n,be(e.env,e.selfPath).
kind==="plugin"?_("CLIENT_TOO_OLD",t.skewWhat,t.skewWhy,t.skewFix,F.pluginInstall):_("CLIENT_TOO_OLD",t.skewWhat,t.skewWhy,t.skewFixNpm,F.npmUpdate),d.failure)}
function je(e,n,i,r){const o=He(i);switch(o?.error){case"rate_limited":return y(e,n,_("RECORD_RATE_LIMITED",t.rateLimitedWhat,o.retryAfterSeconds===null?t.rateLimitedWhyUnknown:
t.rateLimitedWhy(o.retryAfterSeconds),t.rateLimitedFix,r),d.failure);case"missing_org_context":return y(e,n,_("NOT_SIGNED_IN",t.signedOutWhat,t.signedOutWhy,t.signedOutFix,
x(e.env,e.selfPath)),d.notConnected);case"tool_retired":return v(e,n);default:return y(e,n,_("RECORD_SERVICE_ERROR",t.serverErrorWhat,t.serverErrorWhy,t.readFix,
r),d.failure)}}async function hn(e,n,i={}){if(n.includes("--help")||n.includes("-h")){const W="why";P(e.stdout,ie(W));return d.ok}const r=n.includes("--json");const o=Re(
n);if(o===null){return y(e,r,_("WHY_NEEDS_FILE_AND_LINE",t.usageWhat,t.usageWhy,t.usageFix,F.why),d.usage)}const s=oe("why",n,F.whyShape);const a=fe(e.cwd);if(a===
null){z(e,me(e),r?"why":null);return d.failure}if(ue(a)){return y(e,r,_("SHALLOW_CLONE",t.shallowWhat,t.shallowWhy,t.shallowFix,t.shallowFixCommand),d.failure)}
const u=Ne(a,e.cwd,o);if(u.kind==="unreadable"){return y(e,r,_("LINE_HISTORY_FAILED",t.historyWhat,t.historyWhy,t.historyFix,s),d.failure)}const c={start:o.start,
end:o.end};if(u.kind==="uncommitted"){if(r)U(e.stdout,"why","uncommitted",{target:{path:u.path,lines:c,side:"working_tree"},page:null});else P(e.stdout,[...E(t.
uncommittedWhat,S),...E(t.uncommittedFix,S)]);return d.empty}if(le("explain_code",{path:u.path})){if(r)U(e.stdout,"why","secret_path",{target:{path:null,lines:c,
side:u.side},page:null});else P(e.stdout,E(t.secretPath,S));return d.empty}const l=de(e.env);if(l===null){return y(e,r,_("SIGNIN_SERVICE_NOT_FOUND",A.noServerWhat,
A.noServerRefusedWhy,A.noServerRefusedFix,A.noServerRefusedCommand),d.failure)}const R=u.commits.slice(0,ge);const D=e.stdout.isTTY===true;const O={repo:ae(a),path:u.
path,side:u.side,commits:R,rev:"HEAD",...We(e.env,e.stdinIsTty,D)};const T=await _e(e,a,O.repo,R);const K=i.read??ce;const N=await K(l,"explain_code",O,{home:e.
home,fetch,nowMs:()=>e.now().getTime(),read:{fetch,timeoutMs:Ee}});switch(N.kind){case"not-authorized":return Ye(e,r,N.authorized,s);case"unauthorized":return y(
e,r,_("NOT_SIGNED_IN",t.signedOutWhat,t.signedOutWhy,t.signedOutFix,x(e.env,e.selfPath)),d.notConnected);case"unreachable":return y(e,r,_("RECORD_SERVICE_UNREAC\
HABLE",t.unreachableWhat,t.unreachableWhy,t.readFix,s),d.failure);case"rpc-error":return y(e,r,_("RECORD_SERVICE_ERROR",t.serverErrorWhat,t.serverErrorWhy,t.readFix,
s),d.failure);case"malformed":return y(e,r,_("RECORD_ANSWER_UNREADABLE",t.malformedWhat,t.malformedWhy,t.readFix,s),d.failure);case"ok":break}if(N.isError)return je(
e,r,N.document,s);const H=Be(N.document);if(H===null){return y(e,r,_("RECORD_ANSWER_UNREADABLE",t.malformedWhat,t.malformedWhy,t.readFix,s),d.failure)}if(De(H))
return v(e,r);const w=H;const Y=pe(e,N.document,T,a);const J=[...u.commits.length>R.length?[t.commitsCapped(R.length,u.commits.length)]:[],...Y.lines];if(r){const W=$(
w)?"empty":"history";U(e.stdout,"why",W,{target:{path:u.path,lines:c,side:u.side,head_lines:u.head,commits:u.commits.length,commits_asked:R.length},page:N.document});
return $(w)?d.empty:d.ok}const Q={...w.coverage,noCapture:w.coverage.noCapture.filter(W=>!Y.said.has(W))};return Ge(e,{...w,coverage:Q},t.heading(h(Ue(u.path,o))),
J)}export{ge as COMMITS_MAX,q as PAGE_VERSION_SKEW,We as callerArgs,De as isPageSkew,Ne as localHistory,Ie as mapToHead,He as parseExplainError,Be as parseExplainPage,
Ae as parseHunks,Re as parseTarget,hn as why};
