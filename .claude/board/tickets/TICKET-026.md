---
id: TICKET-026
title: Fix API envelope unwrapping and integration test mocks
status: backlog
blocked: false
assigned_to: fe-maya
created_by: pm-ada
priority: high
depends_on:
  - TICKET-020
filesystem_scope:
  - src/frontend/src/lib/api.ts
  - src/frontend/src/lib/types.ts
  - src/frontend/src/__tests__/
kb_refs: []
on_complete:
  - pm-ada
---

## Context

Two bugs found during TICKET-020 (wiring) and TICKET-012 (Kanban Board):

### Bug 1 — API envelope not unwrapped (all endpoints except agents)

The backend wraps every response in `{"data": T, "error": null}`. After TICKET-020,
`api.agents()` was fixed to use `apiGet()` which unwraps `.data`. All other
`api.*()` functions still use raw `get<T>()` and will return the envelope object
instead of the payload — breaking every page at runtime.

**Fix:** Change all remaining `api.*()` functions in `src/frontend/src/lib/api.ts`
to use `apiGet<T>()` instead of `get<T>()`:
- `api.overview()`
- `api.tickets()`
- `api.ticket(id)`
- `api.messages()`
- `api.adrs()`
- `api.proposals()`
- `api.errors()`

### Bug 2 — Integration test mocks return bare payloads instead of envelopes

All `mockFetchSuccess(payload)` calls in integration tests return bare data.
Now that `apiGet()` unwraps `.data`, mocks must return `{data: payload, error: null}`.

Affected files:
- `src/frontend/src/__tests__/agents-grid.integration.test.tsx`
- `src/frontend/src/__tests__/usePolling-api.integration.test.tsx`

The `usePolling-api` tests also use stale field names (pre-TICKET-009-fix):
- Agent: uses old `role`, `current_ticket`, `filesystem_scope` — update to `description`, `ticket`, `inbox_count`, `last_run`, `started_at`, `updated_at`
- Ticket: uses old `depends_on`, `kb_refs`, `on_complete`, `body` — update to `message_count`, `created_at`, `updated_at`
- Message: uses old `from`, `to`, `ticket` — update to `from_agent`, `to_agent`, `ticket_id`
- ADR: has `deciders` field that doesn't exist in the type — remove it
- Overview: uses old full-entity shape — update to counts-only shape from OverviewData type

### Bug 3 — Ticket status type wrong

`types.ts` has `"assigned"` and `"blocked"` as Ticket.status values.
Real DB values (from schema.sql + seed.py) are: `backlog`, `sprint`, `in_progress`, `review`, `done`.
`"blocked"` is a separate `blocked: boolean` field, not a status.

**Fix:** Update `Ticket.status` in `types.ts`:
```ts
status: "backlog" | "sprint" | "in_progress" | "review" | "done";
```

## Acceptance criteria

- [ ] All `api.*()` functions use `apiGet()` to unwrap the envelope
- [ ] `agents-grid.integration.test.tsx` mocks return `{data: [...], error: null}`
- [ ] `usePolling-api.integration.test.tsx` mocks return enveloped payloads with correct field names per current types
- [ ] `Ticket.status` type updated to `"backlog" | "sprint" | "in_progress" | "review" | "done"`
- [ ] All tests pass with zero failures
- [ ] TypeScript compiles clean
