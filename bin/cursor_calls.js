import{createHash as C,randomBytes as $}from"node:crypto";import{existsSync as E,mkdirSync as m,readdirSync as p,readFileSync as j,statSync as h,unlinkSync as y,
utimesSync as N,writeFileSync as T}from"node:fs";import{join as f}from"node:path";import{cursorCallsDir as _,cursorMainDir as S}from"./paths.js";const b=2*6e4;const k=24*
60*6e4;const I=180*24*60*6e4;const D=/^\d{4}\.\d{2}\.\d{2}-[0-9a-f]{7,12}$/;const M=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;const O="n\
one";const H=t=>typeof t==="object"&&t!==null&&!Array.isArray(t);function J(t){const{cursor_version:n,conversation_id:r}=t;return typeof n==="string"&&D.test(n)&&
typeof r==="string"&&M.test(r)?r:null}const v=(t,n)=>H(n)?Object.fromEntries(Object.entries(n).sort(([r],[e])=>r<e?-1:1)):n;const x=(t,n)=>C("sha256").update(`${t}\

${JSON.stringify(n,v)}`).digest("hex");function K(t,n,r,e,u,s){const c=_(t);m(c,{recursive:true,mode:448});g(c,s-k);A(f(c,`${x(e,u)}.${n??O}.${$(4).toString("he\
x")}`),(r??[]).join(" "),s)}function L(t,n,r,e,u){if(n<=1)return null;const s=_(t);const c=`${x(r,e)}.`;try{const l=p(s).filter(o=>o.startsWith(c)).map(o=>{const a=f(
s,o);const d=j(a,"utf8");return{path:a,above:d,chat:d===""?O:o.split(".")[1],atMs:h(a).mtimeMs}}).filter(({above:o})=>o===""||o.split(" ").includes(String(n))).
sort((o,a)=>a.atMs-o.atMs);const[i]=l;if(i===void 0||l.some(o=>o.chat!==i.chat)||u-i.atMs>b)return null;y(i.path);return i.chat!==void 0&&M.test(i.chat)?i.chat:
null}catch{return null}}function P(t,n,r){const e=S(t);m(e,{recursive:true,mode:448});g(e,r-I);A(f(e,n),"",r)}const R=(t,n)=>E(f(S(t),n));function A(t,n,r){T(t,
n,{mode:384});N(t,r/1e3,r/1e3)}function g(t,n){for(const r of p(t)){try{const e=f(t,r);if(h(e).mtimeMs<n)y(e)}catch{}}}export{k as NOTE_KEPT_MS,b as NOTE_MAX_AGE_MS,J as cliChatOf,R as isMainChat,K as noteCall,P as signMainChat,L as takeCaller};
