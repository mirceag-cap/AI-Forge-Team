---
id: TICKET-024
title: "Wire: Process Page → GET /api/process"
status: done
blocked: false
assigned_to: fs-remy
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-015c
  - TICKET-009c
filesystem_scope:
  - src/frontend/src/pages/Process.tsx
  - src/frontend/src/lib/api.ts
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Connect the Process page to the real GET /api/process endpoint.
Replace any mock or static data with live API calls via usePolling.

## Acceptance criteria

- [x] Process.tsx uses `api.process()` via `usePolling` at 5s interval
- [x] No mock or hardcoded proposal data remains in the component
- [x] ?requires_human=true/false and ?reviewed=true/false filtering supported
- [x] POST /api/process/{id}/review wired to the review action UI
- [x] After successful review, page refreshes (re-poll or manual refetch)
- [x] Loading state shown while fetch is in flight
- [x] Error state shown on API failure
- [x] Empty state handled gracefully
- [x] TypeScript compiles clean

## Notes

- Backend: GET /api/process supports ?requires_human= and ?reviewed= filters
- Backend: POST /api/process/{id}/review is the only write path in the API
- Proposal type already matches backend shape
