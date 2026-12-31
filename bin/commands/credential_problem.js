import{COMMANDS as n,CREDENTIAL as e,REJECTED as c}from"../copy/index.js";import{metaFor as x}from"../credential_meta.js";import{cloudFile as h}from"../mode.js";
import{secretFileOf as l}from"../paths.js";import{terminalSafe as u}from"../printable.js";import{renderErrorBlock as f,truncatePath as b}from"../term.js";function R(r,t,a=n.
auth){return f(w(r,a),t)}function N(r){return r.kind==="wrong-class"||r.kind==="unreadable"&&r.cause==="form"}const E=/^[A-Z0-9_]+$/;function w(r,t=n.auth){const a=i=>b(
u(i),60);switch(r.kind){case"wrong-class":return{kind:"bad",code:"STORED_CREDENTIAL_NOT_INGEST",what:e.wrongClassWhat,why:[r.source==="env"?e.wrongClassEnvWhy:e.
wrongClassFileWhy],...r.source==="env"?{fixLabel:e.wrongClassEnvFix,fixes:[n.unsetToken]}:{fixLabel:e.wrongClassFix,fixes:[t]}};case"insecure-file":{if(r.target===
"directory"){return{kind:"bad",code:"CREDENTIAL_FILE_INSECURE",what:e.insecureDirWhat,why:[`${e.insecureDirWhyLabel} ${a(r.path)}`,`${e.insecureFileModeLabel} ${r.
mode}`,e.insecureDirWhy],fixLabel:e.insecureFileFix,fixes:[n.chmodDirectory]}}const i=[`${e.insecureFileWhyLabel} ${a(r.path)}`,`${e.insecureFileModeLabel} ${r.
mode}`];switch(l(r.path)){case"credentials":return{kind:"bad",code:"CREDENTIAL_FILE_INSECURE",what:e.insecureFileWhat,why:[...i,e.insecureFileWhy],fixLabel:e.insecureFileFix,
fixes:[r.path.endsWith(h("credentials.json"))?n.chmodCloudCredentials:n.chmodCredentials]};case"pending-revoke":return{kind:"bad",code:"CREDENTIAL_FILE_INSECURE",
what:e.insecureQueueWhat,why:[...i,e.insecureQueueWhy],fixLabel:e.insecureQueueFix,fixes:[n.chmodPendingRevoke]};case null:return{kind:"bad",code:"CREDENTIAL_FI\
LE_INSECURE",what:e.insecureOtherWhat,why:[...i,e.insecureOtherWhy],fixLabel:e.insecureOtherFix}}}case"unreadable":return F(r,t,a)}}function F(r,t,a){const i="C\
REDENTIAL_FILE_UNREADABLE";const d=`${e.insecureFileWhyLabel} ${a(r.path)}`;const o=`${e.insecureDirWhyLabel} ${a(r.path)}`;switch(r.cause){case"form":return{kind:"\
bad",code:i,what:e.unreadableWhat,why:[d,e.unreadableWhy],fixLabel:e.unreadableFix,fixes:[t]};case"read-refused":{const s={kind:"bad",code:i,what:e.unreadableWhat,
why:[d,e.readRefusedWhy]};switch(l(r.path)){case"credentials":return{...s,fixLabel:e.readRefusedFix,fixes:[r.path.endsWith(h("credentials.json"))?n.chmodCloudCredentials:
n.chmodCredentials]};case"pending-revoke":return{...s,fixLabel:e.readRefusedFix,fixes:[n.chmodPendingRevoke]};case null:return{...s,fixLabel:e.readRefusedOtherFix}}}case"\
folder-closed":return{kind:"bad",code:i,what:e.folderClosedWhat,why:[o,e.folderClosedWhy],fixLabel:e.folderClosedFix,fixes:[n.chmodDirectory]};case"folder-unche\
cked":return{kind:"bad",code:i,what:e.folderUncheckedWhat,why:[o,e.folderUncheckedWhy],fixLabel:e.folderUncheckedFix};case"not-a-file":return{kind:"bad",code:i,
what:e.notAFileWhat,why:[d,e.notAFileReadWhy],fixLabel:e.notAFileFix};case"read-failed":{const s=r.code!==null&&E.test(r.code)?e.readFailedWhy(u(r.code)):e.readFailedWhyNoCode;
return{kind:"bad",code:i,what:e.unreadableWhat,why:[d,s],fixLabel:e.readFailedFix}}}}function p(r){const t=x(r.home,r.fingerprint)?.expires_at??null;const a=t===
null?Number.NaN:Date.parse(t);const i={what:c.what,why:[Number.isFinite(a)&&a<=r.nowMs?c.whyExpired((t??"").slice(0,10)):c.why],...r.source==="env"?{fixLabel:c.
fixLabelEnv,fixes:[n.unsetToken]}:{fixLabel:c.fixLabel,fixes:[r.authCommand]}};return f(r.standing?{kind:"warn",...i}:{kind:"bad",code:"CREDENTIAL_REJECTED",...i},
r.colour)}export{R as credentialProblem,w as credentialProblemBlock,p as rejectedCredentialBlock,N as replaceableInline};
