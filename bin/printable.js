const n=[[173,173],[1536,1541],[1564,1564],[1757,1757],[1807,1807],[2274,2274],[6158,6158],[8203,8207],[8234,8238],[8288,8292],[8294,8303],[65279,65279],[65529,
65531],[69821,69821],[69837,69837],[78896,78911],[113824,113827],[119155,119162],[917505,917505],[917536,917631]];function c(x){for(const[o,e]of n)if(x>=o&&x<=e)
return true;return false}function r(x,o=false){let e="";for(const t of x){const f=t.codePointAt(0);if(f===9)e+=t;else if(f===10)e+=o?t:" ";else if(f<32||f===127||
f>=128&&f<=159||c(f))continue;else e+=t}return e}function i(x){return r(x)===x}export{i as isPrintableName,r as terminalSafe};
