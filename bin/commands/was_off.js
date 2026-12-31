import{claimSessionWriter as _}from"../hooks/fire_lock.js";import{isAffirmative as F,normalizeSlug as y,ownerOfSlug as N}from"../consent.js";import{isErased as v}from"../erased_list.js";
import{isDeletedFromLocal as C}from"../locals_first.js";import{CONNECT as R,WAS_OFF as O}from"../copy/index.js";import{clockAt as z}from"../copy/time.js";import{
folderOffTimes as D,offTimes as P,strikeOff as j}from"../off_times.js";import{SESSION_LOCK_STALE_MS as B}from"../replay.js";import{FOLDER_LEDGER_PREFIX as I,loadTargetRecord as K}from"../session_targets.js";
import{fileState as $,loadSessionState as b,saveSessionState as U}from"../state.js";import{paint as W,wrap as M}from"../term.js";import{scaledMs as q}from"../timer_scale.js";
import{sessionIdOf as G}from"./backfill.js";import{askOrCancel as X}from"./connect.js";import{writeLines as h}from"./context.js";import{folderName as Y}from"./unasked.js";
const H=(t,r,a)=>$(b(t,{repoKey:r,sessionId:a}),"main");function J(t,r,a){const l=r.members??[];const u=[...new Set(l.flatMap(({commonDir:o})=>o??[]))];const f=o=>"\
path"in r?D(t,r.path,o):P(t,u,r.slug,o);const n=f();const e=n.at(-1);if(e===void 0||e.to!==null!==a)return null;let d=a?Infinity:e.from;const S=new Map;const k=l.
filter(({agent:o,session:{path:c,mtimeMs:m},clone:w})=>{const p=G(o,c);if(p===null||v(t,p)||C(t,p))return false;const g=K(t,p)?.targets??[];const A="path"in r?[
`${I}${r.path}`]:[w,...g.filter(({commonDir:i})=>i!==null&&u.includes(i)).map(({ledgerKey:i})=>i)];const E=A.map(i=>H(t,i,p));const L=m>=e.from&&E.every(({lastSentAt:i})=>i<=
e.from);if(!(a?E.some(({offPart:i})=>i!==void 0)||L&&m<e.to:m>=e.from))return false;if(f(p).length===0&&E.every(({offPart:i})=>i===void 0))return false;const T=a?
n.filter(({from:i})=>i<=m).at(-1)?.from??e.from:e.from;d=Math.min(d,T);S.set(p,{keys:A,since:T});return true});const s="path"in r?{folders:[r.path]}:{repos:[y(r.
slug)],clones:u};return S.size===0?null:{struck:s,since:d,sessions:S,hasCursor:k.some(({agent:o})=>o==="cursor"),found:{...r,members:k}}}async function Q(t,r,a,l){
const u=n=>new Promise(e=>setTimeout(e,n));const f=await _(t,r,{staleAfterMs:B,deadlineAtMs:Date.now()+q(1e4),wait:u});if(f===null)return false;try{l();for(const n of new Set(
a)){const e=b(t,{repoKey:n,sessionId:r});if($(e,"main").offPart===void 0)continue;const d=Object.fromEntries(Object.entries(e.files).map(([S,{offPart:k,...s}])=>[
S,k===void 0?s:{...s,sentOffset:k.at}]));U(t,{repoKey:n,sessionId:r},{...e,files:d})}return true}finally{f.release()}}async function ue(t,r,a,l){const u=t.now().
getTime();const f=r.map(({name:s,repos:o=[],folders:c=[]})=>({name:s,places:[...o,...c].flatMap(m=>J(t.home,m,a)??[])})).filter(({places:s})=>s.length>0);if(f.length===
0)return null;for(const{name:s,places:o}of f){const[c,m]=[z(Math.min(...o.map(w=>w.since)),u),new Set(o.flatMap(({sessions:w})=>[...w.keys()])).size];h(t.stdout,
["",...M(a?O.wasOff(s,c,m):O.isOff(s,c,m,o.some(({hasCursor:w})=>w)),2)])}if(l===null)return null;const n=f.map(({name:s})=>s);h(t.stdout,M(`${a?`${O.untilNextPrompt}\
 `:""}${O.aYes(n)}`,2));const e=await X(t,`  ${O.question(n.length)} ${W(t.colour,"muted",R.consentAnswers)} `);if(e===null)return"cancelled";if(!F(e)){h(t.stdout,
["",...M(O.stays(l(n)),2)]);return null}const d=f.flatMap(s=>s.places);const S=[];let k=false;for(const{struck:s,sessions:o}of d){for(const[c,{keys:m,since:w}]of o){
const p=()=>j(t.home,s,w,c);if(await Q(t.home,c,m,a?p:()=>void S.push(p)))k=true;else h(t.stdout,["",...M(O.inUse(c),2)])}}if(!k)return null;S.forEach(s=>s());return{
repos:d.flatMap(({found:s})=>"path"in s?[]:[s]),folders:d.flatMap(({found:s})=>"path"in s?[s]:[])}}function de(t,{repos:r,folders:a=[]},l,u){const f=[...l.addRepos,
...l.turnOn];return[...l.addOwners.map(n=>({name:`${n}/`,repos:r.filter(({slug:e})=>N(y(e))===n&&!f.includes(y(e))&&!u(y(e)))})),...f.map(n=>({name:n,repos:r.filter(
({slug:e})=>y(e)===n)})),...(l.addFolders??[]).map(n=>({name:Y(n,t),folders:a.filter(e=>e.path===n)}))]}export{ue as askAboutOff,de as namedBy};
