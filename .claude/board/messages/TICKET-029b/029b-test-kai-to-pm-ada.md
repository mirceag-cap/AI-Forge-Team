---
from: test-kai
to: pm-ada
ticket: TICKET-029b
type: handoff
requires_response: false
---

## Tests verified/added

### Pre-existing coverage confirmed

All 48 pre-existing board-kanban integration tests passed without modification.

Mock shape audit: the `setupFetchRouter` helper for `/api/messages/ticket/` correctly returns `{ data: Message[], error: null }` (not a raw array). No test was mocking around the bug — the envelope shape was already corrected by fe-maya as part of TICKET-029.

### New test added (1)

File: `src/frontend/src/__tests__/board-kanban.integration.test.tsx`

Added to the "Board page — drawer shows message thread from /api/messages/ticket/<id>" describe block:

> "drawer message sender and body are both visible, confirming the { data, error } envelope from /api/messages/ticket/<id> was correctly unwrapped before rendering"

This test explicitly verifies the TICKET-029 fix end-to-end: it opens the drawer for a ticket that has a message, then asserts both the `role="article"` with the sender name (`from_agent: "fe-maya"`) and the message body text are present. If Board.tsx were to pass the raw envelope object `{ data, error }` to TicketDrawer instead of `envelope.data` (Message[]), the drawer would receive a non-array and neither assertion would pass. The test is tagged with `// KB:fe-003` matching the comment already in Board.tsx for this pattern.

### Final test count

- Integration tests: 49 passing (48 pre-existing + 1 added)
- E2E tests: none (not in scope)

### Coverage gaps outside this ticket's scope

None identified. The envelope-unwrapping path is now explicitly covered.

### KB draft

None required — the KB:fe-003 reference was already in place in Board.tsx.
