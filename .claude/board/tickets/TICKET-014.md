---
id: TICKET-014
title: ADR Log Page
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
Build the /adrs page showing architecture decision records in a searchable list
with a detail drawer that renders full markdown content.

## Acceptance criteria
- [ ] List view: ADR ID, title, date, status badge (accepted=green, proposed=blue, superseded=orange, deprecated=gray)
- [ ] Search input filters by title
- [ ] Filter dropdown by status
- [ ] Click opens drawer with full ADR markdown rendered (use a markdown renderer component)
- [ ] Related ticket link in drawer — clicking navigates to /board with that ticket's drawer open
- [ ] Polls /api/adrs at 5s interval
- [ ] Component tests for ADRRow and ADRDrawer

## Notes
- Use a lightweight markdown renderer (react-markdown or similar)
- Bidirectional link: ticket detail drawer (TICKET-012) should also link to related ADRs
- ADR body may contain code blocks — ensure syntax highlighting in the renderer
