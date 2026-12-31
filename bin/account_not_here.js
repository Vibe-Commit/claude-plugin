import{normalizeSlug as i,ownerOfSlug as s}from"./consent.js";const p=e=>`${e}/`;function f(e,n,r){const l=new Set([...e.excluded,...n.excluded]);const t=new Set(
[...e.repos,...r.map(i)]);const w=n.owners.filter(o=>!e.owners.includes(o));const d=n.repos.filter(o=>!l.has(o)&&!t.has(o)&&!e.owners.includes(s(o))&&!n.owners.
includes(s(o)));return[...w.map(p),...d]}export{f as accountNotHere,p as ownerName};
