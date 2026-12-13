/**
 * The page on this machine that the browser shows: the notice with its links, and the account that signed in. It needs no click. It is there
 * because the person may not see what the CLI printed to an agent.
 *
 * Served from `127.0.0.1`, not from a file: an `.html` file can open in an editor.
 */
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
export const PAGE_HEADERS = {
    "content-type": "text/html; charset=utf-8",
    // No script, no request to anywhere, and nothing kept.
    "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'",
    "cache-control": "no-store",
    "referrer-policy": "no-referrer",
    connection: "close",
};
const escape = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function renderPage(page) {
    return [
        "<!doctype html>",
        '<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">',
        `<title>${escape(page.title)}</title>`,
        "<style>:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;max-width:34rem;margin:15vh auto;padding:0 1.5rem}h1{font-size:1.25rem}</style>",
        "</head><body>",
        `<h1>${escape(page.title)}</h1>`,
        ...page.lines.map((line) => `<p>${escape(line)}</p>`),
        ...(page.links.length === 0 ? [] : ["<ul>", ...page.links.map(({ label, url }) => `<li><a href="${escape(url)}">${escape(label)}</a></li>`), "</ul>"]),
        "</body></html>",
    ].join("\n");
}
/** Long enough for a browser that was not running. The command waits no longer than this for a page nobody may open. */
const SERVE_MS = 5_000;
/** Show the page in the browser once. Resolves when it was fetched, or when nobody came. Never throws: a page that can't open is no failure. */
export async function showPage(html, openBrowser, waitMs = SERVE_MS) {
    // Any program on this machine can reach the port, so only the address the browser was given answers.
    const path = `/${randomBytes(16).toString("hex")}`;
    await new Promise((resolve) => {
        const server = createServer((req, res) => {
            if (req.url !== path) {
                res.writeHead(404, { connection: "close" }).end();
                return;
            }
            res.writeHead(200, PAGE_HEADERS);
            res.end(html, () => finish());
        });
        const finish = () => {
            clearTimeout(timer);
            server.close();
            resolve();
        };
        const timer = setTimeout(() => {
            server.closeAllConnections();
            finish();
        }, waitMs);
        server.on("error", finish);
        server.listen(0, "127.0.0.1", () => {
            if (!openBrowser(`http://127.0.0.1:${server.address().port}${path}`))
                finish();
        });
    });
}
//# sourceMappingURL=local_page.js.map