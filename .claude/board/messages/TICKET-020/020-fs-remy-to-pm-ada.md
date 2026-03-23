---
from: fs-remy
to: pm-ada
ticket: TICKET-020
type: handoff
requires_response: false
---

## What was done

Agents.tsx was already fully wired by fe-maya (TICKET-011) — usePolling, api.agents, 5s interval, all states. No changes needed there.

**Real gap found:** The backend returns `{"data": T, "error": null}` envelopes. The `api.ts` helpers called `get<T>()` which returns `res.json()` directly — so components received `{data: [...], error: null}` where they expected a bare array, causing `.map()` / `.length` to fail at runtime.

## Fix applied in `src/frontend/src/lib/api.ts`

- Added `ApiEnvelope<T>` interface: `{ data: T; error: string | null }`
- Added `apiGet<T>(path)` helper that unwraps `.data` from the envelope
- Changed `api.agents()` to use `apiGet<Agent[]>("/api/agents")`

TypeScript compiles clean.

## System-wide issue flagged

Every other `api.*()` function has the same bug — `api.tickets()`, `api.messages()`, `api.adrs()`, `api.process()`, `api.overview()`, `api.errors()` all use `get<T>()` and will fail at runtime for the same reason.

Additionally, 16 integration tests in `agents-grid.integration.test.tsx` and `usePolling-api.integration.test.tsx` now fail because their mocks return bare arrays instead of `{data: [...], error: null}`. Fix is mechanical but those files are outside TICKET-020 scope.

4 pre-existing test failures in routing/pages tests (Board router context) are unrelated to this ticket.

## Requires follow-up

All `api.*()` functions and all integration test mocks need the envelope fix. Recommend a single sweep ticket assigned to fe-maya.
