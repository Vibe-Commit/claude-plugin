import{appendFileSync as P,chmodSync as Y,closeSync as b,constants as L,existsSync as T,fstatSync as h,futimesSync as j,mkdirSync as N,openSync as m,readdirSync as O,
readFileSync as x,readSync as $,rmSync as K,statSync as F,writeSync as R}from"node:fs";import{dirname as I,isAbsolute as V,join as M}from"node:path";import{writeFileAtomic as z}from"./atomic_write.js";
import{deletedPath as q,deleteDue as Z,hasModeFile as D,machineDir as Q,usesLocalRoot as tt}from"./mode.js";import{wasAnythingOff as B}from"./off_times.js";import{
sessionFileStem as w,sessionFiringsCursorPath as _,sessionFiringsPath as y,sessionLivePath as et,targetsDir as v,targetsDirIn as nt}from"./paths.js";const W=11;
const G=10;const rt=new Set(["claude-code","codex-cli"]);const J=8;const A=7;const H=6;const ot=(e,r)=>rt.has(r)?W:B(e)?G:!D(e)?H:T(q(e))||Z(e)!==null?J:A;const st=(e,r)=>!tt(
e)?ot(e,r):B(e)?G:A;const it=32*1024;const ut=3;const ct=4*1024;function ft(e){const r=[];for(const n of e){if(Buffer.byteLength(JSON.stringify([...r,n]))>ct)break;
r.push(n)}return r}const lt=200;function E(e,r,n){try{const t=`${JSON.stringify(n)}
`;if(Buffer.byteLength(t)>it)return false;const o=y(e,r);N(I(o),{recursive:true,mode:448});P(o,t,{mode:384});Y(o,384);return true}catch{return false}}function Ft(e,r,n){
const t=st(e,n.agent);const o=Object.assign({v:t},n,{v:t});if(E(e,r,o))return true;const{sub:s,...u}=o;if(o.sub!==void 0&&E(e,r,u))return true;if(o.roots===void 0)
return false;const{roots:c,...f}=u;return E(e,r,f)}function It(e,r){const n=nt(M(Q(e),"state"));const t=D(e)?A:H;let o=[];try{o=O(n).filter(u=>u.endsWith(".firi\
ngs.jsonl"))}catch{}const s=Buffer.from('{"v":');for(const u of o){const c=r==="unreadable"||r.has(u.slice(0,-".firings.jsonl".length))?J:t;let f=null;try{f=m(M(
n,u),"r+");const{atime:i,mtime:a,size:l}=h(f);const d=x(f);for(let p=0;p<d.length;p=d.indexOf(10,p)+1||d.length){const g=p+s.length;if(d.subarray(p,g).equals(s)&&
d[g+1]===44&&d[g]<48+c)R(f,String(c),g)}if(h(f).size===l)j(f,i,a)}catch{}finally{if(f!==null)b(f)}}}function _t(e,r,n=0){const t={firings:[],through:n,blockedByNewer:false};
let o=null;try{o=m(y(e,r),"r");const s=h(o).size;if(n>s)n=0;if(!Number.isSafeInteger(n)||n<0||n>=s)return{...t,through:Math.min(Math.max(n,0),s)};const u=Buffer.
alloc(s-n);let c=0;while(c<u.length){const l=$(o,u,c,u.length-c,n+c);if(l<=0)break;c+=l}const f=[];let i=n;let a=0;for(let l=u.indexOf(10,0);l!==-1&&l<c;l=u.indexOf(
10,a)){const d=k(u.subarray(a,l).toString("utf8"),w(r));const p=n+a;const g=n+l+1;if(d==="newer")return{firings:f,through:i,blockedByNewer:true};if(d!==null)f.push(
{firing:d,start:p,end:g});i=g;a=l+1}return{firings:f,through:i,blockedByNewer:false}}catch{return t}finally{if(o!==null){try{b(o)}catch{}}}}const at=64*1024;function vt(e,r,n=at){
let t=null;try{t=m(y(e,r),"r");const o=h(t).size;if(o<=0||!Number.isSafeInteger(o)||!Number.isSafeInteger(n)||n<=0)return null;const s=Math.max(0,o-n);const u=Buffer.
alloc(o-s);let c=0;while(c<u.length){const l=$(t,u,c,u.length-c,s+c);if(l<=0)break;c+=l}const f=c===u.length?u:u.subarray(0,c);let i=f.lastIndexOf(10);const a=w(
r);while(i>=0){const l=i===0?-1:f.lastIndexOf(10,i-1);if(l===-1&&s>0)return null;const d=k(f.subarray(l+1,i).toString("utf8"),a);if(d!==null&&d!=="newer")return d;
i=l}return null}catch{return null}finally{if(t!==null){try{b(t)}catch{}}}}const C=/^\{"seen":(\d+(?:\.\d+)?),"eof":(\d+)\}$/;const At=e=>C.test(e);function Et(e,r,n,t){
const o=y(e,r);const s=m(o,L.O_WRONLY|L.O_APPEND);try{const{atime:u,mtime:c,size:f}=h(s);const i=R(s,`${JSON.stringify({seen:n,eof:t})}
`);if(h(s).size===f+i)j(s,u,c)}finally{b(s)}}function kt(e,r){if(!T(y(e,r)))return[];return x(y(e,r),"utf8").split("\n").flatMap(n=>{const t=k(n,w(r));if(t!==null&&
t!=="newer")return t.event.toLowerCase().includes("compact")?[]:[{...t,byHook:true}];const[,o,s]=C.exec(n)??[];return o===void 0?[]:[{at:Number(o),eof:Number(s),
byHook:false}]})}function k(e,r){let n;try{n=JSON.parse(e)}catch{return null}if(n===null||typeof n!=="object"||Array.isArray(n))return null;const t=n;if(typeof t.
v!=="number"||!Number.isInteger(t.v)||t.v<1)return null;if(t.v>W)return"newer";const o=i=>typeof i==="string"&&i!=="";if(typeof t.at!=="number"||!Number.isFinite(
t.at)||t.at<=0)return null;if(typeof t.eof!=="number"||!Number.isSafeInteger(t.eof)||t.eof<0)return null;if(!o(t.sid)||t.sid.length>512||w(t.sid)!==r)return null;
if(!o(t.event)||!o(t.transcript)||!o(t.agent)||!o(t.id)||typeof t.cwd!=="string")return null;const s={};if(t.prior!==void 0){if(t.prior===null||typeof t.prior!==
"object"||Array.isArray(t.prior))return null;for(const[i,a]of Object.entries(t.prior)){if(a===null)s[i]=null;else if(typeof a==="number"&&Number.isFinite(a)&&a>
0)s[i]=a;else return null}}let u;if(t.keys!==void 0){const i=t.keys;if(i===null||typeof i!=="object"||!o(i.worktree)||!o(i.consent))return null;u={worktree:i.worktree,
consent:i.consent}}if(t.slug!==void 0&&!o(t.slug))return null;if(t.announced!==void 0&&!o(t.announced))return null;let c;if(t.sub!==null&&typeof t.sub==="object"&&
!Array.isArray(t.sub)){const i=Object.entries(t.sub);if(i.length<=lt&&i.every(([,a])=>typeof a==="number"&&Number.isSafeInteger(a)&&a>=0)){c=Object.fromEntries(
i)}}let f;if(Array.isArray(t.roots)&&t.roots.length>0&&t.roots.length<=16){const i=t.roots.filter(l=>typeof l==="string"&&l!==""&&l.length<=4096&&V(l));const a=ft(
i);if(a.length>0)f=a}return{v:t.v,at:t.at,sid:t.sid,event:t.event,eof:t.eof,transcript:t.transcript,cwd:t.cwd,...u===void 0?{}:{keys:u},...t.slug===void 0?{}:{slug:t.
slug},agent:t.agent,id:t.id,prior:s,...t.announced===void 0?{}:{announced:t.announced},...c===void 0?{}:{sub:c},...f===void 0?{}:{roots:f}}}const S=".firings.js\
onl";const dt=".firings.cursor";function Lt(e,r){try{const n=v(e);return O(n).filter(t=>t.endsWith(S)&&t.length>S.length).map(t=>({stem:t.slice(0,-S.length),at:gt(
`${n}/${t}`)})).filter(({at:t})=>r===void 0||pt(t,r)).sort((t,o)=>t.at-o.at||(t.stem<o.stem?-1:1)).map(t=>t.stem)}catch{return[]}}function Tt(e,r=false){try{const n=v(
e);const t=[];for(const o of O(n)){if(!o.endsWith(S)&&(r||!o.endsWith(dt)))continue;try{const s=F(`${n}/${o}`);t.push(`${o}:${s.size}:${s.mtimeMs}`)}catch{t.push(
`${o}:gone`)}}return t.sort().join("|")}catch{return null}}function jt(e,r){try{return F(`${v(e)}/${r}${S}`).size}catch{return 0}}const pt=(e,r)=>e>=r&&e<=Date.
now()+1e3;function gt(e){try{return F(e).mtimeMs}catch{return 0}}function $t(e,r){for(const n of[y(e,r),_(e,r)]){try{K(n,{force:true})}catch{}}}const U={offset:0,
throws:0};function Rt(e,r){try{const n=JSON.parse(x(_(e,r),"utf8"));const t=n.offset;const o=n.throws;if(typeof t!=="number"||!Number.isSafeInteger(t)||t<0)return U;
const s=yt(n.gaps);return{offset:t,throws:typeof o==="number"&&Number.isSafeInteger(o)&&o>0?o:0,...s===void 0?{}:{gaps:s},...Array.isArray(n.closed)?{closed:n.closed.
filter(u=>typeof u==="string")}:{}}}catch{return U}}function yt(e){if(e===null||typeof e!=="object"||Array.isArray(e))return void 0;return Object.fromEntries(Object.
entries(e).filter(r=>Number.isSafeInteger(r[1])&&r[1]>=0))}function Mt(e,r,n){try{const t=_(e,r);N(I(t),{recursive:true,mode:448});z(t,`${JSON.stringify({v:1,offset:n.
offset,throws:n.throws,gaps:n.gaps,closed:n.closed})}
`,384);return true}catch{return false}}const zt=(e,r)=>({offset:Math.max(e.offset,r),throws:0});const Dt=e=>({...e,throws:e.throws+1});const Bt=e=>e.throws>=ut;
function Wt(e,r,n,t){const o=et(e,r);if(o===null||!Number.isFinite(n)||n<=0)return false;try{N(I(o),{recursive:true,mode:448});const s=t!==void 0&&X[t]===true?{
at:n,agent:t}:{at:n};z(o,`${JSON.stringify(s)}
`,384);return true}catch{return false}}const X={"claude-code":true,"codex-cli":true,cursor:true,antigravity:true,pi:true};function ht(e){try{const r=JSON.parse(
x(e,"utf8"));const n=r.at;if(typeof n!=="number"||!Number.isFinite(n)||n<=0)return null;const t=typeof r.agent==="string"&&Object.hasOwn(X,r.agent)?r.agent:null;
return{at:n,agent:t}}catch{return null}}function St(e){return ht(e)?.at??null}function Gt(e,r){const n=r===null?null:St(r);if(n===null)return e;return e===null?
n:Math.max(e,n)}function Jt(e){const r=new Set;if(e.turnEnd!==null&&e.turnEnd!=="")r.add(e.turnEnd);if(e.isolates){for(const n of e.recordLedgerKeys)if(n!=="")r.
add(n)}return[...r]}export{W as FIRING_VERSION,at as LAST_FIRING_TAIL_BYTES,it as MAX_FIRING_BYTES,ct as MAX_FIRING_ROOTS_BYTES,lt as MAX_FIRING_SUB_FILES,ut as MAX_FIRING_THROWS,U as START_OF_LOG,
zt as advanced,E as appendFiring,ft as capRoots,jt as firingLogSize,Lt as firingSessions,Tt as firingStamp,$t as forgetFirings,At as isSizeLine,vt as lastFiring,
st as lineVersion,Gt as liveAtOf,Jt as liveStampKeys,Et as noteSize,It as raiseLines,Rt as readCursor,_t as readFirings,St as readLiveFile,ht as readLiveStamp,Ft as recordFiring,
Bt as shouldSkip,kt as sizesSeen,Wt as stampLive,Dt as threw,Mt as writeCursor,pt as writtenSince};
