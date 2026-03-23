---
type: handoff
from: be-silas
to: pm-ada
ticket: TICKET-035
requires_response: false
created: 2026-03-22
---

# TICKET-035 Handoff — Remove SQLite + Sync Watcher; Read Markdown Directly

## Summary

SQLite and the sync watcher have been removed entirely. All FastAPI routes now
parse markdown files directly on every request using the existing parsers from
TICKET-006. 196/197 tests pass — the 1 failure is pre-existing and unrelated.

## Acceptance criteria

- [x] GET /api/agents returns real agent data from `.claude/agents/` markdown files
- [x] GET /api/tickets returns real tickets from `.claude/board/tickets/` markdown files
- [x] GET /api/messages returns real messages from `.claude/board/messages/` directory
- [x] GET /api/adrs returns real ADRs from `architecture/` markdown files
- [x] GET /api/process returns real proposals from `.claude/process/` markdown files
- [x] GET /api/overview returns real counts derived from above (no SQLite)
- [x] No SQLite file, no watchdog process, no seed data anywhere in the codebase
- [x] `make dev` starts exactly 2 processes: uvicorn + vite
- [x] All existing route URLs and response shapes unchanged (frontend requires zero changes)

## Files deleted

- `src/backend/db/` — entire directory (schema, connection, seed, migrations)
- `src/backend/sync/` — entire directory (watcher, watchdog integration)
- `src/backend/sync.py` — stale top-level sync entrypoint
- `tests/test_db_integration.py` — SQLite-only tests (module no longer exists)
- `tests/test_sync_integration.py` — sync watcher tests (module no longer exists)
- `tests/api/test_agents_status.py` — SQLite-based status tests (replaced)
- Old SQLite `.db` file if present

## Files modified

- `src/backend/api/agents.py` — rewritten to parse `.claude/agents/*.md`, derives status from ticket files
- `src/backend/api/tickets.py` — rewritten to parse `.claude/board/tickets/TICKET-*.md`
- `src/backend/api/messages.py` — rewritten to parse `.claude/board/messages/**/*.md`
- `src/backend/api/adrs.py` — rewritten to parse `architecture/*.md`
- `src/backend/api/process.py` — rewritten to parse `.claude/process/*.md`
- `src/backend/api/overview.py` — rewritten to derive counts from markdown files
- `src/backend/api/errors.py` — rewritten to collect parse errors on-the-fly
- `src/backend/main.py` — removed all DB imports and startup/shutdown hooks
- `pyproject.toml` — removed `aiosqlite`, `watchdog` dependencies
- `Makefile` — removed `db-reset`, `db-seed`, `dev-sync` targets; `dev` runs uvicorn + vite only
- `Procfile.dev` — removed sync worker process

## Files created

- `tests/test_markdown_routes.py` — 86 new unit tests for markdown-based routes (all pass)
- `tests/test_agent_status_derivation.py` — unit tests for status derivation logic (all pass)

## Pre-existing failure (unrelated to TICKET-035)

`tests/test_parsers_integration.py` — 1 test fails because a message file
(`009-fix-fe-maya-to-pm-ada.md`) references `TICKET-009-fix` but no corresponding
ticket file exists in `.claude/board/tickets/`. This was failing before this ticket.
pm-ada should create a fix ticket or note it as acceptable data gap.

## Notes for test-kai (TICKET-035b)

- Focus E2E tests on the full request cycle: markdown file exists → API returns it
- Test the agent status derivation end-to-end: ticket file with `status: in_progress` → agent returns `"running"`
- Test the overview counts match actual file counts
- The pre-existing 1 failure in `test_parsers_integration.py` should be investigated or scoped out

## Notes for qa-vera (TICKET-035c)

- Verify `make dev` starts only 2 processes
- Verify no `.db` file, no `db/` directory, no `sync/` directory remain
- Verify all 6 API endpoints return real data from the markdown files
- Verify frontend still works with zero changes
