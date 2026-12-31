import{INGEST_TOKEN_PREFIX as a,readSecretFile as u}from"./credential.js";import{pendingRevokePath as l}from"./paths.js";const f=30*60*1e3;function y(e,n){if(e.
lease===null)return false;const i=Math.min(Date.parse(e.lease.lease_until),Date.parse(e.minted_at)+f);if(!(i>n.getTime()))return false;try{process.kill(e.lease.
pid,0);return true}catch(o){return o.code==="EPERM"}}function k(e){const n=u(e,l(e));if(n.kind==="absent")return{kind:"absent"};if(n.kind!=="ok")return{kind:"re\
fused",read:n};try{const i=JSON.parse(n.raw);if(i===null||typeof i!=="object"||!Array.isArray(i.revokes))return{kind:"refused",read:{kind:"unreadable"}};const o=[];
for(const s of i.revokes){if(s===null||typeof s!=="object")return{kind:"refused",read:{kind:"unreadable"}};const t=s;if(typeof t.token!=="string"||!t.token.startsWith(
a)||typeof t.minted_at!=="string"||typeof t.origin!=="string"){return{kind:"refused",read:{kind:"unreadable"}}}const r=t.lease;const d=r!==null&&r!==void 0&&typeof r===
"object"&&typeof r.pid==="number"&&Number.isInteger(r.pid)&&typeof r.lease_until==="string"?{pid:r.pid,lease_until:r.lease_until}:null;o.push({token:t.token,minted_at:t.
minted_at,origin:t.origin,lease:d})}return{kind:"ok",rows:o}}catch{return{kind:"refused",read:{kind:"unreadable"}}}}function c(e){const n=k(e);return n.kind==="\
ok"?n.rows:[]}function b(e){return c(e).length}export{f as LEASE_MS,b as countPendingRevokes,y as leased,c as readPendingRevokes,k as readQueue};
