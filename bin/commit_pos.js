import{closeSync as a,openSync as m,readSync as S}from"node:fs";import{onDisk as h}from"./packed_sessions.js";const y="x-commits-pos";function g(n,t,i){if(!Number.
isSafeInteger(t)||!Number.isSafeInteger(i)||t<0||i<t)return null;let o=null;try{o=m(h(n),"r");const e=Buffer.alloc(64*1024);let r=t;let c=0;while(r<i){const s=Math.
min(e.length,i-r);const l=S(o,e,0,s,r);if(l<=0)return null;for(let u=0;u<l;u+=1)if(e[u]===10)c+=1;r+=l}return c}catch{return null}finally{if(o!==null){try{a(o)}catch{}}}}
function d(n,t,i,o){if(n===null||!Number.isSafeInteger(n)||n<0||i)return"";if(n>t.to)return"";if(n<=t.from)return"b";const e=o(t.from,n);if(e===null)return"";return e===
0?"b":String(e)}function b(n,t,i,o,e){const r=n.observedPos;if(r===void 0||r.length!==n.shas.length)return null;const c=t==="cursor"?r:r.map((l,u)=>(n.observedAts?.[u]??
null)===null?l:null);const s=c.map(l=>d(l,i,o,(u,f)=>g(e,u,f)));return s.some(l=>l!=="")?s.join(","):null}export{y as COMMITS_POS_HEADER,b as commitPositionSlots,g as countRecords,d as positionSlot};
