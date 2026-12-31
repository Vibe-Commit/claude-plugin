import{spawn as I}from"node:child_process";import{mkdirSync as S}from"node:fs";import{join as c}from"node:path";import{createInterface as E}from"node:readline";
import{subdirectories as p,readEntries as M}from"../agents/session_listing.js";import{CLIENT_VERSION as T}from"../version.js";const w=6e4;const O=1e3;const u=`e\
xternalAgentConfig/import`;async function k(e){const r=c(e.home,"codex");S(r,{recursive:true,mode:448});if(!await y(e,r))return null;const m=c(r,"sessions");const t=p(
m).flatMap(o=>p(o.path)).flatMap(o=>p(o.path)).flatMap(o=>(M(o.path)??[]).filter(i=>i.isFile()&&i.name.startsWith("rollout-")&&i.name.endsWith(".jsonl")).map(i=>c(
o.path,i.name)));return t.length===1?{codexHome:r,rollout:t[0]}:null}function y(e,r){return new Promise(m=>{let t;let o=false;let i;const n=()=>{clearTimeout(f);
clearTimeout(i);m(o)};const l=()=>{if(i!==void 0)return;i=setTimeout(()=>{t.kill("SIGKILL");t.stdout.destroy();t.unref();n()},O);t.stdin.destroy();t.kill()};const f=setTimeout(
l,e.timeoutMs??w);try{t=I(e.program,["app-server"],{cwd:e.cwd,env:{PATH:e.path,HOME:e.home,CODEX_HOME:r},stdio:["pipe","pipe","ignore"]})}catch{return n()}t.on(
"error",n);t.on("close",n);t.stdin.on("error",()=>{});const a=d=>void t.stdin.write(`${JSON.stringify(d)}
`);E({input:t.stdout}).on("line",d=>{let s;try{s=JSON.parse(d)}catch{return}if(s.error!==void 0)l();else if(s.id===1){a({method:"initialized"});const h={path:e.
file,cwd:e.cwd,title:e.title};a({id:2,method:u,params:{migrationItems:[{itemType:"SESSIONS",description:e.title,cwd:null,details:{sessions:[h]}}]}})}else if(s.method===
`${u}/completed`){o=true;l()}});a({id:1,method:"initialize",params:{clientInfo:{name:"vibecommit",version:T},capabilities:{experimentalApi:false}}})})}export{k as importIntoCodex};
