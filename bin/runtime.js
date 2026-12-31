const o={major:22,minor:15,patch:0};const t=`${o.major}.${o.minor}`;function e(n){const r=/^(\d+)\.(\d+)\.(\d+)/.exec(n);if(!r)return null;return{major:Number(r[1]),
minor:Number(r[2]),patch:Number(r[3])}}function m(n){const r=e(n);if(r===null)return false;if(r.major!==o.major)return r.major>o.major;if(r.minor!==o.minor)return r.
minor>o.minor;return r.patch>=o.patch}export{o as NODE_FLOOR,t as NODE_FLOOR_TEXT,m as meetsNodeFloor,e as parseNodeVersion};
