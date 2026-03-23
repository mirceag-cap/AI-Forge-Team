---
id: TICKET-012b
title: "Integration Tests: Kanban Board Page"
status: backlog
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-012
filesystem_scope:
  - src/frontend/src/__tests__/
kb_refs: []
on_complete:
  - pm-ada
  - qa-vera
---

## Context
Write integration tests for the Kanban Board page built in TICKET-012.

## Acceptance criteria
- [ ] Test 5 columns render with correct headers and ticket counts
- [ ] Test ticket cards show ID, title, priority indicator, assigned agent + model badge, blocked flag
- [ ] Test card click opens detail drawer
- [ ] Test detail drawer shows context, acceptance criteria, message thread, related ADRs, KB refs
- [ ] Test polling at 5s interval from /api/tickets
- [ ] All tests pass
