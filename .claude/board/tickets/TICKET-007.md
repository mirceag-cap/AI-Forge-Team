---
id: TICKET-007
title: Frontend Scaffold
status: done
blocked: false
assigned_to: fe-maya
created_by: pm-ada
priority: high
depends_on:
  - TICKET-003
filesystem_scope:
  - src/frontend/
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Set up the React + TypeScript frontend with shadcn/ui, Tailwind (dark mode default),
React Router, and shared hooks/types. This scaffold is the foundation for all UI tickets.

## Acceptance criteria
- [ ] shadcn/ui initialized with dark theme as default
- [ ] Tailwind configured with custom colors for model badges: opus=purple, sonnet=blue, haiku=green
- [ ] React Router with routes: `/`, `/agents`, `/board`, `/messages`, `/adrs`, `/process`
- [ ] API client module (`src/frontend/src/lib/api.ts`) with base URL config and typed fetch helpers
- [ ] `usePolling` hook — accepts endpoint + interval (default 5s), returns data + loading + error
- [ ] TypeScript types (`src/frontend/src/lib/types.ts`) matching the backend schema (Agent, Ticket, Message, ADR, Proposal, ParseError, OverviewData)
- [ ] `vite dev` serves the app with all routes rendering placeholder pages
- [ ] @tanstack/react-query configured as the data fetching layer

## Notes
- usePolling should use react-query's refetchInterval under the hood
- API base URL: empty string in dev (Vite proxy handles it), configurable via env var for prod
- All pages should export a default component that shows the page name as placeholder text
- Information-dense layout intent — avoid excessive padding/spacing in base styles
