const a={missing:"The local package isn't installed any more.","node-missing":"The Node that VibeCommit was set up with isn't there any more.",version:"The loca\
l package and this client don't fit together.",stopped:"The local package stopped before it answered.","unreadable-answer":"The local package gave an answer thi\
s client can't read.","old-copy":"Another copy of VibeCommit on this computer is too old to know local mode."};const i={updateCommand:"npm install -g @vibe-comm\
it/capture @vibe-commit/local",connectCommand:"vibecommit connect --local",addHereCommand:"vibecommit connect .",turnOnCommand:e=>e.length===0?"vibecommit conne\
ct":`vibecommit connect ${e.join(" ")}`,toCloudCommand:"vibecommit connect --cloud",statusCommand:"vibecommit status",whyCommand:"vibecommit why",notInstalledWhat:"\
The local package isn't installed.",notInstalledWhy:"Nothing was changed. Local mode needs `@vibe-commit/local`, which keeps the sessions on this computer.",notWorkingWhy:e=>`${a[e]}\
 Nothing was changed.`,notWorkingWhat:"The local package doesn't work.",unwritableWhat:"VibeCommit can't write to ~/.vibecommit.",unwritableWhy:"This computer's\
 mode is saved there.",notBoth:"`--local` and `--cloud` can't be used together.",recordsWhat:e=>`VibeCommit records ${e} on this computer.`,stillOffWhat:e=>`Sti\
ll off: ${e}.`,stillOffWhy:"VibeCommit's local package hasn't confirmed the change, so nothing is recorded there yet.",recordsWhy:"Sessions and commits are kept\
 in ~/.vibecommit/local. Nothing is sent anywhere.",recordsNothingWhat:"This computer is in local mode, and records nothing yet.",markerUnusable:"VibeCommit can\
't use ~/.vibecommit/local/session.json, so its history tools can't answer. The file holds no secret. To write it again:",recordLabel:"To record a repository, r\
un in it:",recordsNothing:e=>`To record a repository, run \`${e}\` in it, or name it: \`${e} <owner/repo>\`.`,stop:e=>`To stop recording a repository, run insid\
e it: ${e}`,nextStep:e=>`Work with your agent as usual. Then ask why a line is there: ${e} <file>:<line>`,switchedWhat:"Nothing from this computer goes to the c\
loud any more.",signInDeleted:e=>`The sign-in was deleted here. Your account still lists this computer. To take it off: ${e}`,signInLeft:"Part of the cloud sign\
-in couldn't be deleted from ~/.vibecommit. The next VibeCommit command tries again.",queueLeft:(e,o)=>`Still waiting to be uploaded: ${e} ${e===1?"session":"se\
ssions"} and ${o} ${o===1?"commit":"commits"}. Kept for 14 days, then deleted. They're uploaded only if you go back to the same account in that time and choose \
their repositories again. To delete them now, delete ~/.vibecommit/state.`,running:e=>e===1?"1 session is running. It's recorded here from its start, if its rep\
ository is chosen.":`${e} sessions are running. They're recorded here from their start, if their repositories are chosen.`,noLonger:e=>`Uploaded until now, and \
not recorded here: ${e}.`,recordThem:"To record them here too",tokenIgnored:"VIBECOMMIT_TOKEN is set. Local mode doesn't use it.",oldSignIn:e=>`An older copy of\
 VibeCommit signed in on this computer. It doesn't know local mode, so it can upload what you recorded in it. \`${e}\` deletes that sign-in here.`,oldSignInDeleted:e=>`\
An older copy of VibeCommit had signed in on this computer. That sign-in is deleted here now, because that copy doesn't know local mode. Your account still list\
s it. To take it off: ${e}`,oldSignInStays:"An older copy of VibeCommit signed in on this computer, and that sign-in couldn't be deleted. Delete these files you\
rself, if they are there: ~/.vibecommit/credentials.json and ~/.vibecommit/session.json.",cloudWasBack:"An older copy of VibeCommit had set itself up for the cl\
oud on this computer, which is in local mode. What it saved for that is deleted here.",switchFinished:"The switch to local mode had stopped halfway. It's finish\
ed now: the cloud sign-in is deleted from this computer.",notLocalYetWhat:"Not local yet: another copy of VibeCommit is too old.",notLocalYetWhy:"It has no sign\
-in to upload with, unless VibeCommit says here that the sign-in is still on this computer. It can still make requests. So nothing is recorded until it's update\
d or removed. Commits wait for up to 14 days.",notCloudWhat:"This computer stays in local mode: another copy of VibeCommit is too old.",notCloudWhy:"It doesn't \
know which sessions you erased here, so it could upload them. Update or remove it, then run this again.",copyAt:e=>`The copy: ${e}`,restartClaude:"Then restart \
Claude Code.",cancelDeleteCommand:"vibecommit off --local --delete --cancel",deleteCommand:"vibecommit off --local --delete",deleteUsage:e=>`To delete everythin\
g VibeCommit recorded on this computer: ${e}. To take that back while it waits, add --cancel. Without these options, it stops one repository.`,deleteWhat:e=>`Th\
is deletes every session and commit VibeCommit recorded on this computer${e?", and takes its hooks out of your agents and repositories":""}. Your agents' own fi\
les stay.`,deleteAtOnce:"It happens at once and can't be undone.",deleteLater:"It happens in 24 hours. Until then nothing is recorded or shown, and you can canc\
el.",deleteQuestion:"Delete it? [y/N] ",deleteDeclined:"Nothing was changed.",deleteDone:"Everything VibeCommit recorded on this computer is deleted.",deleteKeepsErased:"\
One file stays, ~/.vibecommit/erased-sessions: the IDs of the sessions you erased, so that they can't come back. It holds nothing else.",deleteKeepsDeleted:"One\
 file stays, ~/.vibecommit/deleted-local-sessions: the IDs of the sessions this deletes, so that VibeCommit doesn't upload them by itself if you use an account \
later. It holds nothing else.",deleteKeepsBoth:"Two files stay, and they hold only session IDs. ~/.vibecommit/erased-sessions: the ones you erased, so that they\
 can't come back. ~/.vibecommit/deleted-local-sessions: the ones this deletes, so that VibeCommit doesn't upload them by itself if you use an account later.",deleteKeepsPlugin:e=>`\
VibeCommit's Claude Code plugin stays, and does nothing now. To take it out: ${e}`,deleteNext:(e,o)=>`This computer stays in local mode and records nothing. To \
record here again: ${e}. To use the cloud: ${o}`,deleteWaits:e=>`Everything recorded on this computer is deleted when an agent or a VibeCommit command runs afte\
r ${e}. Until then nothing is recorded or shown.`,deleteWaitsInCloud:e=>`What was recorded on this computer in local mode is deleted when an agent or a VibeComm\
it command runs after ${e}. Until then local mode can't be turned on. The cloud isn't affected.`,deleteCancel:e=>`To cancel: ${e}`,deleteCancelled:"The delete w\
as cancelled. Everything is there, and VibeCommit records again.",deleteNone:"Nothing is waiting to be deleted.",deleteNothing:"VibeCommit has nothing recorded \
on this computer.",deleteStuck:"Something in ~/.vibecommit/local couldn't be deleted. Nothing in it is shown any more, and the next VibeCommit command tries aga\
in.",deleteLink:e=>`A link in ~/.vibecommit/local leads to ${e}. VibeCommit deletes nothing behind a link, so that part is still there. Delete it yourself, and \
the next VibeCommit command deletes the rest.`,deleteKeepsHooks:e=>`VibeCommit couldn't take its hooks out of: ${e}. They record nothing any more. You can take \
them out yourself.`,deleteLinkedResume:e=>`~/.vibecommit/conversations is a link, and VibeCommit deletes nothing behind a link. \`resume\` left text of a session \
there, in: ${e}. Delete that, and nothing else there. The next VibeCommit command deletes the rest.`,deleteHeading:"Nothing is recorded on this computer: everyt\
hing here is waiting to be deleted.",deleteMode:"local, stopped: what was recorded here is being deleted, see below",readOldOption:"vibecommit connect --local -\
-read-old-sessions",oldFound:(e,o)=>{const t=o===1?"was started in a folder that isn't a repository. It's saved only if it":"were started in folders that aren't\
 repositories. They're saved only if they";if(e===0)return`${o} earlier ${o===1?"session":"sessions"} ${t} worked in what you've chosen.`;const s=e===1?"1 earli\
er session in what you've chosen is still on this computer.":`${e} earlier sessions in what you've chosen are still on this computer.`;return o===0?s:`${s} ${o}\
 more ${t} worked in what you've chosen.`},oldQuestion:e=>{const o=e===1?"it":"them";return`Read ${o} too, in the background? With ${o}, \`why\` can answer for co\
mmits you already have. [Y/n] `},oldLeft:(e,o)=>`${e===1?"It wasn't read. To read it":"They weren't read. To read them"}, so that \`why\` can answer for commits y\
ou already have: ${o}`,oldLater:e=>`Earlier sessions can't be read before that. Then run: ${e}`,readingStarted:(e,o)=>`Reading ${e} earlier ${e===1?"session":"s\
essions"} in the background, newest first. \`${o}\` shows how far it is.`,readingAlready:(e,o,t)=>`Earlier sessions are being ${o===0?"looked for":`read already\
: ${e} of ${o} are done`}. \`${t}\` shows how far it is.`,lookingAgain:"Earlier sessions are looked through for commits once more, in the background.",nothingOld:"\
Nothing to read: this computer has no earlier session in what you've chosen.",cursorOld:"Cursor's old sessions can't be read. New ones are recorded.",noReflog:(e,o)=>`${e}\
 ${e===1?"session is":"sessions are"} left out, because git keeps no reflog in ${o}.`,folderGone:e=>`${e} ${e===1?"session is left out, because the folder it ra\
n in no longer exists":"sessions are left out, because the folders they ran in no longer exist"}.`,gitSilent:e=>`${e} ${e===1?"session wasn't":"sessions weren't"}\
 looked at, because git didn't answer.`,onlyLocal:e=>`\`--read-old-sessions\` belongs to local mode. In the cloud, \`${e}\` uploads earlier sessions.`,noSignInYet:(e,o)=>`\
Nothing is recorded until you're signed in. To sign in: \`${e}\`. To stay on this computer: \`${o}\`.`,nowCloud:"This computer is in cloud mode now. What was re\
corded here stays in ~/.vibecommit/local.",noSession:e=>`No recorded session matches ${e}.`,neverRead:e=>e===null?"Sessions from before VibeCommit was set up we\
ren't read in local mode.":`Sessions from before VibeCommit was set up haven't been read. To read them: ${e}`,olderThanOldest:(e,o)=>`Older than the oldest sess\
ion read here${o===null?"":` (${o})`}: ${e}.`,madeOnGithub:e=>`Made on GitHub, and no single branch here has the same change: ${e}.`,githubLater:e=>`Made on Git\
Hub, and not compared with the commits here yet: ${e}. Ask again to go on.`,twoSessions:e=>`More than one session fits, so none is shown: ${e}.`,stillReading:(e,o,t)=>`\
Earlier sessions are still being read (${o} of ${t}), so there's no answer yet for ${e}. Ask again later.`,notAllRead:(e,o)=>o===null?`Not every earlier session\
 was read in local mode, so ${e} may be in one that's left.`:`Not every earlier session has been read, so ${e} may be in one that's left. To go on reading: ${o}`,
sameChange:(e,o,t)=>{const s=`${o.slice(0,3).join(", ")}${o.length>3?", \u2026":""}`;const n=o.length===1?"the session shown is the one that made it":"the sessi\
ons shown are the ones that made them";if(t>o.length)return`${e} holds ${t} commits made here. ${o.length===1?`One of them, ${s}, changed this file`:`${o.length}\
 of them changed this file (${s})`}, and ${n}.`;return`${e} is the same change as ${o.length===1?s:`${o.length} commits made here (${s})`}, and ${n}.`},promptsNotShown:(e,o)=>`${o}\
 earlier ${o===1?"prompt":"prompts"} for ${e} ${o===1?"isn't":"aren't"} shown.`,noEditFound:e=>`No recorded edit names this file, so the prompts shown are those\
 that led up to the commit, whatever they changed: ${e}.`,modeLabel:"mode",modeValue:"local: recorded sessions stay on this computer",modeNotYet:"not local yet:\
 nothing is recorded, see below",savedLabel:"last saved",savingLabel:"saving",saving:e=>e.state==="up_to_date"?"up to date":`${e.state==="sending"?"going on":e.
state==="waiting_to_retry"?"waiting to try again":"not running, tries again on your next agent turn"} \xB7 ${e.sessions} ${e.sessions===1?"session":"sessions"} \
with turns not saved yet`,savingCommits:(e,o)=>[...e>0?[`${e} commit ${e===1?"record":"records"} not saved yet`]:[],...o>0?[`${o} dropped, not saved`]:[]].join(
", "),keptLabel:"kept",kept:(e,o)=>`${o} ${o===1?"session":"sessions"}, ${e}, in ~/.vibecommit/local`,keptSearchable:e=>e===0?"none of them can be searched yet,\
 so answers from the history can miss them":`${e} of them can be searched so far; answers from the history can miss the rest`,earlierLabel:"earlier",reading:(e,o)=>o===
0?"looking for sessions and their commits":`${e} of ${o} sessions read, still going`,someNeverRead:(e,o)=>`${e} earlier ${e===1?"session":"sessions"} couldn't b\
e read, so ${o} may be in ${e===1?"it":"one of them"}.`,neverReadable:e=>`${e} earlier ${e===1?"session":"sessions"} can't be read: ${e===1?"its file is":"their\
 files are"} gone, or VibeCommit can't use what's in ${e===1?"it":"them"}.`,readingStopped:(e,o,t)=>`${e} of ${o} earlier sessions are read, and nothing is read\
ing the rest. To go on: ${t}`,readNowhere:e=>`${e} ${e===1?"session":"sessions"} read that ${e===1?"belongs":"belong"} to nothing you've chosen, so ${e===1?"it \
isn't":"they aren't"} kept`,readingFailed:(e,o)=>`${e} earlier ${e===1?"session":"sessions"} couldn't be read. To try again: ${o}`,unreadable:e=>`${e} ${e===1?"\
session is":"sessions are"} saved, but this version can't read ${e===1?"it":"them"} yet.`,fault:e=>`${a[e]} Nothing can be saved until that's fixed. Commits wai\
t for up to 14 days. A session waits in its agent's own file, so it's lost if the agent deletes the file first.`,fixes:e=>e==="missing"||e==="node-missing"?[i.updateCommand,
i.connectCommand]:[i.updateCommand],fixLabel:"To fix it",modeFileWhat:"~/.vibecommit/mode.json can't be used, so VibeCommit makes no requests and saves nothing.",
modeFileWhy:"That file says whether this computer records to the cloud or only to itself. It's missing or damaged, or other users of this computer can change it\
.",modeFileFix:"Say which one it is:",modeFixes:["vibecommit connect --local","vibecommit connect --cloud"],noAnswerWhat:"VibeCommit's local package gave no ans\
wer.",noAnswerWhy:"Nothing went anywhere. If the command changes something, it may or may not have been done, and it is safe to run it again.",lookLabel:"Try ag\
ain in a minute. To see whether something is wrong with it:",noAnswer:e=>`VibeCommit's local package gave no answer. Try again in a minute. \`${e}\` shows whethe\
r something is wrong with it.`,byHand:"one command left for you, see below",toolsByHand:e=>`In local mode VibeCommit doesn't start ${e}, so it can't add its his\
tory tools to it.`,toolsOutByHand:e=>`In local mode VibeCommit doesn't start ${e}, so it can't take its history tools out of it.`,noAccount:(e,o)=>`\`${e}\` need\
s a cloud account, and this computer is in local mode. To switch: \`${o}\`.`,switchedMeanwhile:"This computer was switched to local mode during the sign-in, so \
nothing was saved.",changedMeanwhile:"This computer's mode was changed while this command was running, so it stopped here.",noticeModeFile:"VibeCommit saves not\
hing right now: ~/.vibecommit/mode.json can't be used. Run `vibecommit status`.",noticeWaiting:"VibeCommit can't save sessions right now: its local package has \
a problem. Run `vibecommit status`."};export{i as LOCAL};
