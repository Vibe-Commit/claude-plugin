import{WAITS as s}from"./copy/index.js";import{ANCESTRY_MAX_MS as e,readAncestry as r}from"./process_ancestry.js";import{sayWait as i}from"./terminal.js";const a=9e3;
function S(t={},c=i){const n=t.now??Date.now;const m=n();const o=r(t);if(o!==null||n()-m<e)return o;c(s.whoRunsThis);return r({...t,maxMs:a})}export{S as commandAncestry};
