import{emitJsonError as m}from"../json.js";import{ERRORS as i}from"../copy/index.js";import{LOCAL as o}from"../copy/local.js";import{channelCommand as a}from"../install.js";
import{faultFixes as u,packageFault as h}from"../local_package.js";import{modeAt as l}from"../mode.js";import{renderErrorBlock as d,tildePath as R,truncatePath as p}from"../term.js";
function s(e,r){if(r.length===0)return;e.write(`${r.join("\n")}
`)}function E(e,r){if(l(e.home)!=="local")return r;if(r.code==="NOT_SIGNED_IN")return{...r,what:o.recordsNothingWhat,why:[],fixLabel:o.recordLabel,fixes:[a(e.env,
e.selfPath,o.connectCommand)]};if(r.code!=="RECORD_SERVICE_UNREACHABLE"&&r.code!=="RECORD_SERVICE_ERROR")return r;const t=h(e.home);const n=t===null?[o.statusCommand]:
u(e.home,t);return{...r,what:o.noAnswerWhat,why:t===null?[o.noAnswerWhy]:[o.fault(t)],fixLabel:t===null?o.lookLabel:o.fixLabel,fixes:n.map(f=>a(e.env,e.selfPath,
f))}}function y(e,r,t=null,n=[]){r=E(e,r);if(t!==null){m(e.stdout,t,r);return}s(e.stderr,[...n,...d(r,e.colour)])}function G(e){return{kind:"bad",code:"NOT_A_RE\
PO",what:i.notAGitRepo,why:[i.notAGitRepoWhy(p(R(e.cwd,e.home),40))],fixLabel:i.notAGitRepoFix}}export{G as notAGitRepoBlock,y as writeFailure,s as writeLines};
