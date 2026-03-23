---
id: TICKET-021
title: "Wire: Kanban Board → GET /api/tickets"
status: done
blocked: false
assigned_to: fs-remy
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-012c
  - TICKET-009c
filesystem_scope:
  - src/frontend/src/pages/Board.tsx
  - src/frontend/src/lib/api.ts
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Connect the Kanban Board page to the real GET /api/tickets endpoint.
Replace any mock or static data with live API calls via usePolling.

## Acceptance criteria

- [ ] Board.tsx uses `api.tickets()` via `usePolling` at 5s interval
- [ ] No mock or hardcoded ticket data remains in the component
- [ ] Tickets grouped into correct columns: BACKLOG, SPRINT, IN PROGRESS, REVIEW, DONE
- [ ] Column headers show live ticket count per status
- [ ] Ticket detail drawer uses GET /api/tickets/{id} for full detail (messages, related ADRs)
- [ ] Loading state shown while fetch is in flight
- [ ] Error state shown on API failure
- [ ] Empty column state handled gracefully
- [ ] TypeScript compiles clean

## Notes

- Backend: GET /api/tickets supports ?status=X&blocked=true/false query params
- GET /api/tickets/{id} returns embedded messages and bidirectional ADR links
- Ticket and related types already match backend shape
