function e(t){if(t!==t.trim())return false;return/^[\x20-\x7E\x80-\xFF]*$/.test(t)}function r(t){return/^[\x21-\x7E]{1,200}$/.test(t)}export{e as headerSafe,r as sessionIdSafe};
