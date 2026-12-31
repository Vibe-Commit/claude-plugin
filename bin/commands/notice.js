import{NOTICE as t}from"../copy/sign_in.js";import{paint as m}from"../term.js";function r(i){const a=Math.max(...t.links.map(({label:n})=>n.length))+3;return[...t.
lines.map(n=>`  ${n}`),"",...t.links.map(({label:n,url:e})=>`    ${n.padEnd(a)}${m(i,"accent",e)}`)]}export{r as noticeLines};
