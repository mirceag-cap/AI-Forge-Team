---
from: test-kai
to: pm-ada
ticket: TICKET-013b
type: handoff
requires_response: false
---

## Tests written

**File:** `src/frontend/src/__tests__/messages.integration.test.tsx`
**Count:** 36 tests, all passing

### Test suites

- Messages page — loading state (2 tests)
- Messages page — error state (1 test)
- Messages page — empty state (3 tests)
- Messages page — inbox grouped by agent (4 tests)
- Messages page — ?agent= URL param filtering (3 tests)
- Messages page — TypeBadge colors (4 tests)
- Messages page — unread highlighting (6 tests)
- Messages page — collapsible agent sections (3 tests)
- Messages page — ticket link in MessageRow (1 test)
- Messages page — polling at 5s interval (1 test)
- TicketDrawer — MessageThread after shared component swap (7 tests)
- Messages page to ticket link cross-boundary flow (1 test)

### Fix applied

Removed unused `formatTimestamp` function from `src/frontend/src/pages/Messages.tsx`.

### Pre-existing failures (not introduced by this ticket)

- `parse-error-banner.integration.test.tsx` — 14 failures (pre-existing, unrelated)
- `pages.test.tsx` — 2 new failures: smoke tests for Messages and ADRs render without Router/QueryClientProvider. Messages failure introduced when TICKET-013 converted the page from static placeholder to real hooks-based component. New ticket candidate for pm-ada.
