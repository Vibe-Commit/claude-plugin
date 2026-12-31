const o=new Set(["127.0.0.1","localhost","[::1]","::1"]);function r(e){let t;try{t=new URL(e)}catch{return false}if(t.protocol==="https:")return true;return t.protocol===
"http:"&&o.has(t.hostname)}export{r as isAllowedIngestUrl};
