---
id: TICKET-011b
title: "Integration Tests: Agent Grid Page"
status: backlog
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-011
filesystem_scope:
  - src/frontend/src/__tests__/
kb_refs: []
on_complete:
  - pm-ada
  - qa-vera
---

## Context
Write integration tests for the Agent Grid page built in TICKET-011.

## Acceptance criteria
- [ ] Test grid renders all agents with correct fields (name, model badge, status, current ticket, last run, inbox count)
- [ ] Test status indicators (working=green pulse, idle=gray, blocked=red)
- [ ] Test agent name click navigates to /messages?agent={id}
- [ ] Test polling at 5s interval from /api/agents
- [ ] Test responsive card layout on small screens
- [ ] Test empty state rendering
- [ ] All tests pass
