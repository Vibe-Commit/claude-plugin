import{createHash as f,randomBytes as o,timingSafeEqual as c}from"node:crypto";import{stripTrailing as u}from"../text_tail.js";const i="S256";const s=32;const g=32;
function t(e){return u(e.toString("base64"),"=").replace(/\+/g,"-").replace(/\//g,"_")}function E(){const e=t(o(s));return{verifier:e,challenge:l(e),method:i}}function l(e){
return t(f("sha256").update(e).digest())}function h(){return t(o(g))}function S(e,a){const r=Buffer.from(e,"utf8");const n=Buffer.from(a,"utf8");if(r.length!==n.
length)return false;return c(r,n)}export{i as CHALLENGE_METHOD,t as base64url,l as challengeFor,E as generatePkce,h as generateState,S as statesMatch};
