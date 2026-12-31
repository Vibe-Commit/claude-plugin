import{execFileSync as h}from"node:child_process";import{readFileSync as x,readlinkSync as g}from"node:fs";const d=16;const S=1e3;const m=1024*1024;function Y(n={}){
return w(n)?.map(t=>t.comm)??null}function w(n={}){try{const t=n.platform??process.platform;const e=n.now??Date.now;const r=e()+(n.maxMs??S);const o=n.ppid??process.
ppid;if(!Number.isSafeInteger(o)||o<=0)return null;if(t==="darwin")return y(A((n.ps??P)(Math.max(1,r-e()),m)),o,n.pid??process.pid,e,r);if(t==="linux")return T(
n.procStat??_,n.procExe??k,o,e,r);return null}catch{return null}}function A(n){if(n===null)return null;const t=new Map;for(const e of n.split("\n")){const r=b(e);
if(r!==null)t.set(r.pid,{ppid:r.ppid,comm:r.comm})}return t}const a=n=>n===32||n===9;const E=n=>n>=48&&n<=57;function b(n){let t=0;const e=()=>{while(t<n.length&&
a(n.charCodeAt(t)))t+=1;const u=t;while(t<n.length&&E(n.charCodeAt(t)))t+=1;if(t===u||t-u>12)return null;return Number(n.slice(u,t))};const r=e();if(r===null||t>=
n.length||!a(n.charCodeAt(t)))return null;const o=e();if(o===null||t>=n.length||!a(n.charCodeAt(t)))return null;const l=n.slice(t).trim();return l===""?null:{pid:r,
ppid:o,comm:l}}function y(n,t,e,r,o){if(n===null)return null;const l=[];const u=new Set([e]);let c=t;while(l.length<d&&c>0&&!u.has(c)){if(r()>o)return null;const i=n.
get(c);if(i===void 0)break;u.add(c);l.push({pid:c,comm:i.comm});c=i.ppid}return l.length===0?null:l}function P(n,t){try{return h("ps",["-A","-o","pid=,ppid=,com\
m="],{encoding:"utf8",timeout:n,maxBuffer:t,stdio:["ignore","pipe","ignore"]})}catch{return null}}function N(n){const t=n.indexOf("(");const e=n.lastIndexOf(")");
if(t<0||e<t)return null;const r=n.slice(e+1).split(" ").filter(l=>l!=="");const o=Number(r[1]);return r[1]!==void 0&&Number.isSafeInteger(o)&&o>=0?{comm:n.slice(
t+1,e),ppid:o}:null}const C=new Set(["node","bun"]);const M=n=>C.has(n.slice(n.lastIndexOf("/")+1));function T(n,t,e,r,o){const l=[];const u=new Set;let c=e;let i=0;
while(l.length<d&&c>0&&!u.has(c)){if(r()>o)return null;const s=n(c);if(s===null)break;i+=s.length;if(i>m)return null;const p=N(s);if(p===null)return null;u.add(
c);const f=t(c);l.push({pid:c,comm:f===null||M(f)?p.comm:f});c=p.ppid}return l.length===0?null:l}function _(n){try{return x(`/proc/${n}/stat`,"utf8")}catch{return null}}
function k(n){try{return g(`/proc/${n}/exe`)}catch{return null}}export{m as ANCESTRY_MAX_BYTES,d as ANCESTRY_MAX_DEPTH,S as ANCESTRY_MAX_MS,N as parseProcStat,A as parsePs,w as readAncestors,Y as readAncestry};
