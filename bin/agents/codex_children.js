import{lstatSync as w}from"node:fs";import{couldntUnpack as x,onDisk as m,startOfPacked as y}from"../packed_sessions.js";import{codexLineOneIn as F,codexTranscriptRoot as M,
isCodexFoldId as O,isInside as S,isTranscriptFile as b,readCodexLineOne as C}from"../paths.js";import{codexThreadIdOf as k,readCodexIndex as I}from"./codex_cli.js";
const u=new Map;const z=4096;function a(t){let i;let e=false;try{const l=w(t);if(!l.isFile())return{kind:"unreadable",why:"io"};i=`${t}\0${l.size}\0${l.mtimeMs}`}catch{
e=true;i=`${t}\0packed`}const r=u.get(i);if(r!==void 0)return r;const o=e?y(t):null;const d=o!==null&&o.includes(10)?F(o):C(m(t));if(d.kind!=="unreadable"){if(u.
size>=z)u.clear();u.set(i,d)}return d}function p(t){const i=k(t);return i!==null&&O(i)?i:null}function g(t,i){const e=I(t,i);if(e.kind==="unreadable")return null;
const r=new Map;if(e.kind==="rows"){for(const o of e.rows){const d=k(o.rollout);if(d!==null&&!r.has(d))r.set(d,o)}}return r}function E(t,i){const e=a(t);if(e.kind===
"unreadable")return{kind:"skip",why:"header"};if(e.kind==="root")return{kind:"root"};if(e.kind==="orphan")return{kind:"skip",why:"no-parent"};const r=p(t);if(r===
null)return{kind:"skip",why:"parent-unmatched"};if(e.parentId===r)return{kind:"skip",why:"no-parent"};const o=i?.get(e.parentId);if(o===void 0)return{kind:"skip",
why:"parent-unmatched"};if(a(o.rollout).kind!=="root")return{kind:"skip",why:"parent-unmatched"};return{kind:"child",parentId:e.parentId,childId:r}}function L(t,i,e,r="\
children"){const o=p(e);if(o===null)return{found:[],listFailed:false};const d=I(t,i);if(d.kind==="unreadable")return{found:[],listFailed:true};if(d.kind==="abse\
nt")return{found:[],listFailed:false};const l=d.rows.find(n=>k(n.rollout)===o);if(l===void 0)return{found:[],listFailed:false};if(r==="children"&&a(e).kind!=="r\
oot")return{found:[],listFailed:false};const h=M(t,i);const f=[];for(const n of d.rows){const c=p(n.rollout);if(c===null||c===o||n.cwd!==l.cwd)continue;if(l.createdSec!==
null&&n.createdSec!==null&&n.createdSec<l.createdSec)continue;if(!b(h,n.rollout)||!S(h,n.rollout))continue;if(r==="children"){const s=a(n.rollout);if(s.kind!=="\
child"||s.parentId!==o)continue}if(r==="children"&&x(n.rollout))return{found:[],listFailed:true};try{const s=w(r==="children"?m(n.rollout):n.rollout);if(!s.isFile()||
s.size===0)continue;f.push({path:n.rollout,fileKey:`agent-${c}`,size:s.size,mtimeMs:s.mtimeMs,createdSec:n.createdSec})}catch{}}f.sort((n,c)=>n.mtimeMs-c.mtimeMs||
(n.path<c.path?-1:1));return{found:f,listFailed:false}}export{E as classifyCodexRollout,g as codexThreadRows,L as findCodexChildren};
