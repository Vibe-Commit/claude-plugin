const r=6e4;const c=60*r;const g=24*c;function D(e,n){const t=n-e;if(t<r)return"just now";if(t<c)return i(Math.floor(t/r),"minute");if(t<g)return i(Math.floor(t/
c),"hour");return i(Math.floor(t/g),"day")}function i(e,n){return`${e} ${n}${e===1?"":"s"} ago`}const s=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","\
Oct","Nov","Dec"];function f(e,n){const t=new Date(e);const o=`${t.getUTCDate()} ${s[t.getUTCMonth()]}`;return t.getUTCFullYear()===new Date(n).getUTCFullYear()?
o:`${o} ${t.getUTCFullYear()}`}const p=(e,n)=>M(Math.ceil(e/r)*r,n);function M(e,n){const[t,o]=[new Date(e),new Date(n)];const a=[t.getHours(),t.getMinutes()].map(
u=>String(u).padStart(2,"0")).join(":");const l=u=>t.toDateString()===new Date(o.getFullYear(),o.getMonth(),o.getDate()+u).toDateString();return l(0)?a:l(1)?`${a}\
 tomorrow`:`${f(t.getTime()-t.getTimezoneOffset()*r,n)}, ${a}`}export{p as clockAfter,M as clockAt,D as relativeAge,f as shortDate};
