/** A GitHub account's name. Its own module, so the token client can check one without loading what finds one. */
/** As GitHub allows them. `_` is in managed accounts, and a few old names end in `-`. */
const LOGIN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/;
export function isGithubLogin(value) {
    return LOGIN.test(value);
}
/** GitHub's names are compared without case. */
export function sameLogin(a, b) {
    return a.toLowerCase() === b.toLowerCase();
}
//# sourceMappingURL=github_login.js.map