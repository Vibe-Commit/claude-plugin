import{spawn as G}from"node:child_process";import{mkdirSync as R,readFileSync as z,rmSync as X,statSync as Y}from"node:fs";import{join as I}from"node:path";import{
writeFileAtomic as V}from"./atomic_write.js";import{oldCopiesLeft as $}from"./client_copies.js";import{LOCAL as K}from"./copy/local.js";import{changeErased as Z,
erasedPath as Q}from"./erased_list.js";import{machineDir as v,modeAt as W,readMode as q}from"./mode.js";import{stateDir as T}from"./paths.js";import{scaledMs as j}from"./timer_scale.js";
import{CLIENT_VERSION as ee}from"./version.js";const D=1;const te="VCL1";const M=Buffer.from(te);const y=12;const ne=1024*1024;const F=72*1024*1024;const re=3e4;
const oe=12e4;const se=()=>AbortSignal.timeout(j(oe));class g extends Error{fault;constructor(t){super(`the local package can't be used: ${t}`);this.fault=t;this.
name="PackageUnavailable"}}const ae=["missing","node-missing","version","stopped","unreadable-answer"];const ie=e=>I(v(e),"local","history");const E=e=>I(T(e),"\
local-package-fault.json");const C=e=>{try{return e!==void 0&&Y(e).isFile()}catch{return false}};function L(e){const t=q(e);const{program:n,node:r}=t.kind==="ok"?
t.file:{};if(!C(n))return"missing";return C(r)?{program:n,node:r}:"node-missing"}const Ae=e=>typeof L(e)==="string";function xe(e){const t=L(e);if(typeof t==="s\
tring")return t;let n;try{const{fault:r}=JSON.parse(z(E(e),"utf8"));n=ae.slice(2).find(u=>u===r)}catch{}return n??(P(e).length>0?"old-copy":null)}function k(e,t){
if(W(e)!=="local")return;try{if(t===null)return X(E(e),{force:true});R(T(e),{recursive:true,mode:448});V(E(e),`${JSON.stringify({fault:t,at:Date.now()})}
`,384)}catch{}}function ce(e,t){const n=Buffer.from(JSON.stringify(e),"utf8");const r=Buffer.alloc(y);M.copy(r);r.writeUInt32BE(n.length,4);r.writeUInt32BE(t.byteLength,
8);return[r,n,Buffer.from(t.buffer,t.byteOffset,t.byteLength)]}const de=e=>e!==null&&typeof e==="object"&&!Array.isArray(e)&&Object.values(e).every(t=>typeof t===
"string");function ue(e){try{const{id:t,status:n,headers:r}=JSON.parse(e.toString("utf8"));if(typeof t!=="number"||typeof n!=="number"||n<200||n>599||!de(r))return null;
return{id:t,status:n,headers:r}}catch{return null}}function le(e){let t=[];let n=0;let r=y;let u=false;return i=>{t.push(i);n+=i.length;while(!u&&n>=r){const o=t.
length===1?t[0]:Buffer.concat(t);t=[o];const c=o.readUInt32BE(4);const l=o.readUInt32BE(8);const d=y+c+l;if(!o.subarray(0,M.length).equals(M)||c>ne||l>F)u=true;else if(o.
length<d){r=d;return}else{const p=ue(o.subarray(y,y+c));if(p===null)u=true;else e({id:p.id,answer:{status:p.status,headers:p.headers,body:o.subarray(y+c,d)}});t=
[o.subarray(d)];n=o.length-d;r=y}if(u)e(null)}}}const fe=["HOME","TMPDIR","TEMP","TMP","SystemRoot","SYSTEMROOT","LANG","TZ"];function pe(e,t,n){const r=t.place??
L(e);if(typeof r==="string"){k(e,r);throw new g(r)}const u=Object.fromEntries(fe.flatMap(s=>process.env[s]===void 0?[]:[[s,process.env[s]]]));R(v(e),{recursive:true,
mode:448});const i=G(r.node,[r.program],{cwd:v(e),env:u,stdio:["pipe","pipe","ignore"],windowsHide:true});const o=new Map;let c=0;let l=null;const d=s=>{if(l!==
null)return;l=new g(s);if(o.size>0)k(e,s);for(const{reject:a}of o.values())a(l);o.clear();i.kill();n()};const p=()=>{const s=[i,i.stdin,i.stdout];for(const a of s)
o.size>0?a.ref?.():a.unref?.()};i.on("error",()=>d("stopped"));i.on("close",()=>d("stopped"));i.stdin.on("error",()=>{});i.stdout.on("data",le(s=>{const a=s===null?
void 0:o.get(s.id);if(s===null||a===void 0)return d("unreadable-answer");o.delete(s.id);p();a.resolve(s.answer)}));const A=(s,a)=>new Promise((S,m)=>{if(l!==null)
return m(l);const f=c+=1;const B=()=>{const b=o.get(f);if(b===void 0)return;b.reject(a?.reason);o.set(f,{resolve:()=>{},reject:()=>{}});x.add(f);if([...o.keys()].
every(O=>x.has(O))){o.clear();d("stopped")}};const N=b=>O=>{a?.removeEventListener("abort",B);b(O)};o.set(f,{resolve:N(S),reject:N(m)});a?.addEventListener("abo\
rt",B,{once:true});p();for(const b of ce({id:f,method:s.method,path:s.path,headers:s.headers},s.body))i.stdin.write(b)});const x=new Set;const H={"content-type":"\
application/json"};const _=s=>A({method:"POST",path:"/local/v1/hello",headers:H,body:Buffer.from(JSON.stringify({contract:D,client:ee,history:ie(e),erased:Q(e),
now_ms:t.nowMs,background:t.background,size:s}))},s?se():AbortSignal.timeout(j(re))).catch(a=>{if(a instanceof g)throw a;k(e,"stopped");d("stopped");throw new g(
"stopped")}).then(a=>{const S=a.status===409?"version":null;const m=S===null&&a.status===200?ge(a.body):null;if(m!==null){k(e,null);Z(e,m.list);return m}const f=S??
"unreadable-answer";k(e,f);d(f);throw new g(f)});const w=_(false);w.catch(()=>void 0);return{hello:w,measure:async()=>{await w;return await _(true)},ask:async(s,a)=>{
await(a===void 0?w:Promise.race([w,ye(a)]));return await A(s,a)},end:()=>i.stdin.end()}}const ye=e=>new Promise((t,n)=>{if(e.aborted)n(e.reason);else e.addEventListener(
"abort",()=>n(e.reason),{once:true})});function ge(e){try{const t=JSON.parse(Buffer.from(e).toString("utf8"));if(t.contract!==D)return null;const n=t.sessions??
{};const r=t.erased_list??{};const u=c=>Array.isArray(c)?c.filter(l=>typeof l==="string"):[];const i=c=>typeof c==="number"&&c>=0?c:0;const o=c=>typeof c==="num\
ber"?c:null;return{bytes:typeof t.bytes==="number"?i(t.bytes):null,oldestMs:o(t.oldest_ms),sessions:{read:i(n.read),waiting:i(n.waiting),unreadable:i(n.unreadable)},
notReadYet:typeof n.found==="number"?i(n.waiting):0,eraseDueMs:o(t.erase_due_ms),list:{add:u(r.add),remove:u(r.remove)}}}catch{return null}}const h=new Map;let U=false;
function _e(){U=true}function J(e,t={}){const n=h.get(e);if(n!==void 0)return n;const r=pe(e,{nowMs:Date.now(),background:U,...t},()=>void(h.get(e)===r&&h.delete(
e)));h.set(e,r);return r}const P=e=>$({home:e,env:process.env});const me=["/ingest/v1/session","/ingest/v1/commits"];async function Be(e,t,n){if(me.includes(t.path)&&
P(e).length>0)throw new g("old-copy");if(t.body.byteLength>F)return{status:413,headers:{"content-type":"application/json"},body:Buffer.from('{"error":"payload_t\
oo_large"}')};return await J(e).ask(t,n)}async function Ne(e,t={}){try{const n=J(e,t.place===void 0?{}:{place:t.place});return await(t.size===true?n.measure():n.
hello)}catch(n){return n instanceof g?n.fault:"stopped"}}function Re(e,t){return t==="old-copy"?P(e).flatMap(({fix:n})=>n??[]):K.fixes(t)}function Ie(e){h.get(e)?.
end();h.delete(e)}export{F as MAX_BODY,g as PackageUnavailable,Be as askPackage,Ie as endPackage,Re as faultFixes,Ne as greetPackage,ie as historyPath,xe as packageFault,Ae as packageGone,
se as packagePatience,_e as runInBackground};
