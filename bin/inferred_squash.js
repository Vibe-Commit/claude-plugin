import{gitPatchId as E,gitProbe as h,gitRangePatchId as S}from"./git.js";const x=64;const g=/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;const k=/^[0-9a-f]{40}$/;const t={
pairs:[],skipped:null};function F(e,i,n){const c=h(e,["log","--no-show-signature","-g","--no-abbrev","--format=%H%x09%gs","-n",String(n),`refs/heads/${i}`,"--"]);
if(c===null)return null;const u=[];for(const o of c.split("\n")){if(o==="")continue;const l=o.indexOf("	");const r=l<0?"":o.slice(0,l);if(!g.test(r))return null;
u.push({sha:r,subject:o.slice(l+1)})}return u}function j(e,i){try{return O(e,i)}catch{return t}}function O(e,i){const n=i.sha;if(i.branch===null||!g.test(n))return t;
const c=F(e,i.branch,3);if(c===null||c.length<3)return t;const[u,o,l]=c;if(u.sha!==n||!u.subject.startsWith("commit: "))return t;if(!/^reset: moving to \S/.test(
o.subject))return t;const r=o.sha;const f=l.sha;if(r===f)return t;if(h(e,["merge-base","--is-ancestor",r,f])===null)return t;const b=h(e,["rev-list","--parents",
"-n","1",n]);if(b===null)return t;const m=b.trim().split(/\s+/);if(m.length!==2||m[0]!==n||m[1]!==r)return t;const v=h(e,["rev-parse",`${n}^{tree}`,`${f}^{tree}`]);
if(v===null)return t;const[$,y]=v.trim().split("\n");if(!g.test($??"")||$!==y)return t;const a=S(e,r,f);const d=E(e,n);if(a===null||d===null||a!==d||!g.test(a))
return t;const I=h(e,["rev-list",`--max-count=${x+1}`,`${r}..${f}`]);if(I===null)return t;const p=I.split("\n").filter(s=>s!=="");if(p.length===0||!p.every(s=>g.
test(s)&&s!==n))return t;if(![n,r,a,...p].every(s=>k.test(s)))return{pairs:[],skipped:"sha256"};if(p.length>x)return{pairs:[],skipped:"oversize"};return{pairs:p.
map(s=>({ancestor:s,successor:n,patchId:a})),skipped:null}}export{x as MAX_INFERRED_COMMITS,j as detectSquash};
