import{normalizeSlug as u,ownerOfSlug as i,readAccountState as f,readGrants as m}from"./consent.js";import{unnamedSlugsOf as g}from"./git.js";import{readPerClone as p}from"./machine_state.js";
import{modeAt as S}from"./mode.js";function w(r){const l=m(r);const o=f(r);const e=l.kind==="ok"?l.grants:null;let s=null;return a=>{const t=u(a);if(t===""||l.kind===
"unreadable")return false;const d=[e?.excluded??[],e?.refused??[],o.refused,o.account?.excluded??[]].some(n=>n.includes(t));if(d)return false;if(e!==null&&(e.repos.
includes(t)||e.owners.includes(i(t))))return true;const c=n=>S(r)==="local"?g(n).map(u):[];s??=new Set(p(r).flatMap(n=>n.slug===null?c(n.commonDir):[u(n.slug)]));
return s.has(t)}}function O(r,l){const o=w(r);return l.filter(e=>o(e))}export{O as allowedSlugs,w as slugConsent};
