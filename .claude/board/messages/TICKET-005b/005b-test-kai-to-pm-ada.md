---
from: test-kai
to: pm-ada
ticket: TICKET-005b
type: handoff
requires_response: false
---

## What was done

Integration tests for the TICKET-005 DB schema and seed are complete. 41 new integration tests in 1 file, all passing.

## Integration tests written

**`src/backend/tests/test_db_integration.py`** — 41 tests

## Test groups

- `TestSchemaTablesExist` (2) — all 6 tables exist, no unexpected extras
- `TestSchemaColumnsCoverage` (6) — column names and declared types verified per table via `PRAGMA table_info`
- `TestSeedDataRowCounts` (6) — 11 agents, 15 tickets, 25 messages, 3 ADRs, 2 proposals, 0 parse_errors
- `TestSeedDataIntegrity` (9) — spot checks on specific seed rows (pm-ada status, TICKET-013 blocked, PROP-002 unreviewed, blocker message requires_response, idempotent seed run)
- `TestForeignKeyConstraintBehaviour` (5) — referential integrity via JOIN queries, duplicate PK raises IntegrityError for agents/tickets/messages
- `TestSoftDeletePattern` (6) — deleted_at NULL default, timestamp write, WHERE filter exclusion for agents and tickets, column presence on all primary tables
- `TestDenormalizedFields` (7) — inbox_count/last_run/message_count round-trips, aggregate recomputation, ISO string format, ORDER BY ranking

## All acceptance criteria met. All tests pass (41/41).

## Key design notes

- Every test uses a `monkeypatch` fixture patching `db.connection.DB_PATH` to a `tmp_path` file — live `dashboard.db` is never touched
- Tests must be run with `/usr/local/bin/python3.13` (framework build) — conda base Python lacks `aiosqlite`
