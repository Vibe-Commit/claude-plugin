import{DIALECTS as T,runningAgent as B}from"../agents/registry.js";import{COMMANDS as D,shortDate as U}from"../copy/index.js";import{LOCAL as b}from"../copy/local.js";
import{AGENT_FLAG_NAMES as E,AGENT_NAMES as c,HISTORY_TOOLS as o}from"../copy/history_tools.js";import{addTools as _,entryIsDead as W,readTools as h,removeTools as G,
startsMcp as Y,staysPut as j,undoTools as q,writtenByConnect as M}from"../history_tools.js";import{EXIT as $}from"../exit.js";import{channelCommand as X,installThenConnectAgents as z}from"../install.js";
import{machineCapture as J}from"../machine_state.js";import{terminalSafe as g}from"../printable.js";import{paint as P,renderErrorBlock as v,tildePath as A,wrap as p}from"../term.js";
import{canAsk as S}from"../terminal.js";import{lastSendOnMachine as K}from"../state.js";import{writeLines as L}from"./context.js";function hn(n,e,r,s,i){if(e===
void 0)return null;const l=T.find(({id:a})=>s===`--agent=${a}`)?.id;return{named:r,running:()=>l??B(n.env,e.ancestry),setUp:i,add:[],remove:[],gained:[],missed:false,
uploaded:[]}}const w=n=>T.map(({id:e})=>h(n,e));const k=n=>n.state==="added"||n.state==="plugin";const Q=n=>n.map(e=>E[e]).join(",");const I=(n,e)=>X(n.env,n.selfPath,
`${D.connect} --agents ${e}`);const V=10;async function kn(n,e,r){if(e.named!==null){e.add=e.named;return true}if(!S(n)){const t=e.setUp?null:e.running();if(t!==
null&&t!=="unknown"&&h(n,t).state!=="off")e.add=[t];return true}const s=w(n).filter(t=>t.present);if(r==="no"||r==="unless-some-have"&&s.some(k))return true;const i=s.
filter(t=>t.state!=="plugin");if(i.length===0)return true;const l=!e.setUp;const a=t=>t.state==="plugin"?o.byPlugin:t.state==="added"?o.has:"";L(n.stdout,["",...p(
o.heading,2),"",...s.map(t=>`    ${String(i.indexOf(t)+1||" ")}  ${c[t.agentId].padEnd(14)}${P(n.colour,"muted",a(t))}`.trimEnd()),"",...p(o.access,2),""]);for(let t=0;t<
V;t+=1){let f;try{f=await n.ask(`  ${o.answers(l)}`)}catch{return false}const m=Z(f,i,l);if(typeof m==="string"){L(n.stdout,p(o.notUnderstood(g(m)),2));continue}
if(m===null)return true;e.add=m.map(d=>d.agentId);const u=d=>k(d)||d.entry!==null&&Y(d.entry);e.remove=i.filter(d=>u(d)&&!m.includes(d)).map(d=>d.agentId);return true}
return false}function Z(n,e,r){const s=n.toLowerCase().split(/[\s,]+/).filter(l=>l!=="");if(s.length===0)return r?e:null;if(s.length===1&&s[0]===o.all)return e;
if(s.length===1&&s[0]===o.none)return[];const i=new Set;for(const l of s){const a=/^\d+$/.test(l)?e[Number(l)-1]:void 0;if(a===void 0)return l;i.add(a)}return e.
filter(l=>i.has(l))}function C(n){return w(n).filter(({state:e,entry:r})=>M(r)&&(e==="plugin"||r!==null&&W(r)&&j(n))).map(({agentId:e})=>e)}const wn=(n,e)=>e!==
null&&e.add.length+e.remove.length+C(n).length>0;const yn=(n,e)=>n===$.ok&&e?.missed===true?$.failure:n;async function Tn(n,e){if(e===null)return;const r=[];const s=[];
const i=[];const l=(t,f)=>void r.push(`    ${c[t].padEnd(14)}${f}`);const a=C(n);for(const{id:t}of T){const f=h(n,t);const m=f.state==="plugin"&&M(f.entry);const u=e.
remove.includes(t)||m;if(!u&&!e.add.includes(t)&&!a.includes(t))continue;const d=u?await G(n,t):await _(n,t,e.add.includes(t));const O=d.kind==="added"&&h(n,t).
state==="off";if((d.kind==="added"||d.kind==="folders-left")&&f.state!=="added"&&!O)e.gained.push(t);if(d.kind==="needs-package")i.push(t);if(e.named?.includes(
t)===true&&!["added","already","plugin","removed","by-hand"].includes(d.kind))e.missed=true;l(t,O?o.stillOff:m&&d.kind==="removed"?o.byPlugin:x(d,u));if(d.kind===
"failed")s.push("",...nn(n,t,d,u));if(d.kind==="by-hand"){const y=(u?b.toolsOutByHand:b.toolsByHand)(c[t]);s.push("",...v({kind:"warn",what:y,why:[],fixLabel:o.
runThis,fixes:[g(d.byHand)]},n.colour))}if(d.kind==="folders-left"){for(const{folder:y,byHand:F}of d.left){const N=o.folderLeftWhat(c[t],g(A(y,n.home)));s.push(
"",...v({kind:"warn",what:N,why:[],fixLabel:o.runThis,fixes:[g(F)]},n.colour))}}}if(r.length===0)return;if(i.length>0){const t=i.map(f=>c[f]).join(" and ");s.push(
"",...p(o.packageFirst(t),2),`    ${P(n.colour,"accent",z(Q(i)))}`)}L(n.stdout,["",...p(o.reportHeading,2),...r,...s])}function x(n,e){switch(n.kind){case"added":
return o.added;case"already":return o.already;case"removed":return o.removed;case"plugin":return o.byPlugin;case"needs-package":return o.needsPackage;case"absen\
t":return o.absent;case"by-hand":return b.byHand;case"folders-left":return o.foldersLeft;case"failed":return e?o.notRemoved:o.failed}}function nn(n,e,r,s){const i=r.
file===null?null:A(r.file,n.home);const l=i===null?o.runThis:s?o.removeFromFile(i):o.addToFile(i);const a=(s?o.notRemovedWhat:o.failedWhat)(c[e]);return v({kind:"\
warn",what:a,why:[],fixLabel:l,fixes:[g(r.byHand)]},n.colour)}function bn(n,e){const r=[];for(const s of e.gained){const i=q(n,s);const l=c[s];r.push("",...p(o.
canRead(l),2),...p("command"in i?o.undo(l,i.command):o.undoInFile(l,A(i.file,n.home)),2))}return r}function vn(n,e){if(e.named!==null||e.add.length>0)return null;
const r=e.running();if(r!==null&&r!=="unknown"){return k(h(n,r))?null:o.leftOut(c[r],I(n,E[r]))}return e.setUp||w(n).some(k)?null:o.notRecognized(I(n,o.anyAgent))}
const H=n=>n!=="cursor";const R=n=>w(n).filter(k).map(({agentId:e})=>e).filter(H);function An(n,e){if(e===null)return null;const r=en(n,e.uploaded,e.gained,e.running);
if(r!==null)return r;if(J(n.home).kind!=="on")return null;const s=e.gained.find(H);if(e.setUp||K(n.home)!==null)return s===void 0?null:o.startThenRecall(c[s]);if(s!==
void 0)return o.nothingYetStart(c[s]);const i=R(n);const l=S(n)?null:e.running();const a=i.find(t=>t===l)??i[0];return a===void 0?null:o.nothingYet(c[a])}function en(n,e,r,s){
const i=R(n);const l=[...e].sort((u,d)=>d.atMs-u.atMs);if(i.length===0||l[0]===void 0)return null;const a=S(n)?null:s();const t=i.find(u=>u===a)??i.find(u=>u!==
l[0]?.agent)??i[0];const f=l.find(({agent:u})=>u!==t)??l[0];const m=o.question(c[f.agent],g(f.where),U(f.atMs,n.now().getTime()));return(r==="all"||r.includes(t)?
o.startThenAsk:o.ask)(c[t],m)}export{Tn as applyTools,kn as chooseTools,An as nextStep,en as recallStep,hn as startTools,yn as toolsExit,vn as toolsLeftOut,wn as toolsToDo,bn as unaskedToolsLines};
