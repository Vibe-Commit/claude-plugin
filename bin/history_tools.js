import{accessSync as G,constants as D,existsSync as H,readFileSync as $,realpathSync as z,statSync as K}from"node:fs";import{delimiter as E,dirname as P,isAbsolute as U,
join as p,sep as A}from"node:path";import{agentPresent as Z}from"./agent_install.js";import{readAgentConfig as L}from"./agent_hooks.js";import{dialectFor as x}from"./agents/registry.js";
import{writeFileAtomic as Q}from"./atomic_write.js";import{installChannel as V,resolveOnPath as F}from"./install.js";import{modeAt as C}from"./mode.js";import{claudeConfigPath as O,
piAgentDir as X}from"./paths.js";import{runProgram as Y}from"./run_program.js";const l="vibecommit";const q=2e4;function I(n,e){const t=Z(x(e),n.home,n.env);if(e===
"claude-code"&&tn(n))return{agentId:e,present:t,state:"plugin",entry:N(n)};const r=e==="claude-code"?N(n):e==="codex-cli"?sn(n):w(m(e==="antigravity"?J(n):f(n,e)));
if(e==="pi"&&r!==null&&T(n).enabled===false)return{agentId:e,present:t,state:"off",entry:r};const o=r!==null&&nn(r)&&(e!=="pi"||T(n).exposure!==void 0);return{agentId:e,
present:t,state:r===null?"none":o?"added":"old",entry:r}}const nn=n=>n.args.includes("mcp");const jn=n=>n!==null&&n.args.at(-2)==="mcp"&&n.args.at(-1)?.startsWith(
"--agent=")===true;const Pn=n=>[n.command,n.args[0]??""].some(e=>e.startsWith("/")&&!H(e));function w(n){const e=c(n)?n.mcpServers:void 0;const t=c(e)?e[l]:void 0;
if(t===void 0)return null;const{command:r,args:o}=c(t)?t:{};return{command:typeof r==="string"?r:"",args:Array.isArray(o)?o.filter(s=>typeof s==="string"):[]}}const _=n=>n===
"cursor"||n==="pi";const f=(n,e)=>p(e==="cursor"?p(n.home,".cursor"):X(n.home,n.env),"mcp.json");const en={exposure:"direct",toolExposure:{commit_conversation:"\
hidden"}};function T(n){const e=m(f(n,"pi"));const t=c(e)?e.mcpServers:void 0;const r=c(t)?t[l]:void 0;if(!c(r))return{};const o=s=>r[s]===void 0?{}:{[s]:r[s]};
return{...o("enabled"),...o("exposure"),...o("toolExposure")}}function rn(n,e,t,r){if(e==="cursor")return{...t};const{enabled:o,...s}=T(n);return{...t,...r||o===
void 0?{}:{enabled:o},...s.exposure===void 0?en:{},...s}}const N=n=>w(m(O(n.home,n.env)));function M(n){const e=m(O(n.home,n.env));const t=c(e)&&c(e.projects)?e.
projects:{};return Object.keys(t).filter(r=>w(t[r])!==null&&H(r))}function tn(n){const e=on(n);const t=m(p(e,"plugins","installed_plugins.json"));const r=c(t)&&
c(t.plugins)?t.plugins:{};const o=m(p(e,"settings.json"));const s=c(o)&&c(o.enabledPlugins)?o.enabledPlugins:{};return Object.entries(r).some(([a,u])=>a.startsWith(
`${l}@`)&&s[a]!==false&&Array.isArray(u)&&u.some(d=>c(d)&&d.scope==="user"))}const on=n=>P(x("claude-code").hookConfig.path(n.home,n.env));const J=n=>p(P(x("ant\
igravity").hookConfig.path(n.home,n.env)),"mcp_config.json");const W=n=>p(P(x("codex-cli").hookConfig.path(n.home,n.env)),"config.toml");const An=n=>[O(n.home,n.
env),W(n),J(n),f(n,"cursor"),f(n,"pi")];function sn(n){const e=ln(W(n))?.split(/\r?\n/)??[];const t=e.findIndex(i=>[`[mcp_servers.${l}]`,`[mcp_servers."${l}"]`].
includes(i.trim()));if(t<0)return null;const r=e.slice(t+1);const o=r.findIndex(i=>i.startsWith("["));const s=(o<0?r:r.slice(0,o)).join("\n");const a=/"(?:[^"\\\n]|\\.)*"|'[^'\n]*'/g;
const u=i=>(i?.match(a)??[]).map(cn);const d=u(/^command\s*=(.*)$/m.exec(s)?.[1])[0]??"";const g=/^args\s*=\s*\[((?:"(?:[^"\\\n]|\\.)*"|'[^'\n]*'|[^"'\]])*)\]/m.
exec(s)?.[1];return{command:d,args:u(g)}}function cn(n){if(n.startsWith("'"))return n.slice(1,-1);try{return JSON.parse(n)}catch{return n.slice(1,-1)}}function ln(n){
try{return $(n,"utf8")}catch{return null}}function m(n){try{return JSON.parse($(n,"utf8"))}catch{return null}}function c(n){return n!==null&&typeof n==="object"&&
!Array.isArray(n)}function an(n){return V(n.env,n.selfPath).kind!=="plugin"&&!S(n.selfPath).split(A).includes("_npx")}function un(n,e){return{command:dn(n.env),
args:[S(n.selfPath),"mcp",`--agent=${e}`]}}function dn(n){const e=process.execPath;const t=e.includes(`${A}Cellar${A}`)?F({PATH:R(n)},"node"):null;return t!==null&&
S(t)===S(e)?t:e}const R=n=>(n.PATH??"").split(E).filter(U).join(E);function S(n){try{return z(n)}catch{return n}}const b=(n,e)=>n!==null&&n.command===e.command&&
n.args.length===e.args.length&&n.args.every((t,r)=>t===e.args[r]);async function On(n,e,t=true){const r=I(n,e);if(r.state==="plugin")return{kind:"plugin"};if(!an(
n))return{kind:"needs-package"};const o=un(n,e);if(_(e)){if(!r.present)return{kind:"absent"};if(r.state==="added"&&b(r.entry,o))return{kind:"already"};const i=f(
n,e);const k=rn(n,e,o,t);return B(i,k)?{kind:"added"}:{kind:"failed",byHand:JSON.stringify({mcpServers:{[l]:k}}),file:i}}const s=fn(e,o);const a={kind:"failed",
byHand:s.map(h).join(" "),file:null};if(C(n.home)!=="cloud"){if(b(r.entry,o))return{kind:"already"};const i=e==="claude-code"&&r.entry!==null?[y(e)]:[];return{kind:"\
by-hand",byHand:[...i,s].map(k=>k.map(h).join(" ")).join(" && ")}}if(e==="codex-cli"||e==="antigravity"){if(b(r.entry,o))return{kind:"already"};return await v(n,
s)?{kind:"added"}:a}const u=y("claude-code","local");for(const i of M(n))await v(n,u,i);const d=b(r.entry,o);if(!d&&r.entry!==null)await v(n,y("claude-code"));if(!d&&
!await v(n,s))return a;const g=M(n).map(i=>({folder:i,byHand:`cd ${h(i)} && ${u.join(" ")}`}));return g.length>0?{kind:"folders-left",left:g}:{kind:d?"already":
"added"}}async function wn(n,e){if(_(e)){const r=f(n,e);return B(r,null)?{kind:"removed"}:{kind:"failed",byHand:JSON.stringify(l),file:r}}const t=y(e);if(C(n.home)!==
"cloud")return{kind:"by-hand",byHand:t.map(h).join(" ")};return await v(n,t)?{kind:"removed"}:{kind:"failed",byHand:t.map(h).join(" "),file:null}}function _n(n,e){
return _(e)?{file:f(n,e)}:{command:y(e).join(" ")}}const j={"claude-code":"claude","codex-cli":"codex",antigravity:"agy"};const fn=(n,e)=>n==="claude-code"?[j[n],
"mcp","add","--scope","user",l,"--",e.command,...e.args]:[j[n],"mcp","add",l,"--",e.command,...e.args];const y=(n,e="user")=>n==="claude-code"?[j[n],"mcp","remo\
ve","--scope",e,l]:[j[n],"mcp","remove",l];const h=n=>/^[A-Za-z0-9._/:=@+,-]+$/.test(n)?n:`'${n.replace(/'/g,"'\\''")}'`;async function v(n,[e,...t],r){const o=R(
n.env);const s=F({PATH:o},e??"");if(s===null)return false;const a=await Y(s,t,{env:{...n.env,PATH:o,HOME:n.home},timeoutMs:q,noTerminal:true,...r===void 0?{}:{cwd:r}});
return a?.code===0}function B(n,e){const t=L(n);if(t.kind==="refused")return false;if(t.kind==="absent"&&e===null)return true;let r={};try{if(t.kind==="ok"&&t.raw.
trim()!=="")r=JSON.parse(t.raw)}catch{return false}if(!c(r)||r.mcpServers!==void 0&&!c(r.mcpServers))return false;const{[l]:o,...s}=r.mcpServers??{};const a=JSON.
stringify({...r,mcpServers:e===null?s:{...s,[l]:e}},null,2);try{if(t.kind==="ok")G(t.target,D.W_OK);Q(t.target,`${a}
`,t.kind==="ok"?K(t.target).mode&511:384);return true}catch{return false}}export{On as addTools,Pn as entryIsDead,I as readTools,wn as removeTools,b as sameEntry,nn as startsMcp,an as staysPut,An as toolFiles,_n as undoTools,un as wantedEntry,
jn as writtenByConnect};
