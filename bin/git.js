import{execFileSync as p}from"node:child_process";import{createHash as R}from"node:crypto";import{closeSync as C,existsSync as I,openSync as L,readSync as N}from"node:fs";
import{dirname as G,isAbsolute as z,join as D,resolve as b}from"node:path";import{gitEnv as m,withoutFilters as M}from"./git_env.js";import{startsNothingThatConnects as H}from"./mode.js";
import{spawnTimeoutMs as g}from"./spawn_budget.js";const c=5e3;const Z=2e3;const S=new Set(["github.com","ssh.github.com"]);const A=/^[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$/;
const k=/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;const U=/^[A-Za-z0-9._-]+$/;function P(e,t=false,n=c){const r=v(e,t,n);const o=r===null?null:E(r);return o??
y(e)}function F(e){const t=g(c);if(t===null)return null;let n;try{const l=p("git",["-C",e,"remote","get-url","origin"],{encoding:"utf8",stdio:["ignore","pipe","\
ignore"],timeout:t,env:m()}).trim();n=l===""?null:l}catch(l){if(l.status===2)n=null;else return null}let r=false;const o=n===null?null:E(n,()=>r=true);if(r)return null;
return o??y(e)}function lt(e){let t=false;let n=null;return()=>{if(!t){n=F(e);t=true}return n}}function ut(e,t=c){let n;return()=>n??=P(e,false,t)}function st(e){
const t=v(e);return t===null?null:E(t)}function it(e){const t=(i(e,["worktree","list","--porcelain"])??"").split("\n").flatMap(r=>r.startsWith("worktree ")?[r.slice(
9)]:[]);const n=(i(e,["config","--get","core.worktree"])??"").trim();return[...new Set([G(e),...t,...n===""?[]:[b(e,n)]])].map(y)}class _ extends Error{}function $(e,t){
const n=e?.status;if(t&&n!==2&&n!==128)throw new _;return null}function ct(e){try{return e()}catch(t){if(t instanceof _)return"silent";throw t}}function v(e,t=false,n=c){
const r=g(n);if(r===null)return $(null,t);try{const o=p("git",["-C",e,"remote","get-url","origin"],{encoding:"utf8",stdio:["ignore","pipe","ignore"],timeout:r,env:m()});
const l=o.trim();return l===""?null:l}catch(o){return $(o,t)}}function i(e,t,n,r=false,o=[],l=c){const s=g(l);if(s===null)return $(null,r);try{return p("git",["\
-C",e,...t],{encoding:"utf8",stdio:["ignore","pipe","ignore"],timeout:s,killSignal:"SIGKILL",env:m(n,o)})}catch(u){return $(u,r)}}function q(e){const t=["config",
"-z","--name-only","--get-regexp","^filter\\..*\\.(clean|smudge|process|required)$"];return i(e,t)??(w(e,t)===1?"":null)}function ft(e,t){const n=H()?q(e):"";if(n===
null)return null;return i(e,["--literal-pathspecs","diff","--no-color","--no-ext-diff","--no-textconv","-U0","HEAD","--",t],void 0,false,M(n))}const at=(e,t)=>i(
e,t,void 0,true);function pt(e,t=(n,r)=>i(n,r)){const n=t(e,["rev-parse","--git-path","rebase-merge","--git-path","rebase-apply"]);if(n===null)return false;return n.
split("\n").map(r=>r.trim()).filter(r=>r!=="").some(r=>I(z(r)?r:D(e,r)))}function w(e,t){const n=g(c);if(n===null)return null;try{p("git",["-C",e,...t],{stdio:[
"ignore","ignore","ignore"],timeout:n,env:m()});return 0}catch(r){const o=r;return o.status===1&&(o.signal??null)===null?1:null}}function B(e,t){const n=w(e,["r\
ev-parse","--verify","--quiet",`${t}^{commit}`]);return n===0?true:n===1?false:null}function gt(e){const t=i(e,["rev-parse","--is-shallow-repository"]);return t===
null||t.trim()!=="false"}function ht(e,t,n){const r=w(e,["merge-base","--is-ancestor",t,n]);if(r===0)return true;if(B(e,n)!==true)return null;const o=w(e,["cat-\
file","-e",t]);if(o===1)return"absent";if(o===null)return null;return r===1?false:null}function mt(e,t){const n=i(e,["diff-tree","-p","--root","--no-color","--n\
o-ext-diff",t],{GIT_NO_LAZY_FETCH:"1"});return T(e,n)}function dt(e,t,n){const r=i(e,["diff-tree","-p","--no-color","--no-ext-diff",t,n],{GIT_NO_LAZY_FETCH:"1"});
return T(e,r)}function T(e,t){if(t===null||t.trim()==="")return null;const n=g(c);if(n===null)return null;let r;try{r=p("git",["-C",e,"patch-id","--stable"],{input:t,
encoding:"utf8",stdio:["pipe","pipe","ignore"],timeout:n,env:m()})}catch{return null}const o=r.trim().split(/\s+/)[0]??"";return/^[0-9a-f]{40}$|^[0-9a-f]{64}$/.
test(o)?o:null}const W=/^[0-9a-f]{40}$|^[0-9a-f]{64}$/;function xt(e,t=c){const n=i(e,["rev-parse","HEAD","--abbrev-ref","HEAD"],void 0,false,[],t);if(n===null)
return null;const r=n.trim().split("\n");if(r.length<2)return null;const o=r[0].trim();if(!W.test(o))return null;const l=r[1].trim();return{sha:o,branch:l===""||
l==="HEAD"?null:l}}function St(e){const t=i(e,["symbolic-ref","-q","--short","HEAD"]);if(t===null)return null;const n=t.trim();return n===""||n==="HEAD"?null:n}
function E(e,t){const n=e.trim();if(n==="")return null;const r=n.includes("://")?Y(n):j(n);if(r===null)return null;const o=r.path.replace(/\.git$/,"").split("/").
filter(f=>f!=="");if(o.length!==2)return null;const[l,s]=o;if(!k.test(l))return null;if(!U.test(s)||s==="."||s==="..")return null;if(H()&&r.ssh&&!S.has(r.host.toLowerCase())){
const f=`local:${r.host.toLowerCase()}/${l}/${s}`;return A.test(r.host)&&f.length<=O?f:null}const u=X(r,t).toLowerCase();if(!S.has(u)&&!A.test(u))return null;const h=S.
has(u)?`${l}/${s}`:`${u}/${l}/${s}`;return h.length<=O?h:null}const O=256;function X(e,t){const{host:n,ssh:r}=e;if(!r)return n;if(S.has(n.toLowerCase()))return n;
if(!A.test(n))return n;const o=g(Z);if(o===null){t?.();return n}let l;try{l=p("ssh",["-G","--",n],{encoding:"utf8",stdio:["ignore","pipe","ignore"],timeout:o})}catch{
t?.();return n}for(const s of l.split("\n")){const u=/^hostname[ \t]+(\S+)[ \t]*$/.exec(s);if(u!==null){if(A.test(u[1]))return u[1];t?.();return n}}t?.();return n}
function Y(e){let t;try{t=new URL(e)}catch{return null}if(!["https:","http:","ssh:","git:"].includes(t.protocol))return null;return{host:t.hostname,path:t.pathname,
ssh:t.protocol==="ssh:"}}function j(e){const t=/^(?:[^@/]+@)?([^@/:]+):(.+)$/.exec(e);if(t===null)return null;const[,n,r]=t;return{host:n,path:r,ssh:true}}function y(e){
return`local:${R("sha256").update(e).digest("hex").slice(0,12)}`}const K=64*1024;function At(e,t=i){const n=t(e,["rev-parse","--git-path","logs/HEAD"]);if(n===null||
n.trim()==="")return null;const r=b(e,n.trim());let o;try{o=L(r,"r")}catch(l){return l.code==="ENOENT"?V(e,t):null}try{const l=Buffer.alloc(K);const s=N(o,l,0,l.
length,0);const u=l.subarray(0,s).toString("utf8");const h=u.indexOf("\n");const f=h>=0?u.slice(0,h):u;if(f==="")return null;const d=f.split("	")[0];const x=/ [+-]\d{4}$/.
exec(d);if(x===null)return null;let a=x.index;while(a>0&&d[a-1]>="0"&&d[a-1]<="9")a-=1;return a===x.index?null:Number(d.slice(a,x.index))}catch{return null}finally{
C(o)}}function V(e,t=i){const n=t(e,["rev-list","-g","--count","HEAD"]);if(n===null)return null;const r=Number(n.trim());if(!Number.isInteger(r)||r<1)return null;
const o=t(e,["reflog","show","--date=unix","--format=%gd",`--skip=${r-1}`,"-n","1","HEAD"]);if(o===null)return null;const l=/^HEAD@\{(\d+)\}$/.exec(o.trim());return l===
null?null:Number(l[1])}export{S as GITHUB_HOSTS,_ as GitSilent,A as HOSTNAME,k as OWNER,U as REPO,St as currentBranch,ft as diffOfFile,At as firstReflogSeconds,mt as gitPatchId,i as gitProbe,
dt as gitRangePatchId,v as gitRemoteUrl,w as gitStatus,xt as headRef,ht as isReachable,gt as isShallowClone,V as oldestReflogViaGit,ut as onceRepoSlug,lt as onceStrictRepoSlug,
E as parseRemoteSlug,pt as rebaseInProgress,st as remoteSlugOfCommonDir,P as resolveRepoSlug,B as resolvesToCommit,$ as saidNo,at as strictProbe,F as strictRepoSlug,
ct as unlessSilent,it as unnamedSlugsOf};
