import{existsSync as H,realpathSync as V}from"node:fs";import{readEntries as z}from"../agents/session_listing.js";import{DIALECTS as P}from"../agents/registry.js";
import{COMMANDS as J,SCAN as a,shortDate as K}from"../copy/index.js";import{connectCommandFor as L}from"../install.js";import{renderVerbHelp as X}from"../verb_help.js";
import{normalizeSlug as q}from"../consent.js";import{EXIT as C}from"../exit.js";import{firstReflogSeconds as Q,gitProbe as Y,resolveRepoSlug as Z,strictProbe as ee,
unlessSilent as se}from"../git.js";import{emitJson as ne}from"../json.js";import{resolveProjectKeys as oe}from"../project.js";import{paint as k,tildePath as v,truncatePath as F,
wrap as O}from"../term.js";import{writeLines as T}from"./context.js";function te(e){const n=new Map;const t=o=>{let i=n.get(o);if(i===void 0){i=[];try{for(const g of e(
o)??[])if(g.isDirectory())i.push(g.name)}catch{}n.set(o,i)}return i};const c=new Map;const f=(o,i)=>{let g=c.get(i);if(g===void 0){g=new Map;c.set(i,g)}let m=g.
get(o);if(m===void 0){m=new Map;for(const h of t(o)){const M=o==="/"?`/${h}`:`${o}/${h}`;const p=i(M);const r=m.get(p);if(r===void 0)m.set(p,[M]);else r.push(M)}
g.set(o,m)}return m};return(o,i,g=2)=>{const m=[];const h=[""];for(let p=1;p<o.length;p+=1)if(o[p]==="-")h.push(o.slice(0,p));h.push(o);const M=p=>{const r=f(p,
i);for(const b of h){for(const w of r.get(b)??[]){if(m.length>=g)return;if(b===o)m.push(w);else M(w)}}};M("/");return m}}function ie(e,n,t,c){if(n.isHashed(e))return{
kind:"ambiguous"};const f=t(e,n.encode);if(f.length===0)return{kind:"missing"};if(f.length>1)return{kind:"ambiguous"};const o=(c.get(e)??[]).some(i=>!H(i));return o?
{kind:"ambiguous"}:{kind:"resolved",dir:f[0]}}function re(e,n){const t=Y(e,["config","--get","core.hooksPath"])?.trim()??"";return{top:e,commonDir:n,slug:q(Z(e,
true)),firstReflogSec:Q(e,ee),hooksPath:t===""?null:t}}const le=(e,n)=>Math.floor(e/1e3)<n;const ue=P.map(e=>e.id);function I(){return{"claude-code":0,"codex-cl\
i":0,cursor:0,antigravity:0,pi:0}}function ae(e,n,t={}){const c=te(t.readEntries??z);let f=0;const o=[];let i=0;let g=0;let m=0;let h=0;const M=[];const p=[];for(const s of P){
const l=s.sessionSource(e,n);if(l.kind==="unreadable"){M.push({agent:s.id,reason:l.reason})}else if(l.kind==="rows"){m+=l.unindexed;for(const d of l.rows){let u;
try{u=V(d.cwd)}catch{o.push({agent:s.id,session:d.session});continue}p.push({agent:s.id,session:d.session,dir:u})}}else{const d=new Map;for(const u of l.recorded){
const R=l.encode(u);d.set(R,[...d.get(R)??[],u])}for(const u of l.folders){const R=ie(u.name,l,c,d);if(R.kind==="ambiguous")f+=u.sessions.length;else if(R.kind===
"missing")o.push(...u.sessions.map(S=>({agent:s.id,session:S})));else{for(const S of u.sessions){p.push({agent:s.id,session:S,dir:R.dir})}}}}}const r=new Map;const b=new Map;
const w=s=>{if(r.has(s))return r.get(s)??null;const l=se(()=>{const d=oe(s,true);if(d===null)return null;const u=b.get(d.worktree)??re(d.worktree,d.consent);b.set(
d.worktree,u);return u});r.set(s,l);return l};const _=new Map;const D=new Map;const y=new Map;const N=new Set;for(const{agent:s,session:l,dir:d}of p){const u=w(
d);if(u==="silent"){g+=1;continue}if(u===null){i+=1;const x=l.startedMs??l.mtimeMs;const $=D.get(d)??{path:d,sessions:0,sinceMs:x,latestMs:x,agents:I(),members:[]};
$.sessions+=1;$.sinceMs=Math.min($.sinceMs,x);$.latestMs=Math.max($.latestMs,x);$.agents[s]+=1;$.members.push({agent:s,session:l});D.set(d,$);continue}if(u.firstReflogSec===
null)N.add(u.top);else if(le(l.mtimeMs,u.firstReflogSec)){h+=1;continue}if(u.slug.startsWith("local:")){const x=y.get(u.commonDir);if(x===void 0||u.top<x)y.set(
u.commonDir,u.top)}const R=l.startedMs??l.mtimeMs;let S=_.get(u.slug);if(S===void 0){S={slug:u.slug,sessions:0,sinceMs:R,latestMs:R,agents:I(),trees:new Map,members:[]};
_.set(u.slug,S)}S.sessions+=1;S.sinceMs=Math.min(S.sinceMs,R);S.latestMs=Math.max(S.latestMs,R);S.agents[s]+=1;S.trees.set(u.top,u);S.members.push({agent:s,session:l,
dir:d,clone:u.top,commonDir:u.commonDir})}const A=[..._.values()].map(s=>({slug:s.slug,sessions:s.sessions,sinceMs:s.sinceMs,latestMs:s.latestMs,agents:s.agents,
clones:[...s.trees.values()].map(l=>({path:l.top,hooksPath:l.hooksPath})).sort((l,d)=>l.path<d.path?-1:1),members:s.members})).sort((s,l)=>l.latestMs-s.latestMs||
(s.slug<l.slug?-1:1));const B=[...D.values()].sort((s,l)=>l.latestMs-s.latestMs||(s.path<l.path?-1:1));return{repos:A.filter(({slug:s})=>!s.startsWith("local:")),
withoutRemote:A.filter(({slug:s})=>s.startsWith("local:")),folders:B,withoutFolder:o,notListed:{noRemote:[...y.values()].sort(),ambiguousSessions:f,missingFolderSessions:o.
length,nonRepoSessions:i,gitSilentSessions:g,pathReusedSessions:h,noReflogClones:[...N].sort(),unindexedSessions:m,unreadableAgents:M}}}const W={"unrecognised i\
ndex":"unrecognised index","index locked":"index locked",unreadable:null};function j(e,n,t){const c=[];if(e.noRemote.length>0)c.push(a.noRemote(e.noRemote.length,
t));if(e.ambiguousSessions>0)c.push(a.ambiguous(e.ambiguousSessions));if(e.nonRepoSessions>0)c.push(a.nonRepo(e.nonRepoSessions));if(e.gitSilentSessions>0)c.push(
a.gitSilent(e.gitSilentSessions));if(e.missingFolderSessions>0){c.push(a.missingFolder(e.missingFolderSessions))}if(e.pathReusedSessions>0)c.push(a.pathReused(e.
pathReusedSessions));const f=e.noReflogClones;if(f.length===1){c.push(a.noReflogOne(F(v(f[0],n),40)))}else if(f.length>1){c.push(a.noReflogMany(f.length));for(const o of f)
c.push(`  ${F(v(o,n),70)}`)}if(e.unindexedSessions>0)c.push(a.unindexed(e.unindexedSessions));for(const{agent:o,reason:i}of e.unreadableAgents){c.push(a.unreadable(
a.agent[o],W[i]))}return c}function _e(e,n){const t=[];if(e.noRemote.length>0)t.push(a.noRemote(e.noRemote.length,n));if(e.ambiguousSessions>0)t.push(a.ambiguous(
e.ambiguousSessions));if(e.gitSilentSessions>0)t.push(a.gitSilent(e.gitSilentSessions));for(const{agent:c,reason:f}of e.unreadableAgents){t.push(a.unreadable(a.
agent[c],W[f]))}return t}function De(e,n){return j(e,n,"").length===0}const G=3;const E=2;const U=4;function ce(e,n){const{colour:t,home:c,nowMs:f}=n;const o=n.
connectCommand??J.connect;const i=[""];const g=j(e.notListed,c,o);const m=()=>g.length===0?[]:["",k(t,"muted",`  ${a.notListed}`),...g.map(r=>k(t,"muted",`    ${r}`))];
if(e.repos.length===0){i.push(...O(g.length===0?a.none:a.noneListable,E).map(r=>k(t,"strong",r)),...m(),"",`  ${a.noneNext}   ${o}`);return i}i.push(...O(a.found(
e.repos.length),E).map(r=>k(t,"strong",r)),"");const h=r=>`${a.sessions(r.sessions)} \xB7 ${a.since(K(r.sinceMs,f))}`;const M=(r,b)=>E+b+G+h(r).length<=80;const p=e.
repos.filter(r=>M(r,r.slug.length)).reduce((r,b)=>Math.max(r,b.slug.length),0);for(const r of e.repos){if(r.slug.length<=p){i.push(`  ${k(t,"text",r.slug.padEnd(
p))}${" ".repeat(G)}${k(t,"muted",h(r))}`)}else{i.push(`  ${k(t,"text",r.slug)}`,`${" ".repeat(U)}${k(t,"muted",h(r))}`)}const b=ue.filter(w=>r.agents[w]>0).map(
w=>`${a.agent[w]} ${r.agents[w]}`);i.push(`${" ".repeat(U)}${k(t,"muted",b.join(" \xB7 "))}`)}i.push(...m(),"",`  ${a.next}   ${o}`);return i}function fe(e){return{
repos:e.repos.map(n=>({slug:n.slug,sessions:n.sessions,since:new Date(n.sinceMs).toISOString().slice(0,10),agents:{...n.agents},clones:n.clones.map(t=>t.path)})),
not_listed:{no_remote:e.notListed.noRemote,ambiguous_sessions:e.notListed.ambiguousSessions,missing_folder_sessions:e.notListed.missingFolderSessions,non_repo_sessions:e.
notListed.nonRepoSessions,git_silent_sessions:e.notListed.gitSilentSessions,path_reused_sessions:e.notListed.pathReusedSessions,no_reflog_clones:e.notListed.noReflogClones,
unindexed_sessions:e.notListed.unindexedSessions,unreadable_agents:e.notListed.unreadableAgents.map(({agent:n,reason:t})=>({agent:n,reason:t}))}}}function ye(e,n=[],t={}){
if(n.includes("--help")||n.includes("-h")){const h="scan";T(e.stdout,X(h));return C.ok}const c=n.includes("--json");const f=e.colour&&!c;const o=`  ${a.beat}`;if(f)
e.stdout.write(`
${o}`);const i=(t.scanMachine??ae)(e.home,e.env);const g=i.repos.length>0?C.ok:C.empty;if(c){ne(e.stdout,"scan",i.repos.length>0?"found":"none",fe(i));return g}
const m=`${o}   ${a.beatDone}`;e.stdout.write(f?`\r${m}
`:`
${m}
`);T(e.stdout,ce(i,{colour:e.colour,home:e.home,nowMs:e.now().getTime(),connectCommand:L(e.env,e.selfPath)}));return g}export{le as olderThanClone,_e as pickerNotListedLines,ce as renderScan,De as sawNoSession,ye as scan,fe as scanDocument,ae as scanMachine};
