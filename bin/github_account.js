import{gitRemoteUrl as a}from"./git.js";import{isGithubLogin as u}from"./github_login.js";import{runProgram as l}from"./run_program.js";const s="github.com";const m=/^[A-Za-z0-9._][A-Za-z0-9._-]*$/;
function g(n){const e=/^ssh:\/\/git@([^/:]+)(?::\d+)?\//.exec(n);const t=e===null?/^git@([^/:]+):/.exec(n):null;const o=(e??t)?.[1]??null;return o!==null&&m.test(
o)?o:null}const c=3e3;async function d(n,e){const t=await l("ssh",["-G","--",`git@${n}`],{env:e,timeoutMs:c,noTerminal:true});if(t===null||t.code!==0)return null;
const o=i=>t.stdout.split("\n").flatMap(r=>r.startsWith(`${i} `)?[r.slice(i.length+1).trim()]:[]);return{hostname:o("hostname")[0]??null,identityFiles:o("identi\
tyfile"),identityAgent:o("identityagent")[0]??null}}const f=1e4;const h=["-T","-a","-x",...["BatchMode=yes","ClearAllForwardings=yes","ControlMaster=no","Contro\
lPath=none","PermitLocalCommand=no","RemoteCommand=none","ConnectTimeout=5",`HostName=${s}`].flatMap(n=>["-o",n]),"--"];async function T(n,e){if((await d(n,e))?.
hostname!==s)return null;const t=await l("ssh",[...h,`git@${n}`],{env:e,timeoutMs:f,noTerminal:true});const o=/^Hi ([^!\s]+)!/m.exec(`${t?.stderr??""}
${t?.stdout??""}`)?.[1]??null;return o!==null&&u(o)?o:null}async function M(n){const e=await l("gh",["config","get","user","--host",s],{env:n,timeoutMs:c,noTerminal:true});
const t=e?.code===0?e.stdout.trim():"";return u(t)?t:null}async function S(n){if(n.named!==null)return{login:n.named,source:"flag"};if(n.signedIn!==null)return{
login:n.signedIn,source:"signed-in"};const e=g(a(n.cwd)??"");const t=e===null?null:await T(e,n.env);if(t!==null)return{login:t,source:"remote"};const o=await M(
n.env);return o===null?null:{login:o,source:"gh"}}export{S as findGithubAccount,g as sshHostOf,d as sshSettings};
