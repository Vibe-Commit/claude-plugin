import{spawn as hn}from"node:child_process";import{createHash as wn}from"node:crypto";import{mkdirSync as En,rmSync as Nn,statSync as Sn}from"node:fs";import{join as Y}from"node:path";
import{DIALECTS as nn,runningAgent as An}from"../agents/registry.js";import{readEntries as _n}from"../agents/session_listing.js";import{agentsNamed as vn}from"../args.js";
import{writeFileAtomic as yn}from"../atomic_write.js";import{AGENT_FLAG_NAMES as B,AGENT_NAMES as A,HISTORY_TOOLS as Tn}from"../copy/history_tools.js";import{COMMANDS as en,
READ as z,relativeAge as Rn,SIGNIN as j}from"../copy/index.js";import{RESUME as e}from"../copy/resume.js";import{EXIT as g}from"../exit.js";import{onceStrictRepoSlug as In}from"../git.js";
import{readTools as On}from"../history_tools.js";import{channelCommand as kn,resolveOnPath as tn}from"../install.js";import{modeAt as Mn,personsEnv as Wn}from"../mode.js";
import{mcpUrl as Ln}from"../oauth/discovery.js";import{readWithSession as Fn}from"../oauth/signin.js";import{terminalSafe as P}from"../printable.js";import{resolveProjectKeys as Dn}from"../project.js";
import{closeLastTurn as Un,keepsNewest as bn,quietFor as Gn}from"../resume/close_picked.js";import{load as Cn,PROGRAMS as on,resumeFolder as $n}from"../resume/load.js";
import{compose as Pn,MAX_LOADED_BYTES as Hn,messageBytes as jn,recordedFrom as Z}from"../resume/session_file.js";import{sealKey as Vn}from"../seal_key.js";import{
wrap as H}from"../term.js";import{canAsk as Xn}from"../terminal.js";import{renderVerbHelp as qn}from"../verb_help.js";import{writeLines as _}from"./context.js";
import{STILL_WRITING_MS as Kn}from"./finalize.js";import{arr as Yn,callPage as J,errorCopy as v,fail as y,int as Bn,nextOf as rn,obj as U,PARTIAL_MAX_AGE_MS as zn,
partialName as sn,sealPartial as Zn,stopOnSignal as Jn,stoppedCopy as Qn,str as N,takePartial as xn}from"./read.js";const ne="resume_session";const ee=5;const te=6e4;
const oe=10;const an=/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;const ln=nn.map(({id:n})=>n);function re(n){let l=null;let i=null;for(let o=0;o<
n.length;o+=1){const r=n[o];if(r==="--in"||r.startsWith("--in=")){const s=vn(r==="--in"?n[++o]??"":r.slice("--in=".length),ln);if(!("ids"in s)||s.ids.length!==1)
return"agent";i=s.ids[0]}else if(!r.startsWith("-")){const s=an.exec(r)?.[0];if(s===void 0||l!==null)return"conversation";l=s.toLowerCase()}}return{conversation:l,
agent:i}}const un=({program:n,args:l})=>[n,...l.map(i=>/^[A-Za-z0-9_./:=-]+$/.test(i)?i:`'${i.replaceAll("'",`'\\''`)}'`)].join(" ");async function He(n,l,i){if(l.
includes("--help")||l.includes("-h")){const t="resume";_(n.stdout,qn(t));return g.ok}const o=re(l);if(typeof o==="string"){return y(n,v("RESUME_INVALID_ARGUMENT",
e.usageWhat,o==="agent"?e.badAgentWhy:e.badConversationWhy,e.usageFix,[e.usage]),g.usage)}const r=Ln(n.env);if(r===null){return y(n,v("SIGNIN_SERVICE_NOT_FOUND",
j.noServerWhat,j.noServerRefusedWhy,j.noServerRefusedFix,[j.noServerRefusedCommand]),g.failure)}const s=ln.filter(t=>tn(n.env,on[t])!==null);const f=s.map(t=>A[t]).
join(", ");if(s.length===0)return y(n,{...v("RESUME_NO_AGENT",e.noAgentWhat,e.noAgentWhy,"",[]),fixLabel:""},g.failure);if(o.agent!==null&&!s.includes(o.agent)){
return y(n,v("RESUME_NO_AGENT",e.notInstalledWhat(A[o.agent]),e.installed(f),e.usageFix,[e.rerunCommand(o.conversation,B[s[0]])]),g.failure)}const c=An(n.env,i.
ancestry);const a=Xn(n)&&c===null;const u=nn.find(({id:t})=>t===c)?.sessionIdFromEnv(n.env)??null;const m=i.clock??(()=>performance.now());const k=i.sleep??(t=>new Promise(
p=>setTimeout(p,t)));const V=o.agent===null?null:B[o.agent];const T={startedAt:m(),pages:0,waited:0};const S=t=>({ctx:n,endpoint:r,tool:ne,isPage:p=>t===null?Array.
isArray(p.sessions):Array.isArray(p.turns)&&N(U(p.conversation).conversation_id)!==null,usage:e.usage,read:i.read??Fn,sleep:k,clock:m,rerun:e.rerunCommand(t,V),
used:T});const W=(t,p)=>t.kind==="exit"?t.code:y(n,t.kind==="stopped"?Qn(t,p):v("READ_CONVERSATION_CHANGED",z.changedWhat,z.changedWhy,z.rerunFix,[p]),g.failure);
const L=Dn(n.cwd);const w=L===null?null:In(L.worktree)();let E=o.conversation;if(E===null){const t=L!==null&&w===null;if(t&&!a){return y(n,v("RESUME_REPOSITORY_\
UNKNOWN",e.repositoryUnknownWhat,e.repositoryUnknownWhy,e.nameOneFix,[e.usage]),g.failure)}const p=S(null);const $=await J(p,{...w===null?{}:{repo:w},...u===null?
{}:{caller_session:u}});if($.kind!=="page")return W($,p.rerun);const K=Yn($.doc.sessions).map(U);if(K.length===0){return y(n,v("RESUME_NOTHING_RECORDED",e.nothingWhat(
w??e.everywhere),e.nothingWhy,e.nothingFix,[en.status]),g.failure)}if(t)_(n.stdout,["",...H(e.repositoryUnknown,2)]);const gn=m();const D=a?await se(n,K,w):await ie(
n,S,K,u);if(a)T.startedAt+=m()-gn;if(typeof D!=="string"){if(D===null)return y(n,v("RESUME_NOTHING_RECORDED",e.allRunningWhat,e.allRunningWhy,e.usageFix,[e.usage]),
g.failure);return"kind"in D?W(D,p.rerun):D.code}E=D}const R=S(E);const I=await ae(R,E,i,{cwd:n.cwd});if(typeof I==="number")return I;if("kind"in I)return W(I,R.
rerun);const{recorded:F,earlier:d,last:M,from:b,repo:X}=I;let h=o.agent;if(h===null&&a&&s.length>1){const t=await fn(n,e.openIn(s.map((p,$)=>`${$+1} ${A[p]}`).join(
"  ")),s.length);if(t===null)return dn(n);h=s[t]}h??=s.find(t=>t===c)??s.find(t=>t!==b)??s[0];const G=Pn(F,[...M==="here"?[]:[(M==="local"?e.newestPartNotHere:e.
lastTurnNotHere)(E)],...d===null?[]:[e.earlierNotLoaded(d)]]);const C=await Cn({home:n.home,env:n.env,agent:h,program:tn(n.env,on[h]),cwd:n.cwd,conversation:E,from:b,
messages:G.messages,nowMs:n.now().getTime(),startNothing:!a&&Mn(n.home)!=="cloud"});const Q=F.at(-1)?.turns.filter(t=>t.status!=="served")??[];const O=t=>_(n.stdout,
H(t,2));if(C.loaded){O(e.loaded(G.turnsLoaded,G.turnsTotal,G.turnCut,A[h]));if(F.length>1)O(e.withEarlier(F.length-1))}else O(e.opensWithMessage(A[h]));if(M!=="\
here")O(M==="local"?e.lastTurnLocal:e.lastTurnMissing);if(Q.length>0)O(e.turnsMissing(Q.map(t=>`turn ${t.turn} (${P(t.reason??t.status)})`).join(", ")));if(X!==
null&&X!==w)O(e.otherRepository(P(X),w??e.thisFolder));const x=On(n,h).state;if(x!=="added"&&x!=="plugin"&&(!C.loaded||!G.whole||d!==null)){O(Tn.leftOut(A[h],""));
const t=kn(n.env,n.selfPath,`${en.connect} --agents ${B[h]}`);_(n.stdout,[e.command(t)])}if(!a){_(n.stdout,[e.toOpen(un(C))]);return g.ok}O(e.opening);const q=await(i.
open??ce)(C,n);if(q===0)return g.ok;const[mn,pn]=q===null?[e.didNotStart(A[h]),e.runItFix]:[e.ended(A[h],q),e.openAgainFix];return y(n,v("RESUME_NO_AGENT",mn,"",
pn,[un(C)]),g.failure)}const cn=n=>an.exec(N(n.conversation)??"")?.[0]??"";async function se(n,l,i){const o=n.now().getTime();const r=l.map(a=>{const u=P(N(a.label)??
e.noLabel);const m=Date.parse(N(a.last_at)??"");const k=N(a.agent)??"";return[A[k]??P(k),Number.isNaN(m)?"":Rn(m,o),e.turns(Bn(a.turns_total)??0),u]});const s=a=>Math.
max(...r.map(u=>u[a].length));const f=r.map((a,u)=>`    ${e.row(String(u+1).padStart(2),a[0].padEnd(s(0)),a[1].padEnd(s(1)),a[2].padStart(s(2)),a[3])}`);_(n.stdout,
["",...H(e.heading(i??e.everywhere),2),...f.map(a=>a.length>80?`${a.slice(0,79)}\u2026`:a),""]);const c=await fn(n,e.which,l.length);return c===null?{code:dn(n)}:
cn(l[c])}const dn=n=>{_(n.stdout,["",...H(e.cancelled,2)]);return g.failure};async function fn(n,l,i){for(let o=0;o<oe;o+=1){let r;try{r=(await n.ask(`  ${l}`)).
trim()}catch{return null}if(r==="")return null;if(/^\d{1,3}$/.test(r)&&Number(r)>=1&&Number(r)<=i)return Number(r)-1;_(n.stdout,H(e.notUnderstood(P(r)),2))}return null}
async function ie(n,l,i,o){for(const r of i){const s=cn(r);const f=await J(l(s),{conversation:`conversation:${s}`,turns:"1"});if(f.kind!=="page")return f;const c=N(
U(f.doc.conversation).session_id);if(c===null)return s;const a=Gn(n,c);if(c!==o&&(a===null||a>=Kn))return s}return null}async function ae(n,l,i,o){const{ctx:r}=n;
const s={conversation:`conversation:${l}`};const f=wn("sha256").update(`resume\0${l}`).digest("hex").slice(0,16);const c=$n(r.home);ue(c,r.now().getTime());const a=xn(
Y(c,sn(f)),f,s.conversation,r.home,r.now().getTime());let u=a===null||a.turnNext===null?[]:a.turnDocs;let m=u.length===0?s:a.turnNext;if(u.length>0)_(r.stderr,[
e.resuming(u.length)]);const k=()=>{const T=u.length===0||m===null?null:Vn(r.home,true);if(T===null)return;try{En(c,{recursive:true,mode:448});const S={v:2,key:f,
outlineDocs:[],outlineNext:null,turnDocs:u,requestedTo:0,turnNext:m};yn(Y(c,sn(f)),Zn(S,r.now().getTime(),T),384)}catch{}};const V=(i.onStop??Jn)(k);try{let T=0;
let S=false;let W=u.length>0;let L=false;const w=new Set([l,...Z(u).map(d=>d.conversation)]);while(m!==null){const d=await J(n,m,u.length>0&&rn(u.at(-1))===null);
if(d.kind==="gone"){L=true;break}if(d.kind==="restart"){T+=1;if(T>1)return d;u=[];m=s;w.clear();w.add(l);continue}if(d.kind!=="page"){if(d.kind==="stopped")k();
return d}const M=U(d.doc.conversation);const b=N(M.session_id);if(!W){W=true;if(M.closed===false&&b!==null)S=await(i.close??Un)({...r,cwd:o.cwd},b,te,n.sleep);if(S!==
false)continue}u.push(d.doc);m=rn(d.doc)??le(u,w)}const E=Z(u).reverse();const R=U(u.filter(d=>U(d.conversation).conversation_id===E.at(-1).conversation).at(-1).
conversation);const I=N(R.session_id);const F=R.closed===false?S==="local":I!==null&&bn({...r,cwd:o.cwd},I);return{recorded:E,earlier:L?null:E[0].continuedFrom,
last:F?"local":R.closed===false?"missing":"here",from:N(R.agent)??"",repo:N(R.repo)}}finally{V()}}function le(n,l){const i=Z(n);const o=i.at(-1)?.continuedFrom??
null;if(o===null||i.length>ee||l.has(o)||jn(i)>=Hn)return null;l.add(o);return{conversation:`conversation:${o}`}}function ue(n,l){for(const i of _n(n)??[]){const o=Y(
n,i.name);try{if(i.isFile()&&i.name.startsWith(".partial-")&&l-Sn(o).mtimeMs>zn)Nn(o,{force:true})}catch{}}}function ce({program:n,args:l},i){return new Promise(
o=>{const r=()=>{};process.on("SIGINT",r);const s=c=>{process.off("SIGINT",r);o(c)};const f=hn(n,[...l],{cwd:i.cwd,env:Wn(i.env),stdio:"inherit"});f.on("error",
()=>s(null));f.on("close",(c,a)=>s(c??a))})}export{ee as MAX_EARLIER,ne as RESUME_TOOL,He as resumeVerb};
