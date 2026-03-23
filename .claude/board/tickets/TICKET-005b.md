---
id: TICKET-005b
title: "Integration Tests: DB Schema + Seed"
status: backlog
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: high
depends_on:
  - TICKET-005
filesystem_scope:
  - src/backend/tests/
kb_refs: []
on_complete:
  - pm-ada
  - qa-vera
---

## Context
Write integration tests for the DB schema and seed data built in TICKET-005.
Tests must validate schema correctness, seed data integrity, and query patterns.

## Acceptance criteria
- [ ] Test all tables exist with correct columns and types
- [ ] Test seed data loads successfully and populates expected rows
- [ ] Test foreign key constraints work correctly
- [ ] Test soft-delete pattern (deleted_at column) works as expected
- [ ] Test denormalized fields (inbox_count, last_run, message_count) can be computed
- [ ] All tests pass with `pytest`
