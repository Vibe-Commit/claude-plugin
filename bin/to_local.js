import{mkdirSync as F,rmSync as G}from"node:fs";import{join as f}from"node:path";import{hideOutbox as W}from"./commit_outbox.js";import{readErased as a}from"./erased_list.js";
import{raiseLines as S}from"./firing.js";import{cloudFile as m,deletedPath as M,isFileAt as A,machineDir as c,modeNow as P,readMode as C,SIGN_IN_FILES as O}from"./mode.js";
import{changeMode as p,PERMISSIONS as y,DELETE_SIGN_IN as I,HOOK_WAITS_MS as H,whatIsLeft as R}from"./mode_switch.js";import{endWorkers as L,endWorkersNow as j}from"./our_workers.js";
const b=e=>p(e,r=>{if(r?.unfinished!==I)return null;const{unfinished:t,...n}=r;return n});function w(e,r){let t=true;for(const n of r){try{G(f(c(e),n),{recursive:true,
force:true})}catch{t=false}}return t}function D(e){const r=w(e,[...O.filter(t=>A(f(c(e),t))),...O.map(m)]);for(const t of O){try{F(f(c(e),t),{recursive:true,mode:448})}catch{}}
return r}const N=({outboxOwedMs:e,unfinished:r,toCloudMs:t=[],toLocalMs:n=[]})=>e??(r===I&&t.length===0?n[0]:void 0);function x(e,r=false){try{const t=C(e);const n=t.
kind==="ok"?N(t.file):void 0;if(n===void 0)return;const l=W(e,r?Infinity:n);p(e,s=>{if(s===null||N(s)!==n)return null;const{outboxOwedMs:i,...o}=s;return l?i===
void 0?null:o:i===void 0?{...o,outboxOwedMs:n}:null})}catch{}}const K=1e3;const g=e=>f(c(e),"state");async function Y(e,r){let t=false;p(e,i=>{const o=Date.now();
const d=i?.toCloudMs?.map(u=>u>o?o-1:u);t=i?.outboxOwedMs===void 0&&(d===void 0||d.length===0);const _=t?o:i?.outboxOwedMs;const E=u=>d?.find(v=>v>u)??o;const k=[
...(i?.toLocalMs??[]).filter(u=>o-E(u)<H),o];return{mode:"local",...r,...i?.deleteDueMs===void 0?{}:{deleteDueMs:i.deleteDueMs},...d===void 0?{}:{toCloudMs:d},..._===
void 0?{}:{outboxOwedMs:_},toLocalMs:k,unfinished:I}});const n=()=>P(e)!=="local";await L(g(e));if(n())return null;S(e,a(e,M(e)));x(e,t);const l=D(e);await new Promise(
i=>setTimeout(i,K));if(n())return null;await L(g(e));if(n())return null;S(e,a(e,M(e)));x(e);const s=w(e,y)&&l;if(s)b(e);return s}let T=null;function Z(){return T}
function $(e){try{const r=R(e);if(r===null)return;const t=()=>{j(g(e));S(e,a(e,M(e)));x(e)};t();const n=D(e);t();if(!w(e,y)||!n)return;b(e);T=r}catch{}}export{$ as finishSwitch,x as moveOwedOutbox,Y as switchToLocal,Z as whatWasLeft};
