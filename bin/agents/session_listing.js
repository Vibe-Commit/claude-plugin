import{lstatSync as n,readdirSync as i}from"node:fs";import{join as o}from"node:path";import{packedCopyOf as c}from"../paths.js";function m(e){try{return i(e,{withFileTypes:true})}catch(t){
const r=t.code;if(r==="ENOENT"||r==="ENOTDIR")return null;throw t}}function a(e){try{const t=n(e);return t.isFile()?{path:e,mtimeMs:t.mtimeMs}:null}catch{const t=c(
e);return t===null?null:{path:e,mtimeMs:t.mtimeMs}}}function f(e){return(m(e)??[]).filter(t=>t.isDirectory()).map(t=>({name:t.name,path:o(e,t.name)}))}export{m as readEntries,a as sessionFile,f as subdirectories};
