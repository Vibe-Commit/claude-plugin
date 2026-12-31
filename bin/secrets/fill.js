import{ANTHROPIC_PATTERN as G,AWS_ACCESS_KEY_PATTERN as N,AWS_STS_KEY_PATTERN as P,AZURE_CONN_PATTERN as D,BEARER_PATTERN as K,CREDIT_CARD_PATTERN as y,ENV_INLINE_PATTERN as x,
ENV_LINE_PATTERN as g,FLY_PATTERN as B,GCP_KEY_PATTERN as I,GITHUB_FINE_GRAINED_PATTERN as Z,GITHUB_PAT_PATTERN as L,GITLAB_PATTERN as k,GOOGLE_API_PATTERN as v,
HUGGINGFACE_PATTERN as V,JWT_PATTERN as a,NPM_PATTERN as p,OPENAI_PATTERN as Y,PRIVATE_KEY_PATTERN as C,PYPI_PATTERN as F,SENDGRID_PATTERN as z,SLACK_PATTERN as H,
SSN_PATTERN as M,STRIPE_PATTERN as U,STRIPE_WEBHOOK_PATTERN as w,TERRAFORM_PATTERN as W,VAULT_PATTERN as $,VCIK_PATTERN as J,VCRB_PATTERN as j}from"./patterns.js";
const X=new Map([[U,/^(?:sk|rk|pk)_(?:live|test)_/],[w,/^whsec_/],[L,/^gh[pousr]_/],[Z,/^github_pat_/],[J,/^vcik_/],[j,/^vcrb_/],[G,/^sk-ant-(?:api|oat|admin)\d{2}-/],
[Y,/^sk-(?:(?:proj|svcacct|admin|None)-)?/],[H,/^(?:xox[abeprs](?:\.xox[bp])?-|xapp-)/],[v,/^(?:AIza|ya29\.|GOCSPX-)/],[p,/^npm_/],[k,/^gl[a-z]{2,5}-/],[V,/^(?:hf|api_org)_/],
[z,/^SG\./],[B,/^(?:FlyV1[ \t]+|(?:fm1[ar]|fm2|fo1)_)/],[F,/^pypi-AgE/],[$,/^hv[sbr]\./],[N,/^AKIA/],[P,/^ASIA/],[a,/^eyJ/],[K,/^bearer[ \t]+/i],[D,/^AccountKey=/],
[g,/^[A-Z][A-Z0-9_]*=/],[x,/^(?:process\.env\.[A-Z][A-Z0-9_]*|os\.environ\[["'][A-Z][A-Z0-9_]*["']\])\s*=\s*/],[C,/^-----BEGIN [A-Z0-9 ]*-----(?:(?:\s|\\{1,8}[nrt]){0,32}(?:Proc-Type|DEK-Info|Version|Comment|Hash|Charset|MessageID):)?/]]);
const q=/-----END [A-Z0-9 ]{0,40}PRIVATE KEY(?: BLOCK)?-----$/;const S=/[A-Za-z0-9]/;const Q=/[!#-&(-/:-@[\]^_{-~]/;const m=/\\+(?:u[0-9a-fA-F]{4}|[^])?/y;const O=/\\+(["'`\s])?/y;
const ee=/(?<=")(?:type|service_account|private_key)(?=\\*")|-----(?:BEGIN|END) PRIVATE KEY-----/g;const te=/([:,[](?:\s|\\+[nrt])*)(-?[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|true|false|null)(?=(?:\s|\\+[nrt])*[,}\]])/g;
function ne(e){const t=e.replace(/[^0-9]/g,"").length;const n=Array.from({length:t},(o,i)=>i===0?4:9);let _=0;for(let o=t-2,i=true;o>=0;o-=1,i=!i){const A=i?n[o]*
2:n[o];_+=A>9?A-9:A}n[t-1]=(10-_%10)%10;let s=0;return e.replace(/[0-9]/g,()=>String(n[s++]))}function ie(e){const t=e.charCodeAt(0);if(t>=55296&&t<=56319)return"\
\uD83D";if(t>=56320&&t<=57343)return"\uDD12";return t<2048?"\xB7":"\u2022"}function se(e){const t=/^(\\+u)([0-9a-fA-F]{4})$/.exec(e);if(t===null)return e;const n=String.
fromCharCode(parseInt(t[2],16));if(/\s/.test(n)||n<"\x80"&&!S.test(n))return e;return`${t[1]}${n<"\x80"?"0078":"00b7"}`}const Ae=/\bbearer(?=[ \t]|$)/gi;const b=(e,t)=>[
...e.matchAll(te)].filter(n=>/[0-9]/.test(n[2])===t).map(n=>[n.index+n[1].length,n.index+n[0].length]);function oe(e,t,n){if(t===I){const i=[...e.matchAll(ee)].
map(A=>[A.index,A.index+A[0].length]);return[...i,...b(e,false)].sort((A,l)=>A[0]-l[0])}const _=n===void 0?X.get(t)?.exec(e)?.[0].length??0:0;const s=[[0,_]];if(t===
a)s.push([e.indexOf(".eyJ")+1,e.indexOf(".eyJ")+4]);if(t===W)s.push([e.indexOf(".atlasv1."),e.indexOf(".atlasv1.")+9]);if(n==="url_userinfo")s.push([e.indexOf("\
:"),e.indexOf(":")+1]);if(n==="cookie")for(const i of e.matchAll(/[=;]/g))s.push([i.index,i.index+1]);if(n!==void 0&&e.includes("[REDACTED:"))for(const i of e.matchAll(
/(?<=\[REDACTED:[a-z_]{1,20}\])[^A-Za-z0-9]/g))s.push([i.index,i.index+1]);const o=t===C?q.exec(e):null;if(o!==null&&o.index>=_)s.push([o.index,e.length]);if(/bearer/i.
test(e))for(const i of e.matchAll(Ae))s.push([i.index,i.index+i[0].length]);return s.sort((i,A)=>i[0]-A[0]||i[1]-A[1])}function Ee(e,t,n,_){if(t===y)return ne(e);
if(t===M)return"555-55-5555";const s=oe(e,t,n);const o=t===I?b(e,true):[];const i=t===N||t===P?"0Z":n==="cli_password"?"Zz0":"0Zz";const A=n!==void 0&&n!=="tail"||
t===g||t===x;const l=[];let u=0;for(let E=0,c=0,r=0;E<e.length;E+=1){while(c<s.length&&s[c][1]<=E)c+=1;while(r<o.length&&o[r][1]<=E)r+=1;const T=e[E];if(c<s.length&&
E>=s[c][0])l.push(T);else if(T==="\\"&&A&&_){O.lastIndex=E;const[f,R]=O.exec(e);const d=R===void 0?f.length:f.length-1;for(let h=0;h<d;h+=1)l.push(R===void 0?i[u++%
i.length]:T);E+=d-1}else if(T==="\\"){m.lastIndex=E;const f=m.exec(e)[0];l.push(se(f));E+=f.length-1}else if(r<o.length&&E>=o[r][0])l.push(/[0-9]/.test(T)?"1":T);else if(T>=
"\x80"&&!/\s/.test(T))l.push(ie(T));else if(S.test(T)||A&&Q.test(T)){l.push(i[u%i.length]);u+=1}else l.push(T)}return l.join("")}export{Ee as fill};
