/**
 * A session as Cursor's command line keeps it: `~/.cursor/chats/<md5 of the folder>/<id>/store.db`, a SQLite file of blobs named by their SHA-256.
 * A message is a JSON blob; one protobuf node lists the messages in order and points to a node with the title and a preview; `meta` names that node.
 *
 * Ported to TypeScript from SpecStory's `reconstruct.go`, https://github.com/specstoryai/getspecstory (specstory-cli/pkg/providers/cursorcli).
 * That file is licensed under the Apache License, Version 2.0 (`LICENSE-APACHE`), and so is this one.
 * Changed: it writes this module's own messages, and the file straight to its place.
 *
 * It has no tool calls: a shell command and its result are text in the agent's message, as every other call is.
 */
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadSqlite } from "../agents/codex_cli.js";
/** Where Cursor looks for session `id` of the folder at `cwd` (its real path). */
export const cursorStorePath = (home, cwd, id) => join(home, ".cursor", "chats", createHash("md5").update(cwd).digest("hex"), id, "store.db");
/** A protobuf field of bytes. */
function field(number, payload) {
    const length = [];
    for (let n = payload.length;; n = Math.floor(n / 128)) {
        if (n < 128) {
            length.push(n);
            break;
        }
        length.push((n % 128) | 128);
    }
    return Buffer.concat([Buffer.from([(number << 3) | 2, ...length]), payload]);
}
export function writeCursorStore(path, text, given) {
    const blobs = new Map();
    const put = (data) => {
        const id = createHash("sha256").update(data).digest();
        blobs.set(id.toString("hex"), data);
        return id;
    };
    const said = [{ role: "user", text: text.start }];
    for (const message of text.messages) {
        const one = message.role === "shell" ? { role: "agent", text: `$ ${message.command}\n${message.output}`.trimEnd() } : message;
        const before = said.at(-1);
        if (one.role === "agent" && before.role === "agent")
            before.text = `${before.text}\n\n${one.text}`;
        else
            said.push({ ...one });
    }
    said.push({ role: "user", text: text.end });
    const ids = said.map((message, i) => put(Buffer.from(JSON.stringify({ ...(message.role === "agent" ? { id: String(i) } : {}), role: message.role === "agent" ? "assistant" : "user", content: [{ type: "text", text: message.text }] }))));
    const title = put(Buffer.concat([field(1, Buffer.from(given.title)), field(2, Buffer.from(randomUUID()))]));
    const empty = put(field(3, Buffer.alloc(0)));
    const preview = put(field(1, field(1, Buffer.from(given.title))));
    const about = put(Buffer.concat([field(1, title), field(2, empty), field(2, preview)]));
    const root = put(Buffer.concat([...ids.map((id) => field(1, id)), field(2, about)])).toString("hex");
    const meta = JSON.stringify({ agentId: given.id, latestRootBlobId: root, name: given.title, mode: "default", createdAt: given.atMs });
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    const db = new (loadSqlite().DatabaseSync)(path);
    try {
        db.exec("CREATE TABLE blobs (id TEXT PRIMARY KEY, data BLOB); CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT); BEGIN");
        const insert = db.prepare("INSERT INTO blobs (id, data) VALUES (?, ?)");
        for (const [id, data] of blobs)
            insert.run(id, data);
        db.prepare("INSERT INTO meta (key, value) VALUES ('0', ?)").run(Buffer.from(meta).toString("hex"));
        db.exec("COMMIT");
    }
    finally {
        db.close();
    }
}
//# sourceMappingURL=cursor_store.js.map