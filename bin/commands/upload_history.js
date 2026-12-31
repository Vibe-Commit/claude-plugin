import{spawn as bt}from"node:child_process";import{existsSync as K}from"node:fs";import{constants as It,setPriority as Et}from"node:os";import{fetchCaptureRoute as Ct}from"../capture_route.js";
import{normalizeSlug as lt}from"../consent.js";import{HISTORY as i}from"../copy/history.js";import{LOCAL as Q}from"../copy/local.js";import{loadCredential as q}from"../credential.js";
import{isErased as L}from"../erased_list.js";import{takeOffDeleted as At}from"../locals_first.js";import{historyView as Lt,agreedTo as Pt,claimMove as Tt,copyName as A,
covers as J,isSettled as X,isStillAsked as Nt,isUpto as Z,mayWait as Rt,moveWaits as vt,noteDone as ct,openPlan as x,readDone as B,readNow as Dt,readPlan as V,saveCounted as Ht,
saveNow as Wt,savePlan as Ut,stopPlan as jt,troubleSince as ft}from"../history_state.js";import{queueCommits as zt,withoutOff as Yt,withPaths as qt}from"../history_lines.js";
import{agentEnds as ut,asker as dt,cloudName as Bt,endOf as P,historyAccount as tt,isChosen as j,listSessions as nt,localExport as Vt,saveMoved as mt}from"../history_moves.js";
import{uploadCopy as $t,withLabels as Ft}from"../history_upload.js";import{claimSessionWriter as Gt}from"../hooks/fire_lock.js";import{channelCommand as pt}from"../install.js";
import{endPackage as wt,historyPath as et,runInBackground as Kt}from"../local_package.js";import{deleteDue as yt,modeAt as Qt,modeChanged as Jt}from"../mode.js";
import{askedAgain as Xt}from"../open_turns.js";import{ingestUrl as st}from"../post.js";import{terminalSafe as gt}from"../printable.js";import{REQUEST_TIMEOUT_MS as Zt,
SESSION_BEAT_MS as xt,SESSION_LOCK_STALE_MS as tn}from"../replay.js";import{forgetCommits as nn,SESSION_LIVE_WINDOW_MS as en}from"../spool.js";import{labelled as sn,
wrap as D}from"../term.js";import{canAsk as on}from"../terminal.js";import{scaledMs as ot,setTimerScaleFromEnv as rn}from"../timer_scale.js";import{boundIdentity as an}from"../upload_account.js";
import{wakeUploader as ht,withoutGitLocalEnv as ln}from"../uploader_wake.js";import{saysYes as cn}from"./account_request.js";import{waitingLines as fn}from"./off_local.js";
import{writeLines as $}from"./context.js";const _t=[2e3,5e3,15e3,6e4,3e5];const un=6e4;const dn=3e3;const[mn,pn]=[15e3,40];const F=t=>new Promise(o=>setTimeout(
o,ot(t)));async function kt(t){try{return await nt(dt(t))}catch{return null}finally{wt(t)}}const it=10;const St=10;const rt=t=>[...t.slice(0,it),...t.length>it?
[i.more(t.length-it)]:[]].map(o=>gt(o)).join(", ");async function Qn(t,o,f){const{home:d,env:m}=t;const a=(...n)=>$(t.stdout,n.flatMap(e=>["",...D(e,2)]));const y=yt(
d);if(y!==null){if(o===null)return;a(i.beingDeleted);return $(t.stdout,["",...fn(t,y)])}if(!K(et(d)))return o===null?void 0:a(i.nothingHere);const h=q({env:m,home:d});
const p=st(m);if(h.kind!=="ok"||p===null)return;const k=n=>pt(m,t.selfPath,n);const N=await kt(d);if(N===null)return a(i.notRead);const{sessions:H,unreadable:R}=N;
const C=tt(d,p,m,h.credential);if(C===null)return a(i.signInChanges);const W=B(d).filter(n=>n.account===C&&n.kind!=="known");const U=(n,e)=>!L(d,n.session_id)&&
!W.some(u=>u.id===n.session_id&&u.repo===e&&Z(u,P(n))&&(X(u)||u.kind==="left"&&o===null));const S=new Map;for(const n of H)if(!L(d,n.session_id))for(const e of n.
repos)S.set(e,(S.get(e)??0)+(U(n,e)?1:0));if(S.size===0)return R>0?a(i.unreadable(R)):o===null?void 0:a(i.nothingHere);const M=new Map([...S.keys()].map(n=>[n,Bt(
n)]));const v=[...S].filter(([n])=>j(d,M.get(n))).sort((n,e)=>e[1]-n[1]);const O=(n,e)=>lt(n)===lt(e);const E=o===null?v:v.filter(([n])=>o.some(e=>O(e,n)||O(e,M.
get(n))));const b=E.filter(([,n])=>n>0);if(o===null&&b.length===0&&W.length>0)return;if(o!==null&&b.length===0&&E.length>0)a(i.nothingLeft(rt(E.map(([n])=>M.get(
n)))));const z=(o??[]).filter(n=>!v.some(([e])=>O(n,e)||O(n,M.get(e))));const Y=[...S.keys()].filter(n=>!v.some(([e])=>e===n)).map(n=>M.get(n));if(z.length>0)a(
i.unknownRepo(rt(z)));let s=null;if(b.length>0){const n=[];for(let r=0;r<b.length;r+=St){n.push(...await Promise.all(b.slice(r,r+St).map(async([l])=>{const g=await Ct(
p,h.credential,M.get(l),{fetch:f.fetch,timeoutMs:dn});return g.kind!=="ok"?null:g.destination==="personal"?i.personal:g.orgName})))}const e=H.flatMap(r=>b.flatMap(
([l])=>r.repos.includes(l)&&U(r,l)?[{id:r.session_id,repo:l,end:P(r),agents:ut(r)}]:[]));const u=new Set(e.map(({id:r})=>r)).size;$(t.stdout,["",...D(i.heading(
u),2),...b.flatMap(([r,l],g)=>D(i.row(gt(M.get(r)),l,n[g]??null),4))]);a(i.whole,i.resumed,i.linesOnly);if(o!==null)s=true;else if(on(t)){if(x(d,C)!==null)a(i.alsoStops);
$(t.stdout,[""]);s=await cn(t,i.question)}const _=k(i.uploadCommand(b.map(([r])=>M.get(r)).join(",")));const c=k(Q.statusCommand);const w=s===null?x(d,C):null;if(s===
true){Ut(d,{identity:C,repos:Object.fromEntries(b.map(([r])=>[r,M.get(r)])),sessions:e});Mt(t);a(i.started(c))}else if(w!==null){Mt(t);a(i.goesOn(c));if(!e.every(
r=>w.sessions.some(l=>A(l)===A(r)&&J(l,r))))a(i.notInIt(_))}else a(s===false&&jt(d,C)?i.noMore(_):i.how(_))}if(Y.length>0)a(i.notChosen(rt(Y)));if(R>0)a(i.unreadable(
R));a(i.stays(k(i.whyLocal),k(i.readLocal)))}function Mt(t){if(t.selfPath===""||!K(et(t.home))||!vt(t.home))return;const o=bt(process.execPath,[t.selfPath,"__up\
load-history"],{detached:true,stdio:"ignore",windowsHide:true,cwd:t.home,env:ln(t.env)});o.on("error",()=>void 0);o.unref()}function wn({home:t,env:o}){const[f,
d]=[q({env:o,home:t}),st(o)];const m=V(t)?.identity??(f.kind==="ok"&&d!==null?tt(t,d,o,f.credential):null);const a=[...new Map(B(t).filter(p=>p.account===m&&X(p)&&
!L(t,p.id)).map(p=>[A(p),p])).values()];const[y,h]=[a.reduce((p,k)=>p+(k.without??0),0),a.filter(p=>p.partly===true).length];return[...y>0?[i.without(y)]:[],...h>
0?[i.partly(h)]:[]]}async function Jn(t,o){if(!K(et(t.home)))return[];if(ft(t.home)!==null)await kt(t.home);const f=ft(t.home)!==null?["",...D(i.trouble,2),`  ${Q.
fixLabel}:`,`    ${Q.updateCommand}`]:[];const d=wn(t).flatMap(k=>["",...D(k,2)]);if(o===null)return[...d,...f];const m=o.moved+o.there+o.left;const a=V(t.home);
const y=pt(t.env,t.selfPath,i.uploadCommand(Object.values(a?.repos??{}).join(",")));const h=o.running?i.running(m,o.of):o.finished&&m>=o.of?i.moved(o.moved):null;
const p=[...h===null?[i.stopped(m,o.of,y)]:[],...o.running&&o.waits&&m<o.of?[i.waits]:[],...o.there>0?[i.there(o.there)]:[],...o.left>0?[i.left(o.left)]:[]];return[
...h===null?[]:[sn(4,i.label,h)],...p.flatMap(k=>["",...D(k,2)]),...d,...f]}class T extends Error{}async function yn(t,o,f=Date.now,d=""){for(let m=V(t);m!==null;){
const a=await gn(t,o,m,f,d);const y=a?V(t):x(t,m.identity);if(y===null||y.identity!==m.identity||a&&y.sessions.every(h=>m.sessions.some(p=>A(p)===A(h)&&J(p,h))))
return;m=y}}async function gn(t,o,f,d,m){const a=st(o);if(a===null||Qt(t)!=="cloud")return true;const y=Tt(t);if(y===null)return true;let h=true;const p=setInterval(
()=>y.refresh(),un);const k=dt(t);const N=new Set;let H=0;const R=()=>!Jt(t)&&yt(t)===null&&(h=Nt(t,f))&&y.refresh();const C=s=>tt(t,a,o,s)===f.identity;const W=new Map(
f.sessions.map(s=>[A(s),s]));const U=({session_id:s},n)=>W.get(A({id:s,repo:n}))?.end;const S=(s,n)=>B(t).some(e=>e.account===f.identity&&e.id===s.session_id&&e.
repo===n&&e.kind!=="known"&&Z(e,U(s,n)??0));const M=s=>O(s).some(n=>!S(s,n)&&!J(W.get(A({id:s.session_id,repo:n})),{end:P(s),agents:ut(s)}));const v=s=>{const n=B(
t).filter(e=>e.account===f.identity&&e.id===s.session_id&&X(e)&&Z(e,P(s))).map(({repo:e})=>e);if(O(s).length>0&&O(s).every(e=>n.includes(e)))At(t,s.session_id)};
const O=s=>s.repos.filter(n=>n in f.repos&&U(s,n)!==void 0);const E=()=>{if(!R())throw new T};try{E();const s=await nt(k);if(s===null)return true;const n=c=>c.last_ms??
0;const e=c=>Math.max(0,n(c)+en-d());const u=s.sessions.sort((c,w)=>e(c)-e(w)||n(w)-n(c));const _=(c,w=false)=>{const r=new Set(u.flatMap(l=>L(t,l.session_id)?[]:
O(l).map(g=>A({id:l.session_id,repo:g}))));Ht(t,f.sessions.filter(l=>r.has(A(l))).length,c,w)};E();_(false);for(const c of u){const w=c.session_id;v(c);if(L(t,w)||
O(c).every(g=>S(c,g)))continue;if(M(c))continue;const r=e(c)>0;if(r){_(false,true);await F(e(c))}E();if(r&&Lt(t)?.waits===true)_(false);if(L(t,w))continue;const l=await Vt(
t,w).catch(()=>({kind:"busy"}));if(l.kind==="none")continue;if(l.kind!=="ok"){await b(c,O(c).filter(g=>!S(c,g)),l.kind==="busy");continue}if(M(l.exported.session))
continue;for(const g of O(c))if(!N.has(g))await Y({id:w,repo:g,slug:f.repos[g]},l.exported);v(l.exported.session)}for(const[c,w]of Object.entries(f.repos))if(!N.
has(c)&&j(t,w)){E();await z(w)}E();_(N.size===0&&H===0)}catch(s){if(!(s instanceof T))throw s}finally{clearInterval(p);wt(t);y.release()}return h;async function b(s,n,e){
if(e&&await nt(k)===null)throw new T;const u=s.session_id;if(e&&Rt(t,u))H+=1;else for(const _ of n)ct(t,{account:f.identity,id:u,repo:_,kind:"left",upto:P(s)})}
async function z(s){const n=q({env:o,home:t});const e=n.kind==="ok"?an(t,{url:a,env:o},n.credential):null;if(n.kind!=="ok"||e===null||!C(n.credential))throw new T;
let u=0;await zt({home:t,env:o,credential:n.credential,identity:e,slug:s,nowMs:d(),makeRoom:async()=>{E();ht(m,t,o,true);await F(mn);return(u+=1)<pn}});ht(m,t,o,
true)}async function Y({id:s,repo:n,slug:e},u){const _=()=>ct(t,{account:f.identity,id:s,repo:n,kind:"left",upto:P(u.session)});let c=0;for(let w=0;;w+=1){E();if(S(
u.session,n))return;const r=q({env:o,home:t});if(r.kind!=="ok"||!C(r.credential))throw new T;if(!j(t,e))return _();const l=await Gt(t,s,{staleAfterMs:tn,deadlineAtMs:Date.
now()+ot(1e4),wait:F});const g=setInterval(()=>l?.refresh(),ot(xt));const at=()=>{clearInterval(g);l?.release()};if(S(u.session,n))return at();const Ot=l===null?
{kind:"later"}:await $t({url:a,credential:r.credential,ask:k,exported:qt(t,e,n,Ft(Yt(t,e,n,u),n)),repo:n,slug:e,waits:Xt(t,s,e),under:Dt(t,s,n),before:()=>R()&&
C(r.credential)&&j(t,e)&&!L(t,s)&&l.refresh(),held:()=>l.refresh(),note:G=>Wt(t,{id:s,repo:n,...G}),named:G=>mt(t,{upto:P(u.session),account:f.identity,id:s,repo:n,
result:{kind:"known",conversation:G},local:u.session.conversation_id}),timeoutMs:Zt});const I=l?.refresh()===false?{kind:"later"}:Ot;if(I.kind==="moved")nn(t,s,
I.shas);if(I.kind==="moved"||I.kind==="there")mt(t,{upto:P(u.session),account:f.identity,id:s,repo:n,result:I,local:u.session.conversation_id,agreedMs:Pt(t,{id:s,
repo:n})});at();switch(I.kind){case"moved":case"there":return;case"refused":case"unreadable":return L(t,s)?void 0:_();case"signed-out":throw new T;case"stopped":
if(L(t,s))return;if(!j(t,e))return _();throw new T;case"later":if(I.status===403)return void N.add(n);if((I.reached??0)>c){c=I.reached;w=0}if(w===_t.length){if(I.
status===400)return _();if(I.local===true)return await b(u.session,[n],true);throw new T}await F(Math.max(_t[w],I.retryAfterMs??0))}}}}async function Xn(t,o,f){
try{rn(o);Et(It.priority.PRIORITY_LOW)}catch{}Kt();await yn(t,o,Date.now,f).catch(()=>void 0)}export{Jn as historyLines,yn as moveHistory,Qn as offerHistory,Xn as runUploadHistory,Mt as startMove};
