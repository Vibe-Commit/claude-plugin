import{loadSession as e}from"./oauth/session.js";const t=24*60*60*1e3;const d=90*t;const i=7*t;function r(o){const n=e(o);return n.kind==="ok"&&n.session.signedInAtMs!==
void 0?n.session.signedInAtMs+d:null}function u(o,n){const s=r(o);return s!==null&&s>n&&s-n<i?s:null}export{d as READING_LASTS_MS,i as RENEW_WITHIN_MS,r as readingEndsAtMs,u as readingEndsSoonMs};
