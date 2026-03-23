---
id: TICKET-014b
title: "Integration Tests: ADR Log Page"
status: done
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: medium
depends_on:
  - TICKET-014
filesystem_scope:
  - src/frontend/src/__tests__/
kb_refs: []
on_complete:
  - pm-ada
---

## Context

TICKET-014 built the ADR Log page (ADRs.tsx) with ADRRow and ADRDrawer components.
react-markdown + remark-gfm + rehype-highlight installed for markdown rendering.

## Acceptance criteria

- [ ] Integration tests for the ADRs page (/adrs route)
- [ ] Tests cover: list rendering, search filter, status filter dropdown, drawer open/close, markdown render, ticket link navigation, polling at 5s, empty state, error state
- [ ] All existing tests continue to pass

## Notes

- Use same mock/test patterns as board-kanban.integration.test.tsx and messages.integration.test.tsx
- pages.test.tsx ADRs smoke test was already fixed by fe-maya (wrapped with providers)
