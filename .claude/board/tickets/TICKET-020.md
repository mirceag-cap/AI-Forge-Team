---
id: TICKET-020
title: "Wire: Agent Grid → GET /api/agents"
status: backlog
blocked: false
assigned_to: fs-remy
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-011c
  - TICKET-009c
filesystem_scope:
  - src/frontend/src/pages/Agents.tsx
  - src/frontend/src/lib/api.ts
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Connect the Agent Grid page to the real GET /api/agents endpoint.
Replace any mock or static data with live API calls via usePolling.

## Acceptance criteria

- [ ] Agents.tsx uses `api.agents()` via `usePolling` at 5s interval
- [ ] No mock or hardcoded agent data remains in the component
- [ ] Loading state shown while fetch is in flight
- [ ] Error state shown on API failure with user-visible message
- [ ] Empty state shown when API returns empty array ("No agents found")
- [ ] All agent fields rendered from live API response shape (matches Agent type)
- [ ] TypeScript compiles clean — no type errors against backend response shape

## Notes

- Backend: GET /api/agents returns Agent[] where deleted_at IS NULL
- Frontend type: Agent in src/lib/types.ts already matches backend shape (fixed in TICKET-009-fix)
- api.agents() helper already exists in src/lib/api.ts
