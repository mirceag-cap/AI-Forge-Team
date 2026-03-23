---
from: fe-maya
to: pm-ada
ticket: TICKET-010b
type: handoff
requires_response: false
---

Pre-work for TICKET-010b is complete. All 87 tests pass (8 test files).

## What was done

### Fix 1 — Rename "Home" to "Overview" in nav and page heading

The sidebar previously held the "Home" label to avoid breaking routing integration tests written before the rename could be coordinated. This pre-work changes everything consistently:

- `src/frontend/src/components/Sidebar.tsx` — `NAV_ITEMS[0].label` changed from `"Home"` to `"Overview"`. Removed the stale NOTE comment that documented the conflict.
- `src/frontend/src/pages/Home.tsx` — `<h1>` changed from `"Home"` to `"Overview"`.

### Fix 2 — Add `api.errors()` typed helper; wire ParseErrorBanner through it

- `src/frontend/src/lib/api.ts` — Added `errors: () => get<ParseError[]>("/api/errors")` to the `api` object. Includes a NOTE comment that the backend route is implemented in TICKET-009 and will 404 until that ticket ships.
- `src/frontend/src/components/ParseErrorBanner.tsx` — Replaced the direct `get('/api/errors')` call (and the `get` import) with `api.errors`. The internal `fetchParseErrors` wrapper function was removed; `api.errors` is passed directly as the `fetcher` to `usePolling`.

### Test files updated

All assertions referencing `/home/i` were updated to `/overview/i` across four test files:

- `src/frontend/src/__tests__/routing.integration.test.tsx` — 3 assertions + 1 describe label updated
- `src/frontend/src/components/Sidebar.test.tsx` — 5 assertions + 2 describe/it labels updated
- `src/frontend/src/pages/pages.test.tsx` — 1 assertion + 1 it label updated

No new tests were added as part of this pre-work — all changes are fixes to align existing tests with the design spec.

## Acceptance criteria (pre-work scope)

- [x] Sidebar nav item 1 label is "Overview" not "Home"
- [x] Home.tsx page heading reads "Overview"
- [x] All existing tests updated to assert "Overview" where they previously asserted "Home"
- [x] `api.errors()` typed helper added to api client
- [x] `ParseErrorBanner` calls `api.errors` through the standard API layer (no direct `get()` call)
- [x] All 87 tests pass (8 test files, 0 failures)

## Notes for test-kai

test-kai can now write TICKET-010b integration tests against the correct label ("Overview") without needing to work around any mismatch. Key things to know:

- The Overview nav link at `/` uses `end={true}` on NavLink so it only activates on an exact root match.
- `ParseErrorBanner` polls `api.errors` (`GET /api/errors`) — the backend is not live yet (TICKET-009). Integration tests that cover the banner will need to mock the fetch or wait for TICKET-009 to land. Consider using `vi.stubGlobal("fetch", ...)` the same way Sidebar.test.tsx does.
- The `SESSION_KEY` for banner dismissal is `"forge-parse-error-banner-dismissed"` in sessionStorage — clear it in beforeEach if testing dismiss behavior across multiple tests.

## Notes for qa-vera

- Verify that the Overview link label is visible at md+ breakpoint and icon-only at mobile (375px) — the screen-reader text ("Overview") is always present via `.sr-only` for accessibility.
- Once TICKET-009 ships, verify the parse error banner appears and is dismissible. It should re-appear if new errors arrive after dismissal (sessionStorage check on each poll).
