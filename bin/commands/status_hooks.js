import{AGENT_HOOKS as i,COMMANDS as u,COMMIT_HOOK as h,STATUS as r}from"../copy/index.js";import{channelCommand as c,installChannel as g}from"../install.js";import{
piSessionsElsewhere as b}from"../agents/pi.js";import{agentHookVerdicts as m}from"../agent_install.js";import{terminalSafe as d}from"../printable.js";import{renderErrorBlock as k,
wrap as t}from"../term.js";const w={"claude-code":"Claude Code","codex-cli":"Codex CLI",cursor:"Cursor",antigravity:"Antigravity",pi:"Pi"};function U(e){const o=new Set(
m(e.home,e.env,e.selfPath).flatMap(n=>n.kind==="readable"&&n.ours!=="none"?[n.agentId]:[]));const l=o.has("pi")?b(e.home,e.env):null;return[...o.has("codex-cli")?
["",...t(i.codexTrust,2)]:[],...l===null?[]:["",...t(i.piElsewhere(d(l)),2)]]}function W(e){const o=[];const l=c(e.env,e.selfPath,u.connect);for(const n of m(e.
home,e.env,e.selfPath)){const s=w[n.agentId];if(n.kind==="refused"){o.push("",...k({kind:"warn",what:i.refusedWhat(s),why:[i.refusedWhy(d(n.path),d(n.why))],fixLabel:i.
refusedFixLabel,fixes:[i.refusedFix(d(n.path),l)]},e.colour))}else if(n.unwritable!==null){o.push("",...k({kind:"warn",what:i.unwritableWhat(s),why:[i.unwritableWhy(
d(n.path))],fixLabel:i.refusedFixLabel,fixes:[i.failedFix(l)]},e.colour))}}return o}function L(e){return e.kind==="checked"&&e.noCredential}function v(e){return[
"",...t(r.setupUnfinishedWhy,2),...t(r.setupUnfinishedFix(c(e.env,e.selfPath,u.connect)),2)]}function x(e,o){if(!L(o))return{};return{setup_unfinished:{reasons:[
"no_credential"],fix:c(e.env,e.selfPath,u.connect),needs_terminal:true}}}function A(e,o,l){const n=[];if(o.kind==="unknown"){n.push("",...t(r.setupUnknown(o.error),
2));return n}if(o.kind!=="checked"||!l)return n;const s=c(e.env,e.selfPath,u.connect);for(const a of o.agents){const f=a.kind==="absent"?r.agentNotSetUp:r.agentHooksNeedUpdate;
n.push("",...t(f(w[a.agentId],s),2))}if(o.noAgentHooks)n.push("",...t(r.noAgentHooks(s),2));const p=o.commitHooks.filter(a=>a.stale&&a.writable).length;if(p>0)n.
push("",...t(r.commitHooksStale(p,s),2));if(g(e.env,e.selfPath).kind!=="plugin"){for(const a of o.commitHooks){const f=a.state;if((f.kind==="off"||f.kind==="for\
eign")&&!a.writable){n.push("",...k({kind:"warn",what:h.failedWhat,why:[h.failedWhy(h.hooksDirUnwritable)],fixLabel:i.refusedFixLabel,fixes:[i.failedFix(s)]},e.
colour))}else if(f.kind==="off")n.push("",...t(r.commitHooksOff(s),2));else if(f.kind==="foreign")n.push("",...t(r.commitHooksForeign(s),2));else if(f.kind==="h\
ooks-path"){n.push("",...k({kind:"warn",what:h.hooksPathWhat,why:[h.hooksPathWhy(d(f.configured))],fixLabel:h.hooksPathFixLabel,fixes:[h.hooksPathFixUnset,h.hooksPathFixManual(
c(e.env,e.selfPath,u.postCommit))]},e.colour))}}}return n}export{W as agentConfigWarnLines,U as agentOwnWayLines,A as hookStateLines,L as setupUnfinished,x as setupUnfinishedJson,v as setupUnfinishedLines};
