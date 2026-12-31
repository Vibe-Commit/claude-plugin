import{existsSync as k}from"node:fs";import{dirname as C}from"node:path";import{EMPTY_GRANTS as w,GrantsUnreadableError as G,isLocalSlug as g,normalizeSlug as u,
ownerOfSlug as a,readAccountState as x,readAllowList as S,readGrants as f,readPendingOffer as y,slugGrantedHere as b,updateGrants as j}from"./consent.js";import{
excludedFolders as z,folderStandingOf as h,grantedFolders as O}from"./folder_grants.js";import{projectsPath as E}from"./paths.js";import{resolveProjectKeys as F}from"./project.js";
import{readStoppedFolders as N,readUndecidedNames as A}from"./session_targets.js";import{remoteSlugOfCommonDir as M}from"./git.js";import{PICKER as U}from"./copy/index.js";
function D(e){return Object.keys(S(e)).map(n=>({commonDir:n,slug:M(n)}))}function _(e){const n=f(e);if(n.kind==="unreadable")return{kind:"unreadable"};const r=n.
kind==="ok"?n.grants:w;const s=D(e);const d=new Set(r.excluded);const l=r.owners;const i=new Map;for(const o of r.repos){if(!d.has(o)&&!l.includes(a(o))){i.set(
o,{key:o,slug:o,commonDir:null,state:"slug",path:null})}}for(const o of s){const t=o.slug===null?null:u(o.slug);if(t===null||g(t)){const c=`local:${o.commonDir}`;
i.set(c,{key:c,slug:null,commonDir:o.commonDir,state:k(o.commonDir)?"no-remote":"missing",path:C(o.commonDir)})}else if(!d.has(t)&&!l.includes(a(t))&&!i.has(t)){
i.set(t,{key:t,slug:t,commonDir:o.commonDir,state:"slug",path:null})}}const m=O(e);if(l.length===0&&i.size===0&&m.length===0)return{kind:"none"};return{kind:"on",
grants:r,perClone:s,owners:l.length,repos:i.size,repoEntries:[...i.values()],folders:m}}function $(e,n){const r=f(e);const s=r.kind==="ok"?r.grants:w;const d=x(
e);const l=[s.excluded,s.refused,d.refused,d.account?.excluded??[]];const i=new Set(D(e).flatMap(t=>t.slug===null?[]:[u(t.slug)]));const m=S(e);const o=[];for(const t of A(
e,n)){if(t.kind==="folder"){if(h(e,t.name)==="undecided")o.push({kind:"folder",name:t.name});continue}if(t.name.startsWith("/")){const p=F(t.name);if(p!==null&&
!Object.prototype.hasOwnProperty.call(m,p.consent))o.push({kind:"repo",name:t.name});continue}const c=u(t.name);const P=l.some(p=>p.includes(c))||s.repos.includes(
c)||s.owners.includes(a(c))||i.has(c);if(!P)o.push({kind:"repo",name:t.name})}return o}function q(e){const n=f(e);if(n.kind!=="ok")return[];const r=new Set(O(e));
return y(e).filter(({kind:s,value:d})=>s==="owner"?n.grants.owners.includes(d):s==="folder"?r.has(d):b(e,d))}function J(e){if(y(e).length===0)return;try{j(e,n=>n,
{pending_offer:null})}catch(n){if(!(n instanceof G))throw n}}function Q(e){if(_(e).kind!=="none"||z(e).length>0||k(E(e)))return true;const n=f(e);return n.kind===
"ok"&&(n.grants.disclosed_at!==null||n.grants.excluded.length>0)}function V(e){return e.kind==="on"?U.summary(e.owners,e.repos,e.folders.length):""}function X(e,n){
const r=f(e);if(r.kind==="ok"&&!g(n)){const s=u(n);const d=a(s);if(r.grants.owners.includes(d))return{kind:"owner",owner:d,turnedOff:K(e,r.grants,d)};if(r.grants.
repos.includes(s))return{kind:"repo"}}return{kind:"clone"}}function K(e,n,r){const s=x(e);const d=[n.excluded,n.refused,s.refused,s.account?.excluded??[]];const l=new Set(
d.flat().map(u).filter(i=>!g(i)&&a(i)===r));return l.size}function Z(e,n){return N(e,n).filter(r=>h(e,r.folder)==="granted").map(r=>({folder:r.folder,at:r.at}))}export{X as captureBasis,Q as choiceSaved,J as forgetOffer,_ as machineCapture,V as machineSummary,q as offersStillGranted,D as readPerClone,Z as refusedFoldersNow,
$ as undecidedNow};
