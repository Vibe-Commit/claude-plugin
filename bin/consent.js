import{chmodSync as $,existsSync as H,mkdirSync as F,readFileSync as h}from"node:fs";import{dirname as T}from"node:path";import{writeFileAtomic as E}from"./atomic_write.js";
import{inTurn as J}from"./choices_lock.js";import{modeAt as M}from"./mode.js";import{grantedFolders as Q}from"./folder_grants.js";import{credentialsPath as X,grantsAccountPath as U,
grantsPath as R,projectsPath as I,rootDir as Y,savedAccountPath as Z}from"./paths.js";import{stripTrailing as nn}from"./text_tail.js";import{isPrintableName as W}from"./printable.js";
function v(n){let e;try{e=h(I(n),"utf8")}catch{return{}}try{const t=JSON.parse(e);if(t===null||typeof t!=="object"||Array.isArray(t))return{};const r={};for(const[
o,u]of Object.entries(t)){if(u!==null&&typeof u==="object"&&!Array.isArray(u)){const s=u.at;r[o]={at:typeof s==="string"?s:""}}}return r}catch{return{}}}function j(n,e){
if(e===null)return false;return Object.prototype.hasOwnProperty.call(v(n),e)}function An(n,e,t){const r=I(n);F(T(r),{recursive:true,mode:448});$(Y(n),448);J(n,()=>{
const o={...v(n),[e]:{at:t.toISOString()}};const u=`${JSON.stringify(o,null,2)}
`;return{value:void 0,write:()=>E(r,u,384)}})}function On(n,e){if(!j(n,e))return false;const t=I(n);const r=u=>{const s={...u};delete s[e];E(t,`${JSON.stringify(
s,null,2)}
`,384)};const o=()=>{if(!j(n,e))return false;r(v(n));return true};J(n,()=>{const u=v(n);return{value:void 0,write:()=>r(u),offAgain:o}});return true}const S={disclosed_at:null,
owners:[],repos:[],excluded:[],refused:[],pending:[],synced_at:null};function a(n){return n.trim().toLowerCase()}function A(n){return nn(a(n),"/")}function O(n){
return n.startsWith("local:")}function Nn(n,e){return e!==""&&(!O(e)||M(n)==="local")}function N(n){const e=n.lastIndexOf("/");return e<=0?"":n.slice(0,e)}function w(n,e){
if(!Array.isArray(n))return null;const t=[];for(const r of n){if(typeof r!=="string")return null;const o=e(r);if(o!==""&&!t.includes(o))t.push(o)}return t}const en=new Set(
["grant","revoke","exclude","include"]);function tn(n){if(n===void 0)return[];if(!Array.isArray(n))return null;const e=[];for(const t of n){if(t===null||typeof t!==
"object"||Array.isArray(t))return null;const{op:r,kind:o,value:u,at:s}=t;if(typeof r!=="string"||!en.has(r))return null;if(o!=="owner"&&o!=="repo")return null;if(typeof u!==
"string"||typeof s!=="string")return null;if((r==="exclude"||r==="include")&&o!=="repo")return null;const d=o==="owner"?A(u):a(u);if(d==="")return null;e.push({
op:r,kind:o,value:d,at:s})}return e}const rn=new Set(["disclosed_at","owners","repos","excluded","refused","pending","synced_at"]);function C(n){const e=[];let t;
try{t=h(R(n),"utf8")}catch(r){return{read:r.code==="ENOENT"?{kind:"missing"}:{kind:"unreadable"},extras:e}}try{const r=JSON.parse(t);if(r===null||typeof r!=="ob\
ject"||Array.isArray(r))return{read:{kind:"unreadable"},extras:e};const o=r;const u=w(o.owners,A);const s=w(o.repos,a);const d=w(o.excluded,a);const p=w(o.refused,
a);const y=tn(o.pending);const g=o.synced_at===void 0?null:o.synced_at;const f=o.disclosed_at;if(u===null||s===null||d===null||p===null||y===null){return{read:{
kind:"unreadable"},extras:e}}if(f!==null&&typeof f!=="string")return{read:{kind:"unreadable"},extras:e};if(g!==null&&typeof g!=="string")return{read:{kind:"unre\
adable"},extras:e};return{read:{kind:"ok",grants:{disclosed_at:f,owners:u,repos:s,excluded:d,refused:p,pending:y,synced_at:g}},extras:Object.entries(o).filter(([
x])=>!rn.has(x))}}catch{return{read:{kind:"unreadable"},extras:e}}}function k(n){return C(n).read}function vn(n){return k(n).kind==="unreadable"}function on(n){
return!O(n)}const P={account:null,refused:[],stale:false,last_get_at:null};function G(n){return n===null?null:n.filter(W)}function un(n){if(n===null)return null;
if(typeof n!=="object"||Array.isArray(n))return void 0;const e=n;const t=G(w(e.owners,A));const r=G(w(e.repos,a));const o=G(w(e.excluded,a));if(t===null||r===null||
o===null)return void 0;if(typeof e.epoch!=="number"||!Number.isSafeInteger(e.epoch)||e.epoch<0)return void 0;if(typeof e.synced_at!=="string")return void 0;return{
owners:t,repos:r,excluded:o,epoch:e.epoch,synced_at:e.synced_at}}function sn(n){if(n===null||typeof n!=="object")return null;const e=Object.entries(n).flatMap(([
t,r])=>{if(!W(t)||!Number.isFinite(r?.since)||!Number.isFinite(r?.at))return[];return[[t,{since:r.since,at:r.at,...r.open===true?{open:true}:{},...r.again===true?
{again:true}:{}}]]});return e.length===0?null:Object.fromEntries(e)}function m(n){try{const e=U(n);const t=H(e)||H(X(n))?e:Z(n);const r=JSON.parse(h(t,"utf8"));
if(r===null||typeof r!=="object"||Array.isArray(r))return P;const o=r;const u=o.account===void 0?null:un(o.account);const s=o.refused===void 0?[]:G(w(o.refused,
a));const d=o.last_get_at===void 0?null:o.last_get_at;if(u===void 0||s===null)return P;if(o.stale!==void 0&&typeof o.stale!=="boolean")return P;if(d!==null&&typeof d!==
"string")return P;const p=sn(o.held);return{account:u,refused:s,stale:o.stale===true,last_get_at:d,...p===null?{}:{held:p},...typeof o.failed==="number"&&o.failed>
0?{failed:o.failed}:{}}}catch{return P}}function z(n,e){const t={account:e.account===null?null:{owners:[...new Set(e.account.owners.map(A).filter(o=>o!==""))],repos:[
...new Set(e.account.repos.map(a).filter(o=>o!==""))],excluded:[...new Set(e.account.excluded.map(a).filter(o=>o!==""))],epoch:e.account.epoch,synced_at:e.account.
synced_at},refused:[...new Set(e.refused.map(a).filter(o=>o!==""&&!O(o)))],stale:e.stale,last_get_at:e.last_get_at,...Object.keys(e.held??{}).length===0?{}:{held:e.
held},...(e.failed??0)>0?{failed:e.failed}:{}};const r=U(n);F(T(r),{recursive:true,mode:448});E(r,`${JSON.stringify(t,null,2)}
`,384)}function jn(n,e){const t=a(e);if(t===""||O(t))return;try{const r=m(n);if(r.refused.includes(t))return;z(n,{...r,refused:[...r.refused,t]})}catch{}}function Pn(n,e){
if(e===null||e===void 0||!Number.isSafeInteger(e)||e<0)return;try{const t=m(n);if(t.stale)return;if(e===(t.account?.epoch??0))return;z(n,{...t,stale:true})}catch{}}
function D(n,e){return n!==null&&(n.repos.includes(e)||n.owners.includes(N(e)))}function cn(n,e){const t=m(n);return t.account!==null&&!D(t.account,e)}function hn(n,e){
const t=k(n);const r=a(e);return!O(r)&&t.kind==="ok"&&t.grants.synced_at!==null&&cn(n,r)&&!q(t.grants.pending,r)}function q(n,e){const t=N(e);return n.some(r=>r.
op==="grant"&&(r.kind==="repo"?r.value===e:r.value===t))}function En(n){const e=k(n);if(e.kind!=="ok"||e.grants.synced_at===null)return false;const t=m(n);return e.
grants.pending.some(r=>r.op==="grant"&&!D(t.account,r.kind==="repo"?r.value:`${r.value}/`))}function K(n,e,t){if(e===null)return false;const r=j(n,e.consent);const o=k(
n);const u=()=>a(typeof t==="function"?t():t);if(o.kind==="unreadable")return on(u())?false:r;const s=o.kind==="ok"?o.grants:S;const d=m(n);const p=[s.excluded,
s.refused,d.refused,d.account?.excluded??[]];const y=p.some(x=>x.length>0);const g=!r&&s.synced_at!==null&&s.pending.some(x=>x.op==="grant");if(!y&&!g&&(r||s.owners.
length===0&&s.repos.length===0))return r;const f=u();if(O(f))return r;if(p.some(x=>x.includes(f)))return false;if(!r&&s.synced_at!==null&&q(s.pending,f)&&!D(d.account,
f))return false;return r||s.repos.includes(f)||s.owners.includes(N(f))}function Gn(n,e){const t=k(n);if(t.kind!=="ok")return false;const r=a(e);const o=m(n);const u=[
t.grants.excluded,t.grants.refused,o.refused,o.account?.excluded??[]].some(s=>s.includes(r));if(u)return false;return t.grants.repos.includes(r)||t.grants.owners.
includes(N(r))}function Fn(n){if(Object.keys(v(n)).length>0)return true;if(Q(n).length>0)return true;const e=k(n);if(e.kind==="unreadable")return true;const t=e.
kind==="ok"?e.grants:S;return t.repos.length>0||t.owners.length>0}function Tn(n,e,t){if(K(n,e,t))return"granted";const r=k(n);const o=a(typeof t==="function"?t():
t);if(O(o))return"undecided";if(r.kind==="unreadable")return"denied";const u=r.kind==="ok"?r.grants:S;const s=m(n);const d=[u.excluded,u.refused,s.refused,s.account?.
excluded??[]];if(d.some(y=>y.includes(o)))return"denied";const p=j(n,e.consent)||u.repos.includes(o)||u.owners.includes(N(o));return p?"held":"undecided"}function Jn(n,e,t){
if(K(n,e,t))return"granted";const r=k(n);if(r.kind==="unreadable")return"wait";const o=r.kind==="ok"?r.grants:S;const u=a(t);if(o.excluded.includes(u)||o.refused.
includes(u))return"gone";const s=j(n,e.consent)||o.repos.includes(u)||o.owners.includes(N(u));return s?"wait":"gone"}const L="pending_offer";const dn=new Set(["\
owner","repo","folder"]);function V(n,e){if(n==="owner")return A(e);if(n==="repo")return a(e);return e}function B(n){const e=new Set;const t=[];for(const r of n){
const o=V(r.kind,r.value);if(o==="")continue;const u=JSON.stringify([r.kind,o]);if(e.has(u))continue;e.add(u);t.push({kind:r.kind,value:o})}return t}function an(n){
if(!Array.isArray(n))return null;const e=[];for(const t of n){if(t===null||typeof t!=="object"||Array.isArray(t))return null;const{kind:r,value:o}=t;if(typeof r!==
"string"||!dn.has(r)||typeof o!=="string")return null;const u=V(r,o);if(u==="")return null;e.push({kind:r,value:u})}return B(e)}function Rn(n){let e;try{e=h(R(n),
"utf8")}catch{return[]}try{const t=JSON.parse(e);if(t===null||typeof t!=="object"||Array.isArray(t))return[];return an(t[L])??[]}catch{return[]}}class ln extends Error{constructor(){
super("grants.json is present and cannot be read");this.name="GrantsUnreadableError"}}function fn(n,e){const t=(i,l)=>l.filter(_=>!i.includes(_));const[r,o,u]=[
t(n.excluded,e.excluded),t(e.owners,n.owners),t(e.repos,n.repos)];const s=(i,l)=>i.op===l.op&&i.kind===l.kind&&i.value===l.value;const d=e.pending.filter(i=>(i.
op==="exclude"||i.op==="revoke")&&!n.pending.some(l=>s(l,i)));if(r.length+o.length+u.length+d.length===0)return void 0;const p=(i,l,_)=>[...new Set([..._,...d.filter(
c=>c.op===i&&c.kind===l).map(({value:c})=>c)])];const[y,g,f]=[p("exclude","repo",r),p("revoke","owner",o),p("revoke","repo",u)];const x=i=>d.some(l=>l.kind===i.
kind&&l.value===i.value&&i.op===(l.op==="exclude"?"include":"grant"));return i=>{const l=d.filter(c=>!i.pending.some(b=>s(b,c)));const _=t(i.excluded,y).length===
0&&!g.some(c=>i.owners.includes(c))&&!f.some(c=>i.repos.includes(c));if(_&&l.length===0&&!i.pending.some(x))return void 0;return{...i,owners:t(g,i.owners),repos:t(
f,i.repos),excluded:[...i.excluded,...t(i.excluded,y)],pending:[...i.pending.filter(c=>!x(c)),...l]}}}function pn(n,e,t){const r=R(n);const o=(u,s)=>E(r,`${JSON.
stringify(Object.fromEntries([...Object.entries(u),...s]),null,2)}
`,384);return J(n,()=>{const{read:u,extras:s}=C(n);const d=typeof t==="function"?t():t;if(u.kind==="unreadable")throw new ln;const p=M(n)==="local"?{...S,excluded:m(
n).account?.excluded??[]}:S;const y=u.kind==="ok"?u.grants:p;const g=e(y);const f={disclosed_at:g.disclosed_at,owners:[...new Set(g.owners.map(A).filter(c=>c!==
""))],repos:[...new Set(g.repos.map(a).filter(c=>c!==""))],excluded:[...new Set(g.excluded.map(a).filter(c=>c!==""))],refused:[...new Set(g.refused.map(a).filter(
c=>c!==""))],pending:g.pending.flatMap(c=>{const b=c.kind==="owner"?A(c.value):a(c.value);return b===""?[]:[{...c,value:b}]}),synced_at:g.synced_at};F(T(r),{recursive:true,
mode:448});$(Y(n),448);const x=d===void 0?s:s.filter(([c])=>c!==L);const i=d===void 0?[]:B(d.pending_offer??[]);const l=fn(y,f);const _=()=>{const c=C(n);const b=c.
read.kind==="unreadable"?void 0:l?.(c.read.kind==="ok"?c.read.grants:S);if(b===void 0)return false;o(b,c.extras);return true};return{value:f,write:()=>o(f,[...x,
...i.length>0?[[L,i]]:[]]),...l===void 0?{}:{offAgain:_}}})}function In(n,e,t){const r=a(e);let o=false;pn(n,u=>{o=!u.excluded.includes(r);const s=t===void 0?u:
{...u,pending:t(u.pending)};return o?{...s,excluded:[...u.excluded,r]}:s});return o}function Cn(n){const e=n.trim().toLowerCase();return e==="y"||e==="yes"}export{P as EMPTY_ACCOUNT_STATE,S as EMPTY_GRANTS,ln as GrantsUnreadableError,D as accountGrants,cn as accountLacks,Tn as captureStanding,In as excludeSlug,An as grantProject,
vn as grantsUnreadable,Fn as hasAnyConsent,En as holdsAny,Cn as isAffirmative,K as isCaptureAllowed,O as isLocalSlug,j as isProjectAllowed,Nn as namesARepository,
A as normalizeOwner,a as normalizeSlug,Pn as noteGrantEpoch,hn as onHereOnly,N as ownerOfSlug,Jn as queuedRecordStanding,m as readAccountState,v as readAllowList,
k as readGrants,Rn as readPendingOffer,jn as recordRefused,On as revokeProject,Gn as slugGrantedHere,on as unreadableGrantsDeny,pn as updateGrants,z as writeAccountState};
