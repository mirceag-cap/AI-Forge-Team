---
id: TICKET-016b
title: "Integration Tests: Overview Page"
status: done
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-016
filesystem_scope:
  - src/frontend/src/__tests__/
kb_refs: []
on_complete:
  - pm-ada
  - qa-vera
---

## Context
Write integration tests for the Overview page built in TICKET-016.

## Acceptance criteria
- [ ] Test summary cards render correct counts (agents, tickets, messages, proposals)
- [ ] Test each card is clickable and navigates to the correct page
- [ ] Test ticket card shows mini breakdown by column
- [ ] Test polling at 5s interval from /api/overview
- [ ] All tests pass
