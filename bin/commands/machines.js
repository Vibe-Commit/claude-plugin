import{COMMANDS as a,shortDate as _}from"../copy/index.js";import{MACHINES as o}from"../copy/account.js";import{EXIT as s}from"../exit.js";import{channelCommand as g}from"../install.js";
import{machinesIn as F}from"../oauth/account.js";import{loadSession as U}from"../oauth/session.js";import{terminalSafe as w}from"../printable.js";import{paint as I,
wrap as u}from"../term.js";import{canAsk as N}from"../terminal.js";import{renderVerbHelp as C}from"../verb_help.js";import{shownToken as A}from"../args.js";import{
failAccount as h,noAnswer as c,requestAccount as M,saysYes as E}from"./account_request.js";import{writeLines as f}from"./context.js";async function z(e,i,t){if(i.
includes("--help")||i.includes("-h")){const m="machines";f(e.stdout,C(m));return s.ok}const[r,n,...l]=i.filter(m=>m!=="--no-color");if(r!==void 0&&r!=="revoke"&&
r!=="allow"){return h(e,s.usage,"UNRECOGNIZED_ARGUMENT",o.usageWhat(w(A(r))),o.usageWhy,o.listFix,[a.machines])}if(r!==void 0&&n===void 0)return h(e,s.usage,"AR\
GUMENT_NEEDS_VALUE",o.needsIdWhat(r),null,o.listFix,[a.machines]);const d=n===void 0?null:[n,...l].join(" ");const k=await M(e,t,"/cli/machines");if(k.kind!=="o\
k")return c(e,k,a.machines,false);if(!Array.isArray(k.doc.machines))return c(e,{kind:"failed"},a.machines,false);const p=F(k.doc.machines);if(r===void 0||d===null)
return $(e,p);const y=O(p,d);if(y.length===0){return h(e,s.failure,"MACHINE_NOT_FOUND",o.notFoundWhat(w(A(d))),o.notFoundWhy,o.listFix,[a.machines])}if(y.length>
1){h(e,s.usage,"MACHINE_AMBIGUOUS",o.ambiguousWhat(w(A(d))),o.ambiguousWhy);f(e.stderr,y.flatMap(m=>[...R(e,m),`      ${m.id}`]));return s.usage}return await(r===
"revoke"?B:S)(e,t,y[0])}function O(e,i){const t=i.toLowerCase();for(const r of[n=>n.id,n=>n.shortId,n=>n.label]){const n=e.filter(l=>r(l).toLowerCase()===t);if(n.
length>0)return n}return[]}const v=e=>`${w(e.label)} (${e.shortId})`;function T(e){if(e.key!==null)return o.withKey(w(e.key));if(e.via==="browser")return o.inBrowser;
return e.via===null?null:o.onWebsite}function R(e,i){const{canRead:t,canUpload:r}=i;const n=t&&r?o.both:t?o.reads:r?o.uploads:i.keyBlocked?o.revoked:o.revokedOnly;
const l=i.atMs===null?null:o.signedIn(_(i.atMs,e.now().getTime()));const d=T(i);return["",`    ${I(e.colour,"strong",i.shortId)}  ${w(i.label)}${i.current?I(e.colour,
"muted",`  (${o.thisMachine})`):""}`,...u([l,n].filter(k=>k!==null).join(" \xB7 "),14),...d===null?[]:u(d,14)]}function $(e,i){if(i.length===0){f(e.stdout,u(o.none,
2));return s.ok}const t=n=>g(e.env,e.selfPath,n);const r=U(e.home);f(e.stdout,[...u(o.heading(r.kind==="ok"?r.session.account??null:null),2),...i.flatMap(n=>R(e,
n)),"",...u(o.toRevoke(t(a.machinesRevoke(o.shape))),2),...i.some(n=>n.keyBlocked)?u(o.toAllow(t(a.machinesAllow(o.shape))),2):[]]);return s.ok}async function B(e,i,t){
const r=v(t);const{canRead:n,canUpload:l}=t;const d=t.key!==null;if(N(e)){const p=n===l?o.willRevoke:n?o.willRevokeReader:o.willRevokeUploader;f(e.stdout,[...u(
[p(r),...t.current?[o.isThis]:[],...d?[o.willBlock]:[]].join(" "),2),""]);if(!await E(e,o.revokeQuestion))return W(e)}const k=await b(e,i,"revoke",t);if(k!==null)
return k;f(e.stdout,[...u([o.didRevoke(r),...n||l?[o.stopped(n,l)]:[]].join(" "),2),...d?u(o.blocked(g(e.env,e.selfPath,a.machinesAllow(t.shortId))),2):[]]);return s.
ok}async function S(e,i,t){const r=v(t);if(!t.keyBlocked){f(e.stdout,u(o.noBlockedKey(r),2));return s.ok}if(N(e)){f(e.stdout,[...u(o.willAllow(r),2),""]);if(!await E(
e,o.allowQuestion))return W(e)}const n=await b(e,i,"allow",t);if(n!==null)return n;f(e.stdout,[...u(o.didAllow(r),2),...u(o.allowNext,2)]);return s.ok}function W(e){
f(e.stdout,["",...u(o.unchanged,2)]);return s.ok}async function b(e,i,t,r){const n=(t==="revoke"?a.machinesRevoke:a.machinesAllow)(r.id);const l=await M(e,i,`/c\
li/machines/${t}`,{id:r.id});if(l.kind==="ok")return l.doc[t==="revoke"?"revoked":"allowed"]===true?null:c(e,{kind:"failed"},n,true);if(l.kind!=="refused")return c(
e,l,n,true);if(l.error==="machine_revoked")return h(e,s.failure,"MACHINE_OWN_KEY",o.ownKeyWhat,o.ownKeyWhy);if(l.error==="not_found")return h(e,s.failure,"MACHI\
NE_NOT_FOUND",o.notFoundWhat(v(r)),o.notFoundWhy,o.listFix,[a.machines]);return c(e,l,n,true)}export{T as howSignedIn,z as machines};
