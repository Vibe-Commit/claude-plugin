import{STATUS as i,relativeAge as O}from"./copy/index.js";import{LOCAL as k}from"./copy/local.js";import{firingSessions as U,readCursor as V,readFirings as K}from"./firing.js";
import{outboxWaiting as N}from"./commit_outbox.js";import{normalizeSlug as z}from"./consent.js";import{heldNames as F}from"./holds.js";import{allowedSlugs as J}from"./slug_consent.js";
import{uploaderAlive as q}from"./hooks/fire_lock.js";import{otherAccountOf as B,uploadIdentity as G}from"./upload_account.js";import{ingestUrl as H}from"./post.js";
import{loadTargetRecord as P}from"./session_targets.js";import{fileState as Q,loadSessionState as X}from"./state.js";import{labelled as A}from"./term.js";import{
readUploaderStatus as Y}from"./uploader_status.js";const Z=new Set(["done:delivered","drain:delivered","more"]);function $(t){if(t==="later"||t==="drain:later")
return"no_answer";if(t.startsWith("fatal:")||t==="drain:fatal")return"credential";if(t.startsWith("threw:")||t==="escaped")return"error";return null}function ut(t,r,s){
const a=H(r);const d=U(t);let n=0;let u=0;const p=new Set(F(t));const g=new Set;let h=true;for(const c of d){const E=V(t,c);const j=K(t,c,E.offset).firings;if(j.
length===0)continue;const M=j[j.length-1].firing;if(a!==null&&B(t,{url:a,env:r},M.id)!==null)continue;n+=1;const x=P(t,M.sid);const T=x===null||x.targets.length===
0?0:Math.min(...x.targets.map(l=>Q(X(t,{repoKey:l.ledgerKey,sessionId:M.sid}),"main").sentOffset));u+=Math.max(0,M.eof-T);const C=(x?.targets??[]).map(({slug:l})=>z(
l));if(C.length===0||C.some(l=>!p.has(l)))h=false;else for(const l of C)g.add(l)}const e=a===null?null:G(t,{url:a,env:r});const m=e===null?null:Y(t,e);const R=e!==
null&&q(t,e,s);const f=m?.outcomes??[];const _=[...f].reverse().find(c=>Z.has(c.class))??null;const o=f.length===0?null:f[f.length-1];const D=o===null?null:$(o.
class);const y=e===null?0:N(t,e);const I=m?.counts.outbox_dropped??0;const S=!h||y>0?[]:n>0?[...g]:J(t,[...p]);let b;if(n===0&&y===0&&I===0&&S.length===0)b="up_\
to_date";else if(!R)b="not_running";else if(S.length>0||D==="no_answer"&&(_===null||o===null||o.at>=_.at))b="waiting_to_retry";else b="sending";const L=[...f].reverse().
find(c=>c.session==="outbox")??null;const W={waiting:y,rejected:m?.counts.outbox_rejected??0,tagsDropped:m?.counts.outbox_tags_dropped??0,dropped:I,retrying:y>0&&
L!==null&&L.class==="outbox:later"};return{state:b,notInAccount:S,commits:W,heartbeatAgeMs:m===null?null:Math.max(0,s-m.heartbeatAt),behind:{sessions:n,bytes:u,
sessionsChecked:d.length},lastAckAtMs:_===null?null:_.at,lastAttempt:o===null?null:{atMs:o.at,outcome:o.class,problem:D,elapsedMs:o.elapsedMs}}}function pt(t){return{
state:t.state,heartbeat_age_ms:t.heartbeatAgeMs,behind:{sessions:t.behind.sessions,bytes:t.behind.bytes,sessions_checked:t.behind.sessionsChecked},...t.commits.
waiting>0||t.commits.rejected>0||t.commits.tagsDropped>0||t.commits.dropped>0?{commits:{waiting:t.commits.waiting,rejected:t.commits.rejected,tags_dropped:t.commits.
tagsDropped,dropped:t.commits.dropped,retrying:t.commits.retrying}}:{},last_ack_at_ms:t.lastAckAtMs,last_attempt:t.lastAttempt===null?null:{at_ms:t.lastAttempt.
atMs,outcome:t.lastAttempt.outcome,status:null,elapsed_ms:t.lastAttempt.elapsedMs}}}function gt(t,r,s,a=false){if(a){const{waiting:u,rejected:p,dropped:g}=t.commits;
return[...t.behind.sessionsChecked===0?[]:[k.saving({state:t.state,sessions:t.behind.sessions})],...u+p+g===0?[]:[k.savingCommits(u,p+g)]].map((h,e)=>A(s,e===0?
k.savingLabel:"",h))}const d=t.commits.waiting>0||t.commits.rejected>0||t.commits.tagsDropped>0||t.commits.dropped>0?[A(s,i.uploadLabel,i.uploadCommits(t.commits.
waiting,t.commits.rejected,t.commits.tagsDropped,t.commits.dropped,t.commits.retrying))]:[];if(t.behind.sessionsChecked===0)return d;const n=[A(s,i.uploadLabel,
i.uploadValue({state:t.state,sessions:t.behind.sessions,bytes:t.behind.bytes,ackAge:t.lastAckAtMs===null?null:O(t.lastAckAtMs,r),attemptAge:t.lastAttempt===null?
null:O(t.lastAttempt.atMs,r),problem:t.lastAttempt?.problem??null,notInAccount:t.notInAccount.join(", ")}))];if(t.state==="not_running"&&t.notInAccount.length===
0)n.push(A(s,"",i.uploadNotRunning));return[...n,...d.length>0?[A(s,"",i.uploadCommits(t.commits.waiting,t.commits.rejected,t.commits.tagsDropped,t.commits.dropped,
t.commits.retrying))]:[]]}export{pt as uploaderJson,gt as uploaderRows,ut as uploaderView};
