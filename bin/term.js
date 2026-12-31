import{errorCodeLine as $}from"./copy/error_codes.js";const d={reset:"\x1B[0m",text:"",muted:"\x1B[2m",accent:"\x1B[36m",ok:"\x1B[32m",warn:"\x1B[33m",bad:"\x1B[31\
m",strong:"\x1B[1m"};const C={up:e=>`\x1B[${e}A`,clearLine:"\x1B[2K",clearBelow:"\x1B[0J",column1:"\r"};const h={ok:{colour:"\u25CF",plain:"ok   "},warn:{colour:"\
\u25CF",plain:"warn "},bad:{colour:"\u25CF",plain:"error"}};const g=80;const b=11;function P(e){if(e.json)return false;if(e.env.NO_COLOR!==void 0)return false;if(!e.
isTty)return false;if(e.env.TERM==="dumb")return false;if(e.env.CI!==void 0)return false;if(e.noColorFlag)return false;return true}function l(e,t,r){const f=d[t];
if(!e||f==="")return r;return`${f}${r}${d.reset}`}function w(e,t){return e?h[t].colour:h[t].plain}function c(e,t,r=t,f=g){const i=e.split(/\s+/).filter(s=>s.length>
0);if(i.length===0)return[];const o=[];let n=" ".repeat(t);let a=t;let x=true;for(const s of i){const u=x?n+s:`${n} ${s}`;if(!x&&u.length>f){o.push(n);a=r;n=" ".
repeat(a)+s}else{n=u}x=false}o.push(n);return o}function R(e,t){if(e.length<=t)return e;return`\u2026${e.slice(e.length-(t-1))}`}function O(e,t){const r=[...e];
if(r.length<=t)return e;if(t<=1)return"\u2026".slice(0,t);const f=Math.ceil((t-1)/2);const i=t-1-f;return`${r.slice(0,f).join("")}\u2026${i===0?"":r.slice(r.length-
i).join("")}`}function y(e,t,r){return`${" ".repeat(e)}${t.padEnd(b)}${r}`}function E(e,t){const r=[];const f=w(t,e.kind);for(const[o,n]of c(e.what,2+f.length+1,
4).entries()){r.push(o===0?`  ${l(t,e.kind,f)} ${l(t,"strong",n.trimStart())}`:l(t,"strong",n))}for(const o of e.why){for(const n of c(o,4))r.push(l(t,"muted",n))}
if(e.kind==="bad")r.push(l(t,"muted",`    ${$(e.code)}`));const i=e.fixes??[];if(e.fixLabel!==void 0&&(i.length>0||e.kind==="bad")){r.push("");for(const o of c(
e.fixLabel,4))r.push(o);for(const o of i)r.push(`      ${l(t,"accent",o)}`)}return r}function S(e,t){if(t!==""&&(e===t||e.startsWith(`${t}/`))){return`~${e.slice(
t.length)}`}return e}function m(e){if(e===0)return 0;if(e<768)return 1;if(e>=768&&e<=879||e>=6832&&e<=6911||e>=8400&&e<=8447||e>=65056&&e<=65071)return 0;if(e===
8205||e>=65024&&e<=65039)return 0;const t=e>=4352&&e<=4447||e>=11904&&e<=42191&&e!==12351||e>=44032&&e<=55203||e>=63744&&e<=64255||e>=65072&&e<=65103||e>=65280&&
e<=65376||e>=65504&&e<=65510||e>=127744&&e<=128591||e>=129280&&e<=129535||e>=131072&&e<=262141;return t?2:1}function v(e,t){const r="\x1B";let f="";let i=0;let o=false;
let n=0;while(n<e.length){if(e[n]===r&&e[n+1]==="["){const u=e.indexOf("m",n);if(u!==-1&&/^\x1b\[[0-9;]*m$/.test(e.slice(n,u+1))){f+=e.slice(n,u+1);n=u+1;continue}}
const a=e.codePointAt(n)??0;const x=String.fromCodePoint(a);const s=m(a);if(i+s>t){o=true;break}f+=x;i+=s;n+=x.length}if(!o)return e;return f.includes(r)?`${f}${d.
reset}`:f}export{C as CURSOR,h as GLYPH,b as LABEL_GUTTER,d as SGR,g as WRAP_COLUMNS,v as clipDisplay,w as glyph,y as labelled,l as paint,E as renderErrorBlock,P as resolveColour,
S as tildePath,O as truncateMiddle,R as truncatePath,c as wrap};
