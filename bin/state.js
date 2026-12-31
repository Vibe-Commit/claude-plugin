import{existsSync as G,mkdirSync as J,readFileSync as b,readdirSync as d}from"node:fs";import{dirname as V,join as u}from"node:path";import{writeFileAtomic as X}from"./atomic_write.js";
import{liveAtOf as T}from"./firing.js";import{pendingFileExpired as E}from"./pending_prune.js";import{repoSessionsDir as y,sessionStatePath as C,stateDir as F}from"./paths.js";
import{DRAIN_IDLE_MS as Q,EMPTY_FILE_STATE as Z,markUnreachable as tt,REFUSAL_TRIES as et}from"./policy.js";import{MAX_PENDING_SHAS as k,SESSION_LIVE_WINDOW_MS as w,
WIRE_RUNGS as nt,noteRepoKey as ot,readInferred as P,readRewrites as st,readSpool as rt,wellFormedCommitLines as _}from"./spool.js";const O={seq:0,stop:null,files:{},
endHold:null,lastReceipt:null,endedAt:null,finalized:null,liveAt:null};function x(t,e){const n=C(t,e);if(n===null)return O;return p(n)}function p(t){let e;try{e=
b(t,"utf8")}catch{return O}try{return at(JSON.parse(e))}catch{return O}}function Ft(t,e){const n=y(t,e);if(n===null)return null;let o;try{o=d(n)}catch{return null}
let s=null;for(const r of o){if(!r.endsWith(".json"))continue;const i=p(u(n,r));for(const l of Object.values(i.files)){if(l.lastSentAt<=0)continue;if(s===null||
l.lastSentAt>s.at){s={at:l.lastSentAt,seq:i.seq}}}}return s}function kt(t){const e=u(F(t),"sessions");let n;try{n=d(e)}catch{return null}let o=null;for(const s of n){
let r;try{r=d(u(e,s))}catch{continue}for(const i of r){if(!i.endsWith(".json"))continue;const l=p(u(e,s,i));for(const c of Object.values(l.files)){if(c.lastSentAt<=
0)continue;if(o===null||c.lastSentAt>o.at)o={at:c.lastSentAt,seq:l.seq}}}}return o}function _t(t){const e=u(F(t),"sessions");const n=new Set;const o=s=>{try{return d(
s)}catch{return[]}};for(const s of o(e)){for(const r of o(u(e,s))){if(!r.endsWith(".json"))continue;for(const[i,l]of Object.entries(p(u(e,s,r)).files)){if(l.sentOffset>
0)n.add(i==="main"?r.slice(0,-".json".length):i)}}}return n}function Ht(t,e){const n={bytes:0,gaps:0,sessions:0};const o=y(t,e);if(o===null)return n;let s;try{s=
d(o)}catch{return n}let r=0;let i=0;let l=0;for(const c of s){if(!c.endsWith(".json"))continue;const f=p(u(o,c));let a=0;for(const h of Object.values(f.files)){
r+=h.gapBytes;a+=h.gapCount}i+=a;if(a>0)l+=1}return{bytes:r,gaps:i,sessions:l}}function Nt(t,e){return Object.values(x(t,e).files).reduce((n,o)=>n+o.gapCount,0)}
function Dt(t){const e=u(F(t),"sessions");let n=0;let o=0;const s=new Set;let r;try{r=d(e)}catch{return{bytes:n,gaps:o,sessions:0}}for(const i of r){let l;try{l=
d(u(e,i))}catch{continue}for(const c of l){if(!c.endsWith(".json"))continue;for(const f of Object.values(p(u(e,i,c)).files)){if(f.gapCount===0)continue;n+=f.gapBytes;
o+=f.gapCount;s.add(c)}}}return{bytes:n,gaps:o,sessions:s.size}}function vt(t,e){const n={bytes:0,sessions:0};const o=y(t,e);if(o===null)return n;let s;try{s=d(
o)}catch{return n}let r=0;let i=0;for(const l of s){if(!l.endsWith(".json"))continue;const c=p(u(o,l));if(c.endHold===null)continue;let f=0;for(const[a,h]of Object.
entries(c.endHold.eof)){f+=Math.max(0,h-g(c,a).sentOffset)}r+=f;if(f>0)i+=1}return{bytes:r,sessions:i}}function L(t,e){if(t.backlog.length===0)return 0;const n=Math.
max(t.backlog[0].from,e??t.backlog[0].from);return Math.max(0,t.backlog[t.backlog.length-1].to-n)}function M(t,e){const n=e??t.backlog[0]?.from??0;for(const o of t.
backlog){if(o.to>n)return o.at}return null}function it(t,e,n,o=t.liveAt){const s=g(t,"main");const r=t.endHold?.eof.main;if(L(s,r)===0)return null;const i=o!==null&&
e-o<=n;if(!i)return"idle";const l=M(s,r);return l!==null&&e-l>n?"live":null}const z={liveStuck:{bytes:0,sessions:0,ids:[]},heldIdle:{bytes:0,sessions:0,ids:[]}};
function Tt(t,e,n=Date.now(),o=w){const s=y(t,e);if(s===null)return z;let r;try{r=d(s)}catch{return z}let i=0;let l=0;const c=[];let f=0;let a=0;const h=[];for(const j of r){
if(!j.endsWith(".json"))continue;const W=j.slice(0,-".json".length);const R=p(u(s,j));const H=T(R.liveAt,u(s,`${W}.live`));const K=H!==null&&n-H<=o;let A=0;let S=null;
for(const[Y,N]of Object.entries(R.files)){const D=R.endHold?.eof[Y];const v=L(N,D);if(v===0)continue;A+=v;const I=M(N,D);if(I!==null&&(S===null||I<S))S=I}if(A===
0)continue;if(!K){f+=A;a+=1;h.push(W)}else if(S!==null&&n-S>o){i+=A;l+=1;c.push(W)}}return{liveStuck:{bytes:i,sessions:l,ids:c},heldIdle:{bytes:f,sessions:a,ids:h}}}
function Ct(t,e,n){const o=y(t,e);if(o===null)return null;let s;try{s=d(o)}catch{return null}let r=0;let i=null;for(const l of s){if(!l.endsWith(".json"))continue;
const c=p(u(o,l));if(!ut(c,n)||c.stop===null)continue;r+=1;const f=Date.parse(c.stop.at);if(Number.isFinite(f)&&(i===null||f>i))i=f}return r===0?null:{sessions:r,
atMs:i}}function wt(t,e){const n=y(t,e);if(n===null||!G(n))return 0;return d(n).filter(o=>o.endsWith(".json")&&g(p(u(n,o)),"main").offPart!==void 0).length}function lt(t,e,n){
let o=0;for(const s of[".spool.jsonl",".pending.jsonl"]){try{if(s===".pending.jsonl"&&E(u(t,`${e}${s}`),n))continue;o+=_(b(u(t,`${e}${s}`),"utf8"),s===".pending\
.jsonl"?k:Infinity)}catch{}}return o}function ct(t){return t.finalized!==null&&(t.lastReceipt===null||t.finalized.at>=t.lastReceipt.at)}function Pt(t,e,n=Date.now()){
const o={ids:[]};const s=y(t,e);if(s===null)return o;let r;try{r=d(s)}catch{return o}const i=[];for(const l of r){if(!l.endsWith(".json"))continue;const c=l.slice(
0,-".json".length);const f=p(u(s,l));const a=f.lastReceipt;if(f.endedAt===null||a===null||a.sealed!==false)continue;if(ct(f))continue;if(n-f.endedAt<Q)continue;
if(a.everSealed&&lt(s,c,n)===0)continue;i.push({id:c,endedAt:f.endedAt})}i.sort((l,c)=>c.endedAt-l.endedAt);return{ids:i.map(l=>l.id)}}function Lt(t,e,n=Date.now()){
const o=y(t,e);if(o===null)return 0;let s;try{s=d(o)}catch{return 0}let r=0;for(const i of s){if(!i.endsWith(".spool.jsonl")&&!i.endsWith(".pending.jsonl"))continue;
if(i.endsWith(".spool.jsonl")&&g(p(u(o,`${i.slice(0,-".spool.jsonl".length)}.json`)),"main").lean){continue}try{if(i.endsWith(".pending.jsonl")&&E(u(o,i),n))continue;
r+=_(b(u(o,i),"utf8"),i.endsWith(".pending.jsonl")?k:Infinity)}catch{}}return r}const $={liveCommits:0,idleCommits:0};function Mt(t,e,n=Date.now(),o=w){const s=y(
t,e);if(s===null)return $;let r;try{r=d(s)}catch{return $}let i=0;let l=0;for(const c of r){if(!c.endsWith(".spool.jsonl")&&!c.endsWith(".pending.jsonl"))continue;
const f=c.endsWith(".spool.jsonl")?c.slice(0,-".spool.jsonl".length):c.slice(0,-".pending.jsonl".length);const a=p(u(s,`${f}.json`));if(c.endsWith(".spool.jsonl")&&
g(a,"main").lean)continue;const h=it(a,n,o,T(a.liveAt,u(s,`${f}.live`)));if(h===null)continue;try{if(c.endsWith(".pending.jsonl")&&E(u(s,c),n))continue;const j=_(
b(u(s,c),"utf8"),c.endsWith(".pending.jsonl")?k:Infinity);if(h==="live")i+=j;else l+=j}catch{}}return{liveCommits:i,idleCommits:l}}function zt(t,e){const n=y(t,
e);if(n===null)return 0;let o;try{o=d(n)}catch{return 0}let s=0;for(const r of o){if(!r.endsWith(".inferred.jsonl"))continue;const i=r.slice(0,-".inferred.jsonl".
length);if(g(p(u(n,`${i}.json`)),"main").lean)continue;try{s+=P(t,{repoKey:e,sessionId:i}).length}catch{}}return s}const U={commits:0,rewrites:0,inferred:0};function $t(t,e){
const n=y(t,e);if(n===null)return U;let o;try{o=d(n)}catch{return U}let s=0;let r=0;let i=0;for(const l of o){if(!l.endsWith(".json"))continue;const c=l.slice(0,
-".json".length);const f=p(u(n,l));if(!g(f,"main").lean)continue;const a={repoKey:e,sessionId:c};try{s+=rt(t,a).filter(h=>nt.includes(h.attribution)).length;r+=
st(t,a).length;i+=P(t,a).length}catch{}}return{commits:s,rewrites:r,inferred:i}}function Ut(t,e){const n=y(t,e);if(n===null)return 0;let o;try{o=d(n)}catch{return 0}
let s=0;for(const r of o){if(!r.endsWith(".json"))continue;const i=p(u(n,r));if(Object.values(i.files).some(l=>l.lean))s+=1}return s}function Bt(t,e){const n=y(
t,e);if(n===null)return 0;let o;try{o=d(n)}catch{return 0}return o.filter(s=>s.endsWith(".json")&&Object.values(p(u(n,s)).files).some(r=>r.resumeDamaged===true)).
length}function qt(t,e){const n=y(t,e);if(n===null)return null;let o;try{o=d(n)}catch{return null}let s=null;for(const r of o){if(!r.endsWith(".json"))continue;
const i=p(u(n,r)).lastReceipt;if(i!==null&&(s===null||i.at>s.at))s=i}return s}function B(t,e,n){const o=C(t,e);if(o===null)return false;try{J(V(o),{recursive:true,
mode:448});X(o,`${JSON.stringify(n)}
`,384);ot(t,e.repoKey);return true}catch{return false}}function Kt(t,e){const n=x(t,e);if(n.endHold===null)return;const o={};for(const[s,r]of Object.entries(n.endHold.
eof)){if(g(n,s).sentOffset<r)o[s]=r}B(t,e,{...n,endHold:Object.keys(o).length>0?{at:n.endHold.at,eof:o}:null})}function Yt(t,e,n){let o=x(t,e);const s=o.endHold;
if(s===null)return;const r={};let i=false;for(const[l,c]of Object.entries(s.eof)){const f=n.get(l);if(f===void 0||c<=f){r[l]=c;continue}const a=g(o,l);o=ft(o,l,
tt(a,c,f));if(f>0&&a.sentOffset!==f)r[l]=f;i=true}if(i)B(t,e,{...o,endHold:Object.keys(r).length>0?{at:s.at,eof:r}:null})}function g(t,e){return t.files[e]??Z}function ft(t,e,n){
return{...t,files:{...t.files,[e]:n}}}function ut(t,e){return t.stop!==null&&t.stop.fingerprint===e}function at(t){if(t===null||typeof t!=="object"||Array.isArray(
t)){return O}const e=t;const n={};const o=e.files;if(o!==null&&typeof o==="object"&&!Array.isArray(o)){for(const[s,r]of Object.entries(o)){const i=ht(r);if(i!==
null)n[s]=i}}return{seq:m(e.seq),stop:mt(e.stop),files:n,endHold:yt(e.endHold),lastReceipt:dt(e.lastReceipt),endedAt:q(e.endedAt),finalized:pt(e.finalized),liveAt:q(
e.liveAt)}}function dt(t){if(t===null||typeof t!=="object"||Array.isArray(t))return null;const e=t;const n=m(e.at);if(n===0)return null;const o=e.sealed===true?
true:e.sealed===false?false:null;return{at:n,sealed:o,everSealed:e.everSealed===true||o===true}}function pt(t){if(t===null||typeof t!=="object"||Array.isArray(t))
return null;const e=t;const n=m(e.at);if(n===0||e.ack!=="sealed"&&e.ack!=="already")return null;return{at:n,ack:e.ack}}function q(t){const e=m(t);return e>0?e:null}
function yt(t){if(t===null||typeof t!=="object"||Array.isArray(t))return null;const e=t;const n=e.eof;if(n===null||typeof n!=="object"||Array.isArray(n))return null;
const o={};for(const[s,r]of Object.entries(n)){const i=m(r);if(i>0)o[s]=i}if(Object.keys(o).length===0)return null;return{at:m(e.at),eof:o}}function mt(t){if(t===
null||typeof t!=="object"||Array.isArray(t))return null;const e=t;if(typeof e.at!=="string"||typeof e.fingerprint!=="string")return null;if(e.fingerprint==="")return null;
return{at:e.at,fingerprint:e.fingerprint}}function ht(t){if(t===null||typeof t!=="object"||Array.isArray(t))return null;const e=t;const n=m(e.sentOffset);const o=[];
if(Array.isArray(e.backlog)){let s=n;for(const r of e.backlog){if(r===null||typeof r!=="object"||Array.isArray(r))continue;const i=r;const l=m(i.from);const c=m(
i.to);const f=m(i.at);if(l!==s||c<=l)break;o.push(i.pinned===true?{from:l,to:c,at:f,pinned:true}:{from:l,to:c,at:f});s=c}}return{sentOffset:n,backlog:o,gapBytes:m(
e.gapBytes),gapCount:m(e.gapCount),lastSentAt:m(e.lastSentAt),lean:e.lean===true,...e.resumeDamaged===true?{resumeDamaged:true}:{},...e.resumeRetold===true?{resumeRetold:true}:
{},...gt(e.offPart),...jt(e.refused,n)}}function gt(t){const{from:e,at:n}=t??{};return Number.isSafeInteger(e)&&Number.isSafeInteger(n)?{offPart:{from:e,at:n}}:
{}}function jt(t,e){if(t===null||typeof t!=="object"||Array.isArray(t))return{};const{from:n,to:o,tries:s,retryAt:r}=t;const i=c=>typeof c==="number"&&Number.isSafeInteger(
c)&&c>=0;if(!i(n)||!i(o)||!i(s)||!i(r))return{};const l=n===e&&o>=n&&s>=1&&(s<et||o===n);return l?{refused:{from:n,to:o,tries:s,retryAt:r}}:{}}function m(t){return typeof t===
"number"&&Number.isFinite(t)&&t>=0?Math.floor(t):0}const St=90*24*60*6e4;function Gt(t,e,n,o){return Object.values(x(t,{repoKey:e,sessionId:n}).files).some(({backlog:s})=>s.
some(r=>r.pinned===true&&o-r.at<St))}export{O as EMPTY_SESSION_STATE,Lt as commitsWaitingForRepo,wt as endingWhileOff,g as fileState,Nt as gapsOf,vt as heldAtEndForRepo,zt as inferredUnacknowledgedForRepo,
ut as isStopped,qt as lastReceiptForRepo,Ft as lastSendForRepo,kt as lastSendOnMachine,$t as leanHeldForRepo,Ut as leanSessionsForRepo,x as loadSessionState,Pt as openTailForRepo,
Kt as pruneDeliveredEndHold,p as readStateAt,Bt as resumeDamagedForRepo,B as saveSessionState,ct as sealIsCurrent,_t as sentStreams,Ct as stoppedForRepo,Tt as stuckForRepo,
Mt as stuckSpoolLinesForRepo,Gt as textWaits,Yt as trimEndHold,ft as withFileState,Ht as writtenOffForRepo,Dt as writtenOffOnMachine};
