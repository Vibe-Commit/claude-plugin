import{chmodSync as T,lstatSync as p,mkdirSync as _,readFileSync as R,statSync as F}from"node:fs";import{isAbsolute as g,join as l}from"node:path";import{writeFileAtomic as D}from"./atomic_write.js";
function i(e){return l(e,".vibecommit")}const J=e=>l(i(e),"deleted-local-sessions");function w(e){return l(i(e),"mode.json")}const C=18;function h(e){try{return j.
every(t=>p(l(i(e),t),{throwIfNoEntry:false})?.isDirectory()===true)}catch{return false}}function s(e){const t=w(e);try{const o=p(t);if(!o.isFile()||(o.mode&C)!==
0||(F(i(e)).mode&C)!==0)return{kind:"unreadable",closed:false}}catch(o){const n=o.code;if(n!=="ENOENT"&&n!=="ENOTDIR")return{kind:"unreadable",closed:true};return h(
e)?{kind:"unreadable",closed:false}:{kind:"none"}}try{const{mode:o,program:n,node:r,unfinished:c,deleteDueMs:b,toCloudMs:L,toLocalMs:A,outboxOwedMs:N}=JSON.parse(
R(t,"utf8"));if(o!=="cloud"&&o!=="local")return{kind:"unreadable",closed:false};return{kind:"ok",file:{mode:o,...typeof n==="string"&&g(n)?{program:n}:{},...typeof r===
"string"&&g(r)?{node:r}:{},...typeof c==="string"?{unfinished:c}:{},...typeof b==="number"?{deleteDueMs:b}:{},...Array.isArray(L)?{toCloudMs:L.filter(f=>typeof f===
"number")}:{},...Array.isArray(A)?{toLocalMs:A.filter(f=>typeof f==="number")}:{},...typeof N==="number"?{outboxOwedMs:N}:{}}}}catch{return{kind:"unreadable",closed:false}}}
const x=e=>e.kind==="none"?"cloud":e.kind==="ok"?e.file.mode:"unreadable";const k=new Set;function K(e){k.add(e)}const W=e=>k.has(e)&&x(s(e))==="cloud";const E=(e,t)=>t===
"cloud"&&k.has(e)?"local":t;const y=new Map;function d(e){const t=s(e);const o=E(e,x(t));const n={mode:o,localRoot:o==="local"||t.kind==="unreadable"&&!t.closed};
y.set(e,n);return n}function u(e){return(y.get(e)??d(e)).mode}const Y=e=>u(e)==="cloud"&&s(e).kind==="ok";function q(e){const t=s(e);return t.kind==="ok"||t.kind===
"unreadable"&&!t.closed}const j=["credentials.json","session.json"];const z=e=>`cloud-${e}`;const Q=e=>p(e,{throwIfNoEntry:false})?.isDirectory()===false;function X(e){
const t=s(e);return t.kind==="ok"?t.file.toCloudMs??[]:[]}function Z(e,t){const o=s(e);return o.kind==="ok"&&(o.file.toLocalMs??[]).some(n=>n>t)}function v(e,t){
const o=s(e);if(o.kind!=="ok")return false;const n=(r=[])=>Math.max(-Infinity,...r.filter(c=>c<=t));return n(o.file.toLocalMs)>n(o.file.toCloudMs)}function U(e){
return(y.get(e)??d(e)).localRoot}function ee(e){return u(e)==="unreadable"&&U(e)}function $(e){return E(e,x(s(e)))}function V(e){const t=s(e);return t.kind==="o\
k"?t.file.deleteDueMs??null:null}function te(e){return u(e)==="local"&&V(e)!==null}function oe(e){return $(e)!==u(e)}function ne(e,t){_(i(e),{recursive:true,mode:448});
T(i(e),448);D(w(e),`${JSON.stringify({v:1,...t},null,2)}
`,384);d(e)}const B="local.invalid";const I=`https://${B}`;const M={VIBECOMMIT_TOKEN:void 0,VIBECOMMIT_INGEST_URL:`${I}/ingest/v1/session`,VIBECOMMIT_MCP_URL:`${I}\
/mcp`};let O=false;function re(){return O}function se(){O=true}const a=new WeakMap;function m(e,t){for(const o of Object.keys(M)){if(t[o]===void 0)delete e[o];else
e[o]=t[o]}}const ce="grants-accounts";const S=new Map;const ie=e=>S.get(e);function le(e,t){const{mode:o,localRoot:n}=d(e);O=n;const r=a.get(t);if(o==="cloud"){
if(r!==void 0)m(t,r);a.delete(t)}else{if(r===void 0)a.set(t,Object.fromEntries(Object.keys(M).map(c=>[c,t[c]])));m(t,M)}S.set(e,t);return o}function de(e){const t=a.
get(e);if(t===void 0)return e;const o={...e};m(o,t);return o}export{B as LOCAL_HOST,I as LOCAL_ORIGIN,j as SIGN_IN_FILES,ce as TOKEN_ACCOUNTS,z as cloudFile,V as deleteDue,J as deletedPath,le as enterMode,ie as environmentOf,
q as hasModeFile,Q as isFileAt,te as isStoppedForDelete,K as lookAtLocal,W as looksAtLocal,i as machineDir,u as modeAt,oe as modeChanged,ee as modeFileUnusable,
$ as modeNow,w as modePath,de as personsEnv,s as readMode,ne as saveMode,se as startNothingThatConnects,re as startsNothingThatConnects,X as switchesToCloud,U as usesLocalRoot,
v as wasLocalAt,Y as wasLocalOnce,Z as wentLocalAfter};
