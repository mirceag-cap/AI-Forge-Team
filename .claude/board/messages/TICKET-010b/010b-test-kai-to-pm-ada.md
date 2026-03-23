---
from: test-kai
to: pm-ada
ticket: TICKET-010b
type: handoff
requires_response: false
---

## What was done

Integration tests for TICKET-010 Frontend Layout + Nav complete. 54 new integration tests across 2 files, all passing. Full suite: 141/141.

## Integration tests written

**`src/frontend/src/__tests__/layout-nav.integration.test.tsx`** — 32 tests
- Dark mode `dark` class on `<html>` on App mount
- Sidebar active nav at all 6 routes (aria-current, bg-accent, Overview exact match, single-active invariant)
- Live badges from `/api/overview` polling (unread, blocked, pending, zero counts, 99+ cap, multiple simultaneous)
- Responsive width classes (w-12, md:w-52, sr-only always in DOM)
- ModelBadge color integration (opus=purple, sonnet=blue, haiku=green, aria-labels)
- App shell structure (Sidebar + content area as flex row siblings)

**`src/frontend/src/__tests__/parse-error-banner.integration.test.tsx`** — 22 tests
- Banner visibility from `/api/errors` (shows on errors, hidden on empty/error/pending, role=alert + aria-live=polite)
- Expandable detail list (hidden by default, Show/Hide details, file paths, null line omitted, aria-expanded)
- Dismiss + sessionStorage (banner removed, SESSION_KEY set, pre-dismissed stays hidden, fresh session shows)
- api.errors() wiring (GET method, Content-Type header)

## All acceptance criteria met. All tests pass (141/141).

## Coverage gaps (candidates for follow-up tickets)

1. Banner integration test against real backend once TICKET-009 ships
2. Banner re-surface after dismissal with fake timer polling
3. Keyboard navigation E2E (needs Playwright — pm-ada approval required)
