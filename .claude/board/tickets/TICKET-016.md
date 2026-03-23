---
id: TICKET-016
title: Overview Page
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
Build the / (root) overview page showing summary cards for the entire dashboard.
This is the landing page and quick-glance view.

## Acceptance criteria
- [ ] Summary cards: Agents (total / running / idle), Tickets (count per column + blocked), Messages (unread count), Proposals (pending human approval)
- [ ] Each card is clickable — navigates to the respective page
- [ ] Cards use consistent styling with the information-dense theme
- [ ] Ticket card shows a mini breakdown: columns as small colored bars or counts
- [ ] Polls /api/overview at 5s interval
- [ ] Component tests for OverviewCard

## Notes
- This page should load fast and give an at-a-glance status of the whole team
- Consider showing the most recent activity (latest message or ticket update) at the bottom
- Cards should have subtle hover effects indicating they're clickable
