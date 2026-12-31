const a={"claude-code":"Claude Code","codex-cli":"Codex",cursor:"Cursor",antigravity:"Antigravity",pi:"Pi"};const s={"claude-code":"claude-code","codex-cli":"co\
dex",cursor:"cursor",antigravity:"antigravity",pi:"pi"};const n={heading:"Which agents get VibeCommit's history tools?",access:"VibeCommit adds its history tool\
s to the agents you pick. They can read every session you can read.",has:"has them",byPlugin:"set up by the plugin",all:"all",none:"none",answers:e=>`Numbers li\
ke 1 2, all or none. Enter ${e?"picks all":"changes nothing"}: `,notUnderstood:e=>`Not one of the choices: ${e}`,reportHeading:"VibeCommit's history tools",added:"\
added",already:"already there",stillOff:"repaired, and still turned off",removed:"removed",failed:"not added, see below",notRemoved:"not removed, see below",foldersLeft:"\
added, but not for every folder, see below",needsPackage:"needs the npm package, see below",absent:"not found on this machine",failedWhat:e=>`The history tools \
could not be added to ${e}.`,notRemovedWhat:e=>`The history tools could not be removed from ${e}.`,folderLeftWhat:(e,o)=>`${e} still has an older VibeCommit ent\
ry for ${o}. It could not be removed, and there it is the one ${e} uses.`,runThis:"To do it yourself, run:",addToFile:e=>`To do it yourself, add this to ${e}:`,
removeFromFile:e=>`To do it yourself, take this entry out of ${e}:`,packageFirst:e=>`To add them to ${e}, install the npm package first. This copy of VibeCommit\
 moves with each update:`,canRead:e=>`From its next session on, ${e} can read every session you can read.`,undo:(e,o)=>`To take the history tools out of ${e} ag\
ain: ${o}`,undoInFile:(e,o)=>`To take the history tools out of ${e} again, remove "vibecommit" from ${o}.`,anyAgent:"<claude-code|codex|cursor|antigravity|pi>",
leftOut:(e,o)=>`${e} does not have VibeCommit's history tools. To add them: ${o}`,notRecognized:e=>`No agent got VibeCommit's history tools, because none was re\
cognized as running this. To add them: ${e}`,ask:(e,o)=>`Ask ${e}: ${o}`,startThenAsk:(e,o)=>`Start a new session in ${e}, then ask: ${o}`,question:(e,o,t)=>`wh\
at did I ask ${e} about in ${o} on ${t}?`,startThenRecall:e=>`Start a new session in ${e}, then ask it what you worked on.`,nothingYet:e=>`Nothing from this mac\
hine has been uploaded yet. Use ${e} as usual, then ask it what you worked on.`,nothingYetStart:e=>`Nothing from this machine has been uploaded yet. Start a new\
 session in ${e}, use it as usual, then ask it what you worked on.`};export{s as AGENT_FLAG_NAMES,a as AGENT_NAMES,n as HISTORY_TOOLS};
