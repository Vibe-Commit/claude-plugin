import{startsNothingThatConnects as o}from"./mode.js";const T=[["core.fsmonitor","false"],["log.showSignature","false"]];function c(n){if(!o())return{};const t=[
...T,...n];const e=Number(process.env.GIT_CONFIG_COUNT??"0");const s=Number.isSafeInteger(e)&&e>0?e:0;return{GIT_NO_LAZY_FETCH:"1",GIT_ALLOW_PROTOCOL:"none",GIT_TERMINAL_PROMPT:"\
0",GIT_CONFIG_COUNT:String(s+t.length),...Object.fromEntries(t.flatMap(([i,_],r)=>[[`GIT_CONFIG_KEY_${s+r}`,i],[`GIT_CONFIG_VALUE_${s+r}`,_]]))}}const I=n=>o()?
n.split("\0").flatMap(t=>t===""?[]:[[t,t.endsWith(".required")?"false":""]]):[];function O(n={},t=[]){const e={...n,...c(t)};return Object.keys(e).length===0?void 0:
{...process.env,...e}}export{O as gitEnv,I as withoutFilters};
