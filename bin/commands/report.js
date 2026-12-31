import{isShellSafeToken as x,rerunLine as z}from"../args.js";import{ABSENCE as W,ARGS as _,COMMANDS as N,ORG_ANSWER as J,REPORT as i,SIGNIN as p,WHY as a}from"../copy/index.js";
import{renderVerbHelp as K}from"../verb_help.js";import{EXIT as u}from"../exit.js";import{currentBranch as q,gitProbe as X,isReachable as Z,isShallowClone as Q,
resolveRepoSlug as ee,resolvesToCommit as B}from"../git.js";import{emitJson as y}from"../json.js";import{mcpUrl as re}from"../oauth/discovery.js";import{orgAnswers as ne,
orgHeadings as te,withOrg as oe}from"../oauth/org_answers.js";import{terminalSafe as G}from"../printable.js";import{readWithSession as se}from"../oauth/signin.js";
import{resolveProjectKey as ie}from"../project.js";import{renderErrorBlock as ue,wrap as C}from"../term.js";import{Writable as le}from"node:stream";import{notAGitRepoBlock as ae,
writeFailure as P,writeLines as D}from"./context.js";import{channelCommand as I,readSignInCommandFor as F}from"../install.js";const A=2;const fe=15e3;const ce=/^\d{4}-\d{2}-\d{2}$/;
function de(e){if(!ce.test(e))return false;const[r,s,o]=e.split("-").map(Number);const t=new Date(2e3,0,1,12);t.setFullYear(r,s-1,o);return t.getFullYear()===r&&
t.getMonth()===s-1&&t.getDate()===o}const L=e=>typeof e==="object"&&e!==null&&!Array.isArray(e);function v(e){return typeof e==="number"&&Number.isInteger(e)&&e>=
0?e:null}function j(e){if(e===null)return null;const r=v(e);return r===null?void 0:r}function he(e,r){if(!L(e))return null;const s=e.ref??r;if(typeof s!=="strin\
g"||s.trim()==="")return null;const o=v(e.edges_held);const t=j(e.exact_successors);if(o===null||t===void 0)return null;if(!Array.isArray(e.captured_shas))return null;
const l=e.captured_shas;if(!l.every(f=>typeof f==="string"&&f.trim()!==""))return null;if(!L(e.by_grade))return null;const n={};for(const[f,c]of Object.entries(
e.by_grade)){const R=v(c);if(R===null||!H.includes(f))return null;n[f]=R}if(!L(e.probable_line))return null;const d=j(e.probable_line.count);if(d===void 0)return null;
return{ref:s,edgesHeld:o,byGrade:n,capturedShas:l,exactSuccessors:t,probableCount:d}}const H=["derived","observed","declared"];const me={derived:i.gradeDerivedLabel,
observed:i.gradeObservedLabel,declared:i.gradeDeclaredLabel};function be(e){let r=null;let s=null;for(let o=0;o<e.length;o+=1){const t=e[o];if(t==="--since"||t===
"--ref"){const l=e[o+1];if(l===void 0||l.startsWith("-"))return{problem:"needs-value",flag:t};if(t==="--since")r=l;else s=l;o+=1}else if(t.startsWith("--since=")||
t.startsWith("--ref=")){const l=t.indexOf("=");const n=t.slice(l+1);if(n==="")return{problem:"needs-value",flag:t.slice(0,l)};if(t.startsWith("--since="))r=n;else
s=n}else if(!t.startsWith("-")){return{problem:"unrecognized",token:t}}}if(r!==null&&!de(r))return{problem:"bad-date",ref:s};return{since:r,ref:s}}function Re(e){
const r=new Date(e.getFullYear(),e.getMonth(),e.getDate()-6);const s=o=>String(o).padStart(2,"0");return`${r.getFullYear()}-${s(r.getMonth()+1)}-${s(r.getDate())}`}
function m(e,r,s,o,t){return{code:e,what:r,why:[s],fixLabel:o,fixes:[t]}}function h(e,r,s,o){P(e,{kind:"bad",...s,fixes:s.fixes.map(t=>I(e.env,e.selfPath,t))},r?
"report":null);return o}function M(e,r,s,o,t){const l=t.length>0?{kind:"warn",what:r,why:[s],fixLabel:o,fixes:t.map(d=>I(e.env,e.selfPath,d))}:{kind:"warn",what:r,
why:[s]};const n=[...ue(l,e.colour)];if(t.length===0)n.push("",...C(o,4));D(e.stdout,n);return u.empty}function ge(e,r,s,o){switch(s.kind){case"no-session":return h(
e,r,m("NOT_SIGNED_IN",a.signedOutWhat,a.signedOutWhy,a.signedOutFix,F(e.env,e.selfPath)),u.notConnected);case"expired":return h(e,r,m("SIGNIN_ENDED",p.expiredWhat,
p.expiredWhy,p.expiredFix,F(e.env,e.selfPath)),u.notConnected);case"busy":return h(e,r,m("SIGNIN_BUSY",p.busyWhat,p.busyWhy,p.busyFix,o),u.failure);case"unreach\
able":return h(e,r,m("RECORD_SERVICE_UNREACHABLE",a.unreachableWhat,a.unreachableWhy,a.readFix,o),u.failure);case"malformed":case"ok":return h(e,r,m("RECORD_ANS\
WER_UNREADABLE",a.malformedWhat,a.malformedWhy,a.readFix,o),u.failure)}}function $(e,r,s){const o=[...C(i.definition(G(e.ref)),A),"",...C(i.rate(String(r),String(
e.edgesHeld),G(e.ref),String(s)),A)];const t=H.filter(l=>(e.byGrade[l]??0)>0).map(l=>i.gradeCount(String(e.byGrade[l]),me[l]));if(t.length>0){o.push(...C(`${i.gradeMixIntro}\
 ${t.join(", ")}.`,A))}if(e.probableCount!==null&&e.probableCount>0){const l=e.probableCount===1?i.probableOne:i.probable(String(e.probableCount));o.push("",...C(
l,A))}if(e.exactSuccessors===null)o.push("",...C(i.exactUnknown,A));return o}async function Te(e,r,s={}){if(r.includes("--help")||r.includes("-h")){const S="rep\
ort";D(e.stdout,K(S));return u.ok}const o=r.includes("--json");const t=be(r);if("problem"in t){const S="report";const U=I(e.env,e.selfPath,_.helpCommand(S));if(t.
problem==="needs-value"){return h(e,o,m("ARGUMENT_NEEDS_VALUE",_.needsValueWhat(t.flag),`${_.acceptsWhy(U)} ${_.nothingRead}`,_.fixLabel,_.helpCommand(S)),u.usage)}
if(t.problem==="unrecognized"){return h(e,o,m("UNRECOGNIZED_ARGUMENT",_.unrecognizedWhat(t.token,S),`${_.acceptsWhy(U)} ${_.nothingRead}`,_.fixLabel,_.helpCommand(
S)),u.usage)}const Y=t.ref===null?N.reportSince:x(t.ref)?N.reportSinceRef(t.ref):N.reportShape;return h(e,o,m("REPORT_SINCE_UNREADABLE",i.sinceWhat,i.sinceWhy,i.
sinceFix,Y),u.usage)}const l=z("report",r,N.reportShape);const n=t.since??Re(e.now());const d=t.since===null?i.windowLineDefault(n):i.windowLineExplicit(n);const f=ie(
e.cwd);if(f===null){P(e,ae(e),o?"report":null);return u.failure}if(Q(f)){return h(e,o,m("SHALLOW_CLONE",i.shallowWhat,i.shallowWhy,a.shallowFix,a.shallowFixCommand),
u.failure)}const c=t.ref??q(f);if(c===null){return h(e,o,m("REPORT_REF_UNNAMEABLE",i.refWhat,i.refWhy,i.refFix,N.reportRef),u.usage)}const R=X(f,["log","--forma\
t=%H",`--since=${n} 00:00`,c,"--"]);if(R===null){return h(e,o,m("REPORT_REF_UNNAMEABLE",i.refWhat,i.refUnreadableWhy,i.refFix,N.reportRef),u.usage)}const b=B(f,
c);if(b===false){return h(e,o,m("REPORT_REF_UNNAMEABLE",i.refWhat,i.refNotOneCommitWhy,i.refFix,N.reportRef),u.usage)}const E=R.split("\n").filter(S=>S.trim()!==
"");const g=i.window(n);if(E.length===0){if(o){y(e.stdout,"report","no_commits",{since:n,ref:c,window_commits:0,edges_held:null,by_grade:null,reachable:null,exact_successors:null,
counted:null,percent:null,probable_count:null});return u.empty}return M(e,W.reportNoCommits.what(c,g),W.reportNoCommits.why(c),W.reportNoCommits.fix,[l])}const O=re(
e.env);if(O===null){return h(e,o,m("SIGNIN_SERVICE_NOT_FOUND",p.noServerWhat,p.noServerRefusedWhy,p.noServerRefusedFix,p.noServerRefusedCommand),u.failure)}const T=s.
read??se;const w=await T(O,"commit_coverage",{repo:ee(f),ref:c},{home:e.home,fetch,nowMs:()=>e.now().getTime(),read:{fetch,timeoutMs:fe}});return Ee(e,w,f,c,g,E.
length,{json:o,since:n,header:d,rerun:l,refResolved:b===true})}function Ee(e,r,s,o,t,l,n){switch(r.kind){case"not-authorized":return ge(e,n.json,r.authorized,n.
rerun);case"unauthorized":return h(e,n.json,m("NOT_SIGNED_IN",a.signedOutWhat,a.signedOutWhy,a.signedOutFix,F(e.env,e.selfPath)),u.notConnected);case"unreachabl\
e":return h(e,n.json,m("RECORD_SERVICE_UNREACHABLE",a.unreachableWhat,a.unreachableWhy,a.readFix,n.rerun),u.failure);case"rpc-error":return h(e,n.json,m("RECORD\
_SERVICE_ERROR",a.serverErrorWhat,a.serverErrorWhy,a.readFix,n.rerun),u.failure);case"malformed":return h(e,n.json,m("RECORD_ANSWER_UNREADABLE",a.malformedWhat,
a.malformedWhy,a.readFix,n.rerun),u.failure);case"ok":{if(r.isError){return h(e,n.json,m("RECORD_SERVICE_ERROR",a.serverErrorWhat,a.serverErrorWhy,a.readFix,n.rerun),
u.failure)}const d=ne(r.document);const f=d===null?null:d.map(c=>he(c.body,o));if(d===null||f===null||f.some(c=>c===null)){return h(e,n.json,m("RECORD_ANSWER_UN\
READABLE",a.malformedWhat,a.malformedWhy,a.readFix,n.rerun),u.failure)}if(d.length===1){const c=d[0];if(!n.json||c.org===null)return k(e,f[0],s,o,t,l,n);const R=V();
const b=k({...e,stdout:R.stream},f[0],s,o,t,l,n);e.stdout.write(b===u.failure?R.text():oe(R.text(),c.org));return b}return _e(e,d.map((c,R)=>({org:c.org,payload:f[R]})),
s,o,t,l,n)}}}function V(){const e=[];const r=new le({write(s,o,t){e.push(String(s));t()}});return{stream:r,text:()=>e.join("")}}function _e(e,r,s,o,t,l,n){const d=[];
for(const b of r){const E=V();const g=k({...e,stdout:E.stream},b.payload,s,o,t,l,{...n,header:null});if(g===u.failure){e.stdout.write(E.text());return g}d.push(
{org:b.org,out:E.text(),exit:g})}const f=d.find(b=>b.exit===u.ok)??d[0];if(n.json){const b=d.map(g=>{const{schema:O,verb:T,...w}=JSON.parse(g.out);return{org:g.
org,...w}});const E=JSON.parse(f.out);e.stdout.write(`${JSON.stringify({schema:1,verb:"report",outcome:E.outcome,since:n.since,org:null,results:b})}
`);return f.exit}const c=n.header===null?[]:[n.header,""];const R=te(d.map(b=>b.org));d.forEach((b,E)=>{if(E>0)c.push("");const g=R[E];c.push(g===null||g===void 0?
"":J.heading(g),"");c.push(b.out.replace(/\n$/,""))});e.stdout.write(`${c.join("\n")}
`);return f.exit}function k(e,r,s,o,t,l,n){if(r.edgesHeld===0){if(n.json){y(e.stdout,"report","no_sessions",{since:n.since,ref:r.ref,window_commits:l,edges_held:0,
by_grade:r.byGrade,reachable:null,exact_successors:r.exactSuccessors,counted:null,percent:null,probable_count:r.probableCount});return u.empty}return M(e,W.reportNoSessions.
what(String(l),t),W.reportNoSessions.why,W.reportNoSessions.fix,[n.rerun])}let d=0;for(const R of r.capturedShas){const b=Z(s,R,o);if(b==="absent"){return h(e,n.
json,{code:"REPORT_REACHABILITY_UNKNOWN",what:i.unknownReachabilityWhat,why:[i.notInCloneWhy,i.notInCloneUnfetchableWhy],fixLabel:i.notInCloneFix,fixes:[i.fetchCommand]},
u.failure)}if(b===null){return h(e,n.json,m("REPORT_REACHABILITY_UNKNOWN",i.unknownReachabilityWhat,i.unknownReachabilityWhy,i.unknownReachabilityFix,n.rerun),u.
failure)}if(b===true)d+=1}if(!n.refResolved&&r.capturedShas.length===0&&B(s,o)!==true){return h(e,n.json,m("REPORT_REACHABILITY_UNKNOWN",i.unknownReachabilityWhat,
i.unknownReachabilityWhy,i.unknownReachabilityFix,n.rerun),u.failure)}const f=d+(r.exactSuccessors??0);if(f>r.edgesHeld){return h(e,n.json,m("RECORD_ANSWER_UNRE\
ADABLE",a.malformedWhat,a.malformedWhy,a.readFix,n.rerun),u.failure)}const c=Math.round(f/r.edgesHeld*100);if(n.json){y(e.stdout,"report","coverage",{since:n.since,
ref:r.ref,window_commits:l,edges_held:r.edgesHeld,by_grade:r.byGrade,reachable:d,exact_successors:r.exactSuccessors,counted:r.exactSuccessors===null?null:f,percent:r.
exactSuccessors===null?null:c,probable_count:r.probableCount});return u.ok}D(e.stdout,n.header===null?$(r,f,c):[n.header,"",...$(r,f,c)]);return u.ok}export{Re as defaultSince,be as parseArgs,he as parseCoveragePayload,Te as report};
