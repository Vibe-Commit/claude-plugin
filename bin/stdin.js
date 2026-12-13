/** Read all of stdin as UTF-8; an error resolves to "" (an ordinary empty answer, never a throw). */
export function readStdin() {
    return new Promise((resolve) => {
        let buf = "";
        process.stdin.setEncoding("utf8");
        process.stdin.on("data", (chunk) => {
            buf += chunk;
        });
        process.stdin.on("end", () => resolve(buf));
        process.stdin.on("error", () => resolve(""));
    });
}
/**
 * What was piped in, for a command that works without it. A file, or a pipe somebody writes to, is read to its end. `/dev/null` and a pipe
 * that stays silent are nothing: agents hold a pipe open for the whole command, and waiting for its end would be waiting for ever.
 */
export async function readPiped(silenceMs = 5_000) {
    const { fstatSync } = await import("node:fs");
    try {
        if (fstatSync(0).isCharacterDevice())
            return "";
    }
    catch {
        return "";
    }
    return await new Promise((resolve) => {
        let buf = "";
        const settle = () => {
            clearTimeout(silent);
            process.stdin.pause();
            // An open pipe must not keep the process alive after the command is done.
            process.stdin.unref?.();
            resolve(buf);
        };
        const silent = setTimeout(settle, silenceMs);
        process.stdin.setEncoding("utf8");
        process.stdin.on("data", (chunk) => {
            clearTimeout(silent);
            buf += chunk;
        });
        process.stdin.on("end", settle);
        process.stdin.on("error", settle);
    });
}
//# sourceMappingURL=stdin.js.map