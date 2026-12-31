const t=e=>`${e} ${e===1?"session":"sessions"}`;const s={uploadCommand:e=>`vibecommit connect --cloud --upload-history=${e}`,whyLocal:"vibecommit why --local",readLocal:"\
vibecommit read --local",heading:e=>`${t(e)} recorded in local mode can be uploaded:`,row:(e,o,a)=>`${e}: ${t(o)}${a===null?"":`, to ${a}`}`,more:e=>`and ${e} m\
ore`,personal:"your Personal account",whole:"A session is uploaded whole. If it also worked in a repository you haven't chosen, that part goes with it, marked a\
s being about another repository.",resumed:"A session in which you type a new prompt later is uploaded with its earlier part, whatever you answer here.",linesOnly:"\
Links that local mode found only by comparing lines aren't uploaded. The account works them out again for commits from the last 30 days. For that it gets the ID\
s, the file names and hashes of the added lines of commits made on this computer in that time in these repositories, as far as git's reflog still lists them, al\
so those made without an agent.",alsoStops:"An upload you agreed to earlier isn't finished yet. A no stops that one too.",question:"Upload them? [y/N] ",how:e=>`\
They weren't uploaded. To upload them: ${e}`,noMore:e=>`The upload is stopped. What has arrived by now stays in your VibeCommit account. To upload the rest: ${e}`,
goesOn:e=>`The upload that was agreed to before goes on in the background. \`${e}\` shows how far it is.`,notInIt:e=>`Not everything listed here is part of it. \
To upload the rest too: ${e}`,started:e=>`Uploading in the background. \`${e}\` shows how far it is.`,stays:(e,o)=>`Everything recorded in local mode stays on t\
his computer too. To read it: \`${e}\` and \`${o}\`. Your agents' search and \`resume\` use the cloud now.`,notChosen:e=>`Recorded on this computer until now, a\
nd not chosen for the cloud: ${e}. A session that also worked in a chosen repository is uploaded with its work in these included.`,unknownRepo:e=>`Not uploaded,\
 because nothing was recorded there in local mode or it isn't chosen for the cloud: ${e}.`,nothingLeft:e=>`Everything recorded in local mode was uploaded alread\
y: ${e}.`,signInChanges:"The sign-in on this computer is being changed, so nothing was uploaded. Run the command again.",notRead:"The history recorded in local \
mode can't be read right now, so nothing of it was uploaded.",unreadable:e=>`${t(e)} from local mode can't be read, so ${e===1?"it isn't":"they aren't"} uploade\
d. ${e===1?"It stays":"They stay"} on this computer.`,heldHere:(e,o)=>`${t(e)} from local mode ${e===1?"isn't":"aren't"} listed here. To upload ${e===1?"it":"th\
em"} with the links of ${e===1?"its":"their"} commits: ${o}`,deletedHere:e=>`${t(e)} from local mode ${e===1?"isn't":"aren't"} listed, because what local mode r\
ecorded of ${e===1?"it":"them"} was deleted or is about to be.`,deletedListUnreadable:e=>`${t(e)} ${e===1?"isn't":"aren't"} listed, because ~/.vibecommit/delete\
d-local-sessions can't be read. That file says which sessions were deleted from local mode.`,deletedInUse:(e,o)=>e===1?`1 session was deleted from local mode${o?
" or is about to be":""}, so nothing more of it is uploaded, even after the new prompt in it.`:`${e} sessions were deleted from local mode${o?" or are about to \
be":""}, so nothing more of them is uploaded, even after the new prompts in them.`,deletedCopiesInUse:(e,o)=>e===1?`1 session is a copy of one that was deleted \
from local mode${o?" or is about to be":""}, so it isn't uploaded, even after the new prompt in it.`:`${e} sessions are copies of ones that were deleted from lo\
cal mode${o?" or are about to be":""}, so they aren't uploaded, even after the new prompts in them.`,deletedListInTheWay:"~/.vibecommit/deleted-local-sessions c\
an't be read. It says which sessions were deleted from local mode. Until it can be read, VibeCommit uploads by itself only sessions that began after the last sw\
itch to the cloud.",onlyCloud:"`--upload-history` belongs to the cloud. Use it with `--cloud`.",held:(e,o)=>{const a=`type a new prompt in it${o===null?"":` aft\
er ${o}`}.`;return e===1?`1 session isn't fully uploaded: part of it may be from local mode. To upload it anyway, ${a}`:`${e} sessions aren't fully uploaded: pa\
rts of them may be from local mode. To upload one anyway, ${a}`},heldLong:(e,o)=>`This computer's clock says that the switch to the cloud is still to come. If t\
he clock is wrong, set it right. If it's right, run \`${e}\` and then \`${o}\`. You sign in and choose your repositories again. After that, a new prompt is enoug\
h.`,label:"history",running:(e,o)=>o===0?"starting to upload":`${e} of ${t(o)} from local mode uploaded, still going`,waits:"The next session was used in local \
mode a short while ago. Its upload waits until 30 minutes after that.",stopped:(e,o,a)=>`${e} of ${t(o)} from local mode are uploaded, and nothing is uploading \
the rest. To go on: ${a}`,moved:e=>`${t(e)} from local mode uploaded`,there:e=>`${t(e)} ${e===1?"is":"are"} in your account already and ${e===1?"stays as it is":
"stay as they are"} there. Commit links that only VibeCommit Local found aren't added to ${e===1?"it":"them"}.`,left:e=>`${t(e)} from local mode couldn't be upl\
oaded. ${e===1?"It's":"They're"} still on this computer.`,without:e=>`${e} ${e===1?"commit has":"commits have"} no link to a session in your account, because no\
body can say there which prompt made ${e===1?"it":"them"}.`,partly:e=>`${t(e)} ${e===1?"is":"are"} missing something in your account: a line that is too long fo\
r an upload, the work of a sub-agent, or a part that can't be read on this computer any more. What this computer has of ${e===1?"it":"them"} stays here.`,trouble:"\
VibeCommit's local package gave no answer. A session that began in local mode waits up to 10 minutes for it, and is then uploaded without the commit links from \
local mode.",notSaved:(e,o)=>`Not saved in local mode yet: ${t(e)} and ${o} ${o===1?"commit":"commits"}. The next \`why --local\` or \`read --local\` saves them.`,
eraseBoth:"It was recorded in local mode first. That copy on this computer is erased with it.",erasedHere:"The copy from local mode on this computer is erased t\
oo.",hiddenHere:"The copy from local mode on this computer is hidden too, and deleted after the same time.",notErasedHere:e=>`The copy from local mode is still \
on this computer. To erase it: ${e}`,stillHiddenHere:e=>`The copy from local mode on this computer couldn't be taken back. It is still hidden and will be delete\
d. To take it back: ${e}`,cancelHereCommand:e=>`vibecommit erase --local --cancel ${e}`,eraseHereCommand:e=>`vibecommit erase --local ${e}`,inAccount:e=>`There \
is a copy in your VibeCommit account too. To erase that one: ${e}`,maybeInAccount:e=>`If the session was uploaded, that copy is still in your VibeCommit account\
. To erase it: ${e}`,nothingHere:"There is nothing from local mode on this computer.",beingDeleted:"Nothing was uploaded, because the history from local mode is\
 waiting to be deleted."};export{s as HISTORY};
