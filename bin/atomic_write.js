import{randomBytes as i}from"node:crypto";import{chmodSync as e,renameSync as m,unlinkSync as y,writeFileSync as p}from"node:fs";function f(t,o,c){const r=`${t}\
.${process.pid}.${i(4).toString("hex")}.tmp`;try{p(r,o,{mode:c,flag:"wx"});e(r,c);m(r,t)}catch(n){try{y(r)}catch{}throw n}}export{f as writeFileAtomic};
