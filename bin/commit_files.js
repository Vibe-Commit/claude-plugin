import{zstdCompressSync as i,zstdDecompressSync as u}from"node:zlib";const d="x-commit-files-length";const s="vibecommit_commit_files";const c=1024*1024;const f=1e4;
function m(n,r){if(n.length!==r.length)return null;const t={};for(let e=0;e<n.length;e+=1){const o=r[e];if(o.length>f)return null;if(o.length>0)t[n[e]]=o}if(Object.
keys(t).length===0)return null;const l=Buffer.from(`${JSON.stringify({[s]:t})}
`,"utf8");return l.length>c?null:l}function h(n,r){try{const t=u(n);return i(Buffer.concat([t,r]))}catch{return null}}function a(n,r){const t=n.commits;if(!n.granted||
!n.isLast||n.lean||n.frameBytes===void 0||t===void 0)return null;if(t.shas.length===0||t.shas.length!==t.attributions.length)return null;const l=m(t.shas,t.files);
if(l===null)return null;const e=h(r,l);if(e===null||e.length>n.frameBytes)return null;return{body:e,length:l.length}}export{d as COMMIT_FILES_HEADER,s as COMMIT_FILES_KEY,f as MAX_PATHS_PER_COMMIT,c as MAX_TRAILER_BYTES,h as appendTrailer,m as buildCommitFilesTrailer,a as planTrailer};
