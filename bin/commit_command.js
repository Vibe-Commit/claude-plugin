function c(l){let r=false;for(const s of o(l)){const i=f(s);let t=0;let n=false;while(t<i.length&&/^[A-Za-z_][A-Za-z0-9_]*=/.test(i[t])){const e=i[t];if(e.startsWith(
"GIT_DIR=")||e.startsWith("GIT_WORK_TREE=")||e.startsWith("GIT_COMMON_DIR=")){n=true}t+=1}const u=i[t];if(u===void 0)continue;if(u!=="git"&&!u.endsWith("/git"))
continue;t+=1;while(t<i.length){const e=i[t];if(e==="-C"||e==="--git-dir"||e==="--work-tree"){n=true;t+=2;continue}if(e==="-c"||e==="--namespace"){t+=2;continue}
if(e.startsWith("--git-dir=")||e.startsWith("--work-tree=")){n=true;t+=1;continue}if(e.startsWith("--namespace=")||e.startsWith("--exec-path")||e==="--no-pager"||
e==="--paginate"||e==="-p"||e==="--bare"||e==="--literal-pathspecs"||e==="--no-replace-objects"){t+=1;continue}break}if(i[t]!=="commit")continue;if(n)return false;
r=true}return r}function o(l){const r=[];let s="";let i=null;for(let t=0;t<l.length;t+=1){const n=l[t];if(i!==null){s+=n;if(n==="\\"&&i==='"'&&t+1<l.length){t+=
1;s+=l[t]}else if(n===i){i=null}continue}if(n==="\\"&&t+1<l.length){s+=n+l[t+1];t+=1;continue}if(n==='"'||n==="'"){i=n;s+=n;continue}if(n==="\n"||n===";"||n==="\
&"||n==="|"){r.push(s);s="";while(t+1<l.length&&(l[t+1]==="&"||l[t+1]==="|"))t+=1;continue}s+=n}r.push(s);return r}function f(l){const r=[];let s="";let i=null;
let t=false;const n=()=>{if(t)r.push(s);s="";t=false};for(let u=0;u<l.length;u+=1){const e=l[u];if(i!==null){if(e==="\\"&&i==='"'&&u+1<l.length){u+=1;s+=l[u]}else if(e===
i){i=null}else{s+=e}continue}if(e==="\\"&&u+1<l.length){u+=1;s+=l[u];t=true;continue}if(e==='"'||e==="'"){i=e;t=true;continue}if(/\s/.test(e)){n();continue}s+=e;
t=true}n();return r}export{c as invokesGitCommit};
