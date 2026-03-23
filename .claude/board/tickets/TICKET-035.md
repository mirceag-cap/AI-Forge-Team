# TICKET-035 — Remove SQLite + Sync Watcher; Read Markdown Directly

| Field | Value |
|---|---|
| **ID** | TICKET-035 |
| **Title** | Remove SQLite + Sync Watcher; Read Markdown Directly |
| **Assigned To** | be-silas |
| **Priority** | high |
| **Status** | sprint |
| **Blocked** | 0 |
| **Depends On** | — |
| **Created** | 2026-03-22 |

## Description

The architecture is changing. SQLite and the sync watcher are being dropped entirely.
FastAPI will read `.claude/board/` markdown files directly on every request using the existing
parsers from TICKET-006. This is simpler, removes a moving part, and makes the data real.

### What changes

- Delete `sync/` directory and watchdog dependency
- Delete `db/` directory (SQLite schema, connection, seed)
- Rewrite each API route to parse markdown files directly using existing parsers (TICKET-006)
- Remove pyproject.toml SQLite/aiosqlite/watchdog dependencies
- Update Makefile: remove `db-reset`, `db-seed`, `dev-sync` targets; `dev` now runs only `uvicorn + vite`

### What stays identical (zero frontend changes)

- All route URLs and response shapes
- Pydantic models
- Frontend code

### Status derivation for agents (preserve from TICKET-033 work)

When building the agents endpoint from markdown files, derive status from ticket files:
- Agent has an assigned ticket with `status: in_progress` -> `"running"`
- Agent has an assigned ticket with `status: review` -> `"review"`
- Agent has an assigned ticket with `blocked: true` -> `"blocked"`
- No active ticket -> `"idle"`

Priority when multiple conditions match: blocked > in_progress > review > idle.

## Acceptance Criteria

- [ ] GET /api/agents returns real agent data parsed from `.claude/agents/` markdown files
- [ ] GET /api/tickets returns real tickets parsed from `.claude/board/tickets/` markdown files
- [ ] GET /api/messages returns real messages from `.claude/board/messages/` directory
- [ ] GET /api/adrs returns real ADRs parsed from `architecture/` markdown files
- [ ] GET /api/process returns real proposals parsed from `.claude/process/` markdown files
- [ ] GET /api/overview returns real counts derived from above (no SQLite)
- [ ] No SQLite file, no watchdog process, no seed data anywhere in the codebase
- [ ] `make dev` starts exactly 2 processes: uvicorn + vite
- [ ] All existing route URLs and response shapes unchanged (frontend requires zero changes)

## Ticket Sequence

TICKET-035 (be-silas) -> TICKET-035b (test-kai) -> TICKET-035c (qa-vera)
