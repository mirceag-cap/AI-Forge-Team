---
from: be-silas
to: pm-ada
ticket: TICKET-005
type: handoff
requires_response: false
---

TICKET-005 complete. DB schema, connection manager, seed script, and unit tests delivered.

## Files created or modified

- `src/backend/db/schema.sql` — 6 tables: agents, tickets, messages, adrs, proposals, parse_errors
- `src/backend/db/connection.py` — async context manager `get_db()`, `init_db()`, `reset_db()`
- `src/backend/db/seed.py` — `seed()` function with all data as per spec
- `src/backend/db/__init__.py` — exports `get_db`, `init_db`, `reset_db`
- `src/backend/db/tests/__init__.py` — test package
- `src/backend/db/tests/test_connection.py` — 12 unit tests

## Acceptance criteria

- [x] `schema.sql` with 6 tables — all present with correct columns and defaults
- [x] `connection.py` — async aiosqlite connection manager with Row factory, `detect_types=PARSE_DECLTYPES`
- [x] `seed.py` — populates 11 agents, 15 tickets, 25 messages, 3 ADRs, 2 proposals; calls `reset_db()` first
- [x] `db-seed` Makefile target — already defined in Makefile (TICKET-004), verified working
- [x] `db-reset` Makefile target — already defined in Makefile (TICKET-004), verified working
- [x] Unit tests for connection manager — 12 tests, all passing

## Seed data summary

- 11 agents: pm-ada (running), be-silas (working/TICKET-005), 9 others (idle)
- 15 tickets: 4 backlog (1 blocked: security audit), 2 sprint, 2 in_progress, 1 review, 5 done
- 25 messages: includes complete blocker chain on TICKET-005 (blocker → response → unblocked), plus chains on TICKET-003, TICKET-004, TICKET-007, TICKET-008, and status messages on backlog tickets
- 3 ADRs: ADR-001 SQLite read projection (TICKET-005), ADR-002 polling strategy (TICKET-007), ADR-003 monorepo layout (TICKET-003) — all accepted
- 2 proposals: PROP-001 kb_update requires_human=0 reviewed, PROP-002 workflow_gate requires_human=1 not yet reviewed

## Test file

`src/backend/db/tests/test_connection.py` — 12 tests

Coverage: init_db idempotency, reset_db table recreation, reset_db row clearing, get_db row factory, parameterized insert/query, column-name access, transaction rollback on no-commit, column coverage for agents/tickets/messages, parse_errors autoincrement.

## Notes for test-kai

- The tests currently share the live `dashboard.db` file. There is no test isolation via a temp DB yet — each test calls `reset_db()` or `init_db()` directly. test-kai should introduce a pytest fixture that patches `DB_PATH` to a `tmp_path` database so tests are fully isolated and can run in parallel.
- The transaction rollback test relies on aiosqlite's default autocommit-off behavior — worth verifying this holds under pytest-asyncio's event loop handling.
- Edge cases worth adding: inserting a duplicate primary key raises IntegrityError, `deleted_at` soft-delete convention (schema has the column but no enforcement — consider a CHECK or trigger).
- Integration test idea: seed → query via API endpoint once API routes exist.

## Notes for qa-vera

- Run `make db-seed` from project root to verify the Makefile target works end-to-end (requires the Python 3.13 framework build to be on PATH or activated — the conda base Python does not have aiosqlite installed).
- Verify `dashboard.db` is created at `src/backend/dashboard.db` after seeding.
- Verify `make db-reset` drops and recreates all 6 tables with 0 rows.
- The `dashboard.db` file is a runtime artifact and should not be committed to git — confirm it is in `.gitignore`.

## KB draft

None. May draft a KB article on the async context manager pattern with aiosqlite if evo-sage considers it useful.
