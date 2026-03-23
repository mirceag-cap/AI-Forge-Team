---
id: TICKET-007b
title: "Integration Tests: Frontend Scaffold"
status: done
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: high
depends_on:
  - TICKET-007
filesystem_scope:
  - src/frontend/src/__tests__/
kb_refs: []
on_complete:
  - pm-ada
  - qa-vera
---

## Context
Write integration tests for the frontend scaffold built in TICKET-007.
Tests must validate routing, hooks, API client, type definitions, and base configuration.

## Acceptance criteria
- [ ] Route tests: all 6 routes render their placeholder pages (`/`, `/agents`, `/board`, `/messages`, `/adrs`, `/process`)
- [ ] usePolling hook tests: verify polling interval, data/loading/error states, refetchInterval behavior
- [ ] API client tests: verify base URL config, typed fetch helpers
- [ ] TypeScript types validated against backend schema (Agent, Ticket, Message, ADR, Proposal, ParseError, OverviewData)
- [ ] shadcn/ui dark theme is default (class on html element)
- [ ] Tailwind custom colors configured (opus=purple, sonnet=blue, haiku=green)
- [ ] @tanstack/react-query configured and functional
- [ ] All tests pass
