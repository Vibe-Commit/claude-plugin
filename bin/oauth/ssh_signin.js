import{keysFor as y,signWith as k}from"./ssh_key.js";import{CLIENT_ID as f}from"./token.js";async function g(e,n,i){try{const s=await i.fetch(e,{method:"POST",headers:{
"content-type":"application/json",accept:"application/json"},body:JSON.stringify(n),signal:AbortSignal.timeout(i.timeoutMs),redirect:"error"});const r=await s.json()??
{};if(s.ok)return{kind:"ok",body:r};return{kind:"refused",error:typeof r.error==="string"?r.error:""}}catch{return{kind:"none"}}}const u=/^[A-Za-z0-9_-]{43}$/;function w(e,n){
const i=["vibecommit-sign-in-v1",`server: ${n.issuer}`,`account: ${n.login.toLowerCase()}`,`machine: ${n.label}`,`attempt: ${n.challenge}`,`nonce: ${n.challengeId}`,
"expires: "].join("\n");return e.startsWith(i)&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z\n$/.test(e.slice(i.length))}async function v(e){const{label:n,cliVersion:i,
hadTerminal:s}=e.machine;const r=await g(e.endpoints.ssh_challenge_endpoint,{client_id:f,login:e.login,code_challenge:e.challenge,machine:{label:n,cli_version:i,
had_terminal:s}},e);if(r.kind==="refused"&&r.error==="github_account_not_found")return{kind:"browser",why:"no-account"};if(r.kind==="refused"&&r.error==="no_usa\
ble_keys")return{kind:"browser",why:"no-key"};if(r.kind!=="ok")return{kind:"browser",why:"server"};const{challenge_id:t,message:d,key_fingerprints:a}=r.body;if(typeof t!==
"string"||!u.test(t)||typeof d!=="string"||!Array.isArray(a))return{kind:"browser",why:"server"};if(!w(d,{issuer:e.issuer,login:e.login,label:n,challenge:e.challenge,
challengeId:t}))return{kind:"browser",why:"server"};const l=await y(a.filter(h=>typeof h==="string"),{home:e.home,env:e.env,hosts:e.sshHosts});if(l.length===0)return{
kind:"browser",why:"no-key"};const c=await b(l,d,e);if(c===null)return{kind:"browser",why:"not-signed"};const o=await g(e.endpoints.ssh_complete_endpoint,{client_id:f,
challenge_id:t,signature:c.signature},e);if(o.kind==="ok"&&typeof o.body.code==="string"&&typeof o.body.redirect_uri==="string"&&o.body.iss===e.issuer){return{kind:"\
code",code:o.body.code,redirectUri:o.body.redirect_uri}}if(o.kind==="refused"&&o.error==="account_disabled")return{kind:"account-disabled"};if(o.kind==="refused"&&
o.error==="machine_revoked")return{kind:"browser",why:"server",keyFingerprint:c.key.fingerprint};return{kind:"browser",why:"server"}}async function b(e,n,i){const s=performance.
now()+i.keyWaitMs;i.onSigning();for(const r of e){const t=s-performance.now();if(t<=0)return null;const d=await k(r,n,{env:i.env,timeoutMs:t,canAsk:i.canAsk});if(d!==
null)return{key:r,signature:d}}return null}export{w as isOurMessage,v as signInWithKey};
