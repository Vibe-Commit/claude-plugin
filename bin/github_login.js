const e=/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/;function n(t){return e.test(t)}function r(t,o){return t.toLowerCase()===o.toLowerCase()}export{n as isGithubLogin,r as sameLogin};
