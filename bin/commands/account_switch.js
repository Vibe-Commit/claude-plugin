import{readdirSync as u,readFileSync as p,rmSync as h,statSync as S}from"node:fs";import{join as c}from"node:path";import{updateGrants as g}from"../consent.js";
import{SWITCH as m}from"../copy/sign_in.js";import{COMMANDS as d}from"../copy/index.js";import{firingSessions as y,readCursor as O,readFirings as w}from"../firing.js";
import{clearAllLineKeys as v}from"../line_keys.js";import{withMachineLockOrProceed as C}from"../machine_lock.js";import{channelCommand as M,signInAsCommandFor as A}from"../install.js";
import{savedAccountPath as F,sessionsRoot as I}from"../paths.js";import{ingestUrl as L}from"../post.js";import{wrap as a}from"../term.js";import{otherAccountOf as P}from"../upload_account.js";
import{writeLines as j}from"./context.js";function V(o){try{C(o,2e3,()=>{v(o);h(F(o),{force:true});g(o,e=>({...e,pending:[],synced_at:null}))})}catch{}}function N(o,e){
const r=I(o);const t=n=>{try{return u(n)}catch{return[]}};const s=n=>{try{const{files:f}=JSON.parse(p(n,"utf8"));return S(n).mtimeMs>=e&&Object.values(f??{}).some(
l=>(l.sentOffset??0)>0)}catch{return false}};const i=new Set;for(const n of t(r)){for(const f of t(c(r,n))){if(f.endsWith(".json")&&!i.has(f)&&s(c(r,n,f)))i.add(
f)}}return i.size}function T(o,e){const r=L(o.env);if(r===null)return 0;return y(o.home).filter(t=>{const s=w(o.home,t,O(o.home,t).offset).firings.at(-1)?.firing;
return s!==void 0&&P(o.home,{url:r,env:{...o.env,VIBECOMMIT_TOKEN:""}},s.id)===e}).length}function q(o,e){const r=e.was.toLowerCase();const t=n=>M(o.env,o.selfPath,
n);const s=N(o.home,e.sinceMs);const i=T(o,r);j(o.stdout,["",...a(m.from(r,e.now),2),...s===0?[]:[...a(m.uploaded(s,r),2),...a(m.erase(A(o.env,o.selfPath,r),t(d.
eraseShape)),2)],...i===0?[]:[...a(m.held(i,r),2),...a(m.sendHeld(t(d.backfill)),2)],...a(m.open,2)])}export{V as forgetOldAccount,q as printSwitch};
