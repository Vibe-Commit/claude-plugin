import{existsSync as l}from"node:fs";import{changeErased as o}from"../erased_list.js";import{notePair as c,pairOf as p,readDone as y}from"../history_state.js";import{
askPackage as k,endPackage as u,greetPackage as g,historyPath as d,packagePatience as w}from"../local_package.js";const a=async(n,e,t)=>{try{const{status:s,body:r}=await k(
n,{method:"POST",path:e,headers:{"content-type":"application/json"},body:Buffer.from(JSON.stringify(t))},w());return s===200?JSON.parse(Buffer.from(r).toString(
"utf8")):null}catch{return null}finally{u(n)}};async function S(n,e){const t=y(n).find(({conversation:i})=>i===e.toLowerCase())?.id;if(t===void 0||!l(d(n)))return null;
const s=await a(n,"/local/v1/upload-export",{schema:1,session_id:t});const r=s?.session?.conversation_id;if(typeof r==="string")return{session:t,id:r};return await a(
n,"/local/v1/upload-export",{schema:1,after:null})===null?"unreadable":null}async function C(n,e,t,s){const r={add:[t.session]};const i=typeof await g(n)!=="str\
ing";if(!o(n,r)){u(n);return false}c(n,e,t);const f=i&&await a(n,"/erasure/session",{conversation_id:t.id,when:s})!==null;return o(n,r)&&f}async function _(n,e){
const t=p(n,e);if(t===null||!l(d(n)))return{kind:"kept"};const s=await a(n,"/erasure/session/cancel",{conversation_id:t.id});if(s===null||s.status==="started")return{
kind:"hidden",id:t.id};if(!o(n,{remove:[t.session]}))return{kind:"listed"};c(n,e,null);return{kind:"kept"}}export{C as eraseLocalCopy,_ as keepLocalCopy,S as localCopyOf};
