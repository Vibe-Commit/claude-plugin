/**
 * Does a shell command invoke `git commit`? The server's transcript producer asks it before it links a commit (`edge_derivation.ts`), and the capture client
 * asks the same question before it judges in which folder a command ran.
 *
 * ⛔ THE CAPTURE CLIENT HAS A BYTE COPY OF THIS FILE (its `src/commit_command.ts`, checked by its hash), so it imports nothing. Change it here, then there.
 */
/**
 * THE MATCHING RULE, WRITTEN DOWN BECAUSE `git commit` IS NOT A FIXED STRING.
 *
 * A `derived` candidate requires BOTH halves, inside ONE sealed turn:
 *
 *   (1) an assistant `tool_use` named `Bash` whose `input.command` contains a
 *       segment that genuinely INVOKES `git commit` — see `invokesGitCommit`;
 *   (2) the tool_result paired to it BY `tool_use_id`, in the SAME turn, whose
 *       text carries git's own commit-created line `[<ref> <sha>]`.
 *
 * The two gates are independent and both are load-bearing. (1) alone would fire
 * on a heredoc body or a `--dry-run`; (2) alone would fire on `git log` output
 * pasted into any tool's result. Requiring both is what makes a false edge —
 * permanent, per `reject_history_mutation()` — hard to produce by accident.
 *
 * ⚠ SAME TURN, BY DECISION. The brief's contract is "the paired tool_result in
 * the SAME turn", and the edge's `first_turn_hash`/`last_turn_hash` window is
 * that one turn. A result that landed in a later turn is refused rather than
 * guessed at — the window would be a claim we cannot evidence.
 *
 * WHAT IS ACCEPTED:
 *   * `git -c user.name=x commit …`, `/usr/bin/git commit`. ⛔ `-c` SETS A
 *     CONFIG KEY, NOT A REPOSITORY, and it must stay accepted — see the
 *     cross-repo refusal below for why removing it would be the larger defect.
 *   * `git commit --amend` — it IS a `git commit` invocation and it prints a
 *     commit-created line. ⚠ CONSEQUENCE, NAMED: if the pre-amend commit
 *     already has an edge, that edge now points at an orphaned object and
 *     CANNOT BE REMOVED (append-only). This table is a faithful record of what
 *     the transcript showed, not a reconciled view of current branch state.
 *   * every commit-created line in the matched result, not just the first. A
 *     chained command (`git commit … && git merge --no-ff …`) prints several
 *     and they cannot be aligned back to individual segments; all of them were
 *     produced by this capture, which is exactly what the edge asserts.
 *
 * WHAT IS REFUSED (each has an explicit negative cell in the test file):
 *   * ⛔ A COMMIT POINTED AT ANOTHER REPOSITORY, in EITHER SPELLING — the flags
 *     `git -C <dir> commit`, `git --git-dir[=]… commit`,
 *     `git --work-tree[=]… commit`, AND the environment prefixes
 *     `GIT_DIR=… git commit`, `GIT_WORK_TREE=… git commit`,
 *     `GIT_COMMON_DIR=… git commit`. The env forms are not a lesser case: they
 *     redirect identically, so covering only the flags would leave the same
 *     permanent row reachable by a one-token respelling. A candidate
 *     carries no repository of its own: `writeCommitEdges` stamps every row
 *     with the CONVERSATION'S `repository_id`, and the far-side
 *     `enforce_capture_commit_repo_consistency()` compares only edge-repo to
 *     conversation-repo — NEVER that the sha is a commit IN that repo — so it
 *     APPROVES a row asserting repo B's sha belongs to repo A. That row is
 *     unrepairable: `reject_history_mutation()` refuses UPDATE and DELETE
 *     alike, so it is permanent on the first attempt.
 *     ⚠ THE DROP IS PERMANENT, NOT A MITIGATION AWAITING A BETTER FIX. A
 *     transcript-derived candidate can never carry a per-candidate repository,
 *     because the client never sees the candidates — the server has only the
 *     command text and a path that is relative to a cwd it does not know.
 *     ⚠ NAMED COST: `git -C . commit` and any `-C` pointing back at the
 *     conversation's OWN repo lose their edge too. Unresolvable here for the
 *     same reason, and a missing row is recoverable in a way a false one is not.
 *     ⚠ NAMED GAP: a redirect established in an EARLIER segment is NOT caught —
 *     `cd ../other && git commit`, and likewise `export GIT_DIR=… && git
 *     commit`. Segments are scanned independently and this file holds no
 *     cross-segment state; adding one is a separate decision, not a defect fix.
 *     Stated, not papered over.
 *     ⛔ `-c`, `--namespace` and ordinary env assignments are NOT in this list
 *     and must not join it: `-c` sets a config key, `--namespace` selects refs
 *     inside the SAME repository, and `GIT_AUTHOR_NAME=bot` names an author.
 *     Dropping on any of them would silently discard legitimate edges — the
 *     same defect pointed the other way, and equally permanent.
 *   * a command that merely MENTIONS the words — `echo "git commit"`, a `-m`
 *     body containing them, a heredoc — because the first token of the segment
 *     is not `git`;
 *   * `git commit --dry-run` and any invocation that created nothing, because
 *     no commit-created line appears in the result;
 *   * a non-`Bash` tool whose input happens to contain `git commit`;
 *   * `make` / `just` / `gh` / a shell alias that commits underneath — no `git
 *     commit` token, so NO `derived` EDGE AT ALL. ⚠ THIS IS D56'S COMMON PATH
 *     AND IT IS PRECISELY WHAT THE `observed` GRADE EXISTS TO COVER. ⛔ THE
 *     MATCHER'S REFUSAL IS UNCHANGED — `observed` closes the hole one layer up,
 *     in `ingest_session.ts`, off the `post-commit` hook's spool (CR-174), and
 *     nothing here should be loosened to chase it.
 *   * `git ci` or any user alias for commit — the server cannot read the
 *     client's git config, so an alias is unknowable here.
 */
