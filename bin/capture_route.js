import{printableName as f}from"./oauth/org_answers.js";import{MAX_ERROR_BODY_BYTES as _,readCappedJson as p}from"./post.js";import{CLIENT_VERSION as d,CLIENT_VERSION_HEADER as m}from"./version.js";
const g="/ingest/v1/capture/route";const y=3e3;const E=["team","team_unsynced","own_personal","not_member","sharing_off","no_github_access","github_not_confirme\
d","org_paused","org_deleting","installation_suspended","other_personal_owner","unowned","not_github"];function R(r){if(r===null||typeof r!=="object"||Array.isArray(
r))return null;const n=r;if(typeof n.reason!=="string"||!E.includes(n.reason))return null;const o=n.destination;if(o===null||typeof o!=="object"||Array.isArray(
o))return null;const t=o;if(t.kind!=="personal"&&t.kind!=="team")return null;if(typeof t.org_id!=="string"||t.org_id==="")return null;if(typeof n.basis!=="strin\
g"||n.basis==="")return null;const a=n.reason==="team"||n.reason==="team_unsynced";if(a!==(t.kind==="team"))return null;const s=t.org_name;if(s!==null&&typeof s!==
"string")return null;const l=i=>typeof i==="string"?f(i)||null:null;const e=n.owner;let u=null;if(e!==void 0&&e!==null){if(typeof e!=="object"||Array.isArray(e))
return null;const i=e;if(typeof i.org_id!=="string"||i.org_id==="")return null;const c=i.org_name;if(typeof c!=="string")return null;u=l(c)}return{reason:n.reason,
destination:t.kind,orgName:l(s),ownerName:u}}async function A(r,n,o,t){const a=new AbortController;const s=setTimeout(()=>a.abort(),t.timeoutMs??y);try{const l=new URL(
g,r);l.searchParams.set("repo",o);const e=await t.fetch(l.toString(),{method:"GET",headers:{authorization:`Bearer ${n.expose()}`,accept:"application/json",[m.toLowerCase()]:d},
signal:a.signal,redirect:"error"});if(e.status===401)return{kind:"unauthorized"};if(e.status!==200)return{kind:"unavailable"};const u=R(await p(e,a.signal,_));return u===
null?{kind:"unavailable"}:{kind:"ok",...u}}catch{return{kind:"unavailable"}}finally{clearTimeout(s);a.abort()}}export{g as CAPTURE_ROUTE_PATH,y as CAPTURE_ROUTE_TIMEOUT_MS,E as ROUTE_REASONS,A as fetchCaptureRoute};
