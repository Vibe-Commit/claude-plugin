const r="VIBECOMMIT_TEST_TIMER_SCALE";const o=.05;let n=1;function i(e){if(e===void 0||e.trim()==="")return 1;const t=Number(e);if(!Number.isFinite(t)||t<=0||t>=
1)return 1;return Math.max(t,o)}function u(e){n=i(e[r])}function c(e){return n===1?e:Math.max(1,Math.round(e*n))}export{o as MIN_TIMER_SCALE,r as TIMER_SCALE_ENV,i as parseTimerScale,c as scaledMs,u as setTimerScaleFromEnv};
