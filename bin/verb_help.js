import{HELP as i,USAGE as d}from"./copy/index.js";import{wrap as o}from"./term.js";function a(n){const t=Math.max(...n.map(([s])=>s.length));const e=[];for(const[
s,c]of n){const r=`    ${s.padEnd(t)}  `;const p=o(c,r.length);e.push(r+p[0].slice(r.length),...p.slice(1))}return e}function u(n){return"noOptions"in n&&typeof n.
noOptions==="string"?n.noOptions:i.noOptions}function g(n){const t=i.verbs[n];const e="note"in t?t.note:void 0;return[...o(i.commands[n],2),"",...o(`${d.usageLabel}\
 ${t.usage}`,2),...e===void 0?[]:["",...o(e,2)],"",...o(i.optionsLabel,2),...t.options.length===0?o(u(t),4):a(t.options),"",...o(i.exitCodesLabel,2),...a(t.exits)]}export{g as renderVerbHelp};
