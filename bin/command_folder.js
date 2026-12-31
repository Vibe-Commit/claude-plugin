import{statSync as z}from"node:fs";import{join as S,resolve as m}from"node:path";import{fileURLToPath as N}from"node:url";import{invokesGitCommit as E}from"./commit_command.js";
const y=[/(?:^|[^\w./-])(?:chdir|pushd|popd|ssh|docker|podman|su)(?![\w./=-])/,/--git-dir|--work-tree|--chdir|\bGIT_DIR\b|\bGIT_WORK_TREE\b|\bGIT_COMMON_DIR\b|\bCDPATH\b|core\.worktree/i];
const G=[/(?:^|[^\w./-])(?:[\w./-]*\/bin\/)?(?:eval|source|exec|env|xargs|parallel|foreach|sudo|sh|bash|zsh|dash|ksh|fish|pwsh|powershell)(?![\w./=-])/,/(?:^|[;&|(\n])[ \t]*\.\s/,
/\S\.(?:sh|bash|zsh|command)\b/];const C=/(?:^|[^\w./-])(?:[\w./-]*\/bin\/)?(?:eval|sh|bash|zsh|dash|ksh|fish|pwsh|powershell|ssh|su)(?![\w./=-])/;const M=/(?<=[^\s;&|({][ \t]|=)(?:\x27[^\x27\s]*\s[^\x27]*\x27|\x22[^\x22$\x60\\\s]*\s[^\x22$\x60\\]*\x22)(?=[\s;&|)]|$)/g;
const P=/(?:^|[^\w./-])cd(?![\w./=-])/g;const H=/(?:^|[\s;&|({])cd[ \t]+(?:\x27([^\x27\n]+)\x27|\x22([^\x22$\x60\\\n]+)\x22|([^\s\x27\x22$\x60\\;&|<>(){}*?[\]!#-][^\s\x27\x22$\x60\\;&|<>(){}*?[\]!]*))(?=[ \t]*(?:$|[;&|)}\n]))/g;
const U=/^\s*cd\s+(?:\x27([^\x27\n]+)\x27|\x22([^\x22$\x60\\\n]+)\x22|([^\s\x27\x22$\x60\\;&|<>(){}*?[\]!#-][^\s\x27\x22$\x60\\;&|<>(){}*?[\]!]*))[ \t]*(?:&&|;|\n)/;
const L=/[ \t]-C[ \t]*(?:(?:\x27([^\x27\n]+)\x27|\x22([^\x22$\x60\\\n]+)\x22|([^\s\x27\x22$\x60\\;&|<>(){}*?[\]!#-][^\s\x27\x22$\x60\\;&|<>(){}*?[\]!]*))|\S)/g;
const Z=/(?<!<)<<-?[ \t]*(?:\x27([A-Za-z_]\w*)\x27|\x22([A-Za-z_]\w*)\x22|([A-Za-z_]\w*))/g;const D=64;function T(e){try{return z(e,{throwIfNoEntry:false})?.isDirectory()===
true}catch{return false}}const j=8;function X(e){const t=e.slice(e.lastIndexOf("$(")+1);return!e.includes("#")&&['"',"'"].every(s=>t.split(s).length%2===1)}const F=new Set(
["commit","tag","notes","merge"]);function K(e,t){if(t[3]!==void 0||e.slice(t.index).includes("|"))return false;const s=I(e.slice(0,t.index));const r=s.pop();const n=O(
r.trim()==="cat"&&s.at(-1)?.endsWith("$")===true?s.pop():r);return g(n[0]??"")&&n.some(u=>F.has(u))}function Q(e){if(!e.includes("<<"))return{bare:e,script:""};
const t=[];const s=[];let r=[];let n=0;let u=false;for(const i of e.split("\n")){if(n===r.length){t.push(i);const h=i.includes("<<")?[...i.matchAll(Z)]:[];const x=h.
length>j?[]:h.filter(l=>X(i.slice(0,l.index)));r=x.map(l=>l[1]??l[2]??l[3]);n=0;u=x.length===1&&K(i,x[0]);continue}const a=/^[ \t]*([A-Za-z_]\w*)(?=\s|\)|$)/.exec(
i);if(a!==null&&a[1]===r[n]){n+=1;t.push(i.slice(a[0].length))}else if(!u)s.push(i)}return n===r.length?{bare:t.join("\n"),script:s.join("\n")}:{bare:e,script:""}}
const q=e=>e.includes("git")&&e.includes("commit")&&(C.test(e)||E(e)||e.split("\n").some(t=>t.includes("commit")&&E(t)));const W=e=>e.replace(M,(t,s)=>/(?:^|[\s;&|({])cd[ \t]$/.
test(e.slice(Math.max(0,s-5),s))?t:"_");const R=e=>C.test(W(e));const v=(e,t=R(e))=>t||e.includes("<<<")?e:W(e);function Y(e,t){const s=t[1]??t[2];if(s!==void 0)
return n=>m(n,s);const r=t[3];if(r==="~"||r.startsWith("~/"))return()=>S(e,r.slice(2));return r.startsWith("~")?null:n=>m(n,r)}const I=e=>e.replace(/[;&|(]/g,"\n").
split("\n");const O=e=>e.replaceAll("	"," ").split(" ").filter(t=>t!=="");const g=e=>e==="git"||e.endsWith("/git");function B(e){if(!e.includes("-C")&&!e.includes(
"-D"))return false;let t=null;let s=false;for(const r of O(e)){const n=r.replace(/^[\x22\x27\x60{]+/,"");if(s)s=false;else if(t==="git"&&n==="-c")s=true;else if(t!==
null&&n.startsWith("-")){if(n.startsWith("-C")||t==="env"&&n.startsWith("-D"))return true}else if(g(n))t="git";else if(/(?:^|\/)(?:env|sudo)$/.test(n))t="env";else if(t===
"git")t=null}return false}function se(e,t,s,r,n=false){const{bare:u,script:i}=Q(e.replace(/\\\r?\n/g," "));const a=R(u);const h=v(u,a);const x=c=>n||G.some(f=>f.
test(c));const l=i!==""&&(x(h)||q(i))?`${h}
${a?i:v(i)}`:h;const w=I(l);if(y.some(c=>c.test(l))||w.some(B))return"elsewhere";let o=[t];const A=[...l.matchAll(H)];if(A.length!==[...l.matchAll(P)].length)return"\
elsewhere";const k=U.test(l);for(const[c,f]of A.entries()){const d=Y(s,f);const p=d===null?[]:[...new Set(o.map(d))].filter(T);if(p.length===0)return"elsewhere";
o=c===0&&k?p:[...new Set([...o,...p])];if(o.length>D)return"elsewhere"}for(const c of w){if(!c.includes("-C"))continue;if(c.trimStart().replaceAll("	"," ").split(
" ",4).some(g))continue;for(const f of c.matchAll(L)){const d=f[1]??f[2]??f[3];if(d===void 0)return"elsewhere";o=[...new Set([...o,...o.map(p=>m(p,d)).filter(T)])];
if(o.length>D)return"elsewhere"}}const $=r(t);const b=new Set(o.map(r));if($===null)b.delete(null);if(b.size>1)return"elsewhere";const _=o.find(c=>r(c)!==null)??
o[0];if(!x(l))return{folder:_};return r(_)===$?"unread":"elsewhere"}function ne(e,t,s){if(typeof s!=="string"||s==="")return null;if(s==="~"||s.startsWith("~/"))
return S(e,s.slice(2));if(!s.startsWith("file://"))return m(t,s);try{return m(t,N(s))}catch{return null}}export{se as commandPlace,ne as piPath};
