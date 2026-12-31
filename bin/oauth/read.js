const p="2.0";async function y(l,u,d,m,n){const o=new AbortController;const f=setTimeout(()=>o.abort(),n.timeoutMs);let t;try{t=await n.fetch(l,{method:"POST",headers:{
authorization:`Bearer ${u.expose()}`,"content-type":"application/json",accept:"application/json"},body:JSON.stringify({jsonrpc:p,id:1,method:"tools/call",params:{
name:d,arguments:m}}),signal:o.signal,redirect:"error"})}catch{return{kind:"unreachable"}}finally{clearTimeout(f)}if(t.status===401)return{kind:"unauthorized"};
let a;try{a=await t.json()}catch{return{kind:"malformed"}}const r=a;if(r.error!==void 0&&r.error!==null){const{code:s,message:c}=r.error;return{kind:"rpc-error",
code:typeof s==="number"?s:0,message:typeof c==="string"?c:""}}const e=r.result?.content;if(!Array.isArray(e)||e.length===0)return{kind:"malformed"};const i=e[0].
text;if(typeof i!=="string")return{kind:"malformed"};try{return{kind:"ok",document:JSON.parse(i),isError:r.result?.isError===true}}catch{return{kind:"malformed"}}}export{y as callTool};
