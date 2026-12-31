import{closeSync as c,existsSync as m,openSync as d,readSync as p,statSync as y}from"node:fs";import{antigravityFinished as S}from"./agents/antigravity.js";import{
DIALECTS as h,agentForTranscript as E,dialectFor as F}from"./agents/registry.js";import{liveAtOf as g}from"./firing.js";import{onDisk as v}from"./packed_sessions.js";
import{sessionFileStem as I,sessionFiringsPath as L,sessionLivePath as x}from"./paths.js";import{linesWithBefore as A,parsedLine as O}from"./session_lines.js";import{
findSubagentTranscriptsChecked as _}from"./session_targets.js";import{SESSION_LIVE_WINDOW_MS as k}from"./spool.js";import{loadSessionState as C}from"./state.js";
function V(t,n,e){return m(L(t,I(n)))||e.some(s=>{const r={repoKey:s,sessionId:n};const{endedAt:o,liveAt:f}=C(t,r);return o!==null||g(f,x(t,r))!==null})}function q(t,n){
return h.some(e=>e.sessionIdFromEnv(t)===n)}function z(t,n,e,s,r){const o=F(E(t,n,e));if(!u(o,e,s,false))return false;const{found:f,listFailed:l}=_(t,n,e,"sizes");
if(l)return false;if(o.id==="antigravity"&&f.length>0)return S(e)&&y(e,{throwIfNoEntry:false})?.size===s;return f.every(i=>r-i.mtimeMs>=k||u(o,i.path,i.size,true))}
const N=500;function u({replyRunning:t},n,e,s){if(t===null||e===0)return false;let r=null;try{r=d(v(n),"r");const o=Buffer.alloc(1);if(p(r,o,0,1,e-1)!==1||o[0]!==
10)return false;let f=N;for(const l of A(r,'"type"',e)){const i=O(l.bytes);if(typeof i!=="object"||i===null)return false;const a=t(i,s);if(a!==null)return!a;if((f-=
1)===0)return false}return false}catch{return false}finally{if(r!==null)c(r)}}export{V as hookFired,z as repliesEnded,q as runsThisCommand};
