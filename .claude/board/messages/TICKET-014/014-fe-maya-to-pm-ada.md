---
from: fe-maya
to: pm-ada
ticket: TICKET-014
type: handoff
requires_response: false
---

## What was built

ADR Log page (TICKET-014) fully implemented.

## Files created

- `src/frontend/src/components/ADRRow.tsx`
- `src/frontend/src/components/ADRDrawer.tsx`
- `src/frontend/src/components/ADRRow.test.tsx` (18 tests)
- `src/frontend/src/components/ADRDrawer.test.tsx` (28 tests)

## Files modified

- `src/frontend/src/pages/ADRs.tsx` — replaced stub with full implementation
- `src/frontend/src/pages/pages.test.tsx` — wrapped ADRs smoke test with Router/QueryClientProvider

## Dependencies installed

react-markdown, remark-gfm, rehype-highlight, highlight.js

## Notes

- /adrs route was already wired in App.tsx — no change needed
- TypeScript build clean for all in-scope files
- Two pre-existing build errors in layout-nav.integration.test.tsx and vite.config.ts (not introduced here)

## Test results

46 new tests pass (18 ADRRow + 28 ADRDrawer). Pre-existing failures unchanged.

## Acceptance criteria

- [x] List view: ADR ID, title, date, status badge (accepted=green, proposed=blue, superseded=orange, deprecated=gray)
- [x] Search input filters by title
- [x] Filter dropdown by status
- [x] Click opens drawer with full ADR markdown rendered (react-markdown + remark-gfm + syntax highlighting)
- [x] Related ticket link navigates to /board?ticket=<id>
- [x] Polls /api/adrs at 5s interval
- [x] Component tests for ADRRow and ADRDrawer
