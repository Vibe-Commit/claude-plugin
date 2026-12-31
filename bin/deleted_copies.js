import{basename as u,dirname as m,join as y}from"node:path";import{findCodexRollout as S}from"./agents/codex_cli.js";import{deletedPath as g,readErased as x}from"./erased_list.js";
import{isDeletedFromLocal as p}from"./locals_first.js";import{deleteDue as _,wasLocalOnce as k}from"./mode.js";import{recordsIn as O}from"./pending_bound.js";import{
loadTargetRecord as j}from"./session_targets.js";import{fileState as b,loadSessionState as w}from"./state.js";const D=/"forkedFrom"|"requestSessionId"|"forked_from_id"|"parentSession"/;
const d=e=>e!==null&&typeof e==="object"?e:{};function F(e){const t=new Map;for(const{record:o}of O(e,0,Infinity,D))q(t,o,e);return t}function q(e,t,o){for(const n of[
d(t.forkedFrom).sessionId,t.requestSessionId])if(typeof n==="string")e.set(n,y(m(o),`${n}.jsonl`));const{forked_from_id:i}=t.type==="session_meta"?d(t.payload):
{};if(typeof i==="string")e.set(i,null);if(t.type==="session"&&typeof t.parentSession==="string")e.set(u(t.parentSession,".jsonl").replace(/^.*_/,""),t.parentSession)}
function A(e,t,o,i){if(!k(e))return false;const n=x(e,g(e));if(n!=="unreadable"&&n.size===0&&_(e)===null)return false;if((j(e,o)?.targets??[]).some(({ledgerKey:s})=>b(
w(e,{repoKey:s,sessionId:o}),"main").sentOffset>0))return false;for(const s of C(e,t,o,i))if(p(e,s))return true;return false}function*C(e,t,o,i){const n=new Set(
[o]);const s=[i];for(let f=s.pop();f!==void 0;f=s.pop()){let l;try{l=F(f)}catch{continue}for(const[r,c]of l){if(n.has(r))continue;n.add(r);yield r;const a=c??S(
e,t,r);if(a!==null)s.push(a)}}}const N=(e,t,o,i)=>p(e,o)?"itself":A(e,t,o,i)?"copy":null;export{q as addOriginals,N as deletedAs,A as isCopyOfDeleted,C as originalsBehind,F as originalsOf};
