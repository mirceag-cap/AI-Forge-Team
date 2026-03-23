---
from: be-silas
to: pm-ada
ticket: TICKET-008
type: handoff
requires_response: false
---

TICKET-008 (Sync Watcher) complete. All acceptance criteria met.

## Files created or modified

- `src/backend/sync/__init__.py` — package docstring (replaced placeholder)
- `src/backend/sync/__main__.py` — async entrypoint (startup + graceful shutdown)
- `src/backend/sync/writer.py` — SQLite upsert/soft-delete helpers + denormalized recomputation
- `src/backend/sync/scanner.py` — initial full-scan logic for all 6 directories
- `src/backend/sync/watcher.py` — watchdog Observer + 500 ms debounce drain loop
- `src/backend/sync/tests/__init__.py` — new
- `src/backend/sync/tests/test_sync.py` — 51 unit tests
- `src/backend/sync.py` — shim updated to delegate to `python -m sync`

## Acceptance criteria

- Startup full scan: initial_scan() walks all 6 directories, upserts every eligible file before the watcher starts. Verified in test (79 files scanned on live run).
- Watchdog observer on all 6 directories (messages/ recursive): Observer scheduled with recursive=True for messages/, recursive=False for the other 5.
- 500 ms debounce: _drain_buffer loop sleeps DEBOUNCE_SECONDS (0.5) and only processes events whose last-seen timestamp is >= 0.5s old. Rapid writes to the same path collapse to one buffer entry.
- On create/modify — upsert: _drain_buffer calls parser then writer for UPSERT events; clear_parse_error called on success.
- On delete — soft-delete: deleted_at timestamp set; WHERE deleted_at IS NULL guard makes it idempotent.
- Denormalized recompute: recompute_denormalized() runs after every drain cycle (and after initial scan). Recomputes agents.inbox_count, agents.last_run, tickets.message_count.
- Parse errors: record_parse_error() inserts/replaces a row; cleared on successful re-parse. Verified: evo-sage.md broken YAML recorded correctly on live run.
- Entrypoint: `python -m sync` from src/backend/ works. Live test: starts, scans, watches, shuts down cleanly on SIGTERM.
- Graceful shutdown: SIGTERM/SIGINT handlers cancel the watcher task, which triggers observer.stop() and observer.join().

## Test file and count

`src/backend/sync/tests/test_sync.py` — 51 tests, all passing.

## KB draft path

None.

## Notes for test-kai

Edge cases to cover in integration tests:
- A file that fails to parse records a parse_errors row; successfully re-writing it clears the error.
- Deleting a ticket file sets deleted_at but the row remains queryable.
- 500 ms debounce: writing to the same file 10 times in rapid succession results in exactly one DB upsert.
- messages/ recursive watch: files nested two levels deep are picked up correctly.
- Status files with no --- frontmatter delimiters are parsed correctly.
- Agent id is derived from filename stem (not the name field).
- Message id is the full file path (not a frontmatter id field).

## Notes for qa-vera

- Run `python -m sync` from src/backend/ and verify:
  - The INFO log "initial scan complete" appears with a non-zero file count.
  - Writing a new ticket to .claude/board/tickets/ triggers a DB upsert within ~1 second.
  - Deleting a ticket file sets deleted_at in SQLite.
  - SIGINT (Ctrl-C) shuts down cleanly with "shutdown complete" logged.
- Known issue: .claude/agents/evo-sage.md has malformed YAML frontmatter; it appears in parse_errors on every run. This is pre-existing and outside this ticket's scope — flagged for pm-ada to raise a separate ticket.
