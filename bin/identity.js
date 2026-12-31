import{createHash as r}from"node:crypto";function s(e){const t=e.VIBECOMMIT_TOKEN?.trim()??"";return t===""?"file":`env:${r("sha256").update(t).digest("hex")}`}
const a=e=>["PI_CODING_AGENT_DIR","PI_CODING_AGENT_SESSION_DIR"].flatMap(t=>(e[t]??"")===""?[]:[`${t}=${e[t]}`]);function I(e){const t=r("sha256");const o=s(e.env);
const n=o==="file"&&e.account!=null?[e.account]:[];for(const c of[e.url,o,e.env.CLAUDE_CONFIG_DIR??"",e.env.CODEX_HOME??"",...n,...a(e.env)]){t.update(`${Buffer.
byteLength(c)}:`);t.update(c)}return t.digest("hex")}export{s as credentialSourceOf,I as identityDigest};
