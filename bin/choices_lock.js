import{existsSync as S,readFileSync as A,rmSync as _}from"node:fs";import{claimPath as m}from"./lock_file.js";import{noteChoices as f}from"./off_times.js";import{
choicesLockPath as w}from"./paths.js";const p=2e3;const y=3e3;const O=5;const T=1e3;const h=500;const L=100;const M=3;const k=3;const I=10;function a(n){Atomics.
wait(new Int32Array(new SharedArrayBuffer(4)),0,0,n)}function d(n){try{const{at:o,nonce:t}=JSON.parse(A(n,"utf8"));return typeof o==="number"&&o-Date.now()>T?String(
t):null}catch{return null}}function D(n,o){const t=w(n);let r=null;for(let e=0;;){const c=m(t,p);if(c!==null||Date.now()>=o)return c;const s=d(t);if(s===null)r=
null;else if(r?.whose!==s)r={whose:s,since:performance.now()};else if(performance.now()-r.since>h)_(t,{force:true});e=S(t)?0:e+1;if(e>=I)return null;a(O)}}function b(n,o,t=y){
let r=k;for(;;){const e=D(n,Date.now()+t);try{f(n,"own",true);const{value:c,write:s,offAgain:i}=o();const l=e!==null&&e.refresh();if(e!==null&&!l&&r>0){r-=1;continue}
s();f(n);if(l||i===void 0)return c;for(let u=0;u<M;u+=1){a(L);if(!i())break;f(n)}return c}finally{e?.release()}}}export{b as inTurn};
