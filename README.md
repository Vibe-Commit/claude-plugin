# VibeCommit — Claude Code Plugin

One-command install for session capture in Claude Code.
VibeCommit records what your AI agent did: Claude Code hooks capture sessions at
their Stop, PreCompact, and SessionEnd boundaries by default, with an opt-in hook
for capture at the moment of commit — see [below](#optional-capture-on-every-commit-compliance-tier).

## Install

```
/plugin marketplace add Vibe-Commit/claude-plugin
/plugin install vibecommit@vibecommit-capture
```

That's it. Claude Code now:
- Fires Claude Code hooks on `Stop`, `PreCompact`, and `SessionEnd` that invoke
  the bundled capture client directly — capture that does not depend on the
  agent calling a tool
- Starts VibeCommit's history tools from the same bundled client, so your agent
  can explain code from the sessions behind it and find, read and diff your
  captured history, once this machine is signed in
  (`explain_code`, `find_conversations`, `read_conversation`,
  `commit_coverage`, `diff_conversation`)
- Adds the session's id to each `explain_code`, `find_conversations` and
  `commit_conversation` call, so a search leaves out the session that runs it
  and finds your others. That hook changes nothing else and decides no permission

## Connect this machine (once)

Installing the plugin registers the hooks; **capture does nothing until this machine has a credential**,
and until then a session shows *"VibeCommit is installed but not connected."* The plugin puts no
`vibecommit` command on your `PATH`, so there are two ways to connect:

- **Install the CLI (recommended).** It also installs the git hooks the plugin does not, and you type
  one short command:

  ```
  npm install -g @vibe-commit/capture
  vibecommit connect
  ```

  Run `vibecommit connect` from any folder and choose what to capture: whole owners, including repositories you clone later, or single repositories. It signs you in with your GitHub account, with an SSH key that GitHub lists for it or in the browser, and there is nothing to copy or paste. One sign-in serves the hooks and the history tools. It can give the history tools to Codex and Cursor too. When the plugin is installed for your user and switched on, it adds no second entry to Claude Code.
- **Run the bundled client.** Without npm, run the plugin's own client with Node:
  `node <the plugin's bin/index.js> connect`. The path is inside Claude Code's plugin directory; when
  anything needs reconnecting, the message names the exact command for your install (when that would make the line too long, it points to `vibecommit.ai/install` instead).

If capture later stops because the credential is no longer accepted, it was revoked or expired, and the message says what to do. For a credential saved on this machine, the message reads *"this machine's credential is no longer accepted"* and names `vibecommit auth` or the `node … auth` form to run (or points to `vibecommit.ai/install`, as above). For one set through `VIBECOMMIT_TOKEN`, it reads *"VIBECOMMIT_TOKEN is no longer accepted"*: replace the variable's value, or unset it. Turns held in the meantime upload once you reconnect. A failed upload after that drops turns held more than 24 hours with no upload of their transcript file succeeding, and the oldest once that file has more than 512 held uploads; `status` lists them as skipped.

What is uploaded is listed at [vibecommit.ai/docs/what-we-upload](https://vibecommit.ai/docs/what-we-upload).

## What gets installed

The plugin installs hooks and the MCP server config:

| Component | Purpose |
|---|---|
| `hooks/hooks.json` | `Stop`, `PreCompact` and `SessionEnd` hooks that run the bundled capture client, and a `PreToolUse` hook that adds the session's id to `explain_code`, `find_conversations` and `commit_conversation` calls |
| `bin/` | The vendored capture client those hooks invoke |
| `.mcp.json` | MCP server config that starts the bundled client's `mcp` command, which uses this machine's sign-in |

**The rules files are not installed by the plugin.** `AGENTS.md`, `CLAUDE.md` and
`.claude/skills/vibecommit/SKILL.md` in this repository are the canonical rules text,
but Claude Code does not load a plugin's root `CLAUDE.md` or `AGENTS.md` as context,
and this plugin has no `skills/` directory, so installing the plugin alone gives your
agent no rules text. The rules files reach your project through the VibeCommit
server's `setup` tool, which writes them into your repository as a managed section
(content outside the managed markers stays yours).

## Cross-vendor users

Using Codex, Cursor, Google Antigravity's terminal (`agy`) or Pi? Install the CLI above: `vibecommit connect` adds capture and the history tools for them too. For other agents, see https://www.vibecommit.ai/install

The `setup` MCP tool is how the rules files reach ANY project, Claude Code included: its content is
the canonical text kept in this repository, and the plugin install does not deliver it.

## How it works

Capture happens two ways, and both write to the same history: Claude Code hooks
(`Stop`/`PreCompact`/`SessionEnd`, installed automatically with this plugin)
invoke the bundled capture client directly, and the MCP server below is called
cooperatively by your agent when it has the rules text (delivered by `setup`, not
by this plugin install). Re-capturing the same conversation through either path is
a free no-op, so the two never double-record.

The history tools come from VibeCommit's server at
`https://api.vibecommit.ai/mcp`. The bundled client passes each call on to it with
this machine's sign-in. The tools the cooperative flow relies on:

- **`setup`** — returns the rules files for your agent (idempotent; skip-if-current
  on the common path)
- **`commit_conversation`** — captures the current conversation. Send the
  transcript records inline (plus `commit_sha`/`branch`/`recent_git_log` after a
  commit); the server deduplicates, links continuations, and returns a
  `provenance_url`. Re-capturing the same conversation is a free no-op.

The server also exposes read tools to explain code and to find, read and diff
your captured history (`explain_code`, `find_conversations`,
`read_conversation`, `commit_coverage`, `diff_conversation`).

Until this machine is signed in, every tool answers with the command that signs it
in (see [Connect this machine](#connect-this-machine-once)). Once it is, the next
call works, with no restart.

## Optional: capture on every commit (compliance tier)

The default hooks above ([`hooks/hooks.json`](hooks/hooks.json)) fire at session
boundaries — `Stop`, `PreCompact`, `SessionEnd` — not at the moment of `git commit`
itself. Teams that want a capture tied to each commit, without waiting for the
next boundary, can opt into one of two additional local hooks. Recipes live in
[`hooks/`](hooks); neither is wired by the plugin.

- **PostToolUse capture hook** ([`hooks/post-tool-use-capture.md`](hooks/post-tool-use-capture.md))
  — a Claude Code `PostToolUse` hook that fires on `git commit` Bash calls and
  invokes the local capture driver immediately, tighter-grained than the default
  session-boundary hooks.
- **git `post-commit` breadcrumb** ([`hooks/post-commit.sample`](hooks/post-commit.sample))
  — a vendor-agnostic shell hook. It is **secondary**: it cannot authenticate or
  capture on its own; it just keeps `recent_git_log` warm for the agent's next
  cooperative capture.

**Security note.** The PostToolUse hook reuses the sign-in that `vibecommit connect`
saves on this machine, so any process that can trigger it can capture on
your behalf. Enable it only in trusted developer or CI environments.

Enabling capture-volume-increasing hooks is a deliberate change and, in
VibeCommit's own repos, stays behind the project deploy gate.

## Version

Plugin version is pinned at `1.1.32` in `.claude-plugin/plugin.json`. You only
receive updates when this field is bumped — no surprise rebuilds on every commit.

## License

MIT. See [LICENSE](LICENSE).

One file of the bundled client, `bin/resume/cursor_store.js`, is ported from [SpecStory](https://github.com/specstoryai/getspecstory) and is under the Apache License 2.0. See [LICENSE-APACHE](LICENSE-APACHE).

This MIT license covers the plugin bundle in this repository (the rules files and `.mcp.json` configuration) only; the hosted VibeCommit MCP server it connects to at `https://api.vibecommit.ai/mcp` is a separate work licensed under the Business Source License 1.1, not MIT.
