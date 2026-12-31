import{existsSync as m,mkdirSync as k,readFileSync as A,realpathSync as C,rmSync as y}from"node:fs";import{basename as F,delimiter as I,dirname as f,join as i,sep as h}from"node:path";
import{DIALECTS as M}from"./agents/registry.js";import{writeFileAtomic as _}from"./atomic_write.js";import{toolFiles as v}from"./history_tools.js";import{claudeSettingsPath as w,
stateDir as b}from"./paths.js";const j="@vibe-commit/capture";const u=t=>{try{return JSON.parse(A(t,"utf8"))}catch{return null}};const s=t=>t!==null&&typeof t===
"object"&&!Array.isArray(t)?t:{};function g(t){try{const n=C(t);const e=f(f(n));if(F(n)!=="index.js")return null;return s(u(i(e,"package.json"))).name===j||m(i(
e,"capture-bundle.json"))?n:null}catch{return null}}const S=t=>m(t)&&!m(i(f(t),"mode.js"));function T({env:t}){return(t.PATH??"").split(I).flatMap(n=>n===""?[]:
g(i(n,"vibecommit"))??[])}function E({home:t,env:n}){const e=w(t,n);const o=s(s(u(e)).enabledPlugins);const r=s(s(u(i(f(e),"plugins","installed_plugins.json"))).
plugins);return Object.entries(r).flatMap(([l,c])=>!l.startsWith("vibecommit@")||o[l]===false||!Array.isArray(c)?[]:c.flatMap(d=>{const a=s(d).installPath;const x=typeof a===
"string"?g(i(a,"bin","index.js")):null;return x===null?[]:[{id:l,path:x}]}))}const J=1024;function L(t){let n;try{n=A(t,"utf8")}catch{return[]}const e=[];for(const{
index:o,0:r}of n.matchAll(/\/index\.js|\/vibecommit(?=["'\\\s])/g)){const l=o+r.length;const c=n.slice(Math.max(n.lastIndexOf("\n",o)+1,o-J),l);for(const{index:d}of c.
matchAll(/(?<=^|[\s"'`=(])\//g)){const a=g(c.slice(d));if(a===null)continue;e.push(a);break}}return e}const N=t=>[...M.map(n=>n.hookConfig.path(t.home,t.env)),...v(
t)].flatMap(L);const O=t=>/^[\w@%+=:,./-]+$/.test(t)?t:`'${t.replace(/'/g,"'\\''")}'`;function P(t){const n=t.split(h);const e=n.indexOf("_npx");if(e>=0)return`\
rm -rf ${O(n.slice(0,e+2).join(h))}`;const o=n.lastIndexOf("node_modules");if(o<0)return null;const r=n[o-1]==="lib";return`npm install ${r?"-g ":""}--prefix ${O(
n.slice(0,r?o-1:o).join(h))} ${j}@latest`}function $(t){const n=[...E(t).map(({id:e,path:o})=>({path:o,found:"plugin",fix:`claude plugin update ${e}`})),...T(t).
map(e=>({path:e,found:"path",fix:P(e)})),...N(t).map(e=>({path:e,found:"agent",fix:P(e)}))];return n.filter((e,o)=>S(e.path)&&n.findIndex(r=>r.path===e.path)===
o)}const p=t=>i(b(t),"old-copies.json");function z(t){const n=$(t);if(n.length===0)y(p(t.home),{force:true});else{k(b(t.home),{recursive:true,mode:448});_(p(t.home),
`${JSON.stringify({v:1,copies:n})}
`,384)}return n}function B(t){const n=s(u(p(t.home))).copies;if(!Array.isArray(n))return[];const e=new Set($(t).map(({path:r})=>r));const o=n.filter(r=>r.found===
"path"?S(r.path):e.has(r.path));if(o.length===0)y(p(t.home),{force:true});return o}export{g as clientAt,$ as findOldCopies,E as inPlugin,z as lookForOldCopies,B as oldCopiesLeft};
