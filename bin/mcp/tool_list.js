/**
 * The server's tool list and instructions, as it serves them to a caller it knows nothing about. An agent sees these before sign-in.
 *
 * ⛔ GENERATED below this comment: `node scripts/check-tool-list.mjs --write`. The release check fails when it differs from the server's.
 * `get_pull_request_record` is left out on purpose: it exists only once you are signed in, and the server's own list adds it.
 *
 * @provenance vibecommit-mcp GET /client/tools — the public tool list, copied as served
 */
export const PACKAGED_INSTRUCTIONS = "VibeCommit records coding sessions and links them to commits. When an answer depends on something said, decided or done in an earlier session and your notes lack some or all of it, run `find_conversations` first. For the conversation behind a file or note, take its commit from `git log -- <path>`, call `find_conversations` with `commit`, then `read_conversation`. Before changing code you didn't write in this session, run `git log -L` on the range and call `explain_code`. To continue an earlier session here, from any agent, call `resume_session`. Capture runs automatically from git and editor hooks; without hooks, `commit_conversation` is the fallback capture path.";
export const PACKAGED_TOOLS = [
    {
        "name": "commit_conversation",
        "title": "Record this conversation (fallback capture)",
        "annotations": {
            "readOnlyHint": false,
            "destructiveHint": false,
            "idempotentHint": true,
            "openWorldHint": false
        },
        "description": "Save this session to VibeCommit. Needed only where VibeCommit's hooks aren't installed; with them, sessions are saved automatically. Pass `transcript_records`. If you just committed, also pass `repo_id`, `commit_sha`, `branch` and `recent_git_log`. Calling it again is safe. Show the user the `provenance_url` it returns.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "transcript_file_location": {
                    "type": "string",
                    "description": "Not supported; use transcript_records."
                },
                "transcript_records": {
                    "type": "array",
                    "description": "Your session's JSONL transcript, parsed into records.",
                    "items": {
                        "type": "object"
                    }
                },
                "repo_id": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "owner/name (not a URL), or null when the session has no repository."
                },
                "model": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "Your model's id, or null if unknown."
                },
                "commit_sha": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "The commit you just made (7-40 hex). Needs repo_id.",
                    "pattern": "^[0-9a-f]{7,40}$"
                },
                "branch": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "The branch commit_sha is on."
                },
                "recent_git_log": {
                    "type": "array",
                    "description": "Recent commits, from `git log -n 20 --format=%H%x09%s%x09%aI`.",
                    "maxItems": 100,
                    "items": {
                        "type": "object",
                        "properties": {
                            "sha": {
                                "type": "string",
                                "description": "Commit SHA (7-40 hex)."
                            },
                            "subject": {
                                "type": "string",
                                "description": "Subject line (optional)."
                            },
                            "authored_at": {
                                "type": "string",
                                "description": "ISO-8601 authored timestamp (optional)."
                            }
                        },
                        "required": [
                            "sha"
                        ],
                        "additionalProperties": false
                    }
                },
                "commit_sha_successor": {
                    "type": "object",
                    "description": "Optional. Send it only when a squash merge, rebase, amend or cherry-pick replaced a commit: the old one (ancestor_sha) and the one that replaced it (successor_sha). The two must differ.",
                    "properties": {
                        "ancestor_sha": {
                            "type": "string",
                            "description": "The commit before the rewrite (7-40 lowercase hex)."
                        },
                        "successor_sha": {
                            "type": "string",
                            "description": "The commit that replaced it (7-40 lowercase hex)."
                        },
                        "match_kind": {
                            "type": "string",
                            "enum": [
                                "exact",
                                "probable",
                                "asserted"
                            ],
                            "description": "Deprecated; leave it out."
                        },
                        "patch_id": {
                            "type": [
                                "string",
                                "null"
                            ],
                            "description": "Optional. The id this exact command prints: `git diff-tree -p --root --no-color --no-ext-diff <sha> | git patch-id --stable`. Null when it prints nothing."
                        }
                    },
                    "required": [
                        "ancestor_sha",
                        "successor_sha"
                    ],
                    "additionalProperties": false
                },
                "caller_session": {
                    "type": "string",
                    "description": "set automatically; leave it out"
                }
            },
            "required": [],
            "oneOf": [
                {
                    "required": [
                        "transcript_file_location"
                    ]
                },
                {
                    "required": [
                        "transcript_records"
                    ]
                }
            ],
            "additionalProperties": false
        }
    },
    {
        "name": "setup",
        "title": "Get VibeCommit's rules files",
        "annotations": {
            "readOnlyHint": true,
            "openWorldHint": false
        },
        "description": "Get the files that connect your coding agent to VibeCommit, to write to disk. Call it again to refresh them. Pass `known_hashes` to skip the files that are already current. A file marked `is_append_managed`, such as AGENTS.md or CLAUDE.md, belongs to the user: never overwrite it whole, follow `agents_md_write_protocol` in the answer.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "known_hashes": {
                    "type": "object",
                    "description": "Optional: the files already on disk, as { path: sha256 hex of its contents }. For a file marked `is_append_managed`, hash only VibeCommit's section, its marker lines included.",
                    "additionalProperties": {
                        "type": "string"
                    }
                },
                "client_name": {
                    "type": "string",
                    "description": "Optional: your client's name, if the answer is for another client or for none, such as claude-ai, cursor-mcp, vscode, windsurf, cline, continue, roo, kiro or codex-cli."
                }
            },
            "additionalProperties": false
        }
    },
    {
        "name": "diff_conversation",
        "title": "Compare two runs of a conversation",
        "annotations": {
            "readOnlyHint": true,
            "openWorldHint": false
        },
        "description": "Compare two branches or runs of the same recorded conversation and see where they diverge. Pass `conversation_id` and two sides, `left` and `right`.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "org": {
                    "type": "string",
                    "description": "Optional: one of your organizations, by id or name. Leave it out to read all of them."
                },
                "conversation_id": {
                    "type": "string",
                    "description": "The conversation's id."
                },
                "left": {
                    "type": "object",
                    "description": "One side: `ref` or `capture_id`, not both.",
                    "properties": {
                        "ref": {
                            "type": "string",
                            "description": "A branch of the conversation, such as main. An unknown name reads the latest version."
                        },
                        "capture_id": {
                            "type": "string",
                            "description": "A capture's id."
                        }
                    },
                    "additionalProperties": false
                },
                "right": {
                    "type": "object",
                    "description": "One side: `ref` or `capture_id`, not both.",
                    "properties": {
                        "ref": {
                            "type": "string",
                            "description": "A branch of the conversation, such as main. An unknown name reads the latest version."
                        },
                        "capture_id": {
                            "type": "string",
                            "description": "A capture's id."
                        }
                    },
                    "additionalProperties": false
                }
            },
            "required": [
                "conversation_id",
                "left",
                "right"
            ],
            "additionalProperties": false
        }
    },
    {
        "name": "commit_coverage",
        "title": "Count captured commits in a repository",
        "annotations": {
            "readOnlyHint": true,
            "openWorldHint": false
        },
        "description": "Count a repository's commits that have a recorded conversation. Name it with `repo` or `repository_id`, not both; leave both out for every repository you can read. Returns counts and shas, not a percentage: work that out in your own clone. A `null` count means not available to you, never zero.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "org": {
                    "type": "string",
                    "description": "Optional: one of your organizations, by id or name. Leave it out to read all of them."
                },
                "repo": {
                    "type": "string",
                    "description": "owner/name, a GitHub URL or remote, `host/owner/name` for another host, `local:<12 hex>` for a repository with no remote, or a repository id. Not a filesystem path."
                },
                "repository_id": {
                    "type": "string",
                    "description": "The repository's id, instead of `repo`."
                },
                "ref": {
                    "type": "string",
                    "description": "Optional. A git ref such as `main`, repeated in the answer; it does not change which commits are counted."
                },
                "since": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "Optional, ISO-8601: count from this time on, by when VibeCommit recorded the commit, not when it was authored."
                },
                "until": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "Optional, ISO-8601: count up to this time, by when VibeCommit recorded the commit, not when it was authored."
                }
            },
            "additionalProperties": false
        }
    },
    {
        "name": "branch_conversation",
        "title": "Branch a conversation (writes a ref)",
        "annotations": {
            "readOnlyHint": false,
            "destructiveHint": false,
            "openWorldHint": false
        },
        "description": "Create a named branch of a recorded conversation at its current point; later captures continue on the branch. Only the person who recorded the conversation can do this.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "conversation_id": {
                    "type": "string",
                    "description": "The conversation's id."
                },
                "name": {
                    "type": "string",
                    "description": "A name for it, 1-128 characters, not already used on this conversation."
                }
            },
            "required": [
                "conversation_id",
                "name"
            ],
            "additionalProperties": false
        }
    },
    {
        "name": "fork_conversation",
        "title": "Fork a conversation (writes a ref)",
        "annotations": {
            "readOnlyHint": false,
            "destructiveHint": false,
            "openWorldHint": false
        },
        "description": "Create a named fork of a recorded conversation at its current point; later captures continue on the fork. Only the person who recorded the conversation can do this.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "conversation_id": {
                    "type": "string",
                    "description": "The conversation's id."
                },
                "name": {
                    "type": "string",
                    "description": "A name for it, 1-128 characters, not already used on this conversation."
                }
            },
            "required": [
                "conversation_id",
                "name"
            ],
            "additionalProperties": false
        }
    },
    {
        "name": "read_conversation",
        "title": "Read a recorded conversation",
        "annotations": {
            "readOnlyHint": true,
            "openWorldHint": false
        },
        "description": "Read one recorded conversation by its `cite` (`conversation:<id>#<turns>`, from find_conversations or explain_code) or its id. A hit is only an excerpt: read its turns before you rely on it. Without `turns` it returns an outline; with `turns`, those turns. To continue, call `next.call` exactly. If a turn's `status` is pending, call again shortly. Never copy turn text into a commit message, a pull request description, a review or a comment; give the turn's anchor instead: `conversation:<conversation.conversation_id>#<turn>`.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "conversation": {
                    "type": "string",
                    "description": "a `cite` such as conversation:<id>#12-15, or a conversation id"
                },
                "turns": {
                    "type": "string",
                    "description": "a turn number or range, such as \"12\" or \"12-15\" (at most 50); leave out for the outline"
                },
                "view": {
                    "type": "string",
                    "enum": [
                        "compact",
                        "prompts",
                        "full"
                    ],
                    "description": "compact (the default): prompts, final messages and one line per tool call; prompts: prompts only; full: every message, long tool output shortened"
                },
                "cursor": {
                    "type": "string",
                    "description": "copied from next.call"
                }
            },
            "required": [
                "conversation"
            ],
            "additionalProperties": false
        }
    },
    {
        "name": "find_conversations",
        "title": "Find recorded conversations",
        "annotations": {
            "readOnlyHint": true,
            "openWorldHint": false
        },
        "description": "Find recorded conversations from earlier sessions. Use it before you answer when your notes lack some or all of what was said, decided or done. Search one repository (`repo`) or every one you can read (`scope: \"all\"`), by `query`, activity (`since`, `until`) or by one of `commit`, `pull_request` or `file`. `query` searches what people typed (3-200 characters): an exact snippet, or words that must all be in one message: use two or three distinctive ones, then others. To continue, call `next.call` exactly. A hit's `read` holds read_conversation's arguments. A hit's `label` is turn text. Never copy turn text into a commit message, a pull request description, a review or a comment; give the hit's `cite` string instead, and its commit and pull request when it has them.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "repo": {
                    "type": "string",
                    "description": "owner/name (from `git remote get-url origin`), a GitHub URL or remote, a local: name, or a repository id"
                },
                "scope": {
                    "type": "string",
                    "enum": [
                        "all"
                    ],
                    "description": "every repository you can read, instead of repo"
                },
                "since": {
                    "type": "string",
                    "description": "ISO date or time: activity from"
                },
                "until": {
                    "type": "string",
                    "description": "ISO date or time: activity before"
                },
                "commit": {
                    "type": "string",
                    "description": "a sha (7-40 hex)"
                },
                "pull_request": {
                    "type": "string",
                    "description": "a pull request number or URL"
                },
                "file": {
                    "type": "string",
                    "description": "a path from the repository root, as git lists it (Claude Code edits only)"
                },
                "query": {
                    "type": "string",
                    "description": "3-200 characters, at most 20 words, of prompt text: an exact snippet, or all of some words"
                },
                "caller_session": {
                    "type": "string",
                    "description": "set automatically; leave it out"
                },
                "cursor": {
                    "type": "string",
                    "description": "copied from next.call"
                }
            },
            "additionalProperties": false
        }
    },
    {
        "name": "explain_code",
        "title": "Explain code from its conversations",
        "annotations": {
            "readOnlyHint": true,
            "openWorldHint": false
        },
        "description": "Explain a code range from the recorded conversations behind its commits. Use it before changing code you didn't write in this session, or to see why a line is there. Run `git log --no-patch --format=%H -L :<function>:<path> <rev>` (it gives the whole function's history; if it errors, use `-L <start>,<end>:<path>`; with uncommitted edits above the range, map it to HEAD first with `git diff -U0 HEAD -- <path>`) and pass the shas, newest first, as `commits` (full 40-hex; 100 a call, the rest through `next.call`). `side`: `working_tree` (you mapped working-tree lines to HEAD), `head` (the checkout's HEAD; in a review, the pull request's head) or `base` (the merge base; also the old side of a deleted hunk). With `pull_request` (and `pr_commits` from `git log --format=%H <base>..<head>`), each entry is labeled in or outside that pull request. An entry's `read` holds read_conversation's arguments; `coverage` says what could not be seen. Never copy turn text into a commit message, a pull request description, a review or a comment; give the entry's commit, pull request and `cite` string instead.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "repo": {
                    "type": "string",
                    "description": "owner/name (from `git remote get-url origin`), a GitHub URL or remote, a local: name, or a repository id"
                },
                "path": {
                    "type": "string",
                    "description": "the file's path from the repository root"
                },
                "side": {
                    "type": "string",
                    "enum": [
                        "working_tree",
                        "head",
                        "base"
                    ]
                },
                "commits": {
                    "type": "array",
                    "items": {
                        "type": "string"
                    },
                    "description": "full shas from git log -L, newest first"
                },
                "rev": {
                    "type": "string",
                    "description": "the revision you ran git log against"
                },
                "pull_request": {
                    "type": "string",
                    "description": "a pull request number or URL"
                },
                "pr_commits": {
                    "type": "array",
                    "items": {
                        "type": "string"
                    },
                    "description": "with pull_request: git log --format=%H <base>..<head>"
                },
                "caller_session": {
                    "type": "string",
                    "description": "set automatically; leave it out"
                },
                "caller": {
                    "type": "string",
                    "enum": [
                        "terminal"
                    ],
                    "description": "set automatically; leave it out"
                },
                "cursor": {
                    "type": "string",
                    "description": "copied from next.call"
                }
            },
            "required": [
                "repo",
                "path",
                "side",
                "commits"
            ],
            "additionalProperties": false
        }
    },
    {
        "name": "resume_session",
        "title": "Continue a recorded session",
        "annotations": {
            "readOnlyHint": true,
            "openWorldHint": false
        },
        "description": "Continue an earlier coding session here, from this agent or another. Without `conversation` it lists the newest sessions: take the one the person means, and ask if you can't tell. With it, that session comes back in order; follow `next.call` exactly until done, then say where the work stopped and wait. When `continued_from` names another conversation, read that one first.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "conversation": {
                    "type": "string",
                    "description": "from the list, or a conversation id"
                },
                "turns": {
                    "type": "string",
                    "description": "where to start, such as \"12\" or \"12-40\" (at most 50)"
                },
                "repo": {
                    "type": "string",
                    "description": "list only this one: owner/name, a GitHub URL or remote, or a local: name"
                },
                "caller_session": {
                    "type": "string",
                    "description": "set automatically; leave it out"
                },
                "cursor": {
                    "type": "string",
                    "description": "copied from next.call"
                }
            },
            "additionalProperties": false
        }
    }
];
//# sourceMappingURL=tool_list.js.map