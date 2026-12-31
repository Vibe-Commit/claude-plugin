import{existsSync as a,readFileSync as S,rmSync as A}from"node:fs";import{claimPath as _}from"./lock_file.js";import{choicesLockPath as m}from"./paths.js";const w=2e3;
const p=3e3;const h=5;const y=1e3;const O=500;const T=100;const L=3;const M=3;const k=10;function u(t){Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,
t)}function I(t){try{const{at:r,nonce:n}=JSON.parse(S(t,"utf8"));return typeof r==="number"&&r-Date.now()>y?String(n):null}catch{return null}}function d(t,r){const n=m(
t);let o=null;for(let e=0;;){const c=_(n,w);if(c!==null||Date.now()>=r)return c;const s=I(n);if(s===null)o=null;else if(o?.whose!==s)o={whose:s,since:performance.
now()};else if(performance.now()-o.since>O)A(n,{force:true});e=a(n)?0:e+1;if(e>=k)return null;u(h)}}function P(t,r,n=p){let o=M;for(;;){const e=d(t,Date.now()+n);
try{const{value:c,write:s,offAgain:f}=r();const l=e!==null&&e.refresh();if(e!==null&&!l&&o>0){o-=1;continue}s();if(l||f===void 0)return c;for(let i=0;i<L;i+=1){
u(T);if(!f())break}return c}finally{e?.release()}}}export{P as inTurn};
