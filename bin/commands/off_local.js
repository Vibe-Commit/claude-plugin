import{existsSync as C}from"node:fs";import{runningAgent as W}from"../agents/registry.js";import{inPlugin as v}from"../client_copies.js";import{LOCAL as o}from"../copy/local.js";
import{behindLinks as M,deleteLocalRecord as T,hasLocalRecord as c,hasSessions as N,markForDelete as w}from"../delete_local.js";import{deletedPath as O,erasedPath as R}from"../erased_list.js";
import{EXIT as d}from"../exit.js";import{noteHookClones as _}from"../hook_clones.js";import{channelCommand as u}from"../install.js";import{endPackage as j}from"../local_package.js";
import{deleteDue as B,modeAt as D}from"../mode.js";import{terminalSafe as L}from"../printable.js";import{loadFoldersBehindLink as E}from"../resume/load.js";import{
wrap as s}from"../term.js";import{canAsk as g}from"../terminal.js";import{saysYes as F}from"./account_request.js";import{writeLines as r}from"./context.js";import{
atText as H}from"./erase.js";import{scanMachine as I}from"./scan.js";const P=864e5;const i=(e,...n)=>{r(e.stdout,n.flatMap((t,m)=>[...m===0?[]:[""],...s(t,2)]));
return d.ok};function S(e){const n=E(e.home).map(t=>L(t));return[...M(e.home).map(t=>o.deleteLink(L(t))),...n.length===0?[]:[o.deleteLinkedResume(n.join(", "))]].
flatMap(t=>["",...s(t,2)])}const y=(e,n)=>[...s(n>e.now().getTime()?(D(e.home)==="local"?o.deleteWaits:o.deleteWaitsInCloud)(H(n)):o.deleteStuck,2),...S(e),"",...s(
o.deleteCancel(u(e.env,e.selfPath,o.cancelDeleteCommand)),2)];function Y(e){const[n,t]=[C(R(e)),C(O(e))||N(e)];return n||t?[n&&t?o.deleteKeepsBoth:n?o.deleteKeepsErased:
o.deleteKeepsDeleted]:[]}async function se(e,n,t){if(!n.includes("--local")||!n.includes("--delete")||n.some(l=>!l.startsWith("-"))){r(e.stderr,s(o.deleteUsage(
u(e.env,e.selfPath,o.deleteCommand)),2));return d.usage}const m=B(e.home);if(n.includes("--cancel")){if(m===null)return i(e,o.deleteNone);w(e.home,null);return i(
e,o.deleteCancelled)}if(!c(e.home))return i(e,o.deleteNothing);const f=g(e)&&W(e.env,t.ancestry)===null;if(m!==null&&!f){r(e.stdout,y(e,m));return d.ok}const a=D(
e.home)==="local";if(g(e)){i(e,o.deleteWhat(a),f?o.deleteAtOnce:o.deleteLater);r(e.stdout,[""]);if(!await F(e,o.deleteQuestion))return i(e,o.deleteDeclined);r(e.
stdout,[""])}j(e.home);if(a)_(e.home,I(e.home,e.env).repos.flatMap(({clones:l})=>l.map(({path:K})=>K)));const p=e.now().getTime();w(e.home,f?p:p+P);const h=[...Y(
e.home),...a?v(e).map(({id:l})=>o.deleteKeepsPlugin(`claude plugin uninstall ${l}`)):[]];if(!f){i(e,...g(e)?[]:[o.deleteWhat(a)],...h,"");r(e.stdout,y(e,p+P));return d.
ok}const k=[];const A=await T(e.home,e.env,k);if(k.length>0)h.push(o.deleteKeepsHooks([...new Set(k)].map(l=>L(l)).join(", ")));if(!A){r(e.stderr,[...s(o.deleteStuck,
2),...S(e)]);return d.failure}return i(e,o.deleteDone,...h,...a?[o.deleteNext(u(e.env,e.selfPath,o.connectCommand),u(e.env,e.selfPath,o.toCloudCommand))]:[])}export{se as offLocalDelete,y as waitingLines};
