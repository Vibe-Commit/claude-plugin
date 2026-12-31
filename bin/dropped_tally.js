import{join as c}from"node:path";import{appendEvents as m,sumRun as _}from"./event_tally.js";import{repoSessionsDir as i}from"./paths.js";const l="dropped-commi\
ts.tally";const p=["held_ambiguous","held_unmatched","agent_mismatch","walk_failed","head_unread","pending_before_turn","pending_over_cap","torn"];const s={reasons:new Set(
p)};function E(e,o,u,n=1,r=Date.now()){try{const t=i(e,o);if(t===null)return;m(c(t,l),s,[{r:u,n}],r)}catch{}}function S(e,o,u){try{const n=i(e,o);if(n===null)return null;
const r=_(c(n,l),s,u);if(r===null)return null;const t=p.reduce((d,a)=>d+r[a],0);return{...r,total:t}}catch{return null}}export{l as DROPPED_TALLY_NAME,p as DROP_REASONS,S as readDropped,E as recordDropped};
