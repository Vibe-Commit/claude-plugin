import{accessSync as T,chmodSync as C,constants as k,existsSync as l,lstatSync as E,mkdirSync as y,readFileSync as g,statSync as m}from"node:fs";import{dirname as b}from"node:path";
import{inspect as _}from"node:util";import{writeFileAtomic as O}from"./atomic_write.js";import{headerSafe as h}from"./header_safety.js";import{modeChanged as w}from"./mode.js";
import{credentialsPath as f,rootDir as a}from"./paths.js";const s="vcik_";const j="vcrb_";const u=`${s}\u2026redacted`;class S{#e;source;constructor(e,r){this.#e=
e;this.source=r}expose(){return this.#e}toString(){return u}toJSON(){return u}[Symbol.for("nodejs.util.inspect.custom")](){return u}get[Symbol.toStringTag](){return u}}
function R(t,e){const r=a(t);let n;try{n=m(r).mode&511}catch(c){return p(c)==="ENOENT"?{kind:"absent"}:{kind:"unreadable",path:r,cause:"folder-unchecked"}}if((n&
63)!==0){return{kind:"insecure-file",path:r,mode:n.toString(8).padStart(3,"0"),target:"directory"}}let o;try{o=E(e)}catch(c){return D(c,r,e)}if(!o.isFile())return{
kind:"unreadable",path:e,cause:"not-a-file"};const i=o.mode&511;if((i&63)!==0){return{kind:"insecure-file",path:e,mode:i.toString(8).padStart(3,"0"),target:"fil\
e"}}try{return{kind:"ok",raw:g(e,"utf8")}}catch(c){return I(c,e)}}function p(t){const e=t?.code;return typeof e==="string"?e:null}function D(t,e,r){const n=p(t);
if(n==="ENOENT")return{kind:"absent"};if(n==="EACCES"||n==="EPERM")return{kind:"unreadable",path:e,cause:"folder-closed"};return{kind:"unreadable",path:r,cause:"\
read-failed",code:n}}function I(t,e){const r=p(t);if(r==="ENOENT")return{kind:"absent"};if(r==="EACCES"||r==="EPERM")return{kind:"unreadable",path:e,cause:"read\
-refused"};if(r==="EISDIR"||r==="ELOOP")return{kind:"unreadable",path:e,cause:"not-a-file"};return{kind:"unreadable",path:e,cause:"read-failed",code:r}}function B(t){
const e=a(t);if(!l(e)){let n=false;try{n=E(e).isSymbolicLink()}catch{}if(n)return{kind:"not-a-folder",path:e}}let r=e;while(!l(r)){const n=b(r);if(n===r)break;r=
n}if(r===e){let n=true;try{n=m(e).isDirectory()}catch{}if(!n)return{kind:"not-a-folder",path:e}}try{T(r,k.W_OK|k.X_OK);return{kind:"ok"}}catch{return r===e?{kind:"\
unwritable",path:e}:{kind:"uncreatable",path:r}}}function N(t){const e=t.VIBECOMMIT_TOKEN;return e===void 0?null:x(e)}function x(t){const e=t.trim();return e===
""?null:e}function v(t){let e;try{e=JSON.parse(t)?.token}catch{return null}return typeof e!=="string"?null:x(e)}const L=t=>(t.VIBECOMMIT_TOKEN??"").trim()!=="";
function q(t){const e=N(t.env);if(e!==null){const i=e;if(!i.startsWith(s)||!h(i)){return{kind:"wrong-class",source:"env"}}return{kind:"ok",credential:new S(i,"e\
nv")}}const r=f(t.home);const n=R(t.home,r);if(n.kind!=="ok")return n;const o=v(n.raw);if(o===null)return{kind:"unreadable",path:r,cause:"form"};if(!o.startsWith(
s)||!h(o)){return{kind:"wrong-class",source:"file"}}return{kind:"ok",credential:new S(o,"file")}}function G(t,e){const r=e.expose();if(!r.startsWith(s)){throw new Error(
`refusing to persist a credential that is not an ingest credential: expected a ${s}\u2026 token`)}if(w(t))throw new Error("this computer was switched to another\
 mode, so the credential was not saved");const n=f(t);y(a(t),{recursive:true,mode:448});C(a(t),448);O(n,`${JSON.stringify({token:r},null,2)}
`,384)}function H(t){return l(f(t))}function Q(t){return _(t,{depth:3})}const A="refresh\u2026redacted";const F="access\u2026redacted";class d{#e;constructor(e){
this.#e=e}expose(){return this.#e}toString(){return this.marker()}toJSON(){return this.marker()}[Symbol.for("nodejs.util.inspect.custom")](){return this.marker()}get[Symbol.
toStringTag](){return this.marker()}}class U extends d{constructor(e){super(e)}marker(){return A}}class Y extends d{constructor(e){super(e)}marker(){return F}}const M="\
ticket\u2026redacted";const K="device_code\u2026redacted";const P="vcmt_";class ee extends d{constructor(e){super(e)}marker(){return M}}class te extends d{constructor(e){
super(e)}marker(){return K}}function re(t){return new RegExp(`^${P}[A-Za-z0-9_-]+$`).test(t)}function ne(t){if(t===""||t.startsWith(s))return false;return/^[A-Za-z0-9_-]+$/.
test(t)}function oe(t){const e=t.split(".");return e.length===3&&e.every(r=>/^[A-Za-z0-9_-]+$/.test(r))}export{Y as AccessToken,te as DeviceCode,s as INGEST_TOKEN_PREFIX,S as IngestCredential,P as MINT_TICKET_PREFIX,ee as MintTicket,u as REDACTED,F as REDACTED_ACCESS,
K as REDACTED_DEVICE_CODE,A as REDACTED_REFRESH,M as REDACTED_TICKET,j as REVIEW_TOKEN_PREFIX,U as RefreshToken,B as credentialFolderWritable,Q as describeCredential,
N as envCredentialToken,L as envTokenSet,v as fileCredentialToken,oe as isAccessTokenShape,re as isMintTicketShape,ne as isRefreshTokenShape,q as loadCredential,
x as normalizedCredentialToken,I as readFault,R as readSecretFile,G as saveCredential,H as savedCredentialExists};
