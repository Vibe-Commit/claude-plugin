import{AGENT_HOOKS as d,SETUP as $}from"./copy/index.js";import{terminalSafe as E}from"./printable.js";import{paint as a,truncatePath as N,WRAP_COLUMNS as A,wrap as s}from"./term.js";
const o=4;const c=14;function m(t){return t.outcome==="added"||t.outcome==="already"}function f(t){switch(t){case"added":return d.rowAdded;case"already":return d.
rowAlready;case"failed":return d.rowFailed;case"refused":return d.rowRefused}}function k(t,n,p=null){if(t.length===0&&p===null)return[];const g=t.length===0?0:Math.
max(...t.map(e=>f(e.outcome).length));const l=A-o-c-2-g;const i=t.map(e=>N(E(e.path),l));const x=i.length===0?0:Math.max(...i.map(e=>e.length))+2;const r=[];if(p!==
null&&p.clones>0){r.push(`${" ".repeat(o)}${a(n,"text","commit hooks".padEnd(c))}${a(n,"text",$.commitRow(p.clones,p.chained))}`)}for(const[e,h]of t.entries()){
r.push(`${" ".repeat(o)}${a(n,"text",h.label.padEnd(c))}${a(n,"text",i[e].padEnd(x))}${a(n,"muted",f(h.outcome))}`)}if(r.length===0)return[];const u=[];if(t.some(
e=>e.outcome==="added"))u.push(...s(d.keptOnce,o).map(e=>a(n,"muted",e)));if(t.some(e=>e.agentId==="codex-cli"&&e.changed&&m(e))){u.push(...s(d.codexTrust,o).map(
e=>a(n,"muted",e)))}if(t.some(e=>e.agentId==="pi"&&e.changed&&m(e)))u.push(...s(d.piReload,o).map(e=>a(n,"muted",e)));return u.length>0?[...r,"",...u]:r}function M(t){
if(t.length<=1)return t.join("");return`${t.slice(0,-1).join(", ")} or ${t[t.length-1]}`}export{m as isWorking,k as setupReportLines,M as workingNames};
