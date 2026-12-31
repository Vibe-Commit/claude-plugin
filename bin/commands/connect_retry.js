import{AGENT_FLAG_NAMES as u}from"../copy/history_tools.js";import{COMMANDS as m}from"../copy/index.js";import{channelCommand as t}from"../install.js";function h(l,r,n,e){
const a=[...e.mode===void 0?[]:[`--${e.mode}`],...e.github!=null?["--github",e.github]:[],...e.signIn===true?["--sign-in"]:[],...e.device===true?["--device"]:[],
...e.noBackfill===true?["--no-backfill"]:[],...e.typed===true&&n.length===0?["--typed"]:[],...e.agents!=null?["--agents",e.agents.map(g=>u[g]).join(",")]:[],...e.
agentFlag!=null?[e.agentFlag]:[],...e.noColor===true?["--no-color"]:[]];return t(l,r,[m.connect,...n,...a].join(" "))}export{h as connectRetryCommand};
