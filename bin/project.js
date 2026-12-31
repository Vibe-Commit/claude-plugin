import{execFileSync as w}from"node:child_process";import{existsSync as d,realpathSync as i}from"node:fs";import{isAbsolute as c,join as s,resolve as f}from"node:path";
import{gitProbe as h,saidNo as a}from"./git.js";import{gitEnv as E}from"./git_env.js";import{spawnTimeoutMs as x}from"./spawn_budget.js";const p=5e3;function m(n,t,e,r){
const o=x(r);if(o===null)return a(null,e);try{const l=w("git",["-C",n,"rev-parse",t],{encoding:"utf8",stdio:["ignore","pipe","ignore"],timeout:o,env:E()});const u=l.
trim();return u===""?null:u}catch(l){return a(l,e)}}function g(n,t=false,e=p){const r=m(n,"--show-toplevel",t,e);if(r===null||!c(r))return null;return f(r)}function T(n,t,e){
const r=m(n,"--git-common-dir",t,e);if(r===null)return null;let o;try{o=i(f(n,r))}catch{return null}return d(s(o,"HEAD"))?o:null}function j(n,t=false,e=p){const r=g(
n,t,e);if(r===null)return null;const o=T(n,t,e);if(o===null)return null;return{worktree:r,consent:o}}function L(n){return g(n)}const v="worktree ";function y(n){
const t=h(n,["worktree","list","--porcelain"]);if(t===null)return null;const e=[];for(const l of t.split("\n")){if(l==="")break;e.push(l)}if(e.includes("bare"))
return null;const r=e[0];if(r===void 0||!r.startsWith(v))return null;const o=r.slice(v.length);if(!c(o))return null;try{return i(s(o,".git"))===n?o:null}catch{return null}}
function O(n){const t=y(n.consent);return t===null||t===n.worktree?[n.worktree]:[n.worktree,t]}export{O as confinementRoots,g as gitToplevel,y as mainWorkTree,L as resolveProjectKey,j as resolveProjectKeys};
