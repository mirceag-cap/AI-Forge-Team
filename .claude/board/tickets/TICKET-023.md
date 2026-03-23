---
id: TICKET-023
title: "Wire: ADR Log → GET /api/adrs"
status: done
blocked: false
assigned_to: fs-remy
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-014c
  - TICKET-009c
filesystem_scope:
  - src/frontend/src/pages/Adrs.tsx
  - src/frontend/src/lib/api.ts
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Connect the ADR Log page to the real GET /api/adrs endpoint.
Replace any mock or static data with live API calls via usePolling.

## Acceptance criteria

- [ ] Adrs.tsx uses `api.adrs()` via `usePolling` at 5s interval
- [ ] No mock or hardcoded ADR data remains in the component
- [ ] ?status=X query param filtering supported (accepted, proposed, deprecated)
- [ ] ADR detail view uses GET /api/adrs/{id} for full detail including related ticket
- [ ] Loading state shown while fetch is in flight
- [ ] Error state shown on API failure
- [ ] Empty state handled gracefully
- [ ] TypeScript compiles clean

## Notes

- Backend: GET /api/adrs supports ?status=X filter
- Backend: GET /api/adrs/{id} returns ADR with related_ticket (null if none)
- ADR type already matches backend shape
