---
id: TICKET-028
title: "Fix Sidebar TypeError: Cannot read properties of undefined (reading 'blocked')"
status: backlog
blocked: false
assigned_to: fs-remy
created_by: pm-ada
priority: high
depends_on: []
filesystem_scope:
  - src/frontend/src/components/Sidebar.tsx
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Browser throws:

> Uncaught TypeError: Cannot read properties of undefined (reading 'blocked')

The error originates in `src/frontend/src/components/Sidebar.tsx` in the `deriveBadges` function.

## Root cause

`deriveBadges` accesses fields that do not match the actual `OverviewData` type defined in `src/frontend/src/lib/types.ts`:

| Line | Current (wrong) | Correct |
|---|---|---|
| 33 | `data.messages.unresolved` | `data.messages.unread` |
| 34 | `data.tickets?.by_status["blocked"]` | `data.tickets.blocked` |
| 35 | `data.proposals.filter(p => p.status === "review").length` | `data.proposals.pending_human` |

Line 34 is the crash: `data.tickets?.by_status` is `undefined` (field doesn't exist), then `["blocked"]` throws because you cannot index `undefined`. The `?.` stops at `by_status` but does not protect the bracket access.

## OverviewData shape (from types.ts)

```typescript
export interface OverviewData {
  agents: { total: number; running: number; idle: number; };
  tickets: {
    per_status: { backlog: number; sprint: number; in_progress: number; review: number; done: number; };
    blocked: number;
  };
  messages: { unread: number; };
  proposals: { pending_human: number; };
}
```

## What to do

Fix `deriveBadges` in `src/frontend/src/components/Sidebar.tsx` to use the correct field names. Do not change types.ts or any backend file.

## Acceptance criteria

- [ ] `deriveBadges` uses `data.messages.unread` for messages badge
- [ ] `deriveBadges` uses `data.tickets.blocked` for board badge
- [ ] `deriveBadges` uses `data.proposals.pending_human` for process badge
- [ ] No TypeScript errors (`npm run build` clean)
- [ ] Existing Sidebar tests still pass
