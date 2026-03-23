---
id: TICKET-015b
title: "Integration Tests: Process Page"
status: done
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-015
filesystem_scope:
  - src/frontend/src/__tests__/
kb_refs: []
on_complete:
  - pm-ada
---

## Context

TICKET-015 built the Process page (Process.tsx) with ProcessRow and ProcessDrawer components.
react-markdown + remark-gfm already installed (from TICKET-014).

## Acceptance criteria

- [ ] Integration tests for the Process page (/process route)
- [ ] Tests cover: list rendering, all 3 type badges (process=blue, architecture=purple, kb=gray), search filter, type filter dropdown, drawer open/close, markdown content, polling at 5s, empty state, error state
- [ ] All existing tests continue to pass

## Notes

- Use same mock/test patterns as adrs.integration.test.tsx and messages.integration.test.tsx
- ProcessRow and ProcessDrawer already have unit tests (16 + 21) — integration tests cover the full page flow
