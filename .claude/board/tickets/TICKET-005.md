---
id: TICKET-005
title: DB Schema + Seed
status: backlog
blocked: false
assigned_to: be-silas
created_by: pm-ada
priority: high
depends_on:
  - TICKET-003
filesystem_scope:
  - src/backend/db/
kb_refs: []
on_complete:
  - pm-ada
---

## Context
Create the SQLite database schema and seed script for the dashboard.
Denormalized schema optimized for read-heavy dashboard queries.
Seed data should be realistic and meta — use the dashboard project itself as content.

## Acceptance criteria
- [ ] `schema.sql` with 6 tables: agents, tickets, messages, adrs, proposals, parse_errors
- [ ] `connection.py` — async SQLite connection manager (aiosqlite)
- [ ] `seed.py` — populates realistic data (see seed spec below)
- [ ] `db-seed` Makefile target runs seed.py successfully
- [ ] `db-reset` Makefile target drops and recreates schema
- [ ] Unit tests for connection manager

## Notes
### Schema
```sql
agents(id, name, model, description, status, ticket, last_run, inbox_count, started_at, updated_at, deleted_at)
tickets(id, title, status, blocked, priority, assigned_to, created_by, message_count, created_at, updated_at, deleted_at)
messages(id, ticket_id, from_agent, to_agent, type, requires_response, body, timestamp, deleted_at)
adrs(id, title, status, date, ticket, body, deleted_at)
proposals(id, date, type, affects, requires_human, reviewed_at, body, deleted_at)
parse_errors(id, file_path, error_message, detected_at)
```

### Seed spec
- All 11 agents: pm-ada status=running, be-silas status=working, rest status=idle
- ~15 tickets spread across all 5 columns (backlog, sprint, in_progress, review, done), 1 ticket blocked=true
- ~25 messages across tickets, including a complete blocker→response→unblock message chain
- ADR-001 (accepted), ADR-002 (accepted), ADR-003 (accepted) — based on actual dashboard decisions
- PROP-001 (requires_human: no), PROP-002 (requires_human: yes)
- Ticket titles should reference dashboard features (meta — the dashboard tracking its own build)
