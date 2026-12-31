import{noteDisclosureShown as w}from"../commit_scope_notice.js";import{COMMANDS as a}from"../copy/index.js";import{GITHUB_SIGNIN as A,UNASKED as t}from"../copy/sign_in.js";
import{channelCommand as d}from"../install.js";import{terminalSafe as m}from"../printable.js";import{tildePath as v,truncatePath as N,wrap as f}from"../term.js";
import{EXIT as p}from"../exit.js";import{choiceSaved as P,forgetOffer as C,machineCapture as $,offersStillGranted as U}from"../machine_state.js";import{nextStep as E,
toolsExit as B,toolsLeftOut as D,unaskedToolsLines as L}from"./agent_tools.js";import{disclosure as y}from"./connect.js";import{writeLines as G}from"./context.js";
import{noticeLines as T}from"./notice.js";const V=(n={})=>({added:[],signedInAs:null,found:[],leftOut:null,waiting:null,noBackfill:n.noBackfill===true});function Y(n,e){
n.waiting=e.waiting??null;if(e.kind==="credential")n.signedInAs=e.signedInAs??null}function Z(n,e,s,l,r=null){if(e.noBackfill)C(n.home);H(n,e,s,r,l===p.ok?E(n,r)??
b(n,e):null);return l===p.ok&&e.waiting!==null?p.notConnected:B(l,r)}function b(n,e){if($(n.home).kind!=="none"||e!==null&&(e.found.length>0||e.leftOut!==null))
return null;const s=d(n.env,n.selfPath,a.connect);const l=`${s} ${t.repository}`;return P(n.home)?t.nothingCapturedNow(l):t.nothingCaptured(s,l)}const x=(n,e)=>N(
v(n,e),46);const h=10;function H(n,e,s,l=null,r=null){const c=o=>d(n.env,n.selfPath,`${a.connect} ${o}`);const i=[];if(e.added.length>0){const[o,...u]=e.added;const O=u.
length>0?t.name:o?.off??"";const I=d(n.env,n.selfPath,`${a.off} ${O}`.trimEnd());w();i.push("",...y(n,s),...f(t.stop(e.added.map(({name:S})=>m(S)).join(", "),I),
2))}else if(e.signedInAs!==null||e.waiting==="first"){i.push("",...T(n.colour),"")}if(e.signedInAs!==null){const o=a.machinesRevoke(e.signedInAs.machineId.slice(
0,8));i.push(...f(A.endSignIn(d(n.env,n.selfPath,o)),2))}if(l!==null)i.push(...L(n,l));if(e.leftOut!==null){const o=m(e.leftOut.name);i.push("",...f((e.leftOut.
turnedOff?t.staysOff:t.notAdded)(o,c(e.leftOut.add)),2))}if(e.found.length>0){const o=d(n.env,n.selfPath,a.scan);i.push("",...f(t.found,2),...e.found.slice(0,h).
map(u=>`    ${m(u)}`));if(e.found.length>h)i.push(...f(t.more(e.found.length-h,o),4));i.push(...f(t.add(c(t.repository)),2))}const g=U(n.home).length>0;const k=l===
null?null:D(n,l);for(const o of[g?null:r,k])if(o!==null)i.push("",...f(o,2));if(g)i.push("",...f(t.askAboutEarlier(d(n.env,n.selfPath,a.backfill)),2));G(n.stdout,
i)}export{Z as endUnasked,x as folderName,Y as noteSignIn,b as nothingCaptured,H as printUnasked,V as startUnasked};
