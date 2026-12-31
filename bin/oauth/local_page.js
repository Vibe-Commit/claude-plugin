import{randomBytes as m}from"node:crypto";import{createServer as d}from"node:http";const f={"content-type":"text/html; charset=utf-8","content-security-policy":"\
default-src 'none'; style-src 'unsafe-inline'","cache-control":"no-store","referrer-policy":"no-referrer",connection:"close"};const o=e=>e.replace(/[&<>"']/g,t=>`\
&#${t.charCodeAt(0)};`);function w(e){return["<!doctype html>",'<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">',
`<title>${o(e.title)}</title>`,"<style>:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;max-width:34rem;margin:15vh auto;padding:0 1.5rem}h\
1{font-size:1.25rem}</style>","</head><body>",`<h1>${o(e.title)}</h1>`,...e.lines.map(t=>`<p>${o(t)}</p>`),...e.links.length===0?[]:["<ul>",...e.links.map(({label:t,
url:i})=>`<li><a href="${o(i)}">${o(t)}</a></li>`),"</ul>"],"</body></html>"].join("\n")}const p=5e3;async function $(e,t,i=p){const s=`/${m(16).toString("hex")}`;
await new Promise(l=>{const n=d((h,c)=>{if(h.url!==s){c.writeHead(404,{connection:"close"}).end();return}c.writeHead(200,f);c.end(e,()=>r())});const r=()=>{clearTimeout(
a);n.close();l()};const a=setTimeout(()=>{n.closeAllConnections();r()},i);n.on("error",r);n.listen(0,"127.0.0.1",()=>{if(!t(`http://127.0.0.1:${n.address().port}${s}`))
r()})})}export{f as PAGE_HEADERS,w as renderPage,$ as showPage};
