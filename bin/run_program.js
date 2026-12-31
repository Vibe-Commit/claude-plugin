import{spawn as m}from"node:child_process";import{startsNothingThatConnects as f}from"./mode.js";const p=1024*1024;function g(l,u,r){if(f())return Promise.resolve(
null);return new Promise(c=>{const o={stdout:"",stderr:""};let s=false;const n=t=>{if(s)return;s=true;clearTimeout(d);c(t)};let e;const i=()=>{try{if(r.noTerminal===
true&&e.pid!==void 0)process.kill(-e.pid,"SIGKILL");else e.kill("SIGKILL")}catch{}n(null)};const d=setTimeout(()=>i(),r.timeoutMs);try{e=m(l,[...u],{env:r.env,cwd:r.
cwd,detached:r.noTerminal===true,stdio:["pipe","pipe","pipe"]})}catch{n(null);return}e.on("error",()=>n(null));for(const t of["stdout","stderr"]){e[t]?.setEncoding(
"utf8").on("data",a=>{o[t]+=a;if(o[t].length>p)i()})}e.on("close",t=>n({code:t,...o}));e.stdin?.on("error",()=>{});e.stdin?.end(r.input??"")})}export{g as runProgram};
