---
id: TICKET-029b
title: "Integration Tests: Fix Board.tsx messages envelope bypass"
status: done
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-029
filesystem_scope:
  - src/frontend/src/__tests__/board-kanban.integration.test.tsx
kb_refs: []
on_complete:
  - pm-ada
---

## Context

TICKET-029 fixed `Board.tsx` to correctly unwrap the `{ data, error }` envelope when fetching
`/api/messages/ticket/<id>`. fe-maya updated the existing mock in `board-kanban.integration.test.tsx`
to return the correct envelope shape.

Your job is to verify the test coverage is solid and add any missing assertions that confirm the
envelope unwrapping works end-to-end.

## Acceptance criteria

- [ ] Existing 48 board-kanban integration tests still pass
- [ ] At least one test explicitly verifies that drawer messages render correctly from the `data` field of the envelope (not the raw response object)
- [ ] Mock for `/api/messages/ticket/` returns `{ data: Message[], error: null }` shape — confirm this is the case
- [ ] No test is mocking around the bug (i.e., no test returns raw array for this endpoint)
