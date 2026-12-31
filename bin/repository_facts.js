import{spawnSync as P}from"node:child_process";import{createHash as U}from"node:crypto";import{appendFileSync as W,mkdirSync as R,readdirSync as $,readFileSync as v}from"node:fs";
import{dirname as B,join as M}from"node:path";import{gitEnv as K}from"./git_env.js";import{modeAt as L}from"./mode.js";import{ingestUrl as D}from"./post.js";import{
repoKeyDigest as G,stateDir as X}from"./paths.js";const y=/^[0-9a-f]{40}$/;const q=3e4;const J=16*1024*1024;const j=90*86400;const Q=120;const z=40;const F=5e3;
function b(t,e,r){const o=P("git",["-C",t,...e],{env:K(),timeout:q,maxBuffer:J,stdio:["pipe","pipe","ignore"],...r===void 0?{}:{input:r}});return o.status===0&&
o.error===void 0?o.stdout:null}const x=t=>(t?.toString("utf8")??"").split("\n").filter(e=>e!=="");function k(t,e,r){const o=b(t,["diff-tree","-p","--full-index",
"--no-color","--no-ext-diff","--no-textconv",e,r]);if(o===null||o.length===0)return null;const i=b(t,["patch-id","--verbatim"],o)?.toString("utf8").split(/\s/)[0]??
"";const c=[...o.toString("latin1").matchAll(/^index [0-9a-f]{40}\.\.([0-9a-f]{40}).*\nBinary files (.*) differ$/gm)].map(a=>`${a[1]} ${a[2]}`);if(c.length===0)
return y.test(i)?i:null;return U("sha1").update([i,...c.sort()].join("\n")).digest("hex")}const O=(t,{sha:e,parents:r})=>r.length===1?k(t,r[0],e):null;const T="\
--format=%H%x00%P%x00%T%x00%ct%x00%at%x00%cn%x00%ce";function C(t){return x(t).flatMap(e=>{const[r="",o="",i="",c="",a="",f="",p=""]=e.split("\0");if(!y.test(r)||
!y.test(i))return[];return[{sha:r,parents:o.split(" ").filter(m=>y.test(m)),tree:i,committed_s:Number(c),written_s:Number(a),on_github:f==="GitHub"&&p==="norepl\
y@github.com"}]})}function V(t){if(/^commit \(amend\)/.test(t))return"amend";if(/^(commit \(merge\)|merge )/.test(t))return"merge";if(/^(commit \(cherry-pick\)|cherry-pick)/.
test(t))return"cherry-pick";if(/^(rebase|pull\b.*\((pick|reword|edit|squash|fixup|finish|continue)\))/.test(t))return"rebase";if(/^(revert|commit \(revert\))/.test(
t))return"revert";return/^commit( \(initial\))?:/.test(t)?"commit":"other"}function Y(t){try{return $(t,{withFileTypes:true,recursive:true}).flatMap(e=>e.isFile()?
[M(e.parentPath,e.name)]:[])}catch{return[]}}function Z(t){const e=M(t,"worktrees");let r=[];try{r=$(e)}catch{}const o=[M(t,"logs","HEAD"),...Y(M(t,"logs","refs",
"heads")),...r.map(a=>M(e,a,"logs","HEAD"))];const i=new Map;let c=false;for(const a of o){let f;try{f=v(a,"utf8")}catch{continue}for(const p of f.split("\n")){
const m=/^[0-9a-f]{40} ([0-9a-f]{40}) .*> (\d+) [+-]\d{4}\t(.*)$/.exec(p);if(m===null)continue;c=true;const g={sha:m[1],at_s:Number(m[2]),kind:V(m[3])};i.set(`${g.
sha} ${g.at_s} ${g.kind}`,g)}}return c?[...i.values()]:null}function tt(t,e){if(e.length===0)return[];const r=Math.min(...e.map(({committed_s:i})=>i))-j;const o=b(
t,["-c","core.quotePath=true","log","--all","--reflog","--name-only","--no-renames",`--since=@${r}`,`--format=%x01${T.slice("--format=".length)}`]);return(o?.toString(
"utf8")??"").split("").flatMap(i=>{const[c="",...a]=i.split("\n");return C(Buffer.from(c)).flatMap(f=>f.on_github?[]:[{...f,files:a.filter(p=>p!=="")}])})}const N=(t,e,r)=>x(
b(t,["-c","core.quotePath=true","diff-tree","-r","--name-only","--no-renames",e,r])).join("\n");const E=(t,e,r)=>b(t,["merge-base","--is-ancestor",e,r])!==null;
function et(t,e,r){const o=e.parents[0];if(e.parents.length!==1||o===void 0)return null;const i=k(t,o,e.sha);const c=N(t,o,e.sha);if(i===null||c==="")return null;
const[a]=c.split("\n");const f=r.filter(({committed_s:n})=>n<=e.committed_s+Q&&n>=e.committed_s-j);const p=new Map(f.map(n=>[n.sha,n]));const m=f.filter(n=>n.files.
includes(a)).sort((n,u)=>u.committed_s-n.committed_s);const g=[...new Set([...f.filter(({tree:n})=>n===e.tree).map(({sha:n})=>n),...m.map(({sha:n})=>n).slice(0,
z)])];const _=[];for(const n of g){const u=p.get(n);const d=b(t,["merge-base",o,n])?.toString("utf8").trim()??"";if(!y.test(d)||d===n)continue;const h=N(t,d,n)===
c&&k(t,d,n)===i;if(!h&&(u.files.join("\n")!==c||O(t,u)!==i))continue;const w=h?x(b(t,["rev-list","--reverse","--topo-order",`--max-count=${F+1}`,`${d}..${n}`])):
[n];if(w.length>F)return null;if(w.at(-1)===n)_.push({tip:u,sources:w,how:h?"squash":"rebase"})}const l=[];for(const n of _.sort((u,d)=>d.tip.committed_s-u.tip.
committed_s||Number(d.how==="squash")-Number(u.how==="squash"))){if(!l.some(({tip:u})=>u.written_s===n.tip.written_s||E(t,n.tip.sha,u.sha)||E(t,u.sha,n.tip.sha)))
l.push(n)}return l.length===1?{sha:e.sha,sources:l[0].sources,how:l[0].how}:null}function nt(t,e,r=new Set,o=Infinity){const i=s=>s.length===0?[]:C(b(t,["log","\
--no-walk=unsorted","--stdin",T],`${s.join("\n")}
`));const c=new Set(x(b(t,["cat-file","--batch-check=%(objectname) %(objecttype)"],`${e.join("\n")}
`)).flatMap(s=>s.endsWith(" commit")?[s.split(" ")[0]]:[]));const a=i([...c]);const f=a.filter(({on_github:s,parents:S})=>s&&S.length===1).slice(0,o);const p=new Set(
f.map(({sha:s})=>s));const m=a.filter(({sha:s,on_github:S,parents:H})=>!S||H.length!==1||p.has(s));const g=tt(t,f);const _=f.flatMap(s=>et(t,s,g)??[]);const l=new Set(
m.map(({sha:s})=>s));const n=[...m,...i([...new Set(_.flatMap(({sources:s})=>s))].filter(s=>!l.has(s)))];const u=Z(t);const d=new Set(n.map(({sha:s})=>s));const h=(u??
[]).filter(({sha:s})=>d.has(s));const w=new Set(h.filter(({kind:s})=>s==="rebase"||s==="cherry-pick").map(({sha:s})=>s));return{facts:{has_reflog:u!==null,commits:n.
map(({written_s:s,...S})=>({...S,patch_id:w.has(S.sha)||r.has(S.sha)?O(t,S):null})),moves:h,same_change:_},later:a.flatMap(({sha:s})=>m.some(S=>S.sha===s)?[]:[s])}}
function gt(t,e){if(e.length===0)return{fits:new Set,ambiguous:[]};const r=x(b(t,["-c","core.disambiguate=commit","cat-file","--batch-check=%(objectname) %(obje\
cttype)"],`${e.join("\n")}
`));return{fits:new Set(r.flatMap(o=>o.endsWith(" commit")?[o.split(" ")[0]]:[])),ambiguous:r.flatMap(o=>o.endsWith(" ambiguous")?[o.split(" ")[0]]:[])}}const st="\
/local/v1/repository-facts";const I=1e3;const ot=6e4;const rt=864e5;const A=(t,e)=>M(X(t),"facts-told",`${G(e)}.txt`);function it(t,e,r){try{return new Set(v(A(
t,e),"utf8").split("\n").flatMap(o=>{const[i="",c]=o.split(" ");return y.test(i)&&(c===void 0||Number(c)>r)?[i]:[]}))}catch{return new Set}}async function wt(t){
const{home:e,env:r,repo:o,commonDir:i,nowMs:c}=t;const a=D(r);if(a===null||L(e)!=="local")return null;const f=it(e,i,c);const p=[...new Set(t.shas)].filter(l=>y.
test(l)&&(t.fits?.has(l)===true||!f.has(l)));const m=t.ambiguous??[];const g=[];const _=[];for(let l=0;l===0?p.length+m.length>0:l<p.length;l+=I){const{facts:n,
later:u}=nt(i,p.slice(l,l+I),t.fits,t.mergesAtMost);_.push(...u);try{const h=await fetch(new URL(st,a),{method:"POST",headers:{"content-type":"application/json",
accept:"application/json"},body:JSON.stringify({schema:1,repo:o,...n,ambiguous:l===0?m:[]}),signal:AbortSignal.timeout(ot)});if(h.status!==200)return null;const w=await h.
json();if(Array.isArray(w.links))g.push(...w.links)}catch{return null}const d=new Set(n.same_change.map(({sha:h})=>h));ct(e,i,n.commits.map(({sha:h,on_github:w,
parents:s})=>w&&s.length===1&&!d.has(h)?`${h} ${c+rt}`:h))}return{links:g,later:_}}function ct(t,e,r){try{R(B(A(t,e)),{recursive:true,mode:448});W(A(t,e),r.map(
o=>`${o}
`).join(""),{mode:384})}catch{}}export{gt as findCommits,Z as readMoves,nt as repositoryFacts,wt as tellFacts};
