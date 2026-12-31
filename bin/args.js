import{INGEST_TOKEN_PREFIX as v,REVIEW_TOKEN_PREFIX as E}from"./credential.js";import{isGithubLogin as p}from"./github_login.js";const L=["connect","auth","scan",
"why","read","resume","finalize","report","status","off","backfill","erase","machines","integrations"];function R(e){return e!==void 0&&L.includes(e)}const _=["\
--no-color","--help","-h"];const g={connect:[{name:"--github",value:true},{name:"--sign-in",value:false},{name:"--device",value:false},{name:"--no-backfill",value:false},
{name:"--typed",value:false},{name:"--local",value:false},{name:"--cloud",value:false},{name:"--read-old-sessions",value:false},{name:"--upload-history",value:true},
{name:"--agents",value:true},{name:"--agent",value:true,equalsOnly:true}],auth:[{name:"--github",value:true},{name:"--stdin",value:false},{name:"--paste",value:false},
{name:"--device",value:false}],scan:[{name:"--json",value:false}],why:[{name:"--json",value:false},{name:"--local",value:false}],read:[{name:"--local",value:false},
{name:"--turns",value:true},{name:"--view",value:true}],resume:[{name:"--in",value:true}],finalize:[{name:"--session",value:true},{name:"--latest",value:false},
{name:"--force",value:false}],report:[{name:"--since",value:true},{name:"--ref",value:true},{name:"--json",value:false}],status:[{name:"--json",value:false}],off:[
{name:"--local",value:false},{name:"--delete",value:false},{name:"--cancel",value:false}],backfill:[],erase:[{name:"--cancel",value:false},{name:"--local",value:false}],
machines:[],integrations:[{name:"--repo",value:true},{name:"--renew",value:false}]};const N={connect:"target",auth:"auth-check",scan:"refuse",why:"target",read:"\
target",resume:"target",finalize:"refuse",report:"refuse",status:"refuse",off:"target",backfill:"refuse",erase:"target",machines:"target",integrations:"target"};
const x=40;function F(e,a){for(const[n,t]of e.entries()){if(t===a)return e[n+1]??null;if(t.startsWith(`${a}=`))return t.slice(a.length+1)}return null}function C(e,a){
const n=t=>g[e].some(s=>s.value&&s.equalsOnly!==true&&s.name===t);return a.filter((t,s)=>!t.startsWith("-")&&!n(a[s-1]))}function O(e,a){const n=new Set;for(const t of e.
split(",").map(s=>s.trim().toLowerCase())){const s=a.filter(l=>l===t||t!==""&&l.startsWith(t));if(s.length!==1)return{unknown:t};n.add(s[0])}return{ids:[...n]}}
function G(e){if(e.length<=1)return e.join("");return`${e.slice(0,-1).join(", ")} or ${e[e.length-1]}`}function S(e,a){let n=Array.from({length:a.length+1},(t,s)=>s);
for(let t=1;t<=e.length;t+=1){const s=[t];for(let l=1;l<=a.length;l+=1){s[l]=Math.min(n[l]+1,s[l-1]+1,n[l-1]+(e[t-1]===a[l-1]?0:1))}n=s}return n[a.length]}function T(e,a){
let n=null;for(const t of[...a].sort()){const s=S(e,t);if(s<=2&&(n===null||s<n.distance))n={flag:t,distance:s}}return n?.flag??null}const y=[v,E];const A=new RegExp(
`(${y.map(e=>e.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")})[^\\s"'\`\u201C\u201D\u2018\u2019\xAB\xBB>]*`,"g");function k(e){return e.replace(A,"$1\u2026")}
const $=/^[A-Za-z0-9._/:=@+,-]+$/;function W(e){return $.test(e)&&!e.startsWith("=")&&!e.includes(v)}function b(e,a){const n=["vibecommit",e,...a];return n.every(
W)?n.join(" "):null}function q(e,a,n){const t=b(e,a);return t===null?n:k(t)}function f(e){const a=k(e);const n=a.indexOf("=");const t=n>=0?`${a.slice(0,n)}=\u2026`:
a;return t.length>x?`${t.slice(0,x-1)}\u2026`:t}function I(e,a,n){const t=g[e];const s=[...g.connect.map(l=>l.name).filter(l=>l!=="--agent"),"--help"];for(let l=0;l<
a.length;l+=1){const r=a[l];if(_.includes(r))continue;if(!r.startsWith("-")){if(N[e]!=="refuse")continue;return{kind:"unrecognized",shown:f(r),index:l,suggestion:null,
accepted:null}}const i=r.indexOf("=");const o=i>=0?r.slice(0,i):r;const m=t.find(u=>u.name===o);if(m===void 0){const u=e==="connect"?T(o,s):null;return{kind:"un\
recognized",shown:f(r),index:l,suggestion:u,accepted:null}}if(!m.value){if(i>=0)return{kind:"unrecognized",shown:f(r),index:l,suggestion:null,accepted:null};continue}
if(o==="--agents"){const u=i>=0?r.slice(i+1):a[l+1]??"";if(u===""||u.startsWith("-"))return{kind:"needs-value",shown:o};const c=O(u,n);const d=i>=0?l:l+1;if("un\
known"in c)return{kind:"unrecognized",shown:f(c.unknown),index:d,suggestion:null,accepted:n};l=d;continue}if(i>=0){const u=r.slice(i+1);if(u===""||o==="--github"&&
!p(u))return{kind:"needs-value",shown:o};if(o==="--agent"){if(n.includes(u))continue;const c=n.filter(w=>w.startsWith(u));const d=c.length===1?`--agent=${c[0]}`:
null;return{kind:"unrecognized",shown:f(r),index:l,suggestion:d,accepted:n}}continue}if(m.equalsOnly===true)return{kind:"needs-value",shown:o};const h=a[l+1];if(h===
void 0||h.startsWith("-")||o==="--github"&&!p(h))return{kind:"needs-value",shown:o};l+=1}return null}export{L as CHECKED_VERBS,g as FLAG_TABLE,_ as GLOBAL_FLAGS,N as POSITIONALS,x as SHOWN_LENGTH,O as agentsNamed,C as bareTokens,I as checkArgs,F as flagValue,R as isCheckedVerb,
W as isShellSafeToken,T as nearestFlag,G as orList,k as redactCredential,q as rerunLine,f as shownToken,b as typedLine};
