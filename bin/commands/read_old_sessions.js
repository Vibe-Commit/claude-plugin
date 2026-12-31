import{spawn as $}from"node:child_process";import{existsSync as J}from"node:fs";import{constants as q,setPriority as Q}from"node:os";import{Writable as V}from"node:stream";
import{classifyCodexRollout as X}from"../agents/codex_children.js";import{lookForOldCopies as Z}from"../client_copies.js";import{grantsUnreadable as ee,isCaptureAllowed as R,
normalizeSlug as T}from"../consent.js";import{BACKFILL as k,COMMANDS as L}from"../copy/index.js";import{LOCAL as h}from"../copy/local.js";import{loadCredential as te}from"../credential.js";
import{EXIT as M}from"../exit.js";import{resolveRepoSlug as ne,unlessSilent as B}from"../git.js";import{hookClones as oe}from"../hook_clones.js";import{channelCommand as _}from"../install.js";
import{endPackage as se,greetPackage as ie,runInBackground as re}from"../local_package.js";import{isStoppedForDelete as ae,modeAt as le,modeChanged as ce,personsEnv as de}from"../mode.js";
import{claimReading as fe,clearDeadLock as ue,holdFor as pe,leftBefore as D,neverRead as he,readingNow as z,readList as me,saveList as ge,saveProgress as F,takeAskedFor as we}from"../old_sessions.js";
import{onDisk as E,withUnpacked as ke}from"../packed_sessions.js";import{ingestUrl as ye}from"../post.js";import{terminalSafe as Se}from"../printable.js";import{
resolveProjectKeys as ve}from"../project.js";import{findCommits as be,tellFacts as Me}from"../repository_facts.js";import{findSubagentTranscriptsChecked as Oe,loadTargetRecord as O}from"../session_targets.js";
import{fileState as Ce,loadSessionState as Ae}from"../state.js";import{tildePath as Pe,wrap as v}from"../term.js";import{scaledMs as _e,setTimerScaleFromEnv as Ie}from"../timer_scale.js";
import{withoutGitLocalEnv as Re}from"../uploader_wake.js";import{admitSession as Te,finishCodexChildren as Le,planBackfill as N,startRun as Be,uploadOne as j,uploadParent as De}from"./backfill.js";
import{grantsUnreadableBlock as ze}from"./connect.js";import{writeLines as S}from"./context.js";import{oldCopyBlock as Fe}from"./status_local.js";const Ee="/loc\
al/v1/scan-old-sessions";const Ne=64;const je=256*1024*1024;const Ue=10*6e4;const Ge=12e4;const xe=[2e3,5e3,15e3,3e4];const Ke=6e4;const We=e=>new Promise(t=>setTimeout(
t,_e(e)));function Ye(e){if(z(e.home)?.running===true)return;ue(e.home);const t=$(process.execPath,[e.selfPath,"__read-old-sessions"],{detached:true,stdio:"igno\
re",windowsHide:true,cwd:e.home,env:Re(de(e.env))});t.on("error",()=>void 0);if(t.pid!==void 0)pe(e.home,t.pid);t.unref()}function He(e,t){const n=N(e,t);const o=D(
e.home);return{plan:n,count:n.total,outside:(n.parent??[]).length,again:(n.sent??[]).length+(n.outside??[]).length+o.left.length+o.outside+o.silent+(n.gitSilent??
0)>0,notes:[...n.cursorSessions>0?[h.cursorOld]:[],...n.noReflog.map(({path:s,sessions:i})=>h.noReflog(i,Se(Pe(s,e.home)))),...(n.folderGone??0)>0?[h.folderGone(
n.folderGone)]:[],...(n.gitSilent??0)>0?[h.gitSilent(n.gitSilent)]:[]]}}function $e(e,t,n){const o=_(e.env,e.selfPath,h.statusCommand);const s=z(e.home);if(s?.running===
true)return S(e.stdout,["",...v(h.readingAlready(s.done,s.of,o),2)]);try{H(e.home,n)}catch{}Ye(e);S(e.stdout,["",...v(t>0?h.readingStarted(t,o):h.lookingAgain,2)])}
async function Bt(e){if(ee(e.home)){S(e.stderr,ze(e,_(e.env,e.selfPath,L.backfill)));return M.failure}const t=await ie(e.home);const n=Z(e);if(typeof t==="strin\
g"||n.length>0){S(e.stdout,typeof t==="string"?[...v(h.fault(t),2),`  ${h.fixLabel}:`,...h.fixes(t).map(a=>`    ${_(e.env,e.selfPath,a)}`)]:Fe(e,n,h.notLocalYetWhat,
h.notLocalYetWhy,L.backfill));return M.failure}const{count:o,again:s,notes:i,plan:r}=He(e);if(o===0&&!s)S(e.stdout,["",...v(h.nothingOld,2)]);else $e(e,o,r);if(i.
length>0)S(e.stdout,["",...i.flatMap(a=>v(a,2))]);return o===0&&!s?M.empty:M.ok}function Je(e,t){const n=()=>new V({write:(o,s,i)=>i()});return{env:t,home:e,cwd:e,
nodeVersion:process.versions.node,colour:false,stdinIsTty:false,stdout:n(),stderr:n(),ask:()=>Promise.reject(new Error("nobody to ask")),now:()=>new Date,selfPath:process.
argv[1]??""}}function U(e,t){const n=te({env:t,home:e});const o=ye(t);return le(e)!=="local"||n.kind!=="ok"||o===null?null:Be(Je(e,t),{url:o,credential:n.credential,
requestTimeoutMs:Ge})}const G=(e,t)=>"clone"in t?j(e,t):De(e,t);async function Dt(e,t,n){const o=U(e,t);if(o===null)return false;let s=false;for(const i of n)s=
(await G(o,i)).kind==="uploaded"||s;return s}function x({home:e,env:t},{agent:n,path:o,sessionId:s,size:i}){if(s===null)return[];const r=[{path:o,file:"main",size:i},
...Oe(e,t,o).found.map(a=>({path:a.path,file:a.fileKey,size:a.size}))];return r.map(a=>({...a,path:E(a.path),agent:n,session_id:s}))}function qe(e){const t=[];let n=Infinity;
for(const o of e){if(n+o.size>je||t.at(-1).length===Ne){t.push([]);n=0}t.at(-1).push(o);n+=o.size}return t}async function Qe(e,t){try{const n=await fetch(new URL(
Ee,e),{method:"POST",headers:{"content-type":"application/json",accept:"application/json"},body:JSON.stringify({schema:1,files:t.map(({size:s,...i})=>i)}),signal:AbortSignal.
timeout(Ue)});if(n.status!==200)return null;const{files:o}=await n.json();return(o??[]).flatMap(({commands:s})=>(s??[]).flatMap(({ids:i})=>Array.isArray(i)?i.filter(
r=>typeof r==="string"&&/^[0-9a-f]{7,40}$/.test(r)):[]))}catch{return null}}async function C(e,t){let n=await e();for(const o of xe){if(!t(n))break;await We(o);
n=await e()}return n}function Ve(e){switch(e.kind){case"failed":return e.refused===true?"never":Xe.includes(e.reason)?"not ours":"left";case"skipped":return e.reason===
k.fileGone?"never":e.reason===k.parentBusy||e.reason===k.couldntBeRead?"left":"not ours";case"held":case"stopped":case"rejected":return"left";default:return"not\
 ours"}}const Xe=[k.unrecognisedFileName,k.noRepoIdentity,k.repositoryForbidden];const K=e=>"clone"in e?{slug:e.slug,commonDir:e.commonDir,clone:e.clone}:null;const W=e=>({
id:e.sessionId,lastMs:e.mtimeMs,path:e.path,...K(e)});function Y(e,t){const n=new Map;let o=0;for(const s of e){const i=K(s);if(i===null)o+=1;else{const r=JSON.
stringify(i);n.set(r,{...i,count:(n.get(r)?.count??0)+1})}}return{left:[...n.values()],outside:o,never:[...t.values()]}}function Ze(e,t){const[n,o]=[me(e),D(e)];
const s=({path:l,sessionId:c})=>c!==null&&!J(E(l));const i=(l,c)=>"clone"in l&&l.slug===c.slug&&l.commonDir===c.commonDir&&l.clone===c.clone;const r=o.left.flatMap(
({count:l,...c})=>n.repos.filter(u=>i(u,c)&&s(u)&&Ce(Ae(e,{repoKey:u.clone,sessionId:u.sessionId}),"main").sentOffset===0).slice(0,Math.max(0,l-t.filter(u=>i(u,
c)).length)));const a=n.parents.filter(l=>s(l)&&O(e,l.sessionId)===null).slice(0,o.outside);return[...r,...a].map(W)}const A=e=>[...e].sort((t,n)=>n.mtimeMs-t.mtimeMs);
function H(e,t){const n=A(t.repos.flatMap(({candidates:l})=>l));const o=A(t.parent??[]);const s=(t.outside??[]).filter(({sessionId:l})=>(O(e,l)?.targets??[]).length===
0);const i=new Map([...he(e),...Ze(e,[...n,...o])].map(l=>[l.id,l]));const[r,a]=[t.total+s.length,t.gitSilent??0];ge(e,{repos:n,parents:o});F(e,{done:0,of:r+a,failed:0,
nowhere:0,...Y([...n,...o,...s],i),silent:a});return{repos:n,parents:o,waiting:s,all:r,never:i}}class b extends Error{}class et{run;beat;silent;places=new Map;ids=new Set;missed=new Map;never;constructor(t,n,o,s){
this.run=t;this.beat=n;this.silent=o;this.never=new Map(s)}note(t,n){const o=n.kind==="uploaded"||n.kind==="deferred"?null:Ve(n);this.missed.delete(t.path);if(t.
sessionId!==null)this.never.delete(t.sessionId);if(o==="left")this.missed.set(t.path,t);else if(o==="never"&&t.sessionId!==null)this.never.set(t.sessionId,W(t))}save(t,n){
const{done:o,of:s,nowhere:i,ended:r}=t;const a=this.silent;F(this.run.ctx.home,{done:r===true?o+a:o,of:s+a,failed:this.missed.size+(r===true?a:0),nowhere:i,...Y(
n,this.never),silent:a})}goOn(){if(ce(this.run.ctx.home)||ae(this.run.ctx.home)||!this.beat())throw new b}addPlace(t,n,o){this.places.set(n,{repo:t,commonDir:n,
clone:o})}addChosen(){const{home:t}=this.run.ctx;for(const n of oe(t)){const o=B(()=>ve(n,true));if(o===null||o==="silent"||this.places.has(o.consent))continue;
const s=B(()=>T(ne(o.worktree,true)));if(s!=="silent"&&R(t,o,()=>s))this.addPlace(s,o.consent,o.worktree)}}async lookAt(t,n){const{ctx:o}=this.run;await this.look(
t.filter(s=>s.agent!=="codex-cli"&&n(s)).flatMap(s=>x(o,s)));for(const s of t){if(s.agent==="codex-cli")await ke(o.home,async()=>n(s)?this.look(x(o,s)):void 0)}}async look(t){
for(const n of qe(t)){this.goOn();const o=await C(()=>Qe(this.run.url,n),s=>s===null);if(o===null)throw new b;for(const s of o)this.ids.add(s)}}async tell(){const{
home:t,env:n,now:o}=this.run.ctx;const s=new Map;for(const i of this.places.values()){const{repo:r,commonDir:a}=i;this.goOn();const{fits:l,ambiguous:c}=be(a,[...this.
ids]);if(l.size+c.length===0)continue;const u=await C(()=>Me({home:t,env:n,repo:r,commonDir:a,shas:[...l],fits:l,ambiguous:c,nowMs:o().getTime()}),g=>g===null);
if(u===null)throw new b;for(const{session_id:g}of u.links)s.set(g,(s.get(g)??new Set).add(i))}return s}async readAll(t,n,o){const{home:s}=this.run.ctx;const i=[];
const r=new Map(t.map(d=>[d.path,d]));const a=new Set;let l=0;const c=()=>this.save({done:n-o.length-i.length-r.size,of:n,nowhere:0},[...r.values(),...this.missed.
values(),...i,...o]);c();while(r.size>0){this.goOn();const d=new Set(we(s));const p=d.size===0?[]:[...r.values()].filter(({sessionId:f})=>f!==null&&d.has(f));for(const f of p.
length>0?p:[r.values().next().value]){const m=await C(()=>G(this.run,f),({kind:y})=>y==="stopped");l=m.kind==="stopped"||m.kind==="rejected"?l+1:0;if(l===2)throw new b;
r.delete(f.path);this.note(f,m);const w=m.kind==="skipped"&&m.reason===k.parentBusy;if(w&&!a.has(f.path)){a.add(f.path);this.missed.delete(f.path);r.set(f.path,
f)}else if(!("clone"in f)&&(m.kind==="uploaded"||m.kind==="skipped"&&(m.reason===k.parentTouchedNothing||m.reason===k.parentOtherRepository)))i.push(f);c()}}const u=new Map(
t.map(d=>[d.path,d]));const g=this.run.children.map(({path:d})=>u.get(d));for(const[d,p]of(await Le(this.run)).entries()){const f=g[d];if(f!==void 0)this.note(f,
p)}c();return i}async placeByCommits(t){await this.lookAt(t,()=>true);const n=await this.tell();let o=0;for(const s of t){const i=O(this.run.ctx.home,s.sessionId)?.
targets??[];const r=[...n.get(s.sessionId)??[]];let a=false;for(const{repo:l,commonDir:c,clone:u}of r){if(i.some(d=>T(d.slug)===l||d.commonDir===c))continue;this.
goOn();const{kind:g}=await C(()=>j(this.run,{...s,slug:l,commonDir:c,clone:u,dir:u,byCommit:true}),d=>d.kind==="stopped");a||=g!=="uploaded"}if(a)this.missed.set(
s.path,s);else if(i.length+r.length===0)o+=1}return o}}async function tt(e,t){const n=fe(e);if(n===null)return;const o=setInterval(()=>n.refresh(),Ke);try{const s=U(
e,t);if(s===null)return;const{ctx:i}=s;const r=N(i);const{repos:a,parents:l,waiting:c,all:u,never:g}=H(e,r);const d=r.outside??[];const p=new et(s,n.refresh,r.gitSilent??
0,g);p.addChosen();await p.lookAt(A([...a,...r.sent??[]]),w=>{const y=Te(s,w).kind==="admitted"&&(w.agent!=="codex-cli"||X(w.path,s.codexIndex()).kind==="root");
if(y)p.addPlace(w.slug,w.commonDir,w.clone);return y});await p.tell();const f=await p.readAll(A([...a,...l]),u,c);for(const{sessionId:w}of f){for(const{slug:y,ledgerKey:I,
commonDir:P}of O(e,w)?.targets??[]){if(P!==null&&R(e,{worktree:I,consent:P},()=>y))p.addPlace(y,P,I)}}const m=f.length+d.length===0?0:await p.placeByCommits([...f,
...d]);p.save({done:u,of:u,nowhere:m,ended:true},p.missed.values())}catch(s){if(!(s instanceof b))throw s}finally{clearInterval(o);se(e);n.release()}}async function zt(e,t){
try{Ie(t);Q(q.priority.PRIORITY_LOW)}catch{}re();await tt(e,t).catch(()=>void 0)}export{Bt as backfillHere,qe as batchesOf,He as leftToRead,tt as readOldSessions,Dt as readThese,zt as runReadOldSessions,$e as startAndSay,Ye as startReading};
