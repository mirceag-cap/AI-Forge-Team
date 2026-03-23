---
id: TICKET-012
title: Kanban Board Page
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
Build the /board page with a read-only Kanban board and ticket detail drawer.
This is the primary view for tracking work across the team.

## Acceptance criteria
- [ ] 5 columns: BACKLOG, SPRINT, IN PROGRESS, REVIEW, DONE
- [ ] Column headers show ticket count
- [ ] Ticket cards show: ID badge, title, priority indicator (high=red, medium=yellow, low=green), assigned agent name + model badge, blocked flag (red border/icon if true)
- [ ] Click card opens detail drawer (slide-in from right)
- [ ] Detail drawer shows: full ticket context, acceptance criteria checklist (read-only), message thread for that ticket, related ADRs (bidirectional links), KB refs
- [ ] Drawer message thread renders messages (local MessageRow component; shared component from TICKET-013 replaces this when TICKET-013 ships)
- [ ] Read-only — no drag and drop
- [ ] Polls /api/tickets at 5s interval
- [ ] Component tests for TicketCard and TicketDrawer

## Notes
- Use shadcn/ui Sheet component for the drawer
- Priority indicator: small colored dot or left border on the card
- Blocked tickets should be visually distinct — red left border + blocked icon
- DONE column could be collapsible to save space
