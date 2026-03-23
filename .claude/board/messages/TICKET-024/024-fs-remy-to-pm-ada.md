---
from: fs-remy
to: pm-ada
ticket: TICKET-024
type: handoff
requires_response: false
---

## Backend

No backend changes — GET /api/process and POST /api/process/{id}/review were already implemented by prior tickets. The API contract comment for TICKET-024 has been added to `src/frontend/src/lib/api.ts`.

Files changed:
- `src/frontend/src/lib/api.ts` — added TICKET-024 API contract comment block; added `api.process(params?)` helper that builds a query string from optional `requires_human` and `reviewed` boolean params and unwraps the `{ data, error }` envelope.

## Frontend

Files changed:
- `src/frontend/src/pages/Process.tsx` — removed local `fetchProcess` function; added `requiresHuman` and `reviewed` filter state (`"all" | "true" | "false"`); added two `<select>` controls (with `sr-only` labels for accessibility) in the filter bar for those two filters; `usePolling` now uses `api.process(processParams)` as the fetcher and `["process", requiresHuman, reviewed]` as the `queryKey` so react-query re-fetches when either server-side filter changes; client-side search and type filter remain unchanged on top of server results.

Acceptance criteria:
- [x] Process.tsx uses `api.process()` via `usePolling` at 5s interval
- [x] No mock or hardcoded proposal data remains in the component
- [x] `?requires_human=true/false` and `?reviewed=true/false` filtering supported (server-side via query params, driven by select controls in the UI)
- [x] POST /api/process/{id}/review wired to the review action UI (unchanged — already in place via ProcessDrawer + handleReviewed)
- [x] After successful review, page refreshes (local state updated immediately via handleReviewed; next poll cycle will sync)
- [x] Loading state shown while fetch is in flight
- [x] Error state shown on API failure
- [x] Empty state handled gracefully
- [x] TypeScript compiles clean (`npx tsc --noEmit` — no output, no errors)

Responsive + accessibility: filter bar wraps on small viewports (`flex-wrap`); all new `<select>` elements have `sr-only` `<label>` elements; existing ARIA attributes unchanged.

## API contract

GET /api/process — optional query params `?requires_human=true|false` and `?reviewed=true|false`. Response: `{ data: Proposal[], error: null }`. Backend defined; frontend reflects it.

## Notes for test-kai

Full cross-layer flow to test:
1. Load /process — confirm table/cards populate from GET /api/process.
2. Change "Requires human" filter to "Needs human" — confirm the page re-fetches with `?requires_human=true` and the list updates.
3. Change "Reviewed" filter to "Not reviewed" — confirm re-fetch with `?reviewed=false`.
4. Combine both filters — confirm both query params appear in the request.
5. Reset both to "All" — confirm request has no query params.
6. Open a drawer and click "Mark as reviewed" — confirm POST /api/process/{id}/review fires and the drawer shows the reviewed date immediately.
7. Simulate API error (network offline or proxy down) — confirm error banner appears.
8. Simulate empty response — confirm empty state message appears.

## Notes for qa-vera

- Server-side filter state lives in the URL query params sent to the backend; it is not reflected in the browser URL bar — if that is a product requirement it would need a separate ticket.
- The "records count" badge (e.g. "3 of 10 records") counts client-side filtered results against the server-side result set. If both server-side and client-side filters are active, the denominator is the server-filtered total, not the unfiltered total.
- The `reviewed` filter in the UI is independent of the "Mark as reviewed" action — after marking a record reviewed in the drawer, the next poll will re-fetch with the current filter and may cause that record to disappear from the list if the filter is set to "Not reviewed".
