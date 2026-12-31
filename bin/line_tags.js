import{createHmac as N}from"node:crypto";const V=1;const m=10;const O=2e3;const T=6;const b=8;const L=16;const k=new Set([32,9,11,12,13]);function v(t){let e=0;
let n=t.length;while(e<n&&k.has(t.charCodeAt(e)))e+=1;while(n>e&&k.has(t.charCodeAt(n-1)))n-=1;return t.slice(e,n)}const R=/[\p{L}\p{N}]/u;function B(t){if(t.length<
m/2||t.length>O*2)return false;let e=0;let n=0;for(const r of t){e+=1;if(e>O)return false;if(n<T&&R.test(r))n+=1}return e>=m&&n>=T}function C(t,e){return N("sha\
256",t).update(e,"utf8").digest().subarray(0,b).toString("hex")}function H(t,e){return N("sha256",t).update(`checkout-key-v1\0${e}`,"utf8").digest().subarray(0,
L).toString("hex")}function U(t){if(!/^[0-9a-f]{64}$/.test(t))return null;return Buffer.from(t,"hex")}const K=10;const _=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
function M(t){if(t.length<2||t[0]!==34||t[t.length-1]!==34)return null;const e=[];for(let n=1;n<t.length-1;n+=1){const r=t[n];if(r!==92){e.push(r);continue}n+=1;
const i=t[n];if(i===void 0)return null;const a={97:7,98:8,102:12,110:10,114:13,116:9,118:11,92:92,34:34};if(a[i]!==void 0){e.push(a[i])}else if(i>=48&&i<=55){const u=t.
subarray(n,n+3).toString("latin1");if(!/^[0-7]{3}$/.test(u))return null;e.push(parseInt(u,8)&255);n+=2}else{return null}}try{return _.decode(Buffer.from(e))}catch{
return null}}function f(t,e){return t.length>=e.length&&t.toString("latin1",0,e.length)===e}function P(t){let e=t;if(e.length>0&&e[e.length-1]===9)e=e.subarray(
0,e.length-1);if(e.length>0&&e[0]===34){const n=M(e);return n!==null&&n.startsWith("b/")?n.slice(2):null}if(e.length<3||e[0]!==98||e[1]!==47)return null;try{return _.
decode(e.subarray(2))}catch{return null}}const W=[".pem",".key",".p12",".pfx",".keystore"];function Z(t){const e=t.lastIndexOf("/");const n=(e===-1?t:t.slice(e+
1)).toLowerCase();if(n===".env"||n.startsWith(".env."))return true;if(n==="credentials"||n.startsWith("credentials."))return true;if(n===".npmrc"||n===".netrc"||
n===".pgpass")return true;if(n.startsWith("id_rsa")||n.startsWith("id_ed25519")||n.startsWith("id_ecdsa"))return true;return W.some(r=>n.endsWith(r))}const w=/-----BEGIN [A-Z ]{0,40}PRIVATE KEY/;
const Y=/-----END [A-Z ]{0,40}PRIVATE KEY/;const z=/(?<![A-Za-z0-9])(?:(?:AKIA|ASIA)[0-9A-Z]{16}|gh[pousr]_|github_pat_|glpat-|sk-ant-|sk-[A-Za-z0-9_-]{20}|xox[abprs]-|AIza[0-9A-Za-z_-]{35}|npm_[A-Za-z0-9]{20})/;
const D=/(?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|private[_-]?key|client[_-]?secret)[\w.-]{0,40}[\x22\x27]?\s*[:=]/i;function F(t){return w.
test(t)||z.test(t)||D.test(t)}function $(t,e){const n=[];let r=null;let i=false;let a=false;let u=false;let g=0;let p=0;let c=false;let h=0;let E=0;let S=0;const y=l=>({
files:[],significant:h,invalidUtf8:E,timedOut:l.timedOut===true,overLines:l.overLines===true,secretLines:g,secretFiles:p});let x=0;while(x<t.length){let l=t.indexOf(
K,x);if(l===-1)l=t.length;const s=t.subarray(x,l);x=l+1;S+=1;if((S&1023)===0&&e.now()>e.deadlineAt)return y({timedOut:true});if(!c&&f(s,"diff --git ")){r=null;i=
false;a=false;u=false;continue}if(s.length>0&&s[0]===64&&s[1]===64){c=true;continue}if(!c){if(f(s,"new file mode 160000")||f(s,"new mode 160000")||f(s,"new file\
 mode 120000")||f(s,"new mode 120000"))i=true;else if(/^index [0-9a-f]+\.\.[0-9a-f]+ (160000|120000)$/.test(s.toString("latin1")))i=true;else if(f(s,"+++ ")&&!i){
const d=P(s.subarray(4));r=d===null?null:{path:d,tags:[],seen:new Set};if(r!==null)n.push(r);if(d!==null&&Z(d)){a=true;p+=1}}continue}if(f(s,"diff --git ")){c=false;
r=null;i=false;a=false;u=false;continue}if(s.length===0||s[0]!==43||r===null||i||a)continue;let I;try{I=_.decode(s.subarray(1))}catch{E+=1;continue}const o=v(I);
if(!B(o))continue;if(u||F(o)){g+=1;if(w.test(o))u=true;else if(u&&Y.test(o))u=false;continue}h+=1;if(h>e.maxSignificant)return y({overLines:true});const A=C(e.key,
o);if(!r.seen.has(A)){r.seen.add(A);r.tags.push(A)}}return{files:n.filter(l=>l.tags.length>0).map(l=>({path:l.path,tags:l.tags})),significant:h,invalidUtf8:E,timedOut:false,
overLines:false,secretLines:g,secretFiles:p}}export{L as CHECKOUT_BYTES,O as MAX_CODEPOINTS,T as MIN_ALNUM,m as MIN_CODEPOINTS,V as NORMALISATION_VERSION,b as TAG_BYTES,H as checkoutKeyOf,B as isSignificant,
U as keyBytes,C as lineTag,$ as tagsOfPatch,v as trimLine,M as unquoteGitPath};
