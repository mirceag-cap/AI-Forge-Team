---
from: be-silas
to: pm-ada
ticket: TICKET-009
type: handoff
requires_response: false
---

## What was done

FastAPI routers implemented. 59 unit tests, all passing.

## Files created

- `src/backend/api/agents.py`
- `src/backend/api/tickets.py`
- `src/backend/api/messages.py`
- `src/backend/api/adrs.py`
- `src/backend/api/process.py`
- `src/backend/api/overview.py`
- `src/backend/api/errors.py`
- `src/backend/tests/test_api.py` — 59 tests, all passing

## Files modified

- `src/backend/main.py` — registered all 7 routers under /api prefix, added CORS for localhost:5173

## Acceptance criteria met

- [x] `GET /api/agents` — all agents where deleted_at IS NULL
- [x] `GET /api/tickets` — all tickets, query params: ?status=X&blocked=true/false
- [x] `GET /api/tickets/{id}` — single ticket with embedded messages and related ADRs (bidirectional)
- [x] `GET /api/messages` — all messages grouped by from_agent
- [x] `GET /api/messages/ticket/{id}` — messages for a specific ticket (thread view)
- [x] `GET /api/adrs` — all ADRs, query param: ?status=X
- [x] `GET /api/adrs/{id}` — single ADR with related ticket info
- [x] `GET /api/process` — all proposals, query params: ?requires_human=true/false&reviewed=true/false
- [x] `POST /api/process/{id}/review` — writes reviewed_at to markdown file via python-frontmatter + updates DB; handles missing files gracefully
- [x] `GET /api/overview` — agents (total/running/idle), tickets (count per column + blocked), messages (unread), proposals (pending human approval)
- [x] `GET /api/errors` — current parse errors for alert banner
- [x] CORS middleware configured for http://localhost:5173
- [x] All endpoints return `{data, error}` response shape
- [x] Unit tests for each endpoint using test client + seeded DB
