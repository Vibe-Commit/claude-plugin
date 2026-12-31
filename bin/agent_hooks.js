import{chmodSync as W,existsSync as N,lstatSync as z,mkdirSync as V,readFileSync as _,realpathSync as q,renameSync as G,rmSync as L,statSync as H,writeFileSync as U}from"node:fs";
import{basename as j,dirname as J,join as Y}from"node:path";import{writeFileAtomic as B}from"./atomic_write.js";import{piAddon as M,piAddonProgram as $}from"./agents/pi_addon.js";
const S="vibecommit-capture-hook v1";const w="_vibecommit";const x="vibecommit";const E=e=>e==="antigravity"?x:"hooks";function I(e,n,t){const r=k(e)?e[E(n)]:void 0;
return k(r)?r[t]:void 0}function Q(e){const{enabled:n,...t}=e;if(n===false)return`its \`${x}\` hook is turned off (\`"enabled": false\`)`;const r=i=>k(i)&&O(i,[
"type","command","timeout"])&&typeof i.command==="string"&&p(i.command)?.verb==="hook --agent=antigravity";const o=Object.values(t).every(i=>Array.isArray(i)&&i.
every(r));return o?null:`it already has a hook named \`${x}\` that VibeCommit didn't write`}const X=1;function me(e,n){return`${K(e)} hook --agent=${n}`}function K(e){
return`"${e.replace(/(["\\$`])/g,"\\$1")}"`}const Z=/^"((?:[^"\\$`]|\\["\\$`])*)" hook --agent=([a-z][a-z0-9-]*)$/;function le(e,n="claude-code"){return`${K(e)}\
 stamp${n==="cursor"?" --agent=cursor":""}`}const ee=/^"((?:[^"\\$`]|\\["\\$`])*)" (stamp(?: --agent=cursor)?)$/;function p(e){const n=Z.exec(e);if(n!==null)return{
binPath:T(n[1]),verb:`hook --agent=${n[2]}`};const t=ee.exec(e);if(t!==null)return{binPath:T(t[1]),verb:t[2]};return null}function T(e){return e.replace(/\\(["\\$`])/g,
"$1")}function ne(e,n){const t=e!==null;if(t&&$(e)===null)return{kind:"refused",why:"VibeCommit didn't write it"};const r=n.map(i=>i.event);const o=p(n[0]?.command??
"")?.binPath??"";return{kind:"merged",text:M(o),added:t?[]:r,updated:t?r:[],foreign:0}}function te(e,n,t,r=()=>true){if(n==="pi")return ne(e,t);let o;if(e===null||
e.trim()===""){o={}}else{let c;try{c=JSON.parse(e)}catch(m){const f=m instanceof Error?[...m.message.matchAll(/ at position (\d+)/g)]:[];const h=f.length>0?Number(
f[f.length-1][1]):Number.NaN;let b="";if(Number.isInteger(h)&&h>=0&&h<=e.length){const y=e.slice(0,h);b=` at line ${y.split("\n").length}, column ${h-y.lastIndexOf(
"\n")}`}return{kind:"refused",why:`it is not valid JSON${b}`}}if(c===null||typeof c!=="object"||Array.isArray(c)){return{kind:"refused",why:"the document is not\
 a JSON object"}}o={...c}}if(n==="cursor"&&o.version===void 0){o.version=X}const i=E(n);const s=o[i];if(s!==void 0){if(!k(s)){return{kind:"refused",why:`\`${i}\`\
 is present but is not an object`}}const c=n==="antigravity"?Q(s):null;if(c!==null)return{kind:"refused",why:c}}const u={...s??{}};const l=[];const d=[];for(const c of t){
const m=u[c.event];if(m!==void 0&&!Array.isArray(m)){return{kind:"refused",why:`\`${i}.${c.event}\` is present but is not an array`}}const f=[...m??[]];const h=ie(
n,c);const b=g=>v(g,n,c,r);const y=f.findIndex(b);if(y>=0){f[y]=h;for(let g=f.length-1;g>y;g-=1){if(b(f[g]))f.splice(g,1)}d.push(c.event)}else{f.push(h);l.push(
c.event)}u[c.event]=f}let a=0;for(const c of new Set(t.map(m=>m.event))){const m=t.filter(f=>f.event===c);a+=u[c].filter(f=>!m.some(h=>v(f,n,h,r))).length}o[i]=
u;return{kind:"merged",text:`${JSON.stringify(o,null,2)}
`,added:l,updated:d,foreign:a}}function re(e,n,t){let r;try{r=JSON.parse(e)}catch{return null}const o=E(n);if(!k(r)||!k(r[o]))return null;const i={...r[o]};let s=false;
for(const d of t){const a=i[d.event];if(!Array.isArray(a))continue;const c=a.filter(m=>!v(m,n,d,()=>false));if(c.length===a.length)continue;s=true;if(c.length===
0)delete i[d.event];else i[d.event]=c}if(!s)return null;const{[o]:u,...l}=r;return`${JSON.stringify(Object.keys(i).length===0?l:{...r,[o]:i},null,2)}
`}function he(e,n,t){const r=ue(e);if(r.kind!=="ok")return r.kind==="absent";try{if(n==="pi"){if($(r.raw)!==null)L(r.target);return true}const o=re(r.raw,n,t);if(o!==
null)B(r.target,o,H(r.target).mode&511);return true}catch{return false}}function v(e,n,t,r){if(!k(e))return false;if(e.matcher!==t.matcher)return false;if(e[w]===
S)return true;if(n==="antigravity"){return O(e,["type","command","timeout"])&&typeof e.command==="string"&&P(e.command,t.command,r)}if(n==="cursor"){return O(e,
t.matcher===void 0?["command","timeout"]:["matcher","command","timeout"])&&typeof e.command==="string"&&P(e.command,t.command,r)}const o=t.matcher===void 0?["ho\
oks"]:["matcher","hooks"];if(!O(e,o)||!Array.isArray(e.hooks)||e.hooks.length!==1){return false}const i=e.hooks[0];return k(i)&&O(i,["type","command","timeout"])&&
i.type==="command"&&typeof i.command==="string"&&P(i.command,t.command,r)}function ke(e,n,t,r=N){if(e===null)return false;if(n==="pi")return e===M($(e)??"");let o;
try{o=JSON.parse(e)}catch{return false}const i=I(o,n,t.event);return Array.isArray(i)&&i.some(s=>v(s,n,t,r))}function ye(e,n,t,r=N){if(e===null)return false;const o=p(
t.command);if(n==="pi"){const u=$(e)??"";return u!==""&&u!==o?.binPath&&!r(u)}let i;try{i=JSON.parse(e)}catch{return false}const s=I(i,n,t.event);if(!Array.isArray(
s)||o===null)return false;return s.some(u=>{if(!v(u,n,t,r))return false;const l=oe(u,n);const d=l===null?null:p(l);return d!==null&&d.binPath!==o.binPath&&!r(d.
binPath)})}function oe(e,n){if(!k(e))return null;if(n!=="claude")return typeof e.command==="string"?e.command:null;if(!Array.isArray(e.hooks))return null;const t=e.
hooks[0];return k(t)&&typeof t.command==="string"?t.command:null}function P(e,n,t){if(e===n)return true;const r=p(e);const o=p(n);if(r===null||o===null)return false;
return r.verb===o.verb&&j(r.binPath)===j(o.binPath)&&!t(r.binPath)}function k(e){return e!==null&&typeof e==="object"&&!Array.isArray(e)}function O(e,n){return Object.
keys(e).every(t=>n.includes(t))}function ie(e,n){if(e==="antigravity")return{type:"command",command:n.command,timeout:n.timeoutSec};if(e==="cursor"){return{[w]:S,
...n.matcher===void 0?{}:{matcher:n.matcher},command:n.command,timeout:n.timeoutSec}}return{[w]:S,...n.matcher===void 0?{}:{matcher:n.matcher},hooks:[{type:"com\
mand",command:n.command,timeout:n.timeoutSec}]}}function A(e){return e?.code}function ce(e){return e instanceof Error?e.message:String(e)}function F(e){const n=A(
e);const t=ce(e).replace(/, [a-z]+ '[^']*'$/,"");return n!==void 0&&!t.startsWith(n)?`${n}: ${t}`:t}function C(e){return`it cannot be read: ${F(e)}`}function R(e){
return`its link target cannot be read: ${F(e)}`}function D(e){let n;try{n=z(e)}catch(t){if(A(t)==="ENOENT")return{kind:"absent"};return{kind:"refused",why:C(t)}}
if(!n.isSymbolicLink())return{kind:"present",target:e};try{return{kind:"present",target:q(e)}}catch(t){const r=A(t)==="ENOENT"?"it is a symlink to a file that d\
oes not exist":R(t);return{kind:"refused",why:r}}}function ge(e,n,t){const r=D(e);if(r.kind==="refused")return{kind:"refused",path:e,why:r.why};const o=r.kind===
"present"?r.target:e;let i=null;let s;if(r.kind==="present"){try{i=_(o,"utf8");s=H(o).mode&511}catch(a){if(A(a)!=="ENOENT"){const c=o===e?C(a):R(a);return{kind:"\
refused",path:e,why:c}}i=null}}const u=te(i,n,t,N);if(u.kind==="refused")return{kind:"refused",path:e,why:u.why};const l=t.map(a=>a.event);if(i!==null&&u.text===
i)return{kind:"already",path:e,events:l,changed:false};const d=Y(J(o),`.${S.replace(/\W+/g,"-")}.tmp`);try{V(J(o),{recursive:true});U(d,u.text,{mode:s??384});if(s!==
void 0)W(d,s);G(d,o)}catch(a){return{kind:"failed",path:e,why:a instanceof Error?a.message:"write failed"}}return u.added.length===0?{kind:"already",path:e,events:l,
changed:true}:{kind:"installed",path:e,events:l,changed:true}}function ue(e){const n=D(e);if(n.kind==="refused")return{kind:"refused",why:n.why};const t=n.kind===
"present"?n.target:e;try{return{kind:"ok",raw:_(t,"utf8"),target:t}}catch(r){if(A(r)==="ENOENT")return{kind:"absent",target:t};return{kind:"refused",why:t===e?C(
r):R(r)}}}export{S as AGENT_HOOK_MARKER,he as clearAgentHooks,ke as hasRegistration,me as hookCommand,te as mergeHookDocument,ue as readAgentConfig,ye as registrationStale,
le as stampCommand,re as withoutOurHooks,ge as writeAgentHooks};
