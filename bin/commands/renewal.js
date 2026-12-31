import{sameLogin as s}from"../github_login.js";import{cliServerOf as u}from"../oauth/cli_signin.js";import{authorizedAccessToken as m}from"../oauth/authorized.js";
import{discover as a,mcpUrl as c}from"../oauth/discovery.js";import{loadSession as d}from"../oauth/session.js";import{HTTP_TIMEOUT_MS as f}from"../oauth/signin.js";
import{recordedAccount as l}from"../upload_account.js";import{readingEndsAtMs as h,RENEW_WITHIN_MS as p}from"../reading_end.js";import{signedInAccount as k}from"./sign_in.js";
function w(n,o){const e=k(n);return e===null||!s(e,o)}async function y(n,o){const e=c(n.env);if(e===null)return false;const r=o.asked||g(n.home)||o.github!==null&&
w(n.home,o.github)||await T(n,e,o.fetch);if(!r)return false;const t=await a(e,{fetch:o.fetch,timeoutMs:f});return t.kind==="ok"&&u(t.metadata)!==null}function g(n){
const o=d(n);const e=o.kind==="ok"?o.session.account:void 0;const r=l(n);return e!==void 0&&r!==null&&!s(e,r)}async function T(n,o,e){const r=d(n.home);if(r.kind!==
"ok"||r.session.machineId===void 0)return true;const t=h(n.home);if(t!==null&&t-n.now().getTime()<p)return true;const i=await m({home:n.home,endpoint:o,fetch:e,
nowMs:()=>n.now().getTime()});return i.kind==="expired"||i.kind==="no-session"}export{w as namesAnother,y as renewalDue};
