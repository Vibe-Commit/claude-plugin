import{PICKER as s,REPLACE as m}from"../copy/index.js";import{GITHUB_SIGNIN as y}from"../copy/sign_in.js";import{isAffirmative as T,normalizeOwner as A,normalizeSlug as v,
ownerOfSlug as C,readAccountState as b,readPendingOffer as F,holdsAny as M,updateGrants as H,writeAccountState as j}from"../consent.js";import{existsSync as D}from"node:fs";
import{metaFor as U}from"../credential_meta.js";import{stoppedSyncReason as L}from"./sync_reason.js";import{EXIT as w}from"../exit.js";import{fetchAccountGrants as W,
GRANTS_VERB_BODY_BYTES as V}from"../grants_sync.js";import{readAccountView as $,syncForVerb as z}from"../grants_verb.js";import{channelCommand as R,connectCommandFor as O}from"../install.js";
import{COMMANDS as g}from"../copy/index.js";import{addPendingRevoke as Y,holdsRow as E,removePendingRevoke as I,revokeHeld as q}from"../pending_revoke.js";import{
machineCapture as K,readPerClone as Q}from"../machine_state.js";import{credentialsPath as X}from"../paths.js";import{credentialFingerprint as J,ingestUrl as Z}from"../post.js";
import{paint as p,renderErrorBlock as N,wrap as a}from"../term.js";import{saveForAccount as x}from"./finish_mint.js";import{askOrCancel as ee,connectRerunOf as S,
savedBlock as ne}from"./connect.js";import{credentialProblemBlock as _}from"./credential_problem.js";import{writeLines as c}from"./context.js";import{isPrintableName as oe,
terminalSafe as re}from"../printable.js";function be(e,n){const r=[];for(const t of e.stopOwners)r.push({op:"revoke",kind:"owner",value:t});for(const t of[...e.
stopRepos,...e.stopClones])r.push({op:"revoke",kind:"repo",value:t});for(const t of e.addOwners)r.push({op:"grant",kind:"owner",value:t});for(const t of e.addRepos)
r.push({op:"grant",kind:"repo",value:t});for(const t of e.turnOn){r.push({op:"include",kind:"repo",value:t});if(!n(t))r.push({op:"grant",kind:"repo",value:t})}return r}
function Ee(e,n){const r=new Set(n.map(v));const t=e.addRepos.filter(o=>r.has(o));const i=t.length===0?e:{...e,addRepos:e.addRepos.filter(o=>!r.has(o)),turnOn:[
...e.turnOn,...t]};return{change:i,accountOff:new Set(i.turnOn.filter(o=>r.has(o)))}}async function Ie(e,n,r,t=false){const i=$(e.home,Q(e.home).flatMap(d=>d.slug===
null?[]:[d.slug]),{kind:"skipped"});const o=(i===null?[]:i.notHere).filter(oe);if(o.length===0)return{names:[],cancelled:false,sync:null};const l=o.map(d=>re(d));
c(e.stdout,["",...a(s.joinAlso(l.join("\n")),2),...o.length>3?l.map(d=>`    ${d}`):[]]);const u=await ee(e,`  ${p(e.colour,"text",s.joinQuestion)} ${p(e.colour,
"muted",r)} `);if(u===null||!T(u)){c(e.stdout,["",...a(s.joinDeclined(R(e.env,e.selfPath,g.status)),2)]);return{names:[],cancelled:u===null,sync:null}}const f=o.
filter(d=>d.endsWith("/")).map(d=>A(d.slice(0,-1)));const h=o.filter(d=>!d.endsWith("/")).map(v);try{H(e.home,d=>{const P=[...new Set([...d.owners,...f])];return{
...d,owners:P,repos:[...new Set([...d.repos,...h.filter(G=>!P.includes(C(G)))])]}},()=>({pending_offer:[...F(e.home),...f.map(d=>({kind:"owner",value:d})),...h.
map(d=>({kind:"repo",value:d}))]}))}catch{return{names:[],cancelled:false,sync:null}}const k=await z(e,false,n,{quietFirst:t});return{names:o,cancelled:false,sync:k}}
function Ne(e,n,r=O(e.env,e.selfPath)){if(n===null)return[];if(n.kind==="ran"&&n.result.kind==="synced")return[];if(n.kind==="ran"){const o=L(e,n.result,r);if(o!==
null)return o}const t=R(e.env,e.selfPath,g.status);const i=M(e.home);return a(i?s.accountNotToldHeld(t):s.accountNotTold(t),2).map(o=>p(e.colour,"muted",o))}async function _e(e,n){
if(n.signIn===null)return B(e,n);let r="occupied";const t=await n.signIn.save(()=>(r=B(e,n))==="committed");return t==="saved"?"committed":r}function B(e,n,r=(t,i)=>x(
e,i,U(t,J(i))?.account??null,null)){if(n.credential===null)return"lost";const t=E(e.home,n.credential.expose());if(t==="gone")return"lost";if(t==="unusable")return"\
unrecorded";if(D(X(e.home)))return"occupied";r(e.home,n.credential);n.committed=true;I(e.home,n.credential.expose());ne(e,n.notes);if(n.snapshot!==null){try{j(e.
home,{account:{owners:n.snapshot.owners,repos:n.snapshot.repos,excluded:n.snapshot.excluded,epoch:n.snapshot.epoch,synced_at:e.now().toISOString()},refused:[],stale:false,
last_get_at:b(e.home).last_get_at})}catch{}}return"committed"}function te(e){let n=null;let r="";const t={record:(i,o)=>{const l=Y(e.home,i,o,e.now(),{lease:true});
if(l.kind==="written")r=new URL(o).origin;else n=l;return l.kind==="written"},release:i=>I(e.home,i.expose()),holds:i=>E(e.home,i.expose())};return{hold:t,refusal:()=>n,
origin:()=>r}}function ie(e,n,r,t){const i=n!==null&&n.kind==="refused"?n.read:null;if(i!==null&&i.kind==="insecure-file"){c(e.stderr,["",...N(_(i,t.rerun),e.colour)])}else if(t.
which==="g"){c(e.stdout,["",...a(s.gNotRecorded,2).map(o=>p(e.colour,"muted",o))])}else{c(e.stdout,["",...a(m.replaceNotRecorded,2).map(o=>p(e.colour,"muted",o))])}
c(e.stdout,a(r?m.declinedRevoked:m.declinedOrphan,2).map(o=>p(e.colour,"muted",o)))}async function Be(e,n,r,t){if(r.browser===void 0)return{kind:"exit",code:w.failure};
const i=te(e);const o=await r.browser(e,"connect",{device:n.device===true,scope:"repos",hold:i.hold,...n.github==null?{}:{github:n.github},connectPath:{rerun:S(
e,n),deviceRerun:S(e,{...n,device:true}),replacing:false,grantsWritten:K(e.home).kind==="on"}});if(o.kind==="unrecorded"){ie(e,i.refusal(),o.revoked,{rerun:S(e,
n),which:"g"});return{kind:"exit",code:w.failure}}if(o.kind==="failed")return{kind:"exit",code:w.notConnected};if(o.kind!=="held")return{kind:"exit",code:w.failure};
const l=Z(e.env);const u=l===null?null:await W(l,o.credential,{fetch:t.fetch,...t.timeoutMs===void 0?{}:{timeoutMs:t.timeoutMs},maxBodyBytes:V});const f=u!==null&&
u.kind==="ok"?u:null;return{kind:"minted",credential:o.credential,signIn:o.signIn??null,snapshot:f,notes:o.notes??[],origin:i.origin()}}function Ge(e){const n=e.
owners.map(A);const r=new Set(e.excluded);return{addOwners:n,addRepos:e.repos.map(v).filter(t=>!r.has(t)&&!n.includes(C(t))),turnOn:[],stopOwners:[],stopRepos:[],
stopClones:[]}}async function Te(e,n,r,t=O(e.env,e.selfPath)){if(r.credential===null||r.committed)return;const i=await r.signIn?.end()??true;const o=await q(e.home,
r.credential,r.origin,n.fetch??globalThis.fetch);if(o.insecure!==null){c(e.stderr,["",...N(_(o.insecure,O(e.env,e.selfPath)),e.colour)])}if(r.end===null)return;
const l=r.end==="cancelled";const u=t;const f=o.kind==="revoked"?m.declinedRevoked:o.kind==="waiting"?s.gRemovedWillTell:m.declinedOrphan;const h=o.kind==="orph\
an"||o.kind==="unrevocable";const k=R(e.env,e.selfPath,g.machines);if(r.end==="occupied"){c(e.stdout,["",...a(s.gOccupied(u),2),...a(i?f:y.notEnded(k),2)]);return}
if(!i){c(e.stdout,["",...a(y.declinedNotEnded(k),2)]);return}const d=r.end==="lost"&&o.kind==="revoked"?s.gRevokedElsewhere(u):r.end==="unrecorded"&&!h?s.gRecordUnusable(
u):h?m.declinedOrphan:l?o.kind==="revoked"?s.gCancelledRevoked:s.gCancelledRemoved:o.kind==="revoked"?s.gDeclinedRevoked:s.gDeclinedRemoved;c(e.stdout,l?["","",
...a(d,2)]:["",...a(d,2)])}function Fe(e){return b(e).account}export{Ge as accountChange,Ne as accountNoteLines,be as changeOps,_e as commitG,B as commitHeld,Ie as joiningMachine,Fe as lastAccountState,Be as mintForG,ie as printUnrecorded,
Te as settleG,Ee as splitAccountExclusions,te as writeAheadHold};
