---
from: fe-maya
to: pm-ada
ticket: TICKET-029
type: handoff
requires_response: false
---

## What was done

Fixed `Board.tsx` to correctly unwrap the `{ data, error }` envelope for `/api/messages/ticket/<id>` calls. Updated the integration test mock to return the real envelope shape.

## Files modified

- `src/frontend/src/pages/Board.tsx` — replaced `get<Message[]>()` with `get<{data: Message[], error: string | null}>().then(envelope => envelope.data)`. Added `// KB:fe-003` inline.
- `src/frontend/src/__tests__/board-kanban.integration.test.tsx` — updated `setupFetchRouter` mock for `/api/messages/ticket/` from raw `Message[]` to `{ data: Message[], error: null }`. Corrected stale comments.

## Test results

- 48/48 board-kanban integration tests pass

## Notes

- `apiGet` is not currently exported from `@/lib/api`, so manual `.then(envelope => envelope.data)` was used — functionally equivalent. Exporting `apiGet` would be a one-line change to `api.ts` if desired.
- Two pre-existing TypeScript errors remain in out-of-scope files (`layout-nav.integration.test.tsx`, `vite.config.ts`). Not introduced by this ticket.

## Acceptance criteria

- [x] `Board.tsx` uses envelope-unwrapped result for `/api/messages/ticket/<id>`
- [x] `drawerMessages` resolves to `Message[]` (not the envelope object)
- [x] Integration test mock updated to return `{ data: Message[], error: null }`
- [x] All board integration tests pass
