import{CLIENT_ID as i}from"./token.js";async function a(e,o,t){try{const n=await t.fetch(e,{method:"POST",headers:{"content-type":"application/json",accept:"app\
lication/json"},body:JSON.stringify({token:o.expose(),client_id:i}),signal:AbortSignal.timeout(t.timeoutMs),redirect:"error"});return n.ok}catch{return false}}export{a as endSession};
