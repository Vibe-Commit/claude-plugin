const S="SessionEnd";const E=250;const s=.3;function i(r,o){const t=r.VIBECOMMIT_SESSION_END_SETTLE_MS;const n=t===void 0?NaN:Number(t);const e=Number.isFinite(
n)&&n>0?n:E;return Math.min(e,Math.floor(o*s))}async function u(r,o,t){const n=r();if(n===null)return null;if(t<=0)return n;await o(t);const e=r();if(e===null)return n;
return e>n?e:n}export{S as SESSION_END_EVENT,E as SESSION_END_SETTLE_DELAY_MS,s as SETTLE_BUDGET_FRACTION,i as settleDelayMs,u as settledSize};
