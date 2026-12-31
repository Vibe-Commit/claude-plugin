import{basename as m,dirname as y,join as S}from"node:path";import{findCodexRollout as g}from"./agents/codex_cli.js";import{deletedPath as _,readErased as k}from"./erased_list.js";
import{isDeletedFromLocal as p}from"./locals_first.js";import{deleteDue as x,wasLocalOnce as b}from"./mode.js";import{recordsIn as j}from"./pending_bound.js";import{
loadTargetRecord as O}from"./session_targets.js";import{fileState as w,loadSessionState as D}from"./state.js";const F=/"forkedFrom"|"requestSessionId"|"forked_from_id"|"parentSession"/;
const c=e=>e!==null&&typeof e==="object"?e:{};function q(e){const r=new Map;const o=t=>void(typeof t==="string"&&r.set(t,S(y(e),`${t}.jsonl`)));for(const{record:t}of j(
e,0,Infinity,F)){o(c(t.forkedFrom).sessionId);o(t.requestSessionId);if(t.type==="session_meta"){const{forked_from_id:n}=c(t.payload);if(typeof n==="string")r.set(
n,null)}if(t.type==="session"&&typeof t.parentSession==="string")r.set(m(t.parentSession,".jsonl").replace(/^.*_/,""),t.parentSession)}return r}function A(e,r,o,t){
if(!b(e))return false;const n=k(e,_(e));if(n!=="unreadable"&&n.size===0&&x(e)===null)return false;if((O(e,o)?.targets??[]).some(({ledgerKey:s})=>w(D(e,{repoKey:s,
sessionId:o}),"main").sentOffset>0))return false;const l=new Set([o]);const f=[t];for(let s=f.pop();s!==void 0;s=f.pop()){let a;try{a=q(s)}catch{continue}for(const[
i,u]of a){if(l.has(i))continue;l.add(i);if(p(e,i))return true;const d=u??g(e,r,i);if(d!==null)f.push(d)}}return false}const N=(e,r,o,t)=>p(e,o)?"itself":A(e,r,o,
t)?"copy":null;export{N as deletedAs,A as isCopyOfDeleted,q as originalsOf};
