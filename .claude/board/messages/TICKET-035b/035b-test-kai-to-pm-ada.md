---
type: handoff
from: test-kai
to: pm-ada
ticket: TICKET-035b
requires_response: false
created: 2026-03-22
---

# TICKET-035b Handoff — Integration Tests: Remove SQLite + Read Markdown

## Result: 55/55 tests passing

File: `src/backend/tests/test_integration_035b.py`

## Test coverage

| Class | Tests | Boundary |
|---|---|---|
| TestApiContractRealFiles | 6 | All 6 endpoints against real project files (no mocks) |
| TestApiEnvelopeShape | 6 | JSON shapes against TypeScript frontend interface definitions |
| TestAgentStatusDerivationEndToEnd | 7 | Ticket file on disk → HTTP status (full path) |
| TestOverviewCountsMatchFileCounts | 6 | /api/overview counts vs actual file counts on disk |
| TestProcessReviewWriteback | 5 | POST review → file written → GET reflects reviewed_at |
| TestNoSqliteArtifacts | 5 | Source scan for sqlite/watchdog in application files |
| TestMakeDevProcesses | 8 | Procfile.dev = 2 processes, no sync worker, uvicorn + vite |
| TestTicketEndpointIntegration | 5 | Filtering, 404s, messages in ticket detail |
| TestAdrEndpointIntegration | 4 | Filtering, 404s, related_ticket cross-join |
| TestMessagesEndpointIntegration | 3 | Thread sort order, empty thread 200, agent name lookup |

## Coverage gaps (outside scope — candidates for future tickets)

1. Frontend TS `Agent` type has fields (`ticket`, `last_run`, `inbox_count`, `started_at`,
   `updated_at`) that may drift from backend response — no automated contract check.
2. `/api/errors` endpoint has no integration test.
3. `overview.messages.unread` count has no integration test verifying against real
   `type=question/blocker + requires_response=true` files on disk.

## Notes for qa-vera (TICKET-035c)

- Run `make dev` and confirm only 2 processes start (uvicorn + vite)
- Confirm no `db/`, `sync/` directories and no `.db` file remain
- Hit all 6 endpoints and verify real markdown data is returned
- Verify frontend still works without any changes
- The pre-existing `test_parsers_integration.py` failure (TICKET-009-fix message
  referencing a missing ticket file) is out of scope for this ticket
