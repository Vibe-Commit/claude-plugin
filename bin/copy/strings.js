import{EXIT as d}from"../exit.js";import{INGEST_TOKEN_PREFIX as u}from"../credential.js";const g={usage:"vibecommit <command> [options]",tagline:"Record coding-\
agent sessions (Claude Code, Codex, Cursor, Antigravity, Pi) against the commits they produced.",short:{connect:"Choose which repositories to capture. Signs in \
if needed.",backfill:"Upload earlier sessions still on this machine. Optional.",auth:"Sign in again, or replace this machine's credential.",status:"Show what is\
 captured and when it last uploaded.",scan:"List repositories coding agents ran in. Uploads nothing.",why:"Show the conversations behind the commits that change\
d a line.",read:"Write a recorded conversation to a file you can search.",resume:"Go on with a recorded session, in this agent or another.",report:"Show this re\
pository's capture coverage.",off:"Stop capturing a repository: this one, or one you name.",erase:"Erase a recorded session, or cancel an erase that is waiting.",
machines:"List what is signed in to your account, and end a sign-in.",integrations:"Set up GitHub Copilot or CodeRabbit to read the record in a review.",finalize:"\
Close a finished session so its last commits can be recorded."},startHereLabel:"Start here:",startHereCommand:"vibecommit connect",helpOneLabel:"Help for one co\
mmand:",helpOneCommand:"vibecommit help <command>",commands:{auth:"Sign in again, or replace this machine's credential. It saves the credential and then prints \
the next step. It does not choose what to capture: that is connect's job.",connect:"Choose the repositories to capture, from any folder, and connect them. On a \
machine with no credential it signs you in after you say yes, unless you choose g, which signs in first to read your account's grants.",scan:"List the repositor\
ies coding agents have been used in on this machine. Uploads nothing and changes no setting.",backfill:"Upload earlier coding-agent sessions still on this machi\
ne, for the repositories you chose. Asks first in a terminal. Some of the commits they made can be linked to them. For those, the commit's ID and the paths of t\
he files it changed go up too.",status:"Show whether capture is on for this repo, or for this machine outside a repo, and when it last succeeded.",off:"Stop cap\
turing a repository: this one, or one you name.",why:"Show the recorded conversations behind the commits that changed a line or a range of lines.",read:"Write a\
 recorded conversation to a file in this workspace, so an agent can search it and read one turn at a time. The folder is never committed.",resume:"Go on with a \
recorded session in Claude Code, Codex, Cursor, Antigravity or Pi, on any computer you are signed in on. With no conversation it lists the recent ones of this r\
epository to pick from. Run by an agent, or with no terminal, it takes the newest one that isn't running and prints the command that opens it.",report:"Show thi\
s repository's capture coverage.",erase:"Erase a recorded session: its text and its title. In a terminal it asks first and deletes at once. Run by an agent, or \
with no terminal, it hides the session at once and deletes it 24 hours later, and until then it can be cancelled. Your agent's own transcript file is not touche\
d.",machines:"List the machines and agents signed in to your account: what each can do, when it signed in and with which key. `revoke` ends a sign-in and blocks\
 its SSH key. `allow` lets that key sign in again.",integrations:"Connect GitHub Copilot or CodeRabbit to repositories so it can read the record while it review\
s a pull request. With no arguments it lists the connections and when each last read. `connect` makes the token and sets the bot up, `check` says whether Copilo\
t's setup is all there, and `disconnect` ends the token at once and then cleans up.",finalize:"Close a finished session's last turn so commits made in it can be\
 recorded."},docsUrl:"https://vibecommit.ai/docs/what-we-upload",verbs:{connect:{usage:"vibecommit connect [owner/repo | owner/ | .]... [--agents <list>] [--git\
hub <account>] [--device] [--sign-in] [--no-backfill] [--typed] [--local | --cloud] [--read-old-sessions] [--upload-history <repositories>]",options:[["--agents",
"The agents that get VibeCommit's history tools: claude-code, codex, cursor, antigravity, pi, or several with commas. They can read every session you can read."],
["--github","The GitHub account to sign in as. A machine signed in as another one switches to it."],["--device","Sign in with a code approved on another device,\
 for a machine with no browser."],["--no-backfill","This run sends no check and offers no earlier sessions."],["--sign-in","Make this machine's sign-in again, a\
fter your choices are saved."],["--typed","Use the typed prompt even on a terminal, for a screen reader."],["--local","Record only on this computer from now on,\
 with no account. It needs @vibe-commit/local and deletes the cloud sign-in here."],["--read-old-sessions","In local mode, also read the sessions that are still\
 on this computer from before, in the background, with no question."],["--cloud","Record to your VibeCommit account again, on a computer that is in local mode."],
["--upload-history","With --cloud: upload what was recorded in local mode in these repositories, with no question. Several with commas."]],exits:[["0","Done, or\
 stopped at q, Esc, an empty typed answer, or a No."],["1","Failed, cancelled with Ctrl+C, a replacement credential was declined, or an agent named with --agent\
s did not get the tools."],["2","Bad arguments, or --device without a terminal."],["3","No credential could be saved, this machine's credential is not accepted,\
 or the sign-in still waits for approval on GitHub. In local mode: an older copy of VibeCommit keeps it from recording."]]},auth:{usage:"vibecommit auth [--gith\
ub <account>] [--stdin | --paste | --device]",options:[["--github","The GitHub account to sign in as. A machine signed in as another one switches to it."],["--s\
tdin","Read the credential from standard input and stop after saving it."],["--paste","Skip the browser and paste a credential made in Settings."],["--device","\
Sign in with a code approved on another device."]],exits:[["0","Credential saved."],["1","No credential was saved, or the sign-in still waits for approval on Gi\
tHub."],["2","Bad arguments, such as a credential passed as an argument, or --device without a terminal."]]},scan:{usage:"vibecommit scan [--json]",options:[["-\
-json","Print one JSON document instead of text."]],exits:[["0","Repositories found."],["2","Bad arguments."],["4","None found."]]},backfill:{usage:"vibecommit \
backfill",options:[],noOptions:"None of its own. Only the global flags: `--no-color` turns off colour, and `-h` prints this help.",exits:[["0","Done, declined a\
t the question, or interrupted with Ctrl+C."],["1","The server stopped the run, could not be reached or refused this machine's credential, or it could not run. \
Nothing already sent is lost; run it again to resume."],["2","An argument it does not take."],["3","Not connected."],["4","Nothing to upload."]]},status:{usage:"\
vibecommit status [--json]",options:[["--json","Print one JSON document instead of text."]],exits:[["0","Reported."],["1","Failed."],["2","Bad arguments."],["3",
"Not connected."]]},off:{usage:"vibecommit off [owner/repo | owner/ | --local --delete [--cancel]]",options:[["--local","With --delete: what was recorded on thi\
s computer in local mode."],["--delete","With --local: delete all of it, and take the hooks out. Run by an agent, it waits 24 hours."],["--cancel","With those t\
wo: take it back while it waits."]],note:"Its one argument is a repository, as owner/repo, or a whole owner, as owner/. Inside a repo it can be left out.",exits:[
["0","Stopped, or nothing to do."],["1","Failed."],["2","Bad arguments."]]},erase:{usage:"vibecommit erase [--cancel] [--local] <conversation>",note:"The conver\
sation is an ID, from your agent's answer.",options:[["--cancel","Cancel an erase that is still waiting. The session can be read again."],["--local","Erase what\
 was recorded in local mode on this computer, also after a switch to an account."]],exits:[["0","Erased, hidden until it is deleted, cancelled, or declined at t\
he question."],["1","Failed, or the session is not yours to erase."],["2","Bad arguments."],["3","Not signed in, or this machine was revoked."]]},machines:{usage:"\
vibecommit machines [revoke <machine> | allow <machine>]",options:[],noOptions:"None. A machine is named by its ID, short or full, or by its name.",exits:[["0",
"Listed, revoked, allowed, or declined at the question."],["1","Failed, or no machine has that ID or name."],["2","Bad arguments, or more than one machine match\
es."],["3","Not signed in, or this machine was revoked."]]},integrations:{usage:"vibecommit integrations [connect <bot> | check copilot | disconnect <bot>] [--r\
epo owner/name]",note:"A bot is copilot or coderabbit. connect makes a token and sets the bot up, and never prints the token. CodeRabbit needs CODERABBIT_API_KE\
Y. Copilot needs gh 2.93.0 or later. CodeRabbit has read the record in real reviews. Copilot has not been tried yet.",options:[["--repo","The repository, as own\
er/name. Copilot takes one. CodeRabbit takes up to 10 at a time, one --repo each, all in one GitHub account. Run it again to add more."],["--renew","With connec\
t: put in a new token, ending the old one at once."]],exits:[["0","Done, listed, or declined at the question."],["1","Failed, refused, or check found something \
missing."],["2","Bad arguments."],["3","Not signed in, or this machine was revoked."]]},read:{usage:"vibecommit read <conversation> [--turns a-b] [--view compac\
t|prompts] [--local]",options:[["--turns","Only these turns, as a number or a range, like 12-15. Default: every turn."],["--view","compact (default): each promp\
t, its tool calls and the final answer. prompts: the prompts only."],["--local","Read what was recorded in local mode on this computer, also after a switch to a\
n account."]],exits:[["0","The file was written."],["1","Failed, or stopped at the read limit. An earlier file is kept."],["2","Bad arguments."],["3","Not signe\
d in."]]},resume:{usage:"vibecommit resume [<conversation>] [--in <agent>]",options:[["--in","The agent to go on in: claude-code, codex, cursor, antigravity or \
pi. Default: it asks, or takes the agent that runs it."]],exits:[["0","The session was opened, or the command that opens it was printed."],["1","Failed, or stop\
ped at the read limit. The same command goes on."],["2","Bad arguments."],["3","Not signed in."]]},why:{usage:"vibecommit why <file>:<line>[-<end>] [--json] [--\
local]",options:[["--json","Print one JSON document instead of text."],["--local","Ask what was recorded in local mode on this computer, also after a switch to \
an account."]],exits:[["0","Answered."],["1","Failed."],["2","Bad arguments."],["3","Not connected."],["4","No conversation recorded for those lines, or they we\
ren't looked up."]]},report:{usage:"vibecommit report [--since <date>] [--ref <ref>] [--json]",options:[["--since","Start of the window, as YYYY-MM-DD. Default:\
 the last 7 days."],["--ref","The branch or commit to count. Default: the current branch."],["--json","Print one JSON document instead of text."]],exits:[["0","\
Reported."],["1","Failed."],["2","Bad arguments."],["3","Not connected."],["4","The window is empty: nothing to report."]]},finalize:{usage:"vibecommit finalize\
 [--session <id> | --latest] [--force]",note:"With no option, closes the one recent session, or lists them to choose from.",options:[["--session","The session t\
o close."],["--latest","The most recent session, when only one is recent."],["--force","Skip the check that the transcript has stopped changing. Only for a sess\
ion that is over."]],exits:[["0","Closed (the server confirmed the last turn is recorded), or nothing closed (Enter at the list)."],["1","Failed or cancelled (C\
trl+C, ten misses at the list): not a git repository, a transcript that cannot be read, a credential that is no longer accepted, or a delivery that failed."],["\
2","Bad arguments, or several sessions with no terminal. Also an unknown or still-running session, several recent sessions for --latest, or a Codex session id t\
hat more than one transcript has."],["3","Not connected: this repo is not captured, or this machine has no credential."],["5","Delivered, but the server did not\
 confirm it. Treat it as not closed."]]}},optionsLabel:"Options:",noOptions:"None. It takes no arguments.",exitCodesLabel:"Exit codes:"};const w={usageLabel:"Us\
age:",commandsLabel:"Commands:",docsLabel:"Docs:",unknownCommandWhat:e=>`\`${e.length>40?`${e.slice(0,39)}\u2026`:e}\` is not a vibecommit command.`,unknownCommandFix:"\
See the commands:",unknownCommandHelp:"vibecommit --help"};const h=new Intl.NumberFormat("en-US");function l(e){if(e.length===0)return"";const t=e.slice(0,3).join(
", ");return e.length>3?`${t} and ${e.length-3} more`:t}const m={not_member:"you're not a member of the organization that owns it",no_github_access:"GitHub hasn\
't given you access",github_not_confirmed:"GitHub hasn't confirmed your access yet (usually a minute)",installation_suspended:"its GitHub connection is suspende\
d",other_personal_owner:"another person's GitHub account owns it",unowned:"no organization owns it",not_github:"folders and non-GitHub remotes stay visible only\
 to you"};const y={onForRepo:"Capture is on for this repository.",offForRepo:"Capture is off for this repository.",neverSent:"No session has been recorded yet.",
repoLabel:"repo",uploadLabel:"upload",uploadValue:e=>{const t=e.bytes<1024?`${e.bytes} ${e.bytes===1?"byte":"bytes"}`:e.bytes<1048576?`${(e.bytes/1024).toFixed(
1)} KiB`:`${(e.bytes/1048576).toFixed(1)} MiB`;const o=`${e.sessions} ${e.sessions===1?"session":"sessions"} with unsent turns, ${t}`;const n=e.ackAge===null?"n\
othing confirmed yet":`last confirmed ${e.ackAge}`;const i=e.problem==="no_answer"?"the server did not answer":e.problem==="credential"?"the server did not acce\
pt this machine's credential":e.problem==="error"?"it stopped on an error":null;if(e.notInAccount)return`waiting \xB7 ${e.sessions===0?"":`${o} \xB7 `}not on in\
 your account: ${e.notInAccount}`;const s=e.attemptAge===null||i===null?null:`last attempt ${e.attemptAge}: ${i}`;switch(e.state){case"up_to_date":return e.ackAge===
null?"up to date":`up to date \xB7 ${n}`;case"sending":return`sending \xB7 ${o} \xB7 ${n}`;case"waiting_to_retry":return`waiting to retry \xB7 ${o} \xB7 ${s??n}`;case"\
not_running":return`not running \xB7 ${o} \xB7 ${s??n}`}},uploadNotRunning:"It retries on your next agent turn.",uploadCommits:(e,t,o,n,i)=>[...e>0?[`${e} commi\
t ${e===1?"record":"records"} waiting to upload${i?", retrying":""}`]:[],...t>0?[`${t} refused by the server`]:[],...n>0?[`${n} dropped, not uploaded`]:[],...o>
0?[`${o} stored without line hashes`]:[]].join(", ")+".",basisLabel:"why on",basisOwner:(e,t=0)=>t===0?`all of ${e}/ is on`:`all of ${e}/ is on except ${t} ${t===
1?"repo":"repos"} turned off`,basisRepo:"this repo is on",basisClone:"this clone only",basisAccountOnly:"granted on your account, not on this machine",routeLine:(e,t,o)=>{
const n=t??"the organization that owns it";if(e==="team")return`Captures go to ${n}`;if(e==="team_unsynced"){return`Captures go to ${n} \xB7 only you can read them\
 until GitHub's access list arrives (usually a minute)`}const i=o??"the organization that owns it";const s={sharing_off:`you stopped sharing with ${i}`,org_paused:`${i}\
 is paused`,org_deleting:`${i} is being deleted`};const a=s[e]??m[e];return a===void 0?"Captures go to your Personal account":`Captures go to your Personal acco\
unt \xB7 ${a}`},routeUnavailable:"Couldn't check where this repository's captures go.",onHereOnly:(e,t)=>`It's on here but not in your account${t===null?", so y\
our account takes nothing from it.":`. What has been written here since ${t} stays on this computer and isn't uploaded for it.`}${e===null?"":` If you want its \
sessions uploaded${t===null?"":" again"}, turn it on there too: ${e}`}`,waitForAccountNew:(e,t,o)=>{const[n,i,s]=t===1?["is","its","it"]:["are","their",t===2?"b\
oth":"them"];return`${e} ${n} on here but not in your account, so ${i} sessions are waiting on this computer.${o===null?"":` If you want them uploaded, turn ${s}\
 on there too: ${o}`}`},waitForAccount:(e,t,o)=>{const[n,i,s,a]=t===1?["is","its","it","it"]:["are","their","them",t===2?"both":"them"];return`${e} ${n} on here\
 but not in your account. What is written there meanwhile stays on this computer and isn't uploaded for ${s}.${o===null?"":` If you want ${i} sessions uploaded \
again, turn ${a} on there too: ${o}`}`},accountLabel:"on account",accountNotHere:e=>`not on this machine \xB7 to capture them here, run: ${e}`,pendingLabel:"to \
send",pendingRefusedLabel:"refused",pendingValue:e=>`${e} ${e===1?"change":"changes"} not yet sent to your account \xB7 sent at the next sync`,pendingRejectedValue:e=>`${e}\
 ${e===1?"change":"changes"} your account didn't accept \xB7 report this: github.com/Vibe-Commit/claude-plugin/issues`,accountSaving:e=>{const t=e.split("\n");return`\
Saving this machine's repository choices to your VibeCommit account: ${t.length>3?`${t.slice(0,2).join(", ")} and ${t.length-2} more`:t.join(", ")}.`},offMachine:"\
Capture is not on for any repository on this machine.",ownersLabel:"owners",reposLabel:"repos",offLabel:"off",foldersLabel:"folders",noRemoteClone:e=>`${e}  (no\
 remote)`,missingClone:e=>`${e}  (clone not found)`,refusedFolderLabel:"refused",refusedFolder:e=>`${e}  (not captured)`,refusedFolderWhy:"a folder at the same \
path was uploaded first from another member's machine, so this folder's sessions are not captured here",undecidedLabel:"not chosen",undecidedHint:e=>`recent ses\
sions touched these and nothing was captured \xB7 to choose, run: ${e}`,ownerTail:"all its repos, including ones you clone later",changeLabel:"Change what is ca\
ptured",turnOffInside:"Turn one repo off, run inside it",lastSuccessLabel:"last sent",dashboardLabel:"dashboard",repoToplevel:(e,t)=>`${e} (git toplevel ${t})`,
lastSuccessValue:e=>e,credentialEnding:(e,t)=>`This machine's credential ends ${e}. Run \`${t}\` to renew it.`,credentialEndingEnv:e=>`VIBECOMMIT_TOKEN ends ${e}\
. Replace its value before then.`,grantsUnreadable:e=>`~/.vibecommit/grants.json can't be read, so capture is stopped on this machine for every repository that \
has a remote. Fix the file or move it aside, then run \`${e}\`.`,agentHooksNeedUpdate:(e,t)=>`${e}'s hooks need an update: run ${t}.`,agentNotSetUp:(e,t)=>`${e}\
 isn't set up yet. To record it, run ${t}.`,noAgentHooks:e=>`No coding agent on this machine has VibeCommit's hooks yet: run ${e}.`,commitHooksStale:(e,t)=>e===
1?`Commit hooks in 1 clone point at a removed vibecommit: run ${t}.`:`Commit hooks in ${e} clones point at a removed vibecommit: run ${t}.`,setupUnknown:e=>`Cou\
ldn't check this machine's setup: ${e}.`,setupUnfinishedHeading:"Setup isn't finished on this machine.",setupUnfinishedWhy:"No credential file, and VIBECOMMIT_T\
OKEN is not set in this shell.",setupUnfinishedFix:e=>`Finish it with \`${e}\`.`,commitHooksOff:e=>`Commit hooks are off in this repository, so a commit can sta\
y without a link to its session. Run \`${e}\` here to add the hooks.`,commitHooksForeign:e=>`This clone has its own commit hook, so VibeCommit's is not installe\
d here. Run \`${e}\` here to chain it.`,credentialShadowed:"VIBECOMMIT_TOKEN is set and takes precedence over the credential saved on this machine. Unset it to \
use the saved one.",writtenOff:(e,t)=>`${h.format(e)} ${e===1?"byte":"bytes"} of transcript from ${t===1?"1 session":`${t} sessions`} could not be sent and were\
 skipped. They will not be sent later.`,heldAtEnd:(e,t)=>`${h.format(e)} ${e===1?"byte":"bytes"} of transcript from ${t===1?"1 session that has":`${t} sessions \
that have`} ended could not be sent and have not been sent since.`,resumeDamaged:e=>`${e===1?"1 session":`${e} sessions`} opened with \`vibecommit resume\` ${e===
1?"is":"are"} not recorded: the lines that mark the conversation loaded into it are damaged, and sending it could record that conversation a second time. A new \
session is recorded as usual.`,openTail:(e,t)=>`${e===1?"1 session has":`${e} sessions have`} ended with the last turn still open, so commits made in that turn \
are not recorded. Run \`${t}\` to close it.`,commitsWaiting:e=>`${e} ${e===1?"commit is":"commits are"} waiting for a turn to close before ${e===1?"it can":"the\
y can"} be recorded.`,discardedStale:e=>`${e} waiting commit ${e===1?"line":"lines"} older than 7 days ${e===1?"was":"were"} discarded (no session claimed ${e===
1?"it":"them"}).`,droppedCommits:(e,t)=>`The commit hook could not link ${e} ${e===1?"commit":"commits"} in this repository to a session${t>0?` (${t} while seve\
ral sessions were live)`:""}.`,inferredSkipped:(e,t,o,n)=>{const i=(a,r)=>`${a} ${a===1?"squash":"squashes"} made with git reset could not be linked (${r}).`;const s=(a,r)=>`${a}\
 ${a===1?"pair":"pairs"} from a squash made with git reset ${a===1?"was":"were"} ${r}.`;return[e>0?i(e,"too many commits"):"",t>0?i(t,"a sha256 repository"):"",
o>0?s(o,"given up on and discarded (the server kept acknowledging less than was sent)"):"",n>0?s(n,"discarded after 7 days with no acknowledgement"):""].filter(
a=>a!=="").join(" ")},inferredUnacknowledged:e=>e===0?"":`${e} ${e===1?"pair":"pairs"} from a squash made with git reset ${e===1?"is":"are"} spooled, waiting fo\
r the server to confirm them.`,leanHeld:(e,t,o)=>{const n=[];if(e>0)n.push(`${e} ${e===1?"commit":"commits"}`);if(t>0)n.push(`${t} ${t===1?"rewrite pair":"rewri\
te pairs"}`);if(o>0)n.push(`${o} ${o===1?"inferred pair":"inferred pairs"}`);if(n.length===0)return"";const i=n.length===1?n[0]:`${n.slice(0,-1).join(", ")} and\
 ${n[n.length-1]}`;const s=n.length===1&&e+t+o===1?"is":"are";return`${i} ${s} held because the full request was too large to send; not sent.`},liveStuck:(e,t,o,n=[])=>{
const i=`${t} live ${t===1?"session":"sessions"} (${l(n)})`;const s=o>0?`, including ${o} ${o===1?"commit":"commits"}`:"";return`${h.format(e)} ${e===1?"byte is":
"bytes are"} held from ${i}${s}; the oldest has waited over 30 minutes. Capture keeps retrying; anything held past 24 hours is written off instead.`},heldIdle:(e,t,o,n,i=[])=>{
const s=t===1?`session ${l(i)}`:`${t} sessions (${l(i)})`;const a=o>0?`, including ${o} ${o===1?"commit":"commits"}`:"";const r=t===1?`If that session is finish\
ed, run \`${n}\`, which tries to send them and, if that works, closes it`:`If a session above is finished, run \`${n}\`, which tries to send its bytes and, if th\
at works, closes it`;return`${h.format(e)} ${e===1?"byte":"bytes"} held from ${s}${a}, with no hook in over 30 minutes. ${r}; anything held past 24 hours is wri\
tten off instead.`},fixCommandLabel:"To reconnect, run",turnOffLabel:"Turn capture off for this repo",revokeLabel:"Revoke this machine's credential",revokeMachineLabel:"\
Revoke this machine"};const b={recap:e=>`Capture is on for ${e}.`,noBackfillRecap:"Earlier sessions were not offered (--no-backfill).",nextStep:e=>`Next: start \
a coding-agent session in one of them, then run ${e} to see it arrive.`,nextStepHere:e=>`Next: start a coding-agent session here, then run ${e} to see it arrive\
.`,consentHeading:"VibeCommit uploads your coding-agent transcripts for this repo.",consentHeadingPicker:"VibeCommit uploads your coding-agent transcripts for t\
he repositories you choose.",consentScope:"The choice covers future clones of these repositories too, adds commit hooks to each clone where it can, and is saved\
 to your VibeCommit account so your other machines running VibeCommit 0.8.0 or later can offer it.",consentDetail:"That means the full text of the session: your\
 prompts, the agent's replies, the arguments to every tool call, the file contents inside Edit records, and the output of commands it ran. File paths include pr\
ivate-repo paths.",consentScrubber:"A scrubber removes known secret formats (AWS keys, GitHub tokens, OpenAI and Anthropic keys, and similar). It is a pattern l\
ist, not a general secret detector: a secret it has no pattern for is uploaded. Nothing else is left out for where it came from: files the session opened outsid\
e the repository, and work it did in another repository, are uploaded with it, and everyone who can read this repository's sessions can read them.",consentCommits:"\
Not only the transcript. Commits you make in this repository are uploaded too, whether or not a session is recording: the commit ID and its parents, when it was\
 made, the ID of any agent session running when you committed, and the path of every file the commit changed, as git lists them. The scrubber does not run on th\
ose paths. A commit made while a session is recording also goes with the session it was linked to, how that link was made, and sometimes the commit's place in t\
he transcript. The name of the branch you are on (left out if the scrubber recognizes a secret in it), the ID of the commit checked out and a short keyed hash o\
f the checkout's folder path go with each session, even if you never commit. Short keyed hashes of the lines a commit adds, and of that folder path, can go with\
 a commit too. The lines themselves are not sent with it, but we hold the key, so a hash is not encryption. Merges, very large commits and shallow or partial cl\
ones send less. If you amend, rebase, or squash with git reset, the ID of the commit you replaced goes with them \u2014 that commit may never have left this machine,\
 and git will eventually delete it from here. A squash made with git reset also sends a hash of the combined change.",consentDocsLabel:"More about what we uploa\
d:",consentBundleLabel:"The published client is here:",consentPrompt:"Continue?",declined:"Not connected. Nothing was uploaded.",capturing:"Recording this sessi\
on\u2026",doneHeading:"Connected.",doneUrlLabel:"View this session",consentAnswers:"[y/N]",nameWhy:"Name a repository as owner/repo, every repository of an owne\
r as owner/, or the folder you're in as a dot.",hereIsHome:"A dot is the folder you're in, and that is your home folder. Run it in a project's folder.",hereGoesAlone:"\
The folder you're in has no remote, so it is added on its own. Run it again with nothing but the dot.",argsConflictWhat:"`connect` takes names or `--typed`, not\
 both.",argsConflictWhy:"The names already answer the picker, so the typed prompt has nothing to ask.",argsConflictFix:"Run it without `--typed`:",alreadyConnected:e=>`\
Capture is already on for ${e} (this repo).`,alreadyConnectedLocal:"Capture is already on for this repository.",grantsUnreadableWhat:"Capture can't be turned on\
: ~/.vibecommit/grants.json can't be read.",grantsUnreadableWhy:"Capture is stopped on this machine for every repository that has a remote until the file is rea\
dable. Nothing was written to it.",grantsUnreadableFixLabel:"Fix the file or move it aside, then run:",credentialNeededWhat:"This machine has no ingest credenti\
al.",credentialNeededWhy:"Consent is recorded for this repository, but nothing can be uploaded without a credential for this machine.",noLongerAccepted:"This ma\
chine's credential is no longer accepted. Signing in again.",replacingIt:"Replacing it.",faultyFileQuit:e=>`No choice was saved. This machine's credential file \
can't be used: run ${e} and press Enter to replace it.`,deviceNeedsTerminalFix:"Run this in a terminal:",signInFailedFix:"Sign in again, in a browser or with a \
code:",doneForRepo:e=>`Capture is on for ${e}. Nothing else to do.`,capturedForRepoNothingSent:e=>`Capture is on for ${e}.`,stopLabel:"To stop",noTranscriptWhat:"\
No recent Claude Code session was found for this repository.",noTranscriptWhy:"Consent is recorded, but nothing was sent as a check: connect looks only at Claud\
e Code sessions from the last 30 minutes. Capture starts on its own the next time Claude Code runs here.",noTranscriptFix:"Nothing to fix. Start a session, then\
 check:",staleTranscript:e=>`Your latest session here was last active ${e}, so nothing was sent as a check.`,checkWithheld:"Nothing was sent as a check: capture\
 is off for this repository now.",checkWithheldAfterSend:"Capture is off for this repository now. The check had already started, so part of your latest session \
was sent.",checkSkipped:"Nothing was sent as a check this time. Your sessions here are uploaded as you work.",holdWhat:"The server is holding this repo's captur\
es for now.",holdBuffered:"Nothing is lost: turns stay on this machine and upload in order once the server takes them."};const $={installed:e=>`Commit capture i\
s on for this clone (${e}). Commits are recorded as they happen, including ones made by \`make\`, \`gh\`, an alias or a script.`,chained:e=>`Commit capture is o\
n for this clone (${e}). You already had a \`post-commit\` hook \u2014 it was kept and still runs first; ours runs after it.`,already:"Commit capture was alread\
y on for this clone.",perCloneNpm:"A later granted clone gets its commit hook from SessionStart or its first upload, unless it has a hook of its own or a core.h\
ooksPath.",perCloneLocal:"A later granted clone gets its commit hook when an agent works there, unless it has a hook of its own or a core.hooksPath.",perClonePlugin:e=>`\
The plugin adds no git hooks by itself: run \`${e}\` in another clone to record its commits there.`,hooksPathWhat:"Commit capture could NOT be installed for thi\
s clone.",hooksPathWhy:e=>`This repository sets \`core.hooksPath\` to ${e}, so git ignores \`.git/hooks\` entirely and a hook installed there would never run. Tra\
nscript capture is unaffected; only commit observation is.`,hooksDirUnwritable:"the .git/hooks folder is not writable",hooksPathFixLabel:"Fix, either one:",hooksPathFixUnset:"\
git config --unset core.hooksPath",hooksPathFixManual:e=>`or add \`${e}\` to your existing post-commit hook`,failedWhat:"Commit capture could NOT be installed f\
or this clone.",failedWhy:e=>`Writing the \`post-commit\` hook failed: ${e}. Transcript capture is unaffected; only commit observation is.`};const v={beat:"Sett\
ing up capture...",commitRow:(e,t)=>`${e} ${e===1?"clone":"clones"}${t>0?`, ${t} of them after your own hook`:""}`};const k={installed:(e,t)=>`Session capture i\
s on for ${e}. Registered Stop, PreCompact and SessionEnd in ${t}.`,already:(e,t)=>`Session capture was already on for ${e}; refreshed the command in ${t}.`,kept:e=>`\
Any hooks you already had are untouched and still run \u2014 ${e}'s config was added to, never replaced.`,codexTrust:"Codex asks you to trust new hooks the next\
 time it starts \u2014 until you do, it will not run them.",piReload:"Pi loads VibeCommit's add-on the next time it starts. In a Pi that is open now, type /relo\
ad.",piElsewhere:e=>`Pi is set to keep its sessions in ${e} (\`sessionDir\` in its settings.json). VibeCommit doesn't read that folder, so they are not recorded. \
To record them, take \`sessionDir\` out, or set PI_CODING_AGENT_SESSION_DIR to the folder in your shell profile.`,refusedWhat:e=>`Session capture could NOT be s\
et up for ${e}.`,refusedWhy:(e,t)=>`${e} was left exactly as it is (${t}). Rewriting a file we cannot read, or cannot merge our hooks into, would lose what is i\
n it now.`,refusedFixLabel:"Fix:",refusedFix:(e,t)=>`fix the problem with ${e} named above, then run \`${t}\` again`,failedWhat:e=>`Session capture could NOT be\
 set up for ${e}.`,failedWhy:(e,t)=>`Writing ${e} failed: ${t}. Commit capture and any agent already configured are unaffected.`,rowAdded:"added",rowAlready:"al\
ready set up",rowFailed:"failed, see below",rowRefused:"refused, see below",keptOnce:"Hooks you already had were kept and still run.",failedFix:e=>`Fix its perm\
issions, then run ${e}.`,proof:e=>`The next ${e} session in any of them is captured.`,unwritableWhat:e=>`Session capture cannot be updated for ${e}.`,unwritableWhy:e=>`\
The folder that holds ${e} is not writable, so this machine cannot register capture there.`};const C={foreignWhat:"Another program owns the `vibecommit` command\
.",foreignWhy:e=>`\`vibecommit\` on your PATH resolves to ${e}, which belongs to the npm package \`vibecommit\` (a different project). Ours is \`@vibe-commit/captu\
re\`. Hook capture is unaffected \u2014 it runs by path \u2014 but \`why\`, \`report\` and \`status\` will run the other program.`,absentWhat:"The `vibecommit` \
command is not on your PATH.",absentWhy:"Hook capture is unaffected \u2014 the plugin runs the binary by path \u2014 but typing `vibecommit status`, `why` or `report` wil\
l not find it.",fixLabel:"Fix, either one:",fixReplace:"npm uninstall -g vibecommit && npm i -g @vibe-commit/capture",fixInstall:"npm i -g @vibe-commit/capture",
fixDirectLabel:"or invoke ours directly:",fixDirect:"node ~/.claude/plugins/vibecommit/bin/index.js connect"};const T={opening:"Opening your browser to sign in\u2026",
manualLabel:"Open this URL to finish signing in:",waiting:"Waiting for the browser\u2026",done:"Signed in.",browserDone:"Signed in. You can close this tab and r\
eturn to your terminal.",browserRefused:"This request did not match the sign-in waiting in your terminal.",noServerWhat:"VibeCommit could not find the sign-in s\
ervice.",noServerUnreachableWhy:"The server did not answer the request that says where to sign in. It may be down, or this machine may have no route to it.",noServerMalformedWhy:"\
The server answered, but the document that says where to sign in is not one this version can use.",noServerRefusedWhy:"VIBECOMMIT_MCP_URL is set to an address t\
his client will not send a sign-in to. Only https, or http on the loopback, is allowed.",noServerRefusedFix:"Correct it, or remove it to use the default address\
:",noServerRefusedCommand:"unset VIBECOMMIT_MCP_URL",noServerFix:"Check the service, then run:",deniedWhat:"Sign-in was declined.",deniedWhy:"The sign-in screen\
 returned without granting access.",deniedFix:"To try again, run:",timeoutWhat:"Sign-in did not finish in time.",timeoutWhy:"The browser did not come back befor\
e the deadline.",timeoutFix:"To try again, run:",rejectedWhat:"The sign-in service refused this client.",rejectedWhy:"The service did not accept this client's s\
ign-in request.",rejectedFix:"Report this, with the command you ran:",unreachableWhat:"VibeCommit could not reach the sign-in service.",unreachableWhy:"The requ\
est did not complete.",unreachableFix:"Check the connection, then run:",malformedWhat:"The sign-in service returned an unexpected answer.",malformedWhy:"The res\
ponse was not in the form this version can use. No session was stored.",malformedFix:"Report this, with the command you ran:",alreadySignedIn:"Already signed in\
 on this machine.",superseded:"A newer sign-in on this machine finished first, so this one was not saved.",reusedForMint:"Using this machine's existing sign-in;\
 no browser is needed.",signInNotSavedTail:"No sign-in was saved.",choicesSaved:"Your choices are saved.",expiredWhat:"This machine's sign-in has ended.",expiredWhy:"\
The stored sign-in could not be renewed, so nothing could be read. It may have been revoked, or it may simply have run out.",expiredFix:"Sign in again, then run\
 the command again:",busyWhat:"Another VibeCommit command is renewing this machine's sign-in.",busyWhy:"Only one process may renew a sign-in at a time, and the \
one holding it did not finish. Nothing was read and the stored sign-in is unchanged.",busyFix:"Run it again in a moment:"};const x={beat:"Looking for repositori\
es on this machine...",beatDone:"done",found:e=>`Found ${e} ${e===1?"repository":"repositories"} you've used a coding agent in on this machine.`,sessions:e=>`${e}\
 ${e===1?"session":"sessions"}`,since:e=>`since ${e}`,agent:{"claude-code":"Claude Code","codex-cli":"Codex",cursor:"Cursor",antigravity:"Antigravity",pi:"Pi"},
notListed:"Not listed here:",noRemote:(e,t)=>e===1?`1 repo with no remote: run \`${t}\` inside it`:`${e} repos with no remote: run \`${t}\` inside each`,ambiguous:e=>e===
1?"1 session in a folder that can't be matched to one repo":`${e} sessions in folders that can't be matched to one repo`,nonRepo:e=>e===1?"1 session in a folder\
 that isn't a git repository":`${e} sessions in folders that aren't git repositories`,gitSilent:e=>e===1?"1 session in a folder where git didn't answer (try aga\
in)":`${e} sessions in folders where git didn't answer (try again)`,missingFolder:e=>e===1?"1 session in a folder that no longer exists":`${e} sessions in folde\
rs that no longer exist`,pathReused:e=>e===1?"1 session older than its clone's reflog (possibly a reused folder)":`${e} sessions older than their clone's reflog\
 (possibly a reused folder)`,noReflogOne:e=>`1 clone with no reflog: ${e} (backfill skips it)`,noReflogMany:e=>`${e} clones with no reflog (backfill skips them)\
:`,unindexed:e=>e===1?"1 Codex session missing from its thread index":`${e} Codex sessions missing from its thread index`,unreadable:(e,t)=>t===null?`${e} sessi\
ons couldn't be read`:`${e} sessions couldn't be read (${t})`,next:"Choose what is captured:",none:"No coding-agent sessions were found on this machine.",noneListable:"\
No repository could be listed from the sessions on this machine.",noneNext:"Choose owners or repos anyway:"};const c={isOff:(e,t,o,n)=>`${e} has been off since ${t}\
, and ${o===1?"1 session there was":`${o} sessions there were`} written to in that time. ${c.staysHere(e)} ${o===1?"It is":"Each of them is"} uploaded again fro\
m the next prompt typed in it while no answer is running.${n?" In Cursor's command line, from the second.":""}`,wasOff:(e,t,o)=>`${e} was off for a while, on th\
is computer from ${t}. ${c.nobodySince(o)} ${c.staysHere(e)}`,nobodySince:e=>e===1?"1 session there was written to in that time, and no new turn has begun in it\
 since.":`${e} sessions there were written to in that time, and no new turn has begun in them since.`,staysHere:e=>`What was written then stays on this computer\
 and isn't uploaded for ${e.endsWith("/")?`the repositories of ${e} that were off`:e}.`,untilNextPrompt:"You can choose this only until a session's next prompt.",
aYes:e=>`A yes uploads all of it for ${e.length>1||e[0].endsWith("/")?"those repositories":e[0]}: the prompts, the answers and what the tools returned. What was\
 written in those sessions before that goes too, if it isn't uploaded yet.`,question:e=>e===1?"Upload what was written then too?":"Upload what was written then \
too, for all of these?",stays:e=>`It stays on this computer. If you change your mind, run \`${e}\` before you go on with a session.`,inUse:e=>`Another VibeCommi\
t process is using session ${e}, so nothing was changed for it: what was written in it while the repository was off stays on this computer. To be asked once mor\
e, run the same command again before you go on with the session.`,goesLater:e=>`It's uploaded at the latest with each session's next prompt. \`${e}\` uploads it \
now.`,inStatus:(e,t,o)=>{const[n,i]=t===1?["1 session was","it"]:[`${t} sessions were`,"them"];return`${n} written to while ${e} was off, and no new turn has be\
gun in ${i} since. ${c.staysHere(e)}${o===null?"":` If you turned it off by mistake, run \`${o}\` before you go on with ${i}. It asks before it uploads anything\
.`}`},notesUnreadable:e=>`VibeCommit can't read when your repositories were off (${e}). Until it can, nothing is uploaded, and your sessions stay on this comput\
er.`,notesUnreadableWhy:"Keep the file: without it, what was written while a repository was off would be uploaded.",notesUnreadableFix:e=>`chmod 600 ${e}`,localsUnreadable:e=>`\
VibeCommit can't read what you turned on and off in local mode (${e}).`,untilItCan:"Until it can, nothing is uploaded, and your sessions stay on this computer.",
nothingTurnedOn:"So nothing was turned on.",localsDamaged:"The file is damaged. It holds only what you chose in local mode. If you move it away, uploads go on. \
Then what you wrote while a repository was off in local mode, before this version, can be uploaded too. If you go back to local mode, choose your repositories t\
here again.",localsDamagedFix:e=>`mv ${e} ${e}.damaged`,localsDamagedAgent:e=>`The file is damaged. To repair it, run \`${e}\` in a terminal yourself.`,cantNote:e=>`\
Nothing was turned on: VibeCommit can't read or write the file that notes when your repositories were off (${e}).`,cantNoteFix:"Check that the disk has space an\
d that the file belongs to you, then run:",offNotNoted:(e,t)=>`${e} is off, but VibeCommit couldn't note when you turned it off (${t}). Until it can, \`connect\` \
turns nothing on, so that what you write now stays out later too.`};const W={toErase:e=>`To erase one of them: ${e}`,offerHeadingOptional:"Optional: upload earl\
ier sessions too",uploadNoteOptional:["They upload one at a time. Some of the commits they made can be linked to","them. For those, the commit's ID and the path\
s of the files it changed go up","too.","Capture is already on; answering No changes nothing about that."],questionOptional:e=>e===1?"Upload this earlier sessio\
n too? [y/N] ":`Upload these ${e} earlier sessions too? [y/N] `,declinedOptional:e=>`Skipped. Earlier sessions stay on this machine; run ${e} any time to upload\
 them.`,offerHeading:(e,t)=>t?`Earlier sessions are still on this machine for ${e} ${e===1?"repository":"repositories"} you chose.`:`Earlier sessions are still \
on this machine for ${e} of these repos.`,notYetUploaded:e=>`${e} not yet uploaded`,cursorNotUploaded:e=>e===1?"1 Cursor session isn't uploaded: Cursor doesn't \
record the folder a session started in.":`${e} Cursor sessions aren't uploaded: Cursor doesn't record the folder a session started in.`,overSizeNote:e=>e===1?"1\
 session over 50 MiB isn't uploaded.":`${e} sessions over 50 MiB aren't uploaded.`,noReflogNote:(e,t)=>e===1?`1 session in a clone with no reflog isn't uploaded\
: ${t}`:`${e} sessions in a clone with no reflog aren't uploaded: ${t}`,folderGoneNote:e=>e===1?"1 session isn't uploaded: the folder it ran in no longer exists\
, so its repository can't be told.":`${e} sessions aren't uploaded: the folders they ran in no longer exist, so their repositories can't be told.`,gitSilentNote:(e,t)=>`${e===
1?"1 session wasn't checked":`${e} sessions weren't checked`}, because git didn't answer. Run \`${t}\` again to upload what is left.`,recordUnreadableNote:e=>e===
1?"1 Pi session isn't uploaded: what VibeCommit keeps about it can't be read.":`${e} Pi sessions aren't uploaded: what VibeCommit keeps about them can't be read\
.`,uploadNote:["They upload one at a time, the same way new sessions do. Some of the commits","they made can be linked to them. For those, the commit's ID and t\
he paths of","the files it changed go up too."],question:e=>e===1?"Upload this session now? [y/N] ":`Upload these ${e} sessions now? [y/N] `,declined:e=>`Nothin\
g was uploaded. Run \`${e}\` any time.`,notOnThere:"its repository isn't on in your account",notInAccount:(e,t)=>`Not offered: the sessions of ${e}. ${t===1?"It\
 isn't":"They aren't"} on in your account, so nothing of these sessions is uploaded for ${t===1?"it":"them"}.`,nothingToUpload:"Nothing to upload: no earlier se\
ssion on this machine is waiting for a repository you've chosen.",runHeading:e=>e===1?"Uploading 1 session...":`Uploading ${e} sessions, one at a time...`,uploaded:e=>`${e}\
 uploaded`,skipped:(e,t)=>`${e} skipped, ${t}`,held:e=>`${e} held, kept on this machine`,failed:(e,t)=>`${e} failed, ${t}`,stopped:"stopped",parentHeading:e=>`${e}\
 ${e===1?"session was":"sessions were"} run from folders outside a repository.`,parentNote:"Each is read after you say yes, to find the repositories you chose t\
hat it touched, and the folder if you chose one. A session that touched none of them is skipped.",parentRowCounts:e=>`${e} to check`,parentLabel:"outside a repo\
sitory",parentTouchedNothing:"touched nothing you chose",parentOtherRepository:"also worked in a repository, so it isn't kept under the folder",parentBusy:"anot\
her process was writing it",replayStopped:"an earlier turn could not be sent yet",parentFolderRefused:"the folder's repository belongs to someone else",overSize:"\
over 50 MiB",folderDiffers:"folder differs",olderThanClone:"older than the clone",folderNotRecorded:"folder not recorded",couldntBeRead:"couldn't be read",subagentUnreadable:"\
its sub-agent's work couldn't be read",subagentLeft:"its sub-agent's work isn't all sent yet",subagentUnreadableNote:(e,t)=>`A session was held back, because it\
s sub-agent's work can't be read: ${e}. Once it can be, run \`${t}\` again. If it is gone by then, the session goes without it.`,subagentUnreadableMore:e=>`${e}\
 more ${e===1?"session is":"sessions are"} held back for the same reason.`,lastTurnOpenNote:(e,t)=>e===1?`VibeCommit can't tell whether the last answer in 1 ses\
sion is finished, so its last turn isn't listed yet. If the session goes on, the next \`${t}\` adds it. If not, run this in the folder where the session ran:`:`\
VibeCommit can't tell whether the last answer in ${e} sessions is finished, so their last turns aren't listed yet. If a session goes on, the next \`${t}\` adds i\
t. If not, run its line in the folder where the session ran:`,fileGone:"the file is gone",erased:"erased by you",deletedHere:"deleted from local mode",deletedCopy:"\
copy of a session deleted from local mode",wasOff:"what's left was written while the repository was off and stays on this computer",turnedOff:"turned off while \
this ran",outsideAgentFolder:"not in the agent's session folder",refusedByServer:"the server refused it",repositoryForbidden:"another organization owns this rep\
ository",noRepoIdentity:"no repository identity",gitSilent:"git didn't answer",stateNotSaved:"its progress couldn't be saved",unrecognisedFileName:"the file nam\
e isn't a session id",codexSubagentsLabel:"Codex sub-agents",codexHeaderUnreadable:"its first record couldn't be read",codexNoParent:"a sub-agent with no parent\
 session recorded",codexParentUnmatched:"its parent session couldn't be matched",codexParentSealed:"its parent session was uploaded before it",codexSessionIdle:"\
session idle > 24 h, never finalized",codexOtherFolder:"it ran in a different folder from its parent session",codexParentNotUploaded:"its parent session wasn't \
uploaded",codexAlreadySent:"already sent with its parent session",codexPartSent:"only a part of it went",summary:(e,t,o,n,i)=>{const s=t===1?"session":"sessions";
const a=[o>0?`${o} skipped`:null,n>0?`${n} held`:null,i>0?`${i} failed`:null].filter(r=>r!==null);return`Uploaded ${e} of ${t} ${s}.${a.length>0?` ${a.join(", ")}\
.`:""}`},holdNote:"Held sessions stay on this machine and are sent by a later run:",stopWhat:(e,t)=>`Upload stopped: ${e} of ${t} ${t===1?"session":"sessions"} \
uploaded.`,stopWhy:e=>`The server asked the client to try again later. Nothing already sent is lost, and a re-run offers the ${e} ${e===1?"session":"sessions"} \
not yet uploaded.`,stopWhyUnreachable:e=>`The server could not be reached. Nothing already sent is lost, and a re-run offers the ${e} ${e===1?"session":"session\
s"} not yet uploaded.`,stopFixLabel:"Resume:",interrupted:e=>`Stopped. A re-run of ${e} sends what is left.`,notConnectedWhat:"This machine isn't connected.",notConnectedWhy:"\
`backfill` uploads with this machine's credential, and there isn't one. No session was read.",notConnectedFixLabel:"Connect first:",grantsUnreadableWhat:"Backfi\
ll can't run: ~/.vibecommit/grants.json can't be read.",grantsUnreadableWhy:"Capture is stopped on this machine for every repository that has a remote until the\
 file is readable. Nothing was read and nothing was uploaded.",grantsUnreadableFixLabel:"Fix the file or move it aside, then run:",credentialStoppedWhat:"Upload\
 stopped: this machine's credential is no longer accepted.",credentialStoppedWhy:"Nothing already sent is lost, and a re-run offers the sessions not yet uploade\
d.",credentialStoppedFixLabel:"Renew it, then run backfill again:"};const N={onNow:"on now",turnedOff:"turned off",reasonOwner:"owner",reasonRepo:"repo",reasonPerClone:"\
per clone",reasonFolder:"folder",folders:"folders outside a repository",moreFoldersTyped:e=>`${e} more ${e===1?"folder":"folders"} \xB7 type more to list them`,
moreFoldersChecklist:e=>`${e} more ${e===1?"folder":"folders"}`,temporaryFolders:e=>`${e} temporary ${e===1?"folder":"folders"}`,temporaryFoldersTyped:e=>`${e} \
temporary ${e===1?"folder":"folders"} \xB7 type more to list them`,labelFolders:"folders",folderPrivate:"(visible only to you)",questionStopFolders:"Stop captur\
ing these folders?",questionStopMixed:"Stop capturing these repositories and folders?",onFolders:e=>`Capture is on for the folders ${e} on this machine.`,onFoldersProof:e=>`\
A ${e} session started there that touches no repository is captured when it ends. ${e.includes("Pi")?"With Pi it is captured each time Pi is idle, and what the \
folder already holds stays there if the session touches a repository later. ":""}It is visible only to you: no one else in your organization can read it unless \
you share it. A session that touches a repository goes to that repository when it is on.`,stoppedFolders:"Stopped capturing the folders above.",stoppedMixed:"St\
opped capturing the repositories and folders above.",ownerAll:e=>`all ${e} ${e===1?"repo":"repos"} here, including repos you clone later`,ownerOnReposHere:e=>`${e}\
 ${e===1?"repo":"repos"} here`,turnOnHint:"choose it to turn it back on",thisRepo:"this repo",thisFolder:"this folder",moreTyped:(e,t)=>`${e} more in ${t}/ \xB7 ty\
pe more to list them`,moreChecklist:(e,t)=>`${e} more in ${t}/`,choose:e=>e?"Choose a1, numbers (1 2), owner/ or owner/repo.":"Choose numbers (1 2), owner/ or o\
wner/repo.",removeHint:"Remove one with -N, -owner/ or -owner/repo.",enterNothing:"Press Enter to change nothing.",enterThisRepo:e=>`Press Enter to choose ${e},\
 this repo.`,promptMark:"> ",notUnderstood:e=>`Not understood: ${e}. Nothing was chosen.`,typeInstead:e=>`Type ${e} instead.`,noRow:e=>`${e} (no row ${e})`,alreadyOn:(e,t)=>`${e}\
 (already on; ${t} stops it)`,notOn:e=>`${e} (not on)`,emptyNone:"No coding-agent sessions were found on this machine.",emptyExpected:"That's expected on a new \
machine. Type the owners or repos to capture. Every clone of them is captured once Claude Code, Codex, Cursor, Antigravity or Pi runs in it; Codex runs new hook\
s only after you trust them.",emptyType:"Type owner/ or owner/repo, for example your-org/.",emptyListable:"Type owner/ or owner/repo, for example your-org/, to \
capture a repository that is not listed.",hint:"\u2191\u2193 move \xB7 space select \xB7 enter continue \xB7 q quit \xB7 t type names instead",hintTyped:e=>`Scr\
een reader? Run: ${e}`,countNone:"Nothing chosen yet",countAdd:e=>`${e} to add, nothing to stop`,countStop:e=>`nothing to add, ${e} to stop`,countBoth:(e,t)=>`${e}\
 to add, ${t} to stop`,stayNothing:"Nothing chosen yet. Press space to select, or q to quit.",coveredBy:"covered by all",coveredFooter:'Covered by "all". Untick\
 "all" to choose repos one by one.',moreAbove:e=>`\u2191 ${e} more above`,moreBelow:e=>`\u2193 ${e} more below`,narrowWindow:e=>`This window is ${e} columns wid\
e; the arrow-key list needs 80.`,noArrowKeys:"This terminal can't draw the arrow-key list.",chooseTyped:e=>`Choose by typing below, or widen the window and run ${e}\
.`,noChangesPlain:"No choice was saved.",namedAlreadyOn:e=>`${e} is already on.`,onInAccountNow:(e,t)=>`${e} ${t===1?"wasn't on in your account. It is now.":"we\
ren't on in your account. They are now."}`,waitedUploaded:"What still waited here is uploaded now, or with the next turn of its session.",nothingGranted:e=>`Not\
hing granted. Run \`${e}\` again any time.`,noChanges:e=>`No choice was saved. Capture stays on for ${e}.`,quitUnfinished:e=>`No choice was saved. Setup isn't f\
inished on this machine: run ${e} and press Enter.`,quitRepair:(e,t)=>`No choice was saved. Capture stays on for ${e}. Some hooks need an update: run ${t} and p\
ress Enter.`,quitAgentNotSetUp:(e,t,o)=>`No choice was saved. Capture stays on for ${e}. ${t} isn't set up yet. To record it, run ${o} and press Enter.`,enterFinishes:"\
Nothing new chosen. Enter finishes setting up this machine.",endingUnfinished:e=>`Setup isn't finished on this machine: run ${e} and press Enter.`,cancelled:"Ca\
ncelled. No choice was saved.",chose:"You chose:",labelOwners:"owners",labelRepos:"repos",labelTurnOn:"turn on",labelStop:"stop",ownerHere:e=>`${e} ${e===1?"rep\
o":"repos"} here, and any you clone later`,ownerNoClone:"no clone here yet; any you clone later",stopOnEither:"(stops on either answer)",noCloneHere:"(no clone \
here yet)",questionGrant:e=>`Start uploading sessions from ${e}?`,grantTargetRepos:e=>`these ${e} repositories`,grantTargetFolders:e=>`these ${e} folders`,grantTargetReposUncounted:"\
these repositories",grantTargetMixed:"these repositories and folders",grantScopeStart:e=>`Sessions that start in ${e} from now on upload as they run.`,grantScopeWhereRepos:"\
these repositories",grantScopeWhereFolders:"these folders",grantScopeWhereMixed:"these repositories and folders",grantScopeCheck:(e,t)=>`Your latest ${e} sessio\
n in this repo (${t}) is also sent now, as a check.`,activeAgo:e=>e==="just now"?"active just now":`active ${e}`,grantScopeEndChecked:"Other sessions that ended\
 earlier are a separate, optional step.",grantScopeEnd:"Sessions that ended earlier are a separate, optional step.",questionStop:"Stop capturing these repositor\
ies?",stopped:"Stopped capturing the repositories above.",stoppedOnNo:e=>`Stopped capturing ${e}. Nothing new was turned on.`,summary:(e,t,o=0)=>{const n=`${e} ${e===
1?"owner":"owners"}`;const i=`${t} ${t===1?"repo":"repos"}`;const s=e>0&&t>0?`${n} and ${i}`:e>0?n:t>0||o===0?i:"";if(o===0)return s;const a=`${o} ${o===1?"fold\
er":"folders"}`;return s===""?a:`${s} and ${a}`},authStays:e=>`Capture stays on for ${e} on this machine.`,hooksBeat:e=>`Adding commit hooks to ${e} ${e===1?"cl\
one":"clones"}...`,hooksDone:"done",hooksCount:(e,t,o)=>{const n=`${e} added${t>0?`, ${t} of them after your own hook`:""}`;return o>0?`${n} \xB7 ${o} not added`:
n},hooksNotAdded:e=>`Commit hooks were not added to ${e} ${e===1?"clone":"clones"}:`,hooksPathReason:"core.hooksPath is set",hooksFailedReason:"the hook could n\
ot be written",hooksStillCaptured:"Sessions there are still captured. To record commits too, either:",hooksStillCapturedOther:"Sessions there are still captured\
.",hooksFailedFixLabel:"Where the hook could not be written, try again:",onFor:e=>`Capture is on for ${e} on this machine.`,stopOne:"To stop one repo, run insid\
e it:",onNewLaptop:e=>`Capture is on for ${e} on this machine.`,offAgain:(e,t)=>`${e} ${t===1?"is off again: another command turned it":"are off again: another \
command turned them"} off while this one was running.`,onNewLaptopProof:"No clone of it is here yet. Clone one and open a coding agent in it; that session is ca\
ptured.",onAccount:"on your account",onAccountHint:"choose it to capture it here",turnedOffOnAccount:"(turned off on your account)",gLine:"Or type g for the rep\
ositories your account already grants. It signs in first.",gMixedToken:"g can't be combined with other choices",accountGrants:"Your account grants:",gDeclinedRevoked:"\
Nothing is captured on this machine. The credential made for this was revoked.",gDeclinedRemoved:"Nothing is captured on this machine. The credential made for t\
his was removed here; the server will be told on the next vibecommit command that contacts the server.",gCancelledRevoked:"Cancelled. Nothing is captured on thi\
s machine. The credential made for this was revoked.",gCancelledRemoved:"Cancelled. Nothing is captured on this machine. The credential made for this was remove\
d here; the server will be told on the next vibecommit command that contacts the server.",gNotRecorded:"g stopped: this machine couldn't keep a record of the cr\
edential it was just given.",gRecordUnusable:e=>`This machine's record of the credential this run had made couldn't be used, so none was kept. The repositories \
you chose stay named here; run \`${e}\` again to sign in.`,gOccupied:e=>`A credential was saved on this machine while this question was open, so that one is kep\
t and the one this run made was not. The repositories you chose are saved; run \`${e}\` again to finish.`,gRemovedWillTell:"The credential just created was remo\
ved here; the server will be told on the next vibecommit command that contacts the server.",gRevokedElsewhere:e=>`Another vibecommit command revoked the credent\
ial this run had made, so none was kept. The repositories you chose stay named here; run \`${e}\` again to sign in.`,gEmpty:"Your account doesn't grant any repo\
sitories yet. Choose them here instead:",gUnavailable:e=>`The repositories your account grants couldn't be read right now. Run \`${e}\` again to choose from them\
.`,joinAlso:e=>{const t=e.split("\n");const o=t.length>3?`${t.slice(0,2).join(", ")} and ${t.length-2} more`:t.length>1?`${t.slice(0,-1).join(", ")} and ${t[t.length-
1]}`:t[0];return`Your account also grants ${o}.`},joinQuestion:"Start uploading sessions from those here too?",accountNotTold:e=>`Your account hasn't been told \
yet; running \`${e}\` retries.`,accountNotToldHeld:e=>`Your account hasn't been told yet. Until it is, sessions in the repositories you just chose that it doesn\
't grant wait on this machine; running \`${e}\` retries.`,joinDeclined:e=>`They stay granted on your account and aren't captured on this machine. ${e} lists the\
m.`};const S={done:"Capture is off for this repository.",doneFolder:"Capture is off for this folder.",doneSlug:e=>`Turned off ${e} for every clone on this machi\
ne.`,outsideRepoWhat:"`off` turns off the repository you're in.",outsideRepoFixLabel:"To stop capturing something else, name it with `off`, or untick it in the \
picker:",grantsUnreadableWhat:"The turn-off could not be recorded: ~/.vibecommit/grants.json can't be read.",grantsUnreadableWhy:"Capture is already stopped for\
 this repository while the file can't be read, and this clone's own consent was withdrawn.",grantsUnreadableFixLabel:"Fix the file or move it aside, then run:",
alreadyOff:"Capture was already off for this repository.",alreadyOffTold:e=>`${e} was already off on this machine. It's off on your account too.`,alreadyOffHere:e=>`${e}\
 was already off on this machine.`,doneSlugAccount:e=>`Turned off ${e} for every clone on this machine, and on your other machines running VibeCommit 0.8.0 or l\
ater once they sync.`,doneOwnerAccount:e=>`Turned off ${e} for every clone on this machine. Your account takes nothing more from it either, except from reposito\
ries you chose by name, or from a machine that has never synced. On your other machines running VibeCommit 0.31.2 or later, each of its repositories stops once \
your account has refused an upload from there. With VibeCommit 0.33.0 or later, what's written there meanwhile stays on that machine, also when ${e} is on again\
. An older version goes on sending until you turn ${e} off there too.`,ownerNotSentYet:"Stopped here. Your account doesn't know yet; it will retry.",ownerNotSentStopped:"\
Stopped here. Your account doesn't know yet.",unsyncedOthers:e=>e===1?"1 of your machines hasn't synced and keeps capturing it until it syncs on VibeCommit 0.8.\
0 or later.":`${e} of your machines haven't synced and keep capturing it until they sync on VibeCommit 0.8.0 or later.`,notSentYet:"Stopped here. Your other mac\
hines running VibeCommit 0.8.0 or later don't know yet; it will retry.",notSentStopped:"Stopped here. Your other machines running VibeCommit 0.8.0 or later don'\
t know yet.",repeatNotSentYet:"Stopped here. Your other machines running VibeCommit 0.8.0 or later may not know yet; it will retry.",repeatNotSentStopped:"Stopp\
ed here. Your other machines running VibeCommit 0.8.0 or later may not know yet.",alreadyOffAccount:"Already off on your account; now off on this machine too.",
nameAlreadyOffAccount:e=>`${e} is already off on your account.`,nameNotOn:e=>`${e} isn't being captured on this machine.`,note:"Sessions already recorded are un\
affected.",onAgain:e=>`${e} is on again: another command turned it on while this one was running.`,offOnceMore:e=>`To turn it off: ${e}`,wayBack:e=>`To turn it \
back on: ${e}`,wayBackLocal:e=>`To turn it back on, run inside it: ${e}`,unrecognizedArgWhat:"That is not something `vibecommit off` understands.",unrecognizedArgWhy:"\
`off` takes at most one name: a repository, as owner/repo, or an owner, as owner/.",nothingChanged:"Nothing was turned off.",stillOn:(e,t)=>`Still on, because t\
hey were chosen by name: ${e}. To turn one off: ${t}`,ownerGrantsUnreadableWhy:"Nothing that is granted by name is captured while the file can't be read.",offCommand:e=>`\
vibecommit off ${e}`,nameCommandPattern:"vibecommit off owner/repo",outsideRepoWhy:e=>`Or name the repository from any folder: \`${e}\`.`,namedGrantsUnreadableWhy:e=>e?
"Capture is already stopped for this repository while the file can't be read, and the consent of the clones on this machine that name it was withdrawn.":"Captur\
e is already stopped for this repository while the file can't be read."};const F={heading:e=>`Recorded conversations behind the commits that changed ${e}:`,untitled:"\
Untitled conversation",turns:e=>e.includes("-")?`turns ${e}`:`turn ${e}`,committedIn:e=>`committed in turn ${e}`,committingTurnPending:"the committing turn isn'\
t recorded yet",onlyTheTitle:"The line above is only the session's title. The turn this commit was made in isn't recorded yet.",askedBefore:"The prompts below a\
re from before that turn.",pullRequest:e=>`PR #${e}`,turnLabel:e=>`turn ${e}`,askPending:"not recorded yet",askErased:"erased",askUnavailable:"couldn't be read",
laterChangedBy:e=>`Changed again later by ${e}.`,citeLabel:"cite",coverageHeading:"Coverage:",noCapture:e=>`No conversation is recorded for ${e}.`,noCaptureMore:(e,t)=>`\
No conversation is recorded for ${e}, and ${t} more.`,unresolved:(e,t)=>`Not resolved: ${e} (asked as ${t}).`,excluded:(e,t)=>`Left out ${e} of your own ${e===1?
"conversation":"conversations"}: ${t}.`,turnsPending:e=>e===1?"1 turn isn't recorded yet.":`${e} turns aren't recorded yet.`,turnsErased:e=>e===1?"1 turn was er\
ased.":`${e} turns were erased.`,turnsUnavailable:e=>e===1?"1 turn couldn't be read.":`${e} turns couldn't be read.`,unprocessed:e=>e===1?"1 older commit was no\
t looked at.":`${e} older commits were not looked at.`,commitsCapped:(e,t)=>`Only the newest ${e} of ${t} commits were asked about.`,moreHistory:"There is more \
history than one answer holds. Narrow the range to see the rest.",contributionsHeading:"Other sessions linked to these commits:",contributionTier:(e,t,o)=>{const n={
built:"wrote lines",planned:"wrote a file",orchestrated:"handed off",read:"read",reviewed:"reviewed",review_feedback:"review findings"}[e]??e;return t==="traced"?
`${n} \xB7 traced${o>0?`, ${o} ${o===1?"hop":"hops"}`:""}`:`${n} \xB7 direct`},contributionFoundAt:e=>`Found through ${e}:`,contributionsCut:"The search for lin\
ked sessions was cut short, so this list may be missing some.",contributionsMore:e=>`${e} more linked ${e===1?"session":"sessions"} not shown.`,readMarker:e=>`r\
ead ${e}`,noHistory:"No recorded conversation made the commits behind these lines.",uncommittedWhat:"Those lines are not committed yet, so no conversation is re\
corded against them.",uncommittedFix:"Commit them, then run this again.",secretPath:"This file's path holds something that looks like a secret, such as a token,\
 so nothing was sent and nothing was looked up. To find the sessions behind it, take a commit from `git log` on the file and have your agent call `find_conversa\
tions` with it.",usageWhat:"This command needs a file and a line number.",usageWhy:"`why` answers for one line or a range of lines, as <file>:<line> or <file>:<\
start>-<end>, so it cannot run without one. Nothing was looked up.",usageFix:"Name the file and the line:",shallowWhat:"This is a shallow clone, so the history \
of these lines cannot be trusted here.",shallowWhy:"A shallow clone stops at its graft boundary and attributes every older line to the oldest commit it holds. T\
hat answer looks ordinary and is wrong, so it is refused rather than shown.",shallowFix:"Fetch the full history, then run this again:",shallowFixCommand:"git fe\
tch --unshallow",historyWhat:"git could not read the history of those lines.",historyWhy:"The path may not be tracked in this repository, or the file may have f\
ewer lines than the range names.",historyFix:"Check the path and the lines, then run this again:",unreachableWhat:"VibeCommit could not reach the record service\
.",unreachableWhy:"The request did not complete, so no answer was read. The service may be down, or this machine may have no route to it.",serverErrorWhat:"The \
record service could not answer that.",serverErrorWhy:"The request reached the service and it returned a failure instead of a record. No record was read.",malformedWhat:"\
The record service returned an answer this version cannot read.",malformedWhy:"The response was not in the form this version expects, so none of it was rendered\
 rather than part of it being guessed at.",readFix:"Try again, and report it if it continues:",rateLimitedWhat:"The record service asked to wait before the next\
 lookup.",rateLimitedWhy:e=>`Too many lookups in the last minute. It asked for ${e} seconds.`,rateLimitedWhyUnknown:"Too many lookups in the last minute.",rateLimitedFix:"\
Wait, then run this again:",skewWhat:"The record service sent an answer this version is too old to show.",skewWhy:"The service described these lines in a way th\
is build does not recognise. The record itself is fine \u2014 this copy of the client cannot render it, so it showed nothing rather than guessing at part of it.",
skewFix:"Reinstall the VibeCommit plugin to pick up the current client, then run this again:",skewFixNpm:"Update VibeCommit to pick up the current client, then \
run this again:",signedOutWhat:"This machine is not signed in to VibeCommit.",signedOutWhy:"Reading a record needs a signed-in user, and no usable sign-in was f\
ound on this machine.",signedOutFix:"Sign in, then run the command again:"};const R={markerLine:e=>`read marker ${e}`,title:"# A recorded conversation",labelLine:e=>`\
Label: ${e}`,factsLine:(e,t,o)=>`Repository: ${e} \xB7 agent: ${t} \xB7 captured by: ${o}`,versionLine:(e,t)=>`Version: capture ${e}, captured ${t}. Turn number\
s are this version's.`,laterVersionLine:(e,t)=>`Later pages read capture ${e}, captured ${t}: turns were added while this was read.`,viewLine:(e,t,o,n)=>`View: ${e}\
 \xB7 turns in this file: ${t} of ${o} \xB7 ${n?"the session is closed":"the session is still open"}`,renderedLine:(e,t)=>`Written ${e} \xB7 ${t} lines`,indexLabel:"\
## Index",indexLine:(e,t,o,n,i,s)=>`- ${e===t?`turn ${e}`:`turns ${e}-${t}`} \xB7 ${o} \xB7 ${n}${s==="served"?"":` \xB7 ${s}`}${i===""?"":` \xB7 prompt: ${i}`}`,
linesRange:(e,t)=>`lines ${e}-${t}`,inPart:(e,t,o)=>`${e} lines ${t}-${o}`,partName:(e,t)=>`turns-${String(e).padStart(4,"0")}-${String(t).padStart(4,"0")}.md`,
partHeading:(e,t)=>`# Turns ${e}-${t}`,indexName:"index.md",turnHeading:(e,t,o)=>`## Turn ${e} \xB7 ${t} \xB7 ${o}`,turnFacts:(e,t)=>`Wrote: ${e} \xB7 commit: ${t===
""?"none":t}`,nothingWritten:"nothing",andMore:e=>` and ${e} more`,notServed:(e,t)=>`This turn is ${e}${t===null?"":`, reason: ${t}`}. It has no text here.`,promptLabel:"\
Prompt:",toolsLabel:"Tool calls:",answerLabel:"Answer:",toolLine:(e,t,o,n)=>`- ${e}${t===""?"":` ${t}`}${o===""?"":` \u2192 ${o}`}${n===null?"":` \xB7 error: ${n}`}`,
foldLine:e=>`Folded: ${e}`,elidedLine:(e,t)=>`Left out: ${e}${t===""?"":` \xB7 to read it: ${t}`}`,gitignore:"*\n",folder:".vibecommit",subfolder:"conversations",
wroteLine:e=>`Wrote ${e}`,sizeLine:(e,t,o)=>`${e} lines, about ${t} tokens${o===0?"":`, in ${o} files plus the index`}.`,moreIndex:e=>`\u2026and ${e} more index\
 lines in the file.`,nextLine:e=>`Next, read the index, then one turn by its line range: ${e}`,headCommand:(e,t)=>`head -n ${e} ${t}`,waiting:e=>`Waiting ${e} s\
 for the read limit, then asking again.`,resuming:e=>`Continuing a read that stopped early: ${e} pages of turns already read.`,savedStale:"The conversation chan\
ged below where the read stopped, so it starts over.",savedOnStop:"Stopped. The pages read so far are kept: run the same command to continue.",noTurnYet:"This s\
ession has no finished turn yet. You can read it after its next prompt, or when it ends.",usageWhat:"`read` needs a conversation.",usageWhy:"Give the conversati\
on value a find_conversations result names.",usageFix:"For example:",usageCommand:"vibecommit read <conversation>",invalidWhat:"An argument is not in a shape `r\
ead` accepts.",invalidWhy:"The read service did not accept the arguments.",oneValueWhy:"`read` takes one conversation value, the one a find_conversations result\
 names, and nothing else.",badTurnsWhy:"--turns takes a turn number or a range, like 12 or 12-15.",badViewWhy:"--view takes compact or prompts.",notFoundWhat:"N\
o conversation you can read has that value.",notFoundWhy:"It may be mistyped, erased, or in an organization you are not a member of.",notFoundFix:"Find it again\
, then use the conversation value the result names:",findCommand:"find_conversations (an MCP tool your agent can call)",rateLimitedWhat:"The read service is lim\
iting reads, so this command saved its place and stopped.",rateLimitedWhy:e=>`It asked for a ${e} s wait, past what one run waits (90 s in all). The pages read \
so far are kept.`,resumeFix:e=>`In about ${e} s, run the same command; it continues where it stopped:`,inRowWhy:e=>`It asked for a wait ${e} times in a row. The\
 pages read so far are kept.`,noNumberWhy:"It asked for a wait without saying how long. The pages read so far are kept.",resumeLaterFix:"In a minute or so, run \
the same command; it continues where it stopped:",timeLimitWhat:"This command reached its time limit, so it saved its place and stopped.",timeLimitWhy:"One run \
stops after 100 s, inside an agent's 120 s command timeout. The pages read so far are kept.",resumeNowFix:"Run the same command; it continues where it stopped:",
rerunFix:"Run this again later:",rerunCommand:e=>`vibecommit read ${e}`,changedWhat:"The conversation changed while it was being read, twice.",changedWhy:"Its t\
urns were renumbered while the pages were read, so the file would have mixed two versions. Nothing was written.",noWorkspaceWhat:"`read` was run in your home fo\
lder, outside a repository.",noWorkspaceWhy:"It writes into the folder it is run in, and the home folder's .vibecommit is capture's own.",noWorkspaceFix:"Run it\
 from your project's folder:",folderLinkWhat:"The conversation folder is a link, or not a folder.",folderLinkWhy:e=>`${e} is a link or a file. read writes only \
into a real folder in this workspace.`,folderLinkFix:"Remove it, then run this again:",notIgnoredWhat:"git would not ignore the conversation file.",notIgnoredWhy:e=>`${e}\
 would not be ignored by git, so it could be committed. Nothing was written.`,notIgnoredFix:"Make git ignore .vibecommit/ (or stop tracking the file), then run \
this again:",writeFailedWhat:"The conversation file could not be written.",writeFailedWhy:e=>`Writing in ${e} failed. Any earlier file there is unchanged.`};const I={
heading:e=>`${e}:`};const A={coverageLabel:"Commits with a recorded session",gradeMixLabel:"Evidence",definition:e=>`Coverage is the share of the commits we hol\
d a recorded session for, across the whole repository, that are still reachable from ${e}.`,rate:(e,t,o,n)=>`${e} of ${t} commits with a recorded session are st\
ill reachable from ${o} (${n}%).`,gradeMixIntro:"Of those:",gradeDerivedLabel:"recorded in the transcript",gradeObservedLabel:"appeared while the session ran",gradeDeclaredLabel:"\
reported by the agent",gradeCount:(e,t)=>`${e} ${t}`,probable:e=>`${e} more are probable matches, reported separately and not counted above.`,probableOne:"1 mor\
e is a probable match, reported separately and not counted above.",exactUnknown:"Rebased or amended commits can't be matched to their new versions from your acc\
ount, so this rate counts them as not reachable.",shallowWhat:"This is a shallow clone, so coverage cannot be computed here.",shallowWhy:"Coverage asks which re\
corded commits are still reachable, and a shallow clone does not hold the history that answers it. The number would be wrong rather than missing.",unknownReachabilityWhat:"\
Coverage could not be computed for every recorded commit.",unknownReachabilityWhy:"Git could not say whether some recorded commits are still reachable from this\
 ref. A share computed over the rest would be a smaller number presented as a complete one.",unknownReachabilityFix:"Run it again:",notInCloneWhy:"Some recorded\
 commits are not in this clone, so git cannot say whether they are still reachable from this ref. A share computed over the rest would be a smaller number prese\
nted as a complete one.",notInCloneUnfetchableWhy:"`git fetch` cannot bring in a commit that was never pushed, was rewritten and has since been removed, or was \
left only on a branch deleted before this clone fetched it.",notInCloneFix:"Fetch from the remote, then run this again:",fetchCommand:"git fetch",refWhat:"This \
command needs a ref it can name.",refWhy:"Coverage is relative to a ref, so the answer is meaningless without one, and HEAD is detached here. No coverage was lo\
oked up.",refUnreadableWhy:"Git could not read the ref's history, so no coverage was looked up.",refNotOneCommitWhy:"Coverage is relative to one commit, and git\
 could not resolve this ref to one, so no coverage was looked up.",refFix:"Name the ref:",window:e=>`the window since ${e}`,windowLineDefault:e=>`Commits since ${e}\
 (the last 7 days):`,windowLineExplicit:e=>`Commits since ${e}:`,sinceWhat:"That start date could not be read.",sinceWhy:"The window must be a calendar date, wr\
itten as YYYY-MM-DD. A date git cannot read would silently widen the window.",sinceFix:"Write the date as YYYY-MM-DD:"};const O={coldStart:{what:"No session has\
 been recorded for this repository yet.",why:"Capture has not sent anything for this repository, so no commit in it has a conversation record \u2014 including this o\
ne.",fix:"Connect this repository, then work as usual:",exit:d.empty},noEdge:{what:"No recorded session is linked to this commit.",why:"A commit is linked to a \
session only when capture was running for the session that produced it. This is a missing record, not a finding about the commit.",fix:"Nothing to fix. A record\
 cannot be added to a commit after the fact.",exit:d.empty},reportNoCommits:{what:(e,t)=>`No commits on ${e} in ${t}.`,why:e=>`The window and the ref bound this\
 answer. Commits on a branch other than ${e}, or outside these dates, were not counted.`,fix:"Widen the window, or name a different ref, and run this again.",exit:d.
empty},reportNoSessions:{what:(e,t)=>`No recorded sessions for the ${e} commits in ${t}.`,why:"A commit has a recorded session only when capture was running for\
 the session that produced it. The window bounds this answer.",fix:"Work with capture on, then run this again over a window that includes those commits.",exit:d.
empty},squashResolved:{what:(e,t)=>`This line is attributed to ${e}; the session we hold was recorded against ${t}.`,why:e=>`The original commit was squashed wh\
en it merged, so ${e} is not a commit that capture recorded. The session below is the record of the original, and it is not a record of ${e}.`,fix:"Nothing to f\
ix. Read the session as the record of the original commit.",exit:d.empty},edgeUnreadable:{what:"A recorded session is linked to this commit, but its conversatio\
n could not be read.",why:"The link between this commit and a session is on record. The turns behind that link came back without readable content, so there is a\
 record here and no conversation to show for it. This is a gap in what can be displayed, not a missing link.",fix:"Nothing to fix from here. Turn content can be\
 unreadable because it was erased on request or was never uploaded, and neither is repaired by re-running capture.",exit:d.empty}};const L={grantsUnreadableWhat:"\
Finalize can't run: ~/.vibecommit/grants.json can't be read.",grantsUnreadableWhy:"Capture is stopped on this machine for every repository that has a remote unt\
il the file is readable. Nothing was closed.",stateFolderWhat:"Finalize can't run: ~/.vibecommit can't be read.",stateFolderClosedWhy:"Permission to open the fo\
lder was refused, so this repository's consent could not be read. Nothing was closed. If another user on this computer owns the folder, that user or an administ\
rator must change it.",stateFolderUncheckedWhy:"The folder could not be checked, so this repository's consent could not be read. Nothing was closed.",stateFolderNotAFolderWhy:"\
Something other than a folder is at that path, so this repository's consent could not be read. Nothing was closed.",needTarget:"Say which session to close.",needTargetFix:"\
Name one, or take the latest:",badSessionId:"That is not a session id (letters, digits, dot, dash and underscore only).",noRecentSession:"No session in this rep\
ository has delivered anything in the last 24 hours.",noRecentSessionFix:"Name a session:",staysLocal:e=>`Session ${e} wasn't uploaded or closed, because it has\
 a part from local mode and nobody has typed a new prompt in it since the switch to the cloud.`,staysDeleted:(e,t)=>`Session ${e} wasn't uploaded or closed, bec\
ause it was deleted from local mode${t?" or is about to be":""}.`,staysDeletedCopy:(e,t)=>`Session ${e} wasn't uploaded or closed, because it's a copy of a sess\
ion that was deleted from local mode${t?" or is about to be":""}.`,staysUnknown:e=>`Session ${e} wasn't uploaded or closed, because ~/.vibecommit/deleted-local-\
sessions can't be read. That file says which sessions were deleted from local mode.`,severalRecent:"More than one session in this repository is recent.",severalRecentFix:"\
Name one:",severalStayLocal:e=>e===1?"1 session isn't named here, because part of it may be from local mode and nobody has typed a new prompt in it since.":`${e}\
 sessions aren't named here, because parts of them may be from local mode and nobody has typed a new prompt in them since.`,severalDeleted:(e,t)=>`${e===1?"1 se\
ssion isn't":`${e} sessions aren't`} named here, because ${e===1?"it was":"they were"} deleted from local mode${t?e===1?" or is about to be":" or are about to b\
e":""}.`,severalDeletedCopies:(e,t)=>`${e===1?"1 session isn't":`${e} sessions aren't`} named here, because ${e===1?"it's a copy of one that was":"they're copie\
s of ones that were"} deleted from local mode${t?e===1?" or is about to be":" or are about to be":""}.`,severalUnknown:e=>`${e===1?"1 session isn't":`${e} sessi\
ons aren't`} named here, because ~/.vibecommit/deleted-local-sessions can't be read. That file says which sessions were deleted from local mode.`,outputNotTerminalWhat:"\
This output isn't a terminal, so the sessions can't be listed to choose from.",outputNotTerminalWhy:"The list would be written where nobody can read it.",commandSession:e=>`\
vibecommit finalize --session ${e}`,commandSessionAny:"vibecommit finalize --session <id>",commandSessionBase:"vibecommit finalize",commandSessionForce:e=>`vibe\
commit finalize --session ${e} --force`,recentRow:(e,t)=>`${e}  (${t} min ago)`,pickHeading:"These sessions in this repository can be closed:",pickRow:(e,t,o)=>`${e}\
  ${t}   last active ${o}`,pickLocal:"may have a part from local mode",pickDeleted:e=>`deleted from local mode${e?" or about to be":""}`,pickUnknown:"may have b\
een deleted from local mode",pickDeletedCopy:e=>`copy of a session deleted from local mode${e?" or about to be":""}`,pickWarning:"Closing one sends what is left\
 and records the commits made in its last turn. Only close a session that is over.",pickNote:"If you pick a session with a note behind it, the part from local m\
ode can be uploaded too.",pickPrompt:"Close which? Type a number, or press Enter to close nothing.",promptMark:"> ",noRow:e=>`${e} (no row ${e})`,notUnderstood:e=>`\
Not understood: ${e}. Nothing was closed.`,nothingClosed:"Nothing was closed.",cancelled:"Cancelled. Nothing was closed.",unknownSession:e=>`This repository has\
 no captured session ${e}.`,transcriptMissing:e=>`Could not find the transcript for session ${e}.`,lastTurnUnplaced:e=>`Session ${e} was not closed. Its agent d\
oesn't record where a turn ran, and this may not be the only repository it worked in.`,otherAccount:(e,t)=>t===""?`Session ${e} was recorded under another accou\
nt.`:`Session ${e} was recorded under @${t}.`,otherAccountWhy:e=>`This machine is signed in as ${e===null?"somebody else":`@${e}`} now, so it was not sent. Noth\
ing was closed.`,otherAccountFix:"To upload waiting sessions to the account signed in now, run:",ambiguousSession:(e,t)=>`${t} Codex transcripts have the sessio\
n id ${e}.`,ambiguousSessionWhy:"finalize closes one transcript and does not choose between them. Nothing was closed.",stillWriting:"That session's transcript c\
hanged a moment ago.",stillWritingFix:"Wait for the session to finish, or if it is over, run:",erased:e=>`${e} was erased on this computer, so nothing of it is \
recorded.`,closed:e=>`Closed session ${e}: its last turn is recorded, so commits made in it can now be recorded.`,allWasOff:(e,t,o)=>`All of session ${e} was wr\
itten while ${t} ${o===1?"was":"were"} off, so it stays on this computer. Nothing of it was uploaded for ${t}.`,alreadyClosed:e=>`Session ${e} had nothing left \
open, so there was nothing to close.`,notAcknowledged:"The server accepted the data but did not confirm that it closed the session; it may predate this command.\
 The last turn may still be open.",notAcknowledgedDeleted:e=>`This session was deleted from local mode${e?" or is about to be":""}. Until the server confirms th\
at it's closed, new prompts in it aren't uploaded.`,notAcknowledgedDeletedFix:"Run the same command again later:",refused:"The server declined to close the sess\
ion on this attempt.",retryFix:"Run it again:",notDelivered:"Could not deliver the session. Nothing was closed.",notInAccount:(e,t)=>`${e} ${t===1?"isn't":"aren\
't"} on in your account, so nothing of this session is uploaded for ${t===1?"it":"them"} now.`,notInAccountFix:e=>`If you want ${e===1?"its":"their"} sessions u\
ploaded again, turn ${e===1?"it":"them"} on there too:`,subagentUnreadable:e=>`Session ${e} was not closed: its sub-agent's work can't be read.`,subagentUnreadableFix:"\
Once it can be read, run this again. If it is gone by then, the session is closed without it:",subagentLeft:e=>`Session ${e} was not closed: its sub-agent's wor\
k isn't all sent yet.`,subagentLeftFix:"The sub-agent may still be writing. When it is done, run this again:",subagentNotSaved:e=>`Session ${e} was not closed: \
how far its sub-agent's work was sent couldn't be saved.`,subagentNotSavedFix:e=>`Check that the disk isn't full and that ${e} can be written. Then run this aga\
in:`,subagentNotSent:e=>`Session ${e} was not closed: its sub-agent's work could not be sent.`,subagentNotSentFix:"That work stays on this machine. Run this aga\
in in a few minutes:",subagentWhy:"Closed now, the turn would stay without that work for good.",credentialStopped:"VibeCommit stopped sending for this credentia\
l.",credentialStoppedFix:"Replace it:",ingestUrlWhat:"The address VibeCommit sends sessions to can't be used.",ingestUrlWhy:"VIBECOMMIT_INGEST_URL must be an ht\
tps address, or an http address on this machine, and it isn't. No session was sent.",ingestUrlFix:"Correct it, or remove it to use the default address:",ingestUrlCommand:"\
unset VIBECOMMIT_INGEST_URL",inferredSetAside:e=>`${e} inferred-squash ${e===1?"pair":"pairs"} ${e===1?"was":"were"} given up on: the server kept acknowledging \
less than was sent.`};const E={what:"This machine's credential is no longer accepted.",why:"It was revoked in Settings, or it expired. Held turns stay on this m\
achine while it is rejected, and upload once it is reconnected. A failed upload after that drops turns held more than a day with no upload of their transcript f\
ile succeeding, and the oldest once that file holds several hundred failed uploads. `status` lists dropped turns as skipped.",whyExpired:e=>`It expired on ${e}.\
 Held turns stay on this machine while it is rejected, and upload once it is reconnected. A failed upload after that drops turns held more than a day with no up\
load of their transcript file succeeding, and the oldest once that file holds several hundred failed uploads. \`status\` lists dropped turns as skipped.`,fixLabel:"\
Reconnect this machine:",fixLabelEnv:"Replace it, or remove it:",unconfirmedWhat:"Couldn't confirm this machine's credential with the server.",unconfirmedFix:e=>`\
Run \`${e}\` later.`,unconfirmed:e=>`Couldn't confirm this machine's credential with the server. Run \`${e}\` later.`};const U={retired:"The credential this one\
 replaces is retired.",notRetired:"The credential this one replaces was left as it was.",unknown:"Whether the credential this one replaces was retired is unknow\
n: this server cannot retire it.",failed:"The credential this one replaces could not be retired. It stays valid until it expires, and it is listed in Settings.",
envShadows:"VIBECOMMIT_TOKEN is set and takes precedence over the credential just saved. Nothing was retired."};const M={accountLabel:"account",replacesLabel:"r\
eplaces",accountUnavailable:"(GitHub handle unavailable)",routing:"Each repository's sessions go to your Personal account, or to an organization you've joined a\
nd share with, when it owns the repository on GitHub and GitHub gives you access. vibecommit.ai/docs/teams",question:"Upload this machine's transcripts to VibeC\
ommit?",questionRepos:"Upload transcripts from the repos above to VibeCommit?",replacesValue:"the credential saved on this machine",declinedConnect:"No credenti\
al was saved. The approval is discarded.",cancelledConnect:"Cancelled. No credential was saved.",unconfirmableWhat:"The new credential could not be confirmed wi\
th the server.",unconfirmableWhyRevokedConnect:"No credential was saved, and the credential just created was revoked.",unconfirmableWhyOrphanConnect:"No credent\
ial was saved. The credential just created is unused; revoke it in Settings if you want it gone.",unconfirmableFix:"Run the command again:",declinedRevoked:"The\
 credential just created was revoked.",declinedOrphan:"The credential just created is unused. Revoke it in Settings if you want it gone.",declinedFix:"Settings:",
replacedOther:(e,t)=>`This machine was signed in as ${e}. You just signed in as ${t}.`,replacedUnknown:e=>`This machine was signed in as ${e}. The sign-in didn'\
t say which account you just signed in as.`,replaceNotRecorded:"Sign-in stopped: this machine couldn't keep a record of the credential it was just given.",declinedSavedChoices:e=>`\
The new credential was not saved. Your choices are saved; run ${e} to finish setting up.`};const V={heading:"Approve this machine in a browser on any device:",codeLabel:"\
Code",expires:e=>`The code works once and expires at ${e}.`,shareWarning:"Don't share it: whoever enters it chooses the account this machine uploads to.",waiting:"\
Waiting for approval\u2026  (Ctrl+C to cancel)",cancelled:"Cancelled.",deniedWhat:"The request was denied in the browser.",deniedFix:"If this was you, run it ag\
ain:",gateOffWhat:"Code sign-in is off for this account.",gateOffWhyConnect:"Nothing was approved, and no credential was saved.",gateOffFix:'Turn on "Allow appr\
oving machines with a code" in Settings \u2192 Machines, then run it again:',expiredWhat:"The code expired before it was approved.",expiredWhy:"Codes last 5 min\
utes.",expiredFix:"Run it again for a new code:",rateLimitedWhat:"Too many sign-in attempts from this network.",rateLimitedWhy:"Shared networks can hit this lim\
it.",rateLimitedFix:e=>`Try again after ${e} by running:`,rateLimitedFixUnknown:"Try again in a few minutes by running:",unsupportedWhat:"This server does not o\
ffer sign-in by code.",unsupportedWhy:"The sign-in service does not list a device endpoint, so it may be older than this version.",refusedWhat:"The service refu\
sed to start a sign-in by code.",unreachableWhat:"Sign-in by code could not reach the service.",unreachableWhy:"The service stopped answering.",malformedWhat:"S\
ign-in by code got an answer this version cannot use.",malformedWhy:"The service answered in a form this version does not understand.",invalidWhat:"The service \
no longer recognises this code.",invalidWhy:"It may have been used already.",retryFix:"To try again, run:",needsTerminalWhat:"Sign-in by code needs a terminal.",
needsTerminalWhy:"It waits for a person to approve, and the question at the end needs an answer.",needsTerminalFix:"To save a credential without a terminal, run\
:",needsTerminalCommand:e=>`${e} --stdin`,conflictWhat:"--device and --paste cannot be used together.",conflictWhy:"One waits for an approval elsewhere; the oth\
er asks for a credential here.",conflictFix:"Pick one:",githubConflictWhat:"--device and --github cannot be used together.",githubConflictWhy:"A code signs in t\
he account that approves it on the website, whichever was named here.",redeemFailedWhy:"The approval could not be exchanged for a credential. It may have expire\
d or been used already."};const H={heading:"This version sends more for the repositories you have already granted.",body:"It uploads commits you make there, not\
 only commits made while a session was recording: the commit ID and its parents, the IDs of agent sessions running when you committed and the paths it changed, \
with a keyed hash of each line it adds and of the checkout's folder path once your account has issued a key. Merges, shallow and partial clones and very large c\
ommits send fewer of these.",off:"To stop it for a repository:",offCommand:"vibecommit off owner/repo"};const P={npm:(e,t)=>`capture ${e} is available (you have\
 ${t}):`,npmCommand:"npm i -g @vibe-commit/capture@latest",plugin:e=>`capture ${e} is available: update the VibeCommit plugin in Claude Code.`};const D={notConnected:"\
This repository is not connected.",notConnectedFix:"Connect it:",networkLater:"Could not reach VibeCommit. This session will be recorded on the next turn.",authFatal:"\
This machine's credential is no longer accepted.",payloadNever:"This session was too large to record and has been skipped.",notAGitRepo:"Not a git repository.",
notAGitRepoWhy:e=>`${e} is not inside a git work tree.`,notAGitRepoFix:"Run it again inside a git repository."};const Y={unexpectedWhat:"VibeCommit stopped on a\
n unexpected error.",unexpectedWhy:"The command did not finish.",unexpectedFix:"Run it again with the error detail shown:",unexpectedDebugCommand:e=>`VIBECOMMIT\
_DEBUG=1 ${e} <command>`};const _={wrongClassWhat:"The credential set for this machine is not an ingest credential.",wrongClassEnvWhy:"VIBECOMMIT_TOKEN is set, \
but its value is not a VibeCommit ingest credential. It was not sent anywhere.",wrongClassFileWhy:"The credential on disk is not a VibeCommit ingest credential.\
 It was not sent anywhere.",wrongClassFix:"Save a fresh one for this machine:",wrongClassEnvFix:"Correct it, or remove it:",wrongClassCommand:"vibecommit auth",
insecureFileWhat:"The credential file is readable by other accounts on this machine.",insecureFileWhyLabel:"file",insecureFileModeLabel:"mode",insecureFileWhy:"\
It was not read. A credential file must be readable only by its owner.",insecureFileFix:"Restore the mode, then reconnect:",insecureDirWhat:"The folder that hol\
ds the credential file is open to other accounts on this machine.",insecureDirWhyLabel:"folder",insecureDirWhy:"The credential was not read. This folder must be\
 accessible only to its owner.",unwritableWhat:"The folder that holds the credential cannot be written to.",unwritableWhy:"A credential is saved there after sig\
n-in, so the sign-in did not start. If another user on this computer owns the folder, that user or an administrator must change it.",unwritableFix:"Make the fol\
der writable by you, then run the command again:",unwritableMissingWhat:"The folder that would hold the credential cannot be created.",unwritableMissingWhy:"~/.\
vibecommit does not exist yet, and it cannot be created in the folder named above. A credential is saved there after sign-in, so the sign-in did not start. If a\
nother user on this computer owns that folder, that user or an administrator must change it.",unwritableMissingFix:"Make that folder writable by you, then run t\
he command again.",unwritableNotAFolderWhat:"~/.vibecommit is not a folder.",unwritableNotAFolderWhy:"Something other than a folder is at ~/.vibecommit. A crede\
ntial is saved in that folder after sign-in, so the sign-in did not start.",unreadableWhat:"The credential file could not be read.",unreadableWhy:"It exists but\
 does not contain a credential in the expected form.",unreadableFix:"Replace it:",unreadableCommand:"vibecommit auth",notAFileWhat:"The credential's path is not\
 a file.",notAFileWhy:"Something other than a file, such as a folder, is where the credential is saved, so no new credential can be saved there.",notAFileFix:"M\
ove it aside, then run the command again.",insecureQueueWhat:"The record of credentials waiting to be revoked is readable by other accounts on this machine.",insecureQueueWhy:"\
It was not read. It holds credentials, so it must be readable only by its owner.",insecureQueueFix:"Restore the mode, then run the command again:",insecureOtherWhat:"\
A file VibeCommit keeps secrets in is readable by other accounts on this machine.",insecureOtherWhy:"It was not read. It must be readable only by its owner.",insecureOtherFix:"\
Make it readable only by you, then run the command again.",readRefusedWhy:"Permission to read it was refused. If another user on this computer owns the file, th\
at user or an administrator must change it.",readRefusedFix:"Restore the mode, then run the command again:",readRefusedOtherFix:"Make it readable by you, then r\
un the command again.",folderClosedWhat:"The folder that holds the credential file cannot be opened.",folderClosedWhy:"Permission to open it was refused, so the\
 credential was not read. If another user on this computer owns the folder, that user or an administrator must change it.",folderClosedFix:"Restore the folder's\
 mode, then run the command again:",folderUncheckedWhat:"The folder that holds the credential file could not be checked.",folderUncheckedWhy:"The credential is \
read only after this folder is checked, so it was not read.",folderUncheckedFix:"Check that folder, then run the command again.",notAFileReadWhy:"Something othe\
r than a file, such as a folder, is where the credential is saved, so it was not read.",readFailedWhy:e=>`Reading it failed with ${e}.`,readFailedWhyNoCode:"Rea\
ding it failed.",readFailedFix:"Check that file, then run the command again.",queueUnreadableWhat:"The record of credentials waiting to be revoked could not be \
read.",queueUnreadableWhy:"A new credential is made only when this record can be kept, so none was made.",queueUnreadableFix:"Check that file, then run the comm\
and again.",queueFullWhat:e=>`This machine already has ${e} credentials waiting to be revoked.`,queueFullWhy:"No new credential is made until some of them are r\
evoked. Each vibecommit command you run that contacts the server tries them again first.",queueFullFix:"Try them again now:",queueBusyWhat:"The record of creden\
tials waiting to be revoked is in use by another vibecommit command.",queueBusyWhy:"A new credential is made only when this record is free, so none was made.",queueBusyFix:"\
Run the command again in a moment."};const B={prompt:"Ingest credential for this machine: ",savedWhat:"Credential saved for this machine.",savedWhy:e=>`Written \
to ${e}, mode 0600.`,nextLabel:"Next, connect a repository:",nextCommand:"vibecommit connect",setupNoAgentHooks:e=>`Next, choose what to capture: ${e}`,setupRepairs:(e,t)=>`\
Capture stays on for ${e} on this machine. Some hooks need an update: run ${t} and press Enter.`,setupAgentNotSetUp:(e,t,o)=>`Capture stays on for ${e} on this \
machine. ${t} isn't set up yet. To record it, run ${o} and press Enter.`,earlierNotOffered:(e,t)=>`Earlier sessions from ${e} weren't offered. To upload them, r\
un ${t}. When an agent runs it, nobody is asked.`,emptyWhat:"No credential was given.",emptyWhy:"Nothing was read, so nothing was written.",emptyWhyAfterSignIn:"\
Nothing was read, so no credential was saved.",mintFix:e=>`Mint one at ${e}, then run either:`,mintCommands:e=>[`printf %s "$TOKEN" | ${e} --stdin`,`${e} --past\
e`],wrongClassWhat:"That is not a VibeCommit ingest credential.",wrongClassWhy:`An ingest credential begins ${u}. Nothing was written and nothing was sent.`,wrongClassWhyAfterSignIn:`\
An ingest credential begins ${u}. No credential was saved, and the pasted text was not sent.`,argvWhat:"A credential must not be passed as an argument.",argvWhy:"\
Arguments are written to your shell history and are readable by other processes on this machine while the command runs. Treat the one you just typed as exposed \
and revoke it.",argvFix:"Read it from the terminal, or from a pipe:",argvFixStdin:e=>`printf %s "$TOKEN" | ${e} --stdin`,minting:e=>`Creating this machine's cre\
dential, labelled "${e}"\u2026`,mintFailedWhat:"No credential was created through the browser.",mintFailedWhatDevice:"No credential was created.",mintSessionWhy:"\
The sign-in on this machine could not be used to create one. It may have ended or been revoked.",mintNotMemberWhy:"The account that signed in is not a member of\
 the organization its sign-in names.",mintRateLimitedWhy:"Too many credentials were created for this account in the last hour.",mintRefusedWhy:"The service refu\
sed the request.",mintUnreachableWhy:"The service did not answer.",mintMalformedWhy:"The service answered in a form this version cannot use.",connectTail:"No cr\
edential was saved.",pasteInsteadLabel:"Paste one instead. Create it here, then paste it below:",mintUnconfirmedWhy:"The service created a credential and then r\
efused it.",mintUnconfirmedWhat:"The new credential could not be used.",rateLimitedWait:"Wait up to an hour. A retry before then fails the same way.",rateLimitedAt:e=>`\
Wait until ${e}. A retry before then fails the same way.`,rateLimitedAgain:"Run the command again after that:",notMemberFix:"Ask an owner of the organization to\
 add the account that signed in.",unreachableTried:e=>`It tried ${e}. VIBECOMMIT_MCP_URL, if it is set, must point at the service.`,unreachableFix:"Run the comm\
and again once. If it fails the same way, check the network:",savedChoicesWhy:"Your choices are saved; nothing uploads until sign-in finishes."};const j={floorWhat:"\
VibeCommit needs a newer Node.",floorWhyPrefix:"This package requires Node",floorWhyMiddle:"or newer. It is running on Node",floorFix:"Upgrade Node, then run:"};
const q={notConnected:e=>`VibeCommit is installed but not connected. Run \`${e}\` to start capturing.`,notConnectedFallback:"VibeCommit is installed but not con\
nected. Connect it: vibecommit.ai/install",notConnectedEnvWrongClass:"VibeCommit can't upload: VIBECOMMIT_TOKEN is not a VibeCommit ingest credential. Correct i\
ts value, or unset it.",credentialRejected:e=>`VibeCommit capture stopped: this machine's credential is no longer accepted. Run \`${e}\`.`,credentialRejectedFallback:"\
VibeCommit capture stopped: this machine's credential is no longer accepted. Reconnect: vibecommit.ai/install",credentialRejectedEnv:"VibeCommit capture stopped\
: VIBECOMMIT_TOKEN is no longer accepted. Replace its value, or unset it.",credentialRejectedBudget:120,credentialEnding:(e,t)=>`VibeCommit: this machine's cred\
ential ends ${e}. Run \`${t}\` to renew it.`,credentialEndingFallback:e=>`VibeCommit: this machine's credential ends ${e}. Renew it: vibecommit.ai/install`,credentialEndingEnv:e=>`\
VibeCommit: VIBECOMMIT_TOKEN ends ${e}. Replace its value before then.`,readingEnding:(e,t)=>`VibeCommit: agents can read your history until ${e}. Run \`${t}\` t\
o renew it.`,readingEndingFallback:e=>`VibeCommit: agents can read your history until ${e}. To renew it, sign in to VibeCommit again.`,unsupportedRuntime:(e,t)=>`\
VibeCommit needs Node ${e} or newer; hooks are running on Node ${t}. Nothing is being captured.`,hooksAdded:"VibeCommit added its post-commit and post-rewrite h\
ooks to this clone, so commits can link to sessions.",hooksPathSet:"VibeCommit captures sessions here, not commits: core.hooksPath is set. Run `vibecommit statu\
s` here for the fix.",ownCommitHook:"VibeCommit didn't add its commit hook here: this clone has its own. Run `vibecommit connect` here to chain it.",grantsUnreadable:"\
VibeCommit capture stopped on this machine: ~/.vibecommit/grants.json can't be read. Run `vibecommit status`.",accountGrantsNotHere:(e,t)=>{const o=`${e} ${e===
1?"owner":"owners"}`;const n=`${t} ${t===1?"repository":"repositories"}`;const i=e>0&&t>0?`${o} and ${n}`:e>0?o:n;return`Your account grants ${i} not captured o\
n this machine yet. Run \`vibecommit status\`.`},accountGrantsNotHereFallback:"Your account grants repositories not captured on this machine yet. Run `vibecommi\
t status`."};const G={head:e=>`[OUT-OF-TREE: ${e} bytes withheld`,fill:".",tail:"]",short:"[OUT-OF-TREE]"};const z={whoRunsThis:"Checking whether an agent runs \
this command. On a busy computer this can take up to 10 seconds.",stillSaving:"A session is still being saved. Waiting for it, 5 seconds at most."};const K={connect:"\
vibecommit connect",connectDevice:"vibecommit connect --device",connectHere:"vibecommit connect .",scan:"vibecommit scan",backfill:"vibecommit backfill",auth:"v\
ibecommit auth",authPaste:"vibecommit auth --paste",unsetToken:"unset VIBECOMMIT_TOKEN",signIn:"vibecommit connect --sign-in",connectGithub:e=>`vibecommit conne\
ct --github ${e}`,accountShape:"<account>",machines:"vibecommit machines",machinesRevoke:e=>`vibecommit machines revoke ${e}`,machinesAllow:e=>`vibecommit machi\
nes allow ${e}`,eraseShape:"vibecommit erase <conversation>",erase:e=>`vibecommit erase ${e}`,eraseCancel:e=>`vibecommit erase --cancel ${e}`,status:"vibecommit\
 status",finalize:"vibecommit finalize",finalizeLatest:"vibecommit finalize --latest",report:"vibecommit report",reportRef:"vibecommit report --ref main",reportShape:"\
vibecommit report --since <YYYY-MM-DD> --ref <ref>",reportSince:"vibecommit report --since <YYYY-MM-DD>",reportSinceRef:e=>`vibecommit report --since <YYYY-MM-D\
D> --ref ${e}`,off:"vibecommit off",connectTyped:"vibecommit connect --typed",postCommit:"vibecommit post-commit",why:"vibecommit why src/auth/session.ts:47",whyShape:"\
vibecommit why <file>:<line>",chmodCredentials:"chmod 600 ~/.vibecommit/credentials.json",chmodCloudCredentials:"chmod 600 ~/.vibecommit/cloud-credentials.json",
chmodPendingRevoke:"chmod 600 ~/.vibecommit/pending-revoke.json",chmodDirectory:"chmod 700 ~/.vibecommit",pluginInstall:"/plugin install vibecommit@vibecommit-c\
apture",npmUpdate:"npm install -g @vibe-commit/capture@latest"};const J={dashboard:"https://vibecommit.ai/app",settings:"https://vibecommit.ai/app/settings#mach\
ines",commits:"https://vibecommit.ai/app/commits",conversations:"https://vibecommit.ai/app/conversations",conversation:e=>`https://vibecommit.ai/app/conversatio\
ns/${e}`,codeRabbitIntegration:"https://vibecommit.ai/app/settings/integrations/coderabbit",pluginBundle:"https://github.com/Vibe-Commit/claude-plugin",install:"\
https://vibecommit.ai/install",terms:"https://www.vibecommit.ai/terms",privacy:"https://www.vibecommit.ai/privacy",githubKeys:"https://github.com/settings/keys"};
const Q={unrecognizedWhat:(e,t)=>`${e} is not something \`vibecommit ${t}\` takes.`,acceptsWhy:e=>`Its options are listed under \`${e}\`.`,didYouMean:e=>`Did yo\
u mean ${e}?`,nothingRead:"Nothing was read and nothing was uploaded.",needsValueWhat:e=>`${e} needs a value.`,fixLabel:"See what it takes:",fixLabelCorrected:"\
Or run:",helpCommand:e=>`vibecommit ${e} --help`,agentIdsWhy:e=>`The agent is one of ${e}.`};export{O as ABSENCE,k as AGENT_HOOKS,Q as ARGS,B as AUTH,W as BACKFILL,K as COMMANDS,$ as COMMIT_HOOK,H as COMMIT_SCOPE_NOTICE,b as CONNECT,_ as CREDENTIAL,V as DEVICE,
D as ERRORS,L as FINALIZE,g as HELP,Y as INTERNAL,S as OFF,I as ORG_ANSWER,C as PATH_CLASH,N as PICKER,R as READ,G as REDACTION,E as REJECTED,M as REPLACE,A as REPORT,
U as RETIRE,j as RUNTIME,x as SCAN,v as SETUP,T as SIGNIN,y as STATUS,q as SYSTEM_MESSAGE,P as UPDATE,J as URLS,w as USAGE,z as WAITS,c as WAS_OFF,F as WHY};
