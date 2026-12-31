import{existsSync as k}from"node:fs";import{COMMANDS as L}from"../copy/index.js";import{LOCAL as o}from"../copy/local.js";import{channelCommand as f}from"../install.js";
import{lookForOldCopies as y}from"../client_copies.js";import{greetPackage as N,historyPath as v,packageFault as M}from"../local_package.js";import{readIn as w,
readingNow as C}from"../old_sessions.js";import{deleteDue as O,personsEnv as Y}from"../mode.js";import{labelled as d,renderErrorBlock as B,tildePath as E,wrap as m}from"../term.js";
import{terminalSafe as I}from"../printable.js";import{waitingLines as P}from"./off_local.js";const u=4;const F={bytes:0,sessions:{read:0,waiting:0,unreadable:0},
notReadYet:0};function S(e){if(e<1e6)return`${Math.ceil(e/1e3)} KB`;return e<1e9?`${(e/1e6).toFixed(1)} MB`:`${(e/1e9).toFixed(1)} GB`}function T(e,a,l,r,i=null){
return B({kind:"warn",what:l,why:[r,...a.map(({path:t})=>o.copyAt(I(E(t,e.home)))),...a.some(({found:t})=>t==="plugin")?[o.restartClaude]:[]],fixLabel:o.fixLabel,
fixes:[...a.flatMap(({fix:t})=>t??[]),...i===null?[]:[f(e.env,e.selfPath,i)]]},e.colour)}async function q(e){const a=O(e.home);if(a!==null)return{fault:"deletin\
g",rows:[d(u,o.modeLabel,o.deleteMode)],problem:["",...P(e,a)],json:{problem:"deleting",delete_due_ms:a}};const l=k(v(e.home))?await N(e.home,{size:true}):M(e.home)??
F;const r=y(e);const i=Y(e.env).VIBECOMMIT_TOKEN===void 0?[]:["",...m(o.tokenIgnored,2)];const t=d(u,o.modeLabel,r.length>0?o.modeNotYet:o.modeValue);const p=r.
length===0?[]:["",...T(e,r,o.notLocalYetWhat,o.notLocalYetWhy)];if(typeof l==="string"){return{fault:l,rows:[t],problem:["",...m(o.fault(l),2),`  ${o.fixLabel}:`,
...o.fixes(l).map(s=>`    ${f(e.env,e.selfPath,s)}`),...p,...i],json:{problem:l,old_copies:r.map(({path:s})=>s)}}}const{read:h,unreadable:g}=l.sessions;const n=C(
e.home);const b=f(e.env,e.selfPath,L.backfill);const c=n===null||n.running?null:n.done<n.of?o.readingStopped(w(n),n.of,b):n.failed>0?o.readingFailed(n.failed,b):
null;const _=n===null?null:n.running?o.reading(w(n),n.of):n.nowhere>0?o.readNowhere(n.nowhere):null;return{fault:r.length>0?"old-copy":null,rows:[t,d(u,o.keptLabel,
o.kept(S(l.bytes??0),h+l.notReadYet)),...l.notReadYet===0?[]:[d(u,"",o.keptSearchable(h))],..._===null?[]:[d(u,o.earlierLabel,_)]],problem:[...p,...c===null?[]:
["",...m(c,2)],...(n?.never??0)>0?["",...m(o.neverReadable(n.never),2)]:[],...g>0?["",...m(o.unreadable(g),2)]:[],...i],json:{problem:r.length>0?"old-copy":null,
old_copies:r.map(({path:s})=>s),bytes:l.bytes,sessions:l.sessions,reading:n}}}export{q as localView,T as oldCopyBlock};
