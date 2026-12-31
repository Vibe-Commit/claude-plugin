import{Buffer as d}from"node:buffer";import{fill as j}from"./fill.js";import{AWS_SECRET_KEY_PATTERN as L,AZURE_KEY_PATTERN as D,CANONICAL_PATTERNS as p,CLI_PASSWORD_PATTERN as x,
CREDIT_CARD_PATTERN as P,insideOneJsonString as M,JWT_PATTERN as W,KEY_CONTEXT_PATTERN as O,SSN_PATTERN as $}from"./patterns.js";const y=4;const H=new Map([[L,/aws_secret_access_key|secretaccesskey/i],
[D,/==/],[W,/eyJ/],[x,x.cue],[O,O.cue]]);const k=(e,t)=>H.get(e)?.test(t)!==false;const K=new Map(p.map(e=>{const t=e.findMatches===void 0?e.regex:e.cue;return[
e,new RegExp(t.source,t.flags.replace(/[gy]/g,""))]}));const N=e=>p.some(t=>k(t,e)&&K.get(t).test(e));function R(e,t,n){if(!k(t,e))return[];const r=t.findMatches!==
void 0?t.findMatches(e,n):[...e.matchAll(t.regex)].filter(s=>s[0].length>0&&t.filter?.(e,s)!==false).map(s=>({start:s.index,end:s.index+s[0].length}));return n.
json===true&&t.jsonInsideString===true?r.filter(s=>M(e,s)):r}const z=e=>p.some(t=>t!==P&&t!==$&&R(e,t,{decoded:true}).length>0);class g{text;write;from=null;constructor(t,n){
this.text=t;this.write=n}writeTo(t){this.write=t}put(t,n){const r=this.from===null?t:this.from[t];if(r>=0)this.write(r,n)}scrub(t){for(const n of p){const r=R(this.
text,n,t);if(r.length>0)this.replace(r,n,t.decoded===true)}}replace(t,n,r){const s=t.map(u=>u.replacement??n.replacement??`[REDACTED:${n.kind}]`);const i=t.reduce(
(u,h,w)=>u+s[w].length-(h.end-h.start),0);const o=new Int32Array(this.text.length+i).fill(-1);const c=[];let l=0;let f=0;const a=u=>{c.push(this.text.slice(l,u));
if(this.from!==null)o.set(this.from.subarray(l,u),f);else for(let h=l;h<u;h+=1)o[f+h-l]=h;f+=u-l};t.forEach(({start:u,end:h,rule:w},T)=>{a(u);const S=this.text.
slice(u,h);const b=j(S,n,w,r);for(let m=this.text[u-1]==="\\"?1:0;m<S.length;m+=1)if(b[m]!==S[m])this.put(u+m,b[m]);c.push(s[T]);f+=s[T].length;l=h});a(this.text.
length);this.text=c.join("");this.from=o}literal(t,n){const r=this.text.slice(t,n);if(!r.includes("\\"))return new g(r,(o,c)=>this.put(t+o,c));let s=null;const i=JSON.
parse(`"${r}"`);return new g(i,(o,c)=>{if(s===null){s=new Int32Array(i.length);for(let f=0,a=0;f<i.length;f+=1){s[f]=a;a+=r[a]!=="\\"?1:r[a+1]==="u"?6:2}}const l=s[o];
if(r[l]!=="\\")this.put(t+l,c);else if(r[l+1]==="u"){const f=c.charCodeAt(0).toString(16).padStart(4,"0");for(let a=0;a<4;a+=1)this.put(t+l+2+a,f[a])}else for(let f=0;f<
2;f+=1)this.put(t+l+f,c)})}}function C(e){let t=0;const n=()=>{while(t<e.length&&" 	\n\r".includes(e[t]))t+=1};const r=()=>{const i=t+1;let o=e.indexOf('"',i);for(;;){
let c=0;while(e[o-1-c]==="\\")c+=1;if(c%2===0)break;o=e.indexOf('"',o+1)}t=o+1;return{kind:"string",start:i,end:o}};const s=()=>{n();const i=e[t];if(i==='"')return r();
if(i==="["){const o=[];t+=1;for(n();e[t]!=="]";n()){o.push(s());n();if(e[t]===",")t+=1}t+=1;return{kind:"array",items:o}}if(i==="{"){const o=[];t+=1;for(n();e[t]!==
"}";n()){const c=r();const l=e.slice(c.start,c.end);n();t+=1;o.push([l.includes("\\")?JSON.parse(`"${l}"`):l,s()]);n();if(e[t]===",")t+=1}t+=1;return{kind:"obje\
ct",entries:o,last:new Map(o)}}while(t<e.length&&!",]} 	\n\r".includes(e[t]))t+=1;return{kind:"other"}};return s()}const U=new Set(["Bash","Shell","Monitor","ba\
sh"]);class I{text;constructor(t){this.text=t}valueOf(t){const n=this.text.text.slice(t.start,t.end);return n.includes("\\")?JSON.parse(`"${n}"`):n}stringAt(t,n){
const r=t.last.get(n);return r?.kind==="string"?this.valueOf(r):void 0}isShellCall(t){return this.stringAt(t,"type")==="tool_use"&&U.has(this.stringAt(t,"name"))}shellCallIds(t,n=new Set){
if(t.kind==="array")for(const r of t.items)this.shellCallIds(r,n);else if(t.kind==="object"){const r=this.isShellCall(t)?this.stringAt(t,"id"):void 0;if(r!==void 0)
n.add(r);for(const[s,i]of t.entries)if(s!=="wireToolInputs")this.shellCallIds(i,n)}return n}fieldOf(t,n,r,s){if(typeof s==="object")return s.wireInputs.has(n)?"\
tool_input":"data";if(s==="tool_input")return n==="command"?"command":"data";if(s==="record"&&n==="wireToolInputs"&&r.kind==="object")return{wireInputs:this.shellCallIds(
t)};if(n==="input")return this.isShellCall(t)?"tool_input":"data";if(n==="arguments"&&this.stringAt(t,"type")==="function_call"&&["exec_command","shell"].includes(
this.stringAt(t,"name")??""))return"exec_arguments";return n==="command"&&this.stringAt(t,"type")==="CommandExecution"?"command":"data"}record(t,n="record"){if(t.
kind==="string")v(this.text.literal(t.start,t.end),0,n);else if(t.kind==="array")for(const r of t.items)this.record(r,n==="command"&&r.kind==="string"?"command":
"data");else if(t.kind==="object")for(const[r,s]of t.entries)this.record(s,this.fieldOf(t,r,s,n))}nested(t,n,r){const s=(i,o)=>{if(i.kind==="string")v(this.text.
literal(i.start,i.end),n,o?"command":"data");else if(i.kind==="array")for(const c of i.items)s(c,o&&c.kind==="string");else if(i.kind==="object")for(const[,c]of i.
entries)s(c,false)};if(t.kind!=="object")s(t,false);else for(const[i,o]of t.entries)s(o,r&&(i==="cmd"||i==="command"))}}function v(e,t,n){const r=e.text;if(/^\s*[[{]/.
test(r)){const s=[];const i=new g(r,(c,l)=>void s.push([c,l]));if(N(r))i.scrub({json:true});let o;if(t<y){try{o=JSON.parse(i.text)}catch{o=void 0}}if(t>=y||o!==
null&&typeof o==="object"){for(const[c,l]of s)e.put(c,l);if(t>=y)return;i.writeTo((c,l)=>e.put(c,l));new I(i).nested(C(i.text),t+1,n==="exec_arguments");return}}
if(N(r))e.scrub({decoded:true,command:n==="command"})}const J='{"_scrubbed_raw":"[REDACTED:scrub_error]"}';const E=e=>e<J.length?" ".repeat(e):J.padEnd(e);const _=e=>{
try{JSON.parse(e);return true}catch{return false}};function Y(e,t){let n=null;t((r,s)=>{n??=d.from(e,"utf16le");n.writeUInt16LE(s.charCodeAt(0),r*2)});return n===
null?e:n.toString("utf16le")}function A(e){const t=Y(e,n=>{const r=new g(e,n);r.scrub({json:true});const s=_(r.text)?r:new g(e,n);const i=C(s.text);for(const o of i.
kind==="array"?i.items:[i])new I(s).record(o)});if(t!==e&&(d.byteLength(t)!==d.byteLength(e)||!_(t)))throw new Error("the record did not survive");return t}function B(e){
if(e.trim()==="")return e;const t=d.byteLength(e);let n;try{n=JSON.parse(e)}catch{return"*".repeat(t)}try{const r=JSON.stringify(n);if(r===e)return A(e);const s=A(
r);if(s!==r&&d.byteLength(s)<=t)return s+" ".repeat(t-d.byteLength(s));try{const i=A(e);if(JSON.stringify(JSON.parse(i))===s)return i}catch{}return s===r?e:E(t)}catch{
return E(t)}}function F(e){const t=[];for(let n=0;n<=e.length;){const r=e.indexOf(10,n);const s=r===-1?e.length:r;const i=e.subarray(n,s);const o=i.toString("ut\
f8");const c=d.byteLength(o)===i.length?B(o):_(o)?E(i.length):"*".repeat(i.length);t.push(c===o?i:d.from(c,"utf8"));if(r!==-1)t.push(e.subarray(r,r+1));n=s+1}return d.
concat(t)}export{z as holdsSecret,B as overwriteSecrets,F as overwriteSecretsInSpan};
