import{mkdirSync as h,writeFileSync as _}from"node:fs";import{dirname as p}from"node:path";import{COMMANDS as u,SYSTEM_MESSAGE as r}from"./copy/index.js";import{
LOCAL as l}from"./copy/local.js";import{endDateText as s}from"./credential_meta.js";import{cloneMarkerPath as C,machineDayNoticePath as m,machineEpochNoticePath as k,
sessionNoticePath as S}from"./paths.js";import{NODE_FLOOR_TEXT as E}from"./runtime.js";function f(n){return n.toISOString().slice(0,10)}const w=u.auth;const g=u.
connect;function O(n,e,i=w,a,d={}){switch(n){case"credential_ending":{const o=a===void 0?null:s(a);if(o===null)return"";if(d.credentialSource==="env")return r.credentialEndingEnv(
o);const t=r.credentialEnding(o,i);return t.length<=r.credentialRejectedBudget?t:r.credentialEndingFallback(o)}case"reading_ending":{const o=a===void 0?null:s(a);
if(o===null)return"";const t=r.readingEnding(o,d.signInCommand??g);return t.length<=r.credentialRejectedBudget?t:r.readingEndingFallback(o)}case"not_connected":{
if(d.envWrongClass===true)return r.notConnectedEnvWrongClass;const o=r.notConnected(d.connectCommand??g);return o.length<=r.credentialRejectedBudget?o:r.notConnectedFallback}case"\
credential_revoked":{if(d.credentialSource==="env")return r.credentialRejectedEnv;const o=r.credentialRejected(i);return o.length<=r.credentialRejectedBudget?o:
r.credentialRejectedFallback}case"unsupported_runtime":return r.unsupportedRuntime(E,e);case"hooks_added":return r.hooksAdded;case"hooks_path_set":return r.hooksPathSet;case"\
own_commit_hook":return r.ownCommitHook;case"grants_unreadable":return r.grantsUnreadable;case"mode_file":return l.noticeModeFile;case"local_waiting":return l.noticeWaiting;case"\
account_grants_unnamed":{const o=d.unnamedOwners??0;const t=d.unnamedRepos??0;if(!(o>0||t>0))return"";const c=r.accountGrantsNotHere(o,t);return c.length<=r.credentialRejectedBudget?
c:r.accountGrantsNotHereFallback}}}function N(n,e){if(e==="grants_unreadable"||e==="reading_ending"||e==="mode_file"||e==="local_waiting")return m(n.home,f(n.now()),
e);if(e==="account_grants_unnamed"){return n.accountEpoch===void 0?null:k(n.home,n.accountEpoch,e)}if(e==="hooks_added"||e==="hooks_path_set"||e==="own_commit_h\
ook"){return n.cloneKey===void 0||n.cloneKey===""?null:C(n.home,n.cloneKey,e)}if(e==="credential_ending"){return m(n.home,f(n.now()),`${e}-${n.fingerprint??"unk\
nown"}`)}const i=e==="credential_revoked"&&n.fingerprint!==void 0?`${e}-${n.fingerprint}`:e;return S(n.home,n.sessionId,i)}function R(n,e){const i=N(n,e);if(i===
null)return false;try{h(p(i),{recursive:true,mode:448});_(i,`${JSON.stringify({at:new Date().toISOString()})}
`,{flag:"wx",mode:384});return true}catch{return false}}function A(n,e){try{const i=O(e,n.nodeVersion,n.authCommand,n.endsAt,{...n.connectCommand===void 0?{}:{connectCommand:n.
connectCommand},...n.signInCommand===void 0?{}:{signInCommand:n.signInCommand},...n.credentialSource===void 0?{}:{credentialSource:n.credentialSource},...n.envWrongClass===
void 0?{}:{envWrongClass:n.envWrongClass},...n.unnamedOwners===void 0?{}:{unnamedOwners:n.unnamedOwners},...n.unnamedRepos===void 0?{}:{unnamedRepos:n.unnamedRepos}});
if(i==="")return null;if(y(i))return null;if(!R(n,e))return null;return JSON.stringify({systemMessage:i})}catch{return null}}function y(n){for(let e=0;e<n.length;e+=
1){const i=n.charCodeAt(e);if(i<32||i===127)return true}return false}export{R as claimSessionNotice,y as hasControlCharacter,N as noticeClaimPath,O as noticeText,A as renderNotice,f as utcDay};
