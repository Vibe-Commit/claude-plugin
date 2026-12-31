import{emitKeypressEvents as J}from"node:readline";import{GROUP_CAP as L,notListedBlock as Q}from"./picker.js";import{SCAN as T,PICKER as u,shortDate as V}from"./copy/index.js";
import{CURSOR as R,WRAP_COLUMNS as j,clipDisplay as Z,paint as m,truncateMiddle as K,wrap as W}from"./term.js";const ee=["claude-code","codex-cli","cursor","ant\
igravity","pi"];const ne=12;const te=15;const H=3;const _=8;const z="\0folders";const q="\0temp";function B(n,r){const s=n.onNow.map(e=>({id:`on:${e.kind}:${e.key}`,
kind:"on",row:e}));for(const e of n.owners){s.push({id:`all:${e.owner}`,kind:"all",group:e});const d=r.has(e.owner)?e.repos:e.repos.slice(0,L);for(const a of d)
s.push({id:`repo:${a.slug}`,kind:"repo",repo:a,group:e});const i=e.repos.length-d.length;if(i>0)s.push({id:`more:${e.owner}`,kind:"more",group:e,hidden:i})}const o=r.
has(z)?n.folders:n.folders.slice(0,L);for(const e of o)s.push({id:`folder:${e.path}`,kind:"folder",folder:e});if(n.folders.length>o.length)s.push({id:"morefolde\
rs",kind:"morefolders",hidden:n.folders.length-o.length});if(n.temporaryFolders.length>0){if(r.has(q)){for(const e of n.temporaryFolders)s.push({id:`folder:${e.
path}`,kind:"folder",folder:e})}else{s.push({id:"temp:collapsed",kind:"temp",hidden:n.temporaryFolders.length})}}for(const e of n.account)s.push({id:`account:${e.
kind}:${e.key}`,kind:"account",row:e});for(const e of n.turnedOff)s.push({id:`off:${e.slug}`,kind:"off",row:e});return s}function re(n){const r=new Set;for(const d of n.
onNow)r.add(`on:${d.kind}:${d.key}`);for(const d of n.owners){for(const i of d.repos)if(i.pre)r.add(`repo:${i.slug}`)}for(const d of n.turnedOff)if(d.pre)r.add(
`off:${d.slug}`);const s=B(n,new Set);const o=oe(s);const e={cursor:o?.id??"",ticked:r,expanded:new Set,notice:null,first:0};return U(n,e)}function oe(n){const r=n.
find(o=>o.kind==="repo"&&o.repo.pre||o.kind==="off"&&o.row.pre);if(r!==void 0)return r;let s;for(const o of n){if(o.kind==="repo"&&o.repo.here!=="folder"&&(s===
void 0||s.kind==="repo"&&o.repo.latestMs>s.repo.latestMs))s=o}return s??n.find(o=>o.kind==="folder")??n[0]}function se(n){switch(n.kind){case"on":return"on";case"\
all":case"repo":case"more":return`owner:${n.group.owner}`;case"folder":case"morefolders":case"temp":return"folders";case"account":return"account";case"off":return"\
off"}}function D(n,r,s){const o=n.length;if(o===0)return{first:0,last:-1};const e=Math.min(o-1,Math.max(0,r));const d=l=>{const g=new Set;let p=l;let f=0;for(let w=l;w<
o;w++){const $=se(n[w]);const O=g.size+(g.has($)?0:1);if(w>l&&(f+1>ne||f+1+O>te))break;g.add($);f+=1;p=w}return p};let i=Math.min(o-1,Math.max(0,s));if(e>0&&e<=
i)i=e-1;let a=d(i);while(e>=a&&a<o-1&&i<e){i+=1;a=d(i)}return{first:i,last:a}}function U(n,r){const s=B(n,r.expanded);const o=Math.max(0,s.findIndex(d=>d.id===r.
cursor));const e=D(s,o,r.first).first;return e===r.first?r:{...r,first:e}}function ie(n,r,s){const o=new Set(n.ticked);if(s)o.add(r);else o.delete(r);return{...n,
ticked:o}}function P(n,r){return r.kind==="repo"&&n.ticked.has(`all:${r.group.owner}`)}function ce(n){return n.addOwners.length+n.addRepos.length+n.turnOn.length+
n.stopOwners.length+n.stopRepos.length+n.stopClones.length+(n.addFolders?.length??0)+(n.stopFolders?.length??0)===0}function de(n,r,s,o={}){const e=ue(n,r,s,o);
return e.kind==="state"?{kind:"state",state:U(n,e.state)}:e}function ue(n,r,s,o={}){const e=r.notice===null?r:{...r,notice:null};const d=B(n,e.expanded);const i=()=>{
const g=X(n,e);if(!ce(g)||o.enterFinishesSetup===true)return{kind:"done",change:g};return{kind:"state",state:{...e,notice:u.stayNothing}}};const a=Math.max(0,d.
findIndex(g=>g.id===e.cursor));const l=d[a];switch(s.name){case"up":return{kind:"state",state:{...e,cursor:d[Math.max(0,a-1)]?.id??e.cursor}};case"down":return{
kind:"state",state:{...e,cursor:d[Math.min(d.length-1,a+1)]?.id??e.cursor}};case"space":case"return":{if(l===void 0)return s.name==="return"?i():{kind:"state",state:e};
if(l.kind==="more"){const p=new Set(e.expanded).add(l.group.owner);const f=l.group.repos[L];return{kind:"state",state:{...e,expanded:p,cursor:f?`repo:${f.slug}`:
e.cursor}}}if(l.kind==="temp"){const p=new Set(e.expanded).add(q);const f=n.temporaryFolders[0];return{kind:"state",state:{...e,expanded:p,cursor:f?`folder:${f.
path}`:e.cursor}}}if(l.kind==="morefolders"){const p=new Set(e.expanded).add(z);const f=n.folders[L];return{kind:"state",state:{...e,expanded:p,cursor:f?`folder\
:${f.path}`:e.cursor}}}if(s.name==="return")return i();if(P(e,l))return{kind:"state",state:{...e,notice:u.coveredFooter}};const g=ie(e,l.id,!e.ticked.has(l.id));
if(l.kind==="all"&&g.ticked.has(l.id)){const p=new Set(g.ticked);for(const f of l.group.repos)p.delete(`repo:${f.slug}`);return{kind:"state",state:{...g,ticked:p}}}
return{kind:"state",state:g}}case"t":return{kind:"typed"};case"q":case"escape":return{kind:"quit"};case"g":return o.offerAccount===true?{kind:"account"}:{kind:"\
state",state:e};case"ctrl-c":return{kind:"cancel"};default:return{kind:"state",state:e}}}function X(n,r){const s={addOwners:[],addRepos:[],turnOn:[],stopOwners:[],
stopRepos:[],stopClones:[]};const o=(i,a)=>{if(!i.includes(a))i.push(a)};const e=[];const d=[];for(const i of n.onNow){if(r.ticked.has(`on:${i.kind}:${i.key}`))
continue;if(i.kind==="owner")s.stopOwners.push(i.key);else if(i.kind==="repo")s.stopRepos.push(i.key);else if(i.kind==="folder")d.push(i.key);else s.stopClones.
push(i.key)}for(const i of n.owners){if(r.ticked.has(`all:${i.owner}`)){o(s.addOwners,i.owner);continue}for(const a of i.repos)if(r.ticked.has(`repo:${a.slug}`))
o(s.addRepos,a.slug)}for(const i of n.account){if(!r.ticked.has(`account:${i.kind}:${i.key}`))continue;if(i.kind==="owner")o(s.addOwners,i.key)}for(const i of n.
account){if(i.kind!=="repo"||!r.ticked.has(`account:repo:${i.key}`))continue;if(!s.addOwners.includes(i.key.slice(0,Math.max(0,i.key.lastIndexOf("/")))))o(s.addRepos,
i.key)}for(const i of n.turnedOff)if(r.ticked.has(`off:${i.slug}`))s.turnOn.push(i.slug);for(const i of[...n.folders,...n.temporaryFolders])if(r.ticked.has(`fol\
der:${i.path}`))e.push(i.path);return{...s,...e.length>0?{addFolders:e}:{},...d.length>0?{stopFolders:d}:{}}}function v(n,r){return n===null||n.sessions===0?"":
`${T.sessions(n.sessions)} \xB7 ${T.since(V(n.sinceMs,r))}`}function G(n){if(n===null||n.sessions===0)return"";const r=ee.filter(s=>n.agents[s]>0);return r.length>
1?r.map(s=>T.agent[s]).join(", "):""}function ae(n,r,s,o){const e=Y(o);const d=u.hintTyped(s);const i=d.length+2<=e?[`  ${d}`]:[`  ${u.hintTyped("").trimEnd()}`,
`  ${s}`];return["",...W(T.found(n.found),2,2,e).map(a=>m(r,"strong",a)),...i.map(a=>m(r,"muted",a)),...Q(n,r,e),""]}function Y(n){const r=n!==void 0&&n>0?n:j;return Math.
min(j,r)-1}function fe(n,r){const s=X(n,r);const o=s.addOwners.length+s.addRepos.length+s.turnOn.length+(s.addFolders?.length??0);const e=s.stopOwners.length+s.
stopRepos.length+s.stopClones.length+(s.stopFolders?.length??0);if(o===0&&e===0)return u.countNone;if(e===0)return u.countAdd(o);if(o===0)return u.countStop(e);
return u.countBoth(o,e)}function le(n,r,s){const{colour:o,nowMs:e}=s;const d=B(n,r.expanded);const i=Y(s.columns);const a=t=>{if(t.kind==="on"){const c=t.row;return c.
kind==="owner"?{name:`${c.key}/`,meta:[c.reason,u.ownerOnReposHere(c.reposHere)].join(" \xB7 "),agents:""}:{name:c.kind==="folder"?c.label??c.key:c.key,meta:[c.
reason,v(c.counts,e)].filter(Boolean).join(" \xB7 "),agents:G(c.counts)}}if(t.kind==="repo"){const c=t.repo.here==="repo"?u.thisRepo:t.repo.here==="folder"?u.thisFolder:
"";const k=P(r,t)?u.coveredBy:"";return{name:t.repo.name,meta:[v(t.repo,e),c,k].filter(Boolean).join(" \xB7 "),agents:G(t.repo)}}if(t.kind==="folder"){const c=t.
folder;return{name:c.label,meta:[c.excluded===true?u.turnOnHint:"",v(c,e)].filter(Boolean).join(" \xB7 "),agents:G(c)}}if(t.kind==="off")return{name:t.row.slug,
meta:u.turnOnHint,agents:""};if(t.kind==="account"){return{name:t.row.kind==="owner"?`${t.row.key}/`:t.row.key,meta:u.onAccountHint,agents:""}}return{name:"",meta:"",
agents:""}};const l=d.map(t=>({row:t,...a(t)})).filter(t=>t.name!=="");const g=l.reduce((t,c)=>Math.max(t,c.meta.length),0);const p=l.reduce((t,c)=>Math.max(t,c.
name.length),0);const f=Math.max(12,Math.min(p,i-_-H-g));const w=t=>{if(t.length<=f)return t;const c=t.lastIndexOf("/");return c>=0&&c+1<f?`${t.slice(0,c+1)}${K(
t.slice(c+1),f-c-1)}`:K(t,f)};const $=(t,c,k)=>{const I=t.id===r.cursor;const b=I?"  \u203A ":"    ";return I?m(o,"strong",`${b}${c}${k}`):`${b}${c}${m(o,"muted",
k)}`};const O=t=>r.ticked.has(t.id)||P(r,t)?"[x]":"[ ]";const x=Math.max(0,d.findIndex(t=>t.id===r.cursor));const y=D(d,x,r.first);const h=[];if(y.first>0)h.push(
m(o,"muted",`  ${u.moreAbove(y.first)}`));const S=new Set;let F=false;let A=false;let C=false;let M=false;for(const t of d.slice(y.first,y.last+1)){const c=a(t);
if(t.kind==="on"){if(!F){h.push(m(o,"muted",`  ${u.onNow}`));F=true}}else if(t.kind==="all"||t.kind==="repo"||t.kind==="more"){const k=t.group.owner;if(!S.has(k)){
S.add(k);h.push(`  ${m(o,"text",`${k}/`)}`)}}else if((t.kind==="folder"||t.kind==="morefolders"||t.kind==="temp")&&!M){h.push(m(o,"muted",`  ${u.folders}`));M=true}else if(t.
kind==="account"&&!A){h.push(m(o,"muted",`  ${u.onAccount}`));A=true}else if(t.kind==="off"&&!C){h.push(m(o,"muted",`  ${u.turnedOff}`));C=true}if(t.kind==="all"){
h.push($(t,`${O(t)} ${u.ownerAll(t.group.repos.length)}`,""))}else if(t.kind==="more"){h.push(m(o,"muted",`${t.id===r.cursor?"  \u203A ":"    "}+   ${u.moreChecklist(
t.hidden,t.group.owner)}`))}else if(t.kind==="morefolders"){h.push(m(o,"muted",`${t.id===r.cursor?"  \u203A ":"    "}+   ${u.moreFoldersChecklist(t.hidden)}`))}else if(t.
kind==="temp"){h.push(m(o,"muted",`${t.id===r.cursor?"  \u203A ":"    "}+   ${u.temporaryFolders(t.hidden)}`))}else{const k=c.agents!==""&&_+f+H+c.meta.length+3+
c.agents.length<=i?`${c.meta} \xB7 ${c.agents}`:c.meta;h.push($(t,`${O(t)} ${w(c.name).padEnd(f)}`,`${" ".repeat(H)}${k}`))}}if(y.last<d.length-1)h.push(m(o,"mu\
ted",`  ${u.moreBelow(d.length-1-y.last)}`));h.push("");h.push(m(o,"text",`  ${u.hint}`));const E=fe(n,r);const N=s.enterFinishesSetup===true&&E===u.countNone?u.
enterFinishes:E;h.push(m(o,"strong",`  ${r.notice??N}`));if(s.offerAccount===true)h.push(...W(u.gLine,2,2,i).map(t=>m(o,"muted",t)));return h.map(t=>Z(t,i))}const pe=[
"SIGTERM","SIGINT","SIGHUP"];function he(n,r){if(r?.ctrl===true&&r.name==="c")return{name:"ctrl-c"};if(r?.meta===true)return{name:"escape"};switch(r?.name){case"\
up":case"down":case"return":return{name:r.name};case"space":return{name:"space"};case"t":return{name:"t"};case"g":return{name:"g"};case"q":return{name:"q"};case"\
escape":return{name:"escape"};default:return n===" "?{name:"space"}:{name:"other"}}}function $e(n,r,s){const{input:o,output:e}=s;const d=s.signals??process;const i=s.
onExit??process;const a=s.terminate??(l=>void process.kill(process.pid,l));return new Promise((l,g)=>{let p;const f=()=>{if(p!==void 0)clearTimeout(p);p=setTimeout(
()=>{p=void 0;if(x)return;e.write("\n");$=0;S()},50)};let w=re(n);let $=0;let O=false;let x=false;let y=false;const h=()=>{if(!O)return;O=false;try{o.setRawMode?.(
false)}catch{}};const S=()=>{const t=r.columns?.();const c=le(n,w,{colour:r.colour,nowMs:r.nowMs,typedCommand:r.typedCommand,offerAccount:r.offerAccount,enterFinishesSetup:r.
enterFinishesSetup,columns:t});const k=!y&&r.headerPrinted!==true?`${ae(n,r.colour,r.typedCommand,t).join("\n")}
`:"";y=true;e.write(`${k}${$>0?`${R.up($)}${R.column1}${R.clearBelow}`:""}${c.join("\n")}
`);$=c.length};const F=()=>{try{if($>0)e.write(`${R.up($)}${R.column1}${R.clearBelow}`)}catch{}$=0};const A=new Map;const C=()=>h();const M=()=>{o.off("keypress",
N);if(p!==void 0)clearTimeout(p);if(typeof e.off==="function")e.off("resize",f);for(const[t,c]of A)d.off(t,c);i.off("exit",C);h();o.pause()};const E=t=>{if(x)return;
x=true;F();M();l(t)};function N(t,c){if(x)return;try{const k=de(n,w,he(t,c),{offerAccount:r.offerAccount===true,enterFinishesSetup:r.enterFinishesSetup===true});
if(k.kind==="state"){const I=w;w=k.state;if(w!==I)S()}else if(k.kind==="done")E({kind:"done",change:k.change});else E({kind:k.kind})}catch(k){x=true;F();M();g(k)}}
try{J(o);o.setRawMode?.(true);O=true;i.on("exit",C);for(const t of pe){const c=()=>{if(x)return;x=true;F();M();a(t)};A.set(t,c);d.on(t,c)}o.on("keypress",N);if(typeof e.
on==="function")e.on("resize",f);o.resume();S()}catch(t){x=true;M();g(t)}})}export{X as changeOf,ae as checklistHeader,B as checklistRows,D as checklistWindow,fe as countLine,Y as frameWidth,re as initChecklist,P as isCovered,le as renderFrame,
$e as runChecklist,de as step};
