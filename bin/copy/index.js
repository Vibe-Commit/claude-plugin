/**
 * Single entry point for all user-facing copy.
 *
 * Command bodies import from HERE and nowhere else. If you find yourself typing
 * a quoted user-facing string inside a command, it belongs in `strings.ts`; if
 * it describes a commit's evidence, it belongs in `grades.ts` behind the one
 * header renderer.
 */
export { HELP, USAGE, STATUS, FINALIZE, CONNECT, SIGNIN, OFF, SCAN, BACKFILL, PICKER, WHY, READ, REPORT, ORG_ANSWER, ABSENCE, ERRORS, INTERNAL, CREDENTIAL, AUTH, ARGS, RUNTIME, SYSTEM_MESSAGE, REDACTION, COMMANDS, WAITS, URLS, AGENT_HOOKS, SETUP, COMMIT_HOOK, PATH_CLASH, REJECTED, RETIRE, REPLACE, DEVICE, UPDATE, COMMIT_SCOPE_NOTICE, } from "./strings.js";
export { clockAfter, clockAt, relativeAge, shortDate } from "./time.js";
export { BLOCKED_PHRASES, findClaimViolations, } from "./claims.js";
//# sourceMappingURL=index.js.map