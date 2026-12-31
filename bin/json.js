const i=1;function t(e,r,n){return`${JSON.stringify({schema:i,verb:e,outcome:r,...n})}
`}function f(e,r){const n=r.fixLabel!==void 0?{label:r.fixLabel,commands:[...r.fixes??[]]}:null;return t(e,"error",{error:{code:r.code,what:r.what,why:[...r.why],
fix:n}})}function s(e,r,n){e.write(f(r,n))}function x(e,r,n,o){e.write(t(r,n,o))}export{i as JSON_SCHEMA_VERSION,x as emitJson,s as emitJsonError,t as renderJson,f as renderJsonError};
