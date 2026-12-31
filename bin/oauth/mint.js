import{IngestCredential as f,INGEST_TOKEN_PREFIX as m}from"../credential.js";const p="/oauth/ingest-credential";const y=128;const g="vibecommit CLI";const k=new RegExp(
`^${m}[A-Za-z0-9_-]+$`);function x(e){return new URL(p,e).toString()}function _(e){const n=e.trim();return n===""?g:n.slice(0,y)}function A(e){if(e===null||!/^\d+$/.
test(e.trim()))return null;const n=Number.parseInt(e.trim(),10);return n>0?n:null}async function L(e,n,l,s){const a=new AbortController;const d=setTimeout(()=>a.
abort(),s.timeoutMs);let t;try{t=await s.fetch(e,{method:"POST",headers:{authorization:`Bearer ${n.expose()}`,"content-type":"application/json",accept:"applicat\
ion/json"},body:JSON.stringify({label:l}),signal:a.signal,redirect:"error"})}catch{return{kind:"unreachable"}}finally{clearTimeout(d)}if(t.status===401)return{kind:"\
unauthorized"};let c;try{c=await t.json()}catch{return t.status===201?{kind:"malformed"}:{kind:"refused",status:t.status,error:""}}const r=c??{};if(t.status!==201){
const o=typeof r.error==="string"?r.error:"";if(t.status===403&&o==="client_not_permitted")return{kind:"wrong-client"};const u=t.status===429?A(t.headers.get("r\
etry-after")):null;return{kind:"refused",status:t.status,error:o,...u===null?{}:{retryAfterS:u}}}if(typeof r.token!=="string"||!k.test(r.token))return{kind:"mal\
formed"};const i=o=>typeof o==="string"&&o!==""?o:null;return{kind:"ok",credential:new f(r.token,"file"),facts:{credentialId:i(r.credential?.id),expiresAt:i(r.credential?.
expires_at),account:i(r.account)}}}export{y as LABEL_MAX,p as MINT_PATH,_ as machineLabel,x as mintUrl,L as requestMint};
