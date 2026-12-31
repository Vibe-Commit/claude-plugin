const i={heading:e=>`Recent sessions in ${e}`,everywhere:"every repository you can read",row:(e,o,n,t,s)=>`${e}  ${o}  ${n}  ${t}  ${s}`.trimEnd(),turns:e=>e===
0?"open":`${e} turn${e===1?"":"s"}`,noLabel:"(no text)",which:"Which one? ",openIn:e=>`Open it in: ${e}   `,notUnderstood:e=>`Not one of the choices: ${e}`,cancelled:"\
Nothing was opened.",loaded:(e,o,n,t)=>{if(!n&&e===o)return`Loaded ${o} turn${o===1?"":"s"} into ${t}.`;const s=!n?`the last ${e} of ${o} turns`:e===1?"the end \
of the last turn":`the last ${e-1} of ${o} turns, and the end of the one before,`;return`Loaded ${s} into ${t}. The rest is too long to load.`},withEarlier:e=>`\
It goes on from ${e===1?"an earlier session, which is":`${e} earlier sessions, which are`} loaded too.`,opensWithMessage:e=>`${e} can't open this session as its\
 own, so it starts with a message that tells it to read the conversation.`,opening:"Opening it.",command:e=>`    ${e}`,toOpen:e=>`To open it, run: ${e}`,lastTurnLocal:"\
The newest part of this session is missing. Some of it may be from local mode, so it wasn't uploaded.",lastTurnMissing:"The session's last turn was still open a\
nd could not be recorded yet, so it is missing.",turnsMissing:e=>`Not in the record, so missing here: ${e}.`,otherRepository:(e,o)=>`This session is from ${e}. \
What comes next is recorded in ${o}.`,thisFolder:"this folder",resuming:e=>`Continuing a read that stopped early: ${e} pages already read.`,repositoryUnknown:"T\
his repository's name could not be looked up, so these are from every repository you can read.",usage:"vibecommit resume <conversation> --in codex",usageFix:"Fo\
r example:",usageWhat:"An argument is not in a shape `resume` accepts.",badConversationWhy:"Give one conversation, the value a history tool's result names, or n\
one for the newest.",badAgentWhy:"--in takes one agent: claude-code, codex, cursor, antigravity or pi.",nothingWhat:e=>`No recorded session was found in ${e}.`,
nothingWhy:"Only sessions that were captured and uploaded can be continued.",nothingFix:"See what is captured here:",allRunningWhat:"Every recent session is sti\
ll running.",allRunningWhy:"Name the one to continue.",repositoryUnknownWhat:"This repository's name could not be looked up, so no session was chosen.",repositoryUnknownWhy:"\
Its address comes from `git remote get-url origin`, and from `ssh -G` where the address uses a name from your SSH settings.",nameOneFix:"Name the session to con\
tinue:",notInstalledWhat:e=>`${e} isn't on this machine.`,installed:e=>`These are: ${e}.`,noAgentWhat:"No agent that can go on with a session was found on this \
machine.",noAgentWhy:"`resume` opens Claude Code, Codex, Pi, and the command lines of Cursor and Antigravity.",didNotStart:e=>`${e} did not start.`,runItFix:"Ru\
n it yourself:",ended:(e,o)=>`${e} ended with ${typeof o==="number"?`exit code ${o}`:o}.`,openAgainFix:"To open the session again:",rerunCommand:(e,o)=>`vibecom\
mit resume${e===null?"":` ${e}`}${o===null?"":` --in ${o}`}`,listCommand:"vibecommit resume",title:e=>`Continued from ${e}`,topNote:e=>`[About this session: ${e.
join(" ")}]`,turnsNotLoaded:(e,o)=>`Turns 1 to ${o} of conversation:${e} are too long to load, all or in part. VibeCommit's resume_session tool can read them.`,
callsCut:(e,o)=>`${o} tool call${o===1?"":"s"} of conversation:${e} ${o===1?"has":"have"} no output here, or ${o===1?"is":"are"} left out, for lack of room. Vib\
eCommit's resume_session tool can read ${o===1?"it":"them"}.`,earlierNotLoaded:e=>`It goes on from conversation:${e}, which is not loaded. VibeCommit's resume_s\
ession tool can read it.`,newestPartNotHere:e=>`The newest part of conversation:${e} was not uploaded, so it is not here.`,lastTurnNotHere:e=>`The newest turn o\
f conversation:${e} was still open, so it is not here.`,turnNotHere:(e,o)=>`[Turn ${e} is not here: ${o}]`,leftOut:e=>`[Not carried over: ${e}]`,endOnly:"[the b\
eginning of this message is not loaded]",outputLeftOut:"[output not loaded]",toolLine:(e,o,n)=>`[Tool call: ${e}${o===""?"":` ${o}`}${n===""?"":` \u2192 ${n}`}]`,
openingRest:"Read it with VibeCommit's resume_session tool, page after page until it says done. Then say in two or three sentences where the work stopped, and w\
ait for me."};export{i as RESUME};
