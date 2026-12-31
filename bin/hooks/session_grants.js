import{accountNotHere as O}from"../account_not_here.js";import{accountGrants as R,readGrants as I,readAccountState as f,writeAccountState as K,EMPTY_GRANTS as b}from"../consent.js";
import{applyGrantsReply as v,applyIfCurrent as L,keysAllowedNow as C,openTicket as F}from"../grants_apply.js";import{clearKeysWanted as H,lineKeyFor as P,readLineKeys as U,
wantedNow as V}from"../line_keys.js";import{allowedSlugs as B}from"../slug_consent.js";import{fetchAccountGrants as D}from"../grants_sync.js";import{afterList as W,
saveList as Y}from"../holds.js";import{readPerClone as j}from"../machine_state.js";import{ingestUrl as q}from"../post.js";import{boundIdentity as z}from"../upload_account.js";
const J=1e3;const Q=60*60*1e3;const X=300;const Z=100;function $(e,i){const l=[...i.refused,...i.account?.excluded??[],...Object.keys(i.lost??{})];const o=l.length===
0?null:I(e);return o?.kind==="ok"&&l.some(c=>!o.grants.excluded.includes(c)&&R(o.grants,c))}async function se(e){try{const i=e.now??(()=>new Date);const l=i();const o=f(
e.home);const c=q(e.env);if(c===null)return null;const r=z(e.home,{url:c,env:e.env},e.credential);if(r===null)return null;const h=r===null?[]:V(e.home,r);const N=r!==
null&&(e.repo!==void 0&&e.repo!==""&&P(e.home,r,e.repo)===null||h.length>0);const d=e.patient?.held===true;if(!o.stale&&!N&&!d&&!$(e.home,o))return null;if(o.last_get_at!==
null&&!d){const t=Date.parse(o.last_get_at);if(Number.isFinite(t)&&l.getTime()-t<Q&&l.getTime()>=t)return null}const T=e.budgetLeftMs?.()??Number.POSITIVE_INFINITY;
const S=Math.min(e.patient?.timeoutMs??J,T-X);if(!(S>=Z))return null;K(e.home,{...f(e.home),last_get_at:l.toISOString(),failed:(o.failed??0)+1});const M=e.repo!==
void 0&&e.repo!==""?[e.repo]:[];const u=[...new Set([...M,...[...h,...B(e.home,U(e.home,r).map(t=>t.repo))]])].slice(0,16);const k=F(e.home,{credential:e.credential,
identity:r,env:e.env,url:c});const n=await D(c,e.credential,{fetch:e.fetch??fetch,timeoutMs:S,keyRepos:u,...e.patient===void 0?{}:{maxBodyBytes:1024*1024}});if(n.
kind!=="ok")return null;const _=l.toISOString();const a={owners:n.owners,repos:n.repos,excluded:n.excluded,epoch:n.epoch,synced_at:_};const p=C(e.home,{...n.lineKeys===
void 0?{}:{lineKeys:n.lineKeys},owners:n.owners,repos:n.repos,excluded:n.excluded});const x=L(e.home,k,n.epoch,()=>{v(e.home,r,p,u);H(e.home,r,u);const[t,w]=[f(
e.home),i().getTime()];const A=t.refused.filter(G=>a.excluded.includes(G));Y(e.home,t,{...t,account:a,refused:A,stale:false,last_get_at:_,failed:0,...W(t,a,w)},
w)});if(!x)return null;const s=I(e.home);if(s.kind==="unreadable")return null;const E=j(e.home).flatMap(t=>t.slug===null?[]:[t.slug]);const g=O(s.kind==="ok"?s.
grants:b,a,E);const m=g.filter(t=>t.endsWith("/")).length;const y=g.length-m;return m+y===0?null:{epoch:n.epoch,owners:m,repos:y}}catch{return null}}export{J as SESSION_GRANTS_GET_MS,Q as SESSION_GRANTS_MIN_INTERVAL_MS,$ as isOffThere,se as refreshAccountGrants};