export function invokesGitCommit(command) {
    let found = false;
    for (const segment of splitShellSegments(command)) {
        const tokens = tokenizeSegment(segment);
        let i = 0;
        // ⛔ `elsewhere` — THIS SEGMENT POINTS GIT AT ANOTHER REPOSITORY. Set by the
        // env prefixes just below and by three of the global options further down,
        // and by NOTHING ELSE. See the cross-repo refusal in the docblock.
        let elsewhere = false;
        // Leading `FOO=bar` env assignments precede the command word. Their NAMES
        // are read, not skipped past: `GIT_DIR`, `GIT_WORK_TREE` and
        // `GIT_COMMON_DIR` are the ENVIRONMENT SPELLINGS of `--git-dir` and
        // `--work-tree` and redirect exactly as those do, so
        // `GIT_DIR=../other/.git git commit` is the same false, permanent row as
        // `git --git-dir=../other/.git commit`. Every other assignment
        // (`GIT_AUTHOR_NAME=bot`, `GITHUB_TOKEN=…`) leaves the repository alone.
        while (i < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[i])) {
            const t = tokens[i];
            if (t.startsWith("GIT_DIR=") || t.startsWith("GIT_WORK_TREE=") || t.startsWith("GIT_COMMON_DIR=")) {
                elsewhere = true;
            }
            i += 1;
        }
        const head = tokens[i];
        if (head === undefined)
            continue;
        // `git`, `/usr/bin/git`, `./git` — the command word, not a substring of it.
        if (head !== "git" && !head.endsWith("/git"))
            continue;
        i += 1;
        // Skip git's GLOBAL options, which sit before the subcommand. The two-token
        // forms must consume their argument or `-C commit` would read as `commit`.
        //
        // ⛔ Only the three options that point git at ANOTHER REPOSITORY set
        // `elsewhere`. `-c` sets a CONFIG KEY and `--namespace` selects a ref
        // namespace inside the SAME repository — neither may ever set it. Adding
        // `-c` here would discard every `git -c user.email=… commit`, which is the
        // same defect pointed the other way and just as permanent.
        while (i < tokens.length) {
            const t = tokens[i];
            if (t === "-C" || t === "--git-dir" || t === "--work-tree") {
                elsewhere = true;
                i += 2;
                continue;
            }
            if (t === "-c" || t === "--namespace") {
                i += 2;
                continue;
            }
            if (t.startsWith("--git-dir=") || t.startsWith("--work-tree=")) {
                elsewhere = true;
                i += 1;
                continue;
            }
            if (t.startsWith("--namespace=")
                || t.startsWith("--exec-path") || t === "--no-pager" || t === "--paginate" || t === "-p"
                || t === "--bare" || t === "--literal-pathspecs" || t === "--no-replace-objects") {
                i += 1;
                continue;
            }
            break;
        }
        if (tokens[i] !== "commit")
            continue;
        // A redirected commit disqualifies the WHOLE command, not this segment
        // alone: the caller attributes EVERY commit-created line in the paired
        // result to the command, and those lines cannot be aligned back to the
        // segment that produced them. So `git -C ../other commit && git commit`
        // must yield nothing — keeping it would stamp repo B's sha with repo A's
        // id, which is precisely the row this refusal exists to prevent.
        if (elsewhere)
            return false;
        found = true;
    }
    return found;
}
/**
 * Split a shell command into segments on `&&`, `||`, `;`, `|`, `&` and newline,
 * respecting single quotes, double quotes and backslash escapes.
 *
 * Quote-awareness is the point: without it, `git commit -m "a && b"` splits
 * inside the message and the tail segment `b"` is scanned as a command. It is
 * NOT a shell parser — heredoc bodies come through as ordinary segments, which
 * is safe here because the second gate (a commit-created line in the result)
 * refuses them anyway.
 */
