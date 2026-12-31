import{mkdirSync as G,readdirSync as d,readFileSync as b}from"node:fs";import{dirname as J,join as u}from"node:path";import{writeFileAtomic as V}from"./atomic_write.js";
import{liveAtOf as T}from"./firing.js";import{pendingFileExpired as F}from"./pending_prune.js";import{repoSessionsDir as y,sessionStatePath as C,stateDir as I}from"./paths.js";
import{DRAIN_IDLE_MS as X,EMPTY_FILE_STATE as Q,markUnreachable as Z,REFUSAL_TRIES as tt}from"./policy.js";import{MAX_PENDING_SHAS as k,SESSION_LIVE_WINDOW_MS as w,
WIRE_RUNGS as et,noteRepoKey as nt,readInferred as L,readRewrites as ot,readSpool as st,wellFormedCommitLines as _}from"./spool.js";const O={seq:0,stop:null,files:{},
endHold:null,lastReceipt:null,endedAt:null,finalized:null,liveAt:null};function x(t,e){const n=C(t,e);if(n===null)return O;return p(n)}function p(t){let e;try{e=
b(t,"utf8")}catch{return O}try{return ut(JSON.parse(e))}catch{return O}}function Et(t,e){const n=y(t,e);if(n===null)return null;let o;try{o=d(n)}catch{return null}
let s=null;for(const r of o){if(!r.endsWith(".json"))continue;const i=p(u(n,r));for(const l of Object.values(i.files)){if(l.lastSentAt<=0)continue;if(s===null||
l.lastSentAt>s.at){s={at:l.lastSentAt,seq:i.seq}}}}return s}function Ft(t){const e=u(I(t),"sessions");let n;try{n=d(e)}catch{return null}let o=null;for(const s of n){
let r;try{r=d(u(e,s))}catch{continue}for(const i of r){if(!i.endsWith(".json"))continue;const l=p(u(e,s,i));for(const c of Object.values(l.files)){if(c.lastSentAt<=
0)continue;if(o===null||c.lastSentAt>o.at)o={at:c.lastSentAt,seq:l.seq}}}}return o}function It(t){const e=u(I(t),"sessions");const n=new Set;const o=s=>{try{return d(
s)}catch{return[]}};for(const s of o(e)){for(const r of o(u(e,s))){if(!r.endsWith(".json"))continue;for(const[i,l]of Object.entries(p(u(e,s,r)).files)){if(l.sentOffset>
0)n.add(i==="main"?r.slice(0,-".json".length):i)}}}return n}function kt(t,e){const n={bytes:0,gaps:0,sessions:0};const o=y(t,e);if(o===null)return n;let s;try{s=
d(o)}catch{return n}let r=0;let i=0;let l=0;for(const c of s){if(!c.endsWith(".json"))continue;const f=p(u(o,c));let a=0;for(const m of Object.values(f.files)){
r+=m.gapBytes;a+=m.gapCount}i+=a;if(a>0)l+=1}return{bytes:r,gaps:i,sessions:l}}function _t(t,e){return Object.values(x(t,e).files).reduce((n,o)=>n+o.gapCount,0)}
function Ht(t){const e=u(I(t),"sessions");let n=0;let o=0;const s=new Set;let r;try{r=d(e)}catch{return{bytes:n,gaps:o,sessions:0}}for(const i of r){let l;try{l=
d(u(e,i))}catch{continue}for(const c of l){if(!c.endsWith(".json"))continue;for(const f of Object.values(p(u(e,i,c)).files)){if(f.gapCount===0)continue;n+=f.gapBytes;
o+=f.gapCount;s.add(c)}}}return{bytes:n,gaps:o,sessions:s.size}}function Dt(t,e){const n={bytes:0,sessions:0};const o=y(t,e);if(o===null)return n;let s;try{s=d(
o)}catch{return n}let r=0;let i=0;for(const l of s){if(!l.endsWith(".json"))continue;const c=p(u(o,l));if(c.endHold===null)continue;let f=0;for(const[a,m]of Object.
entries(c.endHold.eof)){f+=Math.max(0,m-g(c,a).sentOffset)}r+=f;if(f>0)i+=1}return{bytes:r,sessions:i}}function M(t,e){if(t.backlog.length===0)return 0;const n=Math.
max(t.backlog[0].from,e??t.backlog[0].from);return Math.max(0,t.backlog[t.backlog.length-1].to-n)}function z(t,e){const n=e??t.backlog[0]?.from??0;for(const o of t.
backlog){if(o.to>n)return o.at}return null}function rt(t,e,n,o=t.liveAt){const s=g(t,"main");const r=t.endHold?.eof.main;if(M(s,r)===0)return null;const i=o!==null&&
e-o<=n;if(!i)return"idle";const l=z(s,r);return l!==null&&e-l>n?"live":null}const $={liveStuck:{bytes:0,sessions:0,ids:[]},heldIdle:{bytes:0,sessions:0,ids:[]}};
function vt(t,e,n=Date.now(),o=w){const s=y(t,e);if(s===null)return $;let r;try{r=d(s)}catch{return $}let i=0;let l=0;const c=[];let f=0;let a=0;const m=[];for(const j of r){
if(!j.endsWith(".json"))continue;const R=j.slice(0,-".json".length);const W=p(u(s,j));const H=T(W.liveAt,u(s,`${R}.live`));const K=H!==null&&n-H<=o;let A=0;let S=null;
for(const[Y,D]of Object.entries(W.files)){const v=W.endHold?.eof[Y];const N=M(D,v);if(N===0)continue;A+=N;const E=z(D,v);if(E!==null&&(S===null||E<S))S=E}if(A===
0)continue;if(!K){f+=A;a+=1;m.push(R)}else if(S!==null&&n-S>o){i+=A;l+=1;c.push(R)}}return{liveStuck:{bytes:i,sessions:l,ids:c},heldIdle:{bytes:f,sessions:a,ids:m}}}
function Nt(t,e,n){const o=y(t,e);if(o===null)return null;let s;try{s=d(o)}catch{return null}let r=0;let i=null;for(const l of s){if(!l.endsWith(".json"))continue;
const c=p(u(o,l));if(!ft(c,n)||c.stop===null)continue;r+=1;const f=Date.parse(c.stop.at);if(Number.isFinite(f)&&(i===null||f>i))i=f}return r===0?null:{sessions:r,
atMs:i}}function it(t,e,n){let o=0;for(const s of[".spool.jsonl",".pending.jsonl"]){try{if(s===".pending.jsonl"&&F(u(t,`${e}${s}`),n))continue;o+=_(b(u(t,`${e}${s}`),
"utf8"),s===".pending.jsonl"?k:Infinity)}catch{}}return o}function lt(t){return t.finalized!==null&&(t.lastReceipt===null||t.finalized.at>=t.lastReceipt.at)}function Tt(t,e,n=Date.
now()){const o={ids:[]};const s=y(t,e);if(s===null)return o;let r;try{r=d(s)}catch{return o}const i=[];for(const l of r){if(!l.endsWith(".json"))continue;const c=l.
slice(0,-".json".length);const f=p(u(s,l));const a=f.lastReceipt;if(f.endedAt===null||a===null||a.sealed!==false)continue;if(lt(f))continue;if(n-f.endedAt<X)continue;
if(a.everSealed&&it(s,c,n)===0)continue;i.push({id:c,endedAt:f.endedAt})}i.sort((l,c)=>c.endedAt-l.endedAt);return{ids:i.map(l=>l.id)}}function Ct(t,e,n=Date.now()){
const o=y(t,e);if(o===null)return 0;let s;try{s=d(o)}catch{return 0}let r=0;for(const i of s){if(!i.endsWith(".spool.jsonl")&&!i.endsWith(".pending.jsonl"))continue;
if(i.endsWith(".spool.jsonl")&&g(p(u(o,`${i.slice(0,-".spool.jsonl".length)}.json`)),"main").lean){continue}try{if(i.endsWith(".pending.jsonl")&&F(u(o,i),n))continue;
r+=_(b(u(o,i),"utf8"),i.endsWith(".pending.jsonl")?k:Infinity)}catch{}}return r}const P={liveCommits:0,idleCommits:0};function wt(t,e,n=Date.now(),o=w){const s=y(
t,e);if(s===null)return P;let r;try{r=d(s)}catch{return P}let i=0;let l=0;for(const c of r){if(!c.endsWith(".spool.jsonl")&&!c.endsWith(".pending.jsonl"))continue;
const f=c.endsWith(".spool.jsonl")?c.slice(0,-".spool.jsonl".length):c.slice(0,-".pending.jsonl".length);const a=p(u(s,`${f}.json`));if(c.endsWith(".spool.jsonl")&&
g(a,"main").lean)continue;const m=rt(a,n,o,T(a.liveAt,u(s,`${f}.live`)));if(m===null)continue;try{if(c.endsWith(".pending.jsonl")&&F(u(s,c),n))continue;const j=_(
b(u(s,c),"utf8"),c.endsWith(".pending.jsonl")?k:Infinity);if(m==="live")i+=j;else l+=j}catch{}}return{liveCommits:i,idleCommits:l}}function Lt(t,e){const n=y(t,
e);if(n===null)return 0;let o;try{o=d(n)}catch{return 0}let s=0;for(const r of o){if(!r.endsWith(".inferred.jsonl"))continue;const i=r.slice(0,-".inferred.jsonl".
length);if(g(p(u(n,`${i}.json`)),"main").lean)continue;try{s+=L(t,{repoKey:e,sessionId:i}).length}catch{}}return s}const U={commits:0,rewrites:0,inferred:0};function Mt(t,e){
const n=y(t,e);if(n===null)return U;let o;try{o=d(n)}catch{return U}let s=0;let r=0;let i=0;for(const l of o){if(!l.endsWith(".json"))continue;const c=l.slice(0,
-".json".length);const f=p(u(n,l));if(!g(f,"main").lean)continue;const a={repoKey:e,sessionId:c};try{s+=st(t,a).filter(m=>et.includes(m.attribution)).length;r+=
ot(t,a).length;i+=L(t,a).length}catch{}}return{commits:s,rewrites:r,inferred:i}}function zt(t,e){const n=y(t,e);if(n===null)return 0;let o;try{o=d(n)}catch{return 0}
let s=0;for(const r of o){if(!r.endsWith(".json"))continue;const i=p(u(n,r));if(Object.values(i.files).some(l=>l.lean))s+=1}return s}function $t(t,e){const n=y(
t,e);if(n===null)return 0;let o;try{o=d(n)}catch{return 0}return o.filter(s=>s.endsWith(".json")&&Object.values(p(u(n,s)).files).some(r=>r.resumeDamaged===true)).
length}function Pt(t,e){const n=y(t,e);if(n===null)return null;let o;try{o=d(n)}catch{return null}let s=null;for(const r of o){if(!r.endsWith(".json"))continue;
const i=p(u(n,r)).lastReceipt;if(i!==null&&(s===null||i.at>s.at))s=i}return s}function B(t,e,n){const o=C(t,e);if(o===null)return false;try{G(J(o),{recursive:true,
mode:448});V(o,`${JSON.stringify(n)}
`,384);nt(t,e.repoKey);return true}catch{return false}}function Ut(t,e){const n=x(t,e);if(n.endHold===null)return;const o={};for(const[s,r]of Object.entries(n.endHold.
eof)){if(g(n,s).sentOffset<r)o[s]=r}B(t,e,{...n,endHold:Object.keys(o).length>0?{at:n.endHold.at,eof:o}:null})}function Bt(t,e,n){let o=x(t,e);const s=o.endHold;
if(s===null)return;const r={};let i=false;for(const[l,c]of Object.entries(s.eof)){const f=n.get(l);if(f===void 0||c<=f){r[l]=c;continue}const a=g(o,l);o=ct(o,l,
Z(a,c,f));if(f>0&&a.sentOffset!==f)r[l]=f;i=true}if(i)B(t,e,{...o,endHold:Object.keys(r).length>0?{at:s.at,eof:r}:null})}function g(t,e){return t.files[e]??Q}function ct(t,e,n){
return{...t,files:{...t.files,[e]:n}}}function ft(t,e){return t.stop!==null&&t.stop.fingerprint===e}function ut(t){if(t===null||typeof t!=="object"||Array.isArray(
t)){return O}const e=t;const n={};const o=e.files;if(o!==null&&typeof o==="object"&&!Array.isArray(o)){for(const[s,r]of Object.entries(o)){const i=ht(r);if(i!==
null)n[s]=i}}return{seq:h(e.seq),stop:yt(e.stop),files:n,endHold:pt(e.endHold),lastReceipt:at(e.lastReceipt),endedAt:q(e.endedAt),finalized:dt(e.finalized),liveAt:q(
e.liveAt)}}function at(t){if(t===null||typeof t!=="object"||Array.isArray(t))return null;const e=t;const n=h(e.at);if(n===0)return null;const o=e.sealed===true?
true:e.sealed===false?false:null;return{at:n,sealed:o,everSealed:e.everSealed===true||o===true}}function dt(t){if(t===null||typeof t!=="object"||Array.isArray(t))
return null;const e=t;const n=h(e.at);if(n===0||e.ack!=="sealed"&&e.ack!=="already")return null;return{at:n,ack:e.ack}}function q(t){const e=h(t);return e>0?e:null}
function pt(t){if(t===null||typeof t!=="object"||Array.isArray(t))return null;const e=t;const n=e.eof;if(n===null||typeof n!=="object"||Array.isArray(n))return null;
const o={};for(const[s,r]of Object.entries(n)){const i=h(r);if(i>0)o[s]=i}if(Object.keys(o).length===0)return null;return{at:h(e.at),eof:o}}function yt(t){if(t===
null||typeof t!=="object"||Array.isArray(t))return null;const e=t;if(typeof e.at!=="string"||typeof e.fingerprint!=="string")return null;if(e.fingerprint==="")return null;
return{at:e.at,fingerprint:e.fingerprint}}function ht(t){if(t===null||typeof t!=="object"||Array.isArray(t))return null;const e=t;const n=h(e.sentOffset);const o=[];
if(Array.isArray(e.backlog)){let s=n;for(const r of e.backlog){if(r===null||typeof r!=="object"||Array.isArray(r))continue;const i=r;const l=h(i.from);const c=h(
i.to);const f=h(i.at);if(l!==s||c<=l)break;o.push(i.pinned===true?{from:l,to:c,at:f,pinned:true}:{from:l,to:c,at:f});s=c}}return{sentOffset:n,backlog:o,gapBytes:h(
e.gapBytes),gapCount:h(e.gapCount),lastSentAt:h(e.lastSentAt),lean:e.lean===true,...e.resumeDamaged===true?{resumeDamaged:true}:{},...e.resumeRetold===true?{resumeRetold:true}:
{},...mt(e.refused,n)}}function mt(t,e){if(t===null||typeof t!=="object"||Array.isArray(t))return{};const{from:n,to:o,tries:s,retryAt:r}=t;const i=c=>typeof c===
"number"&&Number.isSafeInteger(c)&&c>=0;if(!i(n)||!i(o)||!i(s)||!i(r))return{};const l=n===e&&o>=n&&s>=1&&(s<tt||o===n);return l?{refused:{from:n,to:o,tries:s,retryAt:r}}:
{}}function h(t){return typeof t==="number"&&Number.isFinite(t)&&t>=0?Math.floor(t):0}const gt=90*24*60*6e4;function qt(t,e,n,o){return Object.values(x(t,{repoKey:e,
sessionId:n}).files).some(({backlog:s})=>s.some(r=>r.pinned===true&&o-r.at<gt))}export{O as EMPTY_SESSION_STATE,Ct as commitsWaitingForRepo,g as fileState,_t as gapsOf,Dt as heldAtEndForRepo,Lt as inferredUnacknowledgedForRepo,ft as isStopped,
Pt as lastReceiptForRepo,Et as lastSendForRepo,Ft as lastSendOnMachine,Mt as leanHeldForRepo,zt as leanSessionsForRepo,x as loadSessionState,Tt as openTailForRepo,
Ut as pruneDeliveredEndHold,p as readStateAt,$t as resumeDamagedForRepo,B as saveSessionState,lt as sealIsCurrent,It as sentStreams,Nt as stoppedForRepo,vt as stuckForRepo,
wt as stuckSpoolLinesForRepo,qt as textWaits,Bt as trimEndHold,ct as withFileState,kt as writtenOffForRepo,Ht as writtenOffOnMachine};
