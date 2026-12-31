import{readFileSync as u}from"node:fs";import{uploaderStatusPath as a}from"./paths.js";function l(t,e){try{const r=JSON.parse(u(a(t,e),"utf8"));if(r===null||typeof r!==
"object"||r.v!==1)return null;if(typeof r.heartbeatAt!=="number"||!Array.isArray(r.outcomes))return null;return r}catch{return null}}export{l as readUploaderStatus};
