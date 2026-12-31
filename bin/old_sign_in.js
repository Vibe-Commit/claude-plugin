import{rmSync as l}from"node:fs";import{join as f}from"node:path";import{channelCommand as s}from"./install.js";import{COMMANDS as c,URLS as p}from"./copy/index.js";
import{LOCAL as t}from"./copy/local.js";import{hasModeFile as d,isFileAt as S,machineDir as a,SIGN_IN_FILES as g}from"./mode.js";import{wrap as e}from"./term.js";
const r=n=>d(n)?g.map(o=>f(a(n),o)).filter(S):[];const C=n=>r(n.home).length===0?[]:["",...e(t.oldSignIn(s(n.env,n.selfPath,c.connect)),2)];function D(n){const o=r(
n);if(o.length===0)return[];for(const m of o){try{l(m,{force:true})}catch{}}const i=r(n);return e(i.length===0?t.oldSignInDeleted(p.settings):t.oldSignInStays,2)}export{D as deleteOldSignIn,C as oldSignInLines};
