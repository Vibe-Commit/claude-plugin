import{SAVE_TOOL as h}from"../hooks/stamp.js";import{holdsSecret as u,overwriteSecrets as b,overwriteSecretsInSpan as O}from"../secrets/overwrite.js";const w=new Set(
["repo_id","model","commit_sha","branch","caller_session"]);const E=new Set(["transcript_records","transcript_file_location"]);const I=new Set(["sha","authored_\
at"]);const j=new Set(["ancestor_sha","successor_sha","match_kind","patch_id"]);const g=new Set([...["conversation","cite","conversation_id","repository_id","co\
mmit","commits","pr_commits","pull_request","caller_session","caller"],...["repo","org","path","file","ref","rev","name","client_name","left","right","known_has\
hes"],...["since","until","turns","view","side","scope"]]);const s=r=>typeof r==="object"&&r!==null&&!Array.isArray(r);const i=r=>JSON.parse(b(JSON.stringify(r)));
function c(r){if(typeof r==="string")return O(Buffer.from(r)).toString("utf8");if(Array.isArray(r))return r.map(c);return s(r)?i(r):r}const y=/^(?:[0-9a-f]{7,64}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;
const a=r=>typeof r==="string"&&y.test(r)?r:i({value:r}).value;function p(r){if(Array.isArray(r))return r.map(p);return s(r)?Object.fromEntries(Object.entries(r).
map(([t,n])=>[i({key:t}).key,p(n)])):r}function f(r,t){if(!s(r))return c(r);const n={};const o={};for(const[m,S]of Object.entries(r)){const d=t(m,S);if(d===null)
n[m]=S;else o[m]=d[0]}return{...o,...p(i(n))}}const A=r=>(t,n)=>r.has(t)?[a(n)]:null;function T(r,t){if(w.has(r))return[a(t)];if(r==="recent_git_log"&&Array.isArray(
t))return[t.map(n=>f(n,A(I)))];if(r==="commit_sha_successor")return[f(t,A(j))];return E.has(r)?[c(t)]:null}const _=r=>y.test(r)||!u(r);function e(r){if(typeof r===
"string")return _(r)?r:a(r);if(Array.isArray(r))return r.map(e);return s(r)?Object.fromEntries(Object.entries(r).map(([t,n])=>[e(t),e(n)])):r}const N=(r,t)=>r===
"cursor"?[t]:g.has(r)?[e(t)]:null;function D(r,t){if(r===h)return f(t,T);if(!s(t))return c(t);const{ref:n,...o}=t;return f(typeof n==="string"&&!_(n)?o:t,N)}const x=r=>e(
r);function M(r,t){if(r===h||!s(t))return false;return[t.path,t.file].some(n=>typeof n==="string"&&!_(n))}export{M as asksForSecretPath,D as scrubbedArguments,x as scrubbedTool};
