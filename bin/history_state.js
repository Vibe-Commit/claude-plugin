import{appendFileSync as T,mkdirSync as g,readdirSync as _,readFileSync as A,rmSync as p}from"node:fs";import{dirname as E,join as u}from"node:path";import{writeFileAtomic as M}from"./atomic_write.js";
import{claimPath as W,isRunning as H,lockHolder as U,lockIsHeld as z}from"./hooks/fire_lock.js";import{machineDir as K}from"./mode.js";import{repoKeyDigest as R,
sessionFileStem as N,stateDir as V}from"./paths.js";const nt=(t,n)=>t.end>=n.end&&Object.entries(n.agents).every(([e,s])=>(t.agents[e]??0)>=s);const a=({id:t,repo:n})=>`${t}\
 ${n}`;const w=t=>u(V(t),"history-upload");const r=(t,n)=>u(w(t),n);const J=10*6e4;function f(t){try{return JSON.parse(A(t,"utf8"))}catch{return null}}const y=(t,n,e)=>{
g(w(t),{recursive:true,mode:448});M(r(t,n),JSON.stringify(e),384)};function d(t){const n=f(r(t,"plan.json"));return typeof n?.identity==="string"&&typeof n.repos===
"object"&&n.repos!==null&&Array.isArray(n.sessions)?{identity:n.identity,repos:n.repos,sessions:n.sessions}:null}function et(t,n){const e=d(t);const s=e?.identity===
n.identity&&b(t)?e:null;if(!m(t)&&j(t).some(({kind:i})=>i==="left"))M(r(t,"done.jsonl"),j(t).flatMap(i=>i.kind==="left"?[]:[`
${JSON.stringify(i)}`]).join(""),384);const o=Date.now();const l=[...new Map([...s?.sessions??[],...n.sessions.map(i=>({...i,agreedMs:o}))].map(i=>[a(i),i])).values()];
y(t,"plan.json",{identity:n.identity,repos:{...s?.repos,...n.repos},sessions:l});I(t,l.length,false)}function q(t,n){const e=d(t);return e?.identity===n&&b(t)?e:
null}function st(t,n){const e=q(t,n);if(e===null)return false;const s=j(t).filter(l=>l.account===n&&l.kind!=="known");const o=e.sessions.filter(l=>s.some(i=>a(i)===
a(l)&&O(i,l.end)));if(o.length===0)p(r(t,"plan.json"),{force:true});else y(t,"plan.json",{...e,sessions:o});I(t,o.length,true);return true}const ot=(t,n)=>d(t)?.
sessions.find(e=>a(e)===a(n))?.agreedMs;function rt(t,{identity:n,sessions:e}){const s=d(t);const o=new Set(s?.sessions.map(a));return s?.identity===n&&e.every(
l=>o.has(a(l)))}const C=({kind:t})=>t==="moved"||t==="there";const O=(t,n)=>(t.upto??Infinity)>=n;const j=t=>P(r(t,"done.jsonl"));const x=t=>u(K(t),"state","his\
tory-upload");function it(t,n){const e=P(u(x(t),"done.jsonl")).filter(({id:s,kind:o})=>s===n&&o!=="left");return e.find(C)??e[0]}const ct=(t,n,e,s)=>new Set(P(u(
x(t),"done.jsonl")).filter(o=>o.id===n&&C(o)&&o.upto!==void 0&&O(o,e)&&o.upto<=s).map(({repo:o})=>o)).size;function P(t){try{return A(t,"utf8").split("\n").flatMap(
n=>{try{return n===""?[]:[JSON.parse(n)]}catch{return[]}})}catch{return[]}}function lt(t,n){g(w(t),{recursive:true,mode:448});T(r(t,"done.jsonl"),`
${JSON.stringify(n)}`,{mode:384});if(n.kind!=="known")for(const e of[v(n),$(n.id)])p(r(t,e),{force:true})}const v=({id:t,repo:n})=>`now-${N(t)}-${R(n)}.json`;const at=(t,n,e)=>f(
r(t,v({id:n,repo:e})));const ut=(t,n)=>n.shas.length+n.lost.length===0&&!n.partly?p(r(t,v(n)),{force:true}):y(t,v(n),n);const D=t=>`erased-${N(t.toLowerCase())}\
.json`;const ft=(t,n)=>f(r(t,D(n)));const pt=(t,n,e)=>e===null?p(r(t,D(n)),{force:true}):y(t,D(n),e);function dt(t,n){let e=[];try{e=_(x(t)).filter(s=>s.startsWith(
"erased-"))}catch{}for(const s of e)if(f(u(x(t),s))?.id?.toLowerCase()===n.toLowerCase())p(u(x(t),s),{force:true})}const S=t=>u(x(t),"trouble.json");const F=t=>f(
S(t))?.since??null;function B(t,n){if(!n)return p(S(t),{force:true});if(F(t)!==null)return;g(E(S(t)),{recursive:true,mode:448});M(S(t),JSON.stringify({since:Date.
now()}),384)}const G=10*6e4;const $=t=>`wait-${N(t)}.json`;function yt(t,n){B(t,true);const e=Date.now();const s=f(r(t,$(n)))?.since;if(s===void 0)y(t,$(n),{since:e});
return e-Math.min(s??e,F(t)??e)<G}const I=(t,n,e,s=false)=>y(t,"counted.json",{of:n,finished:e,...s?{waits:s}:{}});const m=t=>{const n=U(r(t,"lock"));return n!==
null&&H(n)&&z(r(t,"lock"),J)};function xt(t){g(w(t),{recursive:true,mode:448});if(!m(t))p(r(t,"lock"),{force:true});return W(r(t,"lock"),J)}function gt(t){if(d(
t)===null)return null;const n=d(t);const e=new Map(n?.sessions.map(c=>[a(c),c.end]));const s=[...new Map(j(t).filter(c=>c.account===n?.identity&&c.kind!=="known"&&
O(c,e.get(a(c))??Infinity)&&e.has(a(c))).map(c=>[a(c),c])).values()];const{of:o=0,finished:l=false,waits:i=false}=f(r(t,"counted.json"))??{};const k=c=>s.filter(
L=>L.kind===c).length;return{moved:k("moved"),there:k("there"),left:k("left"),of:Math.max(o,s.length),running:m(t),finished:l,waits:i}}const wt=t=>d(t)!==null&&
b(t)&&!m(t);const b=t=>f(r(t,"counted.json"))?.finished!==true;export{ot as agreedTo,xt as claimMove,a as copyName,nt as covers,dt as endPairs,gt as historyView,C as isSettled,rt as isStillAsked,O as isUpto,yt as mayWait,wt as moveWaits,
it as movedAs,ct as movedUpto,lt as noteDone,pt as notePair,B as noteTrouble,q as openPlan,ft as pairOf,j as readDone,at as readNow,d as readPlan,I as saveCounted,
ut as saveNow,et as savePlan,st as stopPlan,F as troubleSince};
