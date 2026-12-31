import{createHash as T}from"node:crypto";import{closeSync as v,lstatSync as x,openSync as L,readSync as W,realpathSync as w}from"node:fs";import{basename as m,dirname as h,
isAbsolute as _,join as r,sep as d}from"node:path";import{credentialSourceOf as G}from"./identity.js";import{cloudFile as I,environmentOf as M,hasModeFile as j,
machineDir as D,TOKEN_ACCOUNTS as K,usesLocalRoot as P}from"./mode.js";import{physicalPath as a}from"./physical_path.js";function c(t){return P(t)?r(D(t),"local"):
D(t)}const O=(t,n)=>r(c(t),!P(t)&&j(t)?I(n):n);function X(t){return O(t,"credentials.json")}function ft(t){return r(c(t),"projects.json")}function pt(t){return r(
c(t),"folders.json")}function dt(t){return r(c(t),"grants.json")}function xt(t){return r(c(t),"choices.lock")}function k(t){return r(c(t),"line-keys")}function ht(t,n){
return r(k(t),`${n}.json`)}function gt(t,n){return r(k(t),`${n}.wanted.json`)}function yt(t){return r(s(t),"local-revocation-at")}function mt(t){return r(s(t),"\
grants-epochs.json")}function Pt(t,n){return r(s(t),"commit-observed",`${n}.json`)}function _t(t){return r(s(t),"checkout-key-sent")}const C="commit-outbox";const H=t=>r(
s(t),!P(t)&&j(t)?I(C):C);function It(t,n){return r(H(t),n)}const U=t=>r(c(t),"grants-account.json");function jt(t){const n=G(M(t)??{});return n==="file"?U(t):r(
c(t),K,`${n.replace("env:","")}.json`)}function z(t){return r(c(t),"pending-revoke.json")}function Dt(t){return r(c(t),"pending-revoke.lock")}function Ot(t){return O(
t,"session.json")}function kt(t){const n=h(h(t));if(t===X(n))return"credentials";if(t===z(n))return"pending-revoke";return null}function s(t){return r(c(t),"sta\
te")}function Ct(t){return r(s(t),"credential-meta.json")}function At(t){return r(s(t),"commit-scope-notice.json")}function St(t){return r(s(t),"sign-in-attempt\
.json")}function Rt(t){return r(s(t),"upload-account.json")}function bt(t){return r(s(t),"cursor","calls")}function Et(t){return r(s(t),"cursor","main")}function Ft(t){
return r(s(t),"update-check.json")}function Nt(t,n,e){return r(s(t),"notices",u(n),`${u(e)}.json`)}function $t(t,n,e){return r(s(t),"notices","machine-day",u(n),
`${u(e)}.json`)}function Tt(t,n,e){return r(s(t),"notices","machine-epoch",u(String(n)),`${u(e)}.json`)}function vt(t,n,e){return r(s(t),"notices","clone",g(n),
`${u(e)}.json`)}function Lt(t,n){const e=A(t,n.repoKey);if(e===null)return null;return r(e,`${u(n.sessionId)}.json`)}function A(t,n){if(n==="")return null;return r(
s(t),"sessions",g(n))}function p(t){return B(s(t))}const B=t=>r(t,"notices","_session-targets");function Wt(t){return r(s(t),"sessions")}function wt(t,n){return r(
p(t),`${u(n)}.targets`)}function Gt(t,n){return r(p(t),`${u(n)}.firings.jsonl`)}function Mt(t,n){return r(p(t),`${u(n)}.firings.cursor`)}function Kt(t,n,e){return r(
p(t),`${u(n)}.pi-${e}`)}function Xt(t,n){return r(p(t),`uploader.${n.slice(0,32)}.lock`)}function Ht(t,n){return r(p(t),`uploader.${n.slice(0,32)}.status`)}function Ut(t,n){
return r(p(t),`uploader.${n.slice(0,32)}.drain`)}function zt(t,n){const e=A(t,n.repoKey);if(e===null)return null;return r(e,`${u(n.sessionId)}.live`)}function Bt(t,n){
if(n==="")return null;return r(p(t),`${g(n)}.repo`)}function Vt(t){return g(t)}function Yt(t){return u(t)}function g(t){return T("sha256").update(t).digest("hex").
slice(0,32)}function Zt(t,n){const e=n.CLAUDE_CONFIG_DIR;const o=e!==void 0&&e.trim()!==""?e.trim():r(t,".claude");return r(o,"projects")}function qt(t,n){const e=n.
CODEX_HOME;const o=e!==void 0&&e.trim()!==""?e.trim():r(t,".codex");return r(o,"sessions")}function Jt(t){return r(t,".cursor","projects")}const V="agent-transc\
ripts";function Qt(t,n){return n.endsWith(l)}function tn(t,n){if(!y(t,n))return false;const e=a(t,"fail");const o=a(n,"fail");if(e===null||o===null)return false;
if(!o.endsWith(l))return false;const i=o.slice(e.length+1).split(d);return i.length>=3&&i[1]===V}function Y(t){return r(t,".gemini")}const Z=["antigravity-cli",
"antigravity","antigravity-ide"];const S=[".system_generated","logs","transcript_full.jsonl"];const R=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;function nn(t,n){
return R.test(n)?r(t,"brain",n,...S):null}function b(t){const n=t.split(d).slice(-5);const e=n[1]??"";return n[0]==="brain"&&R.test(e)&&S.every((o,i)=>n[i+2]===
o)?e:null}function en(t,n){if(!y(t,n))return false;const e=a(t,"fail");const o=a(n,"fail");if(e===null||o===null||b(o)===null)return false;const i=o.slice(e.length+
1).split(d);return i.length===6&&Z.includes(i[0]??"")}function E(t,n){const e=n==="~"?t:n?.startsWith("~/")===true?r(t,n.slice(2)):n??"";return _(e)?e:null}function F(t,n){
return E(t,n.PI_CODING_AGENT_DIR)??r(t,".pi","agent")}function q(t,n){return E(t,n.PI_CODING_AGENT_SESSION_DIR)}function rn(t,n){return q(t,n)??r(F(t,n),"sessio\
ns")}const J=/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z_([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.jsonl$/;function Q(t){return J.exec(m(t))?.[1]??null}function on(t,n){
if(!y(t,n))return false;const e=a(t,"fail");const o=a(n,"fail");if(e===null||o===null||Q(o)===null)return false;const i=o.slice(e.length+1).split(d);return i.length===
1||i.length===2&&/^--.*--$/.test(i[0]??"")}function sn(t){if(!t.endsWith(l))return null;return r(t.slice(0,-l.length),"subagents")}const l=".jsonl";function un(t){
if(!t.startsWith("agent-")||!t.endsWith(l))return null;const n=t.slice(0,-l.length);return n.length>=1&&n.length<=128?n:null}function cn(t){if(!t.endsWith(l))return null;
const n=b(t)??m(t,l);if(n==="")return null;const e=`agent-${n}`;return e.length<=128?e:null}function tt(t){if(t.length!==36)return false;for(let n=0;n<t.length;n+=
1){const e=t.charCodeAt(n);const o=n===8||n===13||n===18||n===23?e===45:e>=48&&e<=57||e>=97&&e<=102;if(!o)return false}return true}const N=64*1024;function nt(t){
let n;try{n=JSON.parse(t)}catch{return{kind:"unreadable",why:"malformed"}}if(n===null||typeof n!=="object"||Array.isArray(n))return{kind:"unreadable",why:"malfo\
rmed"};const{type:e,payload:o}=n;if(e!=="session_meta"||o===null||typeof o!=="object"||Array.isArray(o)){return{kind:"unreadable",why:"not-session-meta"}}const{
thread_source:i,parent_thread_id:f}=o;if(i!=="subagent")return{kind:"root"};return typeof f==="string"&&tt(f)?{kind:"child",parentId:f}:{kind:"orphan"}}function et(t){
if(!m(t).startsWith("rollout-")||!t.endsWith(l))return null;try{if(x(t,{throwIfNoEntry:false})!==void 0)return null;const n=x(`${t}.zst`,{throwIfNoEntry:false});
return n?.isFile()===true?{path:`${t}.zst`,size:n.size,mtimeMs:n.mtimeMs}:null}catch{return null}}function rt(t){const n=t.subarray(0,N).indexOf(10);return n<0?
{kind:"unreadable",why:"no-line"}:nt(t.subarray(0,n).toString("utf8"))}function an(t){let n;try{n=L(t,"r");const e=Buffer.alloc(N);let o=0;while(o<e.length){const i=W(
n,e,o,e.length-o,o);if(i===0)break;const f=e.subarray(o,o+i).indexOf(10);o+=i;if(f>=0)break}return rt(e.subarray(0,o))}catch{return{kind:"unreadable",why:"io"}}finally{
if(n!==void 0){try{v(n)}catch{}}}}function y(t,n){let e;let o;try{const i=a(t,"fail");const f=a(n,"fail")??a(et(n)?.path??n,"fail");if(i===null||f===null)return false;
e=i;o=f}catch{return false}return o===e||o.startsWith(e+d)}function ln(t,n){return t.some(e=>y(e,n))}function fn(t,n){const e=n.CLAUDE_CONFIG_DIR?.trim()??"";const o=[
e!==""?e:r(t,".claude"),r(t,".cursor")].filter($);return[...new Set(o.flatMap(i=>[i,ot(i)??i]).map(i=>r(i,"plans")))]}function ot(t){try{return w.native(t)}catch{
return null}}const $=t=>_(t)&&!t.split(d).includes("..");function pn(t,n){if(!n.endsWith(".md")||!$(n)||!t.includes(h(n)))return false;try{return x(h(n)).isDirectory()&&
x(n).isFile()}catch{return false}}function u(t){const n=t.replace(/[^A-Za-z0-9._-]/g,"_").slice(0,128);return n===""||/^\.+$/.test(n)?"_":n}function dn(t,n){const e=n.
CLAUDE_CONFIG_DIR;const o=e!==void 0&&e.trim()!==""?e.trim():r(t,".claude");return r(o,"settings.json")}function xn(t,n){const e=n.CODEX_HOME;return e!==void 0&&
e.trim()!==""?e.trim():r(t,".codex")}const hn="state_5.sqlite";function gn(t,n){const e=n.CLAUDE_CONFIG_DIR;return e!==void 0&&e.trim()!==""?r(e.trim(),".claude\
.json"):r(t,".claude.json")}function yn(t,n){const e=n.CODEX_HOME;const o=e!==void 0&&e.trim()!==""?e.trim():r(t,".codex");return r(o,"hooks.json")}function mn(t){
return r(t,".cursor","hooks.json")}function Pn(t){return r(Y(t),"config","hooks.json")}function _n(t,n){return r(F(t,n),"extensions","vibecommit.js")}export{Z as ANTIGRAVITY_APPS,hn as CODEX_INDEX_FILE,N as CODEX_LINE_ONE_MAX_BYTES,C as OUTBOX,cn as announcedSubagentFileKey,b as antigravityConversationOf,Pn as antigravityHooksPath,
Y as antigravityRoot,nn as antigravityTranscript,_t as checkoutKeySentDir,xt as choicesLockPath,gn as claudeConfigPath,dn as claudeSettingsPath,vt as cloneMarkerPath,
yn as codexHooksPath,xn as codexIndexDir,rt as codexLineOneIn,qt as codexTranscriptRoot,Pt as commitObservedPath,It as commitOutboxDir,At as commitScopeNoticePath,
Ct as credentialMetaPath,X as credentialsPath,bt as cursorCallsDir,mn as cursorHooksPath,Et as cursorMainDir,Jt as cursorTranscriptRoot,pt as foldersPath,jt as grantsAccountPath,
mt as grantsEpochsPath,dt as grantsPath,en as isAntigravityTranscript,tt as isCodexFoldId,tn as isCursorTranscript,y as isInside,ln as isInsideAny,on as isPiTranscript,
pn as isPlanFile,Qt as isTranscriptFile,k as lineKeysDir,ht as lineKeysPath,gt as lineKeysWantedPath,yt as localRevocationPath,$t as machineDayNoticePath,Tt as machineEpochNoticePath,
H as outboxRoot,et as packedCopyOf,nt as parseCodexLineOne,Dt as pendingRevokeLockPath,z as pendingRevokePath,_n as piAddonPath,F as piAgentDir,Kt as piFactPath,
q as piFlatSessions,E as piFolder,Q as piSessionOf,rn as piTranscriptRoot,fn as planFolders,ft as projectsPath,an as readCodexLineOne,Vt as repoKeyDigest,Bt as repoKeyNotePath,
A as repoSessionsDir,c as rootDir,U as savedAccountPath,kt as secretFileOf,Yt as sessionFileStem,Mt as sessionFiringsCursorPath,Gt as sessionFiringsPath,zt as sessionLivePath,
Nt as sessionNoticePath,Ot as sessionPath,Lt as sessionStatePath,wt as sessionTargetsPath,Wt as sessionsRoot,St as signInAttemptPath,s as stateDir,un as subagentFileKey,
sn as subagentsDir,p as targetsDir,B as targetsDirIn,Zt as transcriptRoot,Ft as updateCheckPath,Rt as uploadAccountPath,Ut as uploaderDrainHourPath,Xt as uploaderLockPath,
Ht as uploaderStatusPath};
