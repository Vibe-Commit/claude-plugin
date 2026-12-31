import{randomBytes as o}from"node:crypto";import{linkSync as f,lstatSync as u,mkdirSync as a,readFileSync as m,rmSync as s,writeFileSync as y}from"node:fs";import{
join as i}from"node:path";import{machineDir as d}from"./mode.js";const p="read-partial.key";const c=r=>i(d(r),"state");function l(r){if(!u(r).isFile())return null;
const t=m(r,"utf8").trim();return/^[0-9a-fA-F]{64}$/.test(t)?Buffer.from(t,"hex"):null}function $(r,t){const e=i(c(r),p);try{return l(e)}catch{if(!t)return null}
const n=`${e}.${process.pid}.${o(4).toString("hex")}`;try{a(c(r),{recursive:true,mode:448});y(n,`${o(32).toString("hex")}
`,{mode:384,flag:"wx"});try{f(n,e)}catch{}return l(e)}catch{return null}finally{s(n,{force:true})}}export{$ as sealKey};
