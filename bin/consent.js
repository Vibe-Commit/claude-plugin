import{chmodSync as H,existsSync as M,mkdirSync as I,readFileSync as v}from"node:fs";import{dirname as J}from"node:path";import{writeFileAtomic as G}from"./atomic_write.js";
import{inTurn as C}from"./choices_lock.js";import{modeAt as U}from"./mode.js";import{excludedFolders as ee,grantedFolders as W}from"./folder_grants.js";import{noteChoices as Y}from"./off_times.js";
import{credentialsPath as ne,foldersPath as z,grantsAccountPath as q,grantsPath as F,projectsPath as h,rootDir as K,savedAccountPath as te}from"./paths.js";import{
stripTrailing as re}from"./text_tail.js";import{isPrintableName as D}from"./printable.js";function j(e){let n;try{n=v(h(e),"utf8")}catch{return{}}try{const r=JSON.
parse(n);if(r===null||typeof r!=="object"||Array.isArray(r))return{};const t={};for(const[o,s]of Object.entries(r)){if(s!==null&&typeof s==="object"&&!Array.isArray(
s)){const u=s.at;t[o]={at:typeof u==="string"?u:""}}}return t}catch{return{}}}function E(e,n){if(n===null)return false;return Object.prototype.hasOwnProperty.call(
j(e),n)}function he(e,n,r){const t=h(e);I(J(t),{recursive:true,mode:448});H(K(e),448);C(e,()=>{const o={...j(e),[n]:{at:r.toISOString()}};const s=`${JSON.stringify(
o,null,2)}
`;return{value:void 0,write:()=>G(t,s,384)}})}function Ee(e,n){if(!E(e,n))return false;const r=h(e);const t=s=>{const u={...s};delete u[n];G(r,`${JSON.stringify(
u,null,2)}
`,384)};const o=()=>{if(!E(e,n))return false;t(j(e));return true};C(e,()=>{const s=j(e);return{value:void 0,write:()=>t(s),offAgain:o}});return true}const k={disclosed_at:null,
owners:[],repos:[],excluded:[],refused:[],pending:[],synced_at:null};function a(e){return e.trim().toLowerCase()}function _(e){return re(a(e),"/")}function m(e){
return e.startsWith("local:")}function Pe(e,n){return n!==""&&(!m(n)||U(e)==="local")}function N(e){const n=e.lastIndexOf("/");return n<=0?"":e.slice(0,n)}function b(e,n){
if(!Array.isArray(e))return null;const r=[];for(const t of e){if(typeof t!=="string")return null;const o=n(t);if(o!==""&&!r.includes(o))r.push(o)}return r}const oe=new Set(
["grant","revoke","exclude","include"]);function se(e){if(e===void 0)return[];if(!Array.isArray(e))return null;const n=[];for(const r of e){if(r===null||typeof r!==
"object"||Array.isArray(r))return null;const{op:t,kind:o,value:s,at:u}=r;if(typeof t!=="string"||!oe.has(t))return null;if(o!=="owner"&&o!=="repo")return null;if(typeof s!==
"string"||typeof u!=="string")return null;if((t==="exclude"||t==="include")&&o!=="repo")return null;const d=o==="owner"?_(s):a(s);if(d==="")return null;n.push({
op:t,kind:o,value:d,at:u})}return n}const ue=new Set(["disclosed_at","owners","repos","excluded","refused","pending","synced_at"]);function L(e){const n=[];let r;
try{r=v(F(e),"utf8")}catch(t){return{read:t.code==="ENOENT"?{kind:"missing"}:{kind:"unreadable"},extras:n}}try{const t=JSON.parse(r);if(t===null||typeof t!=="ob\
ject"||Array.isArray(t))return{read:{kind:"unreadable"},extras:n};const o=t;const s=b(o.owners,_);const u=b(o.repos,a);const d=b(o.excluded,a);const f=b(o.refused,
a);const g=se(o.pending);const l=o.synced_at===void 0?null:o.synced_at;const y=o.disclosed_at;if(s===null||u===null||d===null||f===null||g===null){return{read:{
kind:"unreadable"},extras:n}}if(y!==null&&typeof y!=="string")return{read:{kind:"unreadable"},extras:n};if(l!==null&&typeof l!=="string")return{read:{kind:"unre\
adable"},extras:n};return{read:{kind:"ok",grants:{disclosed_at:y,owners:s,repos:u,excluded:d,refused:f,pending:g,synced_at:l}},extras:Object.entries(o).filter(([
x])=>!ue.has(x))}}catch{return{read:{kind:"unreadable"},extras:n}}}function w(e){return L(e).read}function Ge(e){return w(e).kind==="unreadable"}function ce(e){
return!m(e)}const P={account:null,refused:[],stale:false,last_get_at:null};function T(e){return e===null?null:e.filter(D)}function ie(e){if(e===null)return null;
if(typeof e!=="object"||Array.isArray(e))return void 0;const n=e;const r=T(b(n.owners,_));const t=T(b(n.repos,a));const o=T(b(n.excluded,a));if(r===null||t===null||
o===null)return void 0;if(typeof n.epoch!=="number"||!Number.isSafeInteger(n.epoch)||n.epoch<0)return void 0;if(typeof n.synced_at!=="string")return void 0;return{
owners:r,repos:t,excluded:o,epoch:n.epoch,synced_at:n.synced_at}}function de(e){if(e===null||typeof e!=="object")return null;const n=Object.entries(e).flatMap(([
r,t])=>{if(!D(r)||!Number.isFinite(t?.at))return[];return[[r,{at:t.at,...t.open===true?{open:true}:{},...t.again===true?{again:true}:{},...t.never===true?{never:true}:
{}}]]});return n.length===0?null:Object.fromEntries(n)}function S(e){try{const n=q(e);const r=M(n)||M(ne(e))?n:te(e);const t=JSON.parse(v(r,"utf8"));if(t===null||
typeof t!=="object"||Array.isArray(t))return P;const o=t;const s=o.account===void 0?null:ie(o.account);const u=o.refused===void 0?[]:T(b(o.refused,a));const d=o.
last_get_at===void 0?null:o.last_get_at;if(s===void 0||u===null)return P;if(o.stale!==void 0&&typeof o.stale!=="boolean")return P;if(d!==null&&typeof d!=="strin\
g")return P;const f=de(o.held);const g=Object.entries(o.lost??{}).filter(l=>D(l[0])&&Number.isFinite(l[1]));return{account:s,refused:u,stale:o.stale===true,last_get_at:d,
...f===null?{}:{held:f},...g.length===0?{}:{lost:Object.fromEntries(g)},...typeof o.failed==="number"&&o.failed>0?{failed:o.failed}:{}}}catch{return P}}function le(e,n,r){
const t={account:n.account===null?null:{owners:[...new Set(n.account.owners.map(_).filter(s=>s!==""))],repos:[...new Set(n.account.repos.map(a).filter(s=>s!==""))],
excluded:[...new Set(n.account.excluded.map(a).filter(s=>s!==""))],epoch:n.account.epoch,synced_at:n.account.synced_at},refused:[...new Set(n.refused.map(a).filter(
s=>s!==""&&!m(s)))],stale:n.stale,last_get_at:n.last_get_at,...Object.keys(n.held??{}).length===0?{}:{held:n.held},...Object.keys(n.lost??{}).length===0?{}:{lost:n.
lost},...(n.failed??0)>0?{failed:n.failed}:{}};const o=q(e);Y(e,"account",true);I(J(o),{recursive:true,mode:448});G(o,`${JSON.stringify(t,null,2)}
`,384);Y(e,"account",false,r)}function Fe(e,n){if(n===null||n===void 0||!Number.isSafeInteger(n)||n<0)return;try{const r=S(e);if(r.stale)return;if(n===(r.account?.
epoch??0))return;le(e,{...r,stale:true})}catch{}}function R(e,n){return e!==null&&(e.repos.includes(n)||e.owners.includes(N(n)))}function ae(e,n){const r=S(e);return r.
account!==null&&!R(r.account,n)}function Te(e,n){const r=w(e);const t=a(n);return!m(t)&&r.kind==="ok"&&r.grants.synced_at!==null&&ae(e,t)&&!V(r.grants.pending,t)}
function V(e,n){const r=N(n);return e.some(t=>t.op==="grant"&&(t.kind==="repo"?t.value===n:t.value===r))}function Ie(e){const n=w(e);if(n.kind!=="ok"||n.grants.
synced_at===null)return false;const r=S(e);return n.grants.pending.some(t=>t.op==="grant"&&!R(r.account,t.kind==="repo"?t.value:`${t.value}/`))}function Je(e){const n=w(
e);if(n.kind==="unreadable")return null;const{owners:r,repos:t,excluded:o,refused:s,pending:u}=n.kind==="ok"?n.grants:k;const d=u.flatMap(({op:f,kind:g,value:l})=>f===
"include"||f==="grant"?[g==="repo"?l:`${l}/`]:[]);return{owners:r,repos:t,excluded:[...new Set([...o,...s])],asked:[...new Set(d)],...B(h(e))?{}:{clones:Object.
keys(j(e))},...B(z(e))?{}:{folders:W(e),foldersOff:ee(e)}}}function B(e){try{const n=JSON.parse(v(e,"utf8"));return n===null||typeof n!=="object"||Array.isArray(
n)}catch(n){return n.code!=="ENOENT"}}const Ce=(e,n)=>n==="clones"?h(e):n.startsWith("folders")?z(e):F(e);function De(e){const{account:n,refused:r,held:t={},lost:o={}}=S(
e);const s=(n?.repos??[]).filter(u=>o[`${N(u)}/`]!==void 0).map(u=>`=${u}`);return{excluded:[...new Set([...r,...n?.excluded??[]])],held:Object.keys(t).filter(u=>t[u].
open!==true&&t[u].never!==true),lost:[...Object.keys(o),...s]}}function fe({owners:e=[],repos:n=[],excluded:r=[],clones:t=[]},o,s,u){const d=o.some(f=>t.includes(
f));if(m(s))return d?"on":"none";if(r.includes(s)||u.includes(s))return"off";return d||n.includes(s)||e.includes(N(s))?"on":"none"}function Q(e,n,r){if(n===null)
return false;const t=E(e,n.consent);const o=w(e);const s=()=>a(typeof r==="function"?r():r);if(o.kind==="unreadable")return ce(s())?false:t;const u=o.kind==="ok"?
o.grants:k;const d=S(e);const f=[u.excluded,u.refused,d.refused,d.account?.excluded??[]];const g=f.some(x=>x.length>0);const l=!t&&u.synced_at!==null&&u.pending.
some(x=>x.op==="grant");if(!g&&!l&&(t||u.owners.length===0&&u.repos.length===0))return t;const y=s();if(m(y))return t;if(!t&&u.synced_at!==null&&V(u.pending,y)&&
!R(d.account,y))return false;return fe({owners:u.owners,repos:u.repos,excluded:f.flat(),clones:t?[n.consent]:[]},[n.consent],y,[])==="on"}function Le(e,n){const r=w(
e);if(r.kind!=="ok")return false;const t=a(n);const o=S(e);const s=[r.grants.excluded,r.grants.refused,o.refused,o.account?.excluded??[]].some(u=>u.includes(t));
if(s)return false;return r.grants.repos.includes(t)||r.grants.owners.includes(N(t))}function Re(e){if(Object.keys(j(e)).length>0)return true;if(W(e).length>0)return true;
const n=w(e);if(n.kind==="unreadable")return true;const r=n.kind==="ok"?n.grants:k;return r.repos.length>0||r.owners.length>0}function $e(e,n,r){if(Q(e,n,r))return"\
granted";const t=w(e);const o=a(typeof r==="function"?r():r);if(m(o))return"undecided";if(t.kind==="unreadable")return"denied";const s=t.kind==="ok"?t.grants:k;
const u=S(e);const d=[s.excluded,s.refused,u.refused,u.account?.excluded??[]];if(d.some(g=>g.includes(o)))return"denied";const f=E(e,n.consent)||s.repos.includes(
o)||s.owners.includes(N(o));return f?"held":"undecided"}function He(e,n,r){if(Q(e,n,r))return"granted";const t=w(e);if(t.kind==="unreadable")return"wait";const o=t.
kind==="ok"?t.grants:k;const s=a(r);if(o.excluded.includes(s)||o.refused.includes(s))return"gone";const u=E(e,n.consent)||o.repos.includes(s)||o.owners.includes(
N(s));return u?"wait":"gone"}const $="pending_offer";const pe=new Set(["owner","repo","folder"]);function X(e,n){if(e==="owner")return _(n);if(e==="repo")return a(
n);return n}function Z(e){const n=new Set;const r=[];for(const t of e){const o=X(t.kind,t.value);if(o==="")continue;const s=JSON.stringify([t.kind,o]);if(n.has(
s))continue;n.add(s);r.push({kind:t.kind,value:o})}return r}function ge(e){if(!Array.isArray(e))return null;const n=[];for(const r of e){if(r===null||typeof r!==
"object"||Array.isArray(r))return null;const{kind:t,value:o}=r;if(typeof t!=="string"||!pe.has(t)||typeof o!=="string")return null;const s=X(t,o);if(s==="")return null;
n.push({kind:t,value:s})}return Z(n)}function Me(e){let n;try{n=v(F(e),"utf8")}catch{return[]}try{const r=JSON.parse(n);if(r===null||typeof r!=="object"||Array.
isArray(r))return[];return ge(r[$])??[]}catch{return[]}}class ye extends Error{constructor(){super("grants.json is present and cannot be read");this.name="Grant\
sUnreadableError"}}function xe(e,n){const r=(i,p)=>p.filter(A=>!i.includes(A));const[t,o,s]=[r(e.excluded,n.excluded),r(n.owners,e.owners),r(n.repos,e.repos)];const u=(i,p)=>i.
op===p.op&&i.kind===p.kind&&i.value===p.value;const d=n.pending.filter(i=>(i.op==="exclude"||i.op==="revoke")&&!e.pending.some(p=>u(p,i)));if(t.length+o.length+
s.length+d.length===0)return void 0;const f=(i,p,A)=>[...new Set([...A,...d.filter(c=>c.op===i&&c.kind===p).map(({value:c})=>c)])];const[g,l,y]=[f("exclude","re\
po",t),f("revoke","owner",o),f("revoke","repo",s)];const x=i=>d.some(p=>p.kind===i.kind&&p.value===i.value&&i.op===(p.op==="exclude"?"include":"grant"));return i=>{
const p=d.filter(c=>!i.pending.some(O=>u(O,c)));const A=r(i.excluded,g).length===0&&!l.some(c=>i.owners.includes(c))&&!y.some(c=>i.repos.includes(c));if(A&&p.length===
0&&!i.pending.some(x))return void 0;return{...i,owners:r(l,i.owners),repos:r(y,i.repos),excluded:[...i.excluded,...r(i.excluded,g)],pending:[...i.pending.filter(
c=>!x(c)),...p]}}}function we(e,n,r){const t=F(e);const o=(s,u)=>G(t,`${JSON.stringify(Object.fromEntries([...Object.entries(s),...u]),null,2)}
`,384);return C(e,()=>{const{read:s,extras:u}=L(e);const d=typeof r==="function"?r():r;if(s.kind==="unreadable")throw new ye;const f=U(e)==="local"?{...k,excluded:S(
e).account?.excluded??[]}:k;const g=s.kind==="ok"?s.grants:f;const l=n(g);const y={disclosed_at:l.disclosed_at,owners:[...new Set(l.owners.map(_).filter(c=>c!==
""))],repos:[...new Set(l.repos.map(a).filter(c=>c!==""))],excluded:[...new Set(l.excluded.map(a).filter(c=>c!==""))],refused:[...new Set(l.refused.map(a).filter(
c=>c!==""))],pending:l.pending.flatMap(c=>{const O=c.kind==="owner"?_(c.value):a(c.value);return O===""?[]:[{...c,value:O}]}),synced_at:l.synced_at};I(J(t),{recursive:true,
mode:448});H(K(e),448);const x=d===void 0?u:u.filter(([c])=>c!==$);const i=d===void 0?[]:Z(d.pending_offer??[]);const p=xe(g,y);const A=()=>{const c=L(e);const O=c.
read.kind==="unreadable"?void 0:p?.(c.read.kind==="ok"?c.read.grants:k);if(O===void 0)return false;o(O,c.extras);return true};return{value:y,write:()=>o(y,[...x,
...i.length>0?[[$,i]]:[]]),...p===void 0?{}:{offAgain:A}}})}function Ue(e,n,r){const t=a(n);let o=false;we(e,s=>{o=!s.excluded.includes(t);const u=r===void 0?s:
{...s,pending:r(s.pending)};return o?{...u,excluded:[...s.excluded,t]}:u});return o}function We(e){const n=e.trim().toLowerCase();return n==="y"||n==="yes"}export{P as EMPTY_ACCOUNT_STATE,k as EMPTY_GRANTS,ye as GrantsUnreadableError,R as accountGrants,ae as accountLacks,$e as captureStanding,fe as choiceIn,Je as choicesHere,
Ue as excludeSlug,Ce as fileOfList,he as grantProject,Ge as grantsUnreadable,Re as hasAnyConsent,Ie as holdsAny,We as isAffirmative,Q as isCaptureAllowed,m as isLocalSlug,
E as isProjectAllowed,Pe as namesARepository,_ as normalizeOwner,a as normalizeSlug,Fe as noteGrantEpoch,De as offInAccount,Te as onHereOnly,N as ownerOfSlug,He as queuedRecordStanding,
S as readAccountState,j as readAllowList,w as readGrants,Me as readPendingOffer,Ee as revokeProject,Le as slugGrantedHere,ce as unreadableGrantsDeny,we as updateGrants,
le as writeAccountState};
