import{existsSync as W}from"node:fs";import{runningAgent as v}from"../agents/registry.js";import{inPlugin as M}from"../client_copies.js";import{LOCAL as o}from"../copy/local.js";
import{behindLinks as T,deleteLocalRecord as K,hasLocalRecord as N,hasSessions as O,markForDelete as C}from"../delete_local.js";import{deletedPath as R,erasedPath as _}from"../erased_list.js";
import{EXIT as d}from"../exit.js";import{noteHookClones as c}from"../hook_clones.js";import{channelCommand as u}from"../install.js";import{endPackage as j}from"../local_package.js";
import{deleteDue as F,modeAt as P}from"../mode.js";import{notesPath as H}from"../off_times.js";import{terminalSafe as L}from"../printable.js";import{loadFoldersBehindLink as I}from"../resume/load.js";
import{wrap as i}from"../term.js";import{canAsk as g}from"../terminal.js";import{saysYes as Y}from"./account_request.js";import{writeLines as l}from"./context.js";
import{atText as b}from"./erase.js";import{scanMachine as B}from"./scan.js";const w=864e5;const m=(e,...n)=>{l(e.stdout,n.flatMap((t,s)=>[...s===0?[]:[""],...i(
t,2)]));return d.ok};function D(e){const n=I(e.home).map(t=>L(t));return[...T(e.home).map(t=>o.deleteLink(L(t))),...n.length===0?[]:[o.deleteLinkedResume(n.join(
", "))]].flatMap(t=>["",...i(t,2)])}const y=(e,n)=>[...i(n>e.now().getTime()?(P(e.home)==="local"?o.deleteWaits:o.deleteWaitsInCloud)(b(n)):o.deleteStuck,2),...D(
e),"",...i(o.deleteCancel(u(e.env,e.selfPath,o.cancelDeleteCommand)),2)];const E=e=>[_(e),R(e),H(e)].some(n=>W(n))||O(e);async function ae(e,n,t){if(!n.includes(
"--local")||!n.includes("--delete")||n.some(r=>!r.startsWith("-"))){l(e.stderr,i(o.deleteUsage(u(e.env,e.selfPath,o.deleteCommand)),2));return d.usage}const s=F(
e.home);if(n.includes("--cancel")){if(s===null)return m(e,o.deleteNone);C(e.home,null);return m(e,o.deleteCancelled)}if(!N(e.home))return m(e,o.deleteNothing);const f=g(
e)&&v(e.env,t.ancestry)===null;if(s!==null&&!f){l(e.stdout,y(e,s));return d.ok}const a=P(e.home)==="local";if(g(e)){m(e,o.deleteWhat(a),f?o.deleteAtOnce:o.deleteLater);
l(e.stdout,[""]);if(!await Y(e,o.deleteQuestion))return m(e,o.deleteDeclined);l(e.stdout,[""])}j(e.home);if(a)c(e.home,B(e.home,e.env).repos.flatMap(({clones:r})=>r.
map(({path:S})=>S)));const p=e.now().getTime();C(e.home,f?p:p+w);const h=[...E(e.home)?[o.deleteKeeps]:[],...a?M(e).map(({id:r})=>o.deleteKeepsPlugin(`claude pl\
ugin uninstall ${r}`)):[]];if(!f){m(e,...g(e)?[]:[o.deleteWhat(a)],...h,"");l(e.stdout,y(e,p+w));return d.ok}const k=[];const A=await K(e.home,e.env,k);if(k.length>
0)h.push(o.deleteKeepsHooks([...new Set(k)].map(r=>L(r)).join(", ")));if(!A){l(e.stderr,[...i(o.deleteStuck,2),...D(e)]);return d.failure}return m(e,o.deleteDone,
...h,...a?[o.deleteNext(u(e.env,e.selfPath,o.connectCommand),u(e.env,e.selfPath,o.toCloudCommand))]:[])}export{ae as offLocalDelete,y as waitingLines};
