import{COMMANDS as s}from"./strings.js";const h={signedOutWhat:"This machine is not signed in to VibeCommit.",signedOutWhy:"This command needs the sign-in that \
reads your history. A credential that only uploads is not enough.",endedWhat:"This machine's sign-in has ended.",endedWhy:"Nothing was changed.",olderWhat:"This\
 machine signed in before VibeCommit 0.19.0.",olderWhy:"Reading and uploading go on as they were, but this command needs a newer sign-in. Nothing was changed.",
signInFix:"Sign in, then run the command again:",revokedWhat:"This machine was revoked.",revokedWhy:"It can't upload or change anything on your account, and its\
 reading stops within 15 minutes of that. You can let it back in from another machine, or by signing in here through GitHub in the browser.",unreachableWhat:"Th\
e VibeCommit server could not be reached.",unreachableWhy:"It may or may not have been done. It is safe to run the command again.",failedWhat:"The VibeCommit se\
rver could not answer.",againFix:"Run it again:",agent:e=>({"claude-code":"Claude Code","codex-cli":"Codex",cursor:"Cursor",antigravity:"Antigravity",pi:"Pi"})[e]??
e};const d={heading:e=>e===null?"Signed in to your account:":`Signed in as @${e}:`,none:"Nothing is signed in to your account.",thisMachine:"this machine",signedIn:e=>`\
signed in ${e}`,both:"reads and uploads",reads:"reads",uploads:"uploads",revoked:"revoked, and its SSH key is blocked",revokedOnly:"revoked",withKey:e=>`SSH key\
 ${e}`,inBrowser:"through GitHub in the browser",onWebsite:"through the website",toRevoke:e=>`To end one: ${e}`,toAllow:e=>`To let a blocked key sign in again: ${e}`,
shape:"<id>",usageWhat:e=>`\`machines\` has no \`${e}\`.`,needsIdWhat:e=>`\`machines ${e}\` needs a machine.`,usageWhy:"It lists what is signed in, or takes `re\
voke` or `allow` with one machine.",listFix:"To see them, with their IDs:",notFoundWhat:e=>`Nothing signed in to your account is called ${e}.`,notFoundWhy:"A si\
gn-in that has ended is not listed, unless its SSH key is blocked. Nothing was changed.",ambiguousWhat:e=>`More than one is called ${e}.`,ambiguousWhy:"Nothing \
was changed. Use the ID of the one you mean:",willRevoke:e=>`Revoking ${e} stops its uploads at once, and its reading within 15 minutes.`,willRevokeReader:e=>`R\
evoking ${e} stops its reading within 15 minutes.`,willRevokeUploader:e=>`Revoking ${e} stops its uploads at once.`,willBlock:"Its SSH key will be blocked. That\
 key can sign in again only after you allow it on another machine, or after you approve the revoked one through GitHub in the browser. Other machines that use t\
he key stay signed in.",isThis:"It is the machine you are on.",revokeQuestion:"Revoke it? [y/N] ",didRevoke:e=>`${e} was revoked.`,stopped:(e,t)=>e&&t?"Its uplo\
ads have stopped, and its reading stops within 15 minutes.":e?"Its reading stops within 15 minutes.":"Its uploads have stopped.",blocked:e=>`Its SSH key is bloc\
ked. That key can sign in again only after you approve the machine through GitHub in the browser, or after this command on another machine: ${e}`,willAllow:e=>`\
The SSH key ${e} signed in with can then sign in again, on any machine that has it.`,allowQuestion:"Allow it? [y/N] ",didAllow:e=>`The SSH key of ${e} can sign \
in again.`,allowNext:`The machine itself is still signed out. On it, run: ${s.connect}`,noBlockedKey:e=>`No SSH key of ${e} is blocked.`,ownKeyWhat:"This machin\
e signed in with the same SSH key, so it can't lift the block.",ownKeyWhy:"Run it on a machine that signed in with another key or through the browser.",unchanged:"\
Nothing was changed."};const n="The date, the agent, the repository, the files and the commits stay, and each turn is marked erased.";const o={usageWhat:"`erase\
` needs one conversation.",usageWhy:"Its ID is in your agent's answer.",usageFix:"Run it as:",notFoundWhat:"No session that you can erase has that ID.",notFoundWhy:"\
Nothing was changed.",notAllowedWhat:e=>`This session belongs to ${e??"a team"}.`,notAllowedWhy:"Ask an owner or admin to erase it.",date:"date",agent:"agent",repository:"\
repository",firstPrompt:"first prompt",turns:"turns",alsoIn:e=>`${e} other ${e===1?"session has":"sessions have"} some of the same turns. They are erased there \
too.`,teamCopy:e=>`A copy stays with ${e??"a team"}. Only its owners and admins can erase that one.`,whatStays:n,localCopy:"Your agent's own transcript file is \
not touched.",heading:"This session will be erased:",atOnce:`It is deleted at once. This can't be undone. From then on nobody can read its text or its title. ${n}`,
afterADay:`It is hidden at once, so nobody can read its text or its title. It is deleted 24 hours later, and until then you can cancel. ${n}`,question:"Erase it\
? [y/N] ",alreadyWaiting:e=>`This session is hidden already, and is deleted after ${e}.`,nowQuestion:"Delete it now? This can't be undone. [y/N] ",declined:"Not\
hing was changed.",erased:"The session was erased.",finishing:"The session can't be read any more. The rest of its deletion is finishing on the server.",hidden:e=>`\
The session is hidden now, so nobody can read its text or its title. It is deleted after ${e}.`,toCancel:e=>`To cancel until then: ${e}`,started:"Its deletion h\
as started, so it can't be cancelled. The session stays hidden until it is finished.",alreadyErased:"This session is erased already.",stillOpen:e=>`If the sessi\
on is still open, what comes next in it is uploaded as usual. To stop that, run ${e} in its folder.`,cancelled:"The erase was cancelled. The session can be read\
 again.",nothingWaiting:"No erase is waiting for this session."};const r={...o,notFoundWhat:"No session recorded on this computer has that ID.",whatStays:"What \
git knows about its commits stays, without the session.",localCopy:"The agent's own file of the session stays, and so does a copy you saved with `read` or `resu\
me`.",atOnce:"It is deleted at once. This can't be undone.",afterADay:"It is hidden at once: nobody can read it here any more. It is deleted 24 hours later, and\
 until then you can cancel.",finishing:"The session is hidden. The rest of its deletion happens when VibeCommit next saves or reads something.",hidden:e=>`The s\
ession is hidden now. It is deleted when VibeCommit next saves or reads something after ${e}.`,alreadyWaiting:e=>`This session is hidden already. It is deleted \
when VibeCommit next saves or reads something after ${e}.`,stillOpen:e=>"If the session is still open, nothing more of it is recorded.",cancelled:"The erase was\
 cancelled. The session can be read again, and is recorded as before.",listWhat:"VibeCommit can't write to ~/.vibecommit/erased-sessions.",listWhy:"Without that\
 list the session could come back, so nothing was erased.",stillListedWhat:"The erase was cancelled on this computer, but the session is still on the list in ~/\
.vibecommit/erased-sessions, which can't be changed right now.",stillListedWhy:"What was recorded of it can be read. Nothing new of it is recorded or uploaded u\
ntil it is off that list. VibeCommit takes it off by itself, the next time it reads what is on this computer.",cloudCopy:e=>`It was uploaded, in part or in full\
, before this computer switched to local mode. That copy is still in your VibeCommit account. To erase it, switch back with \`${e}\` and erase it there.`,cloudMaybe:e=>`\
This computer used VibeCommit's cloud before. If the session was uploaded then, that copy is still in your account. To erase it, switch back with \`${e}\` and er\
ase it there.`};const l={readingEnds:(e,t)=>`Agents can read your history until ${e}. To renew that now: ${t}`,readingEnded:e=>`Agents can't read your history: \
this machine's sign-in has ended. Uploads go on. To sign in again: ${e}`,signInAgain:e=>`This machine signed in before VibeCommit kept a list of machines, so it\
 isn't on yours. Reading and uploading go on. To put it there: ${e}`,revoked:"This machine was revoked. Its uploads have stopped, and agents on it stop reading \
your history within 15 minutes.",recent:"Signed in during the last 7 days:",recentLine:(e,t,i)=>`${e}, ${t}, ${i}`,notYours:e=>`Not yours? End it with ${e}`,waiting:"\
Sessions waiting to be deleted:",waitingLine:(e,t)=>`${e}, after ${t}`,toCancel:e=>`To cancel: ${e}`,deleting:e=>`${e}, being deleted now`,unchecked:"Recent sig\
n-ins and waiting deletions could not be checked."};export{h as ACCOUNT,l as ACCOUNT_STATUS,o as ERASE,r as ERASE_HERE,d as MACHINES};
