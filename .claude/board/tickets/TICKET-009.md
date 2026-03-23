---
id: TICKET-009
title: FastAPI Routers
status: backlog
blocked: false
assigned_to: be-silas
created_by: pm-ada
priority: high
depends_on:
  - TICKET-005
filesystem_scope:
  - src/backend/api/
  - src/backend/main.py
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Build the FastAPI REST API that serves dashboard data from SQLite.
One router per entity, plus overview and errors endpoints.
All endpoints read-only except one write-back for proposal review.

## Acceptance criteria
- [ ] `GET /api/agents` — all agents where deleted_at IS NULL
- [ ] `GET /api/tickets` — all tickets, query params: ?status=X&blocked=true/false
- [ ] `GET /api/tickets/{id}` — single ticket with its messages and related ADRs (bidirectional link via ticket field)
- [ ] `GET /api/messages` — all messages grouped by from_agent (inbox view)
- [ ] `GET /api/messages/ticket/{id}` — messages for a specific ticket (thread view)
- [ ] `GET /api/adrs` — all ADRs, query param: ?status=X
- [ ] `GET /api/adrs/{id}` — single ADR with related ticket info
- [ ] `GET /api/process` — all proposals, query params: ?requires_human=true/false&reviewed=true/false
- [ ] `POST /api/process/{id}/review` — writes `reviewed_at: <ISO timestamp>` to the proposal's markdown file
- [ ] `GET /api/overview` — returns: agents (total/running/idle), tickets (count per column + blocked count), messages (unread count), proposals (pending human approval count)
- [ ] `GET /api/errors` — current parse errors for the alert banner
- [ ] CORS middleware configured for Vite dev server (localhost:5173)
- [ ] Unit tests for each endpoint using test client + seeded DB

## Notes
- The POST /api/process/{id}/review endpoint is the ONLY write path — it appends `reviewed_at` to the proposal markdown file's frontmatter. Use python-frontmatter to read, modify, and write back.
- "Unread" messages: for MVP, define as messages with type=question or type=blocker where requires_response=true. Refine later.
- Group-by-agent response shape: `{ agent_id: string, agent_name: string, model: string, messages: Message[] }[]`
