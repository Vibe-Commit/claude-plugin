import{closeSync as L,constants as E,existsSync as R,fstatSync as $,openSync as J,statSync as T}from"node:fs";import{dirname as _}from"node:path";import{findCodexRollout as C}from"./agents/codex_cli.js";
import{normalizeSlug as I}from"./consent.js";import{addOriginals as X,originalsBehind as K}from"./deleted_copies.js";import{packedCopyOf as P}from"./paths.js";import{
noteSize as Y,sizesSeen as D}from"./firing.js";import{headRef as q}from"./git.js";import{modeAt as H}from"./mode.js";import{folderOffTimes as Q,hasDeleted as V,
hasNotes as Z,madeWhileOff as tt,offTimes as nt}from"./off_times.js";import{onDisk as k}from"./packed_sessions.js";import{countsTowardCap as st}from"./pending_bound.js";
import{typedOnce as et}from"./redact.js";import{linesFrom as it,parsedLine as ot}from"./session_lines.js";import{cloneOfTarget as rt,FOLDER_LEDGER_PREFIX as F,loadTargetRecord as M}from"./session_targets.js";
import{fileState as lt,loadSessionState as at}from"./state.js";import{beginsReview as ft,codexOriginalOf as ut,COPIED_MS as dt,jobsIn as ct,timesOf as U,TurnStarts as mt}from"./typed_prompts.js";
const y=i=>i!==null&&typeof i==="object"?i:{};const z=1e3;const pt=i=>i.type==="response_item"||i.role==="assistant"||st(i)&&!(i.type==="user"&&typeof y(i.message).
content==="string");const B="NEW_TASK\n";const ht=/<timestamp>\w+, (\w+ \d+, \d+), (\d+:\d+ [AP]M) \(UTC(?:([+-])(\d+)(?::(\d+))?)?\)<\/timestamp>/;const gt=6e4;
function yt(i){const{birthtimeMs:t,ctimeMs:n,dev:s}=T(_(i));const e=r=>{const l=T(r);return l.dev===s&&l.birthtimeMs>0&&l.birthtimeMs<l.ctimeMs||_(r)!==r&&e(_(r))};
return t<n||t===n&&e(i)?t:-Infinity}function Ot(i,t,n,s,e){const r=yt(n);const l=D(i,t).filter(({at:d,byHook:o})=>o||e.some(({from:a})=>a===d));const u=l.flatMap(
({at:d,eof:o,sub:a})=>s==="main"?[{at:d,size:o}]:a===void 0?[]:[{at:d,size:a[s]??0}]);return(d,o)=>{const{role:a,message:f}=y(d);const c=a==="user"?ht.exec(JSON.
stringify(y(f).content??"")):null;const O=c===null?NaN:Date.parse(`${c[1]} ${c[2]} GMT${c[3]??"+"}${(c[4]??"0").padStart(2,"0")}${c[5]??"00"}`);if(Number.isFinite(
O))return O+gt-1;const g=u.findIndex(({size:w})=>w>o);const p=u[g]?.at??Date.now();const m=(g===-1?u.at(-1):u[g-1])?.at??(r<p?r:-Infinity);const h=e.find(({from:w,
to:b})=>w<p&&(b??Infinity)>m);return h===void 0?p-1:Math.max(h.from,m)}}const wt=i=>(t,n)=>{const s=i(t,n);const{created_at:e,type:r}=y(t);return s!==null&&e!==
void 0&&r!=="USER_INPUT"&&s%1e3===0?s+999:s};class N{times;ordered;copiedTo;path;hadGone;to=0;parts=[];prompts=[];originals=new Map;copiedFrom=[];isUnread=false;since=null;began=0;at=null;prompt=0;begins=null;starts=new mt;jobs=new Map;given=new Map;untimed=[];above=new Map;constructor(t,n,s,e,r=()=>false){
this.times=t;this.ordered=n;this.copiedTo=s;this.path=e;this.hadGone=r}isOut(t,n){if(t<this.copiedTo)return true;return this.times.some(({from:s,to:e})=>t>=s&&this.
prompt<(e??Infinity)&&(n||t<(e??Infinity)))}take(t,n,s,e){this.to=s;if(t!==null)X(this.originals,t,this.path);const r=t===null?null:et(t);if(r!==null&&!this.given.
has(r))this.untimed.push(r),this.given.set(r,{place:n,after:this.at});const l=t===null?null:e(t,n);const u=this.at===null&&l!==null;if(l!==null)this.jumpedBack(
l,n);if(u)this.prompts.push({typed:this.prompt=this.ordered?.(l)??l,at:l,start:n});this.at=l??this.at;if(t===null||this.at===null)return;const d=y(t.payload);if(t.
type==="event_msg"&&d.type==="task_started")this.begins=n;const o=this.ordered===null?this.starts.typedAt(t,this.at,m=>this.isInPart(this.jobs.get(m))):this.orderAt(
t,this.at);if(o!==null){this.prompt=o;this.prompts.push({typed:o,at:this.at,start:n})}const a=this.isOut(this.at,u||o!==null||pt(t));for(const m of l===null?[]:
this.untimed.splice(0)){const{place:h,after:w}=this.given.get(m);const b=m===r||t.subtype==="local_command"&&String(t.content).startsWith("<command-name>/rename\
<");this.given.set(m,{place:h,after:w,before:l,known:n,isOut:b?a:this.wasOffBetween(h,w,l)})}if(a&&this.since===null)[this.since,this.began]=[u?0:n,this.at];else if(!a&&
this.since!==null&&o!==null){this.parts.push({from:this.since,to:ft(t)?n:this.begins??n,began:this.began});this.since=null}if(o!==null)this.begins=null;if(this.
since===null&&this.parts.length===0)return;const{backgroundTaskId:f,taskId:c,agentId:O}=y(t.toolUseResult);const g=[t.content,y(t.payload).output].find(m=>typeof m===
"string");const p=[...(g??"").matchAll(/"(?:conversationId|task_name)": ?"([^"]+)"|task with task id: (\S+)/g)].map(m=>m[1]??m[2]);for(const m of[f,c,O,...p,...[
y(t.message).content].flat().flatMap(h=>y(h).type==="tool_use"?[y(h).id]:[])]){if(typeof m==="string"&&!this.jobs.has(m))this.jobs.set(m,n)}}isTypedInOff(t,n){const s=this.
given.get(t);if(s===void 0||this.isUnread)return this.isUnread;return s.known!==void 0&&n>=s.known?s.isOut===true:this.wasOffBetween(s.place,s.after,s.before??Date.
now())}wasOffBetween(t,n,s){return this.times.some(e=>e.from<=s&&(e.to??Infinity)>(n??s)&&!this.hadGone(e,t))}lookAtTitles(){for(const t of this.untimed)this.isTypedInOff(
t,0)}isInPart(t){return t!==void 0&&(this.since!==null&&t>=this.since||this.parts.some(({from:n,to:s})=>t>=n&&t<s))}tellsOfOff(t,n,s){const e=ct(t).map(u=>this.
jobs.get(u));if(n===Infinity)return e.some(u=>this.isInPart(u));const r=this.parts.filter(({to:u})=>u<=n).at(-1)?.to;if(r===void 0||e.some(u=>this.isInPart(u)))
return r!==void 0;const l=(t.includes("<result>")||!t.includes("<task-id>"))&&!t.startsWith(B);return!s&&l&&e.every(u=>(u??-1)<r)}orderAt(t,n){const{type:s,content:e}=y(
t.payload);const r=s==="agent_message"&&Array.isArray(e)&&String(y(e[0]).text).startsWith(`Message Type: ${B}`);const l=y(t.origin).kind==="coordinator"||r||t.payload!==
void 0&&this.starts.typedAt(t,n,()=>false)!==null;return l?this.ordered(n):null}jumpedBack(t,n){for(const s of this.times){if(s.to===null||s.to>=s.from)continue;
const e=this.above.get(s);if(t>=s.from)this.above.set(s,e??n);else if(e!==void 0&&t<s.from-z){this.parts.push({from:e,to:n});this.above.delete(s)}}}all(){return this.
since===null?this.parts:[...this.parts,{from:this.since,to:Number.MAX_SAFE_INTEGER,began:this.began}]}isCommitOut({observedAt:t,observedPos:n}){if(n!==void 0&&this.
all().some(({from:e,to:r})=>n>e&&n<=r))return true;const s=this.prompts.filter(e=>n!==void 0?e.start<n:t!==void 0&&e.at<=t).at(-1);return t!==void 0&&s!==void 0&&
this.times.some(({from:e,to:r})=>t>=e&&s.typed<(r??Infinity))}}const A=new Map;const bt=32;function W(i,t,n,s){const e=J(k(t),E.O_RDONLY|E.O_NONBLOCK);try{const{
dev:r,ino:l,size:u}=$(e);const d=[i,t,r,l].join("\0");let o=A.get(d);if(o===void 0||u<o.to){if(A.size>=bt)A.clear();A.set(d,o=s())}let a;for(const{bytes:f,start:c,
end:O}of it(e,o.to,u)){if(O-c===f.length)break;const g=ot(f);o.take(g!==null&&typeof g==="object"?g:null,c,O,a??=n())}o.lookAtTitles();return o}finally{L(e)}}function j(i,{
sessionId:t,repoKey:n,repoSlug:s},e){if(n.startsWith(F))return Q(i,n.slice(F.length),t,e);const r=rt(i,t,n);const l=I(r?.slugOf()??s);const u=r===null?[]:[r.keys.
consent];const d=a=>[...new Set([l,I(s)])].flatMap(f=>nt(i,a,f,t,e));if(d(u).length===0)return[];const o=Object.values(M(i,t)?.roots??{}).flatMap(a=>a.state==="\
repo"&&I(a.slug)===l?[a.commonDir]:[]);return d([...u,...o])}function It(i,t){const n=new Map(D(i,t).flatMap(({at:e,eof:r,byHook:l})=>l?[]:[[e,r]]));const s=(M(
i,t)?.targets??[]).map(({ledgerKey:e})=>lt(at(i,{repoKey:e,sessionId:t}),"main"));return({from:e},r)=>{const l=n.get(e)??Math.max(0,...s.map(({sentOffset:u,lastSentAt:d})=>d<=
e?u:0));if(l>r&&!n.has(e)){n.set(e,l);try{Y(i,t,e,l)}catch{}}return l>r}}const v=new Map;function Mt(i,t,n,s){if(!V(i))return[];const e=[i,s,T(k(s),{throwIfNoEntry:false})?.
size].join("\0");if(!v.has(e))v.set(e,[...K(i,t,n,s)]);return v.get(e)}const St=i=>R(i)||P(i)!==null;const G=i=>!R(k(i))&&P(i)!==null;function x(i,t,n,s,e){if(n===
void 0&&Z(i))throw new Error("whose copy this is isn't known");if(n===void 0)return null;const r=e==="main"?s:M(i,n.sessionId)?.transcriptPath??null;const l=j(i,
n,r===null?[]:Mt(i,t,n.sessionId,r));if(l.length===0)return null;const u=(f,c)=>()=>{const O=U(i,t,f);return O===null?Ot(i,n.sessionId,f,c,l):wt(O)};const d=JSON.
stringify([i,l]);const o=(f,c=new Set,O=n.sessionId)=>{const g=W(d,f,u(f,"main"),()=>{const p=ut(f);const m=p===null||p.isNamed||c.has(p.id)?null:C(i,t,p.id,void 0,
true);const h=m!==null&&(G(m)||o(m,new Set([...c,p.id]),p.id).all().length>0);return new N(l,null,h?p.at+dt||Infinity:-Infinity,f,U(i,t,f)===null?void 0:It(i,O))});
g.copiedFrom=[...g.originals].flatMap(([p,m])=>{const h=c.has(p)?void 0:[m,M(i,p)?.transcriptPath,C(i,t,p,void 0,true)].find(S=>typeof S==="string"&&St(S));if(h===
void 0||h===null||h===f)return[];if(G(h))return[Object.assign(new N(l,null,Infinity,h),{isUnread:true})];const w=o(h,new Set([...c,p]),p);const b=T(k(f)).birthtimeMs||
Infinity;return[...w.copiedFrom,...w.all().some(({began:S=-Infinity})=>S<=b)?[w]:[]]});return g};if(r===null||r===s)return o(s);const a=f=>o(r).prompts.filter(c=>c.
at<=f+z).at(-1)?.typed??f;return W(d,s,u(s,e),()=>new N(l,a,-Infinity,s))}const Gt=(i,t,n,s,e)=>x(i,t,n,s,e)?.all()??[];function Lt(i,t,n,s,e){const r=n===void 0||
H(i)!=="local"?[{one:n,from:0}]:Tt(i,n,e);const l=r.flatMap(({one:d,from:o})=>{const a=x(i,t,d,s,e);return a===null?[]:[{file:a,from:o,isOwn:true},...a.copiedFrom.
map(f=>({file:f,from:o,isOwn:false}))]});if(l.length===0)return void 0;const u=(d,o)=>l.some(({file:a,from:f,isOwn:c})=>d>=f&&o(a,c?d:Infinity));return{isBehind:d=>u(
d,({parts:o},a)=>a===Infinity||o.some(({to:f})=>f<=a)),isTyped:(d,o)=>u(o,(a,f)=>a.isTypedInOff(d,f)),isNotice:(d,o,a)=>u(o,(f,c)=>f.tellsOfOff(d,c,a))}}function Tt(i,t,n){
const{sessionId:s}=t;const{targets:e=[],roots:r={}}=M(i,s)??{};const l=Object.values(r).flatMap(o=>o.state==="repo"?[o]:[]);const u=o=>{const a=l.filter(f=>I(f.
slug)===o);return a.length===0?0:Math.min(...a.map(({from:f})=>f?.[n]??0))};const d=[t,...e.map(({ledgerKey:o,slug:a})=>({sessionId:s,repoKey:o,repoSlug:a})),...l.
map(({toplevel:o,slug:a})=>({sessionId:s,repoKey:o,repoSlug:a}))];return[...new Map(d.reverse().map(o=>[I(o.repoSlug),o]))].map(([o,a])=>({one:a,from:u(o)}))}function $t(i,t,n,s){
const e=x(i,t,n,s,"main");return r=>e?.isCommitOut(r)===true}function Jt(i,t,n){const s=q(n);try{const e=s===null?[]:j(i,t);return e.length>0&&tt(n,e,[s.sha])(s.
sha)?null:s}catch{return null}}function Xt(i,t){try{return Math.max(...j(i,t).map(({to:n})=>n??Infinity))}catch{return Infinity}}export{$t as commitsOfOff,Jt as headToName,Gt as offParts,Xt as onAgainAt,Lt as toldOfOff};
