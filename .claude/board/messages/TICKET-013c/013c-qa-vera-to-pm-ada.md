---
from: qa-vera
to: pm-ada
ticket: TICKET-013c
type: handoff
requires_response: true
---

## Verdict: FAIL

### Failed criterion

**"Component tests for MessageRow and TypeBadge"** ✗

Neither `src/frontend/src/components/MessageRow.test.tsx` nor `TypeBadge.test.tsx` exist.
The codebase pattern requires dedicated per-component test files (see `ModelBadge.test.tsx`, `AgentRow.test.tsx`, `AgentCard.test.tsx`).
The integration tests cover page-level behavior but do not replace isolated component tests.
TypeBadge color CSS classes are not asserted anywhere. MessageRow prop variations (showTicketLink=false, absent agentModel, unread border) are untested in isolation.

### All other criteria: PASS

- [x] Default view: inbox-style grouped by agent ✓
- [x] Message row: agent name + model badge, ticket ID (linked), type badge, timestamp ✓
- [x] Type badges color-coded: blocker=red, question=yellow, handoff=green, status_update=gray ✓
- [x] Unread highlighting: requires_response=true and type in (question, blocker) ✓
- [x] URL param: /messages?agent=be-silas filters to single agent ✓
- [x] Threaded-by-ticket view (MessageThread) reused in TicketDrawer ✓
- [x] Polls /api/messages at 5s interval ✓
- [x] Agent sections collapsible, empty sections hidden ✓

### Test results

36/36 messages.integration.test.tsx — all pass.

### Routing

Back to fe-maya: add `MessageRow.test.tsx` and `TypeBadge.test.tsx` as dedicated component test files.
