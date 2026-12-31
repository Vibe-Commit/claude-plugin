import{randomUUID as I}from"node:crypto";import{spawnSync as N}from"node:child_process";import{DIALECTS as C}from"./agents/registry.js";import{appendObservation as T,
noteObservationSkipped as k,noteObservedSha as P,OUTBOX_TTL_MS as O}from"./commit_outbox.js";import{namesARepository as U,normalizeSlug as G,readAccountState as X,
writeAccountState as H}from"./consent.js";import{loadCredential as K}from"./credential.js";import{rebaseInProgress as W}from"./git.js";import{gitEnv as Y}from"./git_env.js";
import{lineKeyFor as $,noteKeyWanted as z}from"./line_keys.js";import{withMachineLock as J}from"./machine_lock.js";import{checkoutKeyOf as q,keyBytes as V,NORMALISATION_VERSION as Z,
tagsOfPatch as j}from"./line_tags.js";import{physicalPath as Q}from"./physical_path.js";import{clearSpawnBudget as tt,SPAWN_BUDGET_FRACTION as et,startSpawnBudget as nt}from"./spawn_budget.js";
import{ingestUrl as ot}from"./post.js";import{boundIdentity as it}from"./upload_account.js";const b=1e3;const rt=2e4;const lt=4*1024*1024;const ut=5e3;const st=1e4;
const ft=1024;const w=200;const ct=16;const at=150;const dt=35e5;const mt=32;function _t(t){const o={...Y({GIT_NO_LAZY_FETCH:"1",GIT_TERMINAL_PROMPT:"0"})};if(t){
delete o.GIT_CONFIG;o.LC_ALL="C"}return o}function m(t,o,i){const e=i.deadlineAt-i.clock();if(e<=0)return{kind:"timeout"};try{const n=N("git",["-C",t,...o],{timeout:e,
killSignal:"SIGKILL",maxBuffer:i.maxBytes,stdio:["ignore","pipe","ignore"],env:_t(i.configProbe===true)});const r=n.error?.code;if(r==="ETIMEDOUT")return{kind:"\
timeout"};if(r==="ENOBUFS")return{kind:"bytes"};if(n.error!==void 0||n.status===null)return{kind:"failed"};return n.status===0?{kind:"ok",out:n.stdout}:{kind:"e\
xit",status:n.status}}catch{return{kind:"failed"}}}function F(t){const o=[];for(const i of C){let e=null;try{e=i.sessionIdFromEnv(t)}catch{e=null}if(e!==null&&e.
length>=1&&e.length<=128&&!/[\u0000-\u001f\u007f-\u009f]/.test(e)&&!pt.test(e))o.push({agent:i.id,id:e})}return o.slice(0,mt)}const pt=/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const M=/^[0-9a-f]{40}$/;function Rt(t,o=Date.now){return D(t,{deadlineAt:o()+1e3,clock:o,maxBytes:64*1024})}function D(t,o){const i={...o,configProbe:true};const e=m(
t,["config","--get-regexp","^(extensions\\.partialclone|remote\\..*\\.partialclonefilter)$"],i);if(e.kind==="ok"&&e.out.toString("utf8").split("\n").some(r=>r.trim()!==
""))return true;if(e.kind!=="ok"&&!(e.kind==="exit"&&e.status===1))return null;const n=m(t,["config","--type=bool","--get-regexp","^remote\\..*\\.promisor$"],i);
if(n.kind==="exit")return n.status===1?false:null;if(n.kind!=="ok")return null;return n.out.toString("utf8").split("\n").filter(r=>r.trim()!=="").some(r=>r.trim().
split(/\s+/).pop()==="true")}function ht(t,o,i){const e=o-i();if(e<=0)return null;try{nt(e/et,i());return t.slug()}catch{return null}finally{tt()}}function L(t,o,i){
const e=ot(t.env);if(e===null)return null;const n=K({env:t.env,home:t.home});if(n.kind!=="ok"){k(t.home,"no_account");return null}const r=it(t.home,{url:e,env:t.
env},n.credential);if(r===null){k(t.home,"account_mismatch");return null}const u=ht(t,o,i);if(u===null)return null;const f=G(u);if(!U(t.home,f))return null;return{
identity:r,repo:f}}function Bt(t){try{const o=t.clock??Date.now;const i=o();const e={deadlineAt:i+(t.earlier===void 0?b:rt),clock:o,maxBytes:lt};const n=L(t,e.deadlineAt,
o);if(n===null)return null;const r=m(t.toplevel,["log","-1","--no-show-signature","--format=%H%x00%P%x00%cI",t.earlier??"HEAD"],e);if(r.kind!=="ok")return null;
const[u="",f="",g=""]=r.out.toString("utf8").trim().split("\0");if(!M.test(u))return null;const v=f.split(" ").filter(a=>a!=="");if(v.some(a=>!M.test(a)))return null;
if(t.earlier===void 0&&W(t.toplevel,(a,c)=>{const s=m(a,c,e);return s.kind==="ok"?s.out.toString("utf8"):null})){k(t.home,"rebase_in_progress");return null}const p=$(
t.home,n.identity,n.repo);const h=p===null?null:V(p.key);const y=h===null?void 0:q(h,Q(t.toplevel)??t.toplevel);let l;let _;let d;let A=true;const x=m(t.toplevel,
["rev-parse","--is-shallow-repository"],e);if(x.kind!=="ok"||x.out.toString("utf8").trim()!=="false"){l="shallow";A=false}else{const a=D(t.toplevel,e);if(a===null)
l="diff_failed";else if(a)l="partial_clone";else if(v.length>1)l="merge";if(v.length>ct)A=false;if(l===void 0){const c=m(t.toplevel,["diff-tree","-z","--root","\
--no-commit-id","--name-only","-r",u],e);if(c.kind==="ok")_=c.out.toString("utf8").split("\0").filter(s=>s!=="");else l=c.kind==="timeout"?"over_time":c.kind===
"bytes"?"over_bytes":"diff_failed";if(_!==void 0&&_.length>st){_=void 0;l="over_bytes"}}if(l===void 0&&h===null){l="no_key";if(z(t.home,n.identity,n.repo))gt(t.
home)}if(l===void 0&&h!==null){const c=m(t.toplevel,["-c","core.quotepath=false","diff-tree","-M","-p","-U0","--root","--no-commit-id","--no-color","--no-ext-di\
ff","--no-textconv","--src-prefix=a/","--dst-prefix=b/",u],e);if(c.kind!=="ok"){l=c.kind==="timeout"?"over_time":c.kind==="bytes"?"over_bytes":"diff_failed"}else{
const s=j(c.out,{key:h,maxSignificant:ut,now:o,deadlineAt:e.deadlineAt});if(s.secretLines>0)k(t.home,"secret_lines",s.secretLines);if(s.secretFiles>0)k(t.home,"\
secret_files",s.secretFiles);if(s.timedOut)l="over_time";else if(s.overLines)l="over_lines";else if(o()>e.deadlineAt)l="over_time";else d=s.files.filter(B=>B.path.
length<=ft)}}}if(d!==void 0&&d.length===0)d=void 0;const S=t.nowMs??Date.now();const R={v:1,id:I(),kind:"commit",at:S,exp:S+O,repo:n.repo,consent:t.consent,sha:u,
...A?{parents:v}:{},...g!==""?{committed_at:g}:{},...y===void 0?{}:{checkout:y},..._===void 0?{}:{paths:_},...p===null||y===void 0&&d===void 0?{}:{key:{v:p.v,scope:p.
scope}},...d===void 0?{}:{files:d,nv:Z},...l===void 0?{}:{skip:l},sessions:t.earlier===void 0?F(t.env):[]};const E=kt(R);if(!T(t.home,n.identity,E,S))return null;
P(t.home,n.identity,n.repo,u,S);return E}catch{return null}}function kt(t){if(Buffer.byteLength(JSON.stringify(t),"utf8")<=dt)return t;const{paths:o,files:i,nv:e,
...n}=t;void o;void i;void e;const r=t.checkout===void 0?(({key:u,...f})=>(void u,f))(n):n;return{...r,skip:"over_bytes"}}function gt(t){try{J(t,at,()=>H(t,{...X(
t),stale:true}))}catch{}}function Nt(t,o){try{const i=t.clock??Date.now;const e=L(t,i()+b,i);if(e===null||o.length===0)return 0;const n=t.nowMs??Date.now();const r=F(
t.env);let u=0;for(let f=0;f<o.length;f+=w){const g={v:1,id:I(),kind:"rewrite",at:n,exp:n+O,repo:e.repo,consent:t.consent,sessions:r,pairs:o.slice(f,f+w)};if(T(
t.home,e.identity,g))u+=1}return u}catch{return 0}}export{lt as MAX_DIFF_BYTES,dt as MAX_RECORD_JSON_BYTES,ut as MAX_SIGNIFICANT_LINES,b as STEP_BUDGET_MS,Bt as observeCommit,Nt as observeRewrite,Rt as partialCloneOf,
F as sessionsOfEnv};
