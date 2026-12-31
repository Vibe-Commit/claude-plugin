function $(e){return e==="repos"?t.questionRepos:t.question}import{isAffirmative as D}from"../consent.js";import{authCommandFor as B}from"../install.js";import{
CONNECT as P,REPLACE as t,RETIRE as l,AUTH as a}from"../copy/index.js";import{loadedFingerprints as H,metaFor as R,recordCredentialMeta as K}from"../credential_meta.js";
import{loadCredential as V,saveCredential as q}from"../credential.js";import{REVOKE_TIMEOUT_MS as g,retireCredential as z,selfRevokeCredential as y,selfRevokeOutcome as T}from"../oauth/retire.js";
import{terminalSafe as A}from"../printable.js";import{recordUploadAccount as G}from"../upload_account.js";import{credentialFingerprint as s}from"../post.js";import{
dropHolds as Q}from"../holds.js";import{clearAllLineKeys as X}from"../line_keys.js";import{withMachineLockOrProceed as j}from"../machine_lock.js";import{paint as J,
labelled as N,renderErrorBlock as b,truncateMiddle as L,wrap as v,WRAP_COLUMNS as Y,LABEL_GUTTER as Z}from"../term.js";import{writeLines as M}from"./context.js";
import{probeCredential as x}from"./probe.js";function _(e){return`${e} ${a.connectTail}`}function Me(e){return e===null?a.connectTail:`${e} ${a.connectTail}`}function k(e){
return e?.grantsWritten===true?[a.savedChoicesWhy]:[]}function _e(e){if(e.kind==="refused"&&e.error==="not_a_member")return"MINT_NOT_A_MEMBER";if(e.kind==="refu\
sed"&&e.error==="rate_limited")return"MINT_RATE_LIMITED";return"MINT_FAILED"}function ge(e,n,r,c,o){if(e.kind==="refused"&&e.error==="rate_limited"){const i=e.retryAfterS===
void 0?a.rateLimitedWait:a.rateLimitedAt(ee(new Date(c.getTime()+e.retryAfterS*1e3)));return{kind:"bad",code:"MINT_RATE_LIMITED",what:o,why:[_(a.mintRateLimitedWhy),
i,...k(n)],fixLabel:a.rateLimitedAgain,fixes:[n.rerun]}}if(e.kind==="refused"&&e.error==="not_a_member"){return{kind:"bad",code:"MINT_NOT_A_MEMBER",what:o,why:[
_(a.mintNotMemberWhy),...k(n)],fixLabel:a.notMemberFix}}if(e.kind==="unreachable"||e.kind==="refused"&&e.status>=500){return{kind:"bad",code:"MINT_FAILED",what:o,
why:[_(e.kind==="unreachable"?a.mintUnreachableWhy:a.mintRefusedWhy),a.unreachableTried(A(new URL(r).host)),...k(n)],fixLabel:a.unreachableFix,fixes:[n.rerun]}}
return null}function ee(e){const n=r=>String(r).padStart(2,"0");return`${n(e.getHours())}:${n(e.getMinutes())}`}function Te(e){return e?.writeAhead===void 0?{}:
{writeAhead:e.writeAhead}}function O(e,n){e.hold?.release(n);e.writeAhead?.release(n)}const W=39;function ne(e,n,r){if(n===null)return[];if(r!==null&&r.toLowerCase()===
n.toLowerCase())return[];const c=`@${L(A(n),W)}`;const o=r===null?t.replacedUnknown(c):t.replacedOther(c,`@${L(A(r),W)}`);return b({kind:"warn",what:o,why:[]},e.
colour)}function re(e,n,r,c){j(e.home,2e3,()=>{const o=V({env:{},home:e.home});const i=o.kind==="absent"?void 0:o.kind==="ok"?(c?.who.kind==="ok"?c.who.account:
null)??R(e.home,s(o.credential))?.account??null:null;const m=G(e.home,{account:r,fingerprint:s(n),previous:i});try{q(e.home,n)}catch(f){m();throw f}Q(e.home);if(o.
kind!=="absent"&&(o.kind!=="ok"||s(o.credential)!==s(n)))X(e.home)})}async function be(e,n){const{minted:r,facts:c,prior:o}=n;if(n.hold!==void 0&&!n.hold.record(
r,n.endpoint)){const d=await T(n.endpoint,r,{fetch:n.fetch,timeoutMs:g});return{kind:"unrecorded",revoked:d.kind==="retired"||d.kind==="gone"}}if(n.writeAhead!==
void 0&&!n.writeAhead.record(r,n.endpoint)){const d=await T(n.endpoint,r,{fetch:n.fetch,timeoutMs:g});return{kind:"unrecorded",revoked:d.kind==="retired"||d.kind===
"gone"}}const i=await x(e,r,n.fetch,{record:false});if(i.kind==="unauthorized"){M(e.stderr,["",...b({kind:"bad",code:"MINT_FAILED",what:a.mintUnconfirmedWhat,why:[
_(a.mintUnconfirmedWhy),...k(n.connectPath)]},e.colour)]);return{kind:"failed"}}const m=o!==null&&o.who.kind==="ok";const f=m&&i.kind==="ok"&&o.who.orgId!==i.orgId;
const E=i.kind!=="ok";const S=n.confirm==="on-replace"&&m&&E;const w=i.kind==="ok"?{account:i.account,orgName:i.orgName}:n.confirm==="always"?{account:n.ticket?.
account??null,orgName:n.ticket?.orgName??null}:{account:c.account,orgName:null};const U=n.connectPath?.replacing===true&&o!==null?R(e.home,s(o.credential))?.account??
null:null;if(n.confirm==="always"&&E&&(n.connectPath?.replacing===true||w?.orgName==null)){const d=await y(n.endpoint,r,{fetch:n.fetch});if(d.kind==="retired")O(
n,r);M(e.stderr,["",...b({kind:"bad",code:"WORKSPACE_UNCONFIRMED",what:t.unconfirmableWhat,why:[d.kind==="retired"?t.unconfirmableWhyRevokedConnect:t.unconfirmableWhyOrphanConnect,
...k(n.connectPath)],fixLabel:t.unconfirmableFix,fixes:[n.rerun??B(e.env,e.selfPath)]},e.colour)]);return{kind:"failed"}}if(f||S||n.confirm==="always"){const d=Y-
2-Z;M(e.stdout,["",...ne(e,U,w?.account??null),N(2,t.accountLabel,L(w?.account==null?t.accountUnavailable:`@${A(w.account)}`,d)),...f&&o?.who.kind==="ok"?[N(2,t.
replacesLabel,t.replacesValue)]:[],"",...v(t.routing,2)]);let u;try{u=await e.ask(`  ${$(n.scope)} ${J(e.colour,"muted",P.consentAnswers)} `)}catch{u=null}if(u===
null||!D(u)){const C=await y(n.endpoint,r,{fetch:n.fetch});if(C.kind==="retired")O(n,r);const F=n.connectPath?.grantsWritten===true?t.declinedSavedChoices(n.connectPath.
rerun):u===null?t.cancelledConnect:t.declinedConnect;M(e.stdout,["",...v(F,2),...v(C.kind==="retired"?t.declinedRevoked:t.declinedOrphan,2)]);return{kind:"decli\
ned"}}}if(n.writeAhead?.holds!==void 0&&n.writeAhead.holds(r)!=="held"){const d=await T(n.endpoint,r,{fetch:n.fetch,timeoutMs:g});return{kind:"unrecorded",revoked:d.
kind==="retired"||d.kind==="gone"}}const I=(i.kind==="ok"?i.account:null)??c.account;if(n.hold===void 0)re(e,r,I,o);n.writeAhead?.release(r);K(e.home,s(r),{expires_at:i.
kind==="ok"?i.expiresAt??c.expiresAt:c.expiresAt,credential_id:i.kind==="ok"?i.credentialId:c.credentialId,org_id:i.kind==="ok"?i.orgId:null,account:I,seen_at:e.
now().toISOString()},H(e.home,e.env));const h=[];const p=e.env.VIBECOMMIT_TOKEN;if(p!==void 0&&p.trim()!==""){h.push(l.envShadows)}if(o!==null&&o.who.kind!=="un\
authorized"){if(f){h.push(l.notRetired)}else{const d=await z(n.endpoint,r,o.credential,{fetch:n.fetch});h.push(d.kind==="retired"?l.retired:d.kind==="not-retire\
d"?l.notRetired:d.kind==="unknown"?l.unknown:l.failed)}}return n.hold===void 0?{kind:"saved",credential:r,notes:h}:{kind:"held",credential:r,notes:h}}export{ge as connectMintBlock,be as finishMint,_e as mintCode,re as saveForAccount,k as savedChoicesLines,_ as withMintTail,Me as withSignInTail,Te as writeAheadOf};
