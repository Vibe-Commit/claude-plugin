import{runProgram as P}from"../run_program.js";import{terminalSafe as H}from"../printable.js";const L=3e4;function q(n){return(e,t={})=>P("gh",e,{env:{...n,GH_PROMPT_DISABLED:"\
1",NO_COLOR:"1",GH_HOST:"github.com",...t.auth===void 0?{}:{GH_TOKEN:t.auth.token}},timeoutMs:L,noTerminal:true,...t.input===void 0?{}:{input:t.input}})}async function J(n){
const e=await n(["--version"]);if(e===null||e.code!==0)return{kind:"missing"};const t=/gh version (\d+\.\d+\.\d+)/.exec(e.stdout)?.[1]??null;const o=await n(["s\
ecret","set","--help"]);return o!==null&&o.code===0&&/\bagents\b/.test(o.stdout)?{kind:"ok"}:{kind:"old",version:t}}async function N(n){const e=await n(["auth",
"status"]);if(e===null)return[];const t=[];let o=null;for(const r of`${e.stdout}
${e.stderr}`.split("\n")){const i=/Logged in to (\S+) account (\S+)/.exec(r);if(i!==null){if(i[1]!=="github.com"){o=null;continue}o=t.find(u=>u.login===i[2])??null;
if(o===null){o={login:i[2],active:false};t.push(o)}continue}if(o!==null&&/Active account:\s*true/.test(r))o.active=true}return t}async function l(n,e,t,o,r){const i=await n(
["api","-X",t,o,...r===void 0?[]:["--input","-"]],{auth:e,...r===void 0?{}:{input:JSON.stringify(r)}});if(i===null)return{kind:"failed"};if(i.code!==0)return/HTTP 404/.
test(i.stderr)?{kind:"not-found"}:{kind:"failed"};if(i.stdout.trim()==="")return{kind:"ok",value:null};try{return{kind:"ok",value:JSON.parse(i.stdout)}}catch{return{
kind:"failed"}}}const a=n=>n!==null&&typeof n==="object"&&!Array.isArray(n)?n:{};async function K(n,e){for(const{login:t,active:o}of await N(n)){const r=await n(
["auth","token","--hostname","github.com","--user",t]);let i=r!==null&&r.code===0?r.stdout.trim():"";if(i===""&&o){const c=await n(["auth","token","--hostname",
"github.com"]);i=c!==null&&c.code===0?c.stdout.trim():""}if(i==="")continue;const u={account:t,token:i};const d=await l(n,u,"GET",`repos/${e}`);if(d.kind==="ok"&&
a(a(d.value).permissions).admin===true)return u}return null}async function z(n,e,t,o,r){const i=await n(["secret","set",o,"--app","agents","-R",t],{auth:e,input:r});
return i!==null&&i.code===0}async function W(n,e,t,o){const r=await n(["secret","delete",o,"--app","agents","-R",t],{auth:e});return r!==null&&r.code===0}async function X(n,e,t,o){
const r=await n(["secret","list","--app","agents","-R",t],{auth:e});if(r===null||r.code!==0)return null;return r.stdout.split("\n").some(i=>i.split(/\s+/)[0]===
o)}async function Z(n,e,t){const o=await l(n,e,"GET",`repos/${t}/copilot/cloud-agent/configuration`);if(o.kind!=="ok")return"unknown";const r=a(o.value).mcp_configuration;
return r===null||r===void 0?null:typeof r==="object"?r:"unknown"}const p="vibecommit/review-skill";const y=n=>`${n.sectionBegin}
${n.body}
${n.sectionEnd}
`;const G=n=>`---
name: ${n.name}
description: ${n.description}
---
${y(n)}`;const R=(n,e)=>e===""?0:n.split(e).length-1;function v(n,e){const t=[];const o=[];let r=0;for(const i of n.split("\n")){const u=i.trim();if(u===e.sectionBegin)
t.push({start:r,end:r+i.length});if(u===e.sectionEnd)o.push({start:r,end:r+i.length});r+=i.length+1}return{begins:t,ends:o}}function w(n,e){const{begins:t,ends:o}=v(
n,e);if(R(n,e.sectionBegin)!==t.length||R(n,e.sectionEnd)!==o.length)return"odd";if(t.length===0&&o.length===0)return"none";return t.length===1&&o.length===1&&t[0].
start<o[0].start?"one":"odd"}const U=/^[A-Za-z0-9+/]*={0,2}$/;function B(n){if(typeof n.content!=="string"||n.encoding!==void 0&&n.encoding!=="base64")return null;
const e=n.content.replace(/\s+/g,"");if(e.length%4!==0||!U.test(e))return null;const t=Buffer.from(e,"base64");try{const o=new TextDecoder("utf-8",{fatal:true}).
decode(t);return Buffer.from(o,"utf8").equals(t)?o:null}catch{return null}}const D=n=>Buffer.from(n,"utf8").toString("base64");function M(n,e){if(n===null)return G(
e);if(w(n,e)==="one"){const{begins:t,ends:o}=v(n,e);return n.slice(0,t[0].start)+y(e)+n.slice(o[0].end).replace(/^\r?\n/,"")}return`${n}${n.endsWith("\n")?"":"\n"}\

${y(e)}`}function j(n,e){if(n===G(e))return null;if(w(n,e)!=="one")return n;const{begins:t,ends:o}=v(n,e);const r=n.slice(0,t[0].start).replace(/(\r?\n)+$/,"");
const i=n.slice(o[0].end).replace(/^(\r?\n)+/,"");const u=n.includes("\r\n")?"\r\n":"\n";if(r==="")return i;return i===""?`${r}${u}`:`${r}${u}${u}${i}`}async function Q(n,e,t,o){
const r=await l(n,e,"GET",`repos/${t}`);const i=r.kind==="ok"?a(r.value).default_branch:null;if(typeof i!=="string"||i==="")return null;const u=await l(n,e,"GET",
`repos/${t}/contents/${o.path}?ref=${encodeURIComponent(i)}`);if(u.kind==="not-found")return false;const d=u.kind==="ok"?B(a(u.value)):null;return d===null?null:
w(d,o)==="one"}const Y=p;const T={add:"Add the VibeCommit review skill",remove:"Remove the VibeCommit review skill section"};const C=n=>typeof n==="string"&&/^https:\/\/github\.com\/[^\s]+$/.
test(n)?H(n):null;async function O(n,e,t,o){let r=o;if(r===void 0){const c=await l(n,e,"GET",`repos/${t}`);const s=c.kind==="ok"?a(c.value).default_branch:null;
if(typeof s!=="string"||s==="")return"unknown";r=s}const i=t.split("/")[0];const u=await l(n,e,"GET",`repos/${t}/pulls?state=open&head=${encodeURIComponent(`${i}\
:${p}`)}`);if(u.kind!=="ok"||!Array.isArray(u.value))return u.kind==="not-found"?null:"unknown";let d=null;for(const c of u.value){const s=a(c);const m=C(s.html_url);
if(m===null)continue;if(a(s.base).ref!==r)return{url:m,way:"other",sameBase:false};const f=typeof s.title==="string"?s.title:"";d??={url:m,way:f===T.add?"add":f===
T.remove?"remove":"other",sameBase:true}}return d}async function nn(n,e,t,o,r){const i=await l(n,e,"GET",`repos/${t}`);const u=i.kind==="ok"?a(i.value).default_branch:
null;if(typeof u!=="string"||u==="")return{kind:"failed"};if(u===p)return{kind:"branch-busy"};const d=await l(n,e,"GET",`repos/${t}/contents/${o.path}?ref=${encodeURIComponent(
u)}`);if(d.kind==="failed")return{kind:"failed"};const c=d.kind==="ok"?a(d.value):null;const s=c===null?null:B(c);if(c!==null&&s===null)return{kind:"markers"};const m=c!==
null&&typeof c.sha==="string"?c.sha:null;if(s!==null&&w(s,o)==="odd")return{kind:"markers"};let f;if(r==="add"){f=M(s,o);if(f===s){const h=await O(n,e,t,u);return h!==
null&&h!=="unknown"&&h.way!=="add"?{kind:"open-other-way",url:h.url}:{kind:"unchanged"}}}else{if(s===null)return{kind:"unchanged"};f=j(s,o);if(f===s)return{kind:"\
unchanged"}}const k=await O(n,e,t,u);if(k==="unknown")return{kind:"failed"};if(k!==null&&!k.sameBase)return{kind:"branch-busy"};if(k!==null)return k.way===r?{kind:"\
open",url:k.url}:{kind:"open-other-way",url:k.url};const E=await l(n,e,"GET",`repos/${t}/git/ref/heads/${u}`);const $=E.kind==="ok"?a(a(E.value).object).sha:null;
if(typeof $!=="string")return{kind:"failed"};const x=await l(n,e,"POST",`repos/${t}/git/refs`,{ref:`refs/heads/${p}`,sha:$});if(x.kind!=="ok"){const h=await l(n,
e,"GET",`repos/${t}/compare/${encodeURIComponent(u)}...${p}`);if(h.kind!=="ok")return{kind:"failed"};const _=a(h.value).files;if(!Array.isArray(_))return{kind:"\
failed"};if(_.some(g=>a(g).filename!==o.path||a(g).previous_filename!==void 0&&a(g).previous_filename!==o.path))return{kind:"branch-busy"};if((await l(n,e,"PATC\
H",`repos/${t}/git/refs/heads/${p}`,{sha:$,force:true})).kind!=="ok")return{kind:"failed"}}const b=T[r];const I=f===null?await l(n,e,"DELETE",`repos/${t}/conten\
ts/${o.path}`,{message:b,branch:p,sha:m}):await l(n,e,"PUT",`repos/${t}/contents/${o.path}`,{message:b,branch:p,content:D(f),...m===null?{}:{sha:m}});if(I.kind!==
"ok")return{kind:"failed"};const S=await l(n,e,"POST",`repos/${t}/pulls`,{title:b,head:p,base:u,body:r==="add"?"Adds the review skill that tells a connected rev\
iew bot how to read the VibeCommit record. Nothing in it is a secret.":"Takes the VibeCommit section out of the review skill."});const A=S.kind==="ok"?C(a(S.value).
html_url):null;return A===null?{kind:"failed"}:{kind:"opened",url:A}}export{Y as SKILL_BRANCH,K as adminAccount,nn as changeSkill,Z as copilotMcpConfiguration,B as decodeFile,W as deleteSecret,D as encodeFile,N as ghAccounts,q as ghRunner,
J as ghSupport,w as markersIn,O as openSkillPullRequest,X as secretPresent,z as setSecret,Q as skillInstalled,M as withSection,j as withoutSection};
