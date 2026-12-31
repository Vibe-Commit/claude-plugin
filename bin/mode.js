import{chmodSync as T,lstatSync as p,mkdirSync as _,readFileSync as R,statSync as h}from"node:fs";import{isAbsolute as w,join as l}from"node:path";import{writeFileAtomic as F}from"./atomic_write.js";
function i(e){return l(e,".vibecommit")}const J=e=>l(i(e),"deleted-local-sessions");function C(e){return l(i(e),"mode.json")}const N=18;function D(e){try{return j.
every(t=>p(l(i(e),t),{throwIfNoEntry:false})?.isDirectory()===true)}catch{return false}}function r(e){const t=C(e);try{const o=p(t);if(!o.isFile()||(o.mode&N)!==
0||(h(i(e)).mode&N)!==0)return{kind:"unreadable",closed:false}}catch(o){const n=o.code;if(n!=="ENOENT"&&n!=="ENOTDIR")return{kind:"unreadable",closed:true};return D(
e)?{kind:"unreadable",closed:false}:{kind:"none"}}try{const{mode:o,program:n,node:s,unfinished:c,deleteDueMs:L,toCloudMs:b,toLocalMs:A,outboxOwedMs:I}=JSON.parse(
R(t,"utf8"));if(o!=="cloud"&&o!=="local")return{kind:"unreadable",closed:false};return{kind:"ok",file:{mode:o,...typeof n==="string"&&w(n)?{program:n}:{},...typeof s===
"string"&&w(s)?{node:s}:{},...typeof c==="string"?{unfinished:c}:{},...typeof L==="number"?{deleteDueMs:L}:{},...Array.isArray(b)?{toCloudMs:b.filter(f=>typeof f===
"number")}:{},...Array.isArray(A)?{toLocalMs:A.filter(f=>typeof f==="number")}:{},...typeof I==="number"?{outboxOwedMs:I}:{}}}}catch{return{kind:"unreadable",closed:false}}}
const x=e=>e.kind==="none"?"cloud":e.kind==="ok"?e.file.mode:"unreadable";const k=new Set;function K(e){k.add(e)}const W=e=>k.has(e)&&x(r(e))==="cloud";const g=(e,t)=>t===
"cloud"&&k.has(e)?"local":t;const y=new Map;function d(e){const t=r(e);const o=g(e,x(t));const n={mode:o,localRoot:o==="local"||t.kind==="unreadable"&&!t.closed};
y.set(e,n);return n}function u(e){return(y.get(e)??d(e)).mode}const Y=e=>u(e)==="cloud"&&r(e).kind==="ok";function q(e){const t=r(e);return t.kind==="ok"||t.kind===
"unreadable"&&!t.closed}const j=["credentials.json","session.json"];const z=e=>`cloud-${e}`;const Q=e=>p(e,{throwIfNoEntry:false})?.isDirectory()===false;function X(e){
const t=r(e);return t.kind==="ok"?t.file.toCloudMs??[]:[]}function Z(e){const t=r(e);return t.kind==="ok"?Math.max(-Infinity,...t.file.toCloudMs??[],...t.file.toLocalMs??
[]):-Infinity}function v(e,t){const o=r(e);return o.kind==="ok"&&(o.file.toLocalMs??[]).some(n=>n>t)}function ee(e,t){const o=r(e);if(o.kind!=="ok")return false;
const n=(s=[])=>Math.max(-Infinity,...s.filter(c=>c<=t));return n(o.file.toLocalMs)>n(o.file.toCloudMs)}function U(e){return(y.get(e)??d(e)).localRoot}function te(e){
return u(e)==="unreadable"&&U(e)}function $(e){return g(e,x(r(e)))}function V(e){const t=r(e);return t.kind==="ok"?t.file.deleteDueMs??null:null}function oe(e){
return u(e)==="local"&&V(e)!==null}function ne(e){return $(e)!==u(e)}function re(e,t){_(i(e),{recursive:true,mode:448});T(i(e),448);F(C(e),`${JSON.stringify({v:1,
...t},null,2)}
`,384);d(e)}const B="local.invalid";const E=`https://${B}`;const M={VIBECOMMIT_TOKEN:void 0,VIBECOMMIT_INGEST_URL:`${E}/ingest/v1/session`,VIBECOMMIT_MCP_URL:`${E}\
/mcp`};let O=false;function se(){return O}function ce(){O=true}const a=new WeakMap;function m(e,t){for(const o of Object.keys(M)){if(t[o]===void 0)delete e[o];else
e[o]=t[o]}}const ie="grants-accounts";const S=new Map;const le=e=>S.get(e);function de(e,t){const{mode:o,localRoot:n}=d(e);O=n;const s=a.get(t);if(o==="cloud"){
if(s!==void 0)m(t,s);a.delete(t)}else{if(s===void 0)a.set(t,Object.fromEntries(Object.keys(M).map(c=>[c,t[c]])));m(t,M)}S.set(e,t);return o}function ue(e){const t=a.
get(e);if(t===void 0)return e;const o={...e};m(o,t);return o}export{B as LOCAL_HOST,E as LOCAL_ORIGIN,j as SIGN_IN_FILES,ie as TOKEN_ACCOUNTS,z as cloudFile,V as deleteDue,J as deletedPath,de as enterMode,le as environmentOf,
q as hasModeFile,Q as isFileAt,oe as isStoppedForDelete,Z as lastSwitchAt,K as lookAtLocal,W as looksAtLocal,i as machineDir,u as modeAt,ne as modeChanged,te as modeFileUnusable,
$ as modeNow,C as modePath,ue as personsEnv,r as readMode,re as saveMode,ce as startNothingThatConnects,se as startsNothingThatConnects,X as switchesToCloud,U as usesLocalRoot,
ee as wasLocalAt,Y as wasLocalOnce,v as wentLocalAfter};
