---
title: API response envelope — always unwrap {data, error}
id: fs-remy-draft-001
author: fs-remy
status: draft
---

## Pattern

Every backend endpoint returns a `{"data": T, "error": string | null}` envelope.
Frontend API client helpers must unwrap `.data` before returning to the caller.

## The bug

Using `get<T>(path)` returns the raw `res.json()` — the full envelope object.
Components receive `{data: [...], error: null}` where they expect `T[]`, causing
`.map()`, `.length`, and all array operations to fail silently at runtime.

## The fix

Use `apiGet<T>(path)` which wraps `get<ApiEnvelope<T>>()` and returns `envelope.data`.

```ts
// Wrong — returns {data: T, error: null} to the caller
api.tickets: () => get<Ticket[]>("/api/tickets")

// Correct — unwraps and returns T directly
api.tickets: () => apiGet<Ticket[]>("/api/tickets")
```

## Discovered

During TICKET-020 (Wire: Agent Grid → GET /api/agents). fs-remy noticed only
`api.agents()` had been fixed after TICKET-020; all other endpoints still used `get<T>`.

## Apply when

Any time a new `api.*()` helper is added to `src/frontend/src/lib/api.ts`.
Default to `apiGet<T>()` for GET endpoints. Only use raw `get<T>()` if you
intentionally need the raw envelope (rare).

## Test mocks

Integration test mocks must also return the envelope shape:
```ts
// Wrong
mockFetchSuccess([...agents...])

// Correct
mockFetchSuccess({ data: [...agents...], error: null })
```
