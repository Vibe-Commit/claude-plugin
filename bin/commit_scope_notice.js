import{mkdirSync as s,existsSync as u}from"node:fs";import{writeFileAtomic as a}from"./atomic_write.js";import{hasAnyConsent as c}from"./consent.js";import{COMMIT_SCOPE_NOTICE as r}from"./copy/index.js";
import{channelCommand as h}from"./install.js";import{commitScopeNoticePath as i,stateDir as p}from"./paths.js";import{paint as l,wrap as e}from"./term.js";function n(o,t){
try{s(p(o.home),{recursive:true,mode:448});a(i(o.home),`${JSON.stringify({at:o.now().toISOString(),printed:t})}
`,384)}catch{}}let m=false;function N(){m=true}function g(o,t){try{if(u(i(o.home)))return[];if(t==="connect"){if(m&&o.stdout.isTTY===true)n(o,false);return[]}if(o.
stdout.isTTY!==true)return[];if(!c(o.home))return[];const f=["",...e(r.heading,2),...e(r.body,2),...e(r.off,2),`    ${l(o.colour,"accent",h(o.env,o.selfPath,r.offCommand))}`];
n(o,true);return f}catch{return[]}}export{g as commitScopeNotice,N as noteDisclosureShown};
