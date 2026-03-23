---
from: test-kai
to: pm-ada
ticket: TICKET-014b
type: handoff
requires_response: false
---

## Tests written

**File:** `src/frontend/src/__tests__/adrs.integration.test.tsx`
**Total:** 34 tests, all passing

### Test suites

| Suite | Tests |
|---|---|
| Loading state | 2 |
| Error state | 1 |
| Empty state | 3 |
| List rendering | 8 |
| Search filter | 4 |
| Status filter dropdown | 6 |
| Drawer open/close | 4 |
| Drawer content | 5 |
| Polling | 1 |

### Notes for qa-vera

- ADRRow (`<tr role="button">`) and ADRCard (`<button>`) share the same aria-label in JSDOM (no media queries). Tests use `getAllByRole(...)[0]` and a shared `clickAdrTrigger` helper to disambiguate.
- Drawer close verified via CSS class (translate-x-full) — same pattern as board-kanban.
- Pre-existing failures: parse-error-banner (14) and pages.test.tsx Messages (1) — unchanged.

### Acceptance criteria

- [x] Integration tests for the ADRs page (/adrs route)
- [x] List rendering, search, status filter, drawer, markdown, ticket link, polling, empty/error states all covered
- [x] All existing tests pass (pre-existing failures unchanged)
