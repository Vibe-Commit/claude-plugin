import{spawn as M}from"node:child_process";import{mkdirSync as _,readdirSync as T,readFileSync as B,rmSync as g}from"node:fs";import{homedir as N}from"node:os";
import{join as k}from"node:path";import{Writable as O}from"node:stream";import{writeFileAtomic as P}from"../atomic_write.js";import{COMMANDS as F}from"../copy/index.js";
import{GITHUB_SIGNIN as u}from"../copy/sign_in.js";import{loadCredential as I}from"../credential.js";import{channelCommand as R}from"../install.js";import{openBrowser as $}from"../oauth/signin.js";
import{stateDir as f}from"../paths.js";import{paint as C,wrap as w}from"../term.js";import{writeLines as y}from"./context.js";import{clockTime as D}from"./device_credential.js";
import{probeCredential as E}from"./probe.js";import{signInInBrowser as J}from"./sign_in.js";const L=9e4;const W=250;const S="sign-in-report-";const h=(r,n)=>k(f(
r),`${S}${n}.json`);function G(r,n){try{return JSON.parse(B(h(r,n),"utf8"))}catch{return null}}function H(r){try{for(const n of T(f(r)))if(n.startsWith(S))g(k(f(
r),n),{force:true})}catch{}}async function cr(r,n,i){const s=()=>r.now().getTime();const a=(i.startedAtMs??s()-process.uptime()*1e3)+L;const d=i.sleep??(e=>new Promise(
t=>setTimeout(t,e)));H(r.home);(i.startFinisher??(e=>U(r,e)))(n);let m=false;for(;;){const e=G(r.home,n.attempt);if(e?.kind==="waiting"&&!m){m=true;const t=Math.
max(1,Math.round((n.endsAtMs-s())/6e4));y(r.stdout,["",...w(u.opening,2),`  ${C(r.colour,"accent",e.url)}`,...w(u.approveWithin(t),2)])}if(e?.kind==="done"){g(h(
r.home,n.attempt),{force:true});r.stdout.write(e.out);r.stderr.write(e.err);const t=I({env:{},home:r.home});if(!e.saved||t.kind!=="ok")return{kind:"failed"};const{
account:c,machineId:l}=e;return{kind:"saved",credential:t.credential,...c===null||l===null?{}:{signedInAs:{account:c,machineId:l}}}}if(s()>=a)break;await d(W)}y(
r.stdout,["",...w(u.stillWaiting(D(new Date(n.endsAtMs))),2),`  ${u.checkLater} ${R(r.env,r.selfPath,F.status)}`]);return{kind:"waiting",firstTime:n.firstTime}}
function U(r,n){const i=M(process.execPath,[r.selfPath,"__finish-sign-in",JSON.stringify(n)],{detached:true,stdio:"ignore",windowsHide:true,cwd:r.home,env:r.env});
i.on("error",()=>{});i.unref()}async function V(r,n,i,s,a={}){const d={out:"",err:""};const m=o=>new O({decodeStrings:false,write(v,X,A){d[o]+=String(v);A()}});
const e={env:n,home:r,cwd:r,nodeVersion:process.versions.node,colour:false,stdinIsTty:false,stdout:m("out"),stderr:m("err"),ask:()=>Promise.reject(new Error("a \
background sign-in asks nothing")),now:a.now??(()=>new Date),selfPath:i};const t=o=>{_(f(r),{recursive:true,mode:448});P(h(r,s.attempt),JSON.stringify(o),384)};
const c=I({env:{},home:r});const l=c.kind==="ok"?{credential:c.credential,who:await E(e,c.credential,a.fetch,{record:false})}:null;let p={kind:"failed"};try{p=await J(
e,s,{prior:l,openBrowser:a.openBrowser??$},a,o=>t({kind:"waiting",url:o}))}finally{const o=p.kind==="saved"?p:null;t({kind:"done",saved:o!==null,account:o?.signedInAs?.
account??null,machineId:o?.signedInAs?.machineId??null,out:d.out,err:d.err})}}async function dr(r,n){try{await V(N(),n,process.argv[1]??"",JSON.parse(r??""))}catch{}}export{V as finishInBackground,dr as runFinishSignIn,cr as signInInBackground};
