import{lstatSync as P,readlinkSync as M}from"node:fs";import{dirname as m,isAbsolute as E,parse as N,sep as u}from"node:path";const d=4096;const O=4096;function S(t){
return Buffer.byteLength(t,"utf8")>O}function _(t,l){const n=l.split("/").filter(e=>e!==""&&e!==".");if(n.length===0)return t;return`${t.endsWith(u)?t:t+u}${n.join(
u)}`}const v=40;function T(t){if(S(t))return null;const l=E(t)?t:_(process.cwd(),t);if(S(l))return null;const n=N(l).root;const e=[];const s=l.slice(n.length).split(
u);if(s.length>d)return null;for(let o=s.length-1;o>=0;o-=1)e.push({part:s[o],viaLink:false});let r=n;let c=0;let g=0;let k=0;for(let o=e.pop();o!==void 0;o=e.pop()){
k+=1;if(k>4*d)return null;const{part:p,viaLink:A}=o;if(p===""||p===".")continue;if(p===".."){r=m(r);if(c>0)c-=1;continue}const a=r.endsWith(u)?r+p:r+u+p;if(c>0){
r=a;c+=1;continue}let x;try{x=P(a).isSymbolicLink()}catch(i){const L=i.code;if(L!=="ENOENT"&&L!=="ENOTDIR")return null;if(A)return null;r=a;c=1;continue}if(!x){
r=a;continue}g+=1;if(g>v)return null;let f;try{f=M(a)}catch{return null}if(f==="")return null;let y=f;if(E(f)){const i=N(f).root;r=i;y=f.slice(i.length)}const h=y.
split(u);if(e.length+h.length>4*d)return null;for(let i=h.length-1;i>=0;i-=1)e.push({part:h[i],viaLink:true})}return{path:r,depth:c}}function X(t,l="extend"){const n=T(
t);if(n===null)return null;return l==="fail"&&n.depth>0?null:n.path}function j(t,l=64){const n=T(t);if(n===null||n.depth>l)return null;let e=n.path;for(let s=0;s<
n.depth;s+=1)e=m(e);return e}export{O as MAX_PATH_BYTES,_ as joinRaw,j as nearestExistingPhysical,S as pathTooLong,X as physicalPath,T as physicalWalk};
