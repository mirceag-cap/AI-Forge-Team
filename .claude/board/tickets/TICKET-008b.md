---
id: TICKET-008b
title: "Integration Tests: Sync Watcher"
status: backlog
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: high
depends_on:
  - TICKET-008
filesystem_scope:
  - src/backend/tests/
kb_refs: []
on_complete:
  - pm-ada
  - qa-vera
---

## Context
Write integration tests for the filesystem sync watcher built in TICKET-008.
Tests must validate file create/modify/delete events, debounce, parsing, and DB state.

## Acceptance criteria
- [ ] Test startup full scan seeds SQLite from existing files
- [ ] Test file create event triggers parse + DB upsert within debounce window
- [ ] Test file modify event updates (not duplicates) existing DB row
- [ ] Test file delete event sets deleted_at (soft-delete)
- [ ] Test 500ms debounce batches rapid successive writes
- [ ] Test malformed YAML creates parse_errors entry
- [ ] Test successful re-parse clears previous parse error
- [ ] Test denormalized field recomputation (inbox_count, last_run, message_count)
- [ ] Test graceful shutdown on SIGTERM/SIGINT
- [ ] Test non-.md files and TICKET-TEMPLATE.md are ignored
- [ ] All tests pass with `pytest`
