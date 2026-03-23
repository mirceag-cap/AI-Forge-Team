---
name: App shell sidebar layout — TICKET-010 / TICKET-010b prework
description: Key decisions from building the sidebar nav; nav aria-label is "Main navigation"; first nav item is "Overview" (resolved conflict from TICKET-010b prework)
type: project
---

Sidebar was built with aria-label="Main navigation" (not "Sidebar navigation") to remain compatible with routing integration tests in src/frontend/src/__tests__/routing.integration.test.tsx.

**Why:** The routing integration tests use `getByRole("navigation", { name: /main navigation/i })`. Changing the label would break passing tests.

**How to apply:** If nav label needs to change in a future ticket, coordinate with test-kai to update the routing integration tests first.

The first nav item is labeled "Overview" (route `/`, component `Home.tsx`). In TICKET-010 it was temporarily labeled "Home" to avoid breaking integration tests before a coordinated rename. In TICKET-010b prework, all four affected test files were updated atomically so the label now matches the design spec throughout.

App.tsx was modified during TICKET-010 to wire up the Sidebar and ParseErrorBanner into the shell even though it was technically outside the declared filesystem scope at the time. This was flagged in the TICKET-010 handoff message.

`ParseErrorBanner` polls `api.errors()` (not `get('/api/errors')` directly) as of TICKET-010b prework. The backend route GET /api/errors ships in TICKET-009.
