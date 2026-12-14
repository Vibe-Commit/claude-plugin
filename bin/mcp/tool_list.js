/**
 * The server's tool list and instructions, as it serves them to a caller it knows nothing about. An agent sees these before sign-in.
 *
 * ⛔ GENERATED below this comment: `node scripts/check-tool-list.mjs --write`. The release check fails when it differs from the server's.
 * `get_pull_request_record` is left out on purpose: it exists only for selected organizations, and the server's own list adds it.
 *
 * @provenance vibecommit-mcp GET /client/tools — the public tool list, copied as served
 */
export const PACKAGED_INSTRUCTIONS = "VibeCommit records coding sessions and links them to commits. When an answer depends on something said, decided or done in an earlier session and your notes lack some or all of it, run `find_conversations` first. For the conversation behind a file or note, take its commit from `git log -- <path>`, call `find_conversations` with `commit`, then `read_conversation`. Before changing code you didn't write in this session, run `git log -L` on the range and call `explain_code`. Capture runs automatically from git and editor hooks; without hooks, `commit_conversation` is the fallback capture path.";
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
        "description": "FALLBACK capture path, for clients that install no hooks — capture normally runs from git and editor hooks with no tool call at all. Pass transcript_records (your session's JSONL parsed inline); transcript_file_location is refused, because this server cannot read your disk. Optional: repo_id, model, and when you just committed, commit_sha + branch + recent_git_log. commit_sha is an annotation only — it NEVER affects deduplication, so re-capturing is a free no-op. The response carries a provenance_url to show the user.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "transcript_file_location": {
                    "type": "string",
                    "description": "Not supported: this server cannot read your disk, and a call that sets it is refused. Send transcript_records instead."
                },
                "transcript_records": {
                    "type": "array",
                    "description": "Parsed JSONL transcript records, inline. Preferred — the hosted server reads no files.",
                    "items": {
                        "type": "object"
                    }
                },
                "repo_id": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "Stable repository id ('owner/name'), or null for a repo-less conversation. The server does NOT parse the remote."
                },
                "model": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "Self-reported model identifier (e.g., 'claude-sonnet-4-5'). Null if unknown."
                },
                "commit_sha": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "Git commit SHA (7-40 hex) ANNOTATING this capture. Requires repo_id — a sha without one is dropped. NEVER affects deduplication.",
                    "pattern": "^[0-9a-f]{7,40}$"
                },
                "branch": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "Git branch name, recorded alongside commit_sha."
                },
                "recent_git_log": {
                    "type": "array",
                    "description": "Recent commits (`git log -n 20 --format=%H%x09%s%x09%aI`) so the server can report which lack a capture. Best-effort; never fails the capture.",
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
                    "description": "OPTIONAL, and ONLY when a rewrite actually happened: the commit a capture is recorded against (ancestor_sha) and the sha that replaced it (successor_sha), after a squash merge, rebase, amend or cherry-pick. Do NOT send it for an ordinary unrewritten commit — the two shas must differ and an equal pair is refused. patch_id, when you have one, MUST be computed with --stable exactly: `git diff-tree -p --root --no-color --no-ext-diff <sha> | git patch-id --stable`. ⚠ Bare `git patch-id` is --unstable and yields a DIFFERENT id on any commit touching more than one file, so an id computed without --stable will not match. --root keeps a repository's initial commit from having no id at all; --no-ext-diff stops a configured external differ rewriting the hashed bytes. Merge commits, empty commits and a sha missing from a shallow clone have NO patch id at all — send null or omit the field; none of those is an error. CLIENT-ASSERTED: the server records this as your assertion, not as something it witnessed. This is recorded with match_kind 'asserted' regardless of what you send in the match_kind field below — your own tool call is the evidence, not a named rewrite or a patch-id match. Omit the whole argument when you did not look.",
                    "properties": {
                        "ancestor_sha": {
                            "type": "string",
                            "description": "The pre-rewrite commit (7-40 lowercase hex)."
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
                            "description": "DEPRECATED, OPTIONAL: every pair recorded through this argument is stored as 'asserted' — your own tool call is the sole evidence, never a patch-id match or a named rewrite. One of 'exact', 'probable' or 'asserted' is accepted here for backward compatibility and ignored; any other value is still refused. Omit the field."
                        },
                        "patch_id": {
                            "type": [
                                "string",
                                "null"
                            ],
                            "description": "Output of `git patch-id --stable` (40 hex for sha1 repos, 64 for sha256), or null when the commit has none. ⚠ --stable is REQUIRED, not a preference: the bare invocation is --unstable and disagrees on every multi-file commit."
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
                    "description": "set by the VibeCommit hook; leave it out"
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
        "description": "Install or refresh the per-agent rules files that wire your coding session into VibeCommit's capture flow. Re-runnable; call it whenever the rules might be stale. Returns a vendor-specific bundle keyed on clientInfo.name. Per-file content-hash idempotency: pass known_hashes={[path]: sha256_hex} so already-current files return as skip-if-current with no payload. Files the user owns (AGENTS.md, CLAUDE.md) use an append-managed-section pattern delimited by HTML-comment sentinels and are never overwritten whole — see agents_md_write_protocol in the response.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "known_hashes": {
                    "type": "object",
                    "description": "Optional: { [path]: sha256_hex } map of file paths the agent already has on disk to their current sha256 hex hash. For files with is_append_managed=true (AGENTS.md, CLAUDE.md) the hash is over the sentinel-wrapped managed-section bytes, NOT the whole file. For all other files the hash is over the full file contents.",
                    "additionalProperties": {
                        "type": "string"
                    }
                },
                "client_name": {
                    "type": "string",
                    "description": "Optional override for clientInfo.name, which the server reads from the MCP initialize handshake. Agents normally do not pass this. Acceptable values are the vendor self-report strings (e.g. 'claude-ai', 'cursor-mcp', 'vscode', 'windsurf', 'cline', 'continue', 'roo', 'kiro', 'codex-cli')."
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
        "description": "Compare two branches or runs of the SAME captured conversation and see where they diverge. Pass conversation_id plus two sides (left, right); each side is EITHER a ref name (e.g. \"main\") OR a capture_id — give exactly one per side. Returns the shared human-prompt prefix, the divergence_index (first turn that differs), and each side's delta (the human-prompt hashes unique to that branch). Pure read — no capture is written and nothing is billed. Both sides must be the same conversation; an unknown ref falls back to that conversation's latest capture, and an unknown capture_id (or one from another conversation/org, or a repo you can't read) returns an error.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "org": {
                    "type": "string",
                    "description": "OPTIONAL. Read only ONE of your organizations: its id, or its name (case-insensitive; `Personal` is your Personal org). Omitted, every organization you belong to is read. Not one of yours is `not_a_member`; two of yours with that name is `org_ambiguous` (pass the id). ANSWER SHAPE: one organization answers -> the usual body plus `org: {id, name}`; several answer -> `{ org: null, results: [ { org: {id, name}, ...the usual body } ] }`, Personal first, then by name."
                },
                "conversation_id": {
                    "type": "string",
                    "description": "UUID of the conversation whose two branches/runs you are comparing."
                },
                "left": {
                    "type": "object",
                    "description": "The left side: exactly one of ref (a ref name like \"main\") OR capture_id (a capture UUID).",
                    "properties": {
                        "ref": {
                            "type": "string",
                            "description": "Ref name, e.g. \"main\" (mutually exclusive with capture_id)."
                        },
                        "capture_id": {
                            "type": "string",
                            "description": "Capture UUID (mutually exclusive with ref)."
                        }
                    },
                    "additionalProperties": false
                },
                "right": {
                    "type": "object",
                    "description": "The right side: exactly one of ref (a ref name like \"main\") OR capture_id (a capture UUID).",
                    "properties": {
                        "ref": {
                            "type": "string",
                            "description": "Ref name, e.g. \"main\" (mutually exclusive with capture_id)."
                        },
                        "capture_id": {
                            "type": "string",
                            "description": "Capture UUID (mutually exclusive with ref)."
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
        "description": "Report how many commits in a repository have a capture recorded against them, broken down by edge grade, together with the recorded successor mapping. Name the repository with EITHER `repo` OR `repository_id` — supply AT MOST ONE: omitting both reports on every repository you can read. Returns the ref you asked about and the shas we hold an edge for; it does NOT return a percentage, because reachability from a ref is a local git question this server cannot answer — compute the rate in your own clone. If you can read only your own captures in a repository (you are not allowed to read its other members' captures), `exact_successors`, `probable_line.count` and `asserted_line.count` are `null`: not available to you, never zero.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "org": {
                    "type": "string",
                    "description": "OPTIONAL. Read only ONE of your organizations: its id, or its name (case-insensitive; `Personal` is your Personal org). Omitted, every organization you belong to is read. Not one of yours is `not_a_member`; two of yours with that name is `org_ambiguous` (pass the id). ANSWER SHAPE: one organization answers -> the usual body plus `org: {id, name}`; several answer -> `{ org: null, results: [ { org: {id, name}, ...the usual body } ] }`, Personal first, then by name."
                },
                "repo": {
                    "type": "string",
                    "description": "The repository: `owner/name` (or a GitHub URL or remote such as `git@github.com:owner/name.git`), `host/owner/name` for a remote on any other host, `local:<12 hex>` for a tree with no usable `origin`, or a repository id. ⚠ It is NOT a filesystem path."
                },
                "repository_id": {
                    "type": "string",
                    "description": "The repository to report on, by id. An alternative to `repo`, not an addition."
                },
                "ref": {
                    "type": "string",
                    "description": "Optional. The git ref the report is relative to, for example `main`. Echoed back as `ref` (null when omitted); it does not change which commits are counted."
                },
                "since": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "Optional inclusive lower bound, ISO-8601 (e.g. 2026-08-01T00:00:00Z). Bounds WHEN THE CAPTURE EDGE WAS RECORDED by this server, NOT when the commit was authored — no commit timestamp exists in this schema. A commit authored long ago but captured recently IS inside a recent window."
                },
                "until": {
                    "type": [
                        "string",
                        "null"
                    ],
                    "description": "Optional inclusive upper bound, ISO-8601. Same basis as `since`: when the edge was recorded, not when the commit was authored."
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
        "description": "Create a new named ref on a conversation at the capture its HEAD currently points to, and move HEAD onto the new ref, so later captures extend the branch instead of the ref you left. Records NO new conversation content: no capture row is appended and no turns are stored — the new ref names a capture that already exists. Fails if the name is already taken on this conversation, or if the conversation has no capture yet (there would be nothing to point at). Only the member who captured the conversation can write a ref on it: anyone else who can read it gets `not_capturer`.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "conversation_id": {
                    "type": "string",
                    "description": "The conversation to branch. Must be a conversation in the caller's org."
                },
                "name": {
                    "type": "string",
                    "description": "The ref name to create, 1-128 characters. Must not already exist on this conversation."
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
        "description": "Create a new named ref on a conversation at the capture its HEAD currently points to, and move HEAD onto the new ref, so later captures extend the fork instead of the ref you left. Records NO new conversation content: no capture row is appended and no turns are stored — the new ref names a capture that already exists. Fails if the name is already taken on this conversation, or if the conversation has no capture yet (there would be nothing to point at). Only the member who captured the conversation can write a ref on it: anyone else who can read it gets `not_capturer`.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "conversation_id": {
                    "type": "string",
                    "description": "The conversation to branch. Must be a conversation in the caller's org."
                },
                "name": {
                    "type": "string",
                    "description": "The ref name to create, 1-128 characters. Must not already exist on this conversation."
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
        "description": "Read one recorded conversation by its `cite` (`conversation:<id>#<turns>`, from find_conversations or explain_code) or its id. A hit is only an excerpt: read its turns before you rely on it. Without `turns` it returns an outline: each turn's number, time, opening prompt words, files written, commit and size per view. With `turns` (\"12\" or \"12-15\", at most 50) it returns those turns in `view` `compact` (the default: the prompt, the final agent message, one line per tool call), `prompts`, or `full` (every message, tool output cut head and tail). A page holds about 32 KB; to continue, call `next.call` exactly. A turn's `status` says when it is erased, pending (call again shortly) or unavailable. Never copy turn text into a commit message, a pull request description, a review or a comment; give the turn's anchor instead: `conversation:<conversation.conversation_id>#<turn>`.",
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
                    "description": "compact by default"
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
        "description": "Find recorded conversations from earlier sessions. Use it before you answer when your notes lack some or all of what was said, decided or done. Search one repository (`repo`: owner/name, a GitHub URL or remote, a local: name or an id) or every one you can read (`scope: \"all\"`), by `query`, activity (`since`, `until`) or by one of `commit`, `pull_request` (a number or URL) or `file` (a path from the repository root; Claude Code edits only). `query` searches what people typed (3-200 characters): an exact snippet, or words that must all be in one message: use two or three distinctive ones, then others. Best match first (`match` shows the turn), else newest; 20 a page; to continue, call `next.call` exactly. A hit's `read` holds read_conversation's arguments. The session searching is left out; `caller_session` is set by the VibeCommit hook, never by you. A hit's `label` is turn text. Never copy turn text into a commit message, a pull request description, a review or a comment; give the hit's `cite` string instead, and its commit and pull request when it has them.",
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
                    "description": "a path from the repository root, as git lists it"
                },
                "query": {
                    "type": "string",
                    "description": "3-200 characters, at most 20 words, of prompt text: an exact snippet, or all of some words"
                },
                "caller_session": {
                    "type": "string",
                    "description": "set by the VibeCommit hook; leave it out"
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
        "description": "Explain a code range from the recorded conversations behind its commits. Use it before changing code you didn't write in this session, or to see why a line is there. Run `git log --no-patch --format=%H -L :<function>:<path> <rev>` (it gives the whole function's history; if it errors, use `-L <start>,<end>:<path>`; with uncommitted edits above the range, map it to HEAD first with `git diff -U0 HEAD -- <path>`) and pass the shas, newest first, as `commits` (full 40-hex; 100 a call, the rest through `next.call`). `side`: `working_tree` (you mapped working-tree lines to HEAD), `head` (the checkout's HEAD; in a review, the pull request's head) or `base` (the merge base; also the old side of a deleted hunk). With `pull_request` (and `pr_commits` from `git log --format=%H <base>..<head>`), each entry is labeled in or outside that pull request. Each entry says how its commit was found, which conversation and turns made it, the prompts asked there and a `read` for read_conversation; `coverage` says what could not be seen. The session asking is left out; `caller_session` is set by the VibeCommit hook, never by you. Never copy turn text into a commit message, a pull request description, a review or a comment; give the entry's commit, pull request and `cite` string instead.",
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
                    "description": "the revision you ran git log against, echoed back"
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
                    "description": "set by the VibeCommit hook; leave it out"
                },
                "caller": {
                    "type": "string",
                    "enum": [
                        "terminal"
                    ],
                    "description": "set by the VibeCommit CLI; leave it out"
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
    }
];
//# sourceMappingURL=tool_list.js.map