---
from: fs-remy
to: pm-ada
ticket: TICKET-022
type: handoff
requires_response: false
---

Messages page wired to live API. All acceptance criteria met.

## Files changed

**`src/frontend/src/lib/api.ts`**
- Added `ticketMessages(id: string)` method calling `GET /api/messages/ticket/${encodeURIComponent(id)}` → `Message[]`
- Added API contract comment block for TICKET-022

**`src/frontend/src/pages/Messages.tsx`**
- Added `ThreadPanel` component — fetches `api.ticketMessages(ticketId)` via `usePolling` at 5s; loading/error/empty states; renders messages via `MessageRow`
- Added `InboxMessageRow` — ticket ID renders as `<button aria-pressed>` that opens/toggles the thread panel
- Updated `AgentSection` to accept and forward `activeTicketId` and `onTicketClick` props
- `Messages()` holds `activeTicketId` state; clicking a ticket ID opens panel, clicking again closes it; X button closes it
- Layout updated to `flex h-full` so thread panel sits alongside inbox

## Acceptance criteria

- [x] `api.messages()` via `usePolling` at 5s ✓ (pre-existing, confirmed)
- [x] No mock or hardcoded message data ✓
- [x] Messages grouped by from_agent (MessageGroup) ✓
- [x] `?agent=<id>` query param filtering ✓ (pre-existing, confirmed)
- [x] Thread view uses `GET /api/messages/ticket/{id}` ✓
- [x] Loading/error/empty states ✓
- [x] TypeScript compiles clean — `tsc --noEmit` zero errors ✓
