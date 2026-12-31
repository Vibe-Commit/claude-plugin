const c=e=>e!==null&&typeof e==="object"&&!Array.isArray(e)?e:{};const a=e=>typeof e==="string"&&e!==""?e:null;const p=e=>typeof e==="string"&&Number.isFinite(Date.
parse(e))?Date.parse(e):null;const i=e=>Array.isArray(e)&&e.every(t=>typeof t==="string")?e:null;const M=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const P=/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;const j=new Set(["waiting","working","stopped","ended"]);function L(e){const t=c(e);const n=c(t.copilot);const o=c(
n.skill);const s=c(t.coderabbit);const l=a(t.mcp_url);const[r,u,d,b,m,y]=[o.path,o.name,o.description,o.body,o.section_begin,o.section_end].map(a);const[g,f,A,k,
S,_,h,N]=[n.secret_name,n.authorization_scheme,n.settings_page,s.server_name,s.transport,s.auth_header_name,s.authorization_scheme,s.usage_guidance].map(a);const[
z,B,D,H,U,q,w]=[i(n.steps_for_person),i(n.left_after_disconnect),i(s.steps_for_person),i(s.left_after_disconnect),i(s.left_without_api_key),i(n.left_by_hand),i(
s.left_by_hand)];if([l,r,u,d,b,m,y,g,f,A,k,S,_,h,N].includes(null))return null;if(z===null||B===null||D===null||H===null||U===null||q===null||w===null||typeof n.
config_block!=="object"||n.config_block===null)return null;if(f!=="Bearer"||h!=="Bearer"||_!=="Authorization")return null;return{mcpUrl:l,copilot:{secretName:g,
authorizationScheme:f,configBlock:n.config_block,skill:{path:r,name:u,description:d,body:b,sectionBegin:m,sectionEnd:y},settingsPage:A,stepsForPerson:z,leftAfterDisconnect:B,
leftByHand:q},coderabbit:{serverName:k,transport:S,authHeaderName:_,authorizationScheme:h,usageGuidance:N,sharedNotice:(i(s.shared_notice)??[]).filter(x=>x!==""),
stepsForPerson:D,leftAfterDisconnect:H,leftWithoutKey:U,leftByHand:w}}}function E(e){if(!Array.isArray(e))return null;const t=[];for(const n of e){const o=c(n);
const s=a(o.repository);const l=a(o.access);if(s===null||l===null||!P.test(s))return null;t.push({repository:s,access:l})}return t}const F=e=>typeof e==="number"&&
Number.isSafeInteger(e)&&e>0?e:0;function I(e){const t=c(e);const n=a(t.id);const o=a(t.state);const s=a(t.github_account);const l=E(t.repositories);if(n===null||
!M.test(n)||t.bot!=="copilot"&&t.bot!=="coderabbit"||o===null||!j.has(o)||s===null||l===null)return null;const r=t.last_read===null||t.last_read===void 0?null:c(
t.last_read);const u=r===null?null:p(r.at);const d=t.ended===null||t.ended===void 0?null:c(t.ended);return{id:n,bot:t.bot,githubAccount:s,state:o,repositories:l,
hidden:F(t.hidden_repositories),createdAtMs:p(t.created_at),lastRead:r===null||u===null?null:{atMs:u,pullRequest:typeof r.pull_request==="number"&&Number.isSafeInteger(
r.pull_request)?r.pull_request:null},accessEndsAtMs:p(t.access_ends_at),endedAtMs:d===null?null:p(d.at)}}function T(e){if(!Array.isArray(e.connections))return null;
const t=[];for(const n of e.connections){const o=I(n);if(o===null)return null;t.push(o)}return t}export{I as parseConnection,T as parseConnections,L as parseSetup};
