const s={notSignedIn:e=>`VibeCommit isn't signed in on this machine, so this tool can't read the session history yet. To sign in, run this command, or ask the p\
erson to run it:

  ${e}

Then call this tool again. It works without restarting anything.`,signInEnded:e=>`VibeCommit's sign-in on this machine has ended. To sign in again, run this com\
mand, or ask the person to run it:

  ${e}

Then call this tool again. It works without restarting anything.`,signInUnusable:(e,t)=>`VibeCommit's saved sign-in can't be used (${e}). To sign in again, run \
this command, or ask the person to run it:

  ${t}

Then call this tool again.`,machineRevoked:"This machine's access to VibeCommit was revoked, so this tool can't read the session history here. Don't try to reco\
nnect it. Tell the person it was revoked and let them decide what to do.",lastTurnMissing:"The newest turn of this session is still open and could not be record\
ed yet, so it is not in this answer. Tell the person, because it holds what was said last.",lastTurnLocal:"The newest part of this session is not in this answer\
. Some of it may be from local mode, so it was not uploaded. Tell the person, because it holds what was said last.",saveUnread:"VibeCommit couldn't check this s\
ave for secrets on this machine, so the session wasn't saved and nothing was sent. One of its records couldn't be read, for example because it's nested too deep\
ly. Leave that record out and save again, or tell the person.",questionUnread:"VibeCommit couldn't check this call for secrets on this machine, so nothing was s\
ent. One of its arguments couldn't be read, for example because it's nested too deeply. Call it again with simpler arguments, or tell the person.",secretPath:"T\
his file's path holds something that looks like a secret, such as a token, so VibeCommit sent nothing and didn't look the file up. To find the sessions behind i\
t, take a commit from `git log` on the file and call `find_conversations` with `commit`.",unreachable:"VibeCommit's server can't be reached right now, so this t\
ool has no answer. Try again in a minute.",noAnswerInTime:e=>`VibeCommit's server didn't answer within ${e} seconds. If this tool saves something, it may have b\
een saved, so check before you call it again.`,serverError:e=>`VibeCommit's server couldn't answer this call (HTTP ${e}). Nothing here needs fixing. Try again i\
n a minute.`,signInBusy:"Another VibeCommit process is renewing this machine's sign-in, or this one can't write to ~/.vibecommit, which a sandbox can cause. Cal\
l this tool again in a few seconds. If the answer is the same, stop and tell the person.",otherServer:"VIBECOMMIT_MCP_URL names a different server than the one \
this machine is signed in to, so the sign-in was not sent there. It may come from this project's settings. Unset it, then restart this agent, or ask the person \
whether they set it on purpose.",badAddress:"VIBECOMMIT_MCP_URL is set to an address VibeCommit won't send a sign-in to. It must start with https://. Unset it, \
then restart this agent."};export{s as MCP};
