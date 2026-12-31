import{loadedFingerprints as c,recordCredentialMeta as u}from"../credential_meta.js";import{whoami as l}from"../oauth/whoami.js";import{credentialFingerprint as t,
ingestUrl as d}from"../post.js";import{recordUploadAccount as f}from"../upload_account.js";async function h(e,o,i=fetch,a={}){const n=d(e.env);if(n===null)return{
kind:"unavailable"};const r=await l(n,o,{fetch:i});if(r.kind==="ok"&&a.record!==false){u(e.home,t(o),{expires_at:r.expiresAt,credential_id:r.credentialId,org_id:r.
orgId,account:r.account,seen_at:e.now().toISOString()},c(e.home,e.env));if(o.source==="file"&&r.account!==null){try{f(e.home,{account:r.account,fingerprint:t(o),
previous:r.account})}catch{}}}return r}export{h as probeCredential};
