---
id: TICKET-022
title: "Wire: Messages → GET /api/messages"
status: done
blocked: false
assigned_to: fs-remy
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-013c
  - TICKET-009c
filesystem_scope:
  - src/frontend/src/pages/Messages.tsx
  - src/frontend/src/lib/api.ts
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Connect the Messages page to the real GET /api/messages endpoint.
Replace any mock or static data with live API calls via usePolling.

## Acceptance criteria

- [ ] Messages.tsx uses `api.messages()` via `usePolling` at 5s interval
- [ ] No mock or hardcoded message data remains in the component
- [ ] Messages grouped by from_agent (inbox view) matching MessageGroup type
- [ ] ?agent=<id> query param (from Agent Grid page links) filters to that agent's messages
- [ ] Thread view uses GET /api/messages/ticket/{id} when a ticket thread is opened
- [ ] Loading state shown while fetch is in flight
- [ ] Error state shown on API failure
- [ ] Empty state handled gracefully
- [ ] TypeScript compiles clean

## Notes

- Backend: GET /api/messages returns MessageGroup[] (grouped by from_agent)
- Backend: GET /api/messages/ticket/{id} returns Message[] for thread view
- MessageGroup and Message types already match backend shape
