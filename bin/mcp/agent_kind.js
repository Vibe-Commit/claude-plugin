const t=[["claudecode","claude_code"],["codex","codex_cli"],["cursor","cursor"],["antigravity","antigravity"],["visualstudiocode","vscode_copilot"],["vscode","v\
scode_copilot"],["windsurf","windsurf"],["cline","cline"],["continue","continue_dev"],["roo","roo_code"],["kiro","kiro"]];const c="unknown";function e(n){const o=n.
toLowerCase().replace(/[^a-z0-9]/g,"");if(o==="pi")return"pi";return t.find(([i])=>o.startsWith(i))?.[1]??c}function r(n,o){const i=typeof n==="string"?e(n):c;return i===
c&&o!==null?e(o):i}export{c as UNKNOWN_KIND,r as agentKind};
