const l="2026-07-28";const i=t=>typeof t==="object"&&t!==null&&!Array.isArray(t);const m=t=>/^[\x21-\x7e]+$/.test(t)?t:`=?base64?${Buffer.from(t,"utf8").toString(
"base64")}?=`;async function u(t,d,a,n,s){const o=n.method==="tools/call"?n:null;let r=0;try{const c=await s.fetch(t,{method:"POST",headers:{authorization:`Bear\
er ${d.expose()}`,"content-type":"application/json",accept:"application/json, text/event-stream","mcp-protocol-version":l,"mcp-method":n.method,...o===null?{}:{
"mcp-name":m(o.name)},"x-vibecommit-agent":a.kind},body:JSON.stringify({jsonrpc:"2.0",id:1,method:n.method,params:{...o===null?{}:{name:o.name,arguments:o.arguments},
_meta:{"io.modelcontextprotocol/protocolVersion":l,"io.modelcontextprotocol/clientCapabilities":{},"io.modelcontextprotocol/clientInfo":a.clientInfo,...o===null||
o.sessionId===null?{}:{sessionId:o.sessionId}}}}),signal:s.signal,redirect:"error"});r=c.status;if(r===401)return{kind:"unauthorized"};const e=await c.json();if(i(
e)&&i(e.error))return{kind:"rpc-error",error:e.error};if(i(e)&&i(e.result))return{kind:"result",result:e.result};return{kind:"http-error",status:r}}catch{return r===
0||s.signal.aborted?{kind:"unreachable"}:{kind:"http-error",status:r}}}export{u as askServer};
