import{readGrants as f}from"../consent.js";import{isMainChat as S,takeCaller as C}from"../cursor_calls.js";import{CALLER_SESSION_ARG as a,SAVE_TOOL as m,SEARCH_TOOLS as h,
SESSION_ID as E}from"../hooks/stamp.js";import{isPluginCopy as p}from"../install.js";import{choiceSaved as l}from"../machine_state.js";const d="claude-code";function k(r){
return(o,t,n)=>{const s=t===m;if(!s&&!h.includes(t)||typeof n!=="object"||n===null||Array.isArray(n))return n;const u=o.kind==="cursor";const{[a]:c,...e}=n;if(s)
return c!==void 0&&o.clientInfo.name===d&&O(r)?n:e;if(c!==void 0&&!u)return n;const i=u?_(r,t,n):o.clientInfo.name===d?A(r):null;return i===null?e:{...e,[a]:i}}}
const O=r=>p(r.selfPath)||l(r.home)&&f(r.home).kind!=="unreadable";function _(r,o,t){const n=C(r.home,r.startedBy,o,t,r.nowMs());return n!==null&&S(r.home,n)?n:
null}function A(r){const o=r.env.CLAUDE_CODE_SESSION_ID?.trim()??"";return E.test(o)&&!l(r.home)?o:null}export{k as callerSession};
