import{accountNotHere as R}from"../account_not_here.js";import{accountGrants as K,readGrants as y,readAccountState as w,writeAccountState as I,EMPTY_GRANTS as O}from"../consent.js";
import{applyGrantsReply as b,applyIfCurrent as v,keysAllowedNow as L,openTicket as C}from"../grants_apply.js";import{clearKeysWanted as F,lineKeyFor as H,readLineKeys as P,
wantedNow as U}from"../line_keys.js";import{allowedSlugs as V}from"../slug_consent.js";import{fetchAccountGrants as B}from"../grants_sync.js";import{afterList as D}from"../holds.js";
import{readPerClone as W}from"../machine_state.js";import{ingestUrl as Y}from"../post.js";import{boundIdentity as j}from"../upload_account.js";const q=1e3;const z=60*
60*1e3;const J=300;const Q=100;function X(e,i){const l=[...i.refused,...i.account?.excluded??[]];const o=l.length===0?null:y(e);return o?.kind==="ok"&&l.some(c=>!o.
grants.excluded.includes(c)&&K(o.grants,c))}async function ae(e){try{const i=e.now??(()=>new Date);const l=i();const o=w(e.home);const c=Y(e.env);if(c===null)return null;
const r=j(e.home,{url:c,env:e.env},e.credential);if(r===null)return null;const m=r===null?[]:U(e.home,r);const N=r!==null&&(e.repo!==void 0&&e.repo!==""&&H(e.home,
r,e.repo)===null||m.length>0);const h=e.patient?.held===true;if(!o.stale&&!N&&!h&&!X(e.home,o))return null;if(o.last_get_at!==null&&!h){const t=Date.parse(o.last_get_at);
if(Number.isFinite(t)&&l.getTime()-t<z&&l.getTime()>=t)return null}const T=e.budgetLeftMs?.()??Number.POSITIVE_INFINITY;const d=Math.min(e.patient?.timeoutMs??q,
T-J);if(!(d>=Q))return null;I(e.home,{...o,last_get_at:l.toISOString(),failed:(o.failed??0)+1});const p=e.repo!==void 0&&e.repo!==""?[e.repo]:[];const u=[...new Set(
[...p,...[...m,...V(e.home,P(e.home,r).map(t=>t.repo))]])].slice(0,16);const M=C(e.home,{credential:e.credential,identity:r,env:e.env,url:c});const n=await B(c,
e.credential,{fetch:e.fetch??fetch,timeoutMs:d,keyRepos:u,...e.patient===void 0?{}:{maxBodyBytes:1024*1024}});if(n.kind!=="ok")return null;const S=l.toISOString();
const a={owners:n.owners,repos:n.repos,excluded:n.excluded,epoch:n.epoch,synced_at:S};const k=L(e.home,{...n.lineKeys===void 0?{}:{lineKeys:n.lineKeys},owners:n.
owners,repos:n.repos,excluded:n.excluded});const x=v(e.home,M,n.epoch,()=>{b(e.home,r,k,u);F(e.home,r,u);const t=w(e.home);const A=t.refused.filter(G=>a.excluded.
includes(G));I(e.home,{...t,account:a,refused:A,stale:false,last_get_at:S,failed:0,...D(t,a,i().getTime())})});if(!x)return null;const s=y(e.home);if(s.kind==="\
unreadable")return null;const E=W(e.home).flatMap(t=>t.slug===null?[]:[t.slug]);const _=R(s.kind==="ok"?s.grants:O,a,E);const f=_.filter(t=>t.endsWith("/")).length;
const g=_.length-f;return f+g===0?null:{epoch:n.epoch,owners:f,repos:g}}catch{return null}}export{q as SESSION_GRANTS_GET_MS,z as SESSION_GRANTS_MIN_INTERVAL_MS,X as isOffThere,ae as refreshAccountGrants};
