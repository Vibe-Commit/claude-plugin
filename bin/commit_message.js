const i=/(?:(?:^|\s)-[a-zA-Z]*m ?|\s--message[= ])(?:\$?([\x22\x27]))?$|<<-?\s*\\?[\x22\x27]?\w+[\x22\x27]?[^\n]*(\n)\s*$/;const d=400;const x=100;function g(f,n){
if(n==="")return false;const t=f.replace(/[ \t]+/g," ");const l=[t,t.replace(/\\([\x22$\x60\\])/g,"$1"),t.replaceAll(`'\\''`,"'").replaceAll(`'"'"'`,"'")];return l.
some(r=>{for(let e=r.indexOf(n),c=x;e!==-1&&c>0;e=r.indexOf(n,e+1),c-=1){const a=i.exec(r.slice(Math.max(0,e-d),e));if(a===null)continue;const s=r.slice(e+n.length,
e+n.length+2);const[,o,u]=a;if(s===""||s.startsWith("\n")||s==="\\n")return true;if(u===void 0&&(o===void 0?/^[\s;&|)]/.test(s):s.startsWith(o)))return true}return false})}export{g as isMessageIn};
