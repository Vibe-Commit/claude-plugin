function g(n,l,d,u=()=>null){if(n===void 0)return null;const{lineOf:t,observedPos:r}=n;if(t===void 0||r===void 0||t.length!==n.shas.length||r.length!==n.shas.length)
return null;const f=n.observedAts;const s=[];let o;for(let e=0;e<n.shas.length;e+=1){const i=r[e];if(i!==null&&i!==void 0){if(!d&&Number.isSafeInteger(i)&&i>=0&&
i<=l.to)s.push(e);continue}const a=f?.[e];if(a===null||a===void 0||!Number.isFinite(a))continue;o??=u();if(o!==null&&o>=a)s.push(e)}if(s.length===0)return null;
const p=new Set(t);const c=new Set(s.map(e=>t[e]));for(let e=0;e<n.count;e+=1)if(!p.has(e))c.add(e);const h=e=>e===void 0?void 0:s.map(i=>e[i]);const b={shas:s.
map(e=>n.shas[e]),attributions:s.map(e=>n.attributions[e]),files:s.map(e=>n.files[e]),...n.observedAts===void 0?{}:{observedAts:h(n.observedAts)},observedPos:h(
r),lineOf:s.map(e=>t[e]),count:c.size};return{commits:b,consume:c}}function v(n,l){const d=[];let u=0;for(const t of n){const r=new Set;for(const f of l)if(f>=u&&
f<u+t.count)r.add(f-u);if(r.size>0)d.push({repoKey:t.repoKey,local:r});u+=t.count}return d}function x(n,l,d=64){const u=Buffer.from(l.buffer,l.byteOffset,l.byteLength);
let t=u.length;let r=0;while(t>0&&r<d){const f=u.lastIndexOf(10,t-1)+1;const s=u.subarray(f,t);t=f-1;if(s.length===0||s.every(o=>o===32||o===13))continue;r+=1;try{
const o=n.recordTimeMs(JSON.parse(s.toString("utf8")));if(o!==null)return o}catch{}}return null}export{g as earlyCarry,x as lastRecordTimeMs,v as splitConsume};
