import{appendFileSync as p,mkdirSync as y,readFileSync as u,statSync as d}from"node:fs";import{dirname as g}from"node:path";import{writeFileAtomic as S}from"./atomic_write.js";
const f=7*24*36e5;const b=64*1024;const s=t=>typeof t==="number"&&Number.isSafeInteger(t)&&t>0;const a=t=>typeof t==="number"&&Number.isFinite(t);function l(t,i){
const r=[];for(const o of t.split("\n")){if(o.trim()==="")continue;try{const n=JSON.parse(o);if(n===null||typeof n!=="object"||Array.isArray(n))continue;if(typeof n.
r==="string"&&i.reasons.has(n.r)&&s(n.n)&&a(n.at)){r.push({r:n.r,n:n.n,at:n.at});continue}const e=i.legacy?.(n);if(e!==void 0&&e!==null)r.push(...e.filter(c=>s(
c.n)&&a(c.at)))}catch{}}return r}function m(t,i){if(t.length===0)return[];const r=[...t].sort((n,e)=>e.at-n.at);if(i-r[0].at>f)return[];const o=[r[0]];for(let n=1;n<
r.length;n+=1){if(r[n-1].at-r[n].at>f)break;o.push(r[n])}return o}function N(t,i,r,o){try{const n=r.filter(e=>s(e.n)&&i.reasons.has(e.r)).map(e=>`${JSON.stringify(
{r:e.r,n:e.n,at:o})}
`);if(n.length===0)return;y(g(t),{recursive:true,mode:448});p(t,n.join(""),{mode:384});h(t,i,o)}catch{}}function h(t,i,r){try{if(d(t).size<=b)return;const o=m(l(
u(t,"utf8"),i),r).reverse();S(t,o.map(n=>`${JSON.stringify(n)}
`).join(""),384)}catch{}}function F(t,i,r){try{const o=m(l(u(t,"utf8"),i),r);if(o.length===0)return null;const n={};for(const e of i.reasons)n[e]=0;for(const e of o)
n[e.r]+=e.n;return n}catch{return null}}export{f as TALLY_TTL_MS,N as appendEvents,m as currentRun,l as parseEvents,F as sumRun};
