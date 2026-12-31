import{zstdCompressSync as I}from"node:zlib";import{elsewhereLine as N}from"./elsewhere_line.js";import{planTrailer as z}from"./commit_files.js";import{classify as P,
deltaLimits as L}from"./policy.js";import{buildIngestHeaders as F,send as C}from"./post.js";import{overwriteSecretsInSpan as $}from"./secrets/overwrite.js";import{
MAX_CLOSING_SHAS as T,MAX_INFERRED_PAIRS as G,MAX_SPOOLED_PAIRS as H,MAX_SPOOLED_SHAS as X,WIRE_RUNGS as D}from"./spool.js";const v=I(Buffer.alloc(0));function j(a,e,s){
const t=[e,...a.map(([,n])=>Math.max(e,n))];return t.map((n,i)=>[n,Math.min(s,a[i]?.[0]??s)]).filter(([n,i])=>n<i)}const _=(a,e)=>a.holes?.find(([s,t])=>s<=e&&e<
t);const U=new Set(D);const B=(a,e)=>{let[s,t]=[0,a.length];while(s<t){const n=s+t>>1;if(a[n]<=e)s=n+1;else t=n}return s};function Y(a,e){const s=a.length===0?[]:
[e];const t=Buffer.from(a.buffer,a.byteOffset,a.byteLength);for(let n=t.indexOf(10);n!==-1&&n+1<t.length;n=t.indexOf(10,n+1))s.push(e+n+1);return s}const R=(a,e)=>e===
void 0?[]:a.flatMap((s,t)=>e.some(([n,i])=>n<=s&&s<i)?[t]:[]);class k extends Error{result;constructor(e){super(e.kind);this.result=e}}class E{r;conversation;reached=0;lost;partly;skipped;constructor(e){
this.r=e;this.lost=new Set(e.under?.lost);this.partly=e.under?.partly===true;this.skipped=e.under?.skipped===true}note(e){this.r.note?.({shas:e,lost:[...this.lost],
partly:this.partly,...this.skipped?{skipped:true}:{}})}headers(e){const{session:s}=this.r.exported;return F(this.r.credential,{sessionId:s.session_id,repoSlug:this.
r.slug,agent:s.agent,...typeof s.folder==="string"?{sessionFolder:s.folder}:{},...e})}async post(e,s){const t=await C(this.r.url,e,s,this.r.timeoutMs,{readPlace:true});
if(!this.r.held())throw new k({kind:"stopped"});if(t.kind==="response"&&this.conversation===void 0&&t.place?.conversation!==void 0){this.conversation=t.place.conversation;
this.r.named?.(this.conversation)}const n=P(t);if(t.kind==="unreachable")throw new k({kind:"later"});if(n==="later")throw new k({kind:"later",status:t.status,...t.
detail===null?{}:{code:t.detail.code},...t.retryAfterMs===null?{}:{retryAfterMs:t.retryAfterMs}});if(n==="fatal")throw new k({kind:"signed-out"});return t}go(){
if(!this.r.before())throw new k({kind:"stopped"})}async place(e){this.go();const{status:s,place:t}=await this.post(this.headers({seq:2,byteOffset:1,fileKey:e}),
v);if(s!==200)throw new k({kind:"refused"});if(t===void 0)throw new k({kind:"later"});return t.offset<=1?{offset:0,seq:t.seq}:t}async goesOn(e,{offset:s}){if(s===
0)return true;const t=await this.piece(e,s-1);return t===null||t.from>=s||t.bytes[0]===10}async piece(e,s){const t=e.spans.at(-1)?.[1]??0;s=_(e,s)?.[1]??s;if(s>=
t)return null;const n=await this.r.ask({schema:1,session_id:this.r.exported.session.session_id,file:e.file,from:s});const i=Number(n.headers["x-from"]);if(n.status===
404)return null;if(n.status!==200||!Number.isSafeInteger(i)||i<s||n.body.length===0)throw new k(n.status===503?{kind:"later",local:true}:{kind:"unreadable"});if(i<
t&&_(e,i)!==void 0)return await this.piece(e,i);const f=Math.min(t,e.holes?.find(([r])=>r>i)?.[0]??t);return i>=t?null:{from:i,bytes:n.body.subarray(0,f-i)}}async sendFile(e,s,t){
const n=L(false);const i=e.labels?.[this.r.repo];const f=(h,d)=>h<d&&e.spans.some(([g,b])=>g<d&&b>h);let{offset:r,seq:l}=s;let c=await this.piece(e,r);while(c!==
null){let{from:h,bytes:d}=c;const g=_(e,r);if(g!==void 0&&r>0&&e.file==="main")await this.request("main",l+=1,r,v,{...t.take({from:r,to:r,starts:[],isLast:false}),
final:true});if(f(g?.[1]??r,h))this.partly=this.skipped=true;const b=await this.piece(e,h+d.length);while(d.length>0){const y=Y(d,h);let w=t.lines(y,h+d.length);
let p=this.body(d,y,w,i);while(w>1&&(p.frame.length>n.frameBytes||p.size>n.rawBytes))p=this.body(d,y,w=w>>1,i);const m=p.size;const S=b===null&&m===d.length;if(p.
frame.length>n.frameBytes||m>n.rawBytes){this.partly=this.skipped=true;if(S)await this.request(e.file,l+=1,h+m,v,t.take({from:h+m,to:h+m,starts:[],isLast:S}))}else{
await this.request(e.file,l+=1,h,p.frame,t.take({from:h,to:h+m,starts:y.slice(0,w),isLast:S}),p.label)}h+=m;d=d.subarray(m)}r=h;c=b}if(f(r,Infinity))this.partly=
true;return l}body(e,s,t,n){const i=t===s.length?e.length:s[t]-s[0];const f=s.slice(0,t);const r=n===void 0?null:N(R(f,n.elsewhere),R(f,n.placed));const l=$(Buffer.
from(e.subarray(0,i)));return{size:i,frame:I(r===null?l:Buffer.concat([l,r])),label:r?.length??0}}async request(e,s,t,n,i,f=0){const{commits:r,positions:l,rewrites:c,
inferred:h,final:d,omitted:g,settle:b}=i;this.go();for(const{sha:o}of g)this.lost.add(o);if(r.length+g.length>0||this.partly)this.note(r.map(({sha:o})=>o));const y={
shas:r.map(({sha:o})=>o),attributions:r.map(({evidence:o})=>o),files:r.map(({paths:o})=>o??[]),count:r.length};const w=z({granted:true,isLast:true,lean:false,frameBytes:L(
false).frameBytes,commits:y},n);const p=this.headers({seq:s,byteOffset:t,fileKey:e,final:d,...r.length===0?{}:{commits:y,commitsPos:l.join(",")},...c.length===0?
{}:{rewrites:c},...h.length===0?{}:{inferredRewrites:h},...f===0?{}:{elsewhereLength:f},...w===null?{}:{commitFilesLength:w.length}});const{status:m,commitsRetry:S,
captureId:x,inferredStored:q}=await this.post(p,w?.body??n);if(m!==200)throw new k({kind:"refused"});if(e==="main")this.reached=t;const M=x===""?S??[]:[];if(x!==
"")for(const o of S??[])this.lost.add(o);b(new Set(M));if(r.length>0)this.note(M);return q}async sendRewrites(e,{offset:s,seq:t}){let n=t;for(const i of Q(e)){for(let f=0;f<
3;f+=1)if(await this.request("main",n+=1,Math.max(1,s),v,{...A,...i})!==0||i.inferred.length===0)break}return n}}const A={commits:[],positions:[],rewrites:[],inferred:[],
final:false,omitted:[],settle:()=>{}};const W={lines:a=>a.length,take:()=>A};class J{end;closes;again;waiting;sent=new Set;constructor(e,s,t,n){this.end=t;this.
closes=n;this.again=s;this.waiting=[...e].sort((i,f)=>i.byte-f.byte)}get open(){return this.again}lines(e,s){const t=this.waiting.filter(({byte:n})=>n<s)[Math.max(
0,X-this.again.length)];return t===void 0?e.length:Math.max(1,B(e,t.byte)-1)}take({from:e,to:s,starts:t,isLast:n}){const i=this.waiting.filter(({byte:c})=>c<s||
n);this.waiting=this.waiting.filter(c=>!i.includes(c));const f=i.filter(({byte:c})=>c<e||c>=s&&s<this.end);const r=i.filter(c=>!f.includes(c));const l=[...this.
again.map(c=>({commit:c,at:"b"})),...r.map(c=>({commit:c,at:String(B(t,c.byte)||"b")}))].slice(0,T);return{...A,commits:l.map(({commit:c})=>c),positions:l.map(({
at:c})=>c),final:n&&this.closes,omitted:f,settle:c=>{for(const{commit:h}of l)this.sent.add(h.sha);this.again=l.flatMap(({commit:h})=>c.has(h.sha)?[h]:[])}}}}async function ie(a){
const e=new E(a);const s=()=>e.conversation===void 0?{}:{conversation:e.conversation};const{session:t,commits:n,rewrites:i}=a.exported;const f=t.files.find(({file:l})=>l===
"main");const r=f?.spans.at(-1)?.[1];if(f===void 0||r===void 0)return{kind:"unreadable"};try{const l=await e.place("main");const c=new Set(a.under?.shas);const h={
main:Math.max(r,l.offset)};let d=l.seq;const g=l.offset>=r&&c.size===0;if(!g&&!await e.goesOn(f,l))return{kind:"refused"};for(const o of t.files){if(o===f)continue;
const u=await e.place(o.file);if(!await e.goesOn(o,u)){e.partly=true;continue}if(g&&a.goesOn!==true){if(u.offset<(o.spans.at(-1)?.[1]??0))e.partly=true;h[o.file]=
u.offset;continue}d=Math.max(d,await e.sendFile(o,u,W));h[o.file]=Math.max(o.spans.at(-1)?.[1]??0,u.offset)}if(g)return{kind:"there",without:e.lost.size,partly:e.
partly,...e.skipped?{skipped:true}:{},...s(),reached:{seq:d,files:h,open:[]}};const b=n.filter(o=>o.repo===a.repo);const y=b.filter(({byte:o,evidence:u})=>o!==null&&
U.has(u));const w=({byte:o,sha:u,turn_to:O})=>o<l.offset&&(O===null||O>l.offset||O===l.offset&&c.has(u));const p=l.offset===0?[]:a.waits??[];const m=p.filter(o=>l.
offset<=o.byte||y.some(u=>u.sha===o.sha&&w(u)));const S=y.filter(({sha:o})=>!p.some(u=>u.sha===o));const x=new J(S.filter(({byte:o})=>o>=l.offset),[...m,...S.filter(
w)],r,a.goesOn!==true);for(const{sha:o}of p)if(!m.some(u=>u.sha===o))x.sent.add(o);const q=await e.sendRewrites(i.filter(({repo:o})=>o===a.repo),l);let M=await e.
sendFile(f,{...l,seq:q},x);if(M===q&&l.offset<r)return{kind:"unreadable"};if(l.offset>=r)await e.request("main",M+=1,r,v,x.take({from:r,to:r,starts:[],isLast:true}));
return{kind:"moved",shas:[...x.sent],without:b.length-y.length+e.lost.size,partly:e.partly,...e.skipped?{skipped:true}:{},...s(),reached:{seq:Math.max(d,M),files:h,
open:x.open}}}catch(l){const c=l instanceof k?l.result:{kind:"later",local:true};return c.kind==="later"?{...c,reached:e.reached}:c}}async function re(a){const e={
session:{...a.session,repos:[],last_ms:null,files:[]},commits:[],rewrites:[]};const s=new E({...a,repo:a.slug,exported:e,ask:()=>Promise.reject(new Error("not a\
sked"))});try{const{seq:t}=await s.place("main");return{conversation:s.conversation,seq:t}}catch(t){return t instanceof k?t.result:{kind:"later"}}}function Q(a){
const e=a.filter(({how:i})=>i==="git").map(({ancestor:i,successor:f})=>`${i}:${f}`);const s=new Map;for(const{how:i,ancestor:f,successor:r,patch_id:l}of a){if(i!==
"inferred"||l===null)continue;const c=`${r}:${l}`;s.set(c,[...s.get(c)??[],`${f}:${c}`])}const t=[...s.values()].map(i=>i.slice(0,G));const n=[];while(e.length+
t.length>0)n.push({rewrites:e.splice(0,H),inferred:t.shift()??[]});return n}function ae(a,e){const{session:s}=a;return{...a,session:{...s,files:s.files.map(t=>{
const n=t.saved?.[e]??[];const i=[...t.labels?.[e]?.elsewhere??[]];for(const[f,r]of t.spans)i.push(...j(n,f,r));return{...t,labels:{[e]:{elsewhere:i,placed:t.labels?.[e]?.
placed??[]}}}})}}}export{re as askConversation,j as gapsIn,ie as uploadCopy,ae as withLabels};
