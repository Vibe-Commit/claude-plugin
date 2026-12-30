/**
 * The server's tool list and instructions, as it serves them to a caller it knows nothing about. An agent sees these before sign-in.
 *
 * ⛔ GENERATED below this comment: `node scripts/check-tool-list.mjs --write`. The release check fails when it differs from the server's.
 * `get_pull_request_record` is left out on purpose: it exists only once you are signed in, and the server's own list adds it.
 *
 * @provenance vibecommit-mcp GET /client/tools — the public tool list, copied as served
 */
export const PACKAGED_INSTRUCTIONS = "VibeCommit holds recorded sessions. Before you change what a product does, says or looks like (a tidy-up doesn't), even to add one word or value, call `explain_code`. When you write a command, steps, a reply or an answer, call `find_conversations`, also when a line in your notes answers it. The same goes for a page, a post, a message or a log entry, not for a script or question anybody could answer. Notes leave things out, and what was said, in any agent, can be newer. For `explain_code`, run `git log --no-patch --format=%H -L <first>,<last>:<file>` and pass the ids. `resume_session` continues a session from any agent. Hooks record sessions; without them, `commit_conversation` does.";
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
        "description": "Read one recorded conversation by its `cite` (`conversation:<id>#<turns>`, from find_conversations or explain_code) or its id. A hit is only an excerpt: read its turns before you rely on it. A cite that names turns returns those turns, and so does `turns`; an id alone returns an outline. To continue, call `next.call` exactly. If a turn's `status` is pending, call again shortly. Never copy turn text into a commit message, a pull request description, a review or a comment; give the turn's anchor instead: `conversation:<conversation.conversation_id>#<turn>`.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "conversation": {
                    "type": "string",
                    "description": "a `cite` such as conversation:<id>#12-15, or a conversation id"
                },
                "turns": {
                    "type": "string",
                    "description": "a turn number or range, such as \"12\" or \"12-15\" (at most 50); leave out when the cite names them, or for the outline"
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
                },
                "cite": {
                    "type": "string",
                    "description": "another name for `conversation`: pass one of the two"
                }
            },
            "required": [],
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
        "description": "Conversations between people and their coding agents, from earlier sessions in any agent, including teammates' that you can see: requests, decisions, corrections and ideas that were dropped, also from sessions that never led to a commit. Takes one repository (`repo`) or every one you can read (`scope: \"all\"`), and a `query`, a time (`since`, `until`) or one of `commit`, `pull_request` or `file`. `query` is a question or a sentence. It is compared with the prompts sent to agents, not agents' replies: those that match its wording best come first, and none has to hold every word. With a `query`, a hit has an excerpt of the message, unless it points to a pull request's record, and the first five of a page name up to two more messages of the same conversation that match; its `read`, when present, holds read_conversation's arguments, for a matching message with up to ten turns on each side. To continue, call `next.call` exactly. A hit's `label` is turn text. Never copy turn text into a commit message, a pull request description, a review or a comment; give the hit's `cite` string instead, and its commit and pull request when it has them.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "repo": {
                    "type": "string",
                    "description": "owner/name (from `git remote get-url origin`), a GitHub URL or remote, a local: name (12 hex characters), or a repository id"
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
                    "description": "a path from the repository root, as git lists it"
                },
                "query": {
                    "type": "string",
                    "description": "3-500 characters: a question, some words or an exact snippet"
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
        "description": "What people told their coding agents about this code: the prompts from conversations linked to the commits that touched a range of lines. They can hold requirements, limits and exceptions that the code, its comments and its commit messages leave out. A link shows that a conversation belongs to a commit, not that it caused a line. An entry shows a prompt up to 1,500 bytes; a longer one's `rest`, when present, holds read_conversation's arguments for its turn. The commits come from `git log --no-patch --format=%H -L <start>,<end>:<path> <rev>`: pass them as `commits`, newest first (full 40-hex; 100 a call, the rest through `next.call`). With `about`, the first page also has up to five conversations whose messages match those words best; these need not be linked to the commits. `side`: `working_tree` (you mapped working-tree lines to HEAD), `head` (the checkout's HEAD; in a review, the pull request's head) or `base` (the merge base; also the old side of a deleted hunk). With `pull_request` (and `pr_commits` from `git log --format=%H <base>..<head>`), each entry is labeled in or outside that pull request. An entry's `read`, when present, holds read_conversation's arguments; `coverage` says what could not be seen. Never copy turn text into a commit message, a pull request description, a review or a comment; give the entry's commit, pull request and `cite` string instead.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "repo": {
                    "type": "string",
                    "description": "owner/name (from `git remote get-url origin`), a GitHub URL or remote, a local: name (12 hex characters), or a repository id"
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
                },
                "about": {
                    "type": "string",
                    "description": "3-500 characters: what you want to know or change, in a few words"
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