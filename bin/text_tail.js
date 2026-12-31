function r(i,l){let n=i.length;while(n>0&&i[n-1]===l)n-=1;return n===i.length?i:i.slice(0,n)}function e(i,l){let n=0;while(n<i.length&&i[n]===l)n+=1;return r(i.
slice(n),l)}export{e as stripEnds,r as stripTrailing};
