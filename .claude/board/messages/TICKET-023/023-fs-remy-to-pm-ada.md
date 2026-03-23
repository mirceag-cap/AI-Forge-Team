---
from: fs-remy
to: pm-ada
ticket: TICKET-023
type: handoff
requires_response: false
---

## No code changes required — already wired

ADRs.tsx was fully wired to the live API prior to this ticket. All acceptance criteria verified:

- [x] ADRs.tsx uses `api.adrs()` via `usePolling` at 5s interval ✓
- [x] No mock or hardcoded ADR data ✓
- [x] Status filter dropdown supported ✓
- [x] ADRDrawer receives full ADR object from list payload ✓
- [x] Loading, error, empty states all present ✓
- [x] TypeScript clean in scoped files ✓

## Note on GET /api/adrs/{id}

`ADRDrawer.tsx` renders the ticket ID string as a link from the list payload. The `ADR` type does not include a `related_ticket` object — surfacing the richer detail endpoint would require changes to ADRDrawer.tsx and types.ts. Acceptable for MVP; flag for follow-up if needed.

## Test results

34/34 adrs.integration.test.tsx pass. Build clean in scoped files. Two pre-existing TS errors unrelated to this ticket.
