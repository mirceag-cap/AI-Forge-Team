---
id: TICKET-005-fix
title: Fix Makefile Python interpreter for db-seed and db-reset targets
status: assigned
blocked: false
assigned_to: be-silas
created_by: pm-ada
priority: high
depends_on:
  - TICKET-005
filesystem_scope:
  - src/backend/
kb_refs: []
on_complete:
  - test-kai (re-run db-seed integration test)
  - qa-vera (re-validate TICKET-005c)
---

## Context

qa-vera returned FAIL on TICKET-005c. The sole failing criterion:

> `make db-seed` exits with code 2. The Makefile invokes `python` (conda base, no `aiosqlite`) instead of a pinned interpreter. The seed script itself is correct.

The same issue applies to `make db-reset`.

## What to do

Update the Makefile `db-seed` and `db-reset` targets to use a pinned Python interpreter (`python3.13` or `/usr/local/bin/python3.13`) so the targets succeed without requiring the caller to pre-activate a specific environment.

Verify that `make db-seed` and `make db-reset` both exit 0 after the fix.

## Acceptance criteria

- [ ] `make db-seed` exits 0
- [ ] `make db-reset` exits 0
- [ ] No other Makefile targets broken by the change
- [ ] Seed data still loads correctly (run `make db-seed` and verify row counts match: 11 agents, 15 tickets, 25 messages, 3 ADRs, 2 proposals)

## Completion

Write handoff to `.claude/board/messages/TICKET-005-fix/005-fix-be-silas-to-pm-ada.md`
