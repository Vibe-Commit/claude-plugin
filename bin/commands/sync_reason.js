import{COMMANDS as u,ERRORS as t,REJECTED as i,STATUS as m}from"../copy/index.js";import{envCredentialToken as d}from"../credential.js";import{authCommandFor as l}from"../install.js";
import{paint as n,wrap as p}from"../term.js";function E(e,o,a){if(o.kind==="rejected"){return p(m.pendingRejectedValue(Math.max(1,o.pendingRejected??0)),2).map(
r=>n(e.colour,"muted",r))}if(o.kind==="unauthorized"){if(d(e.env)!==null){return[n(e.colour,"muted",`  ${t.authFatal} ${i.fixLabelEnv}`),`    ${n(e.colour,"acce\
nt",u.unsetToken)}`]}const r=a??l(e.env,e.selfPath);return[n(e.colour,"muted",`  ${t.authFatal}`),`    ${n(e.colour,"accent",r)}`]}return null}export{E as stoppedSyncReason};
