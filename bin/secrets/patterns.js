const re=t=>[...t].map(e=>/[a-z]/i.test(e)?`[${e.toUpperCase()}${e.toLowerCase()}]`:e).join("");const _t=`(?:${["token","secret","auth","cred","pass","pwd","coo\
kie","key"].map(re).join("|")})`;const z=t=>t>=48&&t<=57||t>=65&&t<=90||t>=97&&t<=122;const Y=t=>z(t)||t===95;function C(t,e,n){let s=e;while(s<t.length&&n(t.charCodeAt(
s)))s+=1;return s-e}function k(t,e,n,s,i,a="whole"){const c=new RegExp(e.source,e.flags);const o=[];for(let d=c.exec(t);d!==null;d=c.exec(t)){const h=d.index+d[0].
length;const l=h+C(t,h,n);if(l-h>=s&&(i===void 0||i(l))){o.push({start:a==="run"?h:d.index,end:l});c.lastIndex=l}else{c.lastIndex=d.index+1}}return o}const xt={
kind:"env",regex:/(?<=^(?:[ \t]*\d+\u2192)?)[A-Z][A-Z0-9_]*=.+$/gm,findMatches:(t,e)=>e?.decoded===true?Te(t,e.command===true):oe(t,e?.json===true?le:xt.regex),
cue:new RegExp(`(?<![A-Za-z0-9_])[A-Z][A-Z0-9_]*=|${_t}[A-Za-z0-9_]{0,64}=`),jsonInsideString:true};function oe(t,e){const n=new RegExp(e.source,e.flags);const s=[];
for(let i=n.exec(t);i!==null;i=n.exec(t)){if(i[0].length===0){n.lastIndex+=1;continue}s.push({start:i.index,end:i.index+i[0].length})}return s}const le=/(?<=(?:^|[\n\r])(?:[ \t]*\d+\u2192)?)[A-Z][A-Z0-9_]*=.+/g;
const ce=/^(?:[ \t]*\d+\u2192)?[A-Z][A-Z0-9_]*=/;const Et=/(?<![A-Za-z0-9_])[A-Za-z_][A-Za-z0-9_]*=/g;const de=/KEY|SECRET|TOKEN|PASSWORD|PASS|PWD|AUTH|CREDENTIAL/;
const fe=new Set(["GIT_AUTHOR_NAME","GIT_AUTHOR_EMAIL","GIT_AUTHOR_DATE","AUTHOR","AUTHORS"]);const X=t=>de.test(t)&&!fe.has(t);function mt(t){let e=t.length;for(let n=0;n<
2&&e>0&&t.charCodeAt(e-1)===61;n+=1)e-=1;if(e<16)return false;for(let n=0;n<e;n+=1){const s=t.charCodeAt(n);if(!(z(s)||s===43||s===47||s===95||s===45))return false}
return true}function L(t,e){if(t.startsWith("~/")||t.startsWith("./")||t.startsWith("../"))return true;const n=t.startsWith("/");if(!n&&(e==="name"||!t.includes(
"/")))return false;const s=n&&e==="token"?16:1;let i=false;let a=false;let c=false;let o=false;let d=0;let h=0;for(let l=0;l<=t.length;l+=1){const r=l<t.length?
t.charCodeAt(l):47;if(r===43)return false;if(r===47){if(i&&a&&c&&!o&&d<=2&&h>=s)return false;i=a=c=o=false;d=h=0;continue}h+=1;if(r===61)d+=1;else if(d>0)o=true;
if(r>=65&&r<=90)i=true;else if(r>=97&&r<=122)a=true;else if(r>=48&&r<=57)c=true;else if(r!==61)o=true}return true}function J(t,e){return t?!L(e,"name"):mt(e)&&!L(
e,"token")}const I=t=>t.length<=64&&/^\[REDACTED:[a-z_]+\]$/.test(t);const kt=t=>t.toLowerCase().replace(/[^a-z0-9]/g,"");const he=/(?:password|passwd|passphrase|pwd|secret|secretkey|apikey|apitoken|accesskey|accesstoken|privatekey|clientsecret|credentials?|authtoken|authkey|refreshtoken|sessiontoken|bearertoken|masterkey|signingkey|encryptionkey|cookie|[a-z0-9]token)$/;
const ue=/^(?:next|nextpage|page|continuation|sync|cancellation|idempotency|resumption|start|end|last|prev|previous|first|eos|bos|pad|unk|sep|cls|mask|special|max|min|num|total|input|output|cached|prompt|completion|reasoning|count)tokens?$/;
const ge=/token|secret|auth|cred|pass|pwd|cookie|key.|.key$/;const Ae=/^(?:author|authors|authority|authorize[ds]?|authorization|authenticated|unauthorized|keyboard|keydown|keyup|keypress|keywords?|keyframes?|passive|passthrough|bypass|compass|passenger|secretary|signature|sig)$/;
function Q(t){const e=kt(t);if(e.length===0||Ae.test(e))return null;if(he.test(e)&&!ue.test(e))return"name";return ge.test(e)?"token":null}function tt(t){return mt(
t)&&/[A-Z]/.test(t)&&/[a-z]/.test(t)&&/[0-9]/.test(t)}const Tt=/^(?:true|false|null|nil|none|undefined|yes|no|on|off|\*+|x+|X+|\.{3}|…|<[^<>]*>|\{\{[^{}]*\}\}|changeme|redacted|hidden|secret|password|string|str|number|int|bool|boolean)$/i;
function pe(t){if(/[()[\]{}<>]/.test(t)||/[;,]$/.test(t))return true;return/^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*$/.test(t)&&!/[0-9]/.test(t)}
const _e=/^[A-Za-z_][A-Za-z0-9_.]*\(.*\)$/;const xe=/^(?:[~^]|[<>]=?|=)?v?\d+(?:\.(?:\d+|[xX*]))+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;const Ee=new Set(["\
`","'",'"',")","]","}",",",".",";",":"]);const D=t=>{let e=t.length;while(e>0&&Ee.has(t[e-1]))e-=1;return e===t.length?t:t.slice(0,e)};const et=t=>/^[A-Za-z_][A-Za-z0-9_.-]*$/.
test(t)&&!/[0-9]/.test(t);function b(t,e,n){if(e.length===0||e.startsWith("$")||I(e)||Tt.test(e))return false;if(_e.test(e)||xe.test(e)||e.includes("${"))return false;
if(t==="token")return tt(e)&&!L(e,"token");return!/\s/.test(e)&&!L(e,"name")&&!et(e)&&!(n&&pe(e))}function nt(t){if(!/[a-z]/.test(t))return X(t.replace(/^[^A-Z]+/,
""))?"name":"env_token";return Q(t)}const Rt=(t,e)=>{const n=t[e];return e>=t.length||n===" "||n==="	"||n==="\n"||n==="\r"||n===";"||n==="|"||n==="&"&&t[e+1]===
"&"};const U=(t,e)=>{const n=t[e];return Rt(t,e)||n===")"||n===","||n==="]"||n==="}"||n==="`"};function me(t,e){const n=t[e];if(n==="'"||n==='"'){if(U(t,e+1))return null;
let s=e+1;while(s<t.length&&t[s]!==n&&t[s]!=="\n")s+=n==='"'&&t[s]==="\\"?2:1;if(s<t.length&&t[s]===n)return U(t,s+1)?{end:s+1,unterminated:false}:{end:s+1,unterminated:false,
textAfterQuote:true};const i=Math.min(s,t.length);return{end:t[i-1]==="\r"?i-1:i,unterminated:true}}while(e<t.length&&!Rt(t,e))e+=t[e]==="\\"?2:1;return{end:Math.
min(e,t.length),unterminated:false}}function ke(t){const e=t[0];return(e==='"'||e==="'")&&t.length>=2&&t.endsWith(e)?t.slice(1,-1):t}function Te(t,e=false){const n=[];
let s=0;const i=[];for(let l=0;l<=t.length;){const r=t.indexOf("\n",l);const u=r===-1?t.length:r;const f=t.slice(l,u);if(f.trim().length>0)s+=1;const g=ce.exec(
f);if(g!==null)i.push({start:l+g[0].length,end:f.endsWith("\r")?u-1:u,rule:"block"});if(r===-1)break;l=r+1}const a=!e&&i.length>=2&&i.length*2>s;if(a){for(const l of i)
if(l.end>l.start&&!I(t.slice(l.start,l.end)))n.push(l)}let c=0;const o=l=>{if(!a)return false;while(c<i.length&&l>=Math.max(i[c].end,i[c].start))c+=1;const r=i[c];
return r!==void 0&&l>=r.start-1};const d=new RegExp(Et.source,Et.flags);let h=0;for(let l=d.exec(t);l!==null;l=d.exec(t)){const r=l.index+l[0].length;if(l.index<
h||o(r))continue;const u=l[0].slice(0,-1);const f=!/[a-z]/.test(u);let g=l.index;while(g>0&&g>l.index-64&&/[A-Za-z0-9_-]/.test(t[g-1]))g-=1;const A=t[g-1];if(f?
!/^[A-Z]/.test(u):u.length>64||nt(u)===null||A==="?"||A==="&"||t[r]==="=")continue;const p=me(t,r);if(p===null)continue;const _=p.end;const T=t.slice(r,_);const x=p.
unterminated?T.slice(1):ke(T);const Z=x.length===T.length;if(f){const m=X(u);if(p.textAfterQuote===true&&!(m||J(false,x)))continue;h=_;if(_===r||x.length===0||x.
startsWith("$")||I(x))continue;if(!m&&$(x))P(n,Zt(x,r+(Z?0:1),"assignment"));else if(J(m,x))n.push({start:r,end:_,rule:"assignment"});continue}const E=nt(u);if(!b(
E,Z?D(x):x,Z))continue;h=_;n.push({start:r,end:_,rule:"assignment"})}return n.sort((l,r)=>l.start-r.start)}const st={kind:"env",regex:/(?:process\.env\.[A-Z][A-Z0-9_]*\s*=\s*(["'])[^"'\n]*\1)|(?:os\.environ\[(["'])[A-Z][A-Z0-9_]*\2\]\s*=\s*(["'])[^"'\n]*\3)/g,
findMatches:(t,e)=>e?.decoded===true?be(ze(t),Ie(t)):Re(t,st.regex),cue:/process\.env\.|os\.environ\[|:\/\//,jsonInsideString:true};function Re(t,e){const n=new RegExp(
e.source,e.flags);const s=[];for(let i=n.exec(t);i!==null;i=n.exec(t))s.push({start:i.index,end:i.index+i[0].length});return s}const Ze=/token|key|secret|password|sig|auth/i;
function ze(t){const e=[];const n=new RegExp(st.regex.source,"g");for(let s=n.exec(t);s!==null;s=n.exec(t)){const i=/^(?:process\.env\.|os\.environ\[["'])([A-Z][A-Z0-9_]*)/.
exec(s[0])?.[1]??"";const a=s[0].length-1;const c=Math.max(s[0].lastIndexOf('"',a-1),s[0].lastIndexOf("'",a-1));const o=s.index+c+1;const d=s[0].slice(c+1,a);if(d.
length===0||d.startsWith("$")||I(d))continue;if($(d))P(e,Zt(d,o,"inline"));else if(J(X(i),d))e.push({start:o,end:o+d.length,rule:"inline"})}return e}function P(t,e){
for(const n of e)t.push(n)}function $(t){return/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(t)}function Zt(t,e,n){const s=[];const i=t.indexOf("://")+3;let a=i;while(a<
t.length&&t[a]!=="/"&&t[a]!=="?"&&t[a]!=="#")a+=1;const c=t.lastIndexOf("@",a-1);if(c>i&&!I(t.slice(i,c)))s.push({start:e+i,end:e+c,rule:n});const o=t.indexOf("\
?",a);if(o===-1)return s;const d=t.indexOf("#",o);const h=d===-1?t.length:d;for(let l=o+1;l<h;){let r=l;let u=-1;for(;r<h&&t[r]!=="&";r+=1)if(u===-1&&t[r]==="=")
u=r;if(u!==-1&&r>u+1&&Ze.test(t.slice(l,u))&&!I(t.slice(u+1,r))){s.push({start:e+u+1,end:e+r,rule:n})}l=r+1}return s}const Ne=t=>z(t)||t===43||t===45||t===46;const Ce=t=>t>=
65&&t<=90||t>=97&&t<=122;const we=t=>t===32||t===9||t===10||t===13||t===47||t===63||t===35||t===34||t===39||t===96||t===60||t===62||t===92||t===41||t===93||t===
125;function Ie(t){const e=[];let n=0;let s=-1;let i=0;for(let a=t.indexOf("://");a!==-1;a=t.indexOf("://",Math.max(a+3,n))){let c=a;while(c>n&&Ne(t.charCodeAt(
c-1)))c-=1;while(c<a&&!Ce(t.charCodeAt(c)))c+=1;const o=a+3;let d=o;let h=-1;for(;d<t.length&&!we(t.charCodeAt(d));d+=1)if(t.charCodeAt(d)===64)h=d;n=d;if(c===a)
continue;if(h>o){const r=t.slice(o,h);if(r.includes(":")&&!I(r))e.push({start:o,end:h,rule:"url_userinfo"})}let l=d<s?s:d;while(l<t.length&&!Se(t.charCodeAt(l)))
l+=1;s=l;if(d>=i){i=l;let r=d;while(r<l&&t.charCodeAt(r)!==63)r+=1;if(r<l)P(e,Oe(t,r+1,l))}}return y(e)}const Se=t=>t===32||t===9||t===10||t===13||t===34||t===39||
t===96||t===60||t===62||t===92||t===41||t===93||t===125;const ye=/^(?:token|key|apikey|auth|secret|password|passwd|pwd|sig|signature|xamzsignature|xgoogsignature|xamzsecuritytoken|xgoogcredential|xamzcredential|accesstoken)$/;
function Oe(t,e,n){const s=[];const i=t.indexOf("#",e);const a=i!==-1&&i<n?i:n;for(let c=e;c<a;){let o=c;let d=-1;for(;o<a&&t[o]!=="&";o+=1)if(d===-1&&t[o]==="=")
d=o;if(d!==-1&&o>d+1){const h=t.slice(c,d);const l=t.slice(d+1,o);const r=ye.test(kt(h))?"name":Q(h);const u=l.startsWith("[REDACTED:")?false:r==="name"?!l.startsWith(
"$"):r==="token"&&tt(l);if(u)s.push({start:d+1,end:o,rule:"url_query"})}c=o+1}return s}function be(t,e){const n=[...t];let s=0;for(const i of e){while(s<t.length&&
t[s].end<=i.start)s+=1;if(s<t.length&&t[s].start<i.end)continue;n.push(i)}return n.sort((i,a)=>i.start-a.start)}const B=t=>Q(t);function zt(t,e,n,s){for(let i=t.
indexOf(n,e);i!==-1;i=t.indexOf(n,i+1)){let a=0;while(i-a-1>=0&&t.charCodeAt(i-a-1)===92)a+=1;if(a===s||s===0&&a%2===0)return i}return-1}function Nt(t,e,n,s){if(n===
'"'&&s===0)return-1;for(let i=t.indexOf('"',e);i!==-1;i=t.indexOf('"',i+1)){if(n==='"'){let a=0;while(a<s&&t.charCodeAt(i-a-1)===92)a+=1;if(a<s)return i}else{let a=i+
1;while(a<t.length&&" 	\r\n".includes(t[a]))a+=1;if(a===t.length||",:]}".includes(t[a]))return i}}return-1}function Ct(...t){const e=ie(t.map(n=>n.filter(s=>s.inner!==
true))).reduce((n,s)=>{if(n.length===0||s.start>=n[n.length-1].end)n.push(s);return n},[]);return y(e,...t.map(n=>n.filter(s=>s.leaves!==true)))}const wt=4096;const it=/(?<!\\)(\\{0,15})(["'])([A-Za-z_$][A-Za-z0-9_.$-]{0,63})\1\2[ \t]{0,8}:[ \t]{0,8}\1\2/g;
function It(t,e,n=false){const s=[];const i=new RegExp(it.source,it.flags);const a=new Map;const c=S(l=>t.indexOf("\n",l));const o=S(l=>zt(t,l,'"',0));const d=new Map;
let h=0;for(let l=i.exec(t);l!==null;l=i.exec(t)){const r=l[1].length;const u=l[2];const f=l.index+l[0].length;i.lastIndex=f-1-r;const g=l.index<h;if(!g)h=f;if(r<
e||u==="'"&&r>0)continue;const A=B(l[3]);if(A===null)continue;const p=`${u}${r}`;if(!a.has(p))a.set(p,S(R=>zt(t,R,u,r)));const _=a.get(p)(f);if(_===-1||_-r-f>wt)
continue;const T=c(f);if(T!==-1&&T<_)continue;if(!g)h=_+1;if(n){const R=o(f);if(R!==-1&&R<_)continue}const x=t.slice(f,_-r);const Z=x.includes("\\")?x.replace(/\\+([nrt])/g,
" ").replace(/\\+(.)/g,"$1"):x;if($(Z)||!b(A,Z,false))continue;if(!d.has(p))d.set(p,S(R=>Nt(t,R,u,r)));const E=d.get(p)(f);const m=E!==-1&&E<_-r;if(!g||!m)s.push(
{start:f,end:_-r,rule:"key_value",inner:g,leaves:m})}return s}const St=/(?<![A-Za-z0-9_$])([A-Za-z_$][A-Za-z0-9_$]{0,63})([ \t]{0,8})(=(?!=)|:)([ \t]{0,8})(["'`])/g;
function Pe(t){const e=[];const n=new RegExp(St.source,St.flags);const s=S(a=>Nt(t,a,"'",0));let i=0;for(let a=n.exec(t);a!==null;a=n.exec(t)){const c=a.index<i;
if(a[3]==="="&&a[2].length===0&&a[4].length===0)continue;const o=B(a[1]);if(o===null)continue;const d=a[5];const h=a.index+a[0].length;if(U(t,h))continue;let l=h;
const r=Math.min(t.length,h+wt);while(l<r&&t[l]!==d&&t[l]!=="\n")l+=t[l]==="\\"?2:1;if(!c)i=Math.min(l+1,t.length);if(l>=r||t[l]!==d||!U(t,l+1))continue;const u=t.
slice(h,l);if($(u)||!b(o,u,false))continue;const f=d==='"'?-1:s(h);const g=f!==-1&&f<l;if(!c||!g)e.push({start:h,end:l,rule:"code",inner:c,leaves:g})}return e}const $e=/^(?:[ \t]*\d+(?:\u2192|\t))?[ \t]*(?:-[ \t]+)?([A-Za-z_][A-Za-z0-9_.-]{0,63})[ \t]{0,8}:[ \t]+(\S.*)$/;
function Me(t){const e=[];for(let n=0;n<t.length;){const s=t.indexOf("\n",n);const i=s===-1?t.length:s;const a=t[i-1]==="\r"?t.slice(n,Math.max(n,i-1)):t.slice(
n,i);const c=$e.exec(a);if(c!==null&&B(c[1])==="name"){let o=c[2];const d=o.search(/[ \t]#/);if(d!==-1)o=o.slice(0,d);o=o.trimEnd();if(!/^["'`|>&*!{[]/.test(o)&&
!/\s/.test(o)&&!$(o)&&b("name",D(o),true)){const h=n+c[0].length-c[2].length;e.push({start:h,end:h+o.length,rule:"yaml"})}}if(s===-1)break;n=s+1}return e}const yt=/(?<![A-Za-z0-9-])(?:(?:proxy-)?(authorization)|(x-api-key|api-key|x-auth-token|x-access-token|x-api-token|private-token|x-goog-api-key|set-cookie|cookie))[ \t]{0,8}:[ \t]{0,8}/gi;
const Le=/^(?:basic|token|apikey|api-key|bot|key|ssws|splunk|genie(?:key)?|dsn)$/i;const Ot=t=>t===34||t===39||t===92||t===10||t===13||t===96;function De(t){const e=[];
const n=new RegExp(yt.source,yt.flags);for(let s=n.exec(t);s!==null;s=n.exec(t)){let i=s.index+s[0].length;let a=i;const c=/cookie$/i.test(s[2]??"");while(a<t.length&&
!Ot(t.charCodeAt(a)))a+=1;n.lastIndex=Math.max(n.lastIndex,a);while(a>i&&(t[a-1]===" "||t[a-1]==="	"))a-=1;if(s[1]!==void 0){const o=t.slice(i,a).search(/[ \t]/);
if(o===-1){if(!tt(t.slice(i,a)))continue}else{if(!Le.test(t.slice(i,i+o)))continue;i+=o;while(i<a&&(t[i]===" "||t[i]==="	"))i+=1;a=i+C(t,i,h=>h!==32&&h!==9&&!Ot(
h))}const d=t.slice(i,a);if(d.length<4||d.startsWith("$")||I(d))continue}else{const o=t.slice(i,a);if(c?!/^[^\s;=]+=[^\s;]+(?:;[ \t]*[^\s;=]+(?:=[^\s;]*)?)*;?$/.
test(o)||o.startsWith("$"):!b("name",D(o),true))continue}e.push({start:i,end:a,rule:c?"cookie":"header"})}return e}const bt="\\[REDACTED:(?:stripe|github_pat|vci\
k|vcrb|anthropic|openai|slack|google_api|npm|gitlab|huggingface|sendgrid|fly|aws_key|jwt)\\]";const Ke=new RegExp(`${bt}(?=[^\\s"'\`\\\\,;)}\\]&<>|#])`,"g");const H=new RegExp(
bt,"y");const F=/[^\s"'`\\,;)}\]&<>|#]+/y;const Ge=/([A-Za-z_][A-Za-z0-9_.-]{0,63})["'`]?[ \t]{0,8}[:=][ \t]{0,8}["'`]?$/;const Ve=/:\\{0,15}\/\\{0,15}\/[^\s"'`/?#]*$/;
function We(t){const e=[];if(!t.includes("[REDACTED:"))return e;for(const n of t.matchAll(Ke)){const s=t.slice(Math.max(0,n.index-300),n.index);const i=Ge.exec(
s.slice(-90))?.[1];if(i===void 0||nt(i)!=="name"||Ve.test(s))continue;const a=n.index+n[0].length;F.lastIndex=a;const c=F.exec(t)[0];if(/[A-Za-z0-9]/.test(c))e.
push({start:a,end:a+c.length,rule:"tail",replacement:""})}return e}function Ye(t,e,n){H.lastIndex=e;const s=H.exec(t);if(s===null)return n;F.lastIndex=e+s[0].length;
const i=F.exec(t)?.[0]??"";return/[A-Za-z0-9]/.test(i)?Math.min(n,e+s[0].length+i.length):null}const Ue=new RegExp(`${_t}[A-Za-z0-9_.$-]{0,64}(?:\\\\{0,15}["'\`])?\
[ \\t]{0,8}[:=]`);const Be={kind:"env",regex:it,findMatches:(t,e)=>e?.decoded===true?Ct(It(t,0),Pe(t),Me(t),De(t),We(t)):Ct(It(t,1,e?.json===true)),cue:Ue,jsonInsideString:true};
const Pt=/[ \t]*\d+(?:\u2192|\t)/y;const He=/^(?:[ \t]*\d+(?:\u2192|\t))?(?:\*\*\* (?:Add|Update) File: |@@|diff --git )/m;function $t(t,e,n){Pt.lastIndex=e;const s=e+
(Pt.exec(t)?.[0].length??0);return n&&/[+\- ]/.test(t[s]??"")?s+1:s}function j(t,e,n){const s=t.indexOf("\n",e);const i=s===-1?t.length:s;const a=Math.min(i,$t(
t,e,n));return{line:{from:a,to:t[i-1]==="\r"?Math.max(a,i-1):i},next:s===-1?-1:s+1}}function Fe(t,e){const n=[];for(let s=0;s!==-1;){const{line:i,next:a}=j(t,s,
e);n.push(i);s=a}return n}const Mt=/>(?:>|(?=["']?(?:~|\$\{?\w+\}?|\.{0,2})\/))/;const v=t=>t.length===0||I(t)||Tt.test(t)||dt(t,"bare")||t.includes("${")||/^%\([^()]*\)s$|^your[-_]/i.
test(t)||/^[A-Z][A-Z_]*$/.test(t)&&/TOKEN|PASS|SECRET|KEY/.test(t);const je=/^\[([^[\]]{1,200})\][ \t]*(?:[#;]|$)/;const ve=/^(?:pypi|testpypi|client)$/;const Lt=/^(?:\*\*\* (?:Add|Update) File: |\+\+ ).{0,400}\.(?:pypirc|my\.cnf)$/;
const at=/\](?=[ \t]*(?:[#;\r\n]|$))(?<=(?:^|\n)(?:[ \t]*\d+(?:\u2192|\t))?[+\- ]?\[[^[\]\n]{1,200}\])|\.(?:pypirc|my\.cnf)(?=[\r\n]|$)/g;const qe=/^[ \t]*([A-Za-z_][A-Za-z0-9_-]{0,63})[ \t]*=[ \t]*(?=[^\s=])/;
const Xe=/^[ \t]*(?:[#;]|$|@@|[A-Za-z0-9_.-]{1,100}[ \t]*(?:[=:]|$))/;const Je=/^[A-Za-z_$][A-Za-z0-9_$]*(?:(?:\?\.|\.|::|->)[A-Za-z_$][A-Za-z0-9_$]*)+$/;const Qe=/^[A-Za-z_$][A-Za-z0-9_$.]*(?:\(.*\)|\[.*\]);?$/;
const tn=t=>!/[\p{N}\p{P}\p{S}]/u.test(t)||/^[!#&*|>@]|[;,]$/.test(t)||/^\d{1,2}(?::\d{2}){1,2}$/.test(t)||/^[A-Za-z_]\w{0,4}$/.test(t)||!b("name",D(t),true);function en(t,e){
const n=[];const s=new RegExp(at.source,at.flags);for(let i=s.exec(t);i!==null;i=s.exec(t)){const{line:a,next:c}=j(t,t.lastIndexOf("\n",i.index)+1,e());s.lastIndex=
c===-1?t.length:c;const o=t.slice(a.from,a.to);const d=je.exec(o);if(d===null&&!Lt.test(o))continue;const h=d===null||ve.test(d[1]);let l=false;const r=[];for(let u=c;u!==
-1;){const{line:f,next:g}=j(t,u,e());const A=t.slice(f.from,f.to);if(!Xe.test(A)||Lt.test(A))break;s.lastIndex=g===-1?t.length:g;u=g;const p=qe.exec(A);if(p===null)
continue;const _=p[0].length;const T=A.slice(_).search(/[ \t][#;]/);const x=A.slice(_,T===-1?void 0:_+T).trimEnd();if(/\s|^["'`]/.test(x))continue;if(/^(?:user|username|login)$/i.
test(p[1]))l=true;if(Je.test(x)||Qe.test(x))continue;if(B(p[1])!=="name"||x.length<2||/token$/i.test(p[1])&&/^[\d_.]+$/.test(x))continue;if(v(x)||$(x)||L(x,"nam\
e")||/^(?:\[.*\]|\{.*\})$/.test(x))continue;if(!h&&tn(x))continue;r.push({start:f.from+_,end:f.from+_+x.length,rule:"ini"})}if(h||l)P(n,r)}return n}const nn=/^([ \t]*(?:-[ \t]+)*)([A-Za-z_][A-Za-z0-9_.-]{0,63})[ \t]*:(?=[ \t]|$)[ \t]*/;
const sn=/client-key-data(?:\\{0,15}["'])?[ \t]{0,8}:[ \t]{0,8}(?:\\{0,15}["'])?/g;const Dt=/users[ \t]*:[ \t]*(?:[#\r\n]|$)/;const an=/client-key-data[ \t]*:[ \t]*[|>]/;
const Kt=t=>t.length>=16&&/[a-z]/.test(t)&&/[A-Z]/.test(t);function Gt(t){const e=[];for(const n of t.matchAll(sn)){const s=n.index+n[0].length;const i=s+C(t,s,
W);if(Kt(t.slice(s,i)))e.push({start:s,end:i,rule:"kubeconfig"})}return e}function rn(t,e){const n=[];let s=-1;let i=-1;let a=-1;let c=-1;let o=-1;e.forEach(({from:d,
to:h},l)=>{const r=t.slice(d,h);const u=nn.exec(r);if(u?.[2]==="client-key-data"&&/^[|>]/.test(r.slice(u[0].length))){const E=[];for(let m=l+1;m<e.length;m+=1){
const R=t.slice(e[m].from,e[m].to);const N=R.trim();if(N==="")continue;const O=R.length-R.trimStart().length;if(O<=u[1].length||C(N,0,W)<N.length)break;E.push({
start:e[m].from+O,end:e[m].from+O+N.length,rule:"kubeconfig"})}if(Kt(E.map(m=>t.slice(m.start,m.end)).join("")))P(n,E)}if(/^[ \t]*(?:#|$)/.test(r))return;const f=u===
null?r.length-r.trimStart().length:u[1].length;if(f<=c)c=-1;if(f<=s)s=-1;if(u===null)return;const g=r.slice(u[0].length);const A=/^(?:#|$)/.test(g);if(s===-1){if(u[2]===
"users"&&A)[s,i,a,c]=[f,-1,-1,-1];return}if(c===-1){const E=u[1].indexOf("-");if(E!==-1&&i===-1)i=E;if(E!==-1&&E===i)a=u[2]==="name"?f:-1;else if(u[2]==="user"&&
A&&f===a)[c,o]=[f,-1];return}if(o===-1)o=f;if(u[2]!=="token"||f!==o)return;const p=/^["']/.exec(g)?.[0]??"";const _=g.search(p===""?/[ \t]#/:/["'][ \t]+#/);const T=(_===
-1?g:g.slice(0,_+p.length)).trimEnd();const x=p===""?T:T.slice(1,T.lastIndexOf(p));if(/\s/.test(x)||v(x)||p===""&&/^[#|>&*!{[]/.test(x))return;const Z=d+u[0].length+
p.length;n.push({start:Z,end:Z+x.length,rule:"kubeconfig"})});return n}const Vt=/[+-]?[ \t]*(?:#[ \t]*)?(?:[^\s:]{0,300}pgpass(?!word)[^\s:]{0,30}:(?:\d+:)?|\d{1,6}:(?=[A-Za-z*/]))?/iy;
const rt=/pgpass(?!word)/i;const ot=/:(?:\*|[1-9]\d{0,4}):(?=[A-Za-z_*\\])(?:\\.|[^\s"'`,:\\\u2192])+:(?=[A-Za-z_*\\])(?:\\.|[^\s"'`,:\\\u2192])+:(?=\S)/g;const on=/^(?:\*|[A-Za-z0-9][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)*|\/[A-Za-z0-9_./-]*|(?:[0-9A-Fa-f.]|\\:)+)$/;
const Wt=/^(?:\*|[A-Za-z_\\])/;const ln=/^[0-9A-Fa-f]{1,4}$/;const cn=/^(?:trace|debug|info|note|notice|warn|warning|error|fatal|critical)$/i;const dn=/\.(?:[cm]?[jt]sx?|py|rb|go|rs|java|kt|swift|php|c|cc|cpp|cs|h|hpp|sh|sql|css|scss|html?|vue|svelte|xml|ya?ml|json|jsonl|toml|ini|cfg|conf|env|lock|tf|md|mdx|txt|log|out|csv|tsv)$/i;
function Yt(t,e,n,s){const i=[];let a=e;for(let f=e;i.length<4;f+=1){const g=t[f];if(f>=n||/[\s"'`,\u2192]/.test(g))return null;if(g===":"){i.push(t.slice(a,f));
a=f+1}else if(g==="\\")f+=1}const[c,o,d,h]=i;if(!on.test(c)||!/^(?:\*|[1-9]\d{0,4})$/.test(o)||!Wt.test(d)||!Wt.test(h))return null;const l=t.slice(a,n).trimEnd();
if(/^\s/.test(l)||v(l)||cn.test(d)||dn.test(c)||/^(?:\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2})/.test(l))return null;const r=c==="*"||c==="localhost"||/[.\\/]/.test(c);const u=/^(?:543\d|6432)$/.
test(o)||o==="*"&&(r||!et(l));if(s!==null)return u||r||s==="line"?{start:a,end:a+l.length,rule:"pgpass"}:null;if(/\d/.test(c)&&[c,d,h,l.split(":",1)[0]].every(f=>ln.
test(f)))return null;if(!u||l.length<4||/\s/.test(l)||/^[A-Z]{3,}$/.test(d)||/^[A-Z]{3,}$/.test(h))return null;return{start:a,end:a+l.length,rule:"pgpass"}}function fn(t,e){
const n=[];let s;const i=new RegExp(ot.source,ot.flags);for(let a=i.exec(t);a!==null;a=i.exec(t)){const{line:{from:c,to:o},next:d}=j(t,t.lastIndexOf("\n",a.index)+
1,e());i.lastIndex=d===-1?t.length:d;if(s===void 0)s=rt.test(t)?"text":null;Vt.lastIndex=c;const h=Vt.exec(t)?.[0]??"";const l=Yt(t,Math.min(o,c+h.length),o,rt.
test(h)?"line":s);if(l!==null)n.push(l);else if(s!==null&&rt.test(t.slice(c,o))){for(const r of t.slice(c,o).matchAll(/(["'])(.*?)\1|[^\s"']+/g)){let u=c+r.index+
(r[1]===void 0?0:1);const f=r[2]??r[0];const g=r[2]===void 0?f.search(Mt):-1;for(const A of(g===-1?f:f.slice(0,g)).split("\\n")){const p=Yt(t,u,u+A.length,"line");
if(p!==null)n.push(p);u+=A.length+2}}}}return n}const lt=/(?:(?<![A-Za-z0-9_.$-])|(?<=\\n)|(?<=(?:^|\n)-))(?:machine|default)(?=\s|\\n)/g;const Ut=/password[\s\\]/;
const hn=/(?:machine|default)(?:\s|\\n)/;const Bt=/(?:machine|default|macdef|login|user|account|port|password)(?=\s|\\n|["'`]|$)/y;const un=/(?:^|\n)(?:[ \t]*\d+(?:\u2192|\t))?[+-]?[ \t]*(?:#[ \t]*)?$/;
const gn=16;const An=1e3;function pn(t,e){const n=[];const s=new RegExp(lt.source,lt.flags);let i="";const a=r=>i!==""&&t[r]==="\\"&&t[r+1]==="n";const c=r=>t[r]===
">"&&t.slice(r,r+80).search(Mt)===0;const o=(r,u)=>{let f=false;let g=u?gn:0;for(let A=r;;){const p=t[A];if(p==="\n"){f=true;A=$t(t,A+1,e)}else if(p===" "||p===
"	"||p==="\r")A+=1;else if(a(A)){f=true;A+=2}else if(p==="#"&&A>r&&g>0){g-=1;const _=t.slice(A,A+An);const T=_.indexOf("\n");if(T===-1&&A+_.length<t.length)return{
at:A,line:f};A+=T===-1?_.length:T}else return{at:A,line:f}}};const d=r=>{if(t[r]==='"'&&!i.includes('"')){let f=r+1;while(f<t.length&&t[f]!=='"'&&t[f]!=="\n")f+=
t[f]==="\\"?2:1;if(t[f]==='"')return{start:r+1,end:f,next:f+1}}let u=r;while(u<t.length&&!/\s/.test(t[u])&&!i.includes(t[u])&&!a(u)&&!(i===""&&c(u)))u+=t[u]==="\
\\"&&!/[\r\n]/.test(t[u+1]??"\n")?2:1;return{start:r,end:u,next:u}};const h=r=>{Bt.lastIndex=r;return Bt.exec(t)?.[0]};let l=-1;for(let r=s.exec(t);r!==null;r=s.
exec(t)){const u=t[r.index-1]??"\n";i=/["'`]/.test(u)?u:t.slice(r.index-2,r.index)==="\\n"?"\"'`":"";const f=i!==""||r.index===l||un.test(t.slice(Math.max(0,r.index-
100),r.index));let g=r.index+r[0].length;const A=l;let p=false;let _=false;let T=true;if(r[0]==="machine"){const E=d(o(g,false).at);if(E.end===E.start)continue;
g=E.next;_=/[^.]\.[^.]|^localhost$/.test(t.slice(E.start,E.end));p=_}else if(!f)continue;const x=[];let Z=false;for(;;){const E=o(g,true);const m=E.at>g?h(E.at):
void 0;if(m===void 0||/^(?:machine|default|macdef)$/.test(m)){Z=m!==void 0||E.line||E.at>=t.length||i.includes(t[E.at])||/[>|&;)]/.test(t[E.at]);if(m!==void 0)l=
f?E.at:-1;break}T&&=E.line;const R=o(E.at+m.length,false);const N=d(R.at);if(N.end===N.start||R.line&&/^(?:machine|default)$/.test(h(R.at)??"")){Z=true;break}g=
N.next;const O=t.slice(N.start,N.end);if(m==="login")p=true;const ae=et(D(O).replace(/[?!]{1,3}$/,""));if(m==="password"&&!v(O)&&(!ae||f&&(_||r[0]==="machine"&&
T||r.index===A)))x.push({start:N.start,end:N.end,rule:"netrc"})}if(p&&Z)P(n,x);s.lastIndex=Math.max(s.lastIndex,g)}return n}const Ht=new RegExp([at,ot,Ut,/client-key-data/,
Dt].map(t=>t.source).join("|"));const _n={kind:"env",regex:lt,findMatches:(t,e)=>{if(e?.decoded!==true)return t.includes("client-key-data")?Gt(t):[];if(!Ht.test(
t))return[];const n=t.includes("client-key-data");let s;const i=()=>s??=He.test(t);const a=[en(t,i),fn(t,i)];if(n)a.push(Gt(t));if(n&&an.test(t)||t.includes("to\
ken")&&Dt.test(t))a.push(rn(t,Fe(t,i())));if(Ut.test(t)&&hn.test(t))a.push(pn(t,i()));return y(...a).flatMap(c=>{const o=Ye(t,c.start,c.end);return o===null?[]:
[{...c,end:o}]})},cue:Ht,jsonInsideString:true};const xn=new Set(["redis-cli","valkey-cli","keydb-cli"]);const En=new Set(["mysql","mysqldump","mysqladmin","mar\
iadb","mariadb-dump"]);const ct=/(?:(?<![A-Za-z0-9_.-])|(?<=\\[nrt]))(?:(?:(?:redis|valkey|keydb)-cli|mysqldump|mysqladmin|mysql|mariadb-dump|mariadb|sshpass|curl|docker|podman)(?:\.[Ee][Xx][Ee])?|--passw(?:or)?d)(?![A-Za-z0-9_.-])/g;
const K=(t,e)=>C(t,e,n=>n===92);const Ft=t=>t===10||t===13||t===59||t===124||t===38||t===41||t===96;function jt(t,e,n){const s=t.charCodeAt(e);if(s===39)return{
open:1,kind:"'",r:-1};if(s===34)return n?null:{open:1,kind:'"',r:0};if(s!==92)return null;const i=K(t,e);return t.charCodeAt(e+i)===34&&(!n||i%2===1)?{open:i+1,
kind:'"',r:i}:null}function vt(t,e,n,s){const i=e+s.open;let a=i;while(a<t.length){const o=t.charCodeAt(a);if(o===10||o===13)break;if(o===92){const d=K(t,a);const h=t.
charCodeAt(a+d);if(h===34){if(n&&d%2===0){a+=d;break}if(s.kind==='"'&&(d===s.r||s.r===0&&d%2===0))return{inner:i,innerEnd:s.r===0?a+d:a,end:a+d+1};a+=d+1;continue}
if(n&&(h===110||h===114))break;a+=s.kind==="'"&&!n?d:d+d%2;continue}if(o===34){if(n)break;if(s.r===0)return{inner:i,innerEnd:a,end:a+1}}else if(o===39&&s.kind===
"'")return{inner:i,innerEnd:a,end:a+1};a+=1}const c=Math.min(a,t.length);return{inner:i,innerEnd:c,end:c}}function qt(t,e,n){let s=e;while(s<t.length){const i=t.
charCodeAt(s);if(i===32||i===9||i===39||i===34||i===60||i===62||Ft(i))break;if(i===92){const a=K(t,s);const c=t.charCodeAt(s+a);if(c===34)break;if(n){if(c===116||
c===110||c===114)break;if(a%2===0&&(c===32||c===9)){s+=a+1;continue}}else if(a%2===1&&(c===10||c===13))break;s+=a+a%2;continue}s+=1}return Math.min(s,t.length)}
function mn(t,e,n){let s=e;while(s<t.length){const i=jt(t,s,n);if(i!==null){s=vt(t,s,n,i).end;continue}const a=qt(t,s,n);if(a===s)break;s=a}return s}function kn(t,e,n){
for(;;){const s=t.charCodeAt(e);if(s===32||s===9){e+=1;continue}if(s===92){const i=K(t,e);const a=t.charCodeAt(e+i);if(n&&a===116){e+=i+1;continue}if(!n&&i===1&&
(a===10||a===13&&t.charCodeAt(e+2)===10)){e+=a===10?2:3;const c=e+C(t,e,d=>d===32||d===9);const o=c+C(t,c,d=>d>=48&&d<=57);if(o>c&&t.charCodeAt(o)===8594)e=o+1;
continue}}return e}}function Tn(t,e,n){if(e>=t.length)return true;const s=t.charCodeAt(e);if(Ft(s))return true;if(!n)return false;if(s===34)return true;if(s!==92)
return false;const i=t.charCodeAt(e+K(t,e));return i===110||i===114}function Rn(t,e){let n=e;while(n<t.length&&t.charCodeAt(n)>=48&&t.charCodeAt(n)<=57)n+=1;const s=t.
charCodeAt(n);return s===60||s===62}const Zn=/^\$(?:[A-Za-z_][A-Za-z0-9_]*|\{[A-Za-z_][A-Za-z0-9_]*\})$/;function dt(t,e){if(e==="'")return false;return Zn.test(
t)||t.startsWith("$(")&&(e==="bare"||t.endsWith(")"))}const zn=/^[\s,:[\]{}]+$/;const Nn=/^(?:\d{1,3}(?:\.\d{1,3}){3}:)?\d{1,5}:\d{1,5}(?:\/(?:tcp|udp))?$/;function M(t,e,n,s){
if(Rn(t,e))return false;const i=jt(t,e,n);let a=e;let c;if(i!==null){const d=vt(t,e,n,i);a=d.inner;c=d.innerEnd}else{c=qt(t,e,n)}if(c<=a)return false;const o=t.
slice(a,c);if(I(o)||dt(o,i===null?"bare":i.kind))return false;if(i!==null&&zn.test(o))return false;s.push({start:a,end:c,rule:"cli_password"});return true}function ft(t,e,n,s){
if(!M(t,e,n,s))return false;const i=s.pop();const a=t.slice(i.start,i.end);const c=i.start+a.indexOf(":");if(c<i.start||c>=i.end-1)return false;const o=t.slice(
c+1,i.end);if(I(o)||dt(o,"bare"))return false;s.push({start:c+1,end:i.end,rule:"cli_password"});return true}function Cn(t){const e=t.slice(Math.max(t.lastIndexOf(
"/"),t.lastIndexOf("\\"))+1);return e.length>4&&e.slice(-4).toLowerCase()===".exe"?e.slice(0,-4):e}function wn(t,e,n,s){let i=false;let a=false;let c=false;let o="\
off";let d="off";let h=null;let l=e;for(;;){l=kn(t,l,n);if(Tn(t,l,n))return l;const r=mn(t,l,n);if(r===l)return l;const u=h;h=null;if(u==="userinfo"){ft(t,l,n,s);
l=r;continue}if(u!==null&&(u!=="no_dash"||t.charCodeAt(l)!==45)&&M(t,l,n,s)){if(u==="sshpass")d="off";l=r;continue}const f=t.slice(l,r);if(d==="option_argument"){
d="options";l=r;continue}if(d==="options"&&f.charCodeAt(0)!==45)d="off";const g=Cn(f);if(xn.has(g))i=true;else if(En.has(g))a=true;else if(g==="curl")c=true;else if(g===
"docker"||g==="podman")o="word";else if(o==="word"&&f==="login")o="login";else if(c&&(f==="-u"||f==="--user"))h="userinfo";else if(c&&f.startsWith("--user="))ft(
t,l+7,n,s);else if(c&&f.length>2&&f.startsWith("-u"))ft(t,l+2,n,s);else if(o==="login"&&f==="-p")h="any";else if(g==="sshpass")d="options";else if(f==="--passwo\
rd"||f==="--passwd")h="no_dash";else if(f.startsWith("--password=")||f.startsWith("--passwd="))M(t,l+f.indexOf("=")+1,n,s);else if(i&&(f==="-a"||f==="--pass"))h=
"any";else if(i&&(f.startsWith("-a=")||f.startsWith("--pass=")))M(t,l+f.indexOf("=")+1,n,s);else if(d==="options"&&f==="-p")h="sshpass";else if(d==="options"&&f.
length>2&&f.startsWith("-p")){M(t,l+2,n,s);d="off"}else if(d==="options"&&(f==="-f"||f==="-d"||f==="-P"))d="option_argument";else if(a&&f.length>2&&f.startsWith(
"-p")&&!Nn.test(f.slice(2)))M(t,l+2,n,s);l=r}}function In(t,e){const n=e?.json===true;const s=[];const i=new RegExp(ct.source,ct.flags);for(let a=i.exec(t);a!==
null;a=i.exec(t)){i.lastIndex=Math.max(wn(t,a.index,n,s),a.index+a[0].length)}return s}const Sn={kind:"env",regex:ct,findMatches:In,cue:/(?:redis|valkey|keydb)-cli|mysql|mariadb|sshpass|curl|docker|podman|--passw(?:or)?d/,
jsonInsideString:true};const ht=10;const G="eyJ";const Xt=t=>t>=48&&t<=57||t>=65&&t<=90||t>=97&&t<=122||t===45||t===95;function Jt(t,e){let n=e;while(n<t.length&&
Xt(t.charCodeAt(n)))n+=1;return n}function yn(t){const e=[];let n=0;for(let s=t.indexOf(`.${G}`);s!==-1;s=t.indexOf(`.${G}`,s+1)){let i=s;while(i>n&&Xt(t.charCodeAt(
i-1)))i-=1;const a=t.indexOf(G,i);if(s-(a+G.length)<ht)continue;const c=Jt(t,s+1);if(c-(s+1+G.length)<ht||t[c]!==".")continue;const o=Jt(t,c+1);if(o-(c+1)<ht)continue;
e.push({start:a,end:o});n=o}return e}const On={kind:"jwt",regex:/eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,findMatches:yn,cue:/\.eyJ/};
const bn={kind:"aws_key",regex:/AKIA[0-9A-Z]{16}/g};const Pn={kind:"aws_key",regex:/(?<![A-Za-z0-9])ASIA[0-9A-Z]{16}(?![A-Za-z0-9])/g};const $n={kind:"aws_secre\
t",regex:/(?<![A-Za-z0-9/+])[A-Za-z0-9/+]{40}(?![A-Za-z0-9/+])/g,filter:(t,e)=>{const n=Math.max(0,e.index-200);const s=Math.min(t.length,e.index+e[0].length+200);
const i=t.slice(n,s);return/aws_secret_access_key|secretaccesskey/i.test(i)},jsonInsideString:true};function Qt(t,e){let n=0;for(let s=e-1;s>=0&&t.charCodeAt(s)===
92;s-=1)n+=1;return n%2===1}function Ts(t,e){if(e.start>0&&Qt(t,e.start))return false;for(let n=e.start;n<e.end;n+=1)if(t.charCodeAt(n)===34&&!Qt(t,n))return false;
return true}function S(t){let e=-2;return n=>{if(e===-1||e>=n)return e;e=t(n);return e}}function te(t,e){for(let n=t.indexOf('"',e);n!==-1;n=t.indexOf('"',n+1)){
let s=n;while(s>0&&t[s-1]==="\\")s-=1;if((n-s)%2!==0)continue;let i=n+1;while(i<t.length&&" 	\r\n".includes(t[i]))i+=1;if(i===t.length||",:]}".includes(t[i]))return n}
return-1}const V=String.raw`(?:\s|\\{1,8}[nrt])`;const ut=/-----BEGIN [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----/g;const ee=/-----END [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----/g;
const ne=new RegExp(`${V}{0,32}(?:(?:Proc-Type|DEK-Info|Version|Comment|Hash|Charset|MessageID):|[A-Za-z0-9+/=]{32})`,"y");function Mn(t){const e=new RegExp(ut.
source,ut.flags);const n=new RegExp(ee.source,ee.flags);const s=new RegExp(ne.source,ne.flags);const i=S(o=>{n.lastIndex=o;return n.exec(t)?.index??-1});const a=S(
o=>te(t,o));const c=[];for(let o=e.exec(t);o!==null;o=e.exec(t)){const d=o.index+o[0].length;const h=a(d);const l=h===-1?t.length:h;const r=i(d);if(r!==-1&&r<l){
e.lastIndex=t.indexOf("-----",r+5)+5;c.push({start:o.index,end:e.lastIndex});continue}s.lastIndex=d;if(s.test(t)){e.lastIndex=l;c.push({start:o.index,end:l})}}return c}
const Ln={kind:"private_key",regex:ut,findMatches:Mn,cue:/-----BEGIN [A-Z0-9 ]{0,40}PRIVATE KEY/};const gt=new RegExp(String.raw`(?<=")private_key\\{0,8}"${V}{0,16}:${V}{0,16}\\{0,8}"-----BEGIN PRIVATE KEY-----`,
"g");const Dn=new RegExp(String.raw`(?<=")type\\{0,8}"${V}{0,16}:${V}{0,16}\\{0,8}"service_account\\{0,8}"`,"g");const Kn="-----END PRIVATE KEY-----";const Gn=4096;
function Vn(t,e){if(!t.includes("service_account")||!t.includes("private_key"))return[];const n=[...t.matchAll(Dn)].map(r=>r.index);const s=new RegExp(gt.source,
gt.flags);const i=S(r=>t.indexOf(Kn,r));const a=S(r=>t.indexOf("}",r));const c=S(r=>te(t,r));const o=[];let d=-1;let h=t.indexOf("{");let l=0;for(let r=s.exec(t);r!==
null;r=s.exec(t)){while(h!==-1&&h<r.index){d=h;h=t.indexOf("{",d+1)}if(d<(o.at(-1)?.end??0))continue;const u=r.index+r[0].length;const f=t.indexOf('"',u);const g=i(
u);if(g===-1||g>f)continue;const A=a(f);if(A===-1||A-f>Gn)continue;while(l<n.length&&n[l]<d)l+=1;if(l===n.length||n[l]>A)continue;if(r[0].includes("\\")){const _=c(
d);if(_!==-1&&_<A)continue}const p=e?.json===true&&!r[0].includes("\\")&&/^$|[:,[]$/.test(t.slice(0,d).trimEnd().slice(-1));o.push({start:d,end:A+1,...p?{replacement:'\
"[REDACTED:gcp_key]"'}:{}})}return o}const Wn={kind:"gcp_key",regex:gt,findMatches:Vn,cue:/-----BEGIN PRIVATE KEY-----/};const Yn={kind:"azure_key",regex:/(?<![A-Za-z0-9+/])[A-Za-z0-9+/]{86}==(?![A-Za-z0-9+/=])/g,
filter:(t,e)=>{const n=Math.max(0,e.index-200);const s=Math.min(t.length,e.index+e[0].length+200);const i=t.slice(n,s);return/azure|storage|account[\s_-]?key/i.
test(i)}};const Un={kind:"azure_conn",regex:/AccountKey=[A-Za-z0-9+/=]{20,}/g,findMatches:t=>k(t,/AccountKey=/g,e=>z(e)||e===43||e===47||e===61,20),cue:/AccountKey=[A-Za-z0-9+/=]{20}/};
const Bn={kind:"stripe",regex:/\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{24,}\b/g,findMatches:t=>k(t,/\b(?:sk|rk|pk)_(?:live|test)_/g,z,24,e=>e>=t.length||!Y(t.charCodeAt(
e))),cue:/\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{24}/};const Hn={kind:"github_pat",regex:/\bgh[pousr]_[A-Za-z0-9_]{36,}\b/g,findMatches:t=>k(t,/\bgh[pousr]_/g,
Y,36),cue:/\bgh[pousr]_[A-Za-z0-9_]{36}/};const Fn={kind:"vcik",regex:/(?<![A-Za-z0-9_-])vcik_[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/g};const jn={kind:"vcrb",regex:/vcrb_[A-Za-z0-9_-]{43,}/g};
const w=t=>z(t)||t===45||t===95;const W=t=>z(t)||t===43||t===47||t===61;const se=t=>e=>e>=t.length||!Y(t.charCodeAt(e));const vn=t=>e=>e>=t.length||!w(t.charCodeAt(
e));function ie(t){const e=t.flatMap((n,s)=>n.map(i=>({s:i,i:s})));return e.sort((n,s)=>n.s.start-s.s.start||n.i-s.i).map(({s:n})=>n)}function y(...t){const e=[];
for(const n of ie(t)){const s=e[e.length-1];if(s===void 0||n.start>=s.end)e.push(n);else if(n.end>s.end)e[e.length-1]={...s,end:n.end}}return e}const qn={kind:"\
anthropic",regex:/sk-ant-(?:api|oat|admin)\d{2}-[A-Za-z0-9_-]{20,}/g,findMatches:t=>k(t,/sk-ant-(?:api|oat|admin)\d{2}-/g,w,20),cue:/sk-ant-(?:api|oat|admin)\d{2}-[A-Za-z0-9_-]{20}/};
const Xn={kind:"openai",regex:/(?<![A-Za-z0-9_-])sk-(?:(?:proj|svcacct|admin|None)-[A-Za-z0-9_-]{20,}|[A-Za-z0-9]{32,}(?![A-Za-z0-9_-]))/g,findMatches:t=>y(k(t,
/(?<![A-Za-z0-9_-])sk-(?:proj|svcacct|admin|None)-/g,w,20),k(t,/(?<![A-Za-z0-9_-])sk-/g,z,32,vn(t))),cue:/sk-(?:proj|svcacct|admin|None)-[A-Za-z0-9_-]{20}|sk-[A-Za-z0-9]{32}/};
const Jn={kind:"github_pat",regex:/\bgithub_pat_[A-Za-z0-9_]{22,}/g,findMatches:t=>k(t,/\bgithub_pat_/g,Y,22),cue:/\bgithub_pat_[A-Za-z0-9_]{22}/};const Qn={kind:"\
stripe",regex:/(?<![A-Za-z0-9_])whsec_[A-Za-z0-9+/=]{24,}/g,findMatches:t=>k(t,/(?<![A-Za-z0-9_])whsec_/g,W,24),cue:/whsec_[A-Za-z0-9+/=]{24}/};const ts={kind:"\
slack",regex:/(?<![A-Za-z0-9_-])(?:xox[abeprs](?:\.xox[bp])?|xapp)-[A-Za-z0-9-]{10,}|(?<=hooks\.slack\.com\/(?:services|workflows|triggers)\/)[A-Za-z0-9+/_-]{20,}/g,
findMatches:t=>y(k(t,/(?<![A-Za-z0-9_-])(?:xox[abeprs](?:\.xox[bp])?|xapp)-/g,e=>z(e)||e===45,10),k(t,/hooks\.slack\.com\/(?:services|workflows|triggers)\//g,e=>w(
e)||e===43||e===47,20,void 0,"run")),cue:/(?:xox[abeprs](?:\.xox[bp])?|xapp)-[A-Za-z0-9-]{10}|hooks\.slack\.com\/(?:services|workflows|triggers)\/[A-Za-z0-9+/_-]{20}/};
const es={kind:"google_api",regex:/(?<![A-Za-z0-9_-])(?:AIza[A-Za-z0-9_-]{35,}|ya29\.[A-Za-z0-9_.-]{20,}|GOCSPX-[A-Za-z0-9_-]{20,})/g,findMatches:t=>y(k(t,/(?<![A-Za-z0-9_-])AIza/g,
w,35),k(t,/(?<![A-Za-z0-9_-])ya29\./g,e=>w(e)||e===46,20),k(t,/(?<![A-Za-z0-9_-])GOCSPX-/g,w,20)),cue:/AIza[A-Za-z0-9_-]{35}|ya29\.[A-Za-z0-9_.-]{20}|GOCSPX-[A-Za-z0-9_-]{20}/};
const ns={kind:"npm",regex:/(?<![A-Za-z0-9_])npm_[A-Za-z0-9]{36,}(?![A-Za-z0-9_])/g,findMatches:t=>k(t,/(?<![A-Za-z0-9_])npm_/g,z,36,se(t)),cue:/npm_[A-Za-z0-9]{36}/};
const ss=/(?<![A-Za-z0-9_-])gl(?:pat|dt|ft|rt|soat|ffct|cbt|agent|oas|ptt|imt)-/g;const is={kind:"gitlab",regex:/(?<![A-Za-z0-9_-])gl(?:pat|dt|ft|rt|soat|ffct|cbt|agent|oas|ptt|imt)-[A-Za-z0-9_.-]{20,}/g,
findMatches:t=>k(t,ss,e=>w(e)||e===46,20),cue:/gl(?:pat|dt|ft|rt|soat|ffct|cbt|agent|oas|ptt|imt)-[A-Za-z0-9_.-]{20}/};const as={kind:"huggingface",regex:/(?<![A-Za-z0-9_])(?:hf|api_org)_[A-Za-z0-9]{30,}(?![A-Za-z0-9_])/g,
findMatches:t=>k(t,/(?<![A-Za-z0-9_])(?:hf|api_org)_/g,z,30,se(t)),cue:/(?:hf|api_org)_[A-Za-z0-9]{30}/};const rs={kind:"sendgrid",regex:/(?<![A-Za-z0-9_.-])SG\.[A-Za-z0-9_-]+\.[A-Za-z0-9_.-]+/g,
findMatches:t=>k(t,/(?<![A-Za-z0-9_.-])SG\./g,e=>w(e)||e===46,50).filter(e=>{const n=t.indexOf(".",e.start+3);return n!==-1&&n<e.end}),cue:/SG\.[A-Za-z0-9_.-]{50}/};
const os={kind:"fly",regex:/\bFlyV1[ \t]+[A-Za-z0-9+/=_,]*[A-Za-z0-9+/=_]|(?<![A-Za-z0-9_])(?:fm1[ar]|fm2|fo1)_[A-Za-z0-9+/=_-]{32,}/g,findMatches:t=>y(k(t,/\bFlyV1[ \t]+/g,
e=>W(e)||e===95||e===44,32).map(e=>{let n=e.end;while(n>e.start&&t.charCodeAt(n-1)===44)n-=1;return{start:e.start,end:n}}),k(t,/(?<![A-Za-z0-9_])(?:fm1[ar]|fm2|fo1)_/g,
e=>W(e)||e===95||e===45,32)),cue:/FlyV1[ \t]+[A-Za-z0-9+/=_,]{32}|(?:fm1[ar]|fm2|fo1)_[A-Za-z0-9+/=_-]{32}/};const At=t=>(e,n)=>n?.json===true?[]:t(e);const ls={
kind:"pypi",regex:/(?<![A-Za-z0-9_-])pypi-AgE[A-Za-z0-9_-]{20,}/g,findMatches:At(t=>k(t,/(?<![A-Za-z0-9_-])pypi-AgE/g,w,20)),cue:/pypi-AgE[A-Za-z0-9_-]{20}/};const cs={
kind:"vault",regex:/(?<![A-Za-z0-9_.-])hv[sbr]\.[A-Za-z0-9_-]{20,}/g,findMatches:At(t=>k(t,/(?<![A-Za-z0-9_.-])hv[sbr]\./g,w,20)),cue:/hv[sbr]\.[A-Za-z0-9_-]{20}/};
const pt=".atlasv1.";function ds(t){const e=[];for(let n=t.indexOf(pt);n!==-1;n=t.indexOf(pt,n+1)){const s=n+pt.length;const i=s+C(t,s,w);if(i-s<40)continue;let a=n;
while(n-a<=25&&z(t.charCodeAt(a-1)))a-=1;if(t[a-1]==="\\")a+=/^(?:u[0-9a-fA-F]{4}|[bfnrt]|)/.exec(t.slice(a,a+5))[0].length;if(n-a>=10&&n-a<=20)e.push({start:a,
end:i})}return e}const fs={kind:"terraform",regex:/(?<![A-Za-z0-9])[A-Za-z0-9]{10,20}\.atlasv1\.[A-Za-z0-9_-]{40,}/g,findMatches:At(ds),cue:/\.atlasv1\.[A-Za-z0-9_-]{40}/};
const hs={kind:"bearer",regex:/\bbearer[ \t]+([A-Za-z0-9\-._~+/]{16,}=*)/gi,findMatches:us,cue:/bearer/i};function us(t){const e=[];const n=/\bbearer/gi;const s=a=>a===
32||a===9;const i=a=>z(a)||a===45||a===46||a===95||a===126||a===43||a===47;for(let a=n.exec(t);a!==null;a=n.exec(t)){const c=C(t,a.index+a[0].length,s);const o=a.
index+a[0].length+c;H.lastIndex=o;const d=c>0&&t[o]==="["?H.exec(t):null;if(d!==null){const r=o+d[0].length;const u=r+C(t,r,f=>i(f)||f===61);if(/[A-Za-z0-9]/.test(
t.slice(r,u)))e.push({start:r,end:u,rule:"tail",replacement:""});continue}const h=C(t,o,i);if(c===0||h<16)continue;const l=o+h+C(t,o+h,r=>r===61);e.push({start:o,
end:l});n.lastIndex=l}return e}function gs(t){let e=0;let n=false;for(let s=t.length-1;s>=0;s--){let i=t.charCodeAt(s)-48;if(i<0||i>9)return false;if(n){i*=2;if(i>
9)i-=9}e+=i;n=!n}return e%10===0}const As=new Set(["4242424242424242","4000056655665556","4111111111111111","4012888888881881","5555555555554444","5200828282828\
210","5105105105105100","2223003122003222","378282246310005","371449635398431","378734493671000","6011111111111117","6011000990139424","6011981111111113","35660\
02020360505","30569309025904","38520000023237"]);const q=/(?<![0-9-])[0-9](?:[ -]?[0-9]){12,18}(?![0-9-])/g;function ps(t){const e=t.replace(/[ -]/g,"");if(e.length<
13||e.length>19)return false;if(!gs(e))return false;if(As.has(e))return false;return true}function _s(t,e){const n=new RegExp(q.source,q.flags);const s=e?.json===
true;const i=[];let a=0;let c=false;let o;while((o=n.exec(t))!==null){if(!ps(o[0]))continue;if(s){for(;a<o.index;a+=1){const d=t.charCodeAt(a);if(d===92&&c)a+=1;else if(d===
34)c=!c}if(!c&&o[0].length===o[0].replace(/[ -]/g,"").length&&(o.index===0||":,[ 	\n\r.eE+".includes(t[o.index-1])))continue}i.push({start:o.index,end:o.index+o[0].
length})}return i}const xs={kind:"credit_card",regex:q,findMatches:_s,cue:new RegExp(q.source)};const Es={kind:"ssn",regex:/(?<!\d)(\d{3})-(\d{2})-(\d{4})(?!\d)/g,
filter:(t,e)=>{const n=e[1];const s=e[2];const i=e[3];if(n==="000"||n==="666")return false;if(Number(n)>=900)return false;if(s==="00")return false;if(i==="0000")
return false;return true}};const Rs=Object.freeze([Bn,Qn,Hn,Jn,Fn,jn,qn,Xn,ts,es,ns,is,as,rs,os,bn,Pn,On,hs,Wn,Ln,xt,st,Sn,Be,$n,Yn,Un,ls,cs,fs,_n,xs,Es]);const ms=Object.
freeze(["env","jwt","aws_key","aws_secret","gcp_key","private_key","azure_key","azure_conn","stripe","github_pat","vcik","vcrb","bearer","anthropic","openai","s\
lack","google_api","npm","gitlab","huggingface","sendgrid","fly","pypi","vault","terraform"]);const ks=Object.freeze(["credit_card","ssn"]);const Zs=Object.freeze(
[...ms,...ks]);export{qn as ANTHROPIC_PATTERN,bn as AWS_ACCESS_KEY_PATTERN,$n as AWS_SECRET_KEY_PATTERN,Pn as AWS_STS_KEY_PATTERN,Un as AZURE_CONN_PATTERN,Yn as AZURE_KEY_PATTERN,
hs as BEARER_PATTERN,Rs as CANONICAL_PATTERNS,Sn as CLI_PASSWORD_PATTERN,_n as CREDENTIAL_FILE_PATTERN,xs as CREDIT_CARD_PATTERN,st as ENV_INLINE_PATTERN,xt as ENV_LINE_PATTERN,
os as FLY_PATTERN,Wn as GCP_KEY_PATTERN,Jn as GITHUB_FINE_GRAINED_PATTERN,Hn as GITHUB_PAT_PATTERN,is as GITLAB_PATTERN,es as GOOGLE_API_PATTERN,as as HUGGINGFACE_PATTERN,
On as JWT_PATTERN,Be as KEY_CONTEXT_PATTERN,ns as NPM_PATTERN,Xn as OPENAI_PATTERN,ks as PII_KINDS,Ln as PRIVATE_KEY_PATTERN,ls as PYPI_PATTERN,Zs as REDACTION_KINDS,
As as RESERVED_TEST_CARDS,ms as SECRET_KINDS,rs as SENDGRID_PATTERN,ts as SLACK_PATTERN,Es as SSN_PATTERN,Bn as STRIPE_PATTERN,Qn as STRIPE_WEBHOOK_PATTERN,fs as TERRAFORM_PATTERN,
cs as VAULT_PATTERN,Fn as VCIK_PATTERN,jn as VCRB_PATTERN,In as findCliPasswords,ze as findEnvInlineValues,Te as findEnvValues,It as findQuotedKeyValues,Ie as findUrlUserinfo,
Ts as insideOneJsonString,pe as isCodeValue,L as isPathShaped,tt as isRandomToken,gs as luhnValid,kt as normalizedName,b as redactsNamedValue,Q as secretNameArm};
