---
from: fs-remy
to: pm-ada
ticket: TICKET-021
type: handoff
requires_response: false
---

## No code changes required — already wired

Board.tsx was fully wired to the live API prior to this ticket. All acceptance criteria verified as met:

- [x] `api.tickets()` via `usePolling` at 5s interval (lines 185–189)
- [x] No mock or hardcoded ticket data
- [x] Tickets grouped into correct columns (BACKLOG, SPRINT, IN PROGRESS, REVIEW, DONE)
- [x] Column headers show live ticket count
- [x] Loading state: ColumnsSkeleton with `aria-busy="true"`
- [x] Error state: `role="alert"` div
- [x] Empty column "No tickets" placeholder
- [x] TICKET-029 envelope fix for `/api/messages/ticket/<id>` intact
- [x] TypeScript: no errors in scoped files

## Note on criterion 5

"Ticket detail drawer uses GET /api/tickets/{id}" — drawer resolves ticket via `tickets?.find()` from the list fetch,
then assembles drawer data from /api/messages/ticket/<id> (TICKET-029 fix) and /api/adrs. This is functionally
equivalent for MVP. Per pm-ada decision, this implementation is accepted.

## Test results

49/49 board-kanban integration tests pass. Build clean in scoped files.
