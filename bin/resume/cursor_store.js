/*!
 * Ported to TypeScript from SpecStory's `reconstruct.go`, https://github.com/specstoryai/getspecstory (specstory-cli/pkg/providers/cursorcli).
 * That file is licensed under the Apache License, Version 2.0 (`LICENSE-APACHE`), and so is this one.
 * Changed: it writes this module's own messages, and the file straight to its place.
 */import{createHash as l,randomUUID as S}from"node:crypto";import{mkdirSync as T}from"node:fs";import{dirname as b,join as g}from"node:path";import{loadSqlite as I}from"../agents/codex_cli.js";
const N=(a,n,e)=>g(a,".cursor","chats",l("md5").update(n).digest("hex"),e,"store.db");function r(a,n){const e=[];for(let s=n.length;;s=Math.floor(s/128)){if(s<128){
e.push(s);break}e.push(s%128|128)}return Buffer.concat([Buffer.from([a<<3|2,...e]),n])}function O(a,n,e){const s=new Map;const f=t=>{const o=l("sha256").update(
t).digest();s.set(o.toString("hex"),t);return o};const u=[{role:"user",text:n.start}];for(const t of n.messages){const o=t.role==="shell"?{role:"agent",text:`$ ${t.
command}
${t.output}`.trimEnd()}:t;const i=u.at(-1);if(o.role==="agent"&&i.role==="agent")i.text=`${i.text}

${o.text}`;else u.push({...o})}u.push({role:"user",text:n.end});const d=u.map((t,o)=>f(Buffer.from(JSON.stringify({...t.role==="agent"?{id:String(o)}:{},role:t.
role==="agent"?"assistant":"user",content:[{type:"text",text:t.text}]}))));const m=f(Buffer.concat([r(1,Buffer.from(e.title)),r(2,Buffer.from(S()))]));const p=f(
r(3,Buffer.alloc(0)));const B=f(r(1,r(1,Buffer.from(e.title))));const E=f(Buffer.concat([r(1,m),r(2,p),r(2,B)]));const h=f(Buffer.concat([...d.map(t=>r(1,t)),r(
2,E)])).toString("hex");const x=JSON.stringify({agentId:e.id,latestRootBlobId:h,name:e.title,mode:"default",createdAt:e.atMs});T(b(a),{recursive:true,mode:448});
const c=new(I()).DatabaseSync(a);try{c.exec("CREATE TABLE blobs (id TEXT PRIMARY KEY, data BLOB); CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT); BEGIN");
const t=c.prepare("INSERT INTO blobs (id, data) VALUES (?, ?)");for(const[o,i]of s)t.run(o,i);c.prepare("INSERT INTO meta (key, value) VALUES ('0', ?)").run(Buffer.
from(x).toString("hex"));c.exec("COMMIT")}finally{c.close()}}export{N as cursorStorePath,O as writeCursorStore};
