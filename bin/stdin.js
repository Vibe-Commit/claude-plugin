function c(){return new Promise(t=>{let e="";process.stdin.setEncoding("utf8");process.stdin.on("data",s=>{e+=s});process.stdin.on("end",()=>t(e));process.stdin.
on("error",()=>t(""))})}async function d(t=5e3){const{fstatSync:e}=await import("node:fs");try{if(e(0).isCharacterDevice())return""}catch{return""}return await new Promise(
s=>{let r="";const n=()=>{clearTimeout(o);process.stdin.pause();process.stdin.unref?.();s(r)};const o=setTimeout(n,t);process.stdin.setEncoding("utf8");process.
stdin.on("data",i=>{clearTimeout(o);r+=i});process.stdin.on("end",n);process.stdin.on("error",n)})}export{d as readPiped,c as readStdin};
