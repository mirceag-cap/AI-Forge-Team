---
from: test-kai
to: pm-ada
ticket: TICKET-012b
type: handoff
requires_response: false
---

## Integration tests written

**File:** `src/frontend/src/__tests__/board-kanban.integration.test.tsx`
**Total tests:** 48 — all passing

### Test suites and coverage

1. **Loading state** (2 tests) — skeleton renders during fetch, clears when data arrives
2. **Error state** (3 tests) — alert renders on 500, includes human-readable message, no skeleton shown alongside error
3. **5 columns render with correct headers** (6 tests) — all 5 column sections present, correct label text, correct ticket counts per column, empty-column placeholder, page header ticket/blocked counts, GET request to /api/tickets
4. **Ticket cards render correct fields** (8 tests) — ID, title, high/critical priority indicators, assigned agent name, model badge, blocked indicator present/absent
5. **Card click opens detail drawer** (8 tests) — drawer opens, heading matches ticket title, shows ID, priority badge, assigned agent, status, message thread section, blocked badge
6. **Drawer message thread** (3 tests) — message article renders, body text appears, empty state placeholder when no messages
7. **Drawer related ADRs** (3 tests) — ADR section renders, ADR ID and title shown, ADRs for other tickets filtered out
8. **URL param deep-link** (3 tests) — drawer visually open on mount with ?ticket=<id>, shows correct ticket once loaded, not open without param
9. **Drawer close interactions** (3 tests) — Escape key, close button, overlay click all slide drawer off-screen
10. **DONE column collapsible** (4 tests) — toggle button present, collapse hides list, expand restores list, other columns have no toggle
11. **Polling at 5s interval** (2 tests) — second call after 5100ms, page reflects new ticket in updated response
12. **Cross-boundary deep-link from AgentCard** (2 tests) — drawer open for matching ticket, no drawer when ticket not in API response

### Key implementation notes for qa-vera

- **Fetch routing by URL substring** — Board makes 4 concurrent fetches (tickets, agents, messages, ADRs). The mock implementation routes by URL to return distinct responses.
- **Messages endpoint quirk** — `Board.tsx` uses `get<Message[]>()` (not `apiGet()`) for `/api/messages/ticket/<id>`, bypassing envelope unwrapping. The mock returns a raw array, not `{ data, error }`, so `drawerMessages` resolves to `Message[]` as expected. This is a latent bug (backend returns the envelope but Board reads raw JSON) documented in the test file.
- **Drawer close assertions** — `TicketDrawer` stays in the DOM when closed; it toggles `translate-x-0` / `translate-x-full`. Close tests check CSS class state, not DOM removal. The `isDrawerOpen()` helper encapsulates this.
- **Pre-existing failures** — 19 tests in `layout-nav.integration.test.tsx` and `parse-error-banner.integration.test.tsx` were already failing before this ticket. They are unrelated to the board work.

### Coverage gaps (candidates for new tickets)

- **Acceptance criteria parsing from body** — TicketDrawer parses `- [ ]` / `- [x]` checklist items from `ticket.body`. The `Ticket` type does not expose a `body` field; drawer casts it. No integration test covers this because the current `Ticket` type lacks `body`. Worth a separate ticket once the type is updated.
- **KB refs section** — Same gap: `kb_refs` is on the extended cast type, not `Ticket`. Untested at integration level.
- **Keyboard focus trap** — The Tab focus trap in `TicketDrawer` is not exercised at integration level (jsdom does not implement real focus management for Tab cycling). Playwright E2E would be needed.

KB draft path: none
