import{HTTP_TIMEOUT_MS as c}from"./signin.js";const l="/oauth/ingest-credential/retire";const p=3e3;function d(e){return new URL(l,e).toString()}async function k(e,i,r,t){
const a=new AbortController;const n=setTimeout(()=>a.abort(),t.timeoutMs??c);try{const o=await t.fetch(d(e),{method:"POST",headers:{authorization:`Bearer ${i.expose()}`,
"content-type":"application/json",accept:"application/json"},body:JSON.stringify({old_token:r.expose()}),signal:a.signal,redirect:"error"});if(o.status===404)return{
kind:"unknown"};if(o.status!==200)return{kind:"failed"};const s=await o.json();if(s?.retired===true)return{kind:"retired"};if(s?.retired===false)return{kind:"no\
t-retired"};return{kind:"failed"}}catch{return{kind:"failed"}}finally{clearTimeout(n)}}async function m(e,i,r){const t=await u(e,i,r);return t.kind==="gone"?{kind:"\
failed"}:t}async function u(e,i,r){const t=new AbortController;const a=setTimeout(()=>t.abort(),r.timeoutMs??c);try{const n=await r.fetch(d(e),{method:"POST",headers:{
authorization:`Bearer ${i.expose()}`,"content-type":"application/json",accept:"application/json"},body:JSON.stringify({self:true}),signal:t.signal,redirect:"err\
or"});if(n.status===404)return{kind:"unknown"};if(n.status===401)return{kind:"gone"};if(n.status!==200)return{kind:"failed"};const o=await n.json();return o?.retired===
true?{kind:"retired"}:{kind:"failed"}}catch{return{kind:"failed"}}finally{clearTimeout(a)}}export{l as RETIRE_PATH,p as REVOKE_TIMEOUT_MS,k as retireCredential,d as retireUrl,m as selfRevokeCredential,u as selfRevokeOutcome};
