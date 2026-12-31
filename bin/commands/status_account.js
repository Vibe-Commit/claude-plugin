import{COMMANDS as g,shortDate as I,STATUS as w,URLS as b}from"../copy/index.js";import{ACCOUNT as L,ACCOUNT_STATUS as t,MACHINES as T}from"../copy/account.js";
import{loadCredential as O}from"../credential.js";import{endDateText as U}from"../credential_meta.js";import{channelCommand as C,signInCommandFor as D}from"../install.js";
import{erasesIn as R,machinesIn as z}from"../oauth/account.js";import{loadSession as _}from"../oauth/session.js";import{credentialFingerprint as F}from"../post.js";
import{terminalSafe as p}from"../printable.js";import{readingEndsAtMs as P,RENEW_WITHIN_MS as $}from"../reading_end.js";import{wrap as i}from"../term.js";import{
requestAccount as y}from"./account_request.js";import{dueText as H}from"./erase.js";import{howSignedIn as W}from"./machines.js";const j=3e3;function on(e){const a=_(
e.home);const s=O({env:e.env,home:e.home});if(a.kind==="ok"&&s.kind==="ok"&&a.session.uploadCredential===F(s.credential)){const{machineId:d}=a.session;if(d!==void 0)
return[w.revokeMachineLabel,C(e.env,e.selfPath,g.machinesRevoke(p(d.slice(0,8))))]}return[w.revokeLabel,b.settings]}async function rn(e,a){if(_(e.home).kind!=="\
ok")return[];const s=n=>C(e.env,e.selfPath,n);const d=D(e.env,e.selfPath);const c=e.now().getTime();const l=n=>["",...i(n,2)];const o=await y(e,{timeoutMs:j,...a},
"/cli/status");if(o.kind==="refused")return[];if(o.kind==="not-authorized"&&o.authorized.kind==="expired"){const{machineRevoked:n,error:r}=o.authorized;return l(
n===true?t.revoked:(r==="sign_in_again"?t.signInAgain:t.readingEnded)(d))}const k=o.kind==="ok"?Date.parse(String(o.doc.reading_ends_at)):Number.NaN;const f=Number.
isFinite(k)?k:P(e.home);const h=f!==null&&f-c<$?U(new Date(f).toISOString()):null;const v=h===null?[]:l(t.readingEnds(h,d));if(o.kind!=="ok")return[...v,...l(t.
unchecked)];const M=z(o.doc.recent_sign_ins);const N=n=>{const r=`${p(n.label)}${n.current?` (${T.thisMachine})`:""}`;const u=n.atMs===null?"":I(n.atMs,c);const m=t.
recentLine(r,u,n.revoked?T.revokedOnly:W(n)??"");const E=n.current||n.revoked;return[...i(m,4),...E?[]:i(t.notYours(s(g.machinesRevoke(n.shortId))),6)]};const S=R(
o.doc.waiting_deletions);const A=n=>{const r=[n.atMs===null?null:I(n.atMs,c),n.agent===null?null:L.agent(n.agent),n.repo].filter(m=>m!==null).map(m=>p(m)).join(
" ");const u=r===""?n.conversation:r;if(n.status!=="waiting")return i(t.deleting(u),4);return[...i(t.waitingLine(u,H(n)),4),...i(t.toCancel(s(g.eraseCancel(n.conversation))),
6)]};return[...v,...M.length===0?[]:[...l(t.recent),...M.flatMap(N)],...S.length===0?[]:[...l(t.waiting),...S.flatMap(A)]]}export{rn as accountStatusLines,on as revokeThisMachine};
