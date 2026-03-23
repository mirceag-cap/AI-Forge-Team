# TICKET-033 — Fix Agent Status: Derive from Ticket Assignment

| Field | Value |
|---|---|
| **ID** | TICKET-033 |
| **Title** | Fix Agent Status: Derive from Ticket Assignment |
| **Assigned To** | be-silas |
| **Priority** | high |
| **Status** | cancelled |
| **Blocked** | 0 |
| **Depends On** | — |
| **Created** | 2026-03-22 |

## Description

Agent status is currently hardcoded in the seed data (some agents show `"working"` which is not a valid status). Status must be derived from ticket assignment at query time.

### Business rule for status derivation

- Agent has a ticket with `status = 'in_progress'` -> `"running"`
- Agent has a ticket with `status = 'review'` -> `"review"`
- Agent has a ticket with `blocked = 1` -> `"blocked"`
- No active ticket -> `"idle"`

### Scope

- Update `GET /api/agents` query to JOIN against tickets table and derive status
- Remove hardcoded status from seed (or set all to `"idle"` as safe default)
- Ensure only valid values appear: `running`, `idle`, `blocked`, `review`

### Key files

- `src/backend/api/agents.py` (lines 18-34 -- the SELECT query)
- `src/backend/db/seed.py` (or equivalent seed file -- fix `"working"` entries)

## Acceptance Criteria

- [ ] `GET /api/agents` returns `"running"` for an agent with an in_progress ticket
- [ ] `GET /api/agents` returns `"idle"` for an agent with no active ticket
- [ ] No `"working"` status value appears anywhere in the system
- [ ] All four status cases covered by unit tests

## Ticket Sequence

TICKET-033 (be-silas) -> TICKET-033b (test-kai) -> TICKET-033c (qa-vera)

## Superseded

**CANCELLED** — Superseded by TICKET-035 (Remove SQLite + Sync Watcher; Read Markdown Directly).
The status derivation logic from this ticket is incorporated into TICKET-035's scope.
Cancelled 2026-03-22.
