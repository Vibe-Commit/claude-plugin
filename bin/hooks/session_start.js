import{randomBytes as P}from"node:crypto";import{existsSync as $,lstatSync as v,mkdirSync as C,readFileSync as d,writeFileSync as w}from"node:fs";import{dirname as F,
join as m}from"node:path";import{grantsUnreadable as L,isCaptureAllowed as a,isLocalSlug as k,namesARepository as M,readAccountState as R}from"../consent.js";import{
endingSoon as A,metaFor as D}from"../credential_meta.js";import{loadCredential as G}from"../credential.js";import{onceRepoSlug as b,strictRepoSlug as N}from"../git.js";
import{isOffThere as E,refreshAccountGrants as T}from"./session_grants.js";import{noteHookClones as W}from"../hook_clones.js";import{installChannel as j,installCaptureHooks as H}from"../install.js";
import{cloneMarkerPath as S}from"../paths.js";import{credentialFingerprint as J}from"../post.js";import{resolveProjectKeys as _}from"../project.js";import{readingEndsSoonMs as U}from"../reading_end.js";
const K="capture-clone-id";function B(n){const t=m(n,K);const o=()=>{try{const r=d(t,"utf8").trim();return/^[0-9a-f]{32}$/.test(r)?r:null}catch{return null}};const i=o();
if(i!==null)return i;try{w(t,`${P(16).toString("hex")}
`,{flag:"wx",mode:384})}catch{}return o()}function I(n,t){return S(n,t,"installed")}function h(n,t){try{const o=JSON.parse(d(I(n,t),"utf8"));return{wrote:o.wrote===
true}}catch{return null}}function q(n,t,o){try{const i=I(n,t);C(F(i),{recursive:true,mode:448});w(i,`${JSON.stringify({at:new Date().toISOString(),wrote:o})}
`,{flag:"wx",mode:384})}catch{}}function p(n,t){if(n.selfPath===""||j(n.env,n.selfPath).kind==="plugin"){return{state:null,cloneKey:""}}const o=B(t.consent);if(o===
null)return{state:null,cloneKey:""};const i=h(n.home,o);if(i!==null){const l=i.wrote&&!$(S(n.home,o,"hooks_added"));return{state:l?"hooks_added":null,cloneKey:o}}
const r=H(t.worktree,n.selfPath,{plainWriteOnly:true});const s=[r.commit.kind,r.rewrite.kind];if(s.includes("hooks-path"))return{state:"hooks_path_set",cloneKey:o};
if(s.includes("foreign"))return{state:"own_commit_hook",cloneKey:o};if(s.includes("failed"))return{state:null,cloneKey:o};const u=l=>l.kind==="installed"||l.kind===
"chained";const e=u(r.commit)||u(r.rewrite);if(e)W(n.home,[t.worktree]);q(n.home,o,e);return{state:e?"hooks_added":null,cloneKey:o}}function un(n,t,o){try{if(t.
kind!=="repo"||n.selfPath==="")return;const i=new Set;for(const r of[...t.worktrees,t.ledgerKey]){if(o!==void 0&&!o())return;try{const s=`${n.home}\0${r}`;const u=c.
get(s);if(u!==void 0){if(O(u.consent)===u.cloneKey&&y(r)===u.dotGit){i.add(u.consent);continue}c.delete(s)}const e=_(r);if(e===null||i.has(e.consent))continue;i.
add(e.consent);const l=O(e.consent);if(l!==null&&h(n.home,l)!==null){c.set(s,{consent:e.consent,cloneKey:l,dotGit:y(r)});continue}const g=N(e.worktree);if(g===null)
continue;if(!a(n.home,e,()=>t.slug)||!a(n.home,e,()=>g))continue;const{cloneKey:f}=p(n,e);if(f!==""&&h(n.home,f)!==null)c.set(s,{consent:e.consent,cloneKey:f,dotGit:y(
r)})}catch{}}}catch{}}function O(n){try{const t=d(m(n,K),"utf8").trim();return/^[0-9a-f]{32}$/.test(t)?t:null}catch{return null}}function y(n){try{const t=m(n,"\
.git");const o=v(t);return`${o.dev}:${o.ino}:${o.isFile()?d(t,"utf8").trim():""}`}catch{return""}}const c=new Map;async function dn(n){const t=_(n.cwd);if(t===null)
return null;const o=b(t.worktree);if(n.agentId==="cursor"||n.agentId==="antigravity"){if(a(n.home,t,o))p(n,t);return null}if(L(n.home)&&!k(o())){return n.notice(
"grants_unreadable")}const i=a(n.home,t,o);const r=i?p(n,t):null;if(!i){const e=R(n.home);const l=e.stale&&e.account!==null&&e.account.owners.length+e.account.repos.
length>0;if(!l&&!E(n.home,e))return null;if(k(o()))return null}const s=G({env:n.env,home:n.home});if(s.kind==="ok"){const e=await T({env:n.env,home:n.home,credential:s.
credential,...i&&M(n.home,o())?{repo:o()}:{},...n.fetch===void 0?{}:{fetch:n.fetch},...n.now===void 0?{}:{now:n.now},...n.budgetLeftMs===void 0?{}:{budgetLeftMs:n.
budgetLeftMs}});if(e!==null){const l=n.notice("account_grants_unnamed",void 0,void 0,void 0,e);if(l!==null)return l}}if(!i||r===null)return null;if(s.kind!=="ok"){
const e=n.notice("not_connected");if(e!==null)return e}else{const e=A(D(n.home,J(s.credential)),Date.now());if(e!==null){const l=n.notice("credential_ending",s.
credential,e);if(l!==null)return l}}const u=U(n.home,(n.now??(()=>new Date))().getTime());if(u!==null){const e=n.notice("reading_ending",void 0,new Date(u).toISOString());
if(e!==null)return e}if(r.state===null)return null;return n.notice(r.state,void 0,void 0,r.cloneKey)}export{B as cloneId,un as installForWorkerTarget,p as installOnce,dn as sessionStartPayload};
