import{createInterface as a}from"node:readline/promises";import{Writable as f}from"node:stream";import{wrap as c}from"./term.js";function p(e){return e.stdinIsTty}
async function l(e,r,o,n){if(e.readableEnded||e.destroyed)throw new Error("the input has ended");const t=a({input:e,output:r,...n===void 0?{}:{terminal:n}});try{
return await new Promise((s,i)=>{t.once("close",()=>setImmediate(()=>i(new Error("the input ended before an answer"))));t.question(o).then(s,i)})}finally{t.close()}}
function m(e){if(process.stderr.isTTY===true)process.stderr.write(`${c(e,2).join("\n")}
`)}function y(e,r,o){if(!e||r.isTTY===true)return{stdout:r,forQuestion:()=>r};let n="";return{stdout:new f({decodeStrings:false,write(t,s,i){n+=String(t);r.write(
t);i()}}),forQuestion:()=>{o.write(n);n="";return o}}}export{l as askLine,p as canAsk,m as sayWait,y as screenFor};
