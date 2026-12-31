import{appendFileSync as W,chmodSync as z,closeSync as b,existsSync as J,fstatSync as h,futimesSync as U,mkdirSync as m,openSync as x,readdirSync as w,readFileSync as N,
readSync as k,rmSync as X,statSync as O,writeSync as C}from"node:fs";import{dirname as F,isAbsolute as H,join as T}from"node:path";import{writeFileAtomic as j}from"./atomic_write.js";
import{deletedPath as K,deleteDue as P,hasModeFile as L,machineDir as V,usesLocalRoot as Y}from"./mode.js";import{sessionFileStem as I,sessionFiringsCursorPath as _,
sessionFiringsPath as S,sessionLivePath as q,targetsDir as v,targetsDirIn as Q}from"./paths.js";const R=9;const Z=new Set(["claude-code","codex-cli"]);const $=8;
const A=7;const M=6;const tt=(e,r)=>Z.has(r)?R:!L(e)?M:J(K(e))||P(e)!==null?$:A;const et=(e,r)=>Y(e)?A:tt(e,r);const nt=32*1024;const rt=3;const ot=4*1024;function st(e){
const r=[];for(const n of e){if(Buffer.byteLength(JSON.stringify([...r,n]))>ot)break;r.push(n)}return r}const it=200;function E(e,r,n){try{const t=`${JSON.stringify(
n)}
`;if(Buffer.byteLength(t)>nt)return false;const o=S(e,r);m(F(o),{recursive:true,mode:448});W(o,t,{mode:384});z(o,384);return true}catch{return false}}function mt(e,r,n){
const t=et(e,n.agent);const o=Object.assign({v:t},n,{v:t});if(E(e,r,o))return true;const{sub:u,...i}=o;if(o.sub!==void 0&&E(e,r,i))return true;if(o.roots===void 0)
return false;const{roots:f,...l}=i;return E(e,r,l)}function xt(e,r){const n=Q(T(V(e),"state"));const t=L(e)?A:M;let o=[];try{o=w(n).filter(i=>i.endsWith(".firin\
gs.jsonl"))}catch{}const u=Buffer.from('{"v":');for(const i of o){const f=r==="unreadable"||r.has(i.slice(0,-".firings.jsonl".length))?$:t;let l=null;try{l=x(T(
n,i),"r+");const{atime:s,mtime:a,size:c}=h(l);const d=N(l);for(let p=0;p<d.length;p=d.indexOf(10,p)+1||d.length){const g=p+u.length;if(d.subarray(p,g).equals(u)&&
d[g+1]===44&&d[g]<48+f)C(l,String(f),g)}if(h(l).size===c)U(l,s,a)}catch{}finally{if(l!==null)b(l)}}}function wt(e,r,n=0){const t={firings:[],through:n,blockedByNewer:false};
let o=null;try{o=x(S(e,r),"r");const u=h(o).size;if(n>u)n=0;if(!Number.isSafeInteger(n)||n<0||n>=u)return{...t,through:Math.min(Math.max(n,0),u)};const i=Buffer.
alloc(u-n);let f=0;while(f<i.length){const c=k(o,i,f,i.length-f,n+f);if(c<=0)break;f+=c}const l=[];let s=n;let a=0;for(let c=i.indexOf(10,0);c!==-1&&c<f;c=i.indexOf(
10,a)){const d=B(i.subarray(a,c).toString("utf8"),I(r));const p=n+a;const g=n+c+1;if(d==="newer")return{firings:l,through:s,blockedByNewer:true};if(d!==null)l.push(
{firing:d,start:p,end:g});s=g;a=c+1}return{firings:l,through:s,blockedByNewer:false}}catch{return t}finally{if(o!==null){try{b(o)}catch{}}}}const ut=64*1024;function Nt(e,r,n=ut){
let t=null;try{t=x(S(e,r),"r");const o=h(t).size;if(o<=0||!Number.isSafeInteger(o)||!Number.isSafeInteger(n)||n<=0)return null;const u=Math.max(0,o-n);const i=Buffer.
alloc(o-u);let f=0;while(f<i.length){const c=k(t,i,f,i.length-f,u+f);if(c<=0)break;f+=c}const l=f===i.length?i:i.subarray(0,f);let s=l.lastIndexOf(10);const a=I(
r);while(s>=0){const c=s===0?-1:l.lastIndexOf(10,s-1);if(c===-1&&u>0)return null;const d=B(l.subarray(c+1,s).toString("utf8"),a);if(d!==null&&d!=="newer")return d;
s=c}return null}catch{return null}finally{if(t!==null){try{b(t)}catch{}}}}function B(e,r){let n;try{n=JSON.parse(e)}catch{return null}if(n===null||typeof n!=="o\
bject"||Array.isArray(n))return null;const t=n;if(typeof t.v!=="number"||!Number.isInteger(t.v)||t.v<1)return null;if(t.v>R)return"newer";const o=s=>typeof s===
"string"&&s!=="";if(typeof t.at!=="number"||!Number.isFinite(t.at)||t.at<=0)return null;if(typeof t.eof!=="number"||!Number.isSafeInteger(t.eof)||t.eof<0)return null;
if(!o(t.sid)||t.sid.length>512||I(t.sid)!==r)return null;if(!o(t.event)||!o(t.transcript)||!o(t.agent)||!o(t.id)||typeof t.cwd!=="string")return null;const u={};
if(t.prior!==void 0){if(t.prior===null||typeof t.prior!=="object"||Array.isArray(t.prior))return null;for(const[s,a]of Object.entries(t.prior)){if(a===null)u[s]=
null;else if(typeof a==="number"&&Number.isFinite(a)&&a>0)u[s]=a;else return null}}let i;if(t.keys!==void 0){const s=t.keys;if(s===null||typeof s!=="object"||!o(
s.worktree)||!o(s.consent))return null;i={worktree:s.worktree,consent:s.consent}}if(t.slug!==void 0&&!o(t.slug))return null;if(t.announced!==void 0&&!o(t.announced))
return null;let f;if(t.sub!==null&&typeof t.sub==="object"&&!Array.isArray(t.sub)){const s=Object.entries(t.sub);if(s.length<=it&&s.every(([,a])=>typeof a==="nu\
mber"&&Number.isSafeInteger(a)&&a>=0)){f=Object.fromEntries(s)}}let l;if(Array.isArray(t.roots)&&t.roots.length>0&&t.roots.length<=16){const s=t.roots.filter(c=>typeof c===
"string"&&c!==""&&c.length<=4096&&H(c));const a=st(s);if(a.length>0)l=a}return{v:t.v,at:t.at,sid:t.sid,event:t.event,eof:t.eof,transcript:t.transcript,cwd:t.cwd,
...i===void 0?{}:{keys:i},...t.slug===void 0?{}:{slug:t.slug},agent:t.agent,id:t.id,prior:u,...t.announced===void 0?{}:{announced:t.announced},...f===void 0?{}:
{sub:f},...l===void 0?{}:{roots:l}}}const y=".firings.jsonl";const ct=".firings.cursor";function Ot(e,r){try{const n=v(e);return w(n).filter(t=>t.endsWith(y)&&t.
length>y.length).map(t=>({stem:t.slice(0,-y.length),at:lt(`${n}/${t}`)})).filter(({at:t})=>r===void 0||ft(t,r)).sort((t,o)=>t.at-o.at||(t.stem<o.stem?-1:1)).map(
t=>t.stem)}catch{return[]}}function Ft(e,r=false){try{const n=v(e);const t=[];for(const o of w(n)){if(!o.endsWith(y)&&(r||!o.endsWith(ct)))continue;try{const u=O(
`${n}/${o}`);t.push(`${o}:${u.size}:${u.mtimeMs}`)}catch{t.push(`${o}:gone`)}}return t.sort().join("|")}catch{return null}}function It(e,r){try{return O(`${v(e)}\
/${r}${y}`).size}catch{return 0}}const ft=(e,r)=>e>=r&&e<=Date.now()+1e3;function lt(e){try{return O(e).mtimeMs}catch{return 0}}function _t(e,r){for(const n of[
S(e,r),_(e,r)]){try{X(n,{force:true})}catch{}}}const D={offset:0,throws:0};function vt(e,r){try{const n=JSON.parse(N(_(e,r),"utf8"));const t=n.offset;const o=n.
throws;if(typeof t!=="number"||!Number.isSafeInteger(t)||t<0)return D;const u=at(n.gaps);return{offset:t,throws:typeof o==="number"&&Number.isSafeInteger(o)&&o>
0?o:0,...u===void 0?{}:{gaps:u},...Array.isArray(n.closed)?{closed:n.closed.filter(i=>typeof i==="string")}:{}}}catch{return D}}function at(e){if(e===null||typeof e!==
"object"||Array.isArray(e))return void 0;return Object.fromEntries(Object.entries(e).filter(r=>Number.isSafeInteger(r[1])&&r[1]>=0))}function At(e,r,n){try{const t=_(
e,r);m(F(t),{recursive:true,mode:448});j(t,`${JSON.stringify({v:1,offset:n.offset,throws:n.throws,gaps:n.gaps,closed:n.closed})}
`,384);return true}catch{return false}}const Et=(e,r)=>({offset:Math.max(e.offset,r),throws:0});const kt=e=>({...e,throws:e.throws+1});const Tt=e=>e.throws>=rt;
function jt(e,r,n,t){const o=q(e,r);if(o===null||!Number.isFinite(n)||n<=0)return false;try{m(F(o),{recursive:true,mode:448});const u=t!==void 0&&G[t]===true?{at:n,
agent:t}:{at:n};j(o,`${JSON.stringify(u)}
`,384);return true}catch{return false}}const G={"claude-code":true,"codex-cli":true,cursor:true,antigravity:true,pi:true};function dt(e){try{const r=JSON.parse(
N(e,"utf8"));const n=r.at;if(typeof n!=="number"||!Number.isFinite(n)||n<=0)return null;const t=typeof r.agent==="string"&&Object.hasOwn(G,r.agent)?r.agent:null;
return{at:n,agent:t}}catch{return null}}function pt(e){return dt(e)?.at??null}function Lt(e,r){const n=r===null?null:pt(r);if(n===null)return e;return e===null?
n:Math.max(e,n)}function Rt(e){const r=new Set;if(e.turnEnd!==null&&e.turnEnd!=="")r.add(e.turnEnd);if(e.isolates){for(const n of e.recordLedgerKeys)if(n!=="")r.
add(n)}return[...r]}export{R as FIRING_VERSION,ut as LAST_FIRING_TAIL_BYTES,nt as MAX_FIRING_BYTES,ot as MAX_FIRING_ROOTS_BYTES,it as MAX_FIRING_SUB_FILES,rt as MAX_FIRING_THROWS,D as START_OF_LOG,
Et as advanced,E as appendFiring,st as capRoots,It as firingLogSize,Ot as firingSessions,Ft as firingStamp,_t as forgetFirings,Nt as lastFiring,et as lineVersion,
Lt as liveAtOf,Rt as liveStampKeys,xt as raiseLines,vt as readCursor,wt as readFirings,pt as readLiveFile,dt as readLiveStamp,mt as recordFiring,Tt as shouldSkip,
jt as stampLive,kt as threw,At as writeCursor,ft as writtenSince};
