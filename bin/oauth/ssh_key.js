import{createHash as h}from"node:crypto";import{existsSync as A,mkdtempSync as H,readdirSync as T,readFileSync as _,rmSync as v,writeFileSync as M}from"node:fs";
import{tmpdir as k}from"node:os";import{join as f}from"node:path";import{sshSettings as x}from"../github_account.js";import{runProgram as a}from"../run_program.js";
const K="vibecommit.ai";const p=5e3;function S(t){const[e,i]=t.trim().split(/\s+/);if(e===void 0||i===void 0||!/^(ssh|ecdsa|sk)-/.test(e))return null;const s=Buffer.
from(i,"base64");if(s.length<16)return null;return`SHA256:${h("sha256").update(s).digest("base64").replace(/=+$/,"")}`}const g=(t,e)=>t.startsWith("~/")?f(e,t.slice(
2)):t;async function $(t,e){const i=new Set(t);const s=(await Promise.all(e.hosts.map(n=>x(n,e.env)))).flatMap(n=>n??[]);const c=new Set;const r=e.env.SSH_AUTH_SOCK;
for(const{identityAgent:n}of s){if(n!==null&&n!=="none"&&n!=="SSH_AUTH_SOCK")c.add(g(n,e.home))}if(r!==void 0&&r!=="")c.add(r);const u=[];const l=n=>{if(i.has(n.
fingerprint)&&!u.some(o=>o.fingerprint===n.fingerprint))u.push(n)};for(const n of c){const o=await a("ssh-add",["-L"],{env:{...e.env,SSH_AUTH_SOCK:n},timeoutMs:p,
noTerminal:true});for(const d of(o?.stdout??"").split("\n")){const m=S(d);if(m!==null)l({kind:"agent",fingerprint:m,socket:n,publicKey:d})}}const y=f(e.home,".s\
sh");const b=new Set([...s.flatMap(n=>n.identityFiles.map(o=>g(o,e.home))),...U(y)]);for(const n of b){const o=A(n)?await E(n,e.env):null;if(o!==null)l({kind:"f\
ile",fingerprint:o,path:n})}return u}function U(t){try{return T(t).flatMap(e=>e.endsWith(".pub")?[f(t,e.slice(0,-".pub".length))]:[])}catch{return[]}}async function E(t,e){
try{return S(_(`${t}.pub`,"utf8"))}catch{const i=await a("ssh-keygen",["-l","-f",t],{env:e,timeoutMs:p,noTerminal:true});return/\bSHA256:[A-Za-z0-9+/]+/.exec(i?.
code===0?i.stdout:"")?.[0]??null}}async function w(t,e,i){const s=t.kind==="agent"?H(f(k(),"vc-key-")):null;try{const c=t.kind==="file"?t.path:f(s??"","key.pub");
if(t.kind==="agent")M(c,`${t.publicKey}
`,{mode:384});const r=await a("ssh-keygen",["-Y","sign","-n",K,"-f",c],{env:t.kind==="agent"?{...i.env,SSH_AUTH_SOCK:t.socket}:i.env,timeoutMs:i.timeoutMs,input:e,
noTerminal:!i.canAsk});return r?.code===0&&r.stdout.startsWith("-----BEGIN SSH SIGNATURE-----")?r.stdout:null}finally{if(s!==null)v(s,{recursive:true,force:true})}}export{K as SIGNATURE_NAMESPACE,S as fingerprintOf,$ as keysFor,w as signWith};
