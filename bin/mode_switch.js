import{existsSync as k,mkdirSync as x}from"node:fs";import{join as O}from"node:path";import{claimPath as d}from"./lock_file.js";import{cloudFile as A,isFileAt as E,
machineDir as f,modeAt as j,modePath as m,readMode as S,saveMode as w,SIGN_IN_FILES as p,TOKEN_ACCOUNTS as C}from"./mode.js";const _=["line-keys",C];const T=["p\
ending-revoke.json","grants.json","grants-account.json","projects.json","folders.json",..._,"state/sign-in-attempt.json"];const h="delete-cloud-sign-in";const M=2e3;
const D=1e3;const N=5;function I(t,n){x(f(t),{recursive:true,mode:448});const o=Date.now()+D;let e=d(`${m(t)}.lock`,M);for(;e===null&&Date.now()<o;e=d(`${m(t)}.\
lock`,M))Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,N);try{const s=S(t);const l=n(s.kind==="ok"?s.file:null);if(l!==null)w(t,l)}finally{e?.release()}}
function b(t,n){let o=true;I(t,e=>{o=e?.unfinished===void 0;return{...e,mode:"local",...n}});return o}function G(t){if(j(t)!=="local")return null;const n=S(t);if(n.
kind!=="ok"||n.file.mode!=="local")return null;if(n.file.unfinished===h)return"halfway";try{return[...p,...p.map(A),...T].some(o=>(_.includes(o)?k:E)(O(f(t),o)))?
"back":null}catch{return null}}const g=14*24*60*60*1e3;function R(t){I(t,n=>{if(n?.mode==="cloud")return null;const{unfinished:o,toCloudMs:e=[],toLocalMs:s,outboxOwedMs:l=Infinity,
...y}=n??{};const r=Date.now();const c=s?.map(i=>Math.min(i,r));const a=c?.at(-1)??r;const u=e.map(i=>i>a?a-1:i);return{...y,mode:"cloud",...l>r?{}:{outboxOwedMs:l},
...c===void 0?{}:{toLocalMs:c},toCloudMs:[...u.filter((i,L)=>r-(u[L+1]??r)<g),r]}})}export{h as DELETE_SIGN_IN,g as HOOK_WAITS_MS,T as PERMISSIONS,I as changeMode,b as stayLocal,R as switchToCloud,G as whatIsLeft};
