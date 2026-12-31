import{capInferred as k,capSpool as v,capSuccessors as C,readInferred as A,readRewrites as M,readSpool as P}from"./spool.js";function R(e,r){if(r===void 0)return e;
const n=e.findIndex(c=>c.observedAt!==void 0&&c.observedAt>r);return n===-1?e:e.slice(0,n)}function h(e,r){let n=e;return r.map(c=>{const s=Math.min(n,c);n-=s;return s})}
function _(e,r,n,c,s,w){const o=[n,...c.filter(t=>t!==n)];const f=t=>({repoKey:t,sessionId:r});const d=o.map(t=>R(P(e,f(t)),s));const a=v(d.flat(),w);const g=h(
a.count,d.map(t=>t.length));const p=o.map(t=>M(e,f(t)));const m=C(p.flat());const L=h(m.count,p.map(t=>t.length));const l=o.map(t=>A(e,f(t)));const x=k(l.flat());
let I=null;const i=x.groups[0];if(i!==void 0){const t=o.findIndex((u,b)=>l[b].some(S=>S.successor===i.successor&&S.patchId===i.patchId));I={repoKey:o[Math.max(0,
t)],group:i}}return{commits:a,rewrites:m,inferred:x,sources:{commits:o.map((t,u)=>({repoKey:t,count:g[u]})).filter(t=>t.count>0),rewrites:o.map((t,u)=>({repoKey:t,
count:L[u]})).filter(t=>t.count>0),inferred:I}}}export{R as pinnedPrefix,_ as readSpoolUnion};
