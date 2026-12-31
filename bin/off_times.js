import{accessSync as ct,appendFileSync as it,constants as lt,existsSync as j,mkdirSync as ft,readFileSync as Q,statSync as I}from"node:fs";import{basename as J,
join as R}from"node:path";import{writeFileAtomic as V}from"./atomic_write.js";import{accountLacks as ut,choiceIn as k,choicesHere as _,fileOfList as at,isLocalSlug as dt,
normalizeSlug as pt,offInAccount as X,ownerOfSlug as C}from"./consent.js";import{lastSwitchAt as gt,looksAtLocal as mt,machineDir as F,modeAt as M,modeChanged as Ot}from"./mode.js";
import{firingSessions as wt,lastFiring as xt,noteSize as ht}from"./firing.js";import{gitProbe as St}from"./git.js";import{takenFrom as Y}from"./holds.js";import{
grantsAccountPath as $,savedAccountPath as yt,sessionFileStem as Z}from"./paths.js";const y=t=>R(F(t),"choice-times.jsonl");const W=t=>[`account:${J(t)}`,`accou\
nt:held:${J(t)}`,`account:lost:${J(t)}`];function T(t){const[[n,e,o],{excluded:s,held:r,lost:i}]=[W($(t)),X(t)];return{[n]:s,[e]:r,[o]:i}}const N=t=>t!==null&&typeof t===
"object"&&Object.values(t).every(n=>Array.isArray(n)&&n.every(e=>typeof e==="string"));function S(t){let n="";try{n=Q(y(t),"utf8")}catch(o){if(o.code!=="ENOENT")
throw o}const e=n.split("\n").flatMap(o=>{try{const s=JSON.parse(o);return Number.isFinite(s.at)&&(s.mode==="cloud"||s.mode==="local")&&N(s.lists)&&N({also:s.also??
[]})&&(s.struck===void 0||N(s.struck.lists)&&typeof s.struck.session==="string")&&(s.deleted===void 0||N({sessions:s.deleted.sessions})&&Array.isArray(s.deleted.
times))?[s]:[]}catch{return[]}});return{lines:e,isCut:n!==""&&!n.endsWith("\n")}}const z=t=>{try{return Math.floor(I(t).mtimeMs)}catch{return Date.now()}};const bt=(t=[],n=[])=>t.
length===n.length&&t.every(e=>n.includes(e));const tt=(t,n)=>t.filter(e=>e.mode===n).reduce(P,{});const P=(t,{lists:n,also:e})=>({...t,...n,...e===void 0?{}:{excluded:[
...new Set([...n.excluded??t.excluded??[],...e])]}});const v=t=>t==="excluded"||t==="foldersOff"||t.startsWith("account:");function jt(t,{mode:n,lists:e}){const o=tt(
t,n);return Object.entries(e).some(([s,r])=>{const i=o[s]??[];return v(s)?r.some(c=>!i.includes(c)):i.some(c=>!r.includes(c))})}const b=(t,n)=>n.startsWith("acc\
ount:")?$(t):at(t,n);function nt(t,n,e,o){const s=M(t)==="local"?"local":"cloud";const r=tt(n,s);const i=Object.entries(e).filter(([l,O])=>!bt(r[l],O));const c=Object.
keys(r).length===0;const u=n.reduce((l,{at:O})=>O<=Date.now()?Math.max(l,O):l,-Infinity);const d=o&&(c||i.length>0)?Mt(t,s,r,e,u):[];if(i.length+d.length===0&&(n.
at(-1)?.mode??s)===s)return[];if(!o||i.length+d.length===0)return[{at:Date.now(),mode:s,lists:Object.fromEntries(i)}];const m=[...new Set([...i.map(([l])=>b(t,l)),
...d.length===0?[]:[b(t,"excluded")]])].flatMap(l=>{const O={at:z(l),mode:s,found:true,...j(l)?{}:{lost:true},lists:Object.fromEntries(i.filter(([w])=>b(t,w)===
l))};if(O.at>=u)return[O];const f=Object.entries(O.lists).map(([w,p])=>[w,v(w)?[...new Set([...r[w]??[],...p])]:p.filter(x=>r[w]?.includes(x))]);return[{...O,at:u,
lists:Object.fromEntries(f)},{...O,at:Date.now()}]}).sort((l,O)=>l.at-O.at);if(d.length===0)return m;const a=d.flatMap(l=>l.also??[]);return[...d,...m.map((l,O)=>O<
m.length-1?{...l,also:a}:{...l,lists:{...l.lists,excluded:e.excluded??r.excluded??[]}})]}function Mt(t,n,e,o,s){const[r,[i],c]=[Object.keys(e).length===0,W($(t)),
gt(t)];const u=[b(t,"excluded"),b(t,"clones")].filter(j);if(r&&!u.includes(b(t,"excluded")))return[];const d={...e,...Object.fromEntries(Object.entries(o).filter(
([p])=>j(b(t,p))))};const m=Math.max(...u.map(z));const a=(p,x,h)=>k(p,h,x,p[i]??[])!=="on";const{excluded:l}=X(t);const O=p=>l.includes(p)||ut(t,p);const f=[...Y(
t)].filter(([p,{at:x,clones:h}])=>x>(O(p)?0:Math.max(0,c))&&!dt(p)&&a(d,p,h)&&(r||!a(e,p,h)));const w=f.map(([p,{at:x,clones:h}])=>({at:Math.max(s,k(d,h,p,[])===
"on"?x:Math.min(x,m)),mode:n,found:true,lists:{},also:[p]}));return w.sort((p,x)=>p.at-x.at)}function H(t,n,e,o){const s=L(t);const r=n.length>0?[]:K(t);if(r.length===
0)return o;const i=Y(t);const c=r.filter(d=>k(e,i.get(d)?.clones??[],d,[])!=="on");if(c.length===0)return o;const u=z(s);return[...o,{at:u,mode:"local",found:true,
lists:{excluded:c}},{at:u,mode:"cloud",found:true,lists:{}}].sort((d,m)=>d.at-m.at)}const L=t=>R(F(t),"local","grants.json");function K(t){if(M(t)==="local"||I(
L(t),{throwIfNoEntry:false})===void 0)return[];const{excluded:n}=JSON.parse(Q(L(t),"utf8"));if(n===void 0||!N({excluded:n}))throw new Error("local mode's list o\
f what is off is damaged");return n}function Ht(t){const n={path:y(t),isLocals:false,isDamaged:false};try{if(S(t).lines.length>0)return n}catch{return n}try{K(t);
return n}catch(e){return{path:L(t),isLocals:true,isDamaged:e.code===void 0}}}function B(t,n){ft(F(t),{recursive:true,mode:448});it(y(t),`${S(t).isCut?"\n":""}${n.
map(e=>`${JSON.stringify(e)}
`).join("")}`,{mode:384})}function Nt(t,n="own",e=false,o){try{if(M(t)==="unreadable"||mt(t)||Ot(t))return true;const{lines:s}=S(t);const r=n==="own"||s.length===
0?_(t):{};const i=r===null||n==="own"?r:{...r,...T(t)};const c=i===null?[]:nt(t,s,i,e).map(d=>({...d,at:o??d.at}));const u=i===null?[]:H(t,s,i,c);if(u.length===
0)return true;B(t,u);if(!e&&o===void 0&&c.length>0&&jt(s,c[0]))$t(t,c[0].at);return true}catch{return false}}function Kt(t){try{if(j(y(t)))ct(y(t),lt.W_OK);return Nt(
t,"own",true)}catch{return false}}function Bt(t,n,e,o){B(t,[{at:Date.now(),mode:M(t)==="local"?"local":"cloud",lists:{},struck:{lists:n,since:e,session:o}}])}const At=6e4;
function Ut(t){try{H(t,S(t).lines,{},[]);return false}catch{return true}}const kt=7*864e5;function $t(t,n){for(const e of wt(t,n-kt)){const o=xt(t,e)?.transcript??
"";try{if(o.includes("agent-transcripts")&&j(o))ht(t,e,n,I(o).size)}catch{}}}function qt(t){const{lines:n}=S(t);if(!n.some(({mode:e,lists:o,also:s,struck:r})=>e===
"local"&&((r??s)!==void 0||Object.keys(o).length>0)))return;V(y(t),n.map(e=>`${JSON.stringify(et(e))}
`).join(""),384)}const et=t=>{const{also:n,struck:e,...o}=t;return t.mode==="local"?{...o,lists:{}}:t};function Gt(t,n){const e=U(t);const o=e.map(et);const s=new Map;
const r=c=>{const u=JSON.stringify(c);const d=m=>G(t,m,q(c)).map(({from:a,to:l})=>JSON.stringify({from:Math.max(0,a),to:l}));if(!s.has(u))s.set(u,(m=>d(e).filter(
a=>!m.has(a)))(new Set(d(o))));return s.get(u)};const i=new Map;for(const{session:c,places:u}of n){const d=new Set(e.flatMap(({deleted:a})=>a?.sessions.includes(
c)?a.times.map(l=>JSON.stringify(l)):[]));const m=[...new Set((u??Lt(e)).flatMap(r))].filter(a=>!d.has(a)).sort();if(m.length>0)i.set(m.join(),[...i.get(m.join())??
[],c])}if(i.size>0)B(t,[...i].map(([c,u])=>({at:Date.now(),mode:M(t)==="local"?"local":"cloud",lists:{},deleted:{sessions:u,times:JSON.parse(`[${c}]`)}})))}function Lt(t){
const n=e=>[...new Set(t.flatMap(({mode:o,lists:s,also:r=[]})=>o==="local"?[...s[e]??[],...e==="excluded"?r:[]]:[]))];return[...[...n("repos"),...n("excluded"),
...n("owners").map(e=>`${e}/*`)].map(e=>({slug:e,clones:[]})),...n("clones").map(e=>({slug:"",clones:[e]})),...[...n("folders"),...n("foldersOff")].map(e=>({folder:e}))]}
const Qt=t=>S(t).lines.some(({deleted:n})=>n!==void 0);function Rt(t,n){try{const{lines:e}=S(t);const o=e.filter(({struck:s})=>s===void 0||!n.some(r=>r===s.session||
r===Z(s.session)));if(o.length<e.length)V(y(t),o.map(s=>`${JSON.stringify(s)}
`).join(""),384)}catch{}}function Vt(t){try{const{lines:n}=S(t);const e=_(t);if(e===null||n.length===0&&K(t).length>0)return true;const o={cloud:{},local:{}};return[
...n,{at:0,mode:M(t)==="local"?"local":"cloud",lists:{...e,...T(t)}}].some(s=>{const r=o[s.mode];o[s.mode]=P(r,s);return s.also!==void 0||s.deleted!==void 0||Object.
entries(s.lists).some(([i,c])=>v(i)?c.length>0:i!=="asked"&&(r[i]??[]).some(u=>!c.includes(u)))})}catch{return true}}const Xt=t=>j(y(t));function U(t){const{lines:n}=S(
t);const e=_(t);return e===null?n:[...n,...H(t,n,e,nt(t,n,{...e,...T(t)},true))]}const q=t=>"folder"in t?({folders:n=[],foldersOff:e=[]})=>n.includes(t.folder)?
"on":e.includes(t.folder)?"off":"none":(n,e,o)=>(s=>s==="on"&&o(t.slug)?"none":s)(k(n,t.clones,t.slug,e));function G(t,n,e,o,s=[]){const r=new Set([...o===void 0?
[]:[o],...s].map(Z));const i={cloud:{},local:{}};let c=[];let[u,d,m]=[null,"none",new Set];let a=null;let l=-Infinity;const O=[];for(const f of n){if(f.struck!==
void 0&&f.struck.session===o&&e(f.struck.lists,[],()=>false)==="on"){const{since:g}=f.struck;c=c.filter(({from:A})=>A<g);if(a!==null&&a>=g)l=f.at}if(f.deleted?.
sessions.some(g=>r.has(g))){for(const{from:g,to:A}of f.deleted.times){if(A===null)a??=g;else c.push({from:g,to:A})}}const w=i[f.mode]=P(i[f.mode],f);const[p,x,h]=W(
f.mode==="local"?yt(t):$(t));m=new Set([...f.mode!==u||[p,x,h].some(g=>f.lists[g]!==void 0)?[]:m,...w.asked??[]]);const st=[...w[p]??[],...(w[x]??[]).filter(g=>!m.
has(`${C(g)}/`))].filter(g=>!m.has(g));const[D,ot]=[w[h]??[],g=>m.has(g)||m.has(`${C(g)}/`)];const E=e(w,st,g=>!ot(g)&&(D.includes(g)||D.includes(`${C(g)}/`)&&!D.
includes(`=${g}`)));const rt=E==="off"||E==="none"&&(a!==null||d==="on"&&f.mode===u&&f.lost!==true);if(rt)a??=f.at;else if(a!==null){if(Math.abs(f.at-l)>At){c.push(
{from:a,to:f.at});if(f.at<a)c.push({from:Math.max(...O.filter(g=>g<=f.at)),to:f.at})}[a,l]=[null,-Infinity]}if(a===null)O.push(f.at);[u,d]=[f.mode,E]}return a===
null?c:[...c,{from:a,to:null}]}const Dt=(t,n,e,o,s)=>G(t,U(t),q({slug:pt(e),clones:n}),o,s);const Yt=(t,n,e,o)=>G(t,U(t),q({folder:n}),e,o);const Et=(t,n)=>t.some(
({from:e,to:o})=>(n+1)*1e3>e&&n*1e3<(o??Infinity));function It(t,n,e){const o=St(t,["log","--no-show-signature","--no-walk","--ignore-missing","--format=%H %ct",
...new Set(e)])??"";const s=new Map(o.split("\n").map(r=>[r.split(" ")[0],Number(r.split(" ")[1])]));return r=>!s.has(r)||Et(n,s.get(r))}function Zt(t,n,e,o){const s=o.
length===0?[]:Dt(t,[n.consent],e);if(s.length===0)return[...o];const r=It(n.worktree,s,o.map(({ancestor:c})=>c));const i=new Set(o.filter(({ancestor:c})=>r(c)).
map(({successor:c})=>c));return o.filter(({successor:c})=>!i.has(c))}export{Ut as areNotesUnreadable,Et as canBeOfOff,Kt as canNote,Yt as folderOffTimes,qt as forgetLocalChoices,Rt as forgetStruck,Qt as hasDeleted,Xt as hasNotes,
It as madeWhileOff,Zt as madeWhileOn,Nt as noteChoices,Gt as noteDeleted,Ht as notesFault,y as notesPath,Dt as offTimes,Bt as strikeOff,Vt as wasAnythingOff};
