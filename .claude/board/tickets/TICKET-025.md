---
id: TICKET-025
title: "Wire: Overview → GET /api/overview"
status: done
blocked: false
assigned_to: fs-remy
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-016c
  - TICKET-009c
filesystem_scope:
  - src/frontend/src/pages/Overview.tsx
  - src/frontend/src/lib/api.ts
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Connect the Overview page to the real GET /api/overview endpoint.
Replace any mock or static data with live API calls via usePolling.

## Acceptance criteria

- [ ] Overview.tsx uses `api.overview()` via `usePolling` at 5s interval
- [ ] No mock or hardcoded overview data remains in the component
- [ ] Agent counts displayed: total, running, idle
- [ ] Ticket counts displayed: per status column + blocked count
- [ ] Message unread count displayed
- [ ] Proposal pending human approval count displayed
- [ ] Loading state shown while fetch is in flight
- [ ] Error state shown on API failure
- [ ] TypeScript compiles clean

## Notes

- Backend: GET /api/overview returns counts-only object (not full entity arrays)
- OverviewData type already matches backend shape (fixed in TICKET-009-fix)
- Note: Sidebar already polls /api/overview for live badges — Overview page is the full detail view
