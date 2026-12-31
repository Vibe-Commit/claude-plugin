import{STATUS as d,relativeAge as W}from"./copy/index.js";import{LOCAL as D}from"./copy/local.js";import{firingSessions as N,readCursor as B,readFirings as F}from"./firing.js";
import{outboxWaiting as J}from"./commit_outbox.js";import{normalizeSlug as I}from"./consent.js";import{heldNames as q}from"./holds.js";import{allowedSlugs as G}from"./slug_consent.js";
import{uploaderAlive as H}from"./hooks/fire_lock.js";import{otherAccountOf as P,uploadIdentity as Q}from"./upload_account.js";import{ingestUrl as X}from"./post.js";
import{loadTargetRecord as E}from"./session_targets.js";import{fileState as Y,loadSessionState as Z,textWaits as $}from"./state.js";import{labelled as A}from"./term.js";
import{readUploaderStatus as w}from"./uploader_status.js";const v=new Set(["done:delivered","drain:delivered","more"]);function tt(t){if(t==="later"||t==="drain\
:later")return"no_answer";if(t.startsWith("fatal:")||t==="drain:fatal")return"credential";if(t.startsWith("threw:")||t==="escaped")return"error";return null}function ft(t,r,e){
const a=X(r);const u=N(t);let l=0;let p=0;const c=new Set(q(t));const g=new Set;const h=new Set;let _=true;for(const n of u){const U=B(t,n);const C=F(t,n,U.offset).
firings;if(C.length===0){for(const{slug:s,ledgerKey:z}of(c.size===0?null:E(t,n))?.targets??[])if(c.has(I(s))&&$(t,z,n,e))h.add(I(s));continue}const S=C[C.length-
1].firing;if(a!==null&&P(t,{url:a,env:r},S.id)!==null)continue;l+=1;const M=E(t,S.sid);const V=M===null||M.targets.length===0?0:Math.min(...M.targets.map(s=>Y(Z(
t,{repoKey:s.ledgerKey,sessionId:S.sid}),"main").sentOffset));p+=Math.max(0,S.eof-V);const k=(M?.targets??[]).map(({slug:s})=>I(s));if(k.length===0||k.some(s=>!c.
has(s)))_=false;else for(const s of k)g.add(s)}const m=a===null?null:Q(t,{url:a,env:r});const i=m===null?null:w(t,m);const K=m!==null&&H(t,m,e);const f=i?.outcomes??
[];const y=[...f].reverse().find(n=>v.has(n.class))??null;const o=f.length===0?null:f[f.length-1];const L=o===null?null:tt(o.class);const x=m===null?0:J(t,m);const O=i?.
counts.outbox_dropped??0;const j=!_||x>0?[]:l>0?[...g]:G(t,[...h]);let b;if(l===0&&x===0&&O===0&&j.length===0)b="up_to_date";else if(!K)b="not_running";else if(j.
length>0||L==="no_answer"&&(y===null||o===null||o.at>=y.at))b="waiting_to_retry";else b="sending";const R=[...f].reverse().find(n=>n.session==="outbox")??null;const T={
waiting:x,rejected:i?.counts.outbox_rejected??0,tagsDropped:i?.counts.outbox_tags_dropped??0,dropped:O,retrying:x>0&&R!==null&&R.class==="outbox:later"};return{
state:b,notInAccount:j,commits:T,heartbeatAgeMs:i===null?null:Math.max(0,e-i.heartbeatAt),behind:{sessions:l,bytes:p,sessionsChecked:u.length},lastAckAtMs:y===null?
null:y.at,lastAttempt:o===null?null:{atMs:o.at,outcome:o.class,problem:L,elapsedMs:o.elapsedMs}}}function bt(t){return{state:t.state,heartbeat_age_ms:t.heartbeatAgeMs,
behind:{sessions:t.behind.sessions,bytes:t.behind.bytes,sessions_checked:t.behind.sessionsChecked},...t.commits.waiting>0||t.commits.rejected>0||t.commits.tagsDropped>
0||t.commits.dropped>0?{commits:{waiting:t.commits.waiting,rejected:t.commits.rejected,tags_dropped:t.commits.tagsDropped,dropped:t.commits.dropped,retrying:t.commits.
retrying}}:{},last_ack_at_ms:t.lastAckAtMs,last_attempt:t.lastAttempt===null?null:{at_ms:t.lastAttempt.atMs,outcome:t.lastAttempt.outcome,status:null,elapsed_ms:t.
lastAttempt.elapsedMs}}}function At(t,r,e,a=false){if(a){const{waiting:p,rejected:c,dropped:g}=t.commits;return[...t.behind.sessionsChecked===0?[]:[D.saving({state:t.
state,sessions:t.behind.sessions})],...p+c+g===0?[]:[D.savingCommits(p,c+g)]].map((h,_)=>A(e,_===0?D.savingLabel:"",h))}const u=t.commits.waiting>0||t.commits.rejected>
0||t.commits.tagsDropped>0||t.commits.dropped>0?[A(e,d.uploadLabel,d.uploadCommits(t.commits.waiting,t.commits.rejected,t.commits.tagsDropped,t.commits.dropped,
t.commits.retrying))]:[];if(t.behind.sessionsChecked===0)return u;const l=[A(e,d.uploadLabel,d.uploadValue({state:t.state,sessions:t.behind.sessions,bytes:t.behind.
bytes,ackAge:t.lastAckAtMs===null?null:W(t.lastAckAtMs,r),attemptAge:t.lastAttempt===null?null:W(t.lastAttempt.atMs,r),problem:t.lastAttempt?.problem??null,notInAccount:t.
notInAccount.join(", ")}))];if(t.state==="not_running"&&t.notInAccount.length===0)l.push(A(e,"",d.uploadNotRunning));return[...l,...u.length>0?[A(e,"",d.uploadCommits(
t.commits.waiting,t.commits.rejected,t.commits.tagsDropped,t.commits.dropped,t.commits.retrying))]:[]]}export{bt as uploaderJson,At as uploaderRows,ft as uploaderView};
