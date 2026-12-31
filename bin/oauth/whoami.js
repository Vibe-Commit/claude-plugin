import{CLIENT_VERSION as l,CLIENT_VERSION_HEADER as u}from"../version.js";const s="/ingest/v1/whoami";const d=2e3;function _(e){return new URL(s,e).toString()}const n=e=>typeof e===
"string"&&e!=="";async function p(e,i,o){const a=new AbortController;const c=setTimeout(()=>a.abort(),o.timeoutMs??d);try{const r=await o.fetch(_(e),{method:"GE\
T",headers:{authorization:`Bearer ${i.expose()}`,accept:"application/json",[u.toLowerCase()]:l},signal:a.signal,redirect:"error"});if(r.status===401)return{kind:"\
unauthorized"};if(r.status!==200)return{kind:"unavailable"};const t=await r.json();if(typeof t!=="object"||t===null)return{kind:"unavailable"};if(!n(t.credential_id)||
!n(t.org_id)||!n(t.org_name)){return{kind:"unavailable"}}return{kind:"ok",credentialId:t.credential_id,orgId:t.org_id,orgName:t.org_name,expiresAt:n(t.expires_at)?
t.expires_at:null,account:n(t.account)?t.account:null}}catch{return{kind:"unavailable"}}finally{clearTimeout(c)}}export{s as WHOAMI_PATH,d as WHOAMI_TIMEOUT_MS,p as whoami,_ as whoamiUrl};
