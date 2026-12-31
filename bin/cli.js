import{existsSync as J,writeSync as O}from"node:fs";import{homedir as K}from"node:os";import{Writable as X}from"node:stream";import{DIALECTS as w,resolveAgentId as q}from"./agents/registry.js";
import{agentsNamed as x,bareTokens as I,checkArgs as $,flagValue as b,isCheckedVerb as Q,orList as Z,redactCredential as W,typedLine as g}from"./args.js";import{
auth as v}from"./commands/auth.js";import{browserCredential as ee}from"./commands/browser_credential.js";import{updateNudge as ne}from"./update_nudge.js";import{
commitScopeNotice as oe}from"./commit_scope_notice.js";import{connect as se}from"./commands/connect.js";import{erase as te}from"./commands/erase.js";import{finalize as ie}from"./commands/finalize.js";
import{integrations as re}from"./commands/integrations.js";import{machines as le}from"./commands/machines.js";import{offVerb as ce,statusVerb as ue}from"./commands/status.js";
import{report as de}from"./commands/report.js";import{backfill as ae,backfillForConnect as fe}from"./commands/backfill.js";import{scan as pe}from"./commands/scan.js";
import{why as me}from"./commands/why.js";import{readVerb as he}from"./commands/read.js";import{resumeVerb as we}from"./commands/resume.js";import{defaultTempRoots as be}from"./temp_roots.js";
import{ARGS as d,AUTH as y,COMMANDS as V,HELP as m,INTERNAL as T,USAGE as h}from"./copy/index.js";import{INGEST_TOKEN_PREFIX as k}from"./credential.js";import{EXIT as c}from"./exit.js";
import{writeFailure as ye,writeLines as C}from"./commands/context.js";import{offLocalDelete as Te,waitingLines as Ce}from"./commands/off_local.js";import{HISTORY as _}from"./copy/history.js";
import{LOCAL as a}from"./copy/local.js";import{authCommandFor as Ee,channelCommand as p,installChannel as Le}from"./install.js";import{historyPath as ke}from"./local_package.js";
import{deleteDue as Re,looksAtLocal as Ne,modeAt as R,modeFileUnusable as je}from"./mode.js";import{spawnUploader as Se}from"./uploader_wake.js";import{uploaderView as Ae}from"./uploader_view.js";
import{deleteOldSignIn as Fe}from"./old_sign_in.js";import{whatWasLeft as Oe}from"./to_local.js";import{renderJsonError as U}from"./json.js";import{commandAncestry as E}from"./command_ancestry.js";
import{readPiped as Ie,readStdin as $e}from"./stdin.js";import{LABEL_GUTTER as We,renderErrorBlock as N,resolveColour as L,wrap as u}from"./term.js";import{askLine as B,
screenFor as Ve}from"./terminal.js";import{verbStartRetryRuns as _e}from"./verb_start.js";import{CLIENT_VERSION as Ue}from"./version.js";import{VERBS as Be,VERB_GROUPS as D,
isVerb as j}from"./verbs.js";const S=["status","why","report","scan"];function M(n=process.env,e=process.argv[1]??""){const o=[...u(m.tagline,2),"",...u(`${h.usageLabel}\
 ${m.usage}`,2),...u(`${m.startHereLabel} ${p(n,e,m.startHereCommand)}`,2)];const s=Math.max(We,...Object.values(D).flatMap(i=>i.map(r=>r.length+1)));for(const[
i,r]of Object.entries(D)){o.push("",...u(i,2));for(const l of r){const t=`    ${l.padEnd(s)}`;const f=u(m.short[l],t.length);o.push(t+f[0].slice(t.length),...f.
slice(1))}}o.push("",...u(`${m.helpOneLabel} ${p(n,e,m.helpOneCommand)}`,2),...u(`${h.docsLabel} ${m.docsUrl}`,2));return o.join("\n")}function G(n){const e=process.
stdin.isTTY===true;const o=Ve(e,process.stdout,process.stderr);return{env:process.env,home:K(),cwd:process.cwd(),nodeVersion:process.versions.node,agentId:q(n),
tempRoots:be(),colour:L({env:process.env,isTty:process.stdout.isTTY===true,noColorFlag:n.includes("--no-color"),json:n.includes("--json")}),stdinIsTty:e,stdout:o.
stdout,stderr:process.stderr,ask:s=>B(process.stdin,o.forQuestion(),s),now:()=>new Date,selfPath:process.argv[1]??""}}function P(n,e){const o=L({env:process.env,
isTty:process.stderr.isTTY===true,noColorFlag:e.includes("--no-color"),json:false});process.stderr.write(`${N({kind:"bad",code:"UNKNOWN_COMMAND",what:h.unknownCommandWhat(
W(n)),why:[],fixLabel:h.unknownCommandFix,fixes:[p(process.env,process.argv[1]??"",h.unknownCommandHelp)]},o).join("\n")}
`);return c.usage}function De(n){if(n.startsWith(k))return true;const e=n.indexOf("=");return e>=0&&n.slice(e+1).startsWith(k)}function A(n,e){if(n.includes("--\
json")&&S.includes(n[0]??"")){process.stdout.write(U(n[0],e));return c.usage}const o=L({env:process.env,isTty:process.stderr.isTTY===true,noColorFlag:n.includes(
"--no-color"),json:false});process.stderr.write(`${N(e,o).join("\n")}
`);return c.usage}function F(n){const e=process.argv[1]??"";return A(n,{kind:"bad",code:"CREDENTIAL_IN_ARGV",what:y.argvWhat,why:[y.argvWhy],fixLabel:y.argvFix,
fixes:[p(process.env,e,V.authPaste),y.argvFixStdin(Ee(process.env,e))]})}function Me(n,e,o,s,i){if(s[0]==="help")return null;const r=s.slice(1).map((l,t)=>t===e?
o:l);if($(n,r,i)!==null)return null;return g(n,r)}function Ge(n,e,o){const s=process.argv[1]??"";const i=p(process.env,s,d.helpCommand(n));if(e.kind==="needs-va\
lue"){return A(o,{kind:"bad",code:"ARGUMENT_NEEDS_VALUE",what:d.needsValueWhat(e.shown),why:[d.acceptsWhy(i),d.nothingRead],fixLabel:d.fixLabel,fixes:[i]})}const r=[
d.acceptsWhy(i),...e.accepted===null?[]:[d.agentIdsWhy(Z(e.accepted))],...e.suggestion===null?[]:[d.didYouMean(e.suggestion)],d.nothingRead];const l=e.suggestion===
null||e.kind!=="unrecognized"?null:(()=>{const t=Me(n,e.index,e.suggestion,o,w.map(f=>f.id));return t===null?null:p(process.env,s,W(t))})();return A(o,{kind:"ba\
d",code:"UNRECOGNIZED_ARGUMENT",what:d.unrecognizedWhat(e.shown,n),why:r,fixLabel:l===null?d.fixLabel:d.fixLabelCorrected,fixes:[l??i]})}async function Pe(n){const[
e]=n;if(n.some(De))return F(n);const o=e==="help"?n[1]:e;if(o==="auth"&&I("auth",n.slice(e==="help"?2:1)).length>0)return F(n);if(o==="auth"&&n.slice(e==="help"?
2:1).some(t=>t.includes(k)))return F(n);if(Q(o)){const t=$(o,n.slice(e==="help"?2:1),w.map(f=>f.id));if(t!==null)return Ge(o,t,n)}if(e===void 0||e==="--help"||e===
"-h"){process.stdout.write(`${M()}
`);return c.ok}if(e==="--version"||e==="-v"){process.stdout.write(`${Ue}
`);return c.ok}if(e==="help"){const t=n[1];if(t===void 0){process.stdout.write(`${M(process.env,process.argv[1]??"")}
`);return c.ok}if(j(t))return await Y(t,[t,"--help"],G(n));return P(t,n)}if(!j(e))return P(e,n);const s=G(n);const i=Oe();if(i!==null)C(s.stderr,u(i==="halfway"?
a.switchFinished:a.cloudWasBack,2));const r=n.includes("--help")||n.includes("-h")?null:Ye(s,e,n);if(r!==null)return r;if((e==="connect"||e==="auth")&&!n.includes(
"--help")&&!n.includes("-h"))C(s.stderr,Fe(s.home));if(_e(e,n,s)){const{retryPendingRevokes:t}=await import("./pending_revoke.js");await t(s.home,s.env,globalThis.
fetch,s.now())}const l=await Y(e,n,s);if(l===c.ok&&(e==="status"||e==="connect"||e==="auth")&&!n.includes("--json")&&!n.includes("--help")&&!n.includes("-h")){const t=oe(
s,e);if(t.length>0)process.stdout.write(`${t.join("\n")}
`);const f=await ne(s);if(f.length>0)process.stdout.write(`${f.join("\n")}
`)}return l}const He=["auth","machines","integrations"];function Ye(n,e,o){const s=e==="connect"&&(o.includes("--local")||o.includes("--cloud"));if(je(n.home)&&
!s){const l=o.includes("--json")?S.find(t=>t===e)??null:null;ye(n,{kind:"bad",code:"MODE_FILE_UNUSABLE",what:a.modeFileWhat,why:[a.modeFileWhy],fixLabel:a.modeFileFix,
fixes:a.modeFixes.map(t=>p(n.env,n.selfPath,t))},l);return c.failure}const i=Re(n.home);const r=e==="connect"&&o.includes("--local")&&!o.includes("--help")&&!o.
includes("-h");if(i!==null&&(R(n.home)==="local"||r)&&!["off","status","scan"].includes(e)&&!o.includes("--cloud")){C(n.stderr,Ce(n,i));return c.failure}if(R(n.
home)!=="local"||!He.includes(e))return null;n.stderr.write(`${u(a.noAccount(e,p(n.env,n.selfPath,a.toCloudCommand)),2).join("\n")}
`);return c.failure}const H=(n,e,o)=>ee(n,e,{},o);function ze(n){const e=n===null?null:x(n,w.map(({id:o})=>o));return e===null||"unknown"in e?null:w.map(({id:o})=>o).
filter(o=>e.ids.includes(o))}async function Y(n,e,o){if(Ne(o.home)&&!e.includes("--help")&&!e.includes("-h")){if(!J(ke(o.home))){C(o.stdout,u(_.nothingHere,2));
return c.empty}const{behind:s,commits:i}=Ae(o.home,o.env,o.now().getTime());if(s.sessions+i.waiting>0)Se(o.selfPath,o.home,o.env,["--local"])}switch(n){case"aut\
h":return await v(o,e.slice(1),{readSecret:Je,readStdin:$e,readPiped:Ie,browser:H,account:{fetch:globalThis.fetch}});case"connect":if(e.includes("--local")&&e.includes(
"--cloud")&&!e.includes("--help")&&!e.includes("-h")){o.stderr.write(`${u(a.notBoth,2).join("\n")}
`);return c.usage}if(e.includes("--read-old-sessions")&&(e.includes("--cloud")||R(o.home)!=="local"&&!e.includes("--local"))&&!e.includes("--help")&&!e.includes(
"-h")){o.stderr.write(`${u(a.onlyLocal(p(o.env,o.selfPath,V.backfill)),2).join("\n")}
`);return c.usage}if(b(e,"--upload-history")!==null&&!e.includes("--cloud")&&!e.includes("--help")&&!e.includes("-h")){o.stderr.write(`${u(_.onlyCloud,2).join("\
\n")}
`);return c.usage}return await se(o,{signIn:e.includes("--sign-in"),device:e.includes("--device"),typed:e.includes("--typed"),...e.includes("--local")?{mode:"lo\
cal"}:e.includes("--cloud")?{mode:"cloud"}:{},noBackfill:e.includes("--no-backfill"),readOldSessions:e.includes("--read-old-sessions"),uploadHistory:b(e,"--uplo\
ad-history")?.split(",").map(s=>s.trim()).filter(s=>s!=="")??null,help:e.includes("--help")||e.includes("-h"),names:I("connect",e.slice(1)),github:b(e,"--github"),
agentFlag:e.find(s=>s.startsWith("--agent="))??null,agents:ze(b(e,"--agents")),noColor:e.includes("--no-color")},{browser:H,backfill:fe,account:{fetch:globalThis.
fetch},tools:{ancestry:E}});case"scan":return pe(o,e.slice(1));case"backfill":return await ae(o,e.slice(1));case"status":return await ue(o,e.slice(1),{fetch:globalThis.
fetch});case"off":if(["--local","--delete","--cancel"].some(s=>e.includes(s))&&!e.includes("--help")&&!e.includes("-h"))return await Te(o,e.slice(1),{ancestry:E});
return await ce(o,e.slice(1),{fetch:globalThis.fetch});case"erase":return await te(o,e.slice(1),{fetch:globalThis.fetch,ancestry:E});case"machines":return await le(
o,e.slice(1),{fetch:globalThis.fetch});case"integrations":return await re(o,e.slice(1),{fetch:globalThis.fetch});case"why":return await me(o,e.slice(1));case"re\
ad":return await he(o,e.slice(1));case"resume":return await we(o,e.slice(1),{ancestry:E});case"report":return await de(o,e.slice(1));case"finalize":return await ie(
o,e.slice(1).filter(s=>s!=="--no-color"))}}function Je(n){let e=false;const o=process.stdout.isTTY===true?process.stdout:process.stderr;const s=new X({write(r,l,t){
if(!e)o.write(r,l);t()}});const i=B(process.stdin,s,n,true);e=true;return i.catch(()=>"").finally(()=>void o.write("\n"))}function z(n,e){const o=L({env:process.
env,isTty:process.stderr.isTTY===true,noColorFlag:e.includes("--no-color"),json:e.includes("--json")});const s={kind:"bad",code:"INTERNAL_ERROR",what:T.unexpectedWhat,
why:[T.unexpectedWhy],fixLabel:T.unexpectedFix,fixes:[T.unexpectedDebugCommand(Le(process.env,process.argv[1]??"").command)]};const i=e.includes("--json")?S.find(
l=>l===e[0]):void 0;const r=i===void 0?N(s,o):[];if(i!==void 0){try{O(1,U(i,s))}catch{}}if(process.env.VIBECOMMIT_DEBUG!==void 0)r.push(...r.length>0?[""]:[],Ke(
n));if(r.length===0)return;try{O(2,`${r.join("\n")}
`)}catch{}}function Ke(n){if(n instanceof Error&&typeof n.stack==="string")return n.stack;return String(n)}function Xe(n){const e=o=>{z(o,n);process.exit(c.failure)};
process.on("uncaughtException",e);process.on("unhandledRejection",e)}function Mn(n){Xe(n);void Pe(n).then(e=>{process.exitCode=e},e=>{z(e,n);process.exitCode=c.
failure})}export{Be as VERBS,G as interactiveContext,j as isVerb,M as renderHelp,Mn as runCli};
