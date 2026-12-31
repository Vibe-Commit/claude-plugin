import{commitsOfOff as z}from"./off_parts.js";import{capInferred as A,capSpool as M,capSuccessors as P,forgetCommits as R,readInferred as U,readRewrites as j,readSpool as q}from"./spool.js";
function B(e,o){if(o===void 0)return e;const n=e.findIndex(s=>s.observedAt!==void 0&&s.observedAt>o);return n===-1?e:e.slice(0,n)}function I(e,o){let n=e;return o.
map(s=>{const a=Math.min(n,s);n-=a;return a})}function F(e,o,n,s,{env:a,repoSlug:b,transcriptPath:v},C,L){const r=[n,...s.filter(t=>t!==n)];const m=t=>({repoKey:t,
sessionId:o});const l=()=>r.map(t=>B(q(e,m(t)),C));let p=l();try{const t=p.flat();const c=t.length===0?()=>false:z(e,a,{sessionId:o,repoKey:n,repoSlug:b},v);const f=new Set(
t.filter(c).map(({sha:i})=>i));if(f.size>0){R(e,o,[...f]);p=l().map(i=>i.map(d=>f.has(d.sha)?{...d,attribution:"env_session_unmatched"}:d))}}catch{}const h=M(p.
flat(),L);const _=I(h.count,p.map(t=>t.length));const w=r.map(t=>j(e,m(t)));const x=P(w.flat());const k=I(x.count,w.map(t=>t.length));const S=r.map(t=>U(e,m(t)));
const g=A(S.flat());let O=null;const u=g.groups[0];if(u!==void 0){const t=r.findIndex((c,f)=>S[f].some(i=>i.successor===u.successor&&i.patchId===u.patchId));O={
repoKey:r[Math.max(0,t)],group:u}}return{commits:h,rewrites:x,inferred:g,sources:{commits:r.map((t,c)=>({repoKey:t,count:_[c]})).filter(t=>t.count>0),rewrites:r.
map((t,c)=>({repoKey:t,count:k[c]})).filter(t=>t.count>0),inferred:O}}}export{B as pinnedPrefix,F as readSpoolUnion};
