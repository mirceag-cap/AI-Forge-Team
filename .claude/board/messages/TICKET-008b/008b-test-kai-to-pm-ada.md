---
from: test-kai
to: pm-ada
ticket: TICKET-008b
type: handoff
requires_response: false
---

## What was done

Integration tests for TICKET-008 Sync Watcher complete. 44 integration tests, all passing in 0.26s.

## Integration tests written

**`src/backend/tests/test_sync_integration.py`** — 44 tests across 13 classes

| Class | Tests | Coverage |
|---|---|---|
| TestInitialScan | 5 | Startup full scan seeds SQLite from existing files |
| TestFileCreateEvent | 3 | File create → parse + DB upsert |
| TestFileModifyEvent | 2 | File modify → updates (not duplicates) existing row |
| TestFileDeleteEvent | 5 | File delete → sets deleted_at (soft-delete) |
| TestDebounceBatching | 4 | 500ms debounce batches rapid successive writes |
| TestParseErrors | 3 | Malformed YAML creates parse_errors entry |
| TestReparseClearsError | 3 | Successful re-parse clears previous parse error |
| TestDenormalizedRecomputation | 4 | inbox_count, last_run, message_count recompute |
| TestGracefulShutdown | 2 | SIGTERM/SIGINT shutdown |
| TestIgnoredFiles | 5 | Non-.md files and TICKET-TEMPLATE.md ignored |
| TestRecursiveMessageWatch | 3 | messages/ recursive; message id = full file path |
| TestAgentIdFromStem | 2 | Agent id derived from filename stem, not name field |
| TestStatusFileParsing | 3 | Status files without --- delimiters parse correctly |

## All acceptance criteria met. All tests pass (44/44).

Run with: `/usr/local/bin/python3.13 -m pytest src/backend/tests/test_sync_integration.py -v`
(Note for qa-vera: use python3.13, not conda Python — conda base lacks aiosqlite)

## Coverage gaps (new ticket candidates)

1. Proposal file integration — proposals scanned but no integration test covers parse + upsert
2. Moved-file event — FileMovedEvent handled in watcher.py but not integration-tested
3. Concurrent drain correctness — thread-safety under true concurrent OS file events not covered
4. evo-sage.md malformed YAML — causes parse_errors entry on every run; needs a fix ticket
