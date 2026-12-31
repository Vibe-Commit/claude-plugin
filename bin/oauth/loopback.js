import{createServer as p}from"node:http";import{PAGE_HEADERS as g}from"./local_page.js";import{statesMatch as x}from"./pkce.js";const a="127.0.0.1";const A="/ca\
llback";async function C(t){let c;const s=new Promise(r=>{c=r});const l={res:null};const n=p((r,e)=>{const i=new URL(r.url??"/",`http://${a}`);const u=l.res===null?
P(i.searchParams,t):null;if(u===null){e.writeHead(400,{"content-type":"text/plain; charset=utf-8"});e.end(t.page.refused);return}if(t.hold===true){l.res=e;clearTimeout(
o);c(u);return}e.writeHead(200,{"content-type":"text/plain; charset=utf-8"});e.end(u.kind==="code"?t.page.done:t.page.refused);m(u)});const o=setTimeout(()=>m({
kind:"timeout"}),t.deadlineMs);o.unref();let f=false;const d=()=>{if(f)return;f=true;clearTimeout(o);n.closeAllConnections();n.close()};const m=r=>{d();c(r)};await new Promise(
(r,e)=>{n.once("error",e);n.listen(0,a,r)});const{port:w}=n.address();const h=async r=>{const{res:e}=l;if(e!==null&&!e.destroyed){e.writeHead(200,g);await new Promise(
i=>{e.once("close",i);e.end(r,i)})}d()};return{redirectUri:`http://${a}:${w}${A}`,result:s,answer:h,close:d}}function P(t,c){const s=t.get("state");if(s===null||
!x(c.expectedState,s))return null;const l=t.get("iss");if(l!==c.expectedIssuer)return null;const n=t.get("error");if(n!==null&&n!=="")return{kind:"denied",error:n};
const o=t.get("code");if(o===null||o==="")return null;return{kind:"code",code:o}}export{A as CALLBACK_PATH,a as LOOPBACK_HOST,C as listenForCallback};
