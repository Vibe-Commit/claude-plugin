import{createHash as Le,createHmac as ie,timingSafeEqual as we}from"node:crypto";import{execFileSync as z}from"node:child_process";import{existsSync as H,lstatSync as K,
mkdirSync as ue,readdirSync as Te,readFileSync as ae,realpathSync as ke,renameSync as ce,rmSync as O}from"node:fs";import{join as L}from"node:path";import{writeFileAtomic as ve}from"../atomic_write.js";
import{READ as r,SIGNIN as b,WHY as m}from"../copy/index.js";import{gitEnv as Y}from"../git_env.js";import{EXIT as g}from"../exit.js";import{channelCommand as be,
readSignInCommandFor as J}from"../install.js";import{mcpUrl as Oe}from"../oauth/discovery.js";import{readWithSession as Fe}from"../oauth/signin.js";import{terminalSafe as le}from"../printable.js";
import{wrap as Ce}from"../term.js";import{sealKey as de}from"../seal_key.js";import{spawnTimeoutMs as Z}from"../spawn_budget.js";import{renderVerbHelp as Me}from"../verb_help.js";
import{writeFailure as $e,writeLines as C}from"./context.js";const Ve="read_conversation";const Ue=50;const fe=256*1024;const Ge=200;const Pe=90;const pe=1;const he=10;
const me=100;const Be=2e3;const je=60*60*1e3;const qe=60*1e3;const Xe=".probe";const Q=8;const ze=15e3;const $=5e3;const He=/^[A-Za-z0-9_.:-]{1,256}$/;const Ke=/^([1-9][0-9]{0,6})(?:-([1-9][0-9]{0,6}))?$/;
const Ye=["compact","prompts"];const Je=new Set(["served","erased","unavailable","pending"]);function Ze(e){let t=null;let i=0;let n=null;let o="";let s="compac\
t";for(let u=0;u<e.length;u+=1){const a=e[u];const h=a.indexOf("=");const p=a.startsWith("--")&&h!==-1?a.slice(0,h):a;const d=()=>a.startsWith("--")&&h!==-1?a.slice(
h+1):e[++u]??"";if(p==="--turns"){o=d();const c=Ke.exec(o);const _=c===null?NaN:Number(c[1]);const f=c===null?NaN:c[2]===void 0?_:Number(c[2]);n=c===null||f<_?"\
bad":{from:_,to:f}}else if(p==="--view"){const c=d();s=Ye.includes(c)?c:"bad"}else if(!a.startsWith("-")){i+=1;if(t===null)t=a}}return{conversation:t,positionals:i,
turns:n,turnsArg:o,view:s}}function Qe(e,t){return r.rerunCommand(t)+(e.turns===null?"":` --turns ${e.turnsArg}`)+(e.view==="compact"?"":` --view ${e.view}`)}function x(e,t,i,n,o){
return{code:e,what:t,why:[i],fixLabel:n,fixes:o}}function E(e,t,i){$e(e,{kind:"bad",...t,fixes:t.fixes.map(n=>be(e.env,e.selfPath,n))});return i}function et(e,t,i){
switch(t.kind){case"no-session":return E(e,x("NOT_SIGNED_IN",m.signedOutWhat,m.signedOutWhy,m.signedOutFix,[J(e.env,e.selfPath)]),g.notConnected);case"expired":
return E(e,x("SIGNIN_ENDED",b.expiredWhat,b.expiredWhy,b.expiredFix,[J(e.env,e.selfPath)]),g.notConnected);case"busy":return E(e,x("SIGNIN_BUSY",b.busyWhat,b.busyWhy,
b.busyFix,[i]),g.failure);case"unreachable":return E(e,x("RECORD_SERVICE_UNREACHABLE",m.unreachableWhat,m.unreachableWhy,m.readFix,[i]),g.failure);case"malforme\
d":case"ok":return E(e,x("RECORD_ANSWER_UNREADABLE",m.malformedWhat,m.malformedWhy,m.readFix,[i]),g.failure)}}const W=e=>e!==null&&typeof e==="object"&&!Array.isArray(
e)?e:{};const F=e=>Array.isArray(e)?e:[];const D=e=>typeof e==="string"?e:null;const V=e=>typeof e==="number"&&Number.isInteger(e)?e:null;const B=e=>typeof e===
"string"?le(e):"";const ee=e=>typeof e==="string"?le(e,true).split("\n"):[];const S=e=>JSON.stringify(B(e));function j(e,t,i){if(e===""||e.length>i)return false;
for(const n of e){const o=n.charCodeAt(0);const s=o>=48&&o<=57||o>=65&&o<=90||o>=97&&o<=122;if(!s&&!t.includes(n))return false}return true}const q=e=>typeof e===
"string"&&j(e,"-:.TZ+",40)?e:S(e);const ge=e=>typeof e==="string"&&e.startsWith("vrr_")&&j(e,"._-",256)?e:S(e);const xe=e=>typeof e==="string"&&j(e,"-",64)?e:S(
e);const tt=e=>typeof e==="string"&&j(e,"",64)?e.slice(0,12):"";function Ee(e){const t=W(e.version);const i=D(t.capture_id);const n=D(t.captured_at);if(i===null||
n===null)return null;return{captureId:i,capturedAt:n,turnsTotal:V(t.turns_total)}}function _e(e){const[t,i]=[W(e.conversation),W(e.version)];return D(t.conversation_id)!==
null&&t.closed===false&&i.capture_id===null&&i.turns_total===0}function ye(e,t){return{v:2,key:e,outlineDocs:[],outlineNext:{conversation:t},turnDocs:[],requestedTo:0,
turnNext:null}}async function Ne(e,t,i=false){let n=0;const o=()=>e.clock()-e.used.startedAt;for(;;){if(e.used.pages>=Be)return{kind:"exit",code:E(e.ctx,x("RECO\
RD_ANSWER_UNREADABLE",m.malformedWhat,m.malformedWhy,m.readFix,[e.rerun]),g.failure)};if(o()>=me*1e3)return{kind:"stopped",reason:"time",seconds:0};const s=await e.
read(e.endpoint,e.tool,t,{home:e.ctx.home,fetch,nowMs:()=>e.ctx.now().getTime(),read:{fetch,timeoutMs:ze}});switch(s.kind){case"not-authorized":return{kind:"exi\
t",code:et(e.ctx,s.authorized,e.rerun)};case"unauthorized":return{kind:"exit",code:E(e.ctx,x("NOT_SIGNED_IN",m.signedOutWhat,m.signedOutWhy,m.signedOutFix,[J(e.
ctx.env,e.ctx.selfPath)]),g.notConnected)};case"unreachable":return{kind:"exit",code:E(e.ctx,x("RECORD_SERVICE_UNREACHABLE",m.unreachableWhat,m.unreachableWhy,m.
readFix,[e.rerun]),g.failure)};case"rpc-error":return{kind:"exit",code:E(e.ctx,x("RECORD_SERVICE_ERROR",m.serverErrorWhat,m.serverErrorWhy,m.readFix,[e.rerun]),
g.failure)};case"malformed":return{kind:"exit",code:E(e.ctx,x("RECORD_ANSWER_UNREADABLE",m.malformedWhat,m.malformedWhy,m.readFix,[e.rerun]),g.failure)};case"ok":
break}const u=W(s.document);if(s.isError){const a=D(u.error);if(a==="rate_limited"){const h=V(u.retry_after_seconds);const p=Math.max(pe,h??pe);n+=1;if(h===null)
return{kind:"stopped",reason:"noNumber",seconds:0};if(n>he)return{kind:"stopped",reason:"inRow",seconds:p};if(e.used.waited+p>Pe)return{kind:"stopped",reason:"w\
ait",seconds:p};if(o()+p*1e3>me*1e3)return{kind:"stopped",reason:"time",seconds:p};C(e.ctx.stderr,[r.waiting(p)]);await e.sleep(p*1e3);e.used.waited+=p;continue}
if(a==="cursor_stale")return{kind:"restart",saved:false};if(a==="not_found"&&i)return{kind:"gone"};if(a==="not_found")return{kind:"exit",code:E(e.ctx,x("READ_NO\
T_FOUND",r.notFoundWhat,r.notFoundWhy,r.notFoundFix,[r.findCommand]),g.failure)};if(a==="invalid_arguments"){return{kind:"exit",code:E(e.ctx,x("READ_INVALID_ARG\
UMENT",r.invalidWhat,B(u.detail)||r.invalidWhy,r.usageFix,[e.usage]),g.usage)}}return{kind:"exit",code:E(e.ctx,x("RECORD_SERVICE_ERROR",m.serverErrorWhat,m.serverErrorWhy,
m.readFix,[e.rerun]),g.failure)}}if(!e.isPage(u)||D(u.read_id)===null){return{kind:"exit",code:E(e.ctx,x("RECORD_ANSWER_UNREADABLE",m.malformedWhat,m.malformedWhy,
m.readFix,[e.rerun]),g.failure)}}e.used.pages+=1;return{kind:"page",doc:u}}}function Ae(e){const t=W(e.next);if(t.action!=="continue")return null;const i=W(t.call);
return Object.keys(i).length===0?null:i}function Re(e){const t=[];for(const i of e){for(const n of F(W(i.outline).turns)){const o=W(n);const s=V(o.turn);if(s===
null)continue;t.push({turn:s,at:D(o.at)??"",prompt:B(o.prompt)})}}return t}function nt(e,t,i){const n=[];for(const a of e)if(a.turn>i&&(t===null||a.turn>=t.from&&
a.turn<=t.to))n.push(a.turn);if(n.length===0)return null;n.sort((a,h)=>a-h);const o=n.slice(0,Ue);const s=o[0];const u=o[o.length-1];return{text:s===u?String(s):
`${s}-${u}`,to:u}}function rt(e,t){const i=new Map(t.map(n=>[n.turn,n.at]));for(const n of e.turnDocs){for(const o of F(n.turns)){const s=W(o);const u=V(s.turn);
if(u!==null&&i.get(u)!==(D(s.at)??""))return false}}return true}async function ot(e,t,i,n,o){while(t.outlineNext!==null){const u=await Ne(e,t.outlineNext);if(u.
kind!=="page")return u;t.outlineDocs.push(u.doc);t.outlineNext=Ae(u.doc)}const s=Re(t.outlineDocs);if(t.resumed===true){if(!rt(t,s))return{kind:"restart",saved:true};
delete t.resumed}for(;;){if(t.turnNext===null){const a=nt(s,o,t.requestedTo);if(a===null)return"done";t.requestedTo=a.to;t.turnNext={conversation:i,turns:a.text,
view:n}}const u=await Ne(e,t.turnNext);if(u.kind!=="page")return u;t.turnDocs.push(u.doc);t.turnNext=Ae(u.doc)}}function st(e){const t=Re(e.outlineDocs);const i=new Map;
for(const s of e.turnDocs)it(i,s);const n=new Map(t.map(s=>[s.turn,s.at]));for(const s of i.values())if(n.get(s.turn)!==s.at)return"restart";const o=[...e.outlineDocs,
...e.turnDocs].map(Ee).filter(s=>s!==null);o.sort((s,u)=>s.capturedAt<u.capturedAt?-1:s.capturedAt>u.capturedAt?1:0);return{first:e.outlineDocs[0],outline:t,turns:[
...i.values()].sort((s,u)=>s.turn-u.turn),firstVersion:o[0],lastVersion:o[o.length-1]}}function it(e,t){for(const i of F(t.turns)){const n=W(i);const o=V(n.turn);
if(o===null)continue;const s=typeof n.prompt==="string"?n.prompt:"";const u=F(n.prose).filter(f=>typeof f==="string");const a=F(n.tool_calls).map(W);const h=a.map(
f=>({name:D(f.name)??"",target:D(f.target)??"",outcome:D(f.outcome)??"",error:D(f.error)}));const p=F(n.folds).filter(f=>typeof f==="string");const d=F(n.elided).
map(f=>({text:D(W(f).text)??"",fix:D(W(f).fix)??""}));const c=e.get(o);if(c===void 0){const f=D(n.status)??"";e.set(o,{turn:o,at:D(n.at)??"",status:Je.has(f)?f:
"unavailable",reason:D(n.reason),marker:t.read_id,filesWritten:F(n.files_written).filter(v=>typeof v==="string"),filesTotal:V(n.files_written_total)??0,commit:n.
commit,prompt:s,prose:[...u],tools:h,folds:p,elided:d});continue}c.prompt+=s;if(n.prose_continued===true&&u.length>0&&c.prose.length>0)c.prose[c.prose.length-1]+=
u.shift();c.prose.push(...u);let _=h;if(a.length>0&&a[0].continued===true&&c.tools.length>0){const f=c.tools[c.tools.length-1];f.name+=h[0].name;f.target+=h[0].
target;f.outcome+=h[0].outcome;if(h[0].error!==null)f.error=(f.error??"")+h[0].error;_=h.slice(1)}c.tools.push(..._);c.folds.push(...p);c.elided.push(...d)}}function ut(e,t){
const i=s=>s>="a"&&s<="z"||s>="0"&&s<="9";let n="";for(const s of e.slice(0,200).toLowerCase().normalize("NFKD")){if(n.length>=48)break;if(i(s))n+=s;else if(n!==
""&&!n.endsWith("-"))n+="-"}while(n.endsWith("-"))n=n.slice(0,-1);let o="";for(const s of t.slice(0,64).toLowerCase())if(i(s)&&o.length<8)o+=s;return`${n===""?"\
conversation":n}-${o===""?"x":o}`}const te=e=>e.map(t=>t===""?">":`> ${t}`);function at(e){const t=e.filesWritten.slice(0,20).map(S);const i=e.filesTotal===0&&t.
length===0?r.nothingWritten:t.join(", ")+(e.filesTotal>t.length?r.andMore(e.filesTotal-t.length):"");const n=[r.turnHeading(e.turn,q(e.at),ge(e.marker)),r.turnFacts(
i,tt(e.commit)),""];if(e.status!=="served")return[...n,r.notServed(e.status,e.reason===null?null:S(e.reason)),""];if(e.prompt!=="")n.push(r.promptLabel,...te(ee(
e.prompt)),"");if(e.tools.length>0){n.push(r.toolsLabel);for(const o of e.tools)n.push(r.toolLine(S(o.name),o.target===""?"":S(o.target),o.outcome===""?"":S(o.outcome),
o.error===null?null:S(o.error)));n.push("")}if(e.prose.length>0)n.push(r.answerLabel,...te(e.prose.flatMap(o=>[...ee(o),""]).slice(0,-1)),"");for(const o of e.folds)
n.push(r.foldLine(S(o)));for(const o of e.elided)n.push(r.elidedLine(S(o.text),o.fix===""?"":S(o.fix)));if(e.folds.length+e.elided.length>0)n.push("");return n}
function ct(e,t,i){const n=W(e.first.conversation);const o=ge(e.first.read_id);const s=e.turns.map(at);const u=[r.markerLine(o),r.title,r.labelLine(S(n.label)),
"",...te(ee(e.first.notice)),"",r.factsLine(S(n.repo),S(n.agent),S(n.captured_by)),r.versionLine(xe(e.firstVersion.captureId),q(e.firstVersion.capturedAt)),...e.
lastVersion.captureId===e.firstVersion.captureId?[]:[r.laterVersionLine(xe(e.lastVersion.captureId),q(e.lastVersion.capturedAt))],r.viewLine(t,e.turns.length,e.
lastVersion.turnsTotal??e.outline.length,n.closed===true)];const a=u.length;u.push("","",r.indexLabel);const h=l=>{l[a]=r.renderedLine(i,String(l.length));return`${l.
join("\n")}
`};const p=Math.max(1,Math.ceil(e.turns.length/Ge));const d=new Map(e.outline.map(l=>[l.turn,l]));const c=(l,A)=>{const y=l[0];const R=l[l.length-1];const I=d.get(
y.turn);return r.indexLine(y.turn,R.turn,A,q(y.at),I===void 0||I.prompt===""?"":S(I.prompt),y.status)};const _=s.reduce((l,A)=>l+Buffer.byteLength(`${A.join("\n")}\

`),0);if(_<=fe){const l=Math.ceil(e.turns.length/p);let A=u.length+l+2;const y=[];for(const I of s){y.push(A);A+=I.length}const R=[];for(let I=0;I<e.turns.length;I+=
p){const T=Math.min(I+p,e.turns.length)-1;R.push(c(e.turns.slice(I,T+1),r.linesRange(y[I],y[T]+s[T].length-1)))}return{index:h([...u,...R,"",...s.flat()]),parts:[],
indexLines:R,indexEnd:u.length+R.length,marker:o}}const f=[];let v=0;for(const[l,A]of s.entries()){const y=Buffer.byteLength(`${A.join("\n")}
`);const R=f[f.length-1];if(R===void 0||v+y>fe){f.push({turns:[e.turns[l]],sections:[A]});v=y}else{R.turns.push(e.turns[l]);R.sections.push(A);v+=y}}const U=[];
const G=[];for(const l of f){const A=r.partName(l.turns[0].turn,l.turns[l.turns.length-1].turn);let y=3;const R=[r.markerLine(o),r.partHeading(l.turns[0].turn,l.
turns[l.turns.length-1].turn),""];for(const[I,T]of l.sections.entries()){G.push({turn:l.turns[I],where:r.inPart(A,y+1,y+T.length)});R.push(...T);y+=T.length}U.push(
{name:A,text:`${R.join("\n")}
`})}const P=[];for(let l=0;l<G.length;l+=p){const A=G.slice(l,l+p);P.push(c(A.map(y=>y.turn),A.map(y=>y.where).join("; ")))}const M=[...u,...P];return{index:h(M),
parts:U,indexLines:P,indexEnd:M.length,marker:o}}function lt(e){try{const t=z("git",["rev-parse","--show-toplevel"],{cwd:e,encoding:"utf8",stdio:["ignore","pipe",
"ignore"],timeout:Z($)??$,env:Y()}).trim();return t===""?e:t}catch{return e}}function dt(e){try{const t=z("git",["rev-parse","--is-inside-work-tree"],{cwd:e,encoding:"\
utf8",stdio:["ignore","pipe","ignore"],timeout:Z($)??$,env:Y()});return t.trim()==="true"}catch{return false}}function We(e,t){if(t.length===0||!dt(e))return true;
let i;try{i=z("git",["check-ignore","-z","--stdin"],{cwd:e,input:`${t.join("\0")}\0`,encoding:"utf8",stdio:["pipe","pipe","ignore"],timeout:Z($)??$,maxBuffer:64*
1024*1024,env:Y()})}catch{return false}const n=new Set(i.split("\0"));return t.every(o=>n.has(o))}function ft(e,t,i,n,o){const s=L(t,r.folder);const u=L(s,r.subfolder);
const a=(c,_,f,v)=>({kind:"refused",copy:x(c,_,f,v,[n])});const h=c=>{try{return ke(c)}catch{return c}};if(h(t)===h(e.home))return a("READ_NO_WORKSPACE",r.noWorkspaceWhat,
r.noWorkspaceWhy,r.noWorkspaceFix);for(const c of[s,u]){let _=null;try{_=K(c)}catch{_=null}if(_!==null&&(_.isSymbolicLink()||!_.isDirectory()))return a("READ_FO\
LDER_IS_LINK",r.folderLinkWhat,r.folderLinkWhy(c),r.folderLinkFix);if(_===null)ue(c,{mode:448})}const p=L(s,".gitignore");let d=null;try{const c=K(p);if(c.isSymbolicLink()||
!c.isFile())return a("READ_FOLDER_IS_LINK",r.folderLinkWhat,r.folderLinkWhy(p),r.folderLinkFix);d=ae(p,"utf8")}catch{d=null}if(d===null)i(p,r.gitignore);else if(!d.
split("\n").some(c=>c.trim()==="*"))i(p,`${d}${d===""||d.endsWith("\n")?"":"\n"}${r.gitignore}`);if(!We(t,o.map(c=>L(u,c))))return a("READ_FOLDER_NOT_IGNORED",r.
notIgnoredWhat,r.notIgnoredWhy(u),r.notIgnoredFix);return{kind:"ok",dir:u}}const pt=(e,t)=>ve(e,t,384);function ht(e){try{process.kill(e,0);return true}catch(t){
return t.code==="EPERM"}}function mt(e,t){for(const i of Te(e)){if(!i.startsWith(`${t}.`))continue;const n=i.slice(t.length+1);const o=n.indexOf(".");const s=Number(
n.slice(0,o));const u=n.slice(o+1);if(o<=0||!Number.isInteger(s)||u!=="tmp"&&u!=="old"||ht(s))continue;O(L(e,i),{recursive:true,force:true})}}function gt(e,t,i,n,o){
mt(e,t);const s=L(e,`${t}.md`);const u=L(e,t);if(i.parts.length===0){n(s,i.index);if(H(u))O(u,{recursive:true,force:true});return s}const a=`${u}.${process.pid}\
.tmp`;O(a,{recursive:true,force:true});ue(a,{mode:448});try{n(L(a,r.indexName),i.index);for(const d of i.parts)n(L(a,d.name),d.text)}catch(d){O(a,{recursive:true,
force:true});throw d}const h=`${u}.${process.pid}.old`;const p=H(u);if(p)o(u,h);try{o(a,u)}catch(d){if(p)ce(h,u);O(a,{recursive:true,force:true});throw d}O(h,{recursive:true,
force:true});if(H(s))O(s,{force:true});return L(u,r.indexName)}function xt(e){return`'${e.split("'").join("'\\''")}'`}function Se(e){return`.partial-${e}.json`}
function Et(e,t,i){const n=JSON.stringify({v:e.v,key:e.key,savedAt:t,turnDocs:e.turnDocs,requestedTo:e.requestedTo,turnNext:e.turnNext});return JSON.stringify({
mac:ie("sha256",i).update(n).digest("hex"),body:n})}function _t(e,t,i,n,o){let s;try{if(!K(e).isFile())return null;s=ae(e,"utf8")}catch{return null}O(e,{force:true});
const u=de(n,false);if(u===null)return null;try{const a=JSON.parse(s);if(typeof a.body!=="string"||typeof a.mac!=="string")return null;const h=ie("sha256",u).update(
a.body).digest();const p=Buffer.from(a.mac,"hex");if(p.length!==h.length||!we(p,h))return null;const d=JSON.parse(a.body);if(d.v!==2||d.key!==t||typeof d.savedAt!==
"number"||d.savedAt>o+qe||o-d.savedAt>je)return null;if(!Array.isArray(d.turnDocs)||typeof d.requestedTo!=="number")return null;const c=d.turnNext===null?null:W(
d.turnNext);return{v:2,key:t,outlineDocs:[],outlineNext:{conversation:i},turnDocs:d.turnDocs.map(W),requestedTo:d.requestedTo,turnNext:c,resumed:true}}catch{return null}}
function yt(e){const t=i=>{e();process.exit(i==="SIGINT"?130:143)};process.once("SIGINT",t);process.once("SIGTERM",t);return()=>{process.off("SIGINT",t);process.
off("SIGTERM",t)}}function Nt(e,t){switch(e.reason){case"wait":return x("READ_RATE_LIMITED",r.rateLimitedWhat,r.rateLimitedWhy(e.seconds),r.resumeFix(e.seconds),
[t]);case"inRow":return x("READ_RATE_LIMITED",r.rateLimitedWhat,r.inRowWhy(he),r.resumeFix(e.seconds),[t]);case"noNumber":return x("READ_RATE_LIMITED",r.rateLimitedWhat,
r.noNumberWhy,r.resumeLaterFix,[t]);case"time":return x("READ_TIME_LIMIT",r.timeLimitWhat,r.timeLimitWhy,r.resumeNowFix,[t])}}async function Vt(e,t,i={}){if(t.includes(
"--help")||t.includes("-h")){const N="read";C(e.stdout,Me(N));return g.ok}const n=Ze(t);if(n.conversation===null||!He.test(n.conversation)){return E(e,x("READ_N\
EEDS_CONVERSATION",r.usageWhat,r.usageWhy,r.usageFix,[r.usageCommand]),g.usage)}if(n.positionals>1){return E(e,x("READ_INVALID_ARGUMENT",r.invalidWhat,r.oneValueWhy,
r.usageFix,[r.usageCommand]),g.usage)}if(n.turns==="bad"||n.view==="bad"){return E(e,x("READ_INVALID_ARGUMENT",r.invalidWhat,n.turns==="bad"?r.badTurnsWhy:r.badViewWhy,
r.usageFix,[r.usageCommand]),g.usage)}const o=n.conversation;const s=n.view;const u=n.turns;const a=Qe(n,o);const h=Oe(e.env);if(h===null){return E(e,x("SIGNIN_\
SERVICE_NOT_FOUND",b.noServerWhat,b.noServerRefusedWhy,b.noServerRefusedFix,[b.noServerRefusedCommand]),g.failure)}const p=i.writeFile??pt;const d=(i.workspace??
lt)(e.cwd);const c=Le("sha256").update(`${o}\0${s}\0${n.turnsArg}`).digest("hex").slice(0,16);let _;try{_=ft(e,d,p,a,[Xe,Se(c)])}catch{return E(e,x("READ_WRITE_\
FAILED",r.writeFailedWhat,r.writeFailedWhy(L(d,r.folder)),r.rerunFix,[a]),g.failure)}if(_.kind==="refused")return E(e,_.copy,g.failure);const f=_.dir;const v=L(
f,Se(c));const U=i.clock??(()=>performance.now());const G=i.sleep??(N=>new Promise(k=>setTimeout(k,N)));const P={ctx:e,endpoint:h,tool:Ve,isPage:N=>Ee(N)!==null||
_e(N),usage:r.usageCommand,read:i.read??Fe,sleep:G,clock:U,rerun:a,used:{startedAt:U(),pages:0,waited:0}};const M=_t(v,c,o,e.home,e.now().getTime());if(M!==null)
C(e.stderr,[r.resuming(M.turnDocs.length)]);let l=M??ye(c,o);const A=()=>{if(l.turnDocs.length===0&&l.turnNext===null)return false;const N=de(e.home,true);if(N===
null)return false;try{p(v,Et(l,e.now().getTime(),N));return true}catch{return false}};const y=(i.onStop??yt)(()=>{if(A())C(e.stderr,[r.savedOnStop])});let R=null;
try{let N=0;while(R===null){const k=await ot(P,l,o,s,u);let oe=true;if(k==="done"){if(_e(l.outlineDocs[0])){C(e.stdout,Ce(r.noTurnYet,2));return g.ok}const se=st(
l);if(se!=="restart"){R=se;continue}}else if(k.kind==="exit"){return k.code}else if(k.kind==="stopped"){A();return E(e,Nt(k,a),g.failure)}else if(k.saved){oe=false;
C(e.stderr,[r.savedStale])}if(oe)N+=1;if(N>1)return E(e,x("READ_CONVERSATION_CHANGED",r.changedWhat,r.changedWhy,r.rerunFix,[a]),g.failure);l=ye(c,o)}}finally{y()}
const I=W(R.first.conversation);const T=ut(B(I.label),B(I.conversation_id)||o);const w=ct(R,s,e.now().toISOString());const ne=w.parts.length===0?[L(f,`${T}.md`)]:
[L(f,T,r.indexName),...w.parts.map(N=>L(f,T,N.name))];if(!We(d,ne)){return E(e,x("READ_FOLDER_NOT_IGNORED",r.notIgnoredWhat,r.notIgnoredWhy(ne[0]),r.notIgnoredFix,
[a]),g.failure)}let X;try{X=gt(f,T,w,p,i.rename??ce)}catch{return E(e,x("READ_WRITE_FAILED",r.writeFailedWhat,r.writeFailedWhy(f),r.rerunFix,[a]),g.failure)}O(v,
{force:true});const re=N=>N.split("\n").length-1;const Ie=re(w.index)+w.parts.reduce((N,k)=>N+re(k.text),0);const De=Buffer.byteLength(w.index)+w.parts.reduce((N,k)=>N+
Buffer.byteLength(k.text),0);C(e.stdout,[r.markerLine(w.marker),r.wroteLine(X),r.sizeLine(Ie,Math.ceil(De/4),w.parts.length),"",...w.indexLines.slice(0,Q),...w.
indexLines.length>Q?[r.moreIndex(w.indexLines.length-Q)]:[],"",r.nextLine(r.headCommand(String(w.indexEnd),xt(X)))]);return g.ok}export{he as MAX_CONSECUTIVE_WAITS,fe as MAX_FILE_BYTES,Ge as MAX_INDEX_LINES,Be as MAX_PAGES,me as MAX_RUN_SECONDS,Pe as MAX_TOTAL_WAIT_SECONDS,Ue as MAX_TURNS_PER_CALL,
pe as MIN_WAIT_SECONDS,je as PARTIAL_MAX_AGE_MS,Ve as READ_TOOL,He as TOKEN_RE,F as arr,Ne as callPage,x as errorCopy,E as fail,ut as fileStem,V as int,B as line1,
Ae as nextOf,W as obj,Se as partialName,Vt as readVerb,ct as renderConversation,Et as sealPartial,yt as stopOnSignal,Nt as stoppedCopy,D as str,_t as takePartial};
