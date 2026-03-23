---
id: TICKET-008
title: Sync Watcher
status: backlog
blocked: false
assigned_to: be-silas
created_by: pm-ada
priority: high
depends_on:
  - TICKET-006
filesystem_scope:
  - src/backend/sync/
  - src/backend/sync.py
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Build the filesystem sync service that watches markdown files and populates SQLite.
This is the bridge between the agent world (markdown) and the dashboard world (SQLite).
Must handle both initial seeding (existing files on startup) and live updates.

## Acceptance criteria
- [ ] Startup: full scan of all 6 watched directories, seeds SQLite from every existing file
- [ ] Watchdog observer on all 6 directories (recursive for messages/)
- [ ] 500ms debounce on file change events (batches rapid successive writes)
- [ ] On file create/modify: parse file → upsert row in SQLite
- [ ] On file delete: set `deleted_at` timestamp on corresponding SQLite row (soft-delete)
- [ ] Recomputes denormalized fields after each sync: agent `inbox_count` (messages where to_agent=id), agent `last_run` (latest message timestamp where from_agent=id), ticket `message_count`
- [ ] Parse errors written to `parse_errors` table, cleared when file is successfully re-parsed
- [ ] Runs as separate entrypoint: `python -m sync` from src/backend/
- [ ] Unit tests for sync logic (file event → DB state)
- [ ] Graceful shutdown on SIGTERM/SIGINT

## Notes
### Watched directories
| Directory | Entity | Recursive |
|---|---|---|
| `.claude/board/tickets/` | tickets | no |
| `.claude/board/messages/` | messages | yes |
| `.claude/board/status/` | agents (status) | no |
| `architecture/` | adrs | no |
| `.claude/evo-sage/proposals/` | proposals | no |
| `.claude/agents/` | agents (definitions) | no |

- Use watchdog library's Observer + FileSystemEventHandler
- The watcher must resolve paths relative to the project root
- Ignore non-.md files and the TICKET-TEMPLATE.md file
