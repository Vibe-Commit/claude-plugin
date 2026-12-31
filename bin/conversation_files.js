import{lstatSync as Ie}from"node:fs";import{homedir as Ke}from"node:os";import{dirname as Be,isAbsolute as X,join as ze}from"node:path";import{joinRaw as re,pathTooLong as se,
physicalPath as P}from"./physical_path.js";const O=".vibecommit";const R="conversations";const oe=16;const De=64;const Ue=256;const Xe=4096;const fe=1024;const ce=4;
const ue=256;const He="";const H="*** Begin Patch";const Ge="*** End Patch";function $e(e){return e<=32||e===34||e===39||e===96||e===59||e===124||e===38||e===40||
e===41||e===60||e===62||e===44||e===61||e===58||e===123||e===125}function M(e){return e===42||e===63||e===91}function ae(e){for(let n=0;n<e.length;n+=1)if(M(e.charCodeAt(
n)))return true;return false}function W(e){for(let n=0;n<e.length;n+=1){const t=e.charCodeAt(n);if(M(t)||t===123||t===40)return true}return false}function he(e,n){
let t=0;let i=0;let l=-1;let r=0;while(i<n.length){const s=e[t];if(s==="*"){l=t;r=i;t+=1;continue}if(s==="?"){t+=1;i+=1;continue}if(s==="["){const o=e.indexOf("\
]",t+2);if(o!==-1){let h=t+1;const c=e[h]==="!"||e[h]==="^";if(c)h+=1;let d=false;for(;h<o;h+=1){if(e[h+1]==="-"&&h+2<o){if(n[i]>=e[h]&&n[i]<=e[h+2])d=true;h+=2}else if(e[h]===
n[i])d=true}if(d!==c){t=o+1;i+=1;continue}}else if(n[i]==="["){t+=1;i+=1;continue}}else if(s!==void 0&&s===n[i]){t+=1;i+=1;continue}if(l===-1)return false;t=l+1;
r+=1;i=r}while(e[t]==="*")t+=1;return t===e.length}function xe(e){if(e.includes("["))return e;let n=e.length;while(n>0&&(e[n-1]==="]"||e[n-1]===")"))n-=1;return e.
slice(0,n)}function qe(e,n,t=false){if(n==="literal")return xe(e)===O;return e===O||(t||e.startsWith("."))&&ae(e)&&he(e,O)}function Ye(e,n){if(n==="literal")return xe(
e)===R;return e===R||ae(e)&&he(e,R)}function I(e,n,t,i=false){let l=false;let r=0;for(let s=0;s<=e.length;s+=1){if(s!==e.length){const o=e.charCodeAt(s);if(o!==
47&&!(n&&o===92))continue}if(s>r&&!(s===r+1&&e.charCodeAt(r)===46)){const o=e.slice(r,s);if(l&&Ye(o,t))return true;l=qe(o,t,i)}r=s+1}return l}function G(e,n){let t=0;
for(let i=0;i<=e.length;i+=1){if(i===e.length||$e(e.charCodeAt(i))){if(i>t&&I(e.slice(t,i),n,"literal"))return true;t=i+1}}return false}function T(e){if(e.length<
O.length&&Qe(e))return false;const n=e.normalize("NFKC").toLowerCase();if(n.includes(O)&&G(n,true))return true;const t=n.replaceAll('"',"").replaceAll("'","");if(t!==
n&&t.includes(O)&&G(t,true))return true;if(!t.includes("\\"))return false;const i=t.replaceAll("\\","");return i.includes(O)&&G(i,false)}function Qe(e){for(let n=0;n<
e.length;n+=1)if(e.charCodeAt(n)>127)return false;return true}function Ve(e){if(e.length!==4||e[1]!=="."||e[2]!==".")return null;const n=e.charCodeAt(0);const t=e.
charCodeAt(3);const i=s=>s>=97&&s<=122||s>=48&&s<=57;if(!i(n)||!i(t))return null;const l=[];const r=n<=t?1:-1;for(let s=n;;s+=r){l.push(String.fromCharCode(s));
if(s===t)break}return l}function de(e){return e.map(n=>typeof n==="string"?n:"inline"in n?de(n.inline):"").join("")}function Je(e){const n=[];const t=[];let i=n;
let l=0;let r=false;const s=o=>{if(o>l)i.push(e.slice(l,o))};for(let o=0;o<e.length;o+=1){const h=e.charCodeAt(o);const c=t.length===0?void 0:t[t.length-1];if(h===
123||h===40){if(t.length>=et)return null;s(o);const d={parent:i,close:h===123?125:41,alternatives:[],current:[]};t.push(d);i=d.current;l=o+1}else if(c!==void 0&&
(h===44&&c.close===125||h===124&&c.close===41)){s(o);c.alternatives.push(c.current);c.current=[];i=c.current;l=o+1}else if(c!==void 0&&h===c.close){s(o);t.pop();
c.alternatives.push(c.current);i=c.parent;l=o+1;if(c.alternatives.length>=2){i.push({alternatives:c.alternatives});continue}const d=c.alternatives[0];if(c.close===
41&&o===e.length-1&&t.length===0){if(de(d).includes("d"))r=true;continue}const g=c.close===125&&d.length===1&&typeof d[0]==="string"?Ve(d[0]):null;if(g!==null)i.
push({alternatives:g.map(N=>[N])});else i.push({inline:c.close===125?["{",{inline:d},"}"]:[{inline:d}]})}}s(e.length);while(t.length>0){const o=t.pop();const h=[
o.close===125?"{":"("];for(const c of o.alternatives)h.push(...c,o.close===125?",":"|");h.push(...o.current);if(h.every(c=>typeof c==="string"))o.parent.push(h.
reduce((c,d)=>c+d,""));else o.parent.push({inline:h})}return{pieces:n,dot:r}}const Ze=256;const et=64;function tt(e){return e.includes(",")||e.includes("|")||e.
includes("..")||e.includes("(")}function $(e,n,t=0){if(t>Ze)return null;let i=[""];for(const l of e){let r;if(typeof l==="string")r=[l];else if("inline"in l){const o=$(
l.inline,n,t+1);if(o===null)return null;r=o}else{r=[];for(const o of l.alternatives){const h=$(o,n,t+1);if(h===null)return null;for(const c of h)r.push(c);if(r.
length>n)return null}}if(i.length*r.length>n)return null;if(r.length===1){for(let o=0;o<i.length;o+=1)i[o]+=r[0];continue}const s=[];for(const o of i)for(const h of r)
s.push(o+h);i=s}return i}function K(){return{words:Xe}}function pe(e,n){if(!e.includes("{")&&!e.includes("(")||!tt(e))return I(e,false,"glob");if(e.length>fe)return true;
const t=Je(e);if(t===null)return true;const{pieces:i,dot:l}=t;const r=$(i,Math.min(Ue,n.words));if(r===null)return true;n.words-=r.length;return r.some(s=>I(s,false,
"glob",l))}function nt(e,n=K()){if(T(e))return true;const t=e.normalize("NFKC").toLowerCase();return t.includes(".")&&W(t)&&pe(t,n)}function q(e){return e<=32||
e===59||e===124||e===38||e===40||e===41||e===60||e===62||e===96}function ge(e){return q(e)||e===39||e===34||e===92||e===36||e===35}function it(e){let n=null;let t=0;
for(let i=0;i<e.length;i+=1){const l=e.charCodeAt(i);if(!M(l)&&l!==93&&l!==123&&l!==125&&l!==44&&l!==40&&l!==41&&l!==124)continue;n??=[];n.push(e.slice(t,i),He);
t=i+1}if(n===null)return e;n.push(e.slice(t));return n.join("")}function Ce(e){if(e>=48&&e<=57)return e-48;if(e>=97&&e<=102)return e-87;if(e>=65&&e<=70)return e-
55;return-1}function Y(e,n,t){let i=0;let l=n;while(l<e.length&&l-n<t&&Ce(e.charCodeAt(l))!==-1){i=i*16+Ce(e.charCodeAt(l));l+=1}return l===n?null:{value:i,end:l}}
const lt={n:"\n",t:"	",r:"\r",a:String.fromCharCode(7),b:"\b",e:String.fromCharCode(27),E:String.fromCharCode(27),f:"\f",v:"\v","\\":"\\","'":"'",'"':'"',"?":"?",
"`":"`","0":"\0"};function Q(e){return e<=1114111?String.fromCodePoint(e):""}function Ae(e,n,t){const i=e[n];if(i===void 0)return{text:"\\",end:n};if(i==="x"){const r=Y(
e,n+1,2);if(r===null)return{text:"\\x",end:n+1};return t==="ansi"?{text:"",end:r.end,byte:r.value}:{text:Q(r.value),end:r.end}}if(i==="u"&&t==="js"&&e[n+1]==="{"){
const r=e.indexOf("}",n+2);const s=r===-1||r-n>10?null:Y(e,n+2,8);return s===null||s.end!==r?{text:"\\u",end:n+1}:{text:Q(s.value),end:r+1}}if(i==="u"||i==="U"&&
t==="ansi"){const r=Y(e,n+1,i==="u"?4:8);return r===null?{text:`\\${i}`,end:n+1}:{text:Q(r.value),end:r.end}}if(t==="ansi"&&i>="0"&&i<="7"){let r=0;let s=n;while(s<
e.length&&s-n<3&&e[s]>="0"&&e[s]<="7"){r=r*8+(e.charCodeAt(s)-48);s+=1}return{text:"",end:s,byte:r&255}}if(t==="ansi"&&i==="c"&&n+1<e.length)return{text:String.
fromCharCode(e.charCodeAt(n+1)&31),end:n+2};if(i==="\n")return{text:"",end:n+1};const l=lt[i];if(l!==void 0)return{text:l,end:n+1};return{text:t==="ansi"?`\\${i}`:
i,end:n+1}}function V(e){let n="";for(const t of e){if(t>127)return Buffer.from(e).toString("utf8");n+=String.fromCharCode(t)}return n}function rt(e,n){let t=n;
while(t<e.length&&e.charCodeAt(t)!==39&&e.charCodeAt(t)!==92)t+=1;if(t>=e.length||e.charCodeAt(t)===39)return{text:e.slice(n,t),end:t};let i=e.slice(n,t);let l=null;
let r=false;while(t<e.length&&e.charCodeAt(t)!==39){if(e.charCodeAt(t)===92){const s=Ae(e,t+1,"ansi");t=s.end;if(s.byte!==void 0){(l??=[]).push(s.byte);if(s.byte>
127)r=true;continue}if(l!==null){i+=V(l);l=null}i+=s.text;if(s.text.length>0&&s.text.charCodeAt(0)>127)r=true}else{if(l!==null){i+=V(l);l=null}const s=t;while(t<
e.length&&e.charCodeAt(t)!==39&&e.charCodeAt(t)!==92)t+=1;i+=e.slice(s,t)}}if(l!==null)i+=V(l);return{text:r?i.normalize("NFKC"):i,end:t}}function st(e,n,t){const i=[];
let l=n;for(const r of t){const s=l;let o=e.length;while(l<e.length){const h=e.indexOf("\n",l);const c=h===-1?e.length:h;let d=l;if(r.dash)while(d<c&&e.charCodeAt(
d)===9)d+=1;const g=c-d===r.delimiter.length&&e.startsWith(r.delimiter,d);if(g)o=l;l=h===-1?e.length:h+1;if(g)break}i.push({text:e.slice(s,Math.min(o,l)),doc:r})}
return{end:l,bodies:i}}const ot=new Set(["sh","bash","zsh","dash","ksh","mksh","fish","ash","busybox"]);function ft(e){const n=e.plain.charCodeAt(e.plain.length-
1);if(n!==104&&!(n===120&&e.plain.endsWith("busybox")))return false;const t=e.plain.lastIndexOf("/");return ot.has(t===-1?e.plain:e.plain.slice(t+1))}function be(e){
for(let n=0;n<e.length;n+=1){const t=e.charCodeAt(n);if(t<=32||ge(t)||M(t)||t===123||t===126)return true}return false}const ct=new Set(["-o","+o","-O","+O","--r\
cfile","--init-file"]);const ut=8;function me(e){if(e.length===0||e.length>4)return false;for(let n=0;n<e.length;n+=1)if(e.charCodeAt(n)<48||e.charCodeAt(n)>57)
return false;return true}function at(e){return e==="-"||me(e.endsWith("-")?e.slice(0,-1):e)}function Se(e){return{visit:e,stop:false,failed:false,substitutions:0}}
function ht(e,n){B(e.normalize("NFKC"),0,0,n,false)}function B(e,n,t,i,l){const r=e.length;let s=[];let o=[];let h=false;let c=false;let d=false;let g=[];let N=0;
let F=0;let b="";let y=[];let v=null;const m={state:"none"};let j=null;const k=f=>{if(i.stop||!be(f))return;if(t+1>ce){i.failed=true;i.stop=true;return}B(f,0,t+
1,i,false)};const z=(f,a)=>{i.substitutions+=1;if(i.substitutions>ue||t+1>ce){i.failed=true;i.stop=true;return f.length}return B(f,a,t+1,i,true)};const D=(f,a)=>{
const C=[];let u=a;while(u<f.length&&f.charCodeAt(u)!==96){if(f.charCodeAt(u)===92&&u+1<f.length&&"`\\$".includes(f[u+1])){C.push(f[u+1]);u+=2}else{C.push(f[u]);
u+=1}}i.substitutions+=1;if(i.substitutions>ue){i.failed=true;i.stop=true}else k(C.join(""));return u+1};const Pe=f=>{let a=0;while(a<f.length&&!i.stop){const C=f.
charCodeAt(a);if(C===92)a+=2;else if(C===36&&f.charCodeAt(a+1)===40)a=z(f,a+2);else if(C===96)a=D(f,a+1);else a+=1}};const E=(f,a)=>{s.push(f?it(a):a);o.push(a);
d=true};const U=new Map;let ie=-1;const Re=f=>{if(f>=ie){U.clear();const a=[];let C=f;for(;C<r;C+=1){const u=e.charCodeAt(C);if(u<=32||u===39||u===34||u===92||u===
36||u===96||u===59||u===38||u===60||u===62)break;if(C-f>=fe){i.failed=true;i.stop=true;return-1}if(u===40)a.push(C);else if(u===41&&a.length>0)U.set(a.pop(),C)}
ie=C}return U.get(f)??-1};const Me=f=>{if(i.stop)return;if(v!==null){const a=v;v=null;if(a==="here"){if(m.state==="flags")k(f.raw);return}if(a==="dup"&&at(f.raw))
return;if(i.visit(f))i.stop=true;return}if(i.visit(f)){i.stop=true;return}if(F===0)b=f.plain;F+=1;if(b==="eval"||(b==="echo"||b==="printf")&&y.length<ut)y.push(
f);switch(m.state){case"script":m.state="done";k(f.raw);return;case"arg":m.state="flags";return;case"flags":{const a=f.raw;if(a.length>1&&(a[0]==="-"||a[0]==="+")){
if(ct.has(a))m.state="arg";else if(a[1]!=="-"&&a.slice(1).includes("c"))m.state="script"}else m.state="done";return}case"none":if(ft(f))m.state="flags";return;case"\
done":return}};const We=()=>{s=[];o=[];h=false;c=false;d=false};const L=()=>{if(!d)return;const f=s.length===1?s[0]:s.join("");const a=o.length===1?o[0]:o.join(
"");const C=a.toLowerCase();const u={text:f===a?C:f.toLowerCase(),plain:C,raw:a,expands:h,dynamic:c};s=[];o=[];h=false;c=false;d=false;Me(u)};const _=f=>{L();v=
null;if(i.stop)return;if(b==="eval"&&y.length>1&&y.slice(1).every(a=>!a.dynamic)&&y.slice(1).some(a=>be(a.raw))){k(y.slice(1).map(a=>a.raw).join(" "))}if(j!==null&&
m.state==="flags"){if(j==="over"){i.failed=true;i.stop=true;return}k(j.raw)}j=null;if(f==="|"&&(b==="echo"||b==="printf")&&y.length<F)j="over";else if(f==="|"&&
(b==="echo"||b==="printf")){let a=y.slice(1);if(b==="echo")while(a.length>0&&a[0].raw.length>1&&a[0].raw[0]==="-"&&[...a[0].raw.slice(1)].every(C=>"neE".includes(
C)))a=a.slice(1);if(a.length===1&&!a[0].dynamic&&!(b==="printf"&&a[0].raw.includes("%")))j=a[0]}F=0;b="";y=[];m.state="none"};let x=n;while(x<r&&!i.stop){const f=e.
charCodeAt(x);if(l&&f===41&&N===0){_(")");return x+1}if(f===40&&(d||F>0)){const u=Re(x);if(i.stop)break;if(u!==-1){E(false,e.slice(x,u+1));h=true;x=u+1;continue}}
if(f===60||f===62){if(d&&me(o.join("")))We();else L();if(i.stop)break;if(f===60&&e.charCodeAt(x+1)===60&&e.charCodeAt(x+2)===60){v="here";x+=3;continue}if(f===60&&
e.charCodeAt(x+1)===60){let p=x+2;const S=e.charCodeAt(p)===45;if(S)p+=1;while(p<r&&(e.charCodeAt(p)===32||e.charCodeAt(p)===9))p+=1;const A=[];let le=false;while(p<
r&&!q(e.charCodeAt(p))){const w=e[p];if(w==="'"||w==='"'||w==="\\")le=true;else A.push(w);p+=1}if(A.length>0)g.push({delimiter:A.join(""),dash:S,quoted:le,shell:m.
state==="flags"});x=p;continue}const u=e.charCodeAt(x+1);if(u===38){v="dup";x+=2}else{v="file";x+=u===62||u===124||f===60&&u===62?2:1}continue}if(f===38&&e.charCodeAt(
x+1)===62){L();if(i.stop)break;v="file";x+=e.charCodeAt(x+2)===62?3:2;continue}if(q(f)){if(f===59||f===10)_(f===59?";":"\n");else if(f===124){const u=e.charCodeAt(
x+1)===124;_(u?"||":"|");if(u)x+=1}else if(f===38){const u=e.charCodeAt(x+1)===38;_(u?"&&":"&");if(u)x+=1}else if(f===40){_("(");N+=1}else if(f===41){_(")");if(N>
0)N-=1}else if(f===96){const u=D(e,x+1);if(i.stop)break;E(true,e.slice(x,u));c=true;x=u;continue}else L();if(i.stop)break;if(f===10&&g.length>0){const{end:u,bodies:p}=st(
e,x+1,g);g=[];for(const{text:S,doc:A}of p){if(A.shell)k(S);else if(!A.quoted)Pe(S)}x=u;continue}x+=1;continue}if(f===35&&!d){const u=e.indexOf("\n",x);x=u===-1?
r:u;continue}if(f===92){if(x+1<r&&e.charCodeAt(x+1)!==10)E(true,e[x+1]);x+=2;continue}if(f===39){const u=e.indexOf("'",x+1);const p=u===-1?r:u;E(true,e.slice(x+
1,p));x=p+1;continue}if(f===36&&e.charCodeAt(x+1)===40){const u=z(e,x+2);if(i.stop)break;E(true,e.slice(x,u));c=true;x=u;continue}if(f===36&&e.charCodeAt(x+1)===
39){const u=rt(e,x+2);E(true,u.text);x=u.end+1;continue}if(f===34||f===36&&e.charCodeAt(x+1)===34){const u=[];let p=f===34?x+1:x+2;while(p<r&&e.charCodeAt(p)!==
34&&!i.stop){const S=e.charCodeAt(p);if(S===92&&p+1<r&&'$`"\\\n'.includes(e[p+1])){if(e[p+1]!=="\n")u.push(e[p+1]);p+=2}else if(S===36&&e.charCodeAt(p+1)===40){
const A=z(e,p+2);if(i.stop)break;u.push(e.slice(p,A));c=true;p=A}else if(S===96){const A=D(e,p+1);if(i.stop)break;u.push(e.slice(p,A));c=true;p=A}else{if(S===36)
c=true;let A=p+1;while(A<r&&e.charCodeAt(A)!==34&&e.charCodeAt(A)!==92&&e.charCodeAt(A)!==36&&e.charCodeAt(A)!==96)A+=1;u.push(e.slice(p,A));p=A}}E(true,u.join(
""));x=p+1;continue}let a=x+1;while(a<r&&!ge(e.charCodeAt(a)))a+=1;const C=e.slice(x,a);if(!h&&W(C))h=true;if(f===36)c=true;E(false,C);x=a}_("");return r}function ye(e){
const n=e.text.indexOf("=");if(n<=0||n===e.text.length-1)return null;const t=e.text.slice(n+1);const i=e.raw.indexOf("=");return{text:t,plain:e.plain.slice(n+1),
raw:e.raw.slice(i+1),expands:e.expands&&W(t),dynamic:e.dynamic}}function Oe(e,n){if(!e.plain.includes(".")&&!(e.expands&&e.plain.endsWith(")")&&e.plain.slice(e.
plain.lastIndexOf("(")).includes("d")))return false;if(e.plain.includes(O)&&I(e.plain,false,"literal"))return true;return e.expands&&pe(e.text,n)}function J(e){
const n=[];let t=false;let i=0;for(let l=0;l<=e.length;l+=1){if(l!==e.length&&e.charCodeAt(l)!==10)continue;const r=e.slice(i,l);if(r.startsWith(H))t=true;else if(r.
startsWith(Ge))t=false;const s=r[0];if(!(t&&(s==="+"||s==="-"||s===" ")))n.push(r);i=l+1}return n.join("\n")}function ve(e,n=K()){if(e==="")return false;const t=e.
includes(H)?J(e):e;if(T(t))return true;const i=t.normalize("NFKC");if(!i.includes(".")&&!i.includes("$'")&&!i.includes("("))return false;let l=false;const r=Se(
s=>{const o=ye(s);if(Oe(s,n)||o!==null&&Oe(o,n))l=true;return l});B(i,0,0,r,false);return l||r.failed}function Ee(e){return e>=48&&e<=57||e>=65&&e<=90||e>=97&&e<=
122||e===95||e===36}function _e(e,n){const t=e.length;let i=null;let l=null;let r=0;while(r<t){const s=e.charCodeAt(r);if(s===47&&e.charCodeAt(r+1)===47){const o=e.
indexOf("\n",r);r=o===-1?t:o;continue}if(s===47&&e.charCodeAt(r+1)===42){const o=e.indexOf("*/",r+2);r=o===-1?t:o+2;continue}if(s===34||s===39||s===96){const o=[];
let h=false;let c=r+1;while(c<t&&e.charCodeAt(c)!==s){if(e.charCodeAt(c)===92){h=true;const g=Ae(e,c+1,"js");o.push(g.text);c=g.end}else{let g=c+1;while(g<t&&e.
charCodeAt(g)!==s&&e.charCodeAt(g)!==92)g+=1;o.push(e.slice(c,g));c=g}}const d=o.length===1?o[0]:o.join("");if(n(d,l,h))return true;l=null;i=d.length<=64?d:null;
r=c+1;continue}if(Ee(s)){let o=r+1;while(o<t&&Ee(e.charCodeAt(o)))o+=1;i=o-r<=64?e.slice(r,o):null;l=null;r=o;continue}if(s===58){l=i;i=null}else if(s>32){l=null;
i=null}r+=1}return false}const Ne=new Set(["cmd","command"]);function jt(e){if(T(e))return true;const n=K();return _e(e,(t,i,l)=>i!==null&&Ne.has(i)?ve(t,n):l&&
T(t))}const xt=new Set(["command","cmd","CommandLine"]);const dt=new Set(["path","file_path","notebook_path","glob","paths"]);function pt(e,n){if(e===null)return"\
literal";if(xt.has(e))return"shell";if(dt.has(e)||e==="pattern"&&n==="Glob")return"path";return"literal"}const Z="resume_session";const gt=e=>e>=65&&e<=90||e>=97&&
e<=122;const je=(e,n)=>e.endsWith(n)&&(e.length===n.length||!gt(e.charCodeAt(e.length-n.length-1)));const Ct=new Set(["name","tool","toolName","tool_name","Tool\
Name"]);const kt=e=>e.includes(Z);function Tt(e,n,t=new Set,i=()=>false,l=null){if(l!==null&&je(l,Z))return true;const r=K();const s=[{node:e,key:null}];while(s.
length>0){const{node:o,key:h}=s.pop();if(typeof o==="string"){const c=i(o)?J(o):o;const d=pt(h,l);const g=d==="shell"?ve(c,r):d==="path"?nt(c,r):T(c);if(g)return true;
continue}if(o===null||typeof o!=="object")continue;if(Array.isArray(o)){for(const c of o)s.push({node:c,key:h});continue}for(const[c,d]of Object.entries(o)){if(typeof d===
"string"&&Ct.has(c)&&je(d,Z))return true;if(n.has(c))continue;if(typeof d==="string"&&t.has(c)){let g;try{g=JSON.parse(d)}catch{s.push({node:d,key:c});continue}
s.push({node:g,key:null});continue}s.push({node:d,key:c})}}return false}const ke=new Set(["command","cmd"]);function Ft(e){let n=false;for(const t of ke)if(e.has(
t))n=true;return n?new Set([...e].filter(t=>!ke.has(t))):e}function ee(e,n=e){let t=0;let i=0;for(let l=0;l<=e.length;l+=1){if(l!==e.length&&e.charCodeAt(l)!==47)
continue;if(W(e.slice(i,l)))break;t=l;i=l+1}return n.slice(0,t)}function Te(e){const n=e.normalize("NFKC").toLowerCase();return n.includes(O)||n.includes(`vibec\
ommit/${R}`)}function At(e,n){let t=e;for(let i=0;i<n.length;i+=1){const l=n[i];if(l===".."){t=Be(t);continue}const r=ze(t,l);let s=false;try{s=Ie(r).isSymbolicLink()}catch{
return re(r,n.slice(i+1).join("/"))}if(s){const o=P(r);if(o===null)return null;t=o;continue}t=r}return t}function Fe(e,n){if(e==="")return false;if(se(e))return Te(
e);let t;if(e==="~"||e.startsWith("~/"))t=P(Ke()+e.slice(1));else if(X(e))t=P(e);else{const i=e.split("/").filter(l=>l!==""&&l!==".");if(i.length>De)return Te(e);
t=n===null?null:At(n,i)}return t!==null&&T(t)}function bt(e){if(e===""||e.startsWith("-")||e.includes("://")||e.includes("$"))return false;for(let n=0;n<e.length;n+=
1){const t=e.charCodeAt(n);if(t<48||t>57)return true}return false}class Le{list=[];seen=new Set;looked=0;get full(){return this.looked>=oe}add(n){if(this.full||
!bt(n))return;this.looked+=1;if(this.seen.has(n))return;this.seen.add(n);this.list.push(n)}addWord(n){this.add(n.expands?ee(n.text,n.plain):n.plain);const t=ye(
n);if(t!==null)this.add(t.expands?ee(t.text,t.plain):t.plain)}}function te(e,n){const t=e.includes(H)?J(e):e;ht(t,Se(i=>{n.addWord(i);return n.full}))}function mt(e,n){
const t=new Le;const i=typeof e.path==="string"&&e.path!==""?e.path.normalize("NFKC"):null;if(i!==null)t.add(i);for(const l of n==="Grep"?["glob"]:["pattern","g\
lob"]){const r=e[l];if(typeof r!=="string")continue;const s=ee(r.normalize("NFKC"));if(s!=="")t.add(i===null?s:`${i}/${s}`)}for(const l of["command","cmd"]){const r=e[l];
if(typeof r==="string")te(r,t);else if(Array.isArray(r)){for(const s of r)if(typeof s==="string")te(s,t)}}return t.list}function we(e){return e===null||!X(e)||se(
e)?null:P(e)}function Lt(e,n,t=null){if(e===null||typeof e!=="object"||Array.isArray(e))return false;const i=mt(e,t);if(i.length===0)return false;const l=we(n);
return i.some(r=>Fe(r,l))}function wt(e,n){const t=new Le;const i=[];const l=[];_e(e,(h,c)=>{if(c==="workdir")l.push(h);else if(c!==null&&Ne.has(c))te(h,t);else if(i.
length<oe&&h.length<=1024)i.push(h);return t.full&&l.length>1});for(const h of i)t.add(h.normalize("NFKC"));if(t.list.length===0)return false;const r=l.length===
1?l[0]:null;const s=r===null?n:X(r)?r:n===null?null:re(n,r);const o=we(s);return t.list.some(h=>Fe(h,o))}const St=["task_id","bash_id","shell_id"];const ne=".ou\
tput";function yt(e){return e>=48&&e<=57||e>=65&&e<=90||e>=97&&e<=122||e===45||e===95}function Ot(e,n){for(let t=e.indexOf(ne);t!==-1&&n.size<32;t=e.indexOf(ne,
t+ne.length)){let i=t;while(i>0&&t-i<64&&yt(e.charCodeAt(i-1)))i-=1;if(i<t)n.add(e.slice(i,t))}}function Pt(e,n){const t=new Set;const i=[e];while(i.length>0&&t.
size<32){const l=i.pop();if(typeof l==="string"){Ot(l,t);continue}if(l===null||typeof l!=="object")continue;if(Array.isArray(l)){for(const s of l)i.push(s);continue}
const r=l;for(const s of St){const o=r[s];if(typeof o==="string"&&o!==""&&o.length<=64)t.add(o)}for(const[s,o]of Object.entries(r))if(!n.has(s))i.push(o)}return[
...t]}function Rt(e){const n=e.toolUseResult;if(n===null||typeof n!=="object"||Array.isArray(n))return null;const t=n.backgroundTaskId;return typeof t==="string"&&
t!==""&&t.length<=64?t:null}export{oe as MAX_SHELL_TOKENS,Pt as backgroundRefs,Lt as callReachesConversationFolder,Ft as callSkipKeys,Tt as inputNamesConversationFolder,je as isToolNamed,T as namesConversationFolder,
J as patchOutsideBody,nt as pathNamesConversationFolder,jt as programNamesConversationFolder,wt as programReachesConversationFolder,kt as programResumesSession,
_e as programStrings,ve as shellNamesConversationFolder,Rt as startedBackgroundTask};
