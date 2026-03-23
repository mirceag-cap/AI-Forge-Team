---
id: TICKET-029
title: "Fix Board.tsx messages endpoint bypassing envelope unwrapping"
status: done
blocked: false
assigned_to: fe-maya
created_by: pm-ada
priority: medium
depends_on: []
filesystem_scope:
  - src/frontend/src/pages/Board.tsx
  - src/frontend/src/__tests__/board-kanban.integration.test.tsx
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Flagged by test-kai during TICKET-012b. `Board.tsx` fetches ticket-scoped messages using
`get<Message[]>()` directly instead of `apiGet()`, bypassing the standard API envelope
unwrapping (`{ data, error }`). The backend returns the envelope, but the board reads raw
JSON — so `drawerMessages` accidentally resolves to the envelope object, not `Message[]`.

This is currently masked by the integration test mock returning a raw array. It will surface
as a runtime bug once the board is wired to the live API (TICKET-021).

## Root cause

In `src/frontend/src/pages/Board.tsx`:

```typescript
// Wrong — bypasses envelope unwrapping
const msgs = await get<Message[]>(`/api/messages/ticket/${id}`)

// Correct — unwraps { data, error } envelope like every other fetch in the app
const msgs = await apiGet<Message[]>(`/api/messages/ticket/${id}`)
```

## Acceptance criteria

- [ ] `Board.tsx` uses `apiGet()` (not `get()`) for `/api/messages/ticket/<id>`
- [ ] `drawerMessages` resolves to `Message[]` (not the envelope object)
- [ ] Integration test mock updated to return `{ data: Message[], error: null }` to match real backend shape
- [ ] All board integration tests pass
- [ ] No TypeScript errors (`npm run build` clean)

## Notes

- Do not change the backend. This is a frontend-only fix.
- `apiGet` is already imported and used elsewhere in Board.tsx — this is a one-line call-site fix plus test mock update.
