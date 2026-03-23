---
id: TICKET-013
title: Messages Page
status: done
blocked: false
assigned_to: fe-maya
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-009
  - TICKET-010
filesystem_scope:
  - src/frontend/src/pages/
  - src/frontend/src/components/
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Build the /messages page with inbox-style view grouped by agent.
Secondary threaded-by-ticket view is accessed from the ticket detail drawer (TICKET-012).

## Acceptance criteria
- [ ] Default view: inbox-style grouped by agent — each agent section shows their messages
- [ ] Each message row: agent name + model badge, ticket ID (linked), message type badge, timestamp
- [ ] Type badges color-coded: blocker=red, question=yellow, handoff=green, status_update=gray
- [ ] Unread highlighting for messages where requires_response=true and type in (question, blocker)
- [ ] URL param support: /messages?agent=be-silas filters to single agent (linked from Agent Grid)
- [ ] Threaded-by-ticket view component (reused in Kanban drawer)
- [ ] Polls /api/messages at 5s interval
- [ ] Component tests for MessageRow and TypeBadge

## Notes
- "Unread" is a simplified concept for MVP — messages that need response and haven't been responded to
- Agent sections should be collapsible
- Empty agent sections (0 messages) can be hidden
