import{ownerOfSlug as j,normalizeSlug as N,normalizeOwner as z,isLocalSlug as ie}from"./consent.js";import{SCAN as E,PICKER as l,shortDate as ue}from"./copy/index.js";
import{DIALECTS as de,agentIsolatesRecords as U}from"./agents/registry.js";import{LABEL_GUTTER as V,paint as g,truncateMiddle as X,wrap as b}from"./term.js";import{
GITHUB_HOSTS as Y,HOSTNAME as pe,OWNER as P,REPO as ce,parseRemoteSlug as fe}from"./git.js";import{defaultTempRoots as he,safeRealpath as Z}from"./temp_roots.js";
import{terminalSafe as W}from"./printable.js";const G=8;const _=3;const ee=8;const ge=["claude-code","codex-cli","cursor","antigravity","pi"];const ne={addOwners:[],
addRepos:[],turnOn:[],stopOwners:[],stopRepos:[],stopClones:[]};function He(e){return e.addOwners.length===0&&e.addRepos.length===0&&e.turnOn.length===0&&e.stopOwners.
length===0&&e.stopRepos.length===0&&e.stopClones.length===0&&(e.addFolders??[]).length===0&&(e.stopFolders??[]).length===0}function we(e){const t=e.owners.flatMap(
a=>a.repos).find(a=>a.pre);if(t!==void 0)return{...ne,addRepos:[t.slug]};const s=e.turnedOff.find(a=>a.pre);return s===void 0?null:{...ne,turnOn:[s.slug]}}function q(e){
return e.addOwners.length+e.addRepos.length+e.turnOn.length+(e.addFolders??[]).length>0}function me(e,t=U){const s=B();if(e.members!==void 0){const o=e.members.
filter(i=>t(i.agent));if(o.length===0)return null;let p=Infinity;let u=0;for(const i of o){const f=i.session.startedMs??i.session.mtimeMs;p=Math.min(p,f);u=Math.
max(u,f);s[i.agent]+=1}return{path:e.path,sessions:o.length,sinceMs:p,latestMs:u,agents:s,members:o}}let a=0;for(const o of Object.keys(s)){if(t(o)){s[o]=e.agents[o]??
0;a+=s[o]}}return a===0?null:{path:e.path,sessions:a,sinceMs:e.sinceMs,latestMs:e.latestMs,agents:s}}function De(e=U){const t=de.filter(s=>e(s.id)).map(s=>E.agent[s.
id]);if(t.length<=1)return t.join("");return`${t.slice(0,-1).join(", ")} or ${t[t.length-1]}`}function te(e){const t=j(e);return{owner:t,name:t===""?e:e.slice(t.
length+1)}}function B(){return{"claude-code":0,"codex-cli":0,cursor:0,antigravity:0,pi:0}}function ve(e){const{grants:t}=e;const s=new Set(t.excluded);const a=n=>t.
repos.includes(n)||t.owners.includes(j(n));const o=new Map;for(const n of e.repos){const c=N(n.slug);const{owner:T,name:v}=te(c);o.set(c,{slug:c,owner:T,name:v,
sessions:n.sessions,sinceMs:n.sinceMs,latestMs:n.latestMs,agents:n.agents,clones:n.clones,here:null,pre:false})}if(e.here!==null){const n=N(e.here.slug);const c=o.
get(n);const{owner:T,name:v}=te(n);const ae=c??{slug:n,owner:T,name:v,sessions:0,sinceMs:0,latestMs:0,agents:B(),clones:[{path:e.here.toplevel,hooksPath:null}],
here:null,pre:false};o.set(n,{...ae,here:e.here.kind,pre:e.here.kind==="repo"})}const p=new Map;for(const n of e.perClone){if(n.slug===null)continue;const c=N(n.
slug);if(ie(c))continue;p.set(c,[...p.get(c)??[],n.commonDir])}const u=n=>{const c=o.get(n);return c===void 0||c.sessions===0?null:c};const i=[];for(const n of t.
owners){const c=[...o.values()].filter(T=>T.owner===n).length;i.push({kind:"owner",key:n,reason:l.reasonOwner,counts:null,reposHere:c,commonDirs:[]})}for(const n of t.
repos){if(s.has(n)||t.owners.includes(j(n)))continue;i.push({kind:"repo",key:n,reason:l.reasonRepo,counts:u(n),reposHere:0,commonDirs:[]})}for(const[n,c]of p){if(s.
has(n)||a(n))continue;i.push({kind:"clone",key:n,reason:l.reasonPerClone,counts:u(n),reposHere:0,commonDirs:c})}const f=n=>W(e.folderLabel?.(n)??n);const R=new Set(
e.grantedFolders??[]);const O=e.isolates??U;const m=(e.folders??[]).flatMap(n=>{const c=me(n,O);return c===null?[]:[c]});const $=new Map(m.map(n=>[n.path,n]));for(const n of e.
grantedFolders??[]){i.push({kind:"folder",key:n,label:f(n),reason:l.reasonFolder,counts:$.get(n)??null,reposHere:0,commonDirs:[]})}const x=new Set(e.excludedFolders??
[]);const F=m.filter(n=>!R.has(n.path));const C=[...F.map(n=>({path:n.path,label:f(n.path),sessions:n.sessions,sinceMs:n.sinceMs,latestMs:n.latestMs,agents:n.agents,
...x.has(n.path)?{excluded:true}:{}})),...[...x].filter(n=>!F.some(c=>c.path===n)).map(n=>({path:n,label:f(n),sessions:0,sinceMs:0,latestMs:0,agents:B(),excluded:true}))];
const A=ke(e.tempRoots??he(),e.realpath??Z);const H=C.filter(n=>!A(n.path));const M=C.filter(n=>A(n.path));const S=n=>a(n)||p.has(n);const y=new Map;for(const n of o.
values()){if(s.has(n.slug)||S(n.slug))continue;y.set(n.owner,[...y.get(n.owner)??[],n])}const D=[...y.entries()].map(([n,c])=>({owner:n,list:[...c].sort((T,v)=>v.
latestMs-T.latestMs||(T.slug<v.slug?-1:1))})).sort((n,c)=>c.list[0].latestMs-n.list[0].latestMs||(n.owner<c.owner?-1:1));const d=D.map((n,c)=>({owner:n.owner,token:`\
a${c+1}`,repos:n.list}));const w=e.here?.kind==="repo"?N(e.here.slug):null;const r=[...s].sort().map(n=>({slug:n,counts:u(n),pre:n===w}));const k=new Set(d.map(
n=>n.owner));const L=new Set(d.flatMap(n=>n.repos.map(c=>c.slug)));const h=(e.accountNotHere??[]).map(n=>n.endsWith("/")?{kind:"owner",key:z(n.slice(0,-1))}:{kind:"\
repo",key:N(n)}).filter(n=>n.kind==="owner"?!k.has(n.key):!L.has(n.key));return{onNow:i,owners:d,account:h,turnedOff:r,folders:H,notListed:e.notListed,found:e.repos.
length,sawNothing:e.sawNothing,temporaryFolders:M}}function ke(e,t=Z){const s=o=>[o,t(o)].map(p=>p.replace(/\/+$/,""));const a=e.flatMap(s);return o=>s(o).some(
p=>a.some(u=>p===u||p.startsWith(`${u}/`)))}function ye(e,t){const s=e.onNow.map(o=>({kind:"on",row:o}));for(const o of e.owners){const p=t?o.repos:o.repos.slice(
0,G);for(const u of p)s.push({kind:"repo",repo:u})}const a=t?[...e.folders,...e.temporaryFolders]:e.folders.slice(0,G);for(const o of a)s.push({kind:"folder",folder:o});
for(const o of e.account)s.push({kind:"account",row:o});for(const o of e.turnedOff)s.push({kind:"off",row:o});return s}const Oe=/^(?:[a-z][a-z0-9+.-]*:\/\/)?(?:[^/@]*@)?([^/:]+)(?::\d+)?[:/](.*)$/i;
function $e(e){const t=Oe.exec(e);if(t===null)return null;const s=t[1].toLowerCase();if(!s.includes(".")&&!Y.has(s))return null;return fe(`https://${s}/${t[2]}`)}
function se(e){return pe.test(e)&&!Y.has(e.toLowerCase())}function K(e){const t=()=>({ok:false,target:$e(e)});if(e.includes("://")||e.includes(":")||e.includes(
"@")||e.endsWith(".git"))return t();const s=e.endsWith("/");const a=(s?e.slice(0,-1):e).split("/");if(a.some(p=>p===""))return t();const o=p=>ce.test(p)&&p!=="."&&
p!=="..";if(s){if(a.length===1&&P.test(a[0]))return{ok:true,kind:"owner",key:N(a[0])};if(a.length===2&&se(a[0])&&P.test(a[1])){return{ok:true,kind:"owner",key:N(
a.join("/"))}}return t()}if(a.length===2&&P.test(a[0])&&o(a[1])){return{ok:true,kind:"repo",key:N(a.join("/"))}}if(a.length===3&&se(a[0])&&P.test(a[1])&&o(a[2])){
return{ok:true,kind:"repo",key:N(a.join("/"))}}return t()}function je(e,t,s,a=false){const o=e.split(/[\s,]+/u).filter(r=>r!=="");if(o.length===0)return{kind:"e\
mpty"};if(o.length===1&&o[0].toLowerCase()==="more")return{kind:"more"};if(a&&o.some(r=>r.toLowerCase()==="g")){return o.length===1?{kind:"account"}:{kind:"erro\
r",tokens:[l.gMixedToken]}}const p=ye(t,s);const u=[];const i=new Set;const f=new Set;const R=new Set;const O=new Set;const m=new Set;const $=new Set;const x=new Set;
const F=new Set;const C=new Set(t.onNow.filter(r=>r.kind==="owner").map(r=>r.key));const A=new Set(t.onNow.filter(r=>r.kind==="repo").map(r=>r.key));const H=new Set(
t.onNow.filter(r=>r.kind==="clone").map(r=>r.key));const M=new Set(t.turnedOff.map(r=>r.slug));const S=r=>{if(r.kind==="owner")O.add(r.key);else if(r.kind==="re\
po")m.add(r.key);else if(r.kind==="folder")F.add(r.key);else $.add(r.key)};const y=(r,k)=>{if(M.has(r))R.add(r);else if(A.has(r)||H.has(r)||C.has(j(r))){u.push(
l.alreadyOn(k,`-${k}`))}else f.add(r)};for(const r of o){const k=/^a(\d+)$/iu.exec(r);const L=r.startsWith("-")&&r.length>1?r.slice(1):null;if(k!==null){const h=t.
owners.find(n=>n.token===`a${Number(k[1])}`);if(h===void 0)u.push(l.noRow(r));else i.add(z(h.owner))}else if(/^\d+$/u.test(r)){const h=p[Number(r)-1];if(h===void 0)
u.push(l.noRow(r));else if(h.kind==="on")u.push(l.alreadyOn(r,`-${r}`));else if(h.kind==="off")R.add(h.row.slug);else if(h.kind==="folder")x.add(h.folder.path);else if(h.
kind==="account"){if(h.row.kind==="owner")i.add(h.row.key);else y(h.row.key,r)}else y(h.repo.slug,r)}else if(L!==null){const h=/^\d+$/u.test(L)?p[Number(L)-1]:void 0;
if(/^\d+$/u.test(L)){if(h===void 0)u.push(l.noRow(L));else if(h.kind==="on")S(h.row);else u.push(l.notOn(r))}else{const n=K(L);if(!n.ok)u.push(r);else if(n.kind===
"owner"){if(C.has(n.key))O.add(n.key);else u.push(l.notOn(r))}else if(A.has(n.key))m.add(n.key);else if(H.has(n.key))$.add(n.key);else u.push(l.notOn(r))}}else{
const h=K(r);if(!h.ok)u.push(r);else if(h.kind==="owner"){if(C.has(h.key))u.push(l.alreadyOn(r,`-${r}`));else i.add(h.key)}else y(h.key,r)}}if(u.length>0)return{
kind:"error",tokens:u};const D=new Set(t.owners.map(r=>z(r.owner)));const d=new Set(t.owners.flatMap(r=>r.repos.map(k=>k.slug)));const w=[...[...i].filter(r=>!D.
has(r)&&!t.onNow.some(k=>k.kind==="owner"&&k.key===r)).map(r=>`${r}/`),...[...f].filter(r=>!d.has(r))];return{kind:"change",noClone:w,change:{addOwners:[...i],addRepos:[
...f].filter(r=>![...i].includes(j(r))),turnOn:[...R],stopOwners:[...O],stopRepos:[...m],stopClones:[...$],...x.size>0?{addFolders:[...x]}:{},...F.size>0?{stopFolders:[
...F]}:{}}}}function Q(e,t){if(e===null)return"";return`${E.sessions(e.sessions)} \xB7 ${E.since(ue(e.sinceMs,t))}`}function J(e){if(e===null)return"";const t=ge.
filter(s=>e.agents[s]>0);return t.length>1?t.map(s=>E.agent[s]).join(", "):""}function I(...e){return e.filter(t=>t!=="").join(" \xB7 ")}function xe(e,t){if(e.kind===
"owner"){return{name:`${e.key}/`,meta:I(e.reason,l.ownerOnReposHere(e.reposHere)),agents:""}}return{name:e.kind==="folder"?e.label??e.key:e.key,meta:I(e.reason,
Q(e.counts,t)),agents:J(e.counts)}}function oe(e,t){const s=e.sessions===0?null:e;return{name:e.label,meta:I(e.excluded===true?l.turnOnHint:"",Q(s,t)),agents:J(
s)}}function re(e,t){const s=e.here==="repo"?l.thisRepo:e.here==="folder"?l.thisFolder:"";return{name:e.name,meta:I(Q(e.sessions===0?null:e,t),s),agents:J(e.sessions===
0?null:e)}}function Me(e){const t=e.reduce((i,f)=>Math.max(i,f.meta.length),0);const s=e.reduce((i,f)=>Math.max(i,f.name.length),0);const a=80-ee-_-t;const o=Math.
max(12,Math.min(s,a));const p=i=>{if(i.length<=o)return i;const f=i.lastIndexOf("/");if(f>=0&&f+1<o){return`${i.slice(0,f+1)}${X(i.slice(f+1),o-f-1)}`}return X(
i,o)};const u=i=>i.agents!==""&&ee+o+_+i.meta.length+3+i.agents.length<=80?`${i.meta} \xB7 ${i.agents}`:i.meta;return{column:o,cut:p,withAgents:u}}function Se(e,t){
return`  ${g(t,"text",`${e.owner}/`)}    ${g(t,"text",e.token)}  ${g(t,"text",l.ownerAll(e.repos.length))}`}function Re(e,t,s){const a="";const o=e.replace(/`[^`]*`/g,
p=>p.replaceAll(" ",a));return b(o,t,t,s).map(p=>p.replaceAll(a," "))}function le(e,t,s){if(e.notListed.length===0)return[];const a=o=>s===void 0?[`    ${o}`]:Re(
o,4,s);return["",g(t,"muted",`  ${E.notListed}`),...e.notListed.flatMap(o=>a(o).map(p=>g(t,"muted",p)))]}function Pe(e,t){const{colour:s,nowMs:a,showAll:o}=t;const p=t.
headerPrinted!==true;const u=p?[""]:[];if(e.found===0&&e.onNow.length===0&&e.turnedOff.length===0&&e.owners.length===0&&e.folders.length===0&&e.temporaryFolders.
length===0&&e.account.length===0){return[...u,...b(e.sawNothing?l.emptyNone:E.noneListable,2).map(d=>g(s,"strong",d)),...e.sawNothing?b(l.emptyExpected,2):[],...p?
le(e,s):[],"",...b(e.sawNothing?l.emptyType:l.emptyListable,2),...t.offerAccount===true?b(l.gLine,2):[],`  ${l.enterNothing}`]}if(p)u.push(...b(E.found(e.found),
2).map(d=>g(s,"strong",d)));if(p)u.push("");const i=e.onNow.map(d=>xe(d,a));const f=d=>o?d.repos:d.repos.slice(0,G);const R=e.owners.flatMap(d=>f(d).map(w=>re(w,
a)));const O=o?e.folders:e.folders.slice(0,G);const m=O.map(d=>oe(d,a));const $=o?e.temporaryFolders.map(d=>oe(d,a)):[];const x=e.account.map(d=>({name:d.kind===
"owner"?`${d.key}/`:d.key,meta:l.onAccountHint,agents:""}));const F=e.turnedOff.map(d=>({name:d.slug,meta:l.turnOnHint,agents:""}));const{cut:C,column:A,withAgents:H}=Me(
[...i,...R,...m,...$,...x,...F]);const M=(d,w)=>`${String(d).padStart(6)}  ${g(s,"text",C(w.name).padEnd(A))}${" ".repeat(_)}${g(s,"muted",H(w))}`;let S=0;if(e.
onNow.length>0){u.push(g(s,"muted",`  ${l.onNow}`));for(const d of i)u.push(M(++S,d))}for(const d of e.owners){u.push(Se(d,s));for(const r of f(d))u.push(M(++S,
re(r,a)));const w=d.repos.length-f(d).length;if(w>0){u.push(g(s,"muted",`     +  ${l.moreTyped(w,d.owner)}`))}}if(m.length>0||e.temporaryFolders.length>0){u.push(
g(s,"muted",`  ${l.folders}`));for(const w of m)u.push(M(++S,w));const d=e.folders.length-O.length;if(d>0)u.push(g(s,"muted",`     +  ${l.moreFoldersTyped(d)}`));
for(const w of $)u.push(M(++S,w));if(!o&&e.temporaryFolders.length>0){u.push(g(s,"muted",`     +  ${l.temporaryFoldersTyped(e.temporaryFolders.length)}`))}}if(x.
length>0){u.push(g(s,"muted",`  ${l.onAccount}`));for(const d of x)u.push(M(++S,d))}if(e.turnedOff.length>0){u.push(g(s,"muted",`  ${l.turnedOff}`));for(const d of F)
u.push(M(++S,d))}if(p)u.push(...le(e,s));u.push("");u.push(`  ${g(s,"text",l.choose(e.owners.length>0))}`);if(t.offerAccount===true)u.push(...b(l.gLine,2).map(d=>g(
s,"text",d)));if(e.onNow.length>0)u.push(`  ${g(s,"text",l.removeHint)}`);const y=we(e);const D=y===null?null:y.addRepos[0]??y.turnOn[0]??null;u.push(`  ${g(s,"\
text",D===null?l.enterNothing:l.enterThisRepo(D))}`);return u}function We(e){const t=b(l.notUnderstood(e.join(", ")),2);for(const s of e){if(!/^\S+$/u.test(s)||
!/[/:@]/u.test(s))continue;const a=s.startsWith("-");const o=K(s.replace(/^-/u,""));if(!o.ok&&o.target)t.push(`  ${l.typeInstead(`${a?"-":""}${o.target}`)}`)}return t}
function Ge(e,t,s,a=l.chose){const o=[`  ${g(s,"strong",a)}`];const p=[[l.labelOwners,e.addOwners.map(i=>{const f=t.reposHere.get(i)??0;return`${i}/  ${f>0?l.ownerHere(
f):l.ownerNoClone}`})],[l.labelRepos,e.addRepos.map(i=>t.noClone.has(i)?`${i}  ${l.noCloneHere}`:i)],[l.labelTurnOn,e.turnOn.map(i=>t.accountOff?.has(i)===true?
`${i}  ${l.turnedOffOnAccount}`:i)],[l.labelFolders,(e.addFolders??[]).map(i=>`${W(t.folderLabels?.get(i)??i)}  ${l.folderPrivate}`)],[l.labelStop,[...e.stopOwners.
map(i=>`${i}/`),...e.stopRepos,...e.stopClones,...(e.stopFolders??[]).map(i=>W(t.folderLabels?.get(i)??i))]]];const u=q(e)?`  ${g(s,"muted",l.stopOnEither)}`:"";
for(const[i,f]of p){f.forEach((R,O)=>{const m=O===0?i.padEnd(V):" ".repeat(V);const $=i===l.labelStop?u:"";o.push(`    ${g(s,"muted",m)}${g(s,"text",R)}${$}`)})}
return o}function Fe(e,t=new Map){const s=e.addOwners.length+e.addRepos.length+e.turnOn.length;const a=e.addFolders??[];if(s+a.length===1){if(e.addOwners.length===
1)return`${e.addOwners[0]}/`;if(e.addRepos.length===1)return e.addRepos[0]??"";if(e.turnOn.length===1)return e.turnOn[0]??"";const o=a[0]??"";return W(t.get(o)??
o)}if(a.length===0)return e.addOwners.length>0?l.grantTargetReposUncounted:l.grantTargetRepos(s);if(s===0)return l.grantTargetFolders(a.length);return l.grantTargetMixed}
function Ie(e,t){if(!q(e))return[];const s=(e.addFolders??[]).length>0;const a=e.addOwners.length+e.addRepos.length+e.turnOn.length>0;const o=s?a?l.grantScopeWhereMixed:
l.grantScopeWhereFolders:l.grantScopeWhereRepos;const p=[l.grantScopeStart(o),...t===null?[]:[l.grantScopeCheck(t.agent,t.activity)],t===null?l.grantScopeEnd:l.
grantScopeEndChecked];return["",...b(p.join(" "),2),""]}function ze(e,t,s,a){const o=(e.addFolders??[]).length>0||(e.stopFolders??[]).length>0;const p=e.addOwners.
length+e.addRepos.length+e.turnOn.length+e.stopOwners.length+e.stopRepos.length+e.stopClones.length>0;const u=q(e)?l.questionGrant(Fe(e,a)):o?p?l.questionStopMixed:
l.questionStopFolders:l.questionStop;return`  ${g(t,"text",u)} ${g(t,"muted",s)} `}export{G as GROUP_CAP,ne as NO_CHANGE,ve as buildModel,me as capturableFolder,K as checkName,$e as fixTarget,De as folderCaptureAgents,ze as grantQuestion,Ie as grantScopeLines,
Fe as grantTarget,q as hasAdditions,He as isNoChange,le as notListedBlock,We as notUnderstoodLines,ye as numberedRows,je as parseTyped,we as preChange,Ge as renderGrantBlock,
Pe as renderTyped,ke as temporaryPredicate};
