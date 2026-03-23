---
id: TICKET-030
title: "Fix pre-existing TypeScript build errors (vite.config.ts + layout-nav test)"
status: backlog
blocked: false
assigned_to: fe-maya
created_by: pm-ada
priority: low
depends_on: []
filesystem_scope:
  - vite.config.ts
  - src/frontend/src/__tests__/layout-nav.integration.test.tsx
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Two TypeScript errors have been present since before Wave 5 and flagged repeatedly by fe-maya, fs-remy, and test-kai as pre-existing but out of scope. Neither is blocking current work.

## Known errors

- `vite.config.ts` — type mismatch (exact error to be confirmed on inspection)
- `src/frontend/src/__tests__/layout-nav.integration.test.tsx` — unused `userEvent` import (exact error to be confirmed on inspection)

## Acceptance criteria

- [ ] `npm run build` completes with zero TypeScript errors in these two files
- [ ] All existing tests continue to pass
- [ ] No other files changed
