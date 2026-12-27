/**
 * The environment git is started with. In the cloud it is this process's own. In local mode git, too, connects to nothing and starts nothing that could: it
 * fetches no missing object, knows no protocol, asks nobody for a password, runs no file monitor, and has no signature checked (gpg can ask a key server).
 *
 * ⛔ Given to each git call, and never put in this process's environment: an agent that `resume` opens would inherit it, and keep it after a switch.
 */
import { startsNothingThatConnects } from "./mode.js";
const SETTINGS = [
    ["core.fsmonitor", "false"],
    ["log.showSignature", "false"],
];
function localVars(more) {
    if (!startsNothingThatConnects())
        return {};
    // The person's own settings from the environment stay, and ours come after them.
    const settings = [...SETTINGS, ...more];
    const has = Number(process.env.GIT_CONFIG_COUNT ?? "0");
    const from = Number.isSafeInteger(has) && has > 0 ? has : 0;
    return {
        GIT_NO_LAZY_FETCH: "1",
        GIT_ALLOW_PROTOCOL: "none",
        GIT_TERMINAL_PROMPT: "0",
        GIT_CONFIG_COUNT: String(from + settings.length),
        ...Object.fromEntries(settings.flatMap(([key, value], i) => [[`GIT_CONFIG_KEY_${from + i}`, key], [`GIT_CONFIG_VALUE_${from + i}`, value]])),
    };
}
/**
 * Git compares a file in the work tree with a commit through the programs a repository names for it: git-lfs, for example, which knows a server. In local mode
 * none is started, and the file is compared as it is. `named`: the settings' names, as git lists them.
 */
export const withoutFilters = (named) => startsNothingThatConnects() ? named.split("\0").flatMap((name) => (name === "" ? [] : [[name, name.endsWith(".required") ? "false" : ""]])) : [];
/** For `execFileSync`'s `env`. `undefined` is node's own default, this process's environment. */
export function gitEnv(extra = {}, more = []) {
    const vars = { ...extra, ...localVars(more) };
    return Object.keys(vars).length === 0 ? undefined : { ...process.env, ...vars };
}
//# sourceMappingURL=git_env.js.map