function splitShellSegments(command) {
    const out = [];
    let current = "";
    let quote = null;
    for (let i = 0; i < command.length; i += 1) {
        const c = command[i];
        if (quote !== null) {
            current += c;
            if (c === "\\" && quote === '"' && i + 1 < command.length) {
                i += 1;
                current += command[i];
            }
            else if (c === quote) {
                quote = null;
            }
            continue;
        }
        if (c === "\\" && i + 1 < command.length) {
            current += c + command[i + 1];
            i += 1;
            continue;
        }
        if (c === '"' || c === "'") {
            quote = c;
            current += c;
            continue;
        }
        if (c === "\n" || c === ";" || c === "&" || c === "|") {
            // `&&` / `||` are two characters; either way the run is one separator.
            out.push(current);
            current = "";
            while (i + 1 < command.length && (command[i + 1] === "&" || command[i + 1] === "|"))
                i += 1;
            continue;
        }
        current += c;
    }
    out.push(current);
    return out;
}
/** Whitespace-split one segment into tokens, stripping surrounding quotes. */
function tokenizeSegment(segment) {
    const tokens = [];
    let current = "";
    let quote = null;
    let started = false;
    const flush = () => {
        if (started)
            tokens.push(current);
        current = "";
        started = false;
    };
    for (let i = 0; i < segment.length; i += 1) {
        const c = segment[i];
        if (quote !== null) {
            if (c === "\\" && quote === '"' && i + 1 < segment.length) {
                i += 1;
                current += segment[i];
            }
            else if (c === quote) {
                quote = null;
            }
            else {
                current += c;
            }
            continue;
        }
        if (c === "\\" && i + 1 < segment.length) {
            i += 1;
            current += segment[i];
            started = true;
            continue;
        }
        if (c === '"' || c === "'") {
            quote = c;
            started = true;
            continue;
        }
        if (/\s/.test(c)) {
            flush();
            continue;
        }
        current += c;
        started = true;
    }
    flush();
    return tokens;
}
//# sourceMappingURL=commit_command.js.map