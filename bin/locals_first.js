import{existsSync as x,readdirSync as p,readFileSync as z,statSync as A}from"node:fs";import{basename as N,join as i}from"node:path";import{changeErased as $,deletedPath as j,
readErased as h}from"./erased_list.js";import{movedUpto as C}from"./history_state.js";import{deleteDue as b,looksAtLocal as G,machineDir as f,switchesToCloud as J,
wasLocalOnce as O}from"./mode.js";import{sessionFileStem as u,targetsDirIn as P}from"./paths.js";import{fileState as w,loadSessionState as D,readStateAt as d}from"./state.js";
function F(t,n){const s=i(f(t),"local","state","sessions");const r=`${u(n)}.json`;try{const e=p(s).map(o=>i(s,o,r)).filter(o=>x(o));if(e.length===0)return null;
const a={main:0};for(const{files:o}of e.map(d)){for(const[l,{sentOffset:c}]of Object.entries(o))a[l]=Math.max(a[l]??0,c)}return a}catch{return null}}const g=(t,n)=>F(
t,n)?.main??null;function T(t,n){for(const s of[i(f(t),"local","state"),i(f(t),"state")]){try{const{transcriptPath:r}=JSON.parse(z(i(P(s),`${u(n)}.targets`),"ut\
f8"));if(typeof r==="string")return A(r).size}catch{}}return null}function W(t,n){const[s,r]=[`${u(n)}.json`,f(t)];const e=i(r,"local","state","sessions");try{const a=T(
t,n)??Infinity;const o=p(e).filter(c=>x(i(e,c,s)));const l=c=>{const S=d(i(r,"state","sessions",c,s)).files;const L=Object.entries(d(i(e,c,s)).files);return L.length>
0&&(S.main?.sentOffset??0)<=a&&L.every(([M,{sentOffset:E}])=>(S[M]?.sentOffset??0)>=E)};return o.length>0&&(o.every(l)||C(t,n,g(t,n)??Infinity,a)>=o.length)}catch{
return false}}function Y(t){const n=i(f(t),"local","state","sessions");const s=new Map;try{for(const r of p(n,{withFileTypes:true}).filter(e=>e.isDirectory()).flatMap(
({name:e})=>p(i(n,e)).map(a=>i(n,e,a)))){if(r.endsWith(".json")){for(const e of Object.keys(d(r).files))if(e.startsWith("agent-"))s.set(e.slice("agent-".length),
N(r,".json"))}}}catch{}return s}const y=(t,n)=>g(t,n)!==null;const R=(t,n)=>x(i(f(t),"local","history"))&&b(t)===null&&y(t,n);function m(t,n){if(!O(t))return false;
const s=h(t,j(t));return s==="unreadable"||s.has(u(n))||b(t)!==null&&y(t,n)&&!W(t,n)}function Z(t,n){if(m(t,n))$(t,{remove:[u(n)]},j(t))}const _=(t,n)=>y(t,n)||
m(t,n);const k=(t,n)=>G(t)||O(t)&&!(n>=(J(t).at(-1)??Infinity));function tt(t,n,s){const r=F(t,n.sessionId);if(r===null)return false;const e=D(t,n);return Object.
entries(r).some(([a,o])=>{const{sentOffset:l}=w(e,a);if(a==="main")return l===0||l<o&&s>=o;return l<o})}const v=new Map;const I=(t,{repoKey:n,sessionId:s})=>JSON.
stringify([t,n,s]);const nt=(t,n,s=null)=>void v.set(I(t,n),s);function U(t,n){const{sentOffset:s}=w(D(t,n),"main");return R(t,n.sessionId)&&(s===0||s<(g(t,n.sessionId)??
0))}function st(t,n,s,r){if(!O(t))return false;const e=v.get(I(t,n));if(e===null)return false;if(e!==void 0)return r>(s==="main"?e.main:e.sub?.[s]??0);return U(
t,n)||m(t,n.sessionId)}export{U as hasMoreInLocal,tt as hasRestInLocal,W as isAllInCloud,m as isDeletedFromLocal,_ as isFromLocal,R as isLocals,k as isOlder,nt as letSessionGo,g as localEnd,
Y as subagentsInLocal,Z as takeOffDeleted,st as waitsForLocal,y as wasLocals};
