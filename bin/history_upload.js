import{zstdCompressSync as A}from"node:zlib";import{elsewhereLine as E}from"./elsewhere_line.js";import{planTrailer as N}from"./commit_files.js";import{classify as z,
deltaLimits as I}from"./policy.js";import{buildIngestHeaders as P,send as F}from"./post.js";import{overwriteSecretsInSpan as C}from"./secrets/overwrite.js";import{
MAX_CLOSING_SHAS as $,MAX_INFERRED_PAIRS as T,MAX_SPOOLED_PAIRS as G,MAX_SPOOLED_SHAS as H,WIRE_RUNGS as X}from"./spool.js";const q=A(Buffer.alloc(0));const D=new Set(
X);const B=(f,e)=>{let[s,t]=[0,f.length];while(s<t){const n=s+t>>1;if(f[n]<=e)s=n+1;else t=n}return s};function j(f,e){const s=f.length===0?[]:[e];const t=Buffer.
from(f.buffer,f.byteOffset,f.byteLength);for(let n=t.indexOf(10);n!==-1&&n+1<t.length;n=t.indexOf(10,n+1))s.push(e+n+1);return s}const L=(f,e)=>e===void 0?[]:f.
flatMap((s,t)=>e.some(([n,o])=>n<=s&&s<o)?[t]:[]);class k extends Error{result;constructor(e){super(e.kind);this.result=e}}class R{r;conversation;reached=0;lost;partly;skipped;constructor(e){
this.r=e;this.lost=new Set(e.under?.lost);this.partly=e.under?.partly===true;this.skipped=e.under?.skipped===true}note(e){this.r.note?.({shas:e,lost:[...this.lost],
partly:this.partly,...this.skipped?{skipped:true}:{}})}headers(e){const{session:s}=this.r.exported;return P(this.r.credential,{sessionId:s.session_id,repoSlug:this.
r.slug,agent:s.agent,...typeof s.folder==="string"?{sessionFolder:s.folder}:{},...e})}async post(e,s){const t=await F(this.r.url,e,s,this.r.timeoutMs,{readPlace:true});
if(!this.r.held())throw new k({kind:"stopped"});if(t.kind==="response"&&this.conversation===void 0&&t.place?.conversation!==void 0){this.conversation=t.place.conversation;
this.r.named?.(this.conversation)}const n=z(t);if(t.kind==="unreachable")throw new k({kind:"later"});if(n==="later")throw new k({kind:"later",status:t.status,...t.
detail===null?{}:{code:t.detail.code},...t.retryAfterMs===null?{}:{retryAfterMs:t.retryAfterMs}});if(n==="fatal")throw new k({kind:"signed-out"});return t}go(){
if(!this.r.before())throw new k({kind:"stopped"})}async place(e){this.go();const{status:s,place:t}=await this.post(this.headers({seq:2,byteOffset:1,fileKey:e}),
q);if(s!==200)throw new k({kind:"refused"});if(t===void 0)throw new k({kind:"later"});return t.offset<=1?{offset:0,seq:t.seq}:t}async goesOn(e,{offset:s}){if(s===
0)return true;const t=await this.piece(e,s-1);return t===null||t.from>=s||t.bytes[0]===10}async piece(e,s){const t=e.spans.at(-1)?.[1]??0;if(s>=t)return null;const n=await this.
r.ask({schema:1,session_id:this.r.exported.session.session_id,file:e.file,from:s});const o=Number(n.headers["x-from"]);if(n.status===404)return null;if(n.status!==
200||!Number.isSafeInteger(o)||o<s||n.body.length===0)throw new k(n.status===503?{kind:"later",local:true}:{kind:"unreadable"});return o>=t?null:{from:o,bytes:n.
body.subarray(0,t-o)}}async sendFile(e,s,t){const n=I(false);const o=e.labels?.[this.r.repo];const h=(c,d)=>c<d&&e.spans.some(([g,y])=>g<d&&y>c);let{offset:l,seq:i}=s;
let r=await this.piece(e,l);while(r!==null){let{from:c,bytes:d}=r;if(h(l,c))this.partly=this.skipped=true;const g=await this.piece(e,c+d.length);while(d.length>
0){const y=j(d,c);let w=t.lines(y,c+d.length);let p=this.body(d,y,w,o);while(w>1&&(p.frame.length>n.frameBytes||p.size>n.rawBytes))p=this.body(d,y,w=w>>1,o);const m=p.
size;const b=g===null&&m===d.length;if(p.frame.length>n.frameBytes||m>n.rawBytes){this.partly=this.skipped=true;if(b)await this.request(e.file,i+=1,c+m,q,t.take(
{from:c+m,to:c+m,starts:[],isLast:b}))}else{await this.request(e.file,i+=1,c,p.frame,t.take({from:c,to:c+m,starts:y.slice(0,w),isLast:b}),p.label)}c+=m;d=d.subarray(
m)}l=c;r=g}if(h(l,Infinity))this.partly=true;return i}body(e,s,t,n){const o=t===s.length?e.length:s[t]-s[0];const h=s.slice(0,t);const l=n===void 0?null:E(L(h,n.
elsewhere),L(h,n.placed));const i=C(Buffer.from(e.subarray(0,o)));return{size:o,frame:A(l===null?i:Buffer.concat([i,l])),label:l?.length??0}}async request(e,s,t,n,o,h=0){
const{commits:l,positions:i,rewrites:r,inferred:c,final:d,omitted:g,settle:y}=o;this.go();for(const{sha:a}of g)this.lost.add(a);if(l.length+g.length>0||this.partly)
this.note(l.map(({sha:a})=>a));const w={shas:l.map(({sha:a})=>a),attributions:l.map(({evidence:a})=>a),files:l.map(({paths:a})=>a??[]),count:l.length};const p=N(
{granted:true,isLast:true,lean:false,frameBytes:I(false).frameBytes,commits:w},n);const m=this.headers({seq:s,byteOffset:t,fileKey:e,final:d,...l.length===0?{}:
{commits:w,commitsPos:i.join(",")},...r.length===0?{}:{rewrites:r},...c.length===0?{}:{inferredRewrites:c},...h===0?{}:{elsewhereLength:h},...p===null?{}:{commitFilesLength:p.
length}});const{status:b,commitsRetry:M,captureId:S,inferredStored:v}=await this.post(m,p?.body??n);if(b!==200)throw new k({kind:"refused"});if(e==="main")this.
reached=t;const x=S===""?M??[]:[];if(S!=="")for(const a of M??[])this.lost.add(a);y(new Set(x));if(l.length>0)this.note(x);return v}async sendRewrites(e,{offset:s,
seq:t}){let n=t;for(const o of W(e)){for(let h=0;h<3;h+=1)if(await this.request("main",n+=1,Math.max(1,s),q,{..._,...o})!==0||o.inferred.length===0)break}return n}}
const _={commits:[],positions:[],rewrites:[],inferred:[],final:false,omitted:[],settle:()=>{}};const U={lines:f=>f.length,take:()=>_};class Y{end;closes;again;waiting;sent=new Set;constructor(e,s,t,n){
this.end=t;this.closes=n;this.again=s;this.waiting=[...e].sort((o,h)=>o.byte-h.byte)}get open(){return this.again}lines(e,s){const t=this.waiting.filter(({byte:n})=>n<
s)[Math.max(0,H-this.again.length)];return t===void 0?e.length:Math.max(1,B(e,t.byte)-1)}take({from:e,to:s,starts:t,isLast:n}){const o=this.waiting.filter(({byte:r})=>r<
s||n);this.waiting=this.waiting.filter(r=>!o.includes(r));const h=o.filter(({byte:r})=>r<e||r>=s&&s<this.end);const l=o.filter(r=>!h.includes(r));const i=[...this.
again.map(r=>({commit:r,at:"b"})),...l.map(r=>({commit:r,at:String(B(t,r.byte)||"b")}))].slice(0,$);return{..._,commits:i.map(({commit:r})=>r),positions:i.map(({
at:r})=>r),final:n&&this.closes,omitted:h,settle:r=>{for(const{commit:c}of i)this.sent.add(c.sha);this.again=i.flatMap(({commit:c})=>r.has(c.sha)?[c]:[])}}}}async function se(f){
const e=new R(f);const s=()=>e.conversation===void 0?{}:{conversation:e.conversation};const{session:t,commits:n,rewrites:o}=f.exported;const h=t.files.find(({file:i})=>i===
"main");const l=h?.spans.at(-1)?.[1];if(h===void 0||l===void 0)return{kind:"unreadable"};try{const i=await e.place("main");const r=new Set(f.under?.shas);const c={
main:Math.max(l,i.offset)};let d=i.seq;const g=i.offset>=l&&r.size===0;if(!g&&!await e.goesOn(h,i))return{kind:"refused"};for(const a of t.files){if(a===h)continue;
const u=await e.place(a.file);if(!await e.goesOn(a,u)){e.partly=true;continue}if(g&&f.goesOn!==true){if(u.offset<(a.spans.at(-1)?.[1]??0))e.partly=true;c[a.file]=
u.offset;continue}d=Math.max(d,await e.sendFile(a,u,U));c[a.file]=Math.max(a.spans.at(-1)?.[1]??0,u.offset)}if(g)return{kind:"there",without:e.lost.size,partly:e.
partly,...e.skipped?{skipped:true}:{},...s(),reached:{seq:d,files:c,open:[]}};const y=n.filter(a=>a.repo===f.repo);const w=y.filter(({byte:a,evidence:u})=>a!==null&&
D.has(u));const p=({byte:a,sha:u,turn_to:O})=>a<i.offset&&(O===null||O>i.offset||O===i.offset&&r.has(u));const m=i.offset===0?[]:f.waits??[];const b=m.filter(a=>i.
offset<=a.byte||w.some(u=>u.sha===a.sha&&p(u)));const M=w.filter(({sha:a})=>!m.some(u=>u.sha===a));const S=new Y(M.filter(({byte:a})=>a>=i.offset),[...b,...M.filter(
p)],l,f.goesOn!==true);for(const{sha:a}of m)if(!b.some(u=>u.sha===a))S.sent.add(a);const v=await e.sendRewrites(o.filter(({repo:a})=>a===f.repo),i);let x=await e.
sendFile(h,{...i,seq:v},S);if(x===v&&i.offset<l)return{kind:"unreadable"};if(i.offset>=l)await e.request("main",x+=1,l,q,S.take({from:l,to:l,starts:[],isLast:true}));
return{kind:"moved",shas:[...S.sent],without:y.length-w.length+e.lost.size,partly:e.partly,...e.skipped?{skipped:true}:{},...s(),reached:{seq:Math.max(d,x),files:c,
open:S.open}}}catch(i){const r=i instanceof k?i.result:{kind:"later",local:true};return r.kind==="later"?{...r,reached:e.reached}:r}}async function ne(f){const e={
session:{...f.session,repos:[],last_ms:null,files:[]},commits:[],rewrites:[]};const s=new R({...f,repo:f.slug,exported:e,ask:()=>Promise.reject(new Error("not a\
sked"))});try{const{seq:t}=await s.place("main");return{conversation:s.conversation,seq:t}}catch(t){return t instanceof k?t.result:{kind:"later"}}}function W(f){
const e=f.filter(({how:o})=>o==="git").map(({ancestor:o,successor:h})=>`${o}:${h}`);const s=new Map;for(const{how:o,ancestor:h,successor:l,patch_id:i}of f){if(o!==
"inferred"||i===null)continue;const r=`${l}:${i}`;s.set(r,[...s.get(r)??[],`${h}:${r}`])}const t=[...s.values()].map(o=>o.slice(0,T));const n=[];while(e.length+
t.length>0)n.push({rewrites:e.splice(0,G),inferred:t.shift()??[]});return n}function ie(f,e){const{session:s}=f;return{...f,session:{...s,files:s.files.map(t=>{
const n=t.saved?.[e]??[];const o=[...t.labels?.[e]?.elsewhere??[]];for(const[h,l]of t.spans){let i=h;for(const[r,c]of n){if(c<=i||r>=l)continue;if(r>i)o.push([i,
r]);i=Math.max(i,c)}if(i<l)o.push([i,l])}return{...t,labels:{[e]:{elsewhere:o,placed:t.labels?.[e]?.placed??[]}}}})}}}export{ne as askConversation,se as uploadCopy,ie as withLabels};
