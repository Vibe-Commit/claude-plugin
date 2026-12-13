/** The settled notice (`copy/sign_in.ts`), as `connect` and `auth` print it. */
import { NOTICE } from "../copy/sign_in.js";
import { paint } from "../term.js";
export function noticeLines(colour) {
    const gutter = Math.max(...NOTICE.links.map(({ label }) => label.length)) + 3;
    return [...NOTICE.lines.map((line) => `  ${line}`), "", ...NOTICE.links.map(({ label, url }) => `    ${label.padEnd(gutter)}${paint(colour, "accent", url)}`)];
}
//# sourceMappingURL=notice.js.map