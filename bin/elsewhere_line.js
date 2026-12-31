import{zstdDecompressSync as c}from"node:zlib";const E="x-elsewhere-length";const f="vibecommit_elsewhere";const i="vibecommit_placed";function o(t){const e=[];
for(const n of t){const r=e[e.length-1];if(r!==void 0&&r[1]===n-1)r[1]=n;else e.push([n,n])}return e}function h(t,e=[]){if(t.length===0&&e.length===0)return null;
const n={[f]:o(t),...e.length===0?{}:{[i]:o(e)}};return Buffer.from(`${JSON.stringify(n)}
`,"utf8")}const s=new WeakMap;function g(t,e){s.set(t,e)}const l=t=>s.get(t);function p(t){try{const e=c(t);return e.subarray(0,e.length-(l(t)??0))}catch{return t}}export{E as ELSEWHERE_HEADER,f as ELSEWHERE_KEY,i as PLACED_KEY,p as deltaOf,l as elsewhereLengthOf,h as elsewhereLine,g as rememberElsewhere};
