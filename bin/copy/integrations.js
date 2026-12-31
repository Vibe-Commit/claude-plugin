const a={noticeCopilot:e=>`GitHub Copilot will be able to read every conversation linked to ${e}. A session that worked in several repositories is linked to eac\
h, with everything it did in the others. The text goes to GitHub and its model providers, which includes Copilot's coding agent. What Copilot writes on GitHub c\
an be read by everyone who can read the pull request.`,noticeCodeRabbit:e=>`CodeRabbit will be able to read every conversation linked to ${e}. A session that wo\
rked in several repositories is linked to each, with everything it did in the others. The text goes to CodeRabbit and its model providers. What CodeRabbit write\
s on GitHub can be read by everyone who can read the pull request.`,question:"Connect it? [y/N]",declined:"Nothing was connected.",none:"No repository is connec\
ted yet.",botName:e=>e==="copilot"?"GitHub Copilot":"CodeRabbit",repositoriesLine:(e,t)=>e===""?`Repositories: ${t} you can't read in VibeCommit`:`Repositories:\
 ${e}${t===0?"":`, and ${t} more you can't read in VibeCommit`}`,hiddenRepositories:e=>e===1?"a repository you can't read in VibeCommit":`${e} repositories you \
can't read in VibeCommit`,waiting:e=>`Waiting \xB7 Connected ${e}. No review has read it yet`,working:(e,t)=>`Working \xB7 Read ${e} ${t}`,readPullRequest:e=>`#${e}`,
readConversation:"a conversation",ended:e=>`Stopped \xB7 Access ended on ${e}`,skillMarkersWhy:e=>`The markers in ${e} aren't one begin followed by one end, or \
the file couldn't be read, so it was left alone.`,skillBranchBusyWhy:e=>`The branch ${e} holds changes to other files, so it was left alone. Delete or merge it,\
 then run it again.`,skillBranchBusyAfterDisconnect:e=>`The branch ${e} holds changes to other files, so it was left alone. Delete or merge it, then remove the \
VibeCommit section from the review skill by hand.`,skillOtherWayWhy:e=>`A pull request from the skill branch goes the other way: ${e}. Close it first.`,stopped:(e,t)=>`\
Stopped \xB7 ${e} ${t}`,unreadable:(e,t)=>`${e} ${t}`,stoppedHidden:e=>e===1?"Stopped \xB7 Its repository is one you can't read in VibeCommit.":"Stopped \xB7 Its r\
epositories are ones you can't read in VibeCommit.",accessEnds:e=>`Access ends ${e}`,why:{not_covered:"isn't covered by the GitHub App any more.",left_organization:"\
is no longer in this organization.",other_account:"moved to another GitHub account."},whyFallback:"can't be read right now.",connected:(e,t)=>`${e} is connected\
 to ${t}.`,renewed:e=>`${e} has a new token. The old one has stopped working.`,repositoryAdded:e=>`Added ${e} to the CodeRabbit connection. It keeps its token.`,
alreadyConnected:e=>`${e} was already connected. Nothing changed.`,addedScopeStep:e=>`If you use Review scopes in CodeRabbit, choose VibeCommit in the one that \
holds ${e}.`,secretSet:e=>`Saved the secret ${e} in the repository's Agents secrets.`,secretPresent:e=>`The secret ${e} is still there.`,skillOpened:e=>`Opened \
a pull request that adds the review skill: ${e}`,skillPresent:"The review skill is already in the repository.",skillWaiting:e=>`The pull request that adds the r\
eview skill is still open: ${e}`,blockLead:e=>`Paste this into the repository's Copilot MCP configuration (${e}). It holds no secret:`,checkBlockUnknown:"Couldn\
't check the repository's Copilot MCP configuration.",checkSkillUnknown:"Couldn't check the review skill.",checkByHandLead:"If an earlier run stopped halfway, c\
heck by hand:",checkFound:"The VibeCommit block is in the repository's Copilot MCP configuration.",checkMissing:"The VibeCommit block is not in the repository's\
 Copilot MCP configuration yet.",checkSecretMissing:e=>`The secret ${e} is not there. Run connect again with --renew to make a new token.`,checkSecretUnknown:e=>`\
Couldn't check whether the secret ${e} is there.`,checkNotConnected:e=>`${e} isn't connected to GitHub Copilot.`,coderabbitCreated:"Created the connection in Co\
deRabbit.",coderabbitUpdated:"Put the new token in CodeRabbit's connection.",stepsLead:"Left for a person:",step:(e,t)=>`${e}. ${t}`,rerunLead:"To finish, run:",
disconnected:(e,t)=>`${e} can no longer read ${t}. The token has ended.`,repositoryRemoved:e=>`Removed ${e} from the CodeRabbit connection.`,alreadyEnded:"It wa\
s already disconnected.",secretDeleted:e=>`Deleted the secret ${e}.`,skillRemovalOpened:e=>`Opened a pull request that removes the review skill section: ${e}`,coderabbitDeleted:"\
Deleted the connection in CodeRabbit.",leftLead:"Left for a person:",notAdminWhat:e=>e===""?"Only a GitHub admin of every repository on this connection can do t\
hat, and one of them is a repository you can't read.":`Only an admin of ${e} on GitHub can connect it.`,notAdminWhy:"Nothing was connected.",notReadyWhat:e=>`${e}\
 can't be connected right now.`,notReadyWhy:{not_covered:"The GitHub App doesn't cover it.",other_account:"It is under another GitHub account now. Point git's o\
rigin at the new address. VibeCommit takes the new name from the next session captured there. Then run it again with the new name.",upgrade_required:"This versi\
on of the command is too old to connect CodeRabbit. Update the command, then run it again."},differentAccountsWhat:"A CodeRabbit connection covers one GitHub ac\
count. These repositories belong to more than one.",rateLimitedWhat:"The VibeCommit server is limiting how often you can do this.",rateLimitedWhy:"Nothing was c\
hanged. Wait, then run it again.",githubUnavailableWhat:"GitHub couldn't be asked, so nothing was connected.",againFix:"Run it again:",notConnectedWhat:e=>`${e}\
 isn't connected.`,noConnectionWhat:"There is no CodeRabbit connection to change.",ghMissingWhat:"The GitHub command line, gh, isn't on this machine.",ghOldWhat:e=>`\
Your gh${e===null?"":` (${e})`} can't write Agents secrets.`,ghOldWhy:"That needs gh 2.93.0 or later. Nothing was connected.",ghUpgradeFix:"Upgrade gh, then run\
 it again:",ghNoAdminWhat:e=>`None of the GitHub accounts gh is signed in to is an admin of ${e}.`,ghNoAdminWhy:"gh was left as it was. Nothing was connected.",
ghNoAdminFix:"Sign in to gh with an admin account, then run it again:",keyNeededWhat:"CodeRabbit needs an API key to make the connection.",keyNeededHow:"Set COD\
ERABBIT_API_KEY to a CodeRabbit API key of type User, made by someone whose role may manage connections (workspace_integration_management:write and :delete), an\
d run the command again. The key is used for these requests only. It is never stored or printed.",get keyNeededWhy(){return`${this.keyNeededHow} Nothing was con\
nected.`},stepFailedWhat:e=>`Could not ${e}.`,stepFailedUndone:"The new token was ended and nothing is left connected.",stepFailedRenew:"The new token is not in\
 place, and the old one has already stopped working.",tokenPlaced:"The new token is saved in the repository's secrets. Only this step is left.",stepFailedSecretLeft:e=>`\
The new token was ended, so it no longer works. The Agents secret ${e} is still in the repository: delete it in the repository's settings, or run it again, whic\
h replaces it.`,notUndone:"The new token could not be ended.",endThenRunFix:"End the new token first, once for each repository, then run it again:",endFix:"End \
the new token, once for each repository:",stepFailedFix:"Run it again:",stepSecret:"save the secret in the repository",stepCheckSecret:"check that the secret is\
 in the repository",stepSkill:"open the pull request that adds the review skill",stepCodeRabbit:"put the token in CodeRabbit",skillMissing:"The review skill is \
not on the repository's default branch yet.",notAllowedWhy:"Only the person who connected it, or an owner or admin of the organization, can change it.",cleanUpByHand:e=>`\
Delete the Agents secret ${e} and open a pull request that removes the review skill section. gh could not be used.`,cleanUpPastedBlock:"The pasted block is stil\
l in the repository's Copilot MCP configuration. Remove it there.",cleanUpPastedBlockMaybe:"If you pasted the block into the repository's Copilot MCP configurat\
ion, remove it there.",cleanUpMergeRemoval:e=>`Merge the pull request that removes the review skill section, unless another VibeCommit organization has connecte\
d this repository to Copilot by then: ${e}`,cleanUpSecretByHand:e=>`Delete the Agents secret ${e} in the repository's settings.`,cleanUpSkillByHand:"Remove the \
VibeCommit section from the review skill.",cleanUpOpenSkillPr:e=>`A pull request from the vibecommit/review-skill branch is still open: ${e}. Close it if it add\
s the review skill. If it removes it, merge it unless another VibeCommit organization connects this repository to Copilot.`,keyAccountWhat:e=>`The CodeRabbit AP\
I key isn't confirmed to be for the GitHub account ${e}.`,keyAccountHow:"Use a key of type User, made by someone whose role may manage connections (workspace_in\
tegration_management:write and :delete), in that account's CodeRabbit organization. An agentic or workspace key can't be used here. Accounts in CodeRabbit's EU \
region have their own address and can't use this command: use the By hand steps on the website, under Settings, Integrations, CodeRabbit, which don't use a key.",
keyAccountWhyOther:(e,t)=>`It is for ${e}: a token made for ${t}'s repositories would go into ${e}'s CodeRabbit. Nothing was connected.`,keyAccountWhyUnknown:"C\
odeRabbit didn't say which GitHub account it is for, refused the key, gave no answer, or the key isn't of type User. Nothing was connected.",keyMovedWhy:(e,t)=>`\
VibeCommit has these repositories under ${t} now, not ${e}. The key is for ${e}, so nothing was sent to CodeRabbit. Point git's origin at the new address. VibeC\
ommit takes the new name from the next session captured there. Then run it again with the new name and a key made in ${t}'s CodeRabbit organization.`,keyAccountFix:e=>`\
Use a key made in ${e}'s CodeRabbit organization, then run it again:`,coderabbitNotOursElsewhereWhat:(e,t)=>`CodeRabbit already has a connection named VibeCommi\
t for ${t}, not ${e}.`,coderabbitNotOursElsewhereWhy:"It is that account's, so it was left alone and nothing was connected. Leave it. The By hand steps on the w\
ebsite, under Settings, Integrations, CodeRabbit, are the other way, and they don't use a key.",coderabbitAlsoElsewhere:e=>`Another one is for ${e}: leave that \
one.`,coderabbitNotOursWhat:e=>`CodeRabbit already has a connection named VibeCommit that this command didn't make for ${e}.`,coderabbitNotOursWhy:"It has no ma\
rk from this command, so it was made by hand. It was left as it is. Nothing was connected.",coderabbitNotOursFix:"Delete it on CodeRabbit's connections page, th\
en run it again:",coderabbitCannotReplaceWhat:e=>`CodeRabbit already has a connection named VibeCommit that this command can't replace for ${e}.`,coderabbitEarlierWhy:(e,t)=>`\
It is marked for VibeCommit connection ${e}, not this one, so it was left alone. It may be an earlier one, or another VibeCommit organization's. Delete it on Co\
deRabbit's connections page only if no VibeCommit organization you use still has that connection. The Integrations page of each shows what is connected: ${t}`,coderabbitEarlierFix:"\
Once it is gone, run it again:",coderabbitTwoWhy:"Two connections of that name carry this command's mark for this connection, so neither was changed. Nothing wa\
s connected.",coderabbitBeforeNoAnswer:"It gave no answer. Nothing was connected.",coderabbitBeforeRefused:e=>`It answered ${e}. Nothing was connected.`,coderabbitDeniedTodo:(e,t,o)=>{
const n=e===401?"CodeRabbit didn't accept the key. Check that it is of type User, that it was copied whole and that it is still listed on CodeRabbit's API keys \
page.":"Check that the key is of type User and that its owner is an admin of the CodeRabbit organization. Reconnect GitHub on CodeRabbit's API keys page.";const i=o?
"Accounts in CodeRabbit's EU region have their own address and can't use this command. ":"";return`${n} ${i}If it still refuses, connect By hand on the website,\
 which needs no key: ${t}`},coderabbitDenied(e,t,o){return`It answered ${e}. Nothing was connected. ${this.coderabbitDeniedTodo(e,t,o)}`},disconnectKeyAccount:e=>`\
The CodeRabbit API key isn't confirmed to be for ${e}, so nothing was deleted in CodeRabbit.`,disconnectNotMarked:"The connection named VibeCommit in CodeRabbit\
 has no mark from this command, so it was not deleted.",disconnectNotMarkedAlso:"Another has no mark from this command, so it was not deleted either.",disconnectMarkedElsewhere:e=>`\
The connection named VibeCommit in CodeRabbit is marked for ${e}, not as this one, so it was left alone. Leave it.`,disconnectEarlier:(e,t)=>`The connection nam\
ed VibeCommit in CodeRabbit is marked for VibeCommit connection ${e}, not this one, so it was not deleted. It may be an earlier one, or another VibeCommit organ\
ization's. Delete it, and take it out of its Review scope, only if no VibeCommit organization you use still has that connection. The Integrations page of each s\
hows what is connected: ${t}`,severalWhat:e=>`More than one CodeRabbit connection lists ${e}.`,severalWhy:(e,t)=>`They are for ${e}. Nothing was changed. Remove\
 it from the one you mean on the website: ${t}`,changedAccount:e=>`This is the CodeRabbit connection for the GitHub account ${e}.`,seeWhatIsLeft:"See what is le\
ft:",lostUnreachableWhat:"The VibeCommit server could not be reached.",lostFailedWhat:"The VibeCommit server could not answer.",lostWhy:"It may or may not have \
been done.",moreThanOneWhat:e=>`There is more than one CodeRabbit connection: ${e}.`,moreThanOneWhy:"Name the one to disconnect by a repository of it. Run it on\
ce for each of its repositories, with --repo owner/name.",coderabbitFailedWhat:"CodeRabbit didn't take the connection.",coderabbitNoAnswerNew:"It gave no answer\
, so a connection named VibeCommit may have been made there. If you find one with a token that no longer works, delete it in CodeRabbit's connections page.",coderabbitNoAnswerRenew:"\
It gave no answer, so its connection may not have the new token.",coderabbitCannotTell:"It can't be told whether the VibeCommit connection in CodeRabbit is this\
 one: it was made by hand.",coderabbitNoneForOwner:(e,t,o)=>`CodeRabbit has no connection for ${e} here: the one named VibeCommit is for ${t}. Leave it. The By \
hand steps on the website are the other way, and they don't use a key: ${o}`,coderabbitMissingWhyAdded:"The repository was added, but CodeRabbit has no connecti\
on named VibeCommit at our address. A new token will make one.",coderabbitMissingWhat:"The connection isn't in CodeRabbit.",coderabbitMissingWhy:"VibeCommit say\
s it is connected, but CodeRabbit has no connection named VibeCommit at our address. A new token will make one.",coderabbitNotChecked:"It wasn't checked that th\
e connection is still in CodeRabbit: CODERABBIT_API_KEY isn't set. If it isn't there, run:",serverChangedWhy:"The server gave the connection another name or add\
ress than it did a moment ago, so nothing was sent to CodeRabbit.",coderabbitNotCheckedList:"It wasn't checked that the connection is still in CodeRabbit: its l\
ist couldn't be read. If it isn't there, run:",coderabbitNotCheckedKey:e=>`It wasn't checked that the connection is still in CodeRabbit: the key isn't confirmed\
 to be for ${e}, and nothing was sent to CodeRabbit for it. If it isn't there, run:`,coderabbitRefusedWhy:e=>`It answered ${e}.`,usageWhat:e=>`\`integrations\` do\
esn't take ${e??"that argument"}.`,usageWhy:"It takes connect, check or disconnect, a bot (copilot or coderabbit) and --repo owner/name.",needsBotWhat:"Name the\
 bot: copilot or coderabbit.",needsRepoWhat:"Name the repository with --repo owner/name.",badRepoWhat:e=>`${e??"That value"} isn't a repository name. Write it a\
s owner/name.`,tooManyReposWhat:e=>`Name up to ${e} repositories at a time. Run it again to add more.`,copilotOneRepoWhat:"GitHub Copilot connects one repositor\
y at a time.",checkCopilotOnlyWhat:"`check` is for GitHub Copilot.",flagNotHereWhat:e=>`${e} doesn't belong here.`,flagNotHereWhy:(e,t)=>`${e} is for \`${t}\`.`,
usageFix:"See the options:",helpCommand:"vibecommit integrations --help",accountCommands:{list:"vibecommit integrations",connect:(e,t,o)=>`vibecommit integratio\
ns connect ${e} ${t.map(n=>`--repo ${n}`).join(" ")}${o}`,check:e=>`vibecommit integrations check copilot --repo ${e}`,disconnect:(e,t)=>`vibecommit integration\
s disconnect ${e}${t===null?"":` --repo ${t}`}`}};export{a as INTEGRATIONS};
