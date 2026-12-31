import{URLS as t}from"./strings.js";const s={lines:["By installing VibeCommit, you agree to the Terms of Service.","Please read them and the Privacy Policy:"],links:[
{label:"Terms of Service",url:t.terms},{label:"Privacy Policy",url:t.privacy}]};const i=n=>`@${n}`;const a={accountPrompt:n=>n===null?"GitHub account (press Ent\
er to choose it in the browser): ":`GitHub account [${n}]: `,notALogin:"That is not a GitHub account name.",withKey:n=>`Signing in to GitHub as ${i(n)} with an \
SSH key on this machine\u2026`,unlockKey:"If the key asks, enter its passphrase or touch it.",noAccount:n=>`GitHub has no account named ${n}.`,noKey:n=>`No SSH \
key on this machine that VibeCommit can use is listed on GitHub for ${i(n)}.`,notSigned:"The SSH key could not sign.",keyFailed:"Signing in with an SSH key didn\
't work.",machineRevoked:"This machine was revoked, so its SSH key can't sign it in. Approve it in the browser to let it back in.",opening:"Opening GitHub in yo\
ur browser. Finish signing in there:",waiting:"Waiting for GitHub\u2026",approveWithin:n=>`The person has ${n} minutes to approve the sign-in on GitHub.`,stillWaiting:n=>`\
Still waiting for the person to approve the sign-in on GitHub. It finishes by itself if they approve before ${n}. Nothing else is needed: VibeCommit's tools wor\
k from then on.`,checkLater:"To check:",confirm:n=>`GitHub says you are ${i(n)}. Save this sign-in on this machine?`,signedIn:n=>`Signed in as ${i(n)}.`,held:n=>`\
GitHub says you are ${i(n)}. This sign-in is saved only if you say yes below.`,newAccount:"This is a new VibeCommit account.",endSignIn:n=>`To end this machine'\
s sign-in: ${n}`,envTokenUploads:"VIBECOMMIT_TOKEN is set, so uploads go on with it and not with the credential just saved.",otherAccount:n=>`Wrong account? Run\
: ${n}`,earlierNotEnded:n=>`The earlier sign-in could not be ended on the server. To end it, run ${n}.`,declined:"Nothing was saved, and this sign-in was ended.\
 Any earlier sign-in on this machine is as it was.",declinedNotEnded:n=>`Nothing was saved, but this sign-in could not be ended on the server. Any earlier sign-\
in on this machine is as it was. To end this one, run ${n}.`,notEnded:n=>`This sign-in could not be ended on the server. To end it, run ${n}.`,noNamedAccountWhat:n=>`\
This server can't sign in as ${i(n)} by name.`,noNamedAccountWhy:"It only has the sign-in on its website, which uses the account you are signed in to there. Not\
hing was requested.",noNamedAccountFix:"Sign in there as that account, then run:",wrongAccountWhat:(n,e)=>`GitHub signed in ${i(n)}, not ${i(e)}.`,wrongAccountWhy:"\
Nothing was saved. Any earlier sign-in on this machine is as it was.",wrongAccountFix:"Switch accounts on GitHub and run it again, or sign in as the other one:",
disabledWhat:"This account can't sign in to VibeCommit.",disabledWhy:"It was closed or suspended. Nothing was saved.",noWayInWhat:"This machine has no browser t\
o sign in with.",noWayInKeyFix:`Add an SSH key of this machine at ${t.githubKeys}, then run:`,noWayInForwardFix:"Or connect to this machine with `ssh -A`, only \
if you trust it, and run the same command.",noAccountFound:"No GitHub account was found on this machine, so no SSH key could be tried.",nameAccountFix:"Name you\
r GitHub account, then this machine's SSH key can sign it in:",deniedWhy:"The sign-in was cancelled on GitHub.",serverErrorWhy:"The server could not finish the \
sign-in.",sandbox:{network:"If your agent runs commands in a sandbox, the sandbox may have blocked the network. Run this command again outside it.",home:"If you\
r agent runs commands in a sandbox, the sandbox may have blocked the home folder. Run this command again outside it."},needsNewerServer:"This server's sign-in n\
eeds a person at a terminal.",needsNewerServerFix:"Ask the person to run this in a terminal:",notAgreed:"Not signed in. Nothing was saved.",otherServer:"The ear\
lier sign-in is with another server and was left as it was.",pageTitle:n=>`GitHub account: ${i(n)}`,pageBackToTerminal:"Go back to your terminal to finish signi\
ng in to VibeCommit.",pageSignedIn:"This machine is signed in to VibeCommit. You can close this tab.",pageFailedTitle:"Sign-in didn't finish",pageFailed:"Go bac\
k to your terminal, or to the agent that ran the command. It says why."};const r={from:(n,e)=>`This machine was signed in as ${i(n)}. It is signed in as ${i(e)}\
 now.`,uploaded:(n,e)=>n===1?`1 session from this machine was uploaded to ${i(e)} and stays there.`:`${n} sessions from this machine were uploaded to ${i(e)} an\
d stay there.`,erase:(n,e)=>`To erase one, sign in to that account again with ${n}, then run ${e}.`,held:(n,e)=>n===1?`1 session was still waiting to upload to ${i(
e)}. It is kept on this machine and is not sent to the new account.`:`${n} sessions were still waiting to upload to ${i(e)}. They are kept on this machine and a\
re not sent to the new account.`,sendHeld:n=>`To upload what is waiting to the new account, run ${n}.`,open:"A session that is open now continues in the new acc\
ount from its next turn."};const h={name:"<name>",repository:"<owner/repo>",stop:(n,e)=>`To stop capturing ${n}: ${e}`,staysOff:(n,e)=>`${n} was turned off, so \
it stays off. To turn it on again: ${e}`,notAdded:(n,e)=>`VibeCommit is already set up on this machine, and ${n} is not captured. To add it: ${e}`,found:"No rep\
ository was named, so none is captured yet. These are on this machine:",more:(n,e)=>`and ${n} more. ${e} lists them all.`,add:n=>`To add one: ${n}`,nothingCaptured:(n,e)=>`\
No repository is captured on this machine yet, so nothing is recorded. To add one, run \`${n}\` in it, or \`${e}\` from anywhere.`,nothingCapturedNow:n=>`No rep\
ository is captured on this machine, so nothing is recorded. To add one: ${n}`,askAboutEarlier:n=>`Ask the person: upload earlier sessions so you can recall the\
m? If yes, run \`${n}\`.`};export{a as GITHUB_SIGNIN,s as NOTICE,r as SWITCH,h as UNASKED};
