import{isLocalSlug as m,normalizeSlug as p}from"./consent.js";import{parseRemoteSlug as k,unnamedSlugsOf as x}from"./git.js";import{isSettled as g,isUpto as y,noteDone as S,
noteTrouble as w,readDone as f}from"./history_state.js";import{askPackage as b,packagePatience as v}from"./local_package.js";import{readPerClone as O}from"./machine_state.js";
import{slugConsent as h}from"./slug_consent.js";import{boundAccount as P}from"./upload_account.js";const E="/local/v1/upload-export";const $=t=>async n=>{const e=await b(
t,{method:"POST",path:E,headers:{"content-type":"application/json"},body:Buffer.from(JSON.stringify(n))},v());if(e.status===200)w(t,false);return e};const l=({status:t,
body:n})=>{try{return t===200?JSON.parse(Buffer.from(n).toString("utf8")):null}catch{return null}};async function J(t){const n=[];let e=0;for(let r=null;;){const o=l(
await t({schema:1,after:r}));if(o===null)return null;n.push(...o.sessions);e+=o.unreadable??0;if(o.next===null)return{sessions:n,unreadable:e};r=o.next}}const R=({
files:t})=>t.find(({file:n})=>n==="main")?.spans.at(-1)?.[1]??0;const z=({files:t})=>Object.fromEntries(t.flatMap(({file:n,spans:e})=>n==="main"?[]:[[n,e.at(-1)?.[1]??
0]]));async function L(t,n){const e=$(t);const r=await e({schema:1,session_id:n});if(r.status===404)return{kind:"none"};const o=l(r);return o===null?{kind:r.status===
503?"busy":"unreadable"}:{kind:"ok",exported:o,ask:e}}function M(t){const[,n,e,r]=/^local:([^/]+)\/([^/]+)\/([^/]+)$/.exec(t)??[];return n===void 0?t:k(`git@${n}\
:${e}/${r}.git`)??t}const U=(t,n,e,r)=>P(t,{url:n,env:e},r);function X(t,n){if(h(t)(n))return true;return m(n)&&O(t).some(({commonDir:e,slug:r})=>r===null&&x(e).
some(o=>p(o)===p(n)))}function _(t,{account:n,id:e,repo:r,result:o,local:i,upto:a,agreedMs:u}){if(f(t).some(s=>s.account===n&&s.id===e&&s.repo===r&&(g(s)||s.kind===
o.kind&&s.conversation===o.conversation)&&y(s,a)))return;const c=o.without??0;const d=o.kind!=="known"&&(o.skipped===true||f(t).some(s=>s.account===n&&s.id===e&&
s.repo===r&&s.skipped===true));S(t,{account:n,id:e,repo:r,kind:o.kind,...o.conversation===void 0?{}:{conversation:o.conversation},...i===void 0?{}:{local:i},...c>
0?{without:c}:{},...o.partly===true||d?{partly:true}:{},...d?{skipped:true}:{},upto:a,...u===void 0?{}:{agreedMs:u}})}export{z as agentEnds,$ as asker,M as cloudName,R as endOf,U as historyAccount,X as isChosen,J as listSessions,L as localExport,_ as saveMoved};
