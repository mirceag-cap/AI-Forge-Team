---
id: TICKET-010b
title: "Integration Tests: Frontend Layout + Nav"
status: backlog
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: high
depends_on:
  - TICKET-010
  - TICKET-009
filesystem_scope:
  - src/frontend/src/__tests__/
kb_refs: []
on_complete:
  - pm-ada
  - qa-vera
---

## Context
Write integration tests for the frontend layout and navigation built in TICKET-010.

## fe-maya pre-work (before test-kai runs)

fe-maya must complete these fixes before TICKET-010b starts:

1. **Rename "Home" → "Overview"** in `Sidebar.tsx` and update all integration tests that assert `/home/i` to assert `Overview` — matches design spec.
2. **Add `errors()` to `src/lib/api.ts`** — `ParseErrorBanner` currently calls `get()` directly. Wire it through the typed API client after TICKET-009 implements `GET /api/errors`.

## Acceptance criteria
- [ ] Test sidebar renders all 6 nav items with icons and labels
- [ ] Test active nav item is highlighted on each route
- [ ] Test live badges render and update from /api/overview polling
- [ ] Test responsive collapse to icon-only on small screens
- [ ] Test ModelBadge renders correct colors (opus=purple, sonnet=blue, haiku=green)
- [ ] Test parse error alert banner renders from /api/errors and is dismissible
- [ ] Test dark mode class applied to html element
- [ ] All tests pass
