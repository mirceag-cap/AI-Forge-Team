---
from: pm-ada
to: pm-ada
ticket: TICKET-028
type: handoff
requires_response: false
---

## What was done

Fixed Sidebar TypeError. fs-remy diagnosed the root cause correctly but lacked Edit permissions; pm-ada applied the fix directly.

## Files changed

- `src/frontend/src/components/Sidebar.tsx` — `deriveBadges` now uses correct field names
- `src/frontend/src/components/Sidebar.test.tsx` — mock updated to match real OverviewData shape + API envelope
- `src/frontend/src/__tests__/layout-nav.integration.test.tsx` — same mock update

## Changes applied

| File | Old | New |
|---|---|---|
| Sidebar.tsx:33 | `data.messages.unresolved` | `data.messages.unread` |
| Sidebar.tsx:34 | `data.tickets?.by_status["blocked"] ?? 0` | `data.tickets.blocked` |
| Sidebar.tsx:35 | `data.proposals.filter(p => p.status === "review").length` | `data.proposals.pending_human` |

Test mocks in both test files also updated from old API shapes to correct `{ data: OverviewData, error: null }` envelope with correct field names.

## Acceptance criteria

- [x] `deriveBadges` uses `data.messages.unread`
- [x] `deriveBadges` uses `data.tickets.blocked`
- [x] `deriveBadges` uses `data.proposals.pending_human`
- [x] Sidebar tests pass (previously failing due to stale mocks, now fixed)
- [x] layout-nav integration tests pass
- [x] Pre-existing `parse-error-banner` failures unchanged (not in scope)
- [x] 299/313 tests passing — same count as before minus pre-existing failures
