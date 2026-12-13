/** What signing in through GitHub says: with an SSH key or in the browser, to a person at a terminal or to the agent that ran the command. */
import { URLS } from "./strings.js";
/**
 * ⛔ SETTLED WORDING (Alexander, 2026-12-12). `connect`, `auth` and the page on this machine show it, and nothing in this package adds to it.
 * Every other statement about what VibeCommit does with a session is on the two pages it links.
 */
export const NOTICE = {
    lines: ["By installing VibeCommit, you agree to the Terms of Service.", "Please read them and the Privacy Policy:"],
    links: [
        { label: "Terms of Service", url: URLS.terms },
        { label: "Privacy Policy", url: URLS.privacy },
    ],
};
const at = (login) => `@${login}`;
export const GITHUB_SIGNIN = {
    // --- which account ---
    accountPrompt: (found) => (found === null ? "GitHub account (press Enter to choose it in the browser): " : `GitHub account [${found}]: `),
    notALogin: "That is not a GitHub account name.",
    // --- the key ---
    withKey: (login) => `Signing in to GitHub as ${at(login)} with an SSH key on this machine…`,
    /** Only where a person can act on it: `ssh-keygen` asks for the passphrase right below this line. */
    unlockKey: "If the key asks, enter its passphrase or touch it.",
    noAccount: (login) => `GitHub has no account named ${login}.`,
    noKey: (login) => `No SSH key on this machine that VibeCommit can use is listed on GitHub for ${at(login)}.`,
    notSigned: "The SSH key could not sign.",
    keyFailed: "Signing in with an SSH key didn't work.",
    machineRevoked: "This machine was revoked, so its SSH key can't sign it in. Approve it in the browser to let it back in.",
    // --- the browser ---
    opening: "Opening GitHub in your browser. Finish signing in there:",
    waiting: "Waiting for GitHub…",
    /** For the agent that ran the command, which shows the person this text. */
    approveWithin: (minutes) => `The person has ${minutes} minutes to approve the sign-in on GitHub.`,
    stillWaiting: (until) => `Still waiting for the person to approve the sign-in on GitHub. It finishes by itself if they approve before ${until}. Nothing else is needed: VibeCommit's tools work from then on.`,
    checkLater: "To check:",
    // --- done ---
    confirm: (login) => `GitHub says you are ${at(login)}. Save this sign-in on this machine?`,
    signedIn: (login) => `Signed in as ${at(login)}.`,
    /** `g` in the picker: what this account captures comes next, and the question after it. */
    held: (login) => `GitHub says you are ${at(login)}. This sign-in is saved only if you say yes below.`,
    newAccount: "This is a new VibeCommit account.",
    /** The undo of a sign-in, and the way to another account. */
    endSignIn: (command) => `To end this machine's sign-in: ${command}`,
    /** Reading is this sign-in's from now on. Uploads stay the variable's. */
    envTokenUploads: "VIBECOMMIT_TOKEN is set, so uploads go on with it and not with the credential just saved.",
    otherAccount: (command) => `Wrong account? Run: ${command}`,
    earlierNotEnded: (command) => `The earlier sign-in could not be ended on the server. To end it, run ${command}.`,
    // --- not done ---
    declined: "Nothing was saved, and this sign-in was ended. Any earlier sign-in on this machine is as it was.",
    declinedNotEnded: (command) => `Nothing was saved, but this sign-in could not be ended on the server. Any earlier sign-in on this machine is as it was. To end this one, run ${command}.`,
    notEnded: (command) => `This sign-in could not be ended on the server. To end it, run ${command}.`,
    /** `--github` on a server from before the CLI's own sign-in: there the account is whoever the website is signed in as. */
    noNamedAccountWhat: (login) => `This server can't sign in as ${at(login)} by name.`,
    noNamedAccountWhy: "It only has the sign-in on its website, which uses the account you are signed in to there. Nothing was requested.",
    noNamedAccountFix: "Sign in there as that account, then run:",
    wrongAccountWhat: (got, asked) => `GitHub signed in ${at(got)}, not ${at(asked)}.`,
    wrongAccountWhy: "Nothing was saved. Any earlier sign-in on this machine is as it was.",
    wrongAccountFix: "Switch accounts on GitHub and run it again, or sign in as the other one:",
    disabledWhat: "This account can't sign in to VibeCommit.",
    disabledWhy: "It was closed or suspended. Nothing was saved.",
    noWayInWhat: "This machine has no browser to sign in with.",
    noWayInKeyFix: `Add an SSH key of this machine at ${URLS.githubKeys}, then run:`,
    noWayInForwardFix: "Or connect to this machine with `ssh -A`, only if you trust it, and run the same command.",
    noAccountFound: "No GitHub account was found on this machine, so no SSH key could be tried.",
    nameAccountFix: "Name your GitHub account, then this machine's SSH key can sign it in:",
    deniedWhy: "The sign-in was cancelled on GitHub.",
    serverErrorWhy: "The server could not finish the sign-in.",
    sandbox: {
        network: "If your agent runs commands in a sandbox, the sandbox may have blocked the network. Run this command again outside it.",
        home: "If your agent runs commands in a sandbox, the sandbox may have blocked the home folder. Run this command again outside it.",
    },
    needsNewerServer: "This server's sign-in needs a person at a terminal.",
    needsNewerServerFix: "Ask the person to run this in a terminal:",
    notAgreed: "Not signed in. Nothing was saved.",
    otherServer: "The earlier sign-in is with another server and was left as it was.",
    // --- the page on this machine ---
    pageTitle: (login) => `GitHub account: ${at(login)}`,
    pageBackToTerminal: "Go back to your terminal to finish signing in to VibeCommit.",
    pageSignedIn: "This machine is signed in to VibeCommit. You can close this tab.",
    pageFailedTitle: "Sign-in didn't finish",
    pageFailed: "Go back to your terminal, or to the agent that ran the command. It says why.",
};
/** Switching this machine to another account. */
export const SWITCH = {
    from: (was, now) => `This machine was signed in as ${at(was)}. It is signed in as ${at(now)} now.`,
    uploaded: (count, was) => count === 1 ? `1 session from this machine was uploaded to ${at(was)} and stays there.` : `${count} sessions from this machine were uploaded to ${at(was)} and stay there.`,
    erase: (signIn, erase) => `To erase one, sign in to that account again with ${signIn}, then run ${erase}.`,
    held: (count, was) => count === 1
        ? `1 session was still waiting to upload to ${at(was)}. It is kept on this machine and is not sent to the new account.`
        : `${count} sessions were still waiting to upload to ${at(was)}. They are kept on this machine and are not sent to the new account.`,
    sendHeld: (command) => `To upload what is waiting to the new account, run ${command}.`,
    open: "A session that is open now continues in the new account from its next turn.",
};
/** What `connect` says at the end of a run where nobody could be asked. An agent reads it. */
export const UNASKED = {
    /** What stands for a name in a command the person fills in. */
    name: "<name>",
    repository: "<owner/repo>",
    stop: (what, command) => `To stop capturing ${what}: ${command}`,
    staysOff: (slug, command) => `${slug} was turned off on this machine, so it stays off. To turn it on again: ${command}`,
    notAdded: (slug, command) => `VibeCommit is already set up on this machine, and ${slug} is not captured. To add it: ${command}`,
    found: "No repository was named, so none is captured yet. These are on this machine:",
    more: (count, command) => `and ${count} more. ${command} lists them all.`,
    add: (command) => `To add one: ${command}`,
    nothingCaptured: (connect, named) => `No repository is captured on this machine yet, so nothing is recorded. To add one, run \`${connect}\` in it, or \`${named}\` from anywhere.`,
    /** Once a choice is saved, plain `connect` adds nothing. */
    nothingCapturedNow: (named) => `No repository is captured on this machine, so nothing is recorded. To add one: ${named}`,
    /** ⛔ The last line of the output, addressed to the agent: uploading what came before is the person's choice. */
    askAboutEarlier: (command) => `Ask the person: upload earlier sessions so you can recall them? If yes, run \`${command}\`.`,
};
//# sourceMappingURL=sign_in.js.map