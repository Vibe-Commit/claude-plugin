let n=null;const r=.6;const u=50;function a(t,e=Date.now()){n=e+Math.floor(t*r)}function l(){n=null}function i(t,e=Date.now()){if(n===null)return t;const o=n-e;
if(o<u)return null;return Math.min(t,o)}export{u as MIN_SPAWN_TIMEOUT_MS,r as SPAWN_BUDGET_FRACTION,l as clearSpawnBudget,i as spawnTimeoutMs,a as startSpawnBudget};
