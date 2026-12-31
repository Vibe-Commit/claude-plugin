import{accountNotHere as B,ownerName as k}from"./account_not_here.js";import{normalizeSlug as T,readAccountState as j,readGrants as g,EMPTY_GRANTS as h}from"./consent.js";
import{loadCredential as E}from"./credential.js";import{GRANTS_VERB_BODY_BYTES as M,planSync as R,syncGrants as _}from"./grants_sync.js";import{readPerClone as A}from"./machine_state.js";
import{countPendingRevokes as G}from"./pending_revoke_file.js";import{ingestUrl as I}from"./post.js";import{modeAt as V}from"./mode.js";import{heldNames as v}from"./holds.js";
import{boundIdentity as N}from"./upload_account.js";import{wakeUploader as U}from"./uploader_wake.js";import{STATUS as b}from"./copy/index.js";import{wrap as C}from"./term.js";
import{writeLines as P}from"./commands/context.js";function q(e){const r=[];for(const t of A(e)){if(t.slug===null)continue;const n=T(t.slug);if(n!==""&&!r.includes(
n))r.push(n)}return r}async function ee(e,r,t,n={}){try{const d=E({env:e.env,home:e.home});if(d.kind!=="ok")return{kind:"skipped"};const o=I(e.env);if(o===null)
return{kind:"skipped"};const i=g(e.home);if(i.kind==="unreadable")return{kind:"skipped"};const a=i.kind==="ok"?i.grants:h;const m=q(e.home);const w=a.synced_at===
null&&V(e.home)==="cloud";let l=false;if(w){if(!e.stdinIsTty&&n.unasked!==true||r)return{kind:"skipped"};const f=R(a,m,true);const s=[...f.named.owners.map(k),...f.
named.repos];if(s.length>0&&n.quietFirst!==true){const c=[...C(b.accountSaving(s.join("\n")),2)];if(s.length>3)c.push(...s.map(S=>`    ${S}`));P(e.stdout,[...c,
""]);l=true}}const p=N(e.home,{url:o,env:e.env},d.credential);if(p===null)return{kind:"skipped"};const y=v(e.home).length;const u=await _(o,d.credential,m,{fetch:t.
fetch,home:e.home,now:e.now,identity:p,env:e.env,timeoutMs:t.timeoutMs,maxBodyBytes:M});if(v(e.home).length<y)U(e.selfPath,e.home,e.env);if(u.kind==="rejected"&&
e.env.VIBECOMMIT_DEBUG!==void 0&&e.env.VIBECOMMIT_DEBUG!==""){e.stderr.write(`grants sync rejected (400): ${u.pendingRejected} queued change(s) not accepted
`)}return{kind:"ran",result:u,disclosed:l}}catch{return{kind:"skipped"}}}function D(e,r,t,n,d=0){const o=n.kind==="ran"&&n.result.kind==="rejected"?n.result.pendingRejected:
0;const i=e.pending.length+d;if(r===null)return{account:r,notHere:[],pending:i,pendingRejected:o};return{account:r,notHere:B(e,r,t),pending:i,pendingRejected:o}}
function ne(e,r,t){const n=g(e);if(n.kind==="unreadable")return null;return D(n.kind==="ok"?n.grants:h,j(e).account,r,t,G(e))}export{D as accountView,k as ownerName,ne as readAccountView,ee as syncForVerb};
