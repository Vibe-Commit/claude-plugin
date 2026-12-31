import{COMMANDS as k,shortDate as C}from"../copy/index.js";import{LOCAL as t}from"../copy/local.js";import{gitProbe as L}from"../git.js";import{channelCommand as N}from"../install.js";
import{looksAtLocal as T,modeAt as E}from"../mode.js";import{neverReadEnds as D,readIn as b,readingNow as P}from"../old_sessions.js";import{terminalSafe as v}from"../printable.js";
import{resolveProjectKeys as F}from"../project.js";const G=5;async function V(o,i,a,c){if(E(o.home)!=="local")return[];const e=F(i);if(e===null)return[];const s=await(await import("../repository_facts.js")).
tellFacts({home:o.home,env:o.env,repo:a,commonDir:e.consent,shas:c,nowMs:o.now().getTime(),mergesAtMost:G});return s?.later??[]}const h=o=>o!==null&&typeof o===
"object"&&!Array.isArray(o);const f=o=>Array.isArray(o)?o.filter(h):[];const d=o=>typeof o==="string"?v(o).slice(0,7):"?";const g=o=>typeof o==="number"&&o>=0?o:
0;function H(o,i,a,c){if(c===0||a.length===0)return()=>c;const e=D(o.home);const s=i===null||e.length===0?null:L(i,["log","--no-walk","--no-show-signature","--f\
ormat=%H %at",...a]);const r=new Map((s??"").split("\n").map(m=>[m.slice(0,40),Number(m.slice(41))*1e3]));return m=>Math.max(0,c-e.filter(p=>p<(r.get(m)??0)).length)}
function W(o,i,a=[],c=null){const e=h(i)&&h(i.local)?i.local:null;if(e===null)return{lines:[],said:new Set};const s=(...n)=>f(e.none).filter(l=>n.includes(String(
l.why))&&!a.includes(String(l.sha))).map(l=>d(l.sha)).join(", ");const r=P(o.home);const m=T(o.home)?null:N(o.env,o.selfPath,k.backfill);const p=r!==null&&!r.running&&
r.done<r.of;const u=h(e.reading)&&typeof e.reading.left==="number"?e.reading:null;const y=f(e.none).filter(n=>n.why==="no_session"&&!a.includes(String(n.sha))).
map(({sha:n})=>String(n));const A=H(o,c,y,g(u?.failed));const S=y.filter(n=>A(n)>0);const M=typeof e.oldest_ms==="number"?C(e.oldest_ms,o.now().getTime()):null;
const _=new Map;for(const n of f(e.same_change)){const{of:l,sources:w}=_.get(d(n.sha))??{of:g(n.of),sources:[]};_.set(d(n.sha),{of:l,sources:[...w,d(n.source)]})}
const R=[[u===null&&(r?.running===true||p)?"":s("no_session"),t.noSession],[S.map(d).join(", "),n=>t.someNeverRead(Math.max(...S.map(A)),n)],[s("older_than_olde\
st"),n=>t.olderThanOldest(n,M)],[s("made_on_github"),t.madeOnGithub],[a.map(d).join(", "),t.githubLater],[s("two_sessions"),t.twoSessions],...u!==null?[[s("not_\
all_read"),n=>t.notAllRead(n,m)]]:[],u!==null?[s("still_reading"),n=>r?.running===true?t.stillReading(n,b(r),r.of):t.stillReading(n,g(u.done),g(u.of))]:r?.running===
true?[s("still_reading","no_session"),n=>t.stillReading(n,b(r),r.of)]:[p?s("still_reading","no_session"):s("still_reading"),n=>t.notAllRead(n,m)],[Array.isArray(
e.no_edit_found)?e.no_edit_found.map(d).join(", "):"",t.noEditFound]];const j=r===null&&s("no_session","older_than_oldest")!==""?[t.neverRead(m)]:[];const O=[...[
..._].map(([n,{of:l,sources:w}])=>t.sameChange(n,w,l)),...R.flatMap(([n,l])=>n===""?[]:[l(n)]),...j,...f(e.prompts_not_shown).filter(n=>g(n.count)>0).map(n=>t.promptsNotShown(
d(n.sha),g(n.count)))];return{lines:O,said:new Set([...f(e.none),...f(e.same_change)].map(({sha:n})=>String(n)))}}export{W as localAnswerLines,V as tellAboutCommits};
