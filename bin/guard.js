import{deleteDue as p,enterMode as L,LOCAL_HOST as A,LOCAL_ORIGIN as P,lookAtLocal as R,modeAt as E,modeNow as m}from"./mode.js";const _=["POST /ingest/v1/sessi\
on","POST /ingest/v1/commits","GET /ingest/v1/grants","POST /ingest/v1/grants/sync","POST /mcp","POST /erasure/session/preview","POST /erasure/session","POST /e\
rasure/session/cancel","POST /local/v1/scan-old-sessions","POST /local/v1/repository-facts","POST /local/v1/upload-export"];class n extends TypeError{constructor(s){
super(`VibeCommit made no request: ${s}`);this.name="RequestRefused"}}const x=async(e,s,t)=>(await import("./local_package.js")).askPackage(e,s,t);const y="x-ol\
d-sessions-left";const $=e=>new URL(typeof e==="string"?e:e instanceof URL?e.href:e.url);async function C(e,s,t,r){if(p(e)!==null)throw new n("everything record\
ed here is being deleted");const c=(t?.method??"GET").toUpperCase();if(s.origin!==P)throw new n("this computer is in local mode");if(!_.includes(`${c} ${s.pathname}`))
throw new n(`local mode has no answer to ${c} ${s.pathname}`);const a=new Headers(t?.headers);a.delete("authorization");const o=t?.signal??void 0;o?.throwIfAborted();
const d=t?.body==null?new Uint8Array:new Uint8Array(await new Response(t.body).arrayBuffer());a.delete(y);const l={method:c,path:`${s.pathname}${s.search}`,headers:Object.
fromEntries(a),body:d};if(s.pathname!=="/mcp")return O(await r(e,l,o));const{oldSessionsLeft:S,readFirst:g}=await import("./old_sessions.js");const w=()=>{const h=S(
e);return h===null?l:{...l,headers:{...l.headers,[y]:h}}};const{savesNow:T,whenSaved:b}=await import("./saves_now.js");const v=T(e,process.env);let i=await r(e,
w(),o);const u=async()=>await r(e,w(),o).catch(()=>i);const f=i.headers["x-read-first"];if(f!==void 0&&await g(e,process.env,f))i=await u();if(N.test(Buffer.from(
i.body).toString("latin1"))&&await b(e,process.env,v))i=await u();return O(i)}const N=/\bno_session\b/;function O(e){return new Response(e.status===204||e.status===
304?null:new Uint8Array(e.body),{status:e.status,headers:{...e.headers}})}function U(e,s,t=x){return async(r,c)=>{const a=m(e);if(a==="unreadable")throw new n("\
the file that says whether this computer is in local mode can't be read");if(a!==E(e))throw new n("this computer was switched between local mode and the cloud");
const o=$(r);if(a==="local")return await C(e,o,c,t);if(o.hostname===A)throw new n("the address is one of local mode's");const d=await s(r,c);if(m(e)!=="cloud"){
void d.body?.cancel().catch(()=>void 0);throw new n("this computer was switched to local mode while the server answered")}return d}}const q=["why","read","erase",
"__upload-worker"];function G(e,s,t=[]){if(q.includes(t[0]??"")&&t.includes("--local"))R(e);L(e,s);globalThis.fetch=U(e,globalThis.fetch);return p(e)}export{_ as ANSWERED_LOCALLY,U as guardedFetch,G as startGuarded};
