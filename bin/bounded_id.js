import{createHash as n}from"node:crypto";const o=128;function c(t){return Buffer.byteLength(t,"utf8")>o?`sha256:${n("sha256").update(t,"utf8").digest("hex")}`:t}
function p(t){return Buffer.byteLength(t,"utf8")>o?"":t}const x=1024*1024;function f(t){let e=0;for(const r of t)e+=Buffer.byteLength(r,"utf8");return e}const u=4;
const B=48;function E(t){return f(t)+u*t.length}export{x as CALL_LOG_BUDGET_BYTES,B as DIR_OVERHEAD_BYTES,o as MAX_ID_BYTES,u as STRING_OVERHEAD_BYTES,c as boundedId,p as boundedName,f as bytesOf,E as storedBytes};
