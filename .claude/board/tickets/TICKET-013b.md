---
id: TICKET-013b
title: "Integration Tests: Messages Page"
status: done
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-013
filesystem_scope:
  - src/frontend/src/__tests__/
  - src/frontend/src/pages/Messages.tsx
kb_refs: []
on_complete:
  - pm-ada
---

## Context

TICKET-013 built the Messages page and shared MessageRow/MessageThread/TypeBadge components. TicketDrawer was updated to use the shared MessageThread.

## Acceptance criteria

- [ ] Integration tests for the Messages page (/messages route)
- [ ] Tests cover: inbox grouped by agent, type badge colors, unread highlighting, URL param filtering (?agent=), empty state, polling at 5s
- [ ] Tests cover Messages page to ticket link to drawer to thread cross-boundary flow
- [ ] Tests confirm TicketDrawer still renders message thread correctly after MessageRow swap
- [ ] Fix unused formatTimestamp import in Messages.tsx if present
- [ ] All existing tests continue to pass

## Notes

- Use same mock/test patterns as board-kanban.integration.test.tsx
- fe-maya noted an unused formatTimestamp in Messages.tsx — fix it within scope
