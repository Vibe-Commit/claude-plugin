import{accessSync as U,chmodSync as p,constants as B,existsSync as x,mkdirSync as I,readFileSync as K,realpathSync as R,renameSync as H,rmSync as L,statSync as j,
writeFileSync as $}from"node:fs";import{delimiter as X,dirname as A,isAbsolute as F,join as c,resolve as v,sep as G}from"node:path";import{envTokenSet as E}from"./credential.js";
import{gitProbe as k}from"./git.js";import{terminalSafe as V}from"./printable.js";const l="vibecommit";function W(n,t){const r=z(n,l);if(r===null)return{kind:"a\
bsent"};const o=m(t);const e=m(r);if(o!==null&&e!==null&&o===e)return{kind:"ours"};return{kind:"foreign",resolved:e??r}}const M="capture-bundle.json";function Q(n){
const t=m(n);return t!==null&&x(c(A(A(t)),M))}function g(n,t){const r=m(t);if(r===null)return{kind:"unknown",command:l};if(W(n,t).kind==="ours")return{kind:"npm",
command:l};if(Q(t)){const o=V(r);return{kind:"plugin",command:/[\s"'$`\\]/.test(o)?`node "${o.replace(/(["$`\\])/g,"\\$1")}"`:`node ${o}`}}return{kind:"npm",command:l}}
function Y(n,t){return`${g(n,t).command} ${_}`}const _="auth";function sn(n,t,r){if(!r.startsWith(`${l} `))return r;return`${g(n,t).command}${r.slice(l.length)}`}
function q(n,t){return`${g(n,t).command} connect`}const O="npm install -g @vibe-commit/capture";const un=n=>`${O} && ${l} connect --agents ${n}`;const P=n=>E(n)?
_:"connect";const C=(n,t)=>`${g(n,t).command} ${P(n)}`;const ln=(n,t,r)=>`${C(n,t)} --github ${r}`;const mn=(n,t)=>E(n)?C(n,t):`${q(n,t)} --sign-in`;function an(n,t){
return m(t)?.split(G).includes("_npx")===true?`${O} && ${l} ${P(n)}`:C(n,t)}function fn(n,t){return`${Y(n,t)} --device`}function z(n,t){const r=n.PATH;if(r===void 0||
r==="")return null;for(const o of r.split(X)){if(o==="")continue;const e=c(o,t);try{if(!j(e).isFile())continue;U(e,B.X_OK);return e}catch{}}return null}function m(n){
if(n==="")return null;try{return R(n)}catch{return null}}const a="vibecommit-capture-hook v1";const h=".chained-by-vibecommit";function w(n,t,r){const o=`"$d/${t}${h}\
"`;const e=`${J(n)} ${t}`;return["#!/bin/sh",`# ${a}`,"# Installed by `vibecommit connect`. Safe to delete; capture then observes","# no commits for this clone.",
'd=$(dirname "$0")',"status=0",...r?["input=$(cat)"]:[],`if [ -x "$d/${t}${h}" ]; then`,r?`  printf '%s\\n' "$input" | ${o} "$@" || status=$?`:`  ${o} "$@" || s\
tatus=$?`,"fi",r?`printf '%s\\n' "$input" | ${e} "$@" >/dev/null 2>&1 || true`:`${e} >/dev/null 2>&1 || true`,"exit $status",""].join("\n")}function J(n){return`\
'${n.replace(/'/g,`'\\''`)}'`}function dn(n,t){return Z(n,t).commit}function Z(n,t,r){const o=k(n,["config","--get","core.hooksPath"]);if(o!==null&&o.trim()!==""){
if(!T(n,o.trim())){}else{const i={kind:"hooks-path",configured:o.trim()};return{commit:i,rewrite:i}}}const e=y(n);if(e===null){const i={kind:"failed",why:"not a\
 git work tree"};return{commit:i,rewrite:i}}if(r?.plainWriteOnly===true){const i=c(e,"post-commit");const u=c(e,"post-rewrite");const s=f(i);const d=f(u);const b=S=>S!==
null&&!S.includes(a);if(b(s)||b(d)){return{commit:{kind:"foreign",path:i},rewrite:{kind:"foreign",path:u}}}return{commit:s===null?N(e,"post-commit",w(t,"post-co\
mmit",false)):{kind:"already",path:i},rewrite:d===null?N(e,"post-rewrite",w(t,"post-rewrite",true)):{kind:"already",path:u}}}return{commit:D(e,"post-commit",w(t,
"post-commit",false)),rewrite:D(e,"post-rewrite",w(t,"post-rewrite",true))}}function N(n,t,r){const o=c(n,t);try{I(n,{recursive:true});$(o,r,{mode:493,flag:"wx"});
p(o,493);return{kind:"installed",path:o}}catch(e){if(e.code==="EEXIST")return{kind:"already",path:o};return{kind:"failed",why:e instanceof Error?e.message:"writ\
e failed"}}}function pn(n){const t=y(n);if(t===null)return[];const r=[];for(const o of["post-commit","post-rewrite"]){const e=c(t,o);if(f(e)?.includes(a)!==true)
continue;try{if(x(`${e}${h}`))H(`${e}${h}`,e);else L(e)}catch{r.push(e)}}return r}function D(n,t,r){const o=c(n,t);const e=f(o);try{I(n,{recursive:true});if(e!==
null&&e.includes(a)){$(o,r,{mode:493});p(o,493);return{kind:"already",path:o}}if(e!==null){const i=`${o}${h}`;H(o,i);p(i,493);$(o,r,{mode:493});p(o,493);return{
kind:"chained",path:o,original:i}}$(o,r,{mode:493});p(o,493);return{kind:"installed",path:o}}catch(i){return{kind:"failed",why:i instanceof Error?i.message:"wri\
te failed"}}}function T(n,t){const r=k(n,["rev-parse","--git-common-dir"]);if(r===null||r.trim()==="")return true;const o=r.trim();const e=c(F(o)?o:c(n,o),"hook\
s");const i=v(n,t);const u=v(n,e);if(i===u)return false;const s=m(i);const d=m(u);return!(s!==null&&d!==null&&s===d)}function hn(n){const t=k(n,["config","--get",
"core.hooksPath"]);if(t!==null&&t.trim()!==""&&T(n,t.trim())){return{kind:"hooks-path",configured:t.trim()}}const r=y(n);if(r===null)return{kind:"unknown"};const o=[
"post-commit","post-rewrite"].map(e=>f(c(r,e)));if(o.some(e=>e!==null&&!e.includes(a)))return{kind:"foreign"};return o.every(e=>e!==null)?{kind:"on"}:{kind:"off"}}
function y(n){const t=k(n,["rev-parse","--git-path","hooks"]);if(t===null)return null;const r=t.trim();if(r==="")return null;return F(r)?r:c(n,r)}function f(n){
try{return K(n,"utf8")}catch{return null}}const nn=/'((?:[^']|'\\'')*)' (?:post-commit|post-rewrite)\b/g;function $n(n,t,r){const o=r!==void 0?r:y(n);if(o===null)
return null;for(const e of["post-commit","post-rewrite"]){const i=f(c(o,e));if(i===null||!i.includes(a))continue;for(const u of i.matchAll(nn)){const s=u[1].replace(
/'\\''/g,"'");if(s!==t&&!x(s))return s}}return null}export{h as CHAINED_SUFFIX,a as HOOK_MARKER,Y as authCommandFor,fn as authDeviceCommandFor,sn as channelCommand,W as classifyInstall,q as connectCommandFor,hn as inspectCaptureHooks,
Z as installCaptureHooks,g as installChannel,dn as installPostCommitHook,un as installThenConnectAgents,Q as isPluginCopy,mn as readSignInCommandFor,pn as removeCaptureHooks,
y as resolveHooksDir,z as resolveOnPath,an as setUpCommandFor,ln as signInAsCommandFor,C as signInCommandFor,$n as staleCommitHookBinary};
