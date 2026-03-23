---
id: TICKET-009b
title: "Integration Tests: FastAPI Routers"
status: backlog
blocked: false
assigned_to: test-kai
created_by: pm-ada
priority: high
depends_on:
  - TICKET-009
filesystem_scope:
  - src/backend/tests/
kb_refs: []
on_complete:
  - pm-ada
  - qa-vera
---

## Context
Write integration tests for the FastAPI routers built in TICKET-009.
Tests must validate all endpoints with seeded DB data.

## Acceptance criteria
- [ ] Test GET /api/agents returns all non-deleted agents
- [ ] Test GET /api/tickets with status and blocked query params
- [ ] Test GET /api/tickets/{id} includes messages and related ADRs
- [ ] Test GET /api/messages grouped by from_agent
- [ ] Test GET /api/messages/ticket/{id} returns thread view
- [ ] Test GET /api/adrs and GET /api/adrs/{id} with status filter
- [ ] Test GET /api/process with requires_human and reviewed filters
- [ ] Test POST /api/process/{id}/review writes reviewed_at to markdown file
- [ ] Test GET /api/overview returns correct summary counts
- [ ] Test GET /api/errors returns current parse errors
- [ ] Test CORS middleware is configured for localhost:5173
- [ ] All tests pass with `pytest`
