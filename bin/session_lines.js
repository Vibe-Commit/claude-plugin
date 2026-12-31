import{readSync as h}from"node:fs";const d=256*1024;const u=10;function*m(i,f,l){let t=[];let r=f;for(let n=f;n<l;){const e=Buffer.allocUnsafe(Math.min(d,l-n));
const a=h(i,e,0,e.length,n);if(a<=0)throw new Error("the session file could not be read to its end");let o=0;for(let s=e.subarray(0,a).indexOf(u);s!==-1;s=e.subarray(
0,a).indexOf(u,o)){t.push(e.subarray(o,s));const c=n+s+1;yield{bytes:t.length===1?t[0]:Buffer.concat(t),start:r,end:c};t=[];r=c;o=s+1}if(o<a)t.push(e.subarray(o,
a));n+=a}if(t.length>0)yield{bytes:Buffer.concat(t),start:r,end:l}}function*O(i,f,l,t,r){const n=f.length-1;const e=Buffer.allocUnsafe(d);let a=l;for(let o=l;o<
t;){const s=h(i,e,0,Math.min(e.length,t-o),o);if(s<=0)throw new Error("the session file could not be read to its end");const c=e.subarray(0,s);const b=c.indexOf(
f);if(b!==-1){const y=c.lastIndexOf(u,b);const p=m(i,y===-1?a:o+y+1,r).next().value;yield p;a=o=p.end;continue}const x=c.lastIndexOf(u);if(x!==-1)a=o+x+1;o+=o+s>=
t?s:Math.max(1,s-n)}}function B(i){try{return JSON.parse(i.toString("utf8"))}catch{return null}}function*E(i,f,l){const t=f.length-1;const r=Buffer.allocUnsafe(
d);for(let n=l;n>0;){const e=Math.max(0,n-r.length);const a=h(i,r,0,n-e,e);if(a!==n-e)throw new Error("the session file could not be read");const o=r.subarray(0,
a).lastIndexOf(f);if(o!==-1){const s=m(i,w(i,e+o),l).next().value;yield s;n=s.start}else n=e===0?0:Math.min(n-1,e+t)}}function w(i,f){const l=Buffer.allocUnsafe(
d);for(let t=f;t>0;){const r=Math.max(0,t-l.length);if(h(i,l,0,t-r,r)!==t-r)throw new Error("the session file could not be read");const n=l.subarray(0,t-r).lastIndexOf(
u);if(n!==-1)return r+n+1;t=r}return 0}export{m as linesFrom,O as linesWith,E as linesWithBefore,B as parsedLine};
