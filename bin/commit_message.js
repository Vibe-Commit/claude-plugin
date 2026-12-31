const T=/(?<![^\s;&|(])#[^\n]*|\\[\s\S]|\$\x27(?:[^\x27\\]|\\[\s\S])*\x27|\x27[^\x27]*\x27|\x22(?:[^\x22\\]|\\[\s\S])*\x22/g;const b=/(?<!<)<<(-?) ?(?:\\?([A-Za-z_][\w.-]*)|\x27([^\x27\n]+)\x27|\x22([^\x22\n]+)\x22)/;
const E=/(?<!\\)\\$/;const w=/(?:(?<![>&\d])>(?![>&])|\btee) ?([^\s<>;&|()]+)/;const _=/[^;&|\n]+/g;const A=/\bgit(?:\s+(?:(?:-[cC]|--(?:git-dir|work-tree|namespace|config-env))\s+\S+|-(?!(?:[cC]|-(?:git-dir|work-tree|namespace|config-env))\s)\S+)){0,20}\s+commit(?=[\s)\x60]|$)/;
const I=/\s(?:-[abd-ln-sv-zABDEG-RT-Z]*([mF])|--(?:(message)|file)(?:=|(?=\s)))\s*/;const C=/\s--(?:fixup|squash|dry-run)(?![\w-])/;const N=100;const k=n=>n==="\
\\\n"?"  ":"x".repeat(n.length);function D(n){const a=n.split("\n");const x=new Map(a.map((i,h)=>[i,h]));const c=[];let e=[];let t=false;let s=0;const f=a.map((i,h)=>{
const m=s;s+=i.length+1;if(e.length>0&&t){t=E.test(i);c.at(-1).from=s;return i}if(e.length>0){if(!e.includes(i))return"x".repeat(i.length);e=[];return i}const o=b.
exec(i);if(o===null)return i;const l=o[2]??o[3]??o[4];const d=o[1]==="-"?[l,` ${l}`]:[l];if(d.some(g=>(x.get(g)??-1)>h)){e=d;t=E.test(i);const[g,u]=[i.slice(0,o.
index),i.slice(o.index+o[0].length)];const $=`${g.slice(Math.max(...[";","&","|"].map(O=>g.lastIndexOf(O)))+1)} ${/^[^;&|]*/.exec(u)[0]}`;c.push({at:m+o.index,from:s,
file:w.exec($.replace(/[\x22\x27]/g,""))?.[1],isLast:u.trim()===""})}return i});return{bare:f.join("\n").replace(T,k).replace(/[<>]&|&>/g,">>"),heredocs:c}}function W(n){
const{bare:a,heredocs:x}=D(n);const c=[];let e=0;let t=0;for(const{0:s,index:f}of a.matchAll(_)){const[i,h]=[f+s.length,t];t=f;const m=A.exec(s);if(m===null)continue;
if((e+=1)>N)break;const o=m.index+m[0].length;const l=I.exec(s.slice(o));if(l===null||C.test(s.slice(o)))continue;const d=f+o+l.index+l[0].length;const g=[...s.
slice(o,o+l.index).matchAll(/\sx/g)].map(r=>f+o+r.index+1);if(g.some(r=>/^[\x22\x27]-/.test(n.slice(r,r+2))))continue;if(l[1]==="m"||l[2]!==void 0){const r=x.find(
p=>p.at>d);if(r?.isLast===true&&/^\x22\$\(\s*cat ?(?:- ?)?$/.test(n.slice(d,r.at)))c.push({at:r.from,holder:"heredoc"});else{const p=['"',"'","$'"].find(M=>n.startsWith(
M,d))??"";c.push({at:d+p.length,holder:p})}continue}const u=/^[^\s;&|)]+/.exec(n.slice(d,d+1e3))?.[0].replace(/[\x22\x27]/g,"");const $=a[f-1]==="|"&&a[f-2]!=="\
|";const O=u==="-"||u==="/dev/stdin"?r=>r.at<i&&(r.at>=f||$&&r.at>=h&&r.file===void 0):r=>r.at<d&&r.file===u;const S=u===void 0?void 0:x.filter(O).at(-1);if(S!==
void 0)c.push({at:S.from,holder:"heredoc"})}return c}function v(n,a,x,c){let e=a;for(const t of x){if(c==="'"&&n[e]==="'"){const s=["'\\''",`'"'"'`].find(f=>n.startsWith(
f,e));if(t!=="'"||s===void 0)return-1;e+=s.length}else if(c!=="'"&&n[e]==="\\"&&n.startsWith(t,e+1)&&(c===""||"\"'$`\\".includes(t)))e+=1+t.length;else if(n.startsWith(
t,e)&&!(t===c.at(-1)&&c!=="heredoc"))e+=t.length;else return-1}return e}const G={'"':/^ ?(?:\n|\x22(?:[\s;&|<>)\x60]|$))/,"'":/^ ?(?:\n|\x27(?:[\s;&|<>)\x60]|$))/,
"$'":/^ ?(?:\n|\\n|\x27(?:[\s;&|<>)\x60]|$))/,heredoc:/^ ?(?:\n|$)/,"":/^(?:[\s;&|<>)\x60]|$)/};function R(n,a){if(a==="")return false;const x=n.replace(/[ \t]+/g,
" ");return W(x).some(({at:c,holder:e})=>{let t=c;while(e!==""&&(x[t]===" "||x[t]==="\n"))t+=1;const s=v(x,t,a,e);return s!==-1&&G[e].test(x.slice(s,s+4))})}export{R as isMessageIn};